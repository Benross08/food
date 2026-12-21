const express = require('express');
const { z } = require('zod');
const { McpServer } = require('@modelcontextprotocol/sdk/server/mcp.js');
const { StreamableHTTPServerTransport } = require('@modelcontextprotocol/sdk/server/streamableHttp.js');
const {
  resolveApiKey,
  checkKeyRateLimit,
  extractBearerKey,
} = require('../auth/apiKeys');
const shoppingService = require('../services/shoppingService');
const recipesService = require('../services/recipesService');
const listsService = require('../services/listsService');
const storesService = require('../services/storesService');
const dates = require('../services/dates');

const STORE_DESC = "Magasin où acheter (ex. « Migros », « Coop », « Marché »). Un magasin inconnu est créé automatiquement. « partout » ou chaîne vide = n'importe quel magasin (l'utilisateur peut aussi tout acheter au même endroit). Sans précision, l'article n'est rattaché à aucun magasin.";

const DATE_DESC = "Jour de la liste de courses visée : AAAA-MM-JJ (ex. 2026-12-20), « aujourd'hui », « demain », « après-demain » ou un jour de la semaine (« samedi » = le prochain samedi, aujourd'hui inclus). Sans date : la prochaine liste prévue dans le calendrier.";

function dateField() {
  return z.string().max(40).optional().describe(DATE_DESC);
}

function listInfo(list) {
  if (!list) return null;
  return { id: list.id, date: list.date, jour: list.date_long, relatif: list.relative, nom: list.name || null };
}

function jsonResult(data) {
  return {
    content: [
      {
        type: 'text',
        text: JSON.stringify(data, null, 2),
      },
    ],
  };
}

function errorResult(err) {
  return {
    isError: true,
    content: [
      {
        type: 'text',
        text: `Erreur : ${err?.message || 'Opération impossible'}`,
      },
    ],
  };
}

