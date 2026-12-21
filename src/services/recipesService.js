const { getDb } = require('../db/database');
const { normalizeUnit, roundQty, stripDiacritics } = require('./units');
const { findOrCreateIngredient } = require('./ingredientsService');
const { resolveAisle } = require('./aislesService');
const { emitToUser } = require('./realtime');

function validateImageUrl(url) {
  const s = String(url || '').trim();
  if (!s) return '';
  if (s.length > 1000) {
    const err = new Error("URL d'image trop longue (max 1000 caractères)");
    err.status = 400;
    throw err;
  }
  try {
    const parsed = new URL(s);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      throw new Error('bad protocol');
    }
    return parsed.toString();
  } catch {
    const err = new Error("URL d'image invalide (doit commencer par http:// ou https://)");
    err.status = 400;
    throw err;
  }
}

function hydrateRecipe(row) {
  if (!row) return null;
  const db = getDb();
  const ingredients = db.prepare(`
    SELECT ri.id, ri.ingredient_id, ri.name, ri.quantity, ri.unit, ri.aisle_id, ri.position,
           a.name AS aisle_name, a.icon AS aisle_icon
    FROM recipe_ingredients ri
    LEFT JOIN aisles a ON a.id = ri.aisle_id
    WHERE ri.recipe_id = ?
    ORDER BY ri.position ASC, ri.id ASC
  `).all(row.id);

  let steps = [];
  let tags = [];
  try { steps = JSON.parse(row.steps_json || '[]'); } catch { steps = []; }
  try { tags = JSON.parse(row.tags_json || '[]'); } catch { tags = []; }

  return {
    id: row.id,
    user_id: row.user_id,
    author_name: row.author_name || 'Communauté Food',
    title: row.title,
    image_url: row.image_url || '',
    servings: row.servings,
    prep_time_min: row.prep_time_min,
    cook_time_min: row.cook_time_min,
    total_time_min: (row.prep_time_min || 0) + (row.cook_time_min || 0),
    steps,
    tags,
    is_public: Boolean(row.is_public),
    copied_from_recipe_id: row.copied_from_recipe_id || null,
    ingredients,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function normalizeRecipeInput(data = {}) {
  const title = String(data.title || data.nom || '').trim();
  if (!title || title.length > 150) {
    const err = new Error('Le nom de la recette est requis (1–150 caractères)');
    err.status = 400;
    throw err;
  }

  const image_url = validateImageUrl(data.image_url || data.photo_url || '');
  const servings = Math.max(1, Math.min(100, Math.round(Number(data.servings ?? data.portions ?? 4) || 4)));
  const prep_time_min = Math.max(0, Math.min(24 * 60, Math.round(Number(data.prep_time_min ?? data.temps_preparation ?? 0) || 0)));
  const cook_time_min = Math.max(0, Math.min(24 * 60, Math.round(Number(data.cook_time_min ?? data.temps_cuisson ?? 0) || 0)));

  const rawSteps = Array.isArray(data.steps || data.etapes) ? (data.steps || data.etapes) : [];
  const steps = rawSteps
    .map((s) => String(s || '').trim())
    .filter((s) => s.length > 0)
    .slice(0, 100);

  const rawTags = Array.isArray(data.tags)
    ? data.tags
    : (typeof data.tags === 'string' ? data.tags.split(',') : []);
  const tags = [...new Set(
    rawTags
      .map((t) => String(t || '').trim().toLowerCase())
      .filter((t) => t.length > 0 && t.length <= 40)
  )].slice(0, 20);

  const rawIngs = Array.isArray(data.ingredients) ? data.ingredients : [];
  const ingredients = rawIngs
    .map((ing) => {
      const name = String(ing?.name || ing?.nom || '').trim();
      if (!name) return null;
      const quantity = roundQty(ing.quantity ?? ing.quantite ?? 1);
      const unit = normalizeUnit(ing.unit ?? ing.unite ?? '');
      const aisle = ing.aisle ?? ing.rayon ?? null;
      const aisleId = ing.aisle_id ?? null;
      return { name, quantity, unit, aisle, aisleId };
    })
    .filter(Boolean)
    .slice(0, 100);

  const is_public = Boolean(data.is_public ?? data.public ?? false);

  return {
    title,
    image_url,
    servings,
    prep_time_min,
    cook_time_min,
    steps,
    tags,
    ingredients,
    is_public,
  };
}

function saveRecipeIngredients(db, recipeId, ingredients) {
  const created = [];
  db.prepare('DELETE FROM recipe_ingredients WHERE recipe_id = ?').run(recipeId);
  const insertStmt = db.prepare(`
    INSERT INTO recipe_ingredients (recipe_id, ingredient_id, name, quantity, unit, aisle_id, position)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  ingredients.forEach((ing, idx) => {
    const normalizedIng = findOrCreateIngredient({
      name: ing.name,
      aisle: ing.aisle,
      aisleId: ing.aisleId,
      defaultUnit: ing.unit,
    });
    if (normalizedIng.created) created.push(normalizedIng.name);
    const explicitAisle = resolveAisle({ aisleId: ing.aisleId, aisle: ing.aisle });
    const finalAisleId = explicitAisle ? explicitAisle.id : normalizedIng.aisle_id;
    insertStmt.run(
      recipeId,
      normalizedIng.id,
      ing.name,
      ing.quantity,
      ing.unit,
      finalAisleId,
      idx
    );
  });
  return created;
}

function matchesSearch(recipe, q) {
  if (!q) return true;
  const needle = stripDiacritics(q).toLowerCase().trim();
  if (!needle) return true;
  const haystacks = [
    recipe.title,
    ...(recipe.tags || []),
    ...(recipe.ingredients || []).map((i) => i.name),
  ].map((s) => stripDiacritics(s).toLowerCase());
  return haystacks.some((h) => h.includes(needle));
}

function listUserRecipes(userId, { q = '' } = {}) {
  const db = getDb();
  const rows = db.prepare(`
    SELECT r.*, u.nom AS author_name
    FROM recipes r
    LEFT JOIN users u ON u.id = r.user_id
    WHERE r.user_id = ?
    ORDER BY r.updated_at DESC, r.id DESC
  `).all(userId);
  return rows.map(hydrateRecipe).filter((r) => matchesSearch(r, q));
}

function listPublicRecipes({ q = '' } = {}) {
  const db = getDb();
  const rows = db.prepare(`
    SELECT r.*, u.nom AS author_name
    FROM recipes r
    LEFT JOIN users u ON u.id = r.user_id
    WHERE r.is_public = 1
    ORDER BY r.updated_at DESC, r.id DESC
  `).all();
  return rows.map(hydrateRecipe).filter((r) => matchesSearch(r, q));
}

function searchRecipes(userId, { q = '', includePublic = false } = {}) {
  const own = listUserRecipes(userId, { q });
  if (!includePublic) return own;
  const ownIds = new Set(own.map((r) => r.id));
  const pub = listPublicRecipes({ q }).filter((r) => !ownIds.has(r.id));
  return [...own, ...pub];
}

function getRecipe(recipeId, requestingUser) {
  const db = getDb();
  const row = db.prepare(`
    SELECT r.*, u.nom AS author_name
    FROM recipes r
    LEFT JOIN users u ON u.id = r.user_id
    WHERE r.id = ?
  `).get(Number(recipeId));

  if (!row) {
    const err = new Error('Recette introuvable');
    err.status = 404;
    throw err;
  }

  const isOwner = requestingUser && row.user_id === requestingUser.id;
  const isAdmin = requestingUser && requestingUser.role === 'admin';
  if (!row.is_public && !isOwner && !isAdmin) {
    const err = new Error('Recette introuvable');
    err.status = 404;
    throw err;
  }
  return hydrateRecipe(row);
}

function createRecipe(userId, data, { source = null } = {}) {
  const clean = normalizeRecipeInput(data);
  const db = getDb();

  const createTx = db.transaction(() => {
    const info = db.prepare(`
      INSERT INTO recipes (user_id, title, image_url, servings, prep_time_min, cook_time_min, steps_json, tags_json, is_public)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      userId,
      clean.title,
      clean.image_url,
      clean.servings,
      clean.prep_time_min,
      clean.cook_time_min,
      JSON.stringify(clean.steps),
      JSON.stringify(clean.tags),
      clean.is_public ? 1 : 0
    );
    const recipeId = info.lastInsertRowid;
    createdIngredients = saveRecipeIngredients(db, recipeId, clean.ingredients);
    return recipeId;
  });

  let createdIngredients = [];
  const recipeId = createTx();
  const recipe = getRecipe(recipeId, { id: userId, role: 'user' });
  if (userId) {
    emitToUser(userId, 'recipes:updated', { action: 'create', recipe_id: recipe.id, source });
    if (createdIngredients.length) emitToUser(userId, 'ingredients:updated', { created: createdIngredients, source });
  }
  Object.defineProperty(recipe, 'created_ingredients', { value: createdIngredients, enumerable: false });
  return recipe;
}

