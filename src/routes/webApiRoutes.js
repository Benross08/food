const express = require('express');
const { requireWebAuth, requireAdmin } = require('../auth/session');
const apiKeys = require('../auth/apiKeys');
const aislesService = require('../services/aislesService');
const ingredientsService = require('../services/ingredientsService');
const recipesService = require('../services/recipesService');
const shoppingService = require('../services/shoppingService');
const listsService = require('../services/listsService');
const storesService = require('../services/storesService');
const adminStatsService = require('../services/adminStatsService');

// Référence de liste lue dans la requête : list_id prioritaire, sinon date (YYYY-MM-DD)
function listRef(req) {
  const src = { ...(req.query || {}), ...(req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {}) };
  return {
    listId: src.list_id !== undefined && src.list_id !== null && src.list_id !== '' ? Number(src.list_id) : null,
    date: src.date || null,
  };
}

const router = express.Router();

function wrap(fn) {
  return (req, res, next) => {
    try {
      const result = fn(req, res, next);
      if (result && typeof result.then === 'function') {
        result.catch(next);
      }
    } catch (err) {
      next(err);
    }
  };
}

// Toutes les routes ci-dessous nécessitent une session web valide
router.use(requireWebAuth);

// ── Rayons & Ingrédients ───────────────────────────────────────────────────────
router.get('/aisles', wrap((_req, res) => {
  res.json({ aisles: aislesService.listAisles() });
}));

router.get('/ingredients', wrap((req, res) => {
  res.json({ ingredients: ingredientsService.listIngredients(req.query.q || '') });
}));

// Création d'un ingrédient depuis le sélecteur (rayon fourni ou détecté automatiquement)
router.post('/ingredients', wrap((req, res) => {
  const name = String(req.body?.name || '').trim();
  if (!name || name.length > 120) {
    return res.status(400).json({ error: "Nom d'ingrédient invalide (1–120 caractères)" });
  }
  const result = ingredientsService.createIngredient({
    name,
    aisleId: req.body?.aisle_id || null,
    defaultUnit: req.body?.default_unit || '',
  });
  res.status(result.created ? 201 : 200).json(result);
}));

// ── Recettes personnelles ──────────────────────────────────────────────────────
router.get('/recipes', wrap((req, res) => {
  res.json({ recipes: recipesService.listUserRecipes(req.user.id, { q: req.query.q || '' }) });
}));

router.post('/recipes', wrap((req, res) => {
  const recipe = recipesService.createRecipe(req.user.id, req.body ?? {});
  res.status(201).json({ recipe });
}));

router.get('/recipes/:id', wrap((req, res) => {
  const recipe = recipesService.getRecipe(req.params.id, req.user);
  res.json({ recipe });
}));

router.put('/recipes/:id', wrap((req, res) => {
  const recipe = recipesService.updateRecipe(
    req.params.id,
    req.user.id,
    req.user.role === 'admin',
    req.body ?? {}
  );
  res.json({ recipe });
}));

router.patch('/recipes/:id/publish', wrap((req, res) => {
  const recipe = recipesService.setPublicStatus(
    req.params.id,
    req.user.id,
    req.user.role === 'admin',
    Boolean(req.body?.is_public)
  );
  res.json({ recipe });
}));

router.delete('/recipes/:id', wrap((req, res) => {
  recipesService.deleteRecipe(req.params.id, req.user.id, req.user.role === 'admin');
  res.json({ ok: true });
}));

router.post('/recipes/:id/add-to-list', wrap((req, res) => {
  const servings = req.body?.servings;
  const result = shoppingService.addRecipeToList(req.user.id, {
    recipeId: Number(req.params.id),
    servings,
    ...listRef(req),
  });
  res.json(result);
}));

// ── Communauté (recettes publiques) ────────────────────────────────────────────
router.get('/community/recipes', wrap((req, res) => {
  res.json({ recipes: recipesService.listPublicRecipes({ q: req.query.q || '' }) });
}));

router.post('/community/recipes/:id/copy', wrap((req, res) => {
  const recipe = recipesService.copyPublicRecipe(req.params.id, req.user.id);
  res.status(201).json({ recipe });
}));

// ── Listes datées (calendrier & tableau de bord) ──────────────────────────────
router.get('/lists', wrap((req, res) => {
  res.json(listsService.listLists(req.user.id, { from: req.query.from || null, to: req.query.to || null }));
}));

router.post('/lists', wrap((req, res) => {
  const result = listsService.createList(req.user.id, { date: req.body?.date, name: req.body?.name });
  res.status(result.created ? 201 : 200).json(result);
}));

router.patch('/lists/:id', wrap((req, res) => {
  const list = listsService.updateList(req.user.id, req.params.id, { date: req.body?.date, name: req.body?.name });
  res.json({ list });
}));

router.delete('/lists/:id', wrap((req, res) => {
  const list = listsService.deleteList(req.user.id, req.params.id);
  res.json({ ok: true, list });
}));

// ── Magasins ───────────────────────────────────────────────────────────────────
router.get('/stores', wrap((req, res) => {
  res.json({ stores: storesService.listStores(req.user.id) });
}));

router.post('/stores', wrap((req, res) => {
  const result = storesService.createStore(req.user.id, { name: req.body?.name });
  res.status(result.created ? 201 : 200).json(result);
}));

router.patch('/stores/:id', wrap((req, res) => {
  res.json({ store: storesService.updateStore(req.user.id, req.params.id, req.body ?? {}) });
}));