function createMcpServerForUser(user, keyName) {
  const server = new McpServer({
    name: 'food-benross',
    version: '1.1.0',
  });

  // 1. add_shopping_items
  server.tool(
    'add_shopping_items',
    'Ajoute un ou plusieurs articles à une liste de courses de l’utilisateur, éventuellement rattachés à un magasin (« store »). L’utilisateur peut avoir plusieurs listes, chacune rattachée à un jour du calendrier : passez « date » pour viser un jour précis (la liste est créée si besoin), sinon la prochaine liste prévue est utilisée. Fusionne automatiquement les quantités si un article non coché du même ingrédient existe déjà avec une unité compatible (g/kg, ml/l, pièces). Un article inconnu est ajouté au catalogue d’ingrédients de Food (rayon détecté automatiquement, ou celui fourni) ; la réponse liste ces créations dans created_ingredients.',
    {
      items: z
        .array(
          z.object({
            name: z.string().min(1).max(120).describe("Nom de l'article (ex: Tomates, Lait, Œufs)"),
            quantity: z.number().positive().optional().default(1).describe('Quantité souhaitée (défaut: 1)'),
            unit: z.string().max(30).optional().default('').describe('Unité optionnelle (g, kg, ml, l, pièce, gousse, c. à soupe…)'),
            aisle: z.string().max(60).optional().describe('Rayon optionnel (ex: Fruits & Légumes). Détecté automatiquement sinon.'),
            store: z.string().max(40).optional().describe(`Magasin propre à cet article (prioritaire sur « store » global). ${STORE_DESC}`),
          })
        )
        .min(1)
        .describe('Liste des articles à ajouter'),
      date: z.string().max(40).optional().describe(`${DATE_DESC} Si aucune liste n'existe ce jour-là, elle est créée automatiquement.`),
      store: z.string().max(40).optional().describe(`Magasin appliqué à tous les articles ajoutés. ${STORE_DESC}`),
    },
    async ({ items, date, store }) => {
      try {
        const result = shoppingService.addItems(user.id, items, { source: keyName, date, store });
        return jsonResult({
          message: `${result.added.length} article(s) ajouté(s), ${result.merged.length} fusionné(s) dans la liste du ${result.list.list.date_long}${result.created_ingredients.length ? `, ${result.created_ingredients.length} nouvel(s) ingrédient(s) créé(s) dans le catalogue` : ''}.`,
          liste: listInfo(result.list.list),
          created_ingredients: result.created_ingredients,
          added: result.added,
          merged: result.merged,
          counts: result.list.counts,
        });
      } catch (err) {
        return errorResult(err);
      }
    }
  );

  // 2. get_shopping_list
  server.tool(
    'get_shopping_list',
    'Récupère une liste de courses de l’utilisateur (par défaut la prochaine prévue dans le calendrier, ou celle du jour demandé via « date »), regroupée par rayon, avec le détail des articles cochés et non cochés et le magasin de chaque article (store_name, null = n’importe quel magasin). Avec « store », ne renvoie que ce qu’il faut acheter dans ce magasin (ses articles + ceux à acheter partout). Pour connaître toutes les listes et leurs dates, utilisez list_shopping_lists.',
    {
      date: dateField(),
      store: z.string().max(40).optional().describe('Filtre optionnel : nom du magasin où l’utilisateur fait ses courses.'),
    },
    async ({ date, store }) => {
      try {
        const list = shoppingService.getShoppingList(user.id, { date, store });
        if (!list.list) {
          return jsonResult({ message: 'Aucune liste de courses prévue. Ajoutez des articles (avec ou sans date) pour en créer une.', aujourd_hui: dates.todayISO(), ...list });
        }
        return jsonResult({ liste: listInfo(list.list), magasin_filtre: list.store_filter, magasins: list.stores, items: list.items, grouped: list.grouped, counts: list.counts });
      } catch (err) {
        return errorResult(err);
      }
    }
  );

  // 3a. check_items
  server.tool(
    'check_items',
    'Coche (ou décoche si checked=false) un ou plusieurs articles de la liste de courses en les recherchant par nom.',
    {
      names: z
        .array(z.string().min(1))
        .min(1)
        .describe("Noms des articles à cocher ou décocher (ex: ['Tomates', 'Lait'])"),
      checked: z
        .boolean()
        .optional()
        .default(true)
        .describe('true pour cocher les articles (défaut), false pour les décocher'),
      date: dateField(),
    },
    async ({ names, checked, date }) => {
      try {
        const result = shoppingService.checkItemsByName(user.id, names, checked, { source: keyName, date });
        return jsonResult({
          liste: listInfo(result.list.list),
          updated_count: result.updated_count,
          updated_names: result.updated_names,
          counts: result.list.counts,
        });
      } catch (err) {
        return errorResult(err);
      }
    }
  );

  // 3b. remove_items
  server.tool(
    'remove_items',
    'Supprime définitivement un ou plusieurs articles de la liste de courses en les recherchant par nom.',
    {
      names: z
        .array(z.string().min(1))
        .min(1)
        .describe("Noms des articles à supprimer (ex: ['Beurre'])"),
      date: dateField(),
    },
    async ({ names, date }) => {
      try {
        const result = shoppingService.removeItemsByName(user.id, names, { source: keyName, date });
        return jsonResult({
          liste: listInfo(result.list.list),
          removed_count: result.removed_count,
          removed_names: result.removed_names,
          counts: result.list.counts,
        });
      } catch (err) {
        return errorResult(err);
      }
    }
  );

  // 4. clear_checked
  server.tool(
    'clear_checked',
    'Supprime tous les articles déjà cochés d’une liste de courses de l’utilisateur (la prochaine prévue, ou celle du jour indiqué).',
    { date: dateField() },
    async ({ date }) => {
      try {
        const result = shoppingService.clearChecked(user.id, { source: keyName, date });
        return jsonResult({
          liste: listInfo(result.list.list),
          removed_count: result.removed_count,
          counts: result.list.counts,
        });
      } catch (err) {
        return errorResult(err);
      }
    }
  );

  // 5. add_recipe
  server.tool(
    'add_recipe',
    'Crée une recette complète dans le carnet personnel de l’utilisateur (privée par défaut) avec ingrédients structurés, étapes et nombre de portions. Les ingrédients qui n’existent pas encore dans Food sont créés automatiquement dans le catalogue (rayon détecté ou fourni via « aisle ») ; la réponse les liste dans created_ingredients.',
    {
      title: z.string().min(1).max(150).describe('Nom de la recette'),
      servings: z.number().int().min(1).max(100).optional().default(4).describe('Nombre de portions (défaut: 4)'),
      prep_time_min: z.number().int().min(0).optional().default(0).describe('Temps de préparation en minutes'),
      cook_time_min: z.number().int().min(0).optional().default(0).describe('Temps de cuisson en minutes'),
      image_url: z.string().optional().default('').describe('URL directe optionnelle d’une photo (https://…, idéalement un lien qui finit par .jpg/.png/.webp).'),
      tags: z.array(z.string()).optional().default([]).describe('Tags optionnels (ex: ["rapide", "italien"])'),
      is_public: z.boolean().optional().default(false).describe('Publier dans la communauté (défaut: false, recette privée)'),
      ingredients: z
        .array(
          z.object({
            name: z.string().min(1).max(120).describe("Nom simple et générique de l'ingrédient, tel qu'on l'achète (ex : « Bœuf haché », « Sucre roux »). Un seul ingrédient par ligne : pas d'alternatives « X ou Y » ni de précisions entre parenthèses. Un ingrédient inconnu de Food est créé automatiquement et rangé dans le bon rayon."),
            quantity: z.number().positive().describe('Quantité'),
            unit: z.string().max(30).optional().default('').describe('Unité (g, kg, ml, cl, dl, l, pièce, gousse, c. à soupe…)'),
            aisle: z.string().max(60).optional().describe('Rayon optionnel (Fruits & Légumes, Viandes & Poissons, Produits laitiers & Œufs, Boulangerie, Épicerie salée, Épicerie sucrée, Condiments & Épices, Surgelés, Boissons)'),
          })
        )
        .min(1)
        .describe('Ingrédients structurés de la recette'),
      steps: z
        .array(z.string().min(1))
        .min(1)
        .describe('Étapes de préparation dans l’ordre'),
    },
    async (args) => {
      try {
        const recipe = recipesService.createRecipe(user.id, args, { source: keyName });
        return jsonResult({ created_ingredients: recipe.created_ingredients, recipe });
      } catch (err) {
        return errorResult(err);
      }
    }
  );

  // 6. search_recipes
  server.tool(
    'search_recipes',
    'Recherche dans les recettes personnelles de l’utilisateur (et dans les recettes publiques de la communauté si public=true).',
    {
      query: z.string().optional().default('').describe('Mot-clé de recherche (titre, ingrédient ou tag). Vide pour tout lister.'),
      public: z.boolean().optional().default(false).describe('Mettre à true pour inclure aussi les recettes publiques de la communauté.'),
    },
    async ({ query, public: includePublic }) => {
      try {
        const recipes = recipesService.searchRecipes(user.id, { q: query, includePublic });
        return jsonResult({
          count: recipes.length,
          recipes,
        });
      } catch (err) {
        return errorResult(err);
      }
    }
  );

  // 7. add_recipe_to_list
  server.tool(
    'add_recipe_to_list',
    'Ajoute tous les ingrédients d’une recette (par son ID ou son nom) à la liste de courses (la prochaine prévue, ou celle du jour indiqué via « date ») pour N portions, avec recalcul des quantités et fusion/conversion automatique.',
    {
      recipe_id: z.number().int().positive().optional().describe('Identifiant numérique de la recette'),
      recipe_name: z.string().min(1).optional().describe('Nom (ou partie du nom) de la recette si recipe_id n’est pas fourni'),
      servings: z.number().int().min(1).max(100).optional().describe('Nombre de portions souhaité (par défaut : portions de la recette)'),
      date: z.string().max(40).optional().describe(`${DATE_DESC} Si aucune liste n'existe ce jour-là, elle est créée automatiquement.`),
      store: z.string().max(40).optional().describe(`Magasin pour tous les ingrédients de la recette. ${STORE_DESC}`),
    },
    async ({ recipe_id, recipe_name, servings, date, store }) => {
      try {
        const result = shoppingService.addRecipeToList(
          user.id,
          { recipeId: recipe_id, recipeName: recipe_name, servings, date, store },
          { source: keyName }
        );
        return jsonResult({
          liste: listInfo(result.list.list),
          recipe: result.recipe,
          added_count: result.added.length,
          merged_count: result.merged.length,
          added: result.added,
          merged: result.merged,
          counts: result.list.counts,
        });
      } catch (err) {
        return errorResult(err);
      }
    }
  );

  // 8. update_recipe
  const ingredientSchema = z.object({
    name: z.string().min(1).max(120).describe("Nom simple et générique de l'ingrédient, tel qu'on l'achète (ex : « Bœuf haché », « Sucre roux »). Un seul ingrédient par ligne : pas d'alternatives « X ou Y » ni de précisions entre parenthèses. Un ingrédient inconnu de Food est créé automatiquement et rangé dans le bon rayon."),
    quantity: z.number().positive().describe('Quantité'),
    unit: z.string().max(30).optional().default('').describe('Unité (g, kg, ml, cl, dl, l, pièce, gousse, c. à soupe…)'),
    aisle: z.string().max(60).optional().describe('Rayon optionnel'),
  });

  server.tool(
    'update_recipe',
    'Modifie une recette du carnet personnel de l’utilisateur (trouvée par ID ou par nom). Seuls les champs fournis changent. Permet notamment d’ajouter, changer ou retirer la photo (image_url). Attention : « ingredients » et « steps » remplacent la liste entière ; utilisez search_recipes pour lire la recette actuelle avant de les modifier.',
    {
      recipe_id: z.number().int().positive().optional().describe('Identifiant numérique de la recette'),
      recipe_name: z.string().min(1).optional().describe('Nom (ou partie du nom) de la recette si recipe_id n’est pas fourni'),
      title: z.string().min(1).max(150).optional().describe('Nouveau nom'),
      image_url: z.string().max(1000).optional().describe('URL directe d’une photo (https://…, idéalement un lien qui finit par .jpg/.png/.webp). Chaîne vide pour retirer la photo.'),
      servings: z.number().int().min(1).max(100).optional().describe('Nombre de portions'),
      prep_time_min: z.number().int().min(0).optional().describe('Temps de préparation en minutes'),
      cook_time_min: z.number().int().min(0).optional().describe('Temps de cuisson en minutes'),
      tags: z.array(z.string()).optional().describe('Nouvelle liste complète de tags'),
      is_public: z.boolean().optional().describe('true pour publier dans la communauté, false pour rendre privée'),
      ingredients: z.array(ingredientSchema).min(1).optional().describe('Nouvelle liste COMPLÈTE des ingrédients (remplace l’ancienne)'),
      steps: z.array(z.string().min(1)).min(1).optional().describe('Nouvelle liste COMPLÈTE des étapes (remplace l’ancienne)'),
    },
    { title: 'Modifier une recette', destructiveHint: false, idempotentHint: true },
    async ({ recipe_id, recipe_name, ...changes }) => {
      try {
        const result = recipesService.patchOwnRecipe(
          user.id,
          { recipeId: recipe_id, recipeName: recipe_name },
          changes,
          { source: keyName }
        );
        return jsonResult({
          message: `Recette « ${result.recipe.title} » mise à jour (${result.changed.join(', ')}).`,
          changed: result.changed,
          created_ingredients: result.recipe.created_ingredients,
          recipe: result.recipe,
        });
      } catch (err) {
        return errorResult(err);
      }
    }
  );

  // 9. delete_recipe
  server.tool(
    'delete_recipe',
    'Supprime définitivement une recette du carnet personnel de l’utilisateur (trouvée par ID ou par nom). Irréversible : confirmez avec l’utilisateur avant d’appeler cet outil. Si plusieurs recettes correspondent au nom, rien n’est supprimé et la liste des candidates est renvoyée.',
    {
      recipe_id: z.number().int().positive().optional().describe('Identifiant numérique de la recette'),
      recipe_name: z.string().min(1).optional().describe('Nom exact (ou partie du nom) de la recette si recipe_id n’est pas fourni'),
    },
    { title: 'Supprimer une recette', destructiveHint: true, idempotentHint: false },
    async ({ recipe_id, recipe_name }) => {
      try {
        const deleted = recipesService.deleteOwnRecipe(
          user.id,
          { recipeId: recipe_id, recipeName: recipe_name },
          { source: keyName }
        );
        return jsonResult({ message: `Recette « ${deleted.title} » supprimée.`, deleted });
      } catch (err) {
        return errorResult(err);
      }
    }
  );

  // 10. list_shopping_lists
  server.tool(
    'list_shopping_lists',
    'Tableau de bord des listes de courses : renvoie la date du jour (fuseau de l’utilisateur), toutes les listes planifiées dans le calendrier avec leur date, nom, nombre d’articles restants/cochés et un aperçu, ainsi que l’identifiant de la prochaine liste. À appeler quand l’utilisateur parle de ses listes, de son planning de courses, ou pour savoir quels jours ont une liste.',
    {
      from: z.string().max(40).optional().describe('Date de début optionnelle (AAAA-MM-JJ, « aujourd\'hui »…). Mettre « aujourd\'hui » pour ne voir que les listes à venir.'),
      to: z.string().max(40).optional().describe('Date de fin optionnelle (AAAA-MM-JJ…)'),
    },
    { title: 'Voir toutes les listes de courses', readOnlyHint: true },
    async ({ from, to }) => {
      try {
        const overview = listsService.listLists(user.id, { from, to });
        return jsonResult(overview);
      } catch (err) {
        return errorResult(err);
      }
    }
  );

  // 11. create_shopping_list
  server.tool(
    'create_shopping_list',
    'Planifie une nouvelle liste de courses (vide) pour un jour du calendrier, avec un nom optionnel (ex. « Marché », « Repas de Noël »). Il ne peut y avoir qu’une liste par jour : si elle existe déjà, elle est renvoyée (et renommée si un nom est fourni). Inutile avant add_shopping_items, qui crée la liste du jour demandé automatiquement.',
    {
      date: z.string().min(1).max(40).describe("Jour de la liste : AAAA-MM-JJ, « aujourd'hui », « demain » ou un jour de la semaine."),
      name: z.string().max(80).optional().describe('Nom optionnel de la liste'),
    },
    { title: 'Planifier une liste de courses', destructiveHint: false, idempotentHint: true },
    async ({ date, name }) => {
      try {
        const result = listsService.createList(user.id, { date, name }, { source: keyName });
        return jsonResult({
          message: result.created
            ? `Liste créée pour ${result.list.date_long}.`
            : `Une liste existait déjà pour ${result.list.date_long}.`,
          created: result.created,
          liste: result.list,
        });
      } catch (err) {
        return errorResult(err);
      }
    }
  );

  // 12. update_shopping_list
  server.tool(
    'update_shopping_list',
    'Renomme une liste de courses ou la déplace à un autre jour du calendrier (avec tous ses articles). La liste est désignée par son jour actuel (« date ») ou par son identifiant.',
    {
      date: z.string().max(40).optional().describe(`Jour actuel de la liste. ${DATE_DESC}`),
      list_id: z.number().int().positive().optional().describe('Identifiant de la liste (alternative à date)'),
      new_date: z.string().max(40).optional().describe('Nouveau jour (AAAA-MM-JJ, « demain », « samedi »…)'),
      name: z.string().max(80).optional().describe('Nouveau nom (chaîne vide pour retirer le nom)'),
    },
    { title: 'Modifier une liste de courses', destructiveHint: false, idempotentHint: true },
    async ({ date, list_id, new_date, name }) => {
      try {
        const row = listsService.resolveList(user.id, { listId: list_id, date });
        if (!row) throw listsService.httpError(404, 'Aucune liste de courses prévue.');
        const list = listsService.updateList(user.id, row.id, { date: new_date, name }, { source: keyName });
        return jsonResult({ message: `Liste mise à jour : ${list.date_long}${list.name ? ` (« ${list.name} »)` : ''}.`, liste: list });
      } catch (err) {
        return errorResult(err);
      }
    }
  );

  // 13. delete_shopping_list
  server.tool(
    'delete_shopping_list',
    'Supprime définitivement une liste de courses du calendrier et tous ses articles. Irréversible : confirmez avec l’utilisateur avant d’appeler cet outil.',
    {
      date: z.string().max(40).optional().describe("Jour de la liste à supprimer (AAAA-MM-JJ, « demain », « samedi »…)"),
      list_id: z.number().int().positive().optional().describe('Identifiant de la liste (alternative à date)'),
    },
    { title: 'Supprimer une liste de courses', destructiveHint: true, idempotentHint: false },
    async ({ date, list_id }) => {
      try {
        if (!date && !list_id) throw listsService.httpError(400, 'Précisez date ou list_id.');
        const row = listsService.resolveList(user.id, { listId: list_id, date });
        const deleted = listsService.deleteList(user.id, row.id, { source: keyName });
        return jsonResult({ message: `Liste du ${deleted.date_long} supprimée (${deleted.counts.total} article(s)).`, deleted });
      } catch (err) {
        return errorResult(err);
      }
    }
  );

  // 14. list_stores
  server.tool(
    'list_stores',
    'Liste les magasins de l’utilisateur (Migros, Coop, marché…). Chaque article d’une liste peut être rattaché à l’un d’eux ; les articles sans magasin s’achètent n’importe où.',
    {},
    { title: 'Voir les magasins', readOnlyHint: true },
    async () => {
      try {
        return jsonResult({ magasins: storesService.listStores(user.id) });
      } catch (err) {
        return errorResult(err);
      }
    }
  );

  // 15. set_items_store
  server.tool(
    'set_items_store',
    'Choisit dans quel magasin acheter un ou plusieurs articles déjà présents dans une liste (recherche par nom). Passer store « partout » (ou vide) pour retirer le magasin : l’article pourra être acheté n’importe où.',
    {
      names: z.array(z.string().min(1)).min(1).describe("Noms des articles (ex: ['Tomates', 'Lait'])"),
      store: z.string().max(40).describe(STORE_DESC),
      date: dateField(),
    },
    { title: 'Ranger des articles par magasin', destructiveHint: false, idempotentHint: true },
    async ({ names, store, date }) => {
      try {
        const result = shoppingService.setStoreByName(user.id, names, store, { source: keyName, date });
        return jsonResult({
          message: `${result.updated_count} article(s) ${result.store ? `à acheter chez ${result.store}` : 'à acheter n’importe où'}.`,
          liste: listInfo(result.list.list),
          updated_names: result.updated_names,
          magasins: result.list.stores,
        });
      } catch (err) {
        return errorResult(err);
      }
    }
  );

  return server;
}