function updateRecipe(recipeId, userId, isAdmin, data, { source = null } = {}) {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM recipes WHERE id = ?').get(Number(recipeId));
  if (!existing) {
    const err = new Error('Recette introuvable');
    err.status = 404;
    throw err;
  }
  if (existing.user_id !== userId && !isAdmin) {
    const err = new Error('Accès refusé à cette recette');
    err.status = 403;
    throw err;
  }

  const clean = normalizeRecipeInput(data);

  const updateTx = db.transaction(() => {
    db.prepare(`
      UPDATE recipes
      SET title = ?, image_url = ?, servings = ?, prep_time_min = ?, cook_time_min = ?,
          steps_json = ?, tags_json = ?, is_public = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(
      clean.title,
      clean.image_url,
      clean.servings,
      clean.prep_time_min,
      clean.cook_time_min,
      JSON.stringify(clean.steps),
      JSON.stringify(clean.tags),
      clean.is_public ? 1 : 0,
      existing.id
    );
    createdIngredients = saveRecipeIngredients(db, existing.id, clean.ingredients);
  });

  let createdIngredients = [];
  updateTx();
  const updated = getRecipe(existing.id, { id: userId, role: isAdmin ? 'admin' : 'user' });
  if (existing.user_id) {
    emitToUser(existing.user_id, 'recipes:updated', { action: 'update', recipe_id: existing.id, source });
    if (createdIngredients.length) emitToUser(existing.user_id, 'ingredients:updated', { created: createdIngredients, source });
  }
  Object.defineProperty(updated, 'created_ingredients', { value: createdIngredients, enumerable: false });
  return updated;
}

function setPublicStatus(recipeId, userId, isAdmin, isPublic) {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM recipes WHERE id = ?').get(Number(recipeId));
  if (!existing) {
    const err = new Error('Recette introuvable');
    err.status = 404;
    throw err;
  }
  // Un admin peut dépublier n'importe quelle recette publique ; seul le propriétaire (ou admin) peut modifier
  if (existing.user_id !== userId && !isAdmin) {
    const err = new Error('Accès refusé');
    err.status = 403;
    throw err;
  }
  db.prepare('UPDATE recipes SET is_public = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
    .run(isPublic ? 1 : 0, existing.id);

  if (existing.user_id) {
    emitToUser(existing.user_id, 'recipes:updated', { action: 'publish', recipe_id: existing.id });
  }
  return getRecipe(existing.id, { id: userId, role: isAdmin ? 'admin' : 'user' });
}

function deleteRecipe(recipeId, userId, isAdmin, { source = null } = {}) {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM recipes WHERE id = ?').get(Number(recipeId));
  if (!existing) {
    const err = new Error('Recette introuvable');
    err.status = 404;
    throw err;
  }
  if (existing.user_id !== userId && !(isAdmin && existing.is_public)) {
    const err = new Error('Accès refusé');
    err.status = 403;
    throw err;
  }
  db.prepare('DELETE FROM recipes WHERE id = ?').run(existing.id);
  if (existing.user_id) {
    emitToUser(existing.user_id, 'recipes:updated', { action: 'delete', recipe_id: existing.id, source });
  }
  return true;
}

/* Retrouve une recette de l'utilisateur par ID ou par nom (pour les clés IA : uniquement ses propres recettes).
   Nom : correspondance exacte (sans casse ni accents) prioritaire, sinon « contient » ; erreur si ambigu. */
function findOwnRecipe(userId, { recipeId, recipeName } = {}) {
  const db = getDb();
  if (recipeId) {
    const row = db.prepare('SELECT id, title FROM recipes WHERE id = ? AND user_id = ?').get(Number(recipeId), userId);
    if (!row) {
      const err = new Error(`Aucune recette n°${recipeId} dans votre carnet`);
      err.status = 404;
      throw err;
    }
    return row;
  }
  const needle = stripDiacritics(String(recipeName || '').trim().toLowerCase());
  if (!needle) {
    const err = new Error('Indiquez recipe_id ou recipe_name');
    err.status = 400;
    throw err;
  }
  const rows = db.prepare('SELECT id, title FROM recipes WHERE user_id = ?').all(userId);
  const norm = (t) => stripDiacritics(String(t || '').toLowerCase());
  const exact = rows.filter((r) => norm(r.title) === needle);
  const partial = exact.length ? exact : rows.filter((r) => norm(r.title).includes(needle));
  if (partial.length === 0) {
    const err = new Error(`Aucune recette « ${recipeName} » dans votre carnet`);
    err.status = 404;
    throw err;
  }
  if (partial.length > 1) {
    const err = new Error(
      `Plusieurs recettes correspondent à « ${recipeName} » : ${partial.map((r) => `${r.title} (id ${r.id})`).join(', ')}. Précisez recipe_id.`
    );
    err.status = 409;
    throw err;
  }
  return partial[0];
}

/* Modification partielle : seuls les champs fournis changent (ingredients et steps remplacent la liste entière). */
function patchOwnRecipe(userId, ref, changes = {}, { source = null } = {}) {
  const target = findOwnRecipe(userId, ref);
  const current = getRecipe(target.id, { id: userId, role: 'user' });
  const fields = ['title', 'image_url', 'servings', 'prep_time_min', 'cook_time_min', 'tags', 'is_public', 'steps', 'ingredients'];
  const merged = {
    title: current.title,
    image_url: current.image_url,
    servings: current.servings,
    prep_time_min: current.prep_time_min,
    cook_time_min: current.cook_time_min,
    tags: current.tags,
    is_public: current.is_public,
    steps: current.steps,
    ingredients: current.ingredients.map((i) => ({ name: i.name, quantity: i.quantity, unit: i.unit, aisle_id: i.aisle_id })),
  };
  const changed = [];
  for (const f of fields) {
    if (changes[f] !== undefined && changes[f] !== null) {
      merged[f] = changes[f];
      changed.push(f);
    }
  }
  if (!changed.length) {
    const err = new Error('Aucune modification fournie');
    err.status = 400;
    throw err;
  }
  const recipe = updateRecipe(target.id, userId, false, merged, { source });
  return { recipe, changed };
}

function deleteOwnRecipe(userId, ref, { source = null } = {}) {
  const target = findOwnRecipe(userId, ref);
  deleteRecipe(target.id, userId, false, { source });
  return { id: target.id, title: target.title };
}

function copyPublicRecipe(recipeId, userId) {
  const db = getDb();
  const sourceRow = db.prepare('SELECT * FROM recipes WHERE id = ? AND is_public = 1').get(Number(recipeId));
  if (!sourceRow) {
    const err = new Error('Recette publique introuvable');
    err.status = 404;
    throw err;
  }
  const source = hydrateRecipe(sourceRow);

  const copyTx = db.transaction(() => {
    const info = db.prepare(`
      INSERT INTO recipes (user_id, title, image_url, servings, prep_time_min, cook_time_min, steps_json, tags_json, is_public, copied_from_recipe_id)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?)
    `).run(
      userId,
      source.title,
      source.image_url,
      source.servings,
      source.prep_time_min,
      source.cook_time_min,
      JSON.stringify(source.steps),
      JSON.stringify(source.tags),
      source.id
    );
    const newId = info.lastInsertRowid;
    const insertIng = db.prepare(`
      INSERT INTO recipe_ingredients (recipe_id, ingredient_id, name, quantity, unit, aisle_id, position)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    source.ingredients.forEach((ing, idx) => {
      insertIng.run(newId, ing.ingredient_id, ing.name, ing.quantity, ing.unit, ing.aisle_id, idx);
    });
    return newId;
  });

  const newId = copyTx();
  const copied = getRecipe(newId, { id: userId, role: 'user' });
  emitToUser(userId, 'recipes:updated', { action: 'copy', recipe_id: copied.id });
  return copied;
}

module.exports = {
  listUserRecipes,
  listPublicRecipes,
  searchRecipes,
  getRecipe,
  createRecipe,
  updateRecipe,
  setPublicStatus,
  deleteRecipe,
  copyPublicRecipe,
  findOwnRecipe,
  patchOwnRecipe,
  deleteOwnRecipe,
};
