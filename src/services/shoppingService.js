const { getDb } = require('../db/database');
const {
  normalizeIngredientName,
  normalizeUnit,
  roundQty,
  mergeQuantities,
  formatQuantityUnit,
  stripDiacritics,
} = require('./units');
const { findOrCreateIngredient } = require('./ingredientsService');
const { resolveAisle, getDefaultAisle } = require('./aislesService');
const { getRecipe, searchRecipes } = require('./recipesService');
const { emitToUser } = require('./realtime');
const lists = require('./listsService');
const stores = require('./storesService');

function emptyList(userId = null) {
  return { list: null, items: [], grouped: [], counts: { total: 0, unchecked: 0, checked: 0 }, stores: userId ? storeSummary(userId, []) : [], store_filter: null };
}

/* Magasins de l'utilisateur avec le nombre d'articles de la liste rattachés à chacun. */
function storeSummary(userId, items) {
  return stores.listStores(userId).map((st) => {
    const mine = items.filter((i) => i.store_id === st.id);
    return { ...st, total: mine.length, unchecked: mine.filter((i) => !i.checked).length };
  });
}

/* Lit un magasin passé par un appelant (id ou nom) ; renvoie undefined si absent. */
function storeFromInput(userId, raw, { createIfMissing = true, source = null } = {}) {
  if (!raw || typeof raw !== 'object') return undefined;
  const hasId = Object.prototype.hasOwnProperty.call(raw, 'store_id');
  const nameVal = raw.store !== undefined ? raw.store : raw.magasin;
  if (!hasId && nameVal === undefined) return undefined;
  return stores.resolveStoreRef(userId, { storeId: hasId ? raw.store_id : undefined, store: nameVal }, { createIfMissing, source });
}

/* ref : { listId, date, store } — sans précision, la prochaine liste du calendrier.
   store (nom ou id) : ne garde que les articles de ce magasin + ceux à acheter partout. */
function getShoppingList(userId, ref = {}) {
  const row = lists.resolveList(userId, ref);
  if (!row) return emptyList(userId);
  let storeFilter = null;
  if (ref.store !== undefined && ref.store !== null && ref.store !== '') {
    storeFilter = /^\d+$/.test(String(ref.store))
      ? stores.resolveStoreRef(userId, { storeId: Number(ref.store) }, { createIfMissing: false })
      : stores.resolveStoreRef(userId, { store: ref.store }, { createIfMissing: false });
  }
  return buildListPayload(userId, row.id, { storeFilter });
}

function buildListPayload(userId, listId, { storeFilter = null } = {}) {
  const db = getDb();
  const listRow = lists.getListRow(userId, listId);
  if (!listRow) return emptyList(userId);
  const defaultAisle = getDefaultAisle();

  const rows = db.prepare(`
    SELECT s.id, s.ingredient_id, s.name, s.normalized_name, s.quantity, s.unit,
           s.aisle_id, s.checked, s.added_by_source, s.created_at, s.updated_at,
           st.id AS store_id, st.name AS store_name,
           COALESCE(a.id, ?) AS resolved_aisle_id,
           COALESCE(a.name, ?) AS aisle_name,
           COALESCE(a.icon, ?) AS aisle_icon,
           COALESCE(a.sort_order, ?) AS aisle_sort_order
    FROM shopping_items s
    LEFT JOIN aisles a ON a.id = s.aisle_id
    LEFT JOIN stores st ON st.id = s.store_id
    WHERE s.user_id = ? AND s.list_id = ?
    ORDER BY s.checked ASC, aisle_sort_order ASC, s.name COLLATE NOCASE ASC, s.id ASC
  `).all(defaultAisle.id, defaultAisle.name, defaultAisle.icon, defaultAisle.sort_order, userId, listRow.id);

  const allItems = rows.map((r) => ({
    id: r.id,
    list_id: listRow.id,
    ingredient_id: r.ingredient_id,
    name: r.name,
    quantity: r.quantity,
    unit: r.unit,
    formatted_quantity: formatQuantityUnit(r.quantity, r.unit),
    aisle_id: r.resolved_aisle_id,
    aisle_name: r.aisle_name,
    aisle_icon: r.aisle_icon,
    aisle_sort_order: r.aisle_sort_order,
    store_id: r.store_id || null,
    store_name: r.store_name || null,
    checked: Boolean(r.checked),
    added_by_source: r.added_by_source || null,
    created_at: r.created_at,
    updated_at: r.updated_at,
  }));
  const items = storeFilter
    ? allItems.filter((i) => i.store_id === null || i.store_id === storeFilter.id)
    : allItems;

  // Groupement par rayon (trié par sort_order)
  const groupMap = new Map();
  for (const item of items) {
    if (!groupMap.has(item.aisle_id)) {
      groupMap.set(item.aisle_id, {
        aisle: {
          id: item.aisle_id,
          name: item.aisle_name,
          icon: item.aisle_icon,
          sort_order: item.aisle_sort_order,
        },
        items: [],
      });
    }
    groupMap.get(item.aisle_id).items.push(item);
  }
  const grouped = Array.from(groupMap.values()).sort(
    (a, b) => a.aisle.sort_order - b.aisle.sort_order || a.aisle.name.localeCompare(b.aisle.name)
  );

  const checkedCount = items.filter((i) => i.checked).length;
  return {
    list: lists.decorate(listRow),
    items,
    grouped,
    counts: {
      total: items.length,
      unchecked: items.length - checkedCount,
      checked: checkedCount,
    },
    stores: storeSummary(userId, allItems),
    store_filter: storeFilter ? { id: storeFilter.id, name: storeFilter.name } : null,
  };
}

