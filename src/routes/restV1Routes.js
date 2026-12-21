const express = require('express');
const { requireBearerApiKey } = require('../auth/apiKeys');
const recipesService = require('../services/recipesService');
const shoppingService = require('../services/shoppingService');
const storesService = require('../services/storesService');
const listsService = require('../services/listsService');
const { buildOpenApiSpec } = require('../openapi/spec');

const router = express.Router();

// CORS volontairement fermé par défaut sur /api/v1 : aucun en-tête Access-Control-Allow-Origin

function wrap(fn) {
  return (req, res, next) => {
    try {
      const r = fn(req, res, next);
      if (r && typeof r.then === 'function') r.catch(next);
    } catch (err) {
      next(err);
    }
  };
}

// ── Spécification OpenAPI 3.1 et documentation interactive Scalar (publiques) ─
router.get('/openapi.json', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.json(buildOpenApiSpec());
});

router.get('/docs', (_req, res) => {
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self' https://cdn.jsdelivr.net; script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net; style-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net https://fonts.googleapis.com; font-src 'self' data: https://cdn.jsdelivr.net https://fonts.gstatic.com; img-src 'self' data: https:; connect-src 'self';"
  );
  res.type('html').send(`<!doctype html>
<html lang="fr">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Documentation API Food v1</title>
    <style>body { margin: 0; background: #0f0b2e; }</style>
  </head>
  <body>
    <script
      id="api-reference"
      data-url="/api/v1/openapi.json"
      data-configuration='{"theme":"purple","darkMode":true}'
    ></script>
    <script src="https://cdn.jsdelivr.net/npm/@scalar/api-reference"></script>
  </body>
</html>`);
});

// ── Routes protégées par clé Bearer personnelle ────────────────────────────────
router.use(requireBearerApiKey);

// Liste visée : list_id ou date (YYYY-MM-DD, « demain », « samedi »…) en query ou dans le corps.
// Sans précision : la prochaine liste du calendrier.
function listRef(req) {
  const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
  const listId = body.list_id ?? req.query.list_id;
  return {
    listId: listId !== undefined && listId !== null && listId !== '' ? Number(listId) : null,
    date: body.date ?? req.query.date ?? null,
  };
}

router.get('/lists', wrap((req, res) => {
  res.json(listsService.listLists(req.user.id, { from: req.query.from || null, to: req.query.to || null }));
}));

router.post('/lists', wrap((req, res) => {
  const result = listsService.createList(req.user.id, { date: req.body?.date, name: req.body?.name }, { source: req.apiKey.name });
  res.status(result.created ? 201 : 200).json(result);
}));

router.patch('/lists/:id', wrap((req, res) => {
  const list = listsService.updateList(req.user.id, req.params.id, { date: req.body?.date, name: req.body?.name }, { source: req.apiKey.name });
  res.json({ list });
}));

router.delete('/lists/:id', wrap((req, res) => {
  const list = listsService.deleteList(req.user.id, req.params.id, { source: req.apiKey.name });
  res.json({ deleted: list });
}));

// Magasins : un article peut être rattaché à un magasin, sinon il s'achète partout
router.get('/stores', wrap((req, res) => {
  res.json({ stores: storesService.listStores(req.user.id) });
}));

router.post('/stores', wrap((req, res) => {
  const result = storesService.createStore(req.user.id, { name: req.body?.name }, { source: req.apiKey.name });
  res.status(result.created ? 201 : 200).json(result);
}));

router.patch('/stores/:id', wrap((req, res) => {
  res.json({ store: storesService.updateStore(req.user.id, req.params.id, req.body ?? {}, { source: req.apiKey.name }) });
}));

router.delete('/stores/:id', wrap((req, res) => {
  res.json({ deleted: storesService.deleteStore(req.user.id, req.params.id, { source: req.apiKey.name }) });
}));

router.get('/shopping-list/items', wrap((req, res) => {
  res.json(shoppingService.getShoppingList(req.user.id, { ...listRef(req), store: req.query.store || null }));
}));