router.delete('/stores/:id', wrap((req, res) => {
  res.json({ ok: true, store: storesService.deleteStore(req.user.id, req.params.id) });
}));

// ── Liste de courses ───────────────────────────────────────────────────────────
router.get('/shopping-list', wrap((req, res) => {
  res.json(shoppingService.getShoppingList(req.user.id, listRef(req)));
}));

router.post('/shopping-list/items', wrap((req, res) => {
  const items = Array.isArray(req.body?.items) ? req.body.items : [req.body];
  const result = shoppingService.addItems(req.user.id, items, listRef(req));
  res.status(201).json(result);
}));

router.patch('/shopping-list/items/:id', wrap((req, res) => {
  const list = shoppingService.updateItemById(req.user.id, req.params.id, req.body ?? {});
  res.json(list);
}));

router.post('/shopping-list/items/:id/toggle', wrap((req, res) => {
  const checked = req.body?.checked;
  const list = shoppingService.toggleItemById(req.user.id, req.params.id, checked);
  res.json(list);
}));

router.delete('/shopping-list/items/:id', wrap((req, res) => {
  const list = shoppingService.deleteItemById(req.user.id, req.params.id);
  res.json(list);
}));

router.post('/shopping-list/clear-checked', wrap((req, res) => {
  const result = shoppingService.clearChecked(req.user.id, listRef(req));
  res.json(result);
}));

router.get('/shopping-list/export', wrap((req, res) => {
  res.json({ text: shoppingService.exportText(req.user.id, { ...listRef(req), store: req.query.store || null }) });
}));

// Synchronisation batch hors ligne (dernier écrit gagne, appliqué dans l'ordre)
router.post('/shopping-list/sync', wrap((req, res) => {
  const ops = Array.isArray(req.body?.operations) ? req.body.operations : [];
  const applied = [];
  let lastListId = null;
  for (const op of ops) {
    try {
      const opListId = op.payload?.list_id ? Number(op.payload.list_id) : null;
      if (opListId) lastListId = opListId;
      if (op.type === 'ADD_ITEM' && op.payload) {
        const { list_id: _l, ...item } = op.payload;
        shoppingService.addItems(req.user.id, [item], { listId: opListId });
        applied.push({ id: op.id, ok: true });
      } else if (op.type === 'TOGGLE_ITEM' && op.payload?.id) {
        shoppingService.toggleItemById(req.user.id, op.payload.id, op.payload.checked);
        applied.push({ id: op.id, ok: true });
      } else if (op.type === 'UPDATE_ITEM' && op.payload?.id) {
        const { id, list_id: _l, ...fields } = op.payload;
        shoppingService.updateItemById(req.user.id, id, fields);
        applied.push({ id: op.id, ok: true });
      } else if (op.type === 'DELETE_ITEM' && op.payload?.id) {
        shoppingService.deleteItemById(req.user.id, op.payload.id);
        applied.push({ id: op.id, ok: true });
      } else if (op.type === 'CLEAR_CHECKED') {
        shoppingService.clearChecked(req.user.id, { listId: opListId });
        applied.push({ id: op.id, ok: true });
      }
    } catch (e) {
      // Dernier écrit gagne : un article déjà supprimé ailleurs n'interrompt pas la sync
      applied.push({ id: op.id, ok: false, reason: e.message });
    }
  }
  let list;
  try {
    list = shoppingService.getShoppingList(req.user.id, { listId: req.body?.list_id || lastListId });
  } catch {
    list = shoppingService.getShoppingList(req.user.id);
  }
  res.json({ applied, list });
}));

// ── Clés d'accès IA ────────────────────────────────────────────────────────────
router.get('/keys', wrap((req, res) => {
  res.json({ keys: apiKeys.listApiKeys(req.user.id) });
}));

router.post('/keys', wrap((req, res) => {
  const created = apiKeys.createApiKey(req.user.id, req.body?.name);
  res.status(201).json({ key: created });
}));

router.delete('/keys/:id', wrap((req, res) => {
  const revoked = apiKeys.revokeApiKey(req.user.id, Number(req.params.id));
  if (!revoked) return res.status(404).json({ error: 'Clé introuvable ou déjà révoquée' });
  res.json({ ok: true });
}));

// ── Administration (admin food = admin grade) ──────────────────────────────────
router.get('/admin/stats', requireAdmin, wrap((_req, res) => {
  res.json(adminStatsService.getAdminStats());
}));

router.get('/admin/public-recipes', requireAdmin, wrap((_req, res) => {
  res.json({ recipes: recipesService.listPublicRecipes() });
}));

router.post('/admin/recipes/:id/unpublish', requireAdmin, wrap((req, res) => {
  const recipe = recipesService.setPublicStatus(req.params.id, req.user.id, true, false);
  res.json({ recipe });
}));

router.delete('/admin/recipes/:id', requireAdmin, wrap((req, res) => {
  recipesService.deleteRecipe(req.params.id, req.user.id, true);
  res.json({ ok: true });
}));

router.post('/admin/aisles', requireAdmin, wrap((req, res) => {
  const aisle = aislesService.createAisle(req.body ?? {});
  res.status(201).json({ aisle });
}));

router.put('/admin/aisles/:id', requireAdmin, wrap((req, res) => {
  const aisle = aislesService.updateAisle(req.params.id, req.body ?? {});
  res.json({ aisle });
}));

router.delete('/admin/aisles/:id', requireAdmin, wrap((req, res) => {
  aislesService.deleteAisle(req.params.id);
  res.json({ ok: true });
}));

module.exports = router;