function addItems(userId, rawItems, { source = null, listId = null, date = null, store = undefined } = {}) {
  const inputList = Array.isArray(rawItems) ? rawItems : [rawItems];
  if (!inputList.length) {
    const err = new Error('Au moins un article est requis');
    err.status = 400;
    throw err;
  }

  const db = getDb();
  const defaultAisle = getDefaultAisle();
  const listRow = lists.resolveList(userId, { listId, date }, { createIfMissing: true, source });
  const added = [];
  const merged = [];
  const createdIngredients = [];

  // Magasin commun à tous les articles (surchargé par un magasin propre à l'article)
  const sharedStore = store === undefined ? undefined : storeFromInput(userId, { store }, { source });

  const tx = db.transaction(() => {
    for (const raw of inputList) {
      const name = String(raw?.name || raw?.nom || '').trim();
      if (!name) continue;
      const ownStore = storeFromInput(userId, raw, { source });
      const itemStore = ownStore !== undefined ? ownStore : sharedStore;
      const itemStoreId = itemStore === undefined ? undefined : (itemStore ? itemStore.id : null);
      if (name.length > 120) {
        const err = new Error("Nom d'article trop long (max 120 caractères)");
        err.status = 400;
        throw err;
      }

      const quantity = roundQty(raw.quantity ?? raw.quantite ?? 1);
      const unit = normalizeUnit(raw.unit ?? raw.unite ?? '');
      const aisleText = raw.aisle ?? raw.rayon ?? null;
      const aisleId = raw.aisle_id ?? null;

      const ingredient = findOrCreateIngredient({
        name,
        aisle: aisleText,
        aisleId,
        defaultUnit: unit,
      });
      if (ingredient.created) createdIngredients.push(ingredient.name);

      const explicitAisle = resolveAisle({ aisleId, aisle: aisleText });
      const finalAisleId = explicitAisle
        ? explicitAisle.id
        : (ingredient.aisle_id || defaultAisle.id);
      const normName = ingredient.normalized_name;

      // Chercher un article non coché existant avec le même ingrédient pour fusionner si unité compatible
      const candidates = db.prepare(`
        SELECT * FROM shopping_items
        WHERE user_id = ? AND list_id = ? AND checked = 0 AND (normalized_name = ? OR (ingredient_id IS NOT NULL AND ingredient_id = ?))
        ORDER BY id ASC
      `).all(userId, listRow.id, normName, ingredient.id);

      let mergedWith = null;
      for (const existing of candidates) {
        const combined = mergeQuantities(existing.quantity, existing.unit, quantity, unit);
        if (combined) {
          db.prepare(`
            UPDATE shopping_items
            SET quantity = ?, unit = ?,
                aisle_id = COALESCE(?, aisle_id),
                store_id = CASE WHEN ? THEN ? ELSE store_id END,
                added_by_source = COALESCE(?, added_by_source),
                updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
          `).run(
            combined.quantity,
            combined.unit,
            explicitAisle ? explicitAisle.id : null,
            itemStoreId !== undefined ? 1 : 0,
            itemStoreId ?? null,
            source || null,
            existing.id
          );
          mergedWith = {
            id: existing.id,
            name: existing.name,
            quantity: combined.quantity,
            unit: combined.unit,
          };
          merged.push(mergedWith);
          break;
        }
      }

      if (!mergedWith) {
        const info = db.prepare(`
          INSERT INTO shopping_items (user_id, list_id, ingredient_id, name, normalized_name, quantity, unit, aisle_id, store_id, checked, added_by_source)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)
        `).run(
          userId,
          listRow.id,
          ingredient.id,
          name,
          normName,
          quantity,
          unit,
          finalAisleId,
          itemStoreId ?? null,
          source || null
        );
        added.push({
          id: Number(info.lastInsertRowid),
          name,
          quantity,
          unit,
          store: itemStore ? itemStore.name : null,
        });
      }
    }
  });

  tx();

  if (added.length === 0 && merged.length === 0) {
    const err = new Error("Aucun article valide n'a été fourni");
    err.status = 400;
    throw err;
  }

  emitToUser(userId, 'shopping:updated', { action: 'add', list_id: listRow.id, added_count: added.length, merged_count: merged.length, source });
  if (createdIngredients.length) emitToUser(userId, 'ingredients:updated', { created: createdIngredients, source });
  return {
    added,
    merged,
    created_ingredients: createdIngredients,
    list: buildListPayload(userId, listRow.id),
  };
}

