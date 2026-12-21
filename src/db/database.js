const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');
const config = require('../config');

let _db = null;

function initSchema(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id              INTEGER PRIMARY KEY AUTOINCREMENT,
      grade_user_id   INTEGER UNIQUE NOT NULL,
      username        TEXT NOT NULL,
      nom             TEXT NOT NULL,
      email           TEXT NOT NULL,
      role            TEXT NOT NULL DEFAULT 'user',
      created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at      DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS aisles (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      name        TEXT UNIQUE NOT NULL COLLATE NOCASE,
      icon        TEXT NOT NULL DEFAULT '📦',
      sort_order  INTEGER NOT NULL DEFAULT 100,
      created_at  DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS ingredients (
      id              INTEGER PRIMARY KEY AUTOINCREMENT,
      name            TEXT NOT NULL,
      normalized_name TEXT UNIQUE NOT NULL,
      aisle_id        INTEGER REFERENCES aisles(id) ON DELETE SET NULL,
      default_unit    TEXT NOT NULL DEFAULT '',
      created_at      DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS recipes (
      id                    INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id               INTEGER REFERENCES users(id) ON DELETE CASCADE,
      title                 TEXT NOT NULL,
      image_url             TEXT NOT NULL DEFAULT '',
      servings              INTEGER NOT NULL DEFAULT 4 CHECK(servings >= 1 AND servings <= 100),
      prep_time_min         INTEGER NOT NULL DEFAULT 0 CHECK(prep_time_min >= 0),
      cook_time_min         INTEGER NOT NULL DEFAULT 0 CHECK(cook_time_min >= 0),
      steps_json            TEXT NOT NULL DEFAULT '[]',
      tags_json             TEXT NOT NULL DEFAULT '[]',
      is_public             INTEGER NOT NULL DEFAULT 0,
      copied_from_recipe_id INTEGER REFERENCES recipes(id) ON DELETE SET NULL,
      created_at            DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at            DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS recipe_ingredients (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      recipe_id     INTEGER NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
      ingredient_id INTEGER REFERENCES ingredients(id) ON DELETE SET NULL,
      name          TEXT NOT NULL,
      quantity      REAL NOT NULL DEFAULT 1,
      unit          TEXT NOT NULL DEFAULT '',
      aisle_id      INTEGER REFERENCES aisles(id) ON DELETE SET NULL,
      position      INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS shopping_items (
      id              INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id         INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      ingredient_id   INTEGER REFERENCES ingredients(id) ON DELETE SET NULL,
      name            TEXT NOT NULL,
      normalized_name TEXT NOT NULL,
      quantity        REAL NOT NULL DEFAULT 1,
      unit            TEXT NOT NULL DEFAULT '',
      aisle_id        INTEGER REFERENCES aisles(id) ON DELETE SET NULL,
      checked         INTEGER NOT NULL DEFAULT 0,
      added_by_source TEXT DEFAULT NULL,
      created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at      DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS api_keys (
      id           INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name         TEXT NOT NULL,
      key_prefix   TEXT NOT NULL,
      key_hash     TEXT UNIQUE NOT NULL,
      created_at   DATETIME DEFAULT CURRENT_TIMESTAMP,
      last_used_at DATETIME DEFAULT NULL,
      revoked_at   DATETIME DEFAULT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_recipes_user ON recipes(user_id);
    CREATE INDEX IF NOT EXISTS idx_recipes_public ON recipes(is_public);
    CREATE INDEX IF NOT EXISTS idx_recipe_ingredients_recipe ON recipe_ingredients(recipe_id);
    CREATE INDEX IF NOT EXISTS idx_shopping_user ON shopping_items(user_id);
    CREATE INDEX IF NOT EXISTS idx_shopping_user_norm ON shopping_items(user_id, normalized_name, checked);
    CREATE INDEX IF NOT EXISTS idx_api_keys_user ON api_keys(user_id);
    CREATE INDEX IF NOT EXISTS idx_api_keys_hash ON api_keys(key_hash);

    -- Listes de courses datées (une par jour et par utilisateur)
    CREATE TABLE IF NOT EXISTS shopping_lists (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      list_date   TEXT NOT NULL,
      name        TEXT NOT NULL DEFAULT '',
      created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(user_id, list_date)
    );
    CREATE INDEX IF NOT EXISTS idx_lists_user_date ON shopping_lists(user_id, list_date);

    -- Magasins de l'utilisateur (un article peut être rattaché à un magasin, sinon « partout »)
    CREATE TABLE IF NOT EXISTS stores (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name        TEXT NOT NULL,
      sort_order  INTEGER NOT NULL DEFAULT 100,
      created_at  DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX IF NOT EXISTS idx_stores_user ON stores(user_id);
  `);

  migrateShoppingLists(db);
  migrateStores(db);
  migrateOidc(db);
}

/* Ajoute shopping_items.store_id (NULL = n'importe quel magasin). Idempotent. */
// Comptes auth.benross.ch (OIDC) : ajoute users.oidc_sub et rend grade_user_id facultatif
// (un compte créé sur l'IdP n'a pas forcément de compte grade). SQLite ne sait pas
// retirer un NOT NULL : reconstruction de la table (create-new + copy + drop + rename),
// clés étrangères coupées le temps de l'opération puis vérifiées.
function migrateOidc(db) {
  const cols = db.prepare('PRAGMA table_info(users)').all();
  if (cols.some((c) => c.name === 'oidc_sub')) return;
  db.pragma('foreign_keys = OFF');
  try {
    db.transaction(() => {
      db.exec(`
        CREATE TABLE users_new (
          id              INTEGER PRIMARY KEY AUTOINCREMENT,
          grade_user_id   INTEGER UNIQUE,
          oidc_sub        TEXT UNIQUE,
          username        TEXT NOT NULL,
          nom             TEXT NOT NULL,
          email           TEXT NOT NULL,
          role            TEXT NOT NULL DEFAULT 'user',
          created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at      DATETIME DEFAULT CURRENT_TIMESTAMP
        );
        INSERT INTO users_new (id, grade_user_id, username, nom, email, role, created_at, updated_at)
          SELECT id, grade_user_id, username, nom, email, role, created_at, updated_at FROM users;
        DROP TABLE users;
        ALTER TABLE users_new RENAME TO users;
      `);
      const broken = db.prepare('PRAGMA foreign_key_check').all();
      if (broken.length) throw new Error(`migrateOidc : ${broken.length} clé(s) étrangère(s) cassée(s)`);
    })();
  } finally {
    db.pragma('foreign_keys = ON');
  }
}

function migrateStores(db) {
  const cols = db.prepare('PRAGMA table_info(shopping_items)').all();
  if (!cols.some((c) => c.name === 'store_id')) {
    db.exec('ALTER TABLE shopping_items ADD COLUMN store_id INTEGER REFERENCES stores(id) ON DELETE SET NULL');
  }
  db.exec('CREATE INDEX IF NOT EXISTS idx_shopping_store ON shopping_items(store_id)');
}

/* Ajoute shopping_items.list_id et range les articles existants dans une liste
   datée du jour pour chaque utilisateur (migration idempotente). */
function migrateShoppingLists(db) {
  const cols = db.prepare('PRAGMA table_info(shopping_items)').all();
  if (!cols.some((c) => c.name === 'list_id')) {
    db.exec('ALTER TABLE shopping_items ADD COLUMN list_id INTEGER REFERENCES shopping_lists(id) ON DELETE CASCADE');
  }
  db.exec('CREATE INDEX IF NOT EXISTS idx_shopping_list ON shopping_items(list_id, checked)');

  const orphans = db.prepare('SELECT DISTINCT user_id FROM shopping_items WHERE list_id IS NULL').all();
  if (!orphans.length) return;
  const { todayISO } = require('../services/dates');
  const today = todayISO();
  const tx = db.transaction(() => {
    for (const { user_id: userId } of orphans) {
      db.prepare('INSERT OR IGNORE INTO shopping_lists (user_id, list_date) VALUES (?, ?)').run(userId, today);
      const list = db.prepare('SELECT id FROM shopping_lists WHERE user_id = ? AND list_date = ?').get(userId, today);
      db.prepare('UPDATE shopping_items SET list_id = ? WHERE user_id = ? AND list_id IS NULL').run(list.id, userId);
    }
  });
  tx();
}

function getDb() {
  if (!_db) {
    fs.mkdirSync(path.dirname(config.DATABASE_PATH), { recursive: true });
    _db = new Database(config.DATABASE_PATH);
    _db.pragma('journal_mode = WAL');
    _db.pragma('foreign_keys = ON');
    _db.pragma('busy_timeout = 5000');
    initSchema(_db);
  }
  return _db;
}

function closeDb() {
  if (_db) {
    _db.close();
    _db = null;
  }
}

module.exports = { getDb, closeDb };