async function handleMcpRequest(req, res, resolved) {
  const rl = checkKeyRateLimit(resolved.keyId);
  res.setHeader('X-RateLimit-Limit', String(rl.limit));
  res.setHeader('X-RateLimit-Remaining', String(rl.remaining));
  res.setHeader('X-RateLimit-Reset', String(rl.resetAt));
  if (!rl.allowed) {
    return res.status(429).json({
      jsonrpc: '2.0',
      error: { code: -32029, message: 'Limite de requêtes atteinte pour cette clé.' },
      id: null,
    });
  }

  if (req.method === 'GET' || req.method === 'DELETE') {
    return res.status(405).json({
      jsonrpc: '2.0',
      error: { code: -32000, message: 'Method not allowed in stateless Streamable HTTP mode.' },
      id: null,
    });
  }

  const server = createMcpServerForUser(resolved.user, resolved.keyName);
  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
  });

  res.on('close', () => {
    transport.close().catch(() => {});
    server.close().catch(() => {});
  });

  try {
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  } catch (err) {
    console.error('MCP transport error:', err);
    if (!res.headersSent) {
      res.status(500).json({
        jsonrpc: '2.0',
        error: { code: -32603, message: 'Internal server error' },
        id: null,
      });
    }
  }
}

function createMcpRouter() {
  const router = express.Router();

  // Route /mcp avec header Authorization: Bearer <key> -> 401 si invalide/révoquée
  router.all('/', async (req, res) => {
    const rawKey = extractBearerKey(req);
    const resolved = resolveApiKey(rawKey);
    if (!resolved) {
      return res.status(401).json({ error: 'Clé MCP manquante, invalide ou révoquée' });
    }
    await handleMcpRequest(req, res, resolved);
  });

  // Route /mcp/:key (clients qui ne gèrent qu'une URL) -> 404 si invalide/révoquée
  router.all('/:key', async (req, res) => {
    const resolved = resolveApiKey(req.params.key);
    if (!resolved) {
      return res.status(404).json({ error: 'Not found' });
    }
    await handleMcpRequest(req, res, resolved);
  });

  return router;
}

module.exports = { createMcpRouter };