function addRecipeToList(userId, { recipeId, recipeName, servings, listId = null, date = null, store = undefined }, { source = null } = {}) {
  let recipe = null;
  if (recipeId) {
    recipe = getRecipe(recipeId, { id: userId, role: 'user' });
  } else if (recipeName) {
    const matches = searchRecipes(userId, { q: recipeName, includePublic: true });
    if (!matches.length) {
      const err = new Error(`Aucune recette trouvée pour « ${recipeName} »`);
      err.status = 404;
      throw err;
    }
    const targetNorm = stripDiacritics(recipeName).toLowerCase().trim();
    recipe = matches.find((r) => stripDiacritics(r.title).toLowerCase() === targetNorm) || matches[0];
  } else {
    const err = new Error('recipe_id ou recipe_name requis');
    err.status = 400;
    throw err;
  }

  if (!recipe.ingredients || recipe.ingredients.length === 0) {
    const err = new Error('Cette recette ne contient aucun ingrédient');
    err.status = 400;
    throw err;
  }

  const targetServings = Math.max(1, Math.min(100, Number(servings ?? recipe.servings) || recipe.servings));
  const factor = targetServings / (recipe.servings || 1);

  const scaledItems = recipe.ingredients.map((ing) => ({
    name: ing.name,
    quantity: roundQty(ing.quantity * factor),
    unit: ing.unit,
    aisle_id: ing.aisle_id,
  }));

  const result = addItems(userId, scaledItems, { source, listId, date, store });
  return {
    recipe: { id: recipe.id, title: recipe.title, base_servings: recipe.servings, requested_servings: targetServings },
    ...result,
  };
}