router.post('/shopping-list/items', wrap((req, res) => {
  const raw = Array.isArray(req.body?.items)
    ? req.body.items
    : (Array.isArray(req.body) ? req.body : (req.body?.name || req.body?.nom ? [req.body] : []));
  const store = !Array.isArray(req.body) && req.body?.items ? req.body.store : undefined;
  const result = shoppingService.addItems(req.user.id, raw, { source: req.apiKey.name, ...listRef(req), store });
  res.status(201).json(result);
}));

router.post('/shopping-list/items/check', wrap((req, res) => {
  const names = req.body?.names;
  if (!Array.isArray(names) || names.length === 0) {
    return res.status(400).json({ error: 'Le champ « names » (liste de noms) est requis' });
  }
  const checked = req.body?.checked !== undefined ? Boolean(req.body.checked) : true;
  const result = shoppingService.checkItemsByName(req.user.id, names, checked, { source: req.apiKey.name, ...listRef(req) });
  res.json(result);
}));

router.post('/shopping-list/items/store', wrap((req, res) => {
  const names = req.body?.names;
  if (!Array.isArray(names) || names.length === 0) {
    return res.status(400).json({ error: 'Le champ « names » (liste de noms) est requis' });
  }
  const result = shoppingService.setStoreByName(req.user.id, names, req.body?.store ?? null, { source: req.apiKey.name, ...listRef(req) });
  res.json(result);
}));

router.delete('/shopping-list/items', wrap((req, res) => {
  const names = req.body?.names || (req.query.names ? String(req.query.names).split(',') : null);
  if (!Array.isArray(names) || names.length === 0) {
    return res.status(400).json({ error: 'Le champ « names » (liste de noms à supprimer) est requis' });
  }
  const result = shoppingService.removeItemsByName(req.user.id, names, { source: req.apiKey.name, ...listRef(req) });
  res.json(result);
}));

router.post('/shopping-list/clear-checked', wrap((req, res) => {
  const result = shoppingService.clearChecked(req.user.id, { source: req.apiKey.name, ...listRef(req) });
  res.json(result);
}));

router.get('/recipes', wrap((req, res) => {
  const q = String(req.query.q || '');
  const includePublic = String(req.query.public || '').toLowerCase() === 'true' || req.query.public === '1';
  const recipes = recipesService.searchRecipes(req.user.id, { q, includePublic });
  res.json({ recipes });
}));

router.post('/recipes', wrap((req, res) => {
  const recipe = recipesService.createRecipe(req.user.id, req.body ?? {}, { source: req.apiKey.name });
  res.status(201).json({ recipe });
}));

function parseRecipeId(req, res) {
  const recipeId = parseInt(req.params.id, 10);
  if (!Number.isInteger(recipeId) || recipeId <= 0) {
    res.status(400).json({ error: 'Identifiant de recette invalide' });
    return null;
  }
  return recipeId;
}

router.patch('/recipes/:id', wrap((req, res) => {
  const recipeId = parseRecipeId(req, res);
  if (!recipeId) return;
  const result = recipesService.patchOwnRecipe(req.user.id, { recipeId }, req.body ?? {}, { source: req.apiKey.name });
  res.json(result);
}));

router.delete('/recipes/:id', wrap((req, res) => {
  const recipeId = parseRecipeId(req, res);
  if (!recipeId) return;
  const deleted = recipesService.deleteOwnRecipe(req.user.id, { recipeId }, { source: req.apiKey.name });
  res.json({ deleted });
}));

router.post('/recipes/:id/add-to-list', wrap((req, res) => {
  const recipeId = parseInt(req.params.id, 10);
  if (!Number.isInteger(recipeId) || recipeId <= 0) {
    return res.status(400).json({ error: 'Identifiant de recette invalide' });
  }
  const servings = req.body?.servings;
  const result = shoppingService.addRecipeToList(
    req.user.id,
    { recipeId, servings, ...listRef(req) },
    { source: req.apiKey.name }
  );
  res.json(result);
}));

module.exports = router;
