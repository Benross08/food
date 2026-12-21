/* Statistiques du tableau de bord admin (lecture seule).
   Les dates SQLite (CURRENT_TIMESTAMP) sont en UTC ; les jours sont ramenés au fuseau Europe/Zurich. */
const { getDb } = require('../db/database');
const dates = require('./dates');

const DAYS = 30;

function zurichDay(sqlTs) {
  if (!sqlTs) return null;
  const d = new Date(String(sqlTs).replace(' ', 'T') + 'Z');
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString('sv-SE', { timeZone: 'Europe/Zurich' });
}

function lastDays(n) {
  const today = dates.todayISO();
  const out = [];
  for (let i = n - 1; i >= 0; i -= 1) out.push(dates.addDays(today, -i));
  return out;
}

function countByDay(rows, days) {
  const map = new Map(days.map((d) => [d, 0]));
  for (const r of rows) {
    const day = zurichDay(r.ts);
    if (map.has(day)) map.set(day, map.get(day) + 1);
  }
  return days.map((d) => ({ date: d, count: map.get(d) }));
}

function getAdminStats() {
  const db = getDb();
  const one = (sql, ...a) => db.prepare(sql).get(...a);
  const all = (sql, ...a) => db.prepare(sql).all(...a);
  const today = dates.todayISO();
  const days = lastDays(DAYS);
  const since = `${days[0]} 00:00:00`;

  const recipes = one('SELECT COUNT(*) AS total, COALESCE(SUM(is_public), 0) AS public FROM recipes');
  const items = one('SELECT COUNT(*) AS total, COALESCE(SUM(checked), 0) AS checked FROM shopping_items');
  const keys = one('SELECT COUNT(*) AS total, COALESCE(SUM(revoked_at IS NULL), 0) AS active FROM api_keys');

  const users = all(`
    SELECT u.id, u.username, u.nom, u.role, u.created_at, u.updated_at AS last_login,
      (SELECT COUNT(*) FROM recipes r WHERE r.user_id = u.id) AS recipes,
      (SELECT COUNT(*) FROM recipes r WHERE r.user_id = u.id AND r.is_public = 1) AS public_recipes,
      (SELECT COUNT(*) FROM shopping_lists l WHERE l.user_id = u.id) AS lists,
      (SELECT COUNT(*) FROM shopping_items s WHERE s.user_id = u.id) AS items,
      (SELECT COUNT(*) FROM shopping_items s WHERE s.user_id = u.id AND s.added_by_source IS NOT NULL) AS ai_items,
      (SELECT COUNT(*) FROM stores st WHERE st.user_id = u.id) AS stores,
      (SELECT COUNT(*) FROM api_keys k WHERE k.user_id = u.id AND k.revoked_at IS NULL) AS active_keys,
      (SELECT MAX(k.last_used_at) FROM api_keys k WHERE k.user_id = u.id) AS last_ai_use,
      (SELECT MAX(s.updated_at) FROM shopping_items s WHERE s.user_id = u.id) AS last_item,
      (SELECT MAX(r.updated_at) FROM recipes r WHERE r.user_id = u.id) AS last_recipe
    FROM users u
    ORDER BY u.created_at ASC
  `).map((u) => {
    const stamps = [u.last_login, u.last_ai_use, u.last_item, u.last_recipe].filter(Boolean).sort();
    const lastActive = stamps.length ? stamps[stamps.length - 1] : u.created_at;
    return {
      id: u.id,
      username: u.username,
      nom: u.nom,
      role: u.role,
      created_at: u.created_at,
      last_login: u.last_login,
      last_active: lastActive,
      last_active_day: zurichDay(lastActive),
      recipes: u.recipes,
      public_recipes: u.public_recipes,
      lists: u.lists,
      items: u.items,
      ai_items: u.ai_items,
      stores: u.stores,
      active_keys: u.active_keys,
      activity: u.recipes * 3 + u.lists * 2 + u.items + u.stores,
    };
  });

  const activeSince = (n) => {
    const from = dates.addDays(today, -(n - 1));
    return users.filter((u) => u.last_active_day && u.last_active_day >= from).length;
  };
  const newSince = (n) => {
    const from = dates.addDays(today, -(n - 1));
    return users.filter((u) => (zurichDay(u.created_at) || '') >= from).length;
  };

  const sources = all(`
    SELECT COALESCE(added_by_source, 'Application') AS source, COUNT(*) AS count
    FROM shopping_items GROUP BY 1 ORDER BY count DESC
  `);

  const topIngredients = all(`
    SELECT name, COUNT(*) AS count FROM (
      SELECT MIN(s.name) AS name, s.normalized_name AS k FROM shopping_items s GROUP BY s.user_id, s.list_id, s.normalized_name
      UNION ALL
      SELECT MIN(ri.name) AS name, LOWER(ri.name) AS k FROM recipe_ingredients ri GROUP BY ri.recipe_id, LOWER(ri.name)
    ) GROUP BY k ORDER BY count DESC, name ASC LIMIT 12
  `);

  const aisles = all(`
    SELECT a.icon, a.name, COUNT(s.id) AS count
    FROM aisles a LEFT JOIN shopping_items s ON s.aisle_id = a.id
    GROUP BY a.id HAVING count > 0 ORDER BY count DESC LIMIT 8
  `);

  const topStores = all(`
    SELECT name, COUNT(*) AS users FROM stores GROUP BY LOWER(name) ORDER BY users DESC, name ASC LIMIT 8
  `);

  return {
    generated_at: new Date().toISOString(),
    today,
    totals: {
      users: users.length,
      admins: users.filter((u) => u.role === 'admin').length,
      new_users_7d: newSince(7),
      new_users_30d: newSince(30),
      active_users_7d: activeSince(7),
      active_users_1d: activeSince(1),
      recipes: recipes.total,
      public_recipes: recipes.public,
      lists: one('SELECT COUNT(*) AS n FROM shopping_lists').n,
      upcoming_lists: one('SELECT COUNT(*) AS n FROM shopping_lists WHERE list_date >= ?', today).n,
      items: items.total,
      items_checked: items.checked,
      ai_items: one('SELECT COUNT(*) AS n FROM shopping_items WHERE added_by_source IS NOT NULL').n,
      stores: one('SELECT COUNT(*) AS n FROM stores').n,
      ingredients: one('SELECT COUNT(*) AS n FROM ingredients').n,
      aisles: one('SELECT COUNT(*) AS n FROM aisles').n,
      api_keys_active: keys.active,
      api_keys_total: keys.total,
      ai_users: one('SELECT COUNT(DISTINCT user_id) AS n FROM api_keys WHERE last_used_at IS NOT NULL').n,
    },
    activity: {
      days: DAYS,
      items: countByDay(all('SELECT created_at AS ts FROM shopping_items WHERE created_at >= ?', since), days),
      recipes: countByDay(all('SELECT created_at AS ts FROM recipes WHERE created_at >= ?', since), days),
      signups: countByDay(all('SELECT created_at AS ts FROM users WHERE created_at >= ?', since), days),
    },
    sources,
    top_ingredients: topIngredients,
    aisles,
    top_stores: topStores,
    users,
  };
}

module.exports = { getAdminStats };
