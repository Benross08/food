/* Listes de courses datées : une liste par jour et par utilisateur.
   La « prochaine liste » est la première prévue aujourd'hui ou plus tard ;
   à défaut, la plus récente liste passée qui contient encore des articles à acheter. */
const { getDb } = require('../db/database');
const { emitToUser } = require('./realtime');
const dates = require('./dates');

const PREVIEW_SIZE = 4;

function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

function cleanName(name) {
  const s = String(name ?? '').trim();
  if (s.length > 80) throw httpError(400, 'Nom de liste trop long (max 80 caractères)');
  return s;
}

function decorate(row, today = dates.todayISO()) {
  if (!row) return null;
  const total = Number(row.total || 0);
  const checked = Number(row.checked || 0);
  const delta = dates.diffDays(today, row.list_date);
  return {
    id: row.id,
    date: row.list_date,
    name: row.name || '',
    label: row.name || `Courses du ${dates.formatLongFR(row.list_date)}`,
    date_long: dates.formatLongFR(row.list_date),
    relative: dates.relativeLabelFR(row.list_date, today),
    status: delta === 0 ? 'today' : delta > 0 ? 'upcoming' : 'past',
    counts: { total, checked, unchecked: total - checked },
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

const SUMMARY_SQL = `
  SELECT l.*,
         (SELECT COUNT(*) FROM shopping_items s WHERE s.list_id = l.id) AS total,
         (SELECT COUNT(*) FROM shopping_items s WHERE s.list_id = l.id AND s.checked = 1) AS checked
  FROM shopping_lists l
`;

function getListRow(userId, listId) {
  return getDb().prepare(`${SUMMARY_SQL} WHERE l.user_id = ? AND l.id = ?`).get(userId, Number(listId)) || null;
}

function getListByDate(userId, iso) {
  return getDb().prepare(`${SUMMARY_SQL} WHERE l.user_id = ? AND l.list_date = ?`).get(userId, iso) || null;
}

function getNextListRow(userId, today = dates.todayISO()) {
  const db = getDb();
  const upcoming = db.prepare(`${SUMMARY_SQL} WHERE l.user_id = ? AND l.list_date >= ? ORDER BY l.list_date ASC LIMIT 1`).get(userId, today);
  if (upcoming) return upcoming;
  return db.prepare(`${SUMMARY_SQL}
    WHERE l.user_id = ? AND l.list_date < ?
      AND EXISTS (SELECT 1 FROM shopping_items s WHERE s.list_id = l.id AND s.checked = 0)
    ORDER BY l.list_date DESC LIMIT 1`).get(userId, today) || null;
}

function previewItems(listId) {
  return getDb().prepare(`
    SELECT name FROM shopping_items WHERE list_id = ? AND checked = 0
    ORDER BY created_at ASC, id ASC LIMIT ?
  `).all(listId, PREVIEW_SIZE).map((r) => r.name);
}

/* Vue d'ensemble pour le tableau de bord (et l'outil MCP list_shopping_lists). */
function listLists(userId, { from = null, to = null } = {}) {
  const today = dates.todayISO();
  const db = getDb();
  const where = ['l.user_id = ?'];
  const params = [userId];
  if (from) { where.push('l.list_date >= ?'); params.push(dates.parseDateInput(from)); }
  if (to) { where.push('l.list_date <= ?'); params.push(dates.parseDateInput(to)); }
  const rows = db.prepare(`${SUMMARY_SQL} WHERE ${where.join(' AND ')} ORDER BY l.list_date ASC`).all(...params);
  const next = getNextListRow(userId, today);
  const lists = rows.map((r) => ({ ...decorate(r, today), preview: previewItems(r.id) }));
  const upcoming = lists.filter((l) => l.status !== 'past');
  return {
    today,
    today_long: dates.formatLongFR(today),
    timezone: dates.APP_TZ,
    next_list_id: next ? next.id : null,
    lists,
    totals: {
      lists: lists.length,
      upcoming_lists: upcoming.length,
      items_to_buy: upcoming.reduce((n, l) => n + l.counts.unchecked, 0),
      items_checked: upcoming.reduce((n, l) => n + l.counts.checked, 0),
    },
  };
}

function emitLists(userId, payload) {
  emitToUser(userId, 'lists:updated', payload);
}

function createList(userId, { date, name = '' } = {}, { source = null } = {}) {
  const iso = dates.parseDateInput(date) || dates.todayISO();
  const cleaned = cleanName(name);
  const existing = getListByDate(userId, iso);
  if (existing) {
    if (cleaned && cleaned !== existing.name) {
      getDb().prepare('UPDATE shopping_lists SET name = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(cleaned, existing.id);
      emitLists(userId, { action: 'update', list_id: existing.id, source });
      return { created: false, list: decorate(getListRow(userId, existing.id)) };
    }
    return { created: false, list: decorate(existing) };
  }
  const info = getDb().prepare('INSERT INTO shopping_lists (user_id, list_date, name) VALUES (?, ?, ?)').run(userId, iso, cleaned);
  const id = Number(info.lastInsertRowid);
  emitLists(userId, { action: 'create', list_id: id, date: iso, source });
  return { created: true, list: decorate(getListRow(userId, id)) };
}

function updateList(userId, listId, { date, name } = {}, { source = null } = {}) {
  const row = getListRow(userId, listId);
  if (!row) throw httpError(404, 'Liste introuvable');
  const iso = date !== undefined && date !== null && date !== '' ? dates.parseDateInput(date) : row.list_date;
  const newName = name !== undefined ? cleanName(name) : row.name;
  if (iso !== row.list_date) {
    const clash = getListByDate(userId, iso);
    if (clash) throw httpError(409, `Une liste existe déjà le ${dates.formatLongFR(iso)}`);
  }
  getDb().prepare('UPDATE shopping_lists SET list_date = ?, name = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
    .run(iso, newName, row.id);
  emitLists(userId, { action: 'update', list_id: row.id, source });
  return decorate(getListRow(userId, row.id));
}

function deleteList(userId, listId, { source = null } = {}) {
  const row = getListRow(userId, listId);
  if (!row) throw httpError(404, 'Liste introuvable');
  const db = getDb();
  db.transaction(() => {
    db.prepare('DELETE FROM shopping_items WHERE list_id = ?').run(row.id);
    db.prepare('DELETE FROM shopping_lists WHERE id = ?').run(row.id);
  })();
  emitLists(userId, { action: 'delete', list_id: row.id, source });
  return decorate(row);
}

function availableDatesHint(userId) {
  const rows = getDb().prepare('SELECT list_date FROM shopping_lists WHERE user_id = ? AND list_date >= ? ORDER BY list_date LIMIT 6')
    .all(userId, dates.todayISO());
  return rows.length
    ? ` Listes prévues : ${rows.map((r) => dates.formatLongFR(r.list_date)).join(', ')}.`
    : ' Aucune liste n’est prévue.';
}

/* Trouve la liste visée par { listId } ou { date } (sinon la prochaine).
   createIfMissing : crée la liste du jour demandé (ou d'aujourd'hui) si besoin. */
function resolveList(userId, { listId = null, date = null } = {}, { createIfMissing = false, source = null } = {}) {
  if (listId !== null && listId !== undefined && listId !== '') {
    const row = getListRow(userId, listId);
    if (!row) throw httpError(404, 'Liste introuvable');
    return row;
  }
  const iso = dates.parseDateInput(date);
  if (iso) {
    const row = getListByDate(userId, iso);
    if (row) return row;
    if (createIfMissing) return getListRow(userId, createList(userId, { date: iso }, { source }).list.id);
    throw httpError(404, `Aucune liste de courses le ${dates.formatLongFR(iso)}.${availableDatesHint(userId)}`);
  }
  const next = getNextListRow(userId);
  if (next) return next;
  if (createIfMissing) return getListRow(userId, createList(userId, { date: dates.todayISO() }, { source }).list.id);
  return null;
}

module.exports = {
  decorate,
  getListRow,
  listLists,
  createList,
  updateList,
  deleteList,
  resolveList,
  httpError,
};
