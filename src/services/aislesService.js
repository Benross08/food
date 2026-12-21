const { getDb } = require('../db/database');
const { stripDiacritics } = require('./units');

function listAisles() {
  const db = getDb();
  return db.prepare('SELECT id, name, icon, sort_order FROM aisles ORDER BY sort_order ASC, name ASC').all();
}

function getAisleById(id) {
  if (!id) return null;
  const db = getDb();
  return db.prepare('SELECT id, name, icon, sort_order FROM aisles WHERE id = ?').get(Number(id)) || null;
}

function findAisleByName(name) {
  const target = stripDiacritics(String(name || '')).toLowerCase().trim();
  if (!target) return null;
  const aisles = listAisles();
  // Match exact (accent-insensitive)
  let found = aisles.find((a) => stripDiacritics(a.name).toLowerCase() === target);
  if (found) return found;
  // Match partial (ex: "légumes" -> "Fruits & Légumes")
  found = aisles.find((a) => stripDiacritics(a.name).toLowerCase().includes(target));
  return found || null;
}

function getDefaultAisle() {
  const db = getDb();
  let autres = db.prepare("SELECT id, name, icon, sort_order FROM aisles WHERE name = 'Autres'").get();
  if (!autres) {
    const info = db.prepare("INSERT OR IGNORE INTO aisles (name, icon, sort_order) VALUES ('Autres', '📦', 999)").run();
    autres = db.prepare("SELECT id, name, icon, sort_order FROM aisles WHERE name = 'Autres'").get();
  }
  return autres;
}

function resolveAisle({ aisleId, aisle }) {
  if (aisleId) {
    const byId = getAisleById(aisleId);
    if (byId) return byId;
  }
  if (aisle) {
    const byName = findAisleByName(aisle);
    if (byName) return byName;
  }
  return null;
}

function createAisle({ name, icon = '📦', sort_order = 100 }) {
  const cleanName = String(name || '').trim();
  if (!cleanName || cleanName.length > 60) {
    const err = new Error('Nom du rayon invalide (1–60 caractères)');
    err.status = 400;
    throw err;
  }
  const cleanIcon = String(icon || '📦').trim().slice(0, 8) || '📦';
  const order = Number.isFinite(Number(sort_order)) ? Math.round(Number(sort_order)) : 100;
  const db = getDb();
  try {
    const info = db
      .prepare('INSERT INTO aisles (name, icon, sort_order) VALUES (?, ?, ?)')
      .run(cleanName, cleanIcon, order);
    return getAisleById(info.lastInsertRowid);
  } catch (e) {
    if (e.message && e.message.includes('UNIQUE')) {
      const err = new Error('Ce rayon existe déjà');
      err.status = 409;
      throw err;
    }
    throw e;
  }
}

function updateAisle(id, { name, icon, sort_order }) {
  const existing = getAisleById(id);
  if (!existing) {
    const err = new Error('Rayon introuvable');
    err.status = 404;
    throw err;
  }
  const cleanName = name !== undefined ? String(name).trim() : existing.name;
  if (!cleanName || cleanName.length > 60) {
    const err = new Error('Nom du rayon invalide (1–60 caractères)');
    err.status = 400;
    throw err;
  }
  const cleanIcon = icon !== undefined ? (String(icon).trim().slice(0, 8) || '📦') : existing.icon;
  const order = sort_order !== undefined && Number.isFinite(Number(sort_order))
    ? Math.round(Number(sort_order))
    : existing.sort_order;

  const db = getDb();
  try {
    db.prepare('UPDATE aisles SET name = ?, icon = ?, sort_order = ? WHERE id = ?')
      .run(cleanName, cleanIcon, order, existing.id);
    return getAisleById(existing.id);
  } catch (e) {
    if (e.message && e.message.includes('UNIQUE')) {
      const err = new Error('Un autre rayon porte déjà ce nom');
      err.status = 409;
      throw err;
    }
    throw e;
  }
}

function deleteAisle(id) {
  const existing = getAisleById(id);
  if (!existing) {
    const err = new Error('Rayon introuvable');
    err.status = 404;
    throw err;
  }
  const db = getDb();
  db.prepare('DELETE FROM aisles WHERE id = ?').run(existing.id);
  return true;
}

module.exports = {
  listAisles,
  getAisleById,
  findAisleByName,
  getDefaultAisle,
  resolveAisle,
  createAisle,
  updateAisle,
  deleteAisle,
};
