/* Magasins de l'utilisateur (Migros, Coop, marché…).
   Un article de liste peut être rattaché à un magasin ; sans magasin il s'achète « partout ». */
const { getDb } = require('../db/database');
const { emitToUser } = require('./realtime');
const { stripDiacritics } = require('./units');

const MAX_STORES = 30;

function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

function norm(name) {
  return stripDiacritics(String(name || '')).toLowerCase().replace(/\s+/g, ' ').trim();
}

function cleanName(name) {
  const s = String(name ?? '').replace(/\s+/g, ' ').trim();
  if (!s) throw httpError(400, 'Nom de magasin requis');
  if (s.length > 40) throw httpError(400, 'Nom de magasin trop long (max 40 caractères)');
  return s;
}

function toStore(row) {
  return row ? { id: row.id, name: row.name, sort_order: row.sort_order } : null;
}

function listStores(userId) {
  return getDb()
    .prepare('SELECT * FROM stores WHERE user_id = ? ORDER BY sort_order ASC, name COLLATE NOCASE ASC')
    .all(userId)
    .map(toStore);
}

function getStore(userId, storeId) {
  return toStore(getDb().prepare('SELECT * FROM stores WHERE id = ? AND user_id = ?').get(Number(storeId), userId));
}

function findByName(userId, name) {
  const n = norm(name);
  if (!n) return null;
  return listStores(userId).find((s) => norm(s.name) === n) || null;
}

function createStore(userId, { name } = {}, { source = null } = {}) {
  const clean = cleanName(name);
  const existing = findByName(userId, clean);
  if (existing) return { store: existing, created: false };
  const db = getDb();
  const count = db.prepare('SELECT COUNT(*) AS n FROM stores WHERE user_id = ?').get(userId).n;
  if (count >= MAX_STORES) throw httpError(400, `Maximum ${MAX_STORES} magasins`);
  const max = db.prepare('SELECT COALESCE(MAX(sort_order), 0) AS m FROM stores WHERE user_id = ?').get(userId).m;
  const info = db.prepare('INSERT INTO stores (user_id, name, sort_order) VALUES (?, ?, ?)').run(userId, clean, max + 10);
  emitToUser(userId, 'stores:updated', { action: 'create', source });
  return { store: getStore(userId, info.lastInsertRowid), created: true };
}

function updateStore(userId, storeId, { name, sort_order: sortOrder } = {}, { source = null } = {}) {
  const store = getStore(userId, storeId);
  if (!store) throw httpError(404, 'Magasin introuvable');
  const db = getDb();
  if (name !== undefined) {
    const clean = cleanName(name);
    const clash = findByName(userId, clean);
    if (clash && clash.id !== store.id) throw httpError(409, `Le magasin « ${clash.name} » existe déjà`);
    db.prepare('UPDATE stores SET name = ? WHERE id = ?').run(clean, store.id);
  }
  if (sortOrder !== undefined && Number.isFinite(Number(sortOrder))) {
    db.prepare('UPDATE stores SET sort_order = ? WHERE id = ?').run(Number(sortOrder), store.id);
  }
  emitToUser(userId, 'stores:updated', { action: 'update', source });
  emitToUser(userId, 'shopping:updated', { action: 'store_renamed', source });
  return getStore(userId, store.id);
}

/* Les articles rattachés repassent en « partout » (ON DELETE SET NULL). */
function deleteStore(userId, storeId, { source = null } = {}) {
  const store = getStore(userId, storeId);
  if (!store) throw httpError(404, 'Magasin introuvable');
  const db = getDb();
  db.prepare('UPDATE shopping_items SET store_id = NULL WHERE store_id = ? AND user_id = ?').run(store.id, userId);
  db.prepare('DELETE FROM stores WHERE id = ?').run(store.id);
  emitToUser(userId, 'stores:updated', { action: 'delete', source });
  emitToUser(userId, 'shopping:updated', { action: 'store_deleted', source });
  return store;
}

/* Interprète un magasin fourni par l'appelant.
   - undefined : rien de précisé  → undefined
   - null / '' / « partout »      → null (aucun magasin)
   - id numérique ou nom          → le magasin (créé si le nom est inconnu et createIfMissing) */
const ANYWHERE = new Set(['partout', 'nimporte ou', 'n importe ou', 'aucun', 'tous', 'any', 'anywhere', 'none']);

function resolveStoreRef(userId, { storeId, store } = {}, { createIfMissing = true, source = null } = {}) {
  if (storeId !== undefined && storeId !== null && storeId !== '') {
    const s = getStore(userId, storeId);
    if (!s) throw httpError(404, 'Magasin introuvable');
    return s;
  }
  if (storeId === null && store === undefined) return null;
  if (store === undefined) return undefined;
  if (store === null) return null;
  const raw = String(store).trim();
  if (!raw || ANYWHERE.has(norm(raw).replace(/[’']/g, ' ').replace(/\s+/g, ' '))) return null;
  const found = findByName(userId, raw);
  if (found) return found;
  if (!createIfMissing) throw httpError(404, `Magasin « ${raw} » introuvable`);
  return createStore(userId, { name: raw }, { source }).store;
}

module.exports = {
  listStores,
  getStore,
  findByName,
  createStore,
  updateStore,
  deleteStore,
  resolveStoreRef,
};
