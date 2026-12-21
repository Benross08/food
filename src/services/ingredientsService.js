const { getDb } = require('../db/database');
const { normalizeIngredientName, normalizeUnit } = require('./units');
const { resolveAisle, getDefaultAisle, findAisleByName } = require('./aislesService');
const { classifyAisleName } = require('./aisleClassifier');

/* Rayon détecté automatiquement à partir du nom (dictionnaire de mots-clés), ou null */
function guessAisle(name) {
  const aisleName = classifyAisleName(name);
  return aisleName ? findAisleByName(aisleName) : null;
}

function listIngredients(query = '') {
  const db = getDb();
  const q = normalizeIngredientName(query);
  if (!q) {
    return db.prepare(`
      SELECT i.id, i.name, i.normalized_name, i.aisle_id, i.default_unit,
             a.name AS aisle_name, a.icon AS aisle_icon
      FROM ingredients i
      LEFT JOIN aisles a ON a.id = i.aisle_id
      ORDER BY i.name ASC
      LIMIT 5000
    `).all();
  }
  return db.prepare(`
    SELECT i.id, i.name, i.normalized_name, i.aisle_id, i.default_unit,
           a.name AS aisle_name, a.icon AS aisle_icon
    FROM ingredients i
    LEFT JOIN aisles a ON a.id = i.aisle_id
    WHERE i.normalized_name LIKE ? OR LOWER(i.name) LIKE ?
    ORDER BY i.name ASC
    LIMIT 50
  `).all(`%${q}%`, `%${String(query).trim().toLowerCase()}%`);
}

function findOrCreateIngredient({ name, aisle = null, aisleId = null, defaultUnit = '' }) {
  const cleanName = String(name || '').trim();
  const norm = normalizeIngredientName(cleanName);
  if (!cleanName || !norm) {
    const err = new Error("Nom d'ingrédient invalide");
    err.status = 400;
    throw err;
  }

  const db = getDb();
  const explicitAisle = resolveAisle({ aisleId, aisle });
  const existing = db.prepare('SELECT * FROM ingredients WHERE normalized_name = ?').get(norm);

  if (existing) {
    // Ingrédient sans rayon ou rangé dans « Autres » : on l'enrichit avec le rayon explicite ou détecté
    const defaultAisle = getDefaultAisle();
    if (!existing.aisle_id || (defaultAisle && existing.aisle_id === defaultAisle.id)) {
      const better = explicitAisle || guessAisle(cleanName);
      if (better && better.id !== existing.aisle_id) {
        db.prepare('UPDATE ingredients SET aisle_id = ? WHERE id = ?').run(better.id, existing.id);
        existing.aisle_id = better.id;
      }
    }
    return existing;
  }

  const fallbackAisle = explicitAisle || guessAisle(cleanName) || getDefaultAisle();
  const unit = normalizeUnit(defaultUnit);
  const info = db.prepare(`
    INSERT INTO ingredients (name, normalized_name, aisle_id, default_unit)
    VALUES (?, ?, ?, ?)
  `).run(cleanName, norm, fallbackAisle ? fallbackAisle.id : null, unit);

  const created = db.prepare('SELECT * FROM ingredients WHERE id = ?').get(info.lastInsertRowid);
  // Marqueur non persisté : permet aux appelants de signaler les ingrédients nouvellement créés
  Object.defineProperty(created, 'created', { value: true, enumerable: false });
  return created;
}

/* Création explicite (bouton « Créer » du sélecteur) : renvoie l'ingrédient enrichi de son rayon */
function createIngredient({ name, aisleId = null, aisle = null, defaultUnit = '' }) {
  const ing = findOrCreateIngredient({ name, aisleId, aisle, defaultUnit });
  const db = getDb();
  const row = db.prepare(`
    SELECT i.id, i.name, i.normalized_name, i.aisle_id, i.default_unit, a.name AS aisle_name, a.icon AS aisle_icon
    FROM ingredients i LEFT JOIN aisles a ON a.id = i.aisle_id WHERE i.id = ?
  `).get(ing.id);
  return { ingredient: row, created: Boolean(ing.created) };
}

/* Range à nouveau tout ce qui est dans « Autres » (ingrédients, articles de courses, ingrédients de recettes)
   quand le dictionnaire reconnaît le nom. Idempotent : lancé au démarrage du serveur. */
function reclassifyOtherAisle() {
  const db = getDb();
  const autres = getDefaultAisle();
  if (!autres) return { ingredients: 0, shopping_items: 0, recipe_ingredients: 0 };
  const counts = { ingredients: 0, shopping_items: 0, recipe_ingredients: 0 };
  const tx = db.transaction(() => {
    for (const ing of db.prepare('SELECT id, name FROM ingredients WHERE aisle_id IS NULL OR aisle_id = ?').all(autres.id)) {
      const a = guessAisle(ing.name);
      if (a && a.id !== autres.id) counts.ingredients += db.prepare('UPDATE ingredients SET aisle_id = ? WHERE id = ?').run(a.id, ing.id).changes;
    }
    for (const [table, key] of [['shopping_items', 'shopping_items'], ['recipe_ingredients', 'recipe_ingredients']]) {
      for (const row of db.prepare(`SELECT id, name FROM ${table} WHERE aisle_id IS NULL OR aisle_id = ?`).all(autres.id)) {
        const a = guessAisle(row.name);
        if (a && a.id !== autres.id) counts[key] += db.prepare(`UPDATE ${table} SET aisle_id = ? WHERE id = ?`).run(a.id, row.id).changes;
      }
    }
  });
  tx();
  return counts;
}

module.exports = {
  createIngredient,
  guessAisle,
  reclassifyOtherAisle,
  listIngredients,
  findOrCreateIngredient,
};