function toggleItemById(userId, itemId, checked, { source = null } = {}) {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM shopping_items WHERE id = ? AND user_id = ?').get(Number(itemId), userId);
  if (!existing) {
    const err = new Error('Article introuvable');
    err.status = 404;
    throw err;
  }
  const newChecked = checked !== undefined ? (checked ? 1 : 0) : (existing.checked ? 0 : 1);
  db.prepare('UPDATE shopping_items SET checked = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
    .run(newChecked, existing.id);
  emitToUser(userId, 'shopping:updated', { action: 'toggle', list_id: existing.list_id, item_id: existing.id, checked: Boolean(newChecked), source });
  return buildListPayload(userId, existing.list_id);
}

function updateItemById(userId, itemId, fields = {}, { source = null } = {}) {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM shopping_items WHERE id = ? AND user_id = ?').get(Number(itemId), userId);
  if (!existing) {
    const err = new Error('Article introuvable');
    err.status = 404;
    throw err;
  }

  const name = fields.name !== undefined ? String(fields.name).trim() : existing.name;
  if (!name || name.length > 120) {
    const err = new Error("Nom d'article invalide");
    err.status = 400;
    throw err;
  }
  const quantity = fields.quantity !== undefined ? roundQty(fields.quantity) : existing.quantity;
  const unit = fields.unit !== undefined ? normalizeUnit(fields.unit) : existing.unit;
  const checked = fields.checked !== undefined ? (fields.checked ? 1 : 0) : existing.checked;

  let aisleId = existing.aisle_id;
  if (fields.aisle_id !== undefined || fields.aisle !== undefined) {
    const resolved = resolveAisle({ aisleId: fields.aisle_id, aisle: fields.aisle });
    if (resolved) aisleId = resolved.id;
  }

  const storeRef = storeFromInput(userId, fields, { source });
  const storeId = storeRef === undefined ? existing.store_id : (storeRef ? storeRef.id : null);

  const normName = normalizeIngredientName(name) || existing.normalized_name;
  db.prepare(`
    UPDATE shopping_items
    SET name = ?, normalized_name = ?, quantity = ?, unit = ?, aisle_id = ?, store_id = ?, checked = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(name, normName, quantity, unit, aisleId, storeId, checked, existing.id);

  emitToUser(userId, 'shopping:updated', { action: 'update', list_id: existing.list_id, item_id: existing.id, source });
  return buildListPayload(userId, existing.list_id);
}

function deleteItemById(userId, itemId, { source = null } = {}) {
  const db = getDb();
  const existing = db.prepare('SELECT id, list_id FROM shopping_items WHERE id = ? AND user_id = ?').get(Number(itemId), userId);
  if (!existing) {
    const err = new Error('Article introuvable');
    err.status = 404;
    throw err;
  }
  db.prepare('DELETE FROM shopping_items WHERE id = ?').run(existing.id);
  emitToUser(userId, 'shopping:updated', { action: 'delete', list_id: existing.list_id, item_id: existing.id, source });
  return buildListPayload(userId, existing.list_id);
}

function findMatchingItemIds(userId, listId, names) {
  const db = getDb();
  const list = Array.isArray(names) ? names : [names];
  const allItems = db.prepare('SELECT id, name, normalized_name FROM shopping_items WHERE user_id = ? AND list_id = ?').all(userId, listId);
  const matched = new Map();

  for (const rawName of list) {
    const qNorm = normalizeIngredientName(rawName);
    const qRaw = stripDiacritics(String(rawName || '')).toLowerCase().trim();
    if (!qNorm && !qRaw) continue;

    // 1. Exact normalized match
    let hits = allItems.filter((it) => it.normalized_name === qNorm);
    // 2. Fallback partial match
    if (!hits.length) {
      hits = allItems.filter((it) =>
        it.normalized_name.includes(qNorm) ||
        stripDiacritics(it.name).toLowerCase().includes(qRaw)
      );
    }
    for (const h of hits) {
      matched.set(h.id, h.name);
    }
  }
  return matched;
}

function requireList(userId, listId, date) {
  const row = lists.resolveList(userId, { listId, date });
  if (!row) throw lists.httpError(404, 'Aucune liste de courses prévue. Créez-en une ou ajoutez des articles.');
  return row;
}

function checkItemsByName(userId, names, checked = true, { source = null, listId = null, date = null } = {}) {
  const listRow = requireList(userId, listId, date);
  const matched = findMatchingItemIds(userId, listRow.id, names);
  const db = getDb();
  const val = checked ? 1 : 0;
  const tx = db.transaction(() => {
    const stmt = db.prepare('UPDATE shopping_items SET checked = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND user_id = ?');
    for (const id of matched.keys()) {
      stmt.run(val, id, userId);
    }
  });
  tx();

  if (matched.size > 0) {
    emitToUser(userId, 'shopping:updated', { action: 'check_by_name', list_id: listRow.id, count: matched.size, checked: Boolean(checked), source });
  }
  return {
    updated_count: matched.size,
    updated_names: Array.from(matched.values()),
    list: buildListPayload(userId, listRow.id),
  };
}

function removeItemsByName(userId, names, { source = null, listId = null, date = null } = {}) {
  const listRow = requireList(userId, listId, date);
  const matched = findMatchingItemIds(userId, listRow.id, names);
  const db = getDb();
  const tx = db.transaction(() => {
    const stmt = db.prepare('DELETE FROM shopping_items WHERE id = ? AND user_id = ?');
    for (const id of matched.keys()) {
      stmt.run(id, userId);
    }
  });
  tx();

  if (matched.size > 0) {
    emitToUser(userId, 'shopping:updated', { action: 'remove_by_name', list_id: listRow.id, count: matched.size, source });
  }
  return {
    removed_count: matched.size,
    removed_names: Array.from(matched.values()),
    list: buildListPayload(userId, listRow.id),
  };
}

/* Range des articles (trouvés par nom) dans un magasin ; store null/« partout » = aucun magasin. */
function setStoreByName(userId, names, store, { source = null, listId = null, date = null } = {}) {
  const listRow = requireList(userId, listId, date);
  const target = stores.resolveStoreRef(userId, { store: store ?? null }, { source });
  const matched = findMatchingItemIds(userId, listRow.id, names);
  const db = getDb();
  const tx = db.transaction(() => {
    const stmt = db.prepare('UPDATE shopping_items SET store_id = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND user_id = ?');
    for (const id of matched.keys()) stmt.run(target ? target.id : null, id, userId);
  });
  tx();
  if (matched.size > 0) {
    emitToUser(userId, 'shopping:updated', { action: 'set_store', list_id: listRow.id, count: matched.size, source });
  }
  return {
    store: target ? target.name : null,
    updated_count: matched.size,
    updated_names: Array.from(matched.values()),
    list: buildListPayload(userId, listRow.id),
  };
}

function clearChecked(userId, { source = null, listId = null, date = null } = {}) {
  const listRow = lists.resolveList(userId, { listId, date });
  if (!listRow) return { removed_count: 0, list: emptyList(userId) };
  const db = getDb();
  const res = db.prepare('DELETE FROM shopping_items WHERE user_id = ? AND list_id = ? AND checked = 1').run(userId, listRow.id);
  if (res.changes > 0) {
    emitToUser(userId, 'shopping:updated', { action: 'clear_checked', list_id: listRow.id, removed_count: res.changes, source });
  }
  return {
    removed_count: res.changes,
    list: buildListPayload(userId, listRow.id),
  };
}

function exportText(userId, ref = {}) {
  const { grouped, counts, list, store_filter: sf } = getShoppingList(userId, ref);
  if (counts.total === 0) return 'Liste de courses vide.';
  const lines = [(list ? `🛒 ${list.label}` : '🛒 Liste de courses') + (sf ? ` — ${sf.name}` : '')];
  for (const group of grouped) {
    lines.push('', `${group.aisle.icon} ${group.aisle.name}`);
    for (const item of group.items) {
      const box = item.checked ? '[x]' : '[ ]';
      const qty = formatQuantityUnit(item.quantity, item.unit);
      const badge = item.added_by_source ? ` (ajouté par ${item.added_by_source})` : '';
      const shop = item.store_name && !sf ? ` @${item.store_name}` : '';
      lines.push(`  ${box} ${item.name} — ${qty}${shop}${badge}`);
    }
  }
  return lines.join('\n');
}

module.exports = {
  getShoppingList,
  addItems,
  addRecipeToList,
  toggleItemById,
  updateItemById,
  deleteItemById,
  checkItemsByName,
  removeItemsByName,
  setStoreByName,
  clearChecked,
  exportText,
};
