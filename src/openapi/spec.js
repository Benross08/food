const config = require('../config');

function buildOpenApiSpec() {
  return withStores(withDatedLists({
    openapi: '3.1.0',
    info: {
      title: 'API Food — Recettes & Liste de courses',
      version: '1.0.0',
      summary: 'API REST personnelle pour piloter sa liste de courses et ses recettes depuis une IA ou des automatisations.',
      description:
        "Cette API permet à un assistant IA (ChatGPT Actions, Raccourcis iPhone, scripts personnels) de consulter et modifier la liste de courses et les recettes d'un utilisateur food.benross.ch. Toutes les opérations nécessitent une clé personnelle dans l'en-tête `Authorization: Bearer <clé>`.",
      license: {
        name: 'MIT',
        identifier: 'MIT',
      },
    },
    servers: [
      {
        url: `${config.APP_URL}/api/v1`,
        description: 'Serveur de production food.benross.ch',
      },
    ],
    tags: [
      {
        name: 'Liste de courses',
        description: 'Gestion des articles de la liste de courses personnelle (ajout avec fusion intelligente, cochage, suppression).',
      },
      {
        name: 'Recettes',
        description: 'Recherche, création et ajout des ingrédients d’une recette à la liste de courses.',
      },
    ],
    security: [{ BearerAuth: [] }],
    paths: {
      '/shopping-list/items': {
        get: {
          tags: ['Liste de courses'],
          operationId: 'getShoppingListItems',
          summary: 'Consulter la liste de courses',
          description: 'Retourne tous les articles de la liste de courses de l’utilisateur, ainsi que leur regroupement par rayon et les compteurs (cochés / non cochés).',
          responses: {
            '200': {
              description: 'Liste de courses actuelle groupée par rayon',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ShoppingListResponse' },
                },
              },
            },
            '401': { $ref: '#/components/responses/UnauthorizedError' },
            '429': { $ref: '#/components/responses/RateLimitError' },
          },
        },
        post: {
          tags: ['Liste de courses'],
          operationId: 'addShoppingListItems',
          summary: 'Ajouter des articles à la liste de courses',
          description: 'Ajoute un ou plusieurs articles. Si un article non coché avec le même ingrédient et une unité compatible (g/kg, ml/l, pièces) existe déjà, leurs quantités sont fusionnées automatiquement.',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/AddShoppingItemsRequest' },
                example: {
                  items: [
                    { name: 'Tomates', quantity: 500, unit: 'g', aisle: 'Fruits & Légumes' },
                    { name: 'Lait', quantity: 1, unit: 'l' },
                  ],
                },
              },
            },
          },
          responses: {
            '201': {
              description: 'Articles ajoutés ou fusionnés avec succès',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/AddShoppingItemsResponse' },
                },
              },
            },
            '400': { $ref: '#/components/responses/BadRequestError' },
            '401': { $ref: '#/components/responses/UnauthorizedError' },
            '429': { $ref: '#/components/responses/RateLimitError' },
          },
        },
        delete: {
          tags: ['Liste de courses'],
          operationId: 'removeShoppingListItems',
          summary: 'Supprimer des articles par nom',
          description: 'Supprime de la liste de courses les articles correspondant aux noms fournis.',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/RemoveItemsRequest' },
                example: { names: ['Lait', 'Tomates'] },
              },
            },
          },
          responses: {
            '200': {
              description: 'Articles supprimés',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/RemoveItemsResponse' },
                },
              },
            },
            '400': { $ref: '#/components/responses/BadRequestError' },
            '401': { $ref: '#/components/responses/UnauthorizedError' },
            '429': { $ref: '#/components/responses/RateLimitError' },
          },
        },
      },
      '/shopping-list/items/check': {
        post: {
          tags: ['Liste de courses'],
          operationId: 'checkShoppingListItems',
          summary: 'Cocher ou décocher des articles par nom',
          description: 'Coche (par défaut) ou décoche (`checked: false`) les articles correspondant aux noms fournis.',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/CheckItemsRequest' },
                example: { names: ['Tomates', 'Lait'], checked: true },
              },
            },
          },
          responses: {
            '200': {
              description: 'Statut des articles mis à jour',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/CheckItemsResponse' },
                },
              },
            },
            '400': { $ref: '#/components/responses/BadRequestError' },
            '401': { $ref: '#/components/responses/UnauthorizedError' },
            '429': { $ref: '#/components/responses/RateLimitError' },
          },
        },
      },
      '/shopping-list/clear-checked': {
        post: {
          tags: ['Liste de courses'],
          operationId: 'clearCheckedShoppingItems',
          summary: 'Vider les articles cochés',
          description: 'Supprime définitivement tous les articles cochés de la liste de courses.',
          responses: {
            '200': {
              description: 'Articles cochés supprimés',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ClearCheckedResponse' },
                },
              },
            },
            '401': { $ref: '#/components/responses/UnauthorizedError' },
            '429': { $ref: '#/components/responses/RateLimitError' },
          },
        },
      },
      '/recipes': {
        get: {
          tags: ['Recettes'],
          operationId: 'searchRecipes',
          summary: 'Rechercher des recettes',
          description: 'Liste ou recherche les recettes personnelles de l’utilisateur (et les recettes publiques de la communauté si `public=true`).',
          parameters: [
            {
              name: 'q',
              in: 'query',
              required: false,
              description: 'Texte de recherche (titre, ingrédient ou tag)',
              schema: { type: 'string' },
              example: 'carbonara',
            },
            {
              name: 'public',
              in: 'query',
              required: false,
              description: 'Inclure les recettes publiques de la communauté (`true` ou `false`)',
              schema: { type: 'boolean', default: false },
            },
          ],
          responses: {
            '200': {
              description: 'Liste des recettes correspondantes',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    required: ['recipes'],
                    properties: {
                      recipes: {
                        type: 'array',
                        items: { $ref: '#/components/schemas/Recipe' },
                      },
                    },
                  },
                },
              },
            },
            '401': { $ref: '#/components/responses/UnauthorizedError' },
            '429': { $ref: '#/components/responses/RateLimitError' },
          },
        },
        post: {
          tags: ['Recettes'],
          operationId: 'createRecipe',
          summary: 'Créer une recette complète',
          description: 'Crée une nouvelle recette (privée par défaut) avec ingrédients structurés, étapes, portions et temps de préparation/cuisson.',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/CreateRecipeRequest' },
                example: {
                  title: 'Omelette aux champignons',
                  servings: 2,
                  prep_time_min: 5,
                  cook_time_min: 10,
                  tags: ['rapide', 'végétarien'],
                  is_public: false,
                  ingredients: [
                    { name: 'Œufs', quantity: 4, unit: 'pièce' },
                    { name: 'Champignons de Paris', quantity: 150, unit: 'g' },
                    { name: 'Beurre', quantity: 15, unit: 'g' },
                  ],
                  steps: [
                    'Émince et fais revenir les champignons dans le beurre.',
                    'Bats les œufs et verse-les dans la poêle.',
                    'Cuis 3 minutes et plie l’omelette.',
                  ],
                },
              },
            },
          },
          responses: {
            '201': {
              description: 'Recette créée',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    required: ['recipe'],
                    properties: {
                      recipe: { $ref: '#/components/schemas/Recipe' },
                    },
                  },
                },
              },
            },
            '400': { $ref: '#/components/responses/BadRequestError' },
            '401': { $ref: '#/components/responses/UnauthorizedError' },
            '429': { $ref: '#/components/responses/RateLimitError' },
          },
        },
      },
      '/recipes/{id}': {
        patch: {
          tags: ['Recettes'],
          operationId: 'updateRecipe',
          summary: 'Modifier une recette (photo comprise)',
          description: 'Modification partielle d’une de vos recettes : seuls les champs fournis changent. `image_url` vide retire la photo. `ingredients` et `steps` remplacent la liste entière.',
          parameters: [{
              name: 'id',
              in: 'path',
              required: true,
              description: 'Identifiant numérique de la recette (une de vos recettes)',
              schema: { type: 'integer', minimum: 1 },
              example: 1,
            }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/UpdateRecipeRequest' },
                example: { image_url: 'https://images.example.com/risotto.jpg', servings: 6 },
              },
            },
          },
          responses: {
            '200': {
              description: 'Recette mise à jour',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    required: ['recipe', 'changed'],
                    properties: {
                      recipe: { $ref: '#/components/schemas/Recipe' },
                      changed: { type: 'array', items: { type: 'string' }, description: 'Champs modifiés' },
                    },
                  },
                },
              },
            },
            '400': { $ref: '#/components/responses/BadRequestError' },
            '401': { $ref: '#/components/responses/UnauthorizedError' },
            '404': { $ref: '#/components/responses/NotFoundError' },
            '429': { $ref: '#/components/responses/RateLimitError' },
          },
        },
        delete: {
          tags: ['Recettes'],
          operationId: 'deleteRecipe',
          summary: 'Supprimer une recette',
          description: 'Supprime définitivement une de vos recettes. Irréversible.',
          parameters: [{
              name: 'id',
              in: 'path',
              required: true,
              description: 'Identifiant numérique de la recette (une de vos recettes)',
              schema: { type: 'integer', minimum: 1 },
              example: 1,
            }],
          responses: {
            '200': {
              description: 'Recette supprimée',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    required: ['deleted'],
                    properties: {
                      deleted: {
                        type: 'object',
                        properties: { id: { type: 'integer' }, title: { type: 'string' } },
                      },
                    },
                  },
                },
              },
            },
            '401': { $ref: '#/components/responses/UnauthorizedError' },
            '404': { $ref: '#/components/responses/NotFoundError' },
            '429': { $ref: '#/components/responses/RateLimitError' },
          },
        },
      },
      '/recipes/{id}/add-to-list': {
        post: {
          tags: ['Recettes'],
          operationId: 'addRecipeToShoppingList',
          summary: 'Ajouter une recette à la liste de courses',
          description: 'Recalcule les quantités d’une recette pour le nombre de portions souhaité et fusionne ses ingrédients dans la liste de courses.',
          parameters: [
            {
              name: 'id',
              in: 'path',
              required: true,
              description: 'Identifiant numérique de la recette',
              schema: { type: 'integer', minimum: 1 },
              example: 1,
            },
          ],
          requestBody: {
            required: false,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    servings: {
                      type: 'integer',
                      minimum: 1,
                      maximum: 100,
                      description: 'Nombre de portions souhaité (par défaut : portions de la recette)',
                    },
                  },
                },
                example: { servings: 6 },
              },
            },
          },
          responses: {
            '200': {
              description: 'Ingrédients de la recette ajoutés et fusionnés dans la liste de courses',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/AddRecipeToListResponse' },
                },
              },
            },
            '400': { $ref: '#/components/responses/BadRequestError' },
            '401': { $ref: '#/components/responses/UnauthorizedError' },
            '404': { $ref: '#/components/responses/NotFoundError' },
            '429': { $ref: '#/components/responses/RateLimitError' },
          },
        },
      },
    },
    components: {
      securitySchemes: {
        BearerAuth: {
          type: 'http',
          scheme: 'bearer',
          description: 'Clé d’accès personnelle générée dans Réglages → Connecter une IA (format `food_...`).',
        },
      },
      responses: {
        BadRequestError: {
          description: 'Requête invalide',
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/ErrorResponse' },
              example: { error: 'Au moins un article est requis' },
            },
          },
        },
        UnauthorizedError: {
          description: 'Clé API manquante, invalide ou révoquée',
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/ErrorResponse' },
              example: { error: 'Clé API invalide, manquante ou révoquée' },
            },
          },
        },
        NotFoundError: {
          description: 'Ressource introuvable',
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/ErrorResponse' },
              example: { error: 'Recette introuvable' },
            },
          },
        },
        RateLimitError: {
          description: 'Trop de requêtes effectuées avec cette clé API',
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/ErrorResponse' },
              example: { error: 'Limite de requêtes atteinte pour cette clé API. Réessayez dans une minute.' },
            },
          },
        },
      },
      schemas: {
        UpdateRecipeRequest: {
          type: 'object',
          description: 'Tous les champs sont optionnels ; seuls ceux fournis sont modifiés.',
          properties: {
            title: { type: 'string', minLength: 1, maxLength: 150 },
            image_url: { type: 'string', maxLength: 1000, description: 'URL http(s) directe d’une photo ; chaîne vide pour la retirer' },
            servings: { type: 'integer', minimum: 1, maximum: 100 },
            prep_time_min: { type: 'integer', minimum: 0 },
            cook_time_min: { type: 'integer', minimum: 0 },
            tags: { type: 'array', items: { type: 'string' } },
            is_public: { type: 'boolean' },
            ingredients: {
              type: 'array',
              description: 'Liste complète (remplace l’ancienne)',
              items: {
                type: 'object',
                required: ['name', 'quantity'],
                properties: {
                  name: { type: 'string' },
                  quantity: { type: 'number', exclusiveMinimum: 0 },
                  unit: { type: 'string' },
                  aisle: { type: 'string' },
                },
              },
            },
            steps: { type: 'array', items: { type: 'string' }, description: 'Liste complète (remplace l’ancienne)' },
          },
        },
        ErrorResponse: {
          type: 'object',
          required: ['error'],
          properties: {
            error: { type: 'string', description: 'Message d’erreur explicite en français' },
          },
        },
        Aisle: {
          type: 'object',
          required: ['id', 'name', 'icon', 'sort_order'],
          properties: {
            id: { type: 'integer', example: 1 },
            name: { type: 'string', example: 'Fruits & Légumes' },
            icon: { type: 'string', example: '🥬' },
            sort_order: { type: 'integer', example: 10 },
          },
        },
        ShoppingItem: {
          type: 'object',
          required: ['id', 'name', 'quantity', 'unit', 'aisle_name', 'checked'],
          properties: {
            id: { type: 'integer', example: 12 },
            ingredient_id: { type: ['integer', 'null'], example: 1 },
            name: { type: 'string', example: 'Tomates' },
            quantity: { type: 'number', example: 500 },
            unit: { type: 'string', example: 'g' },
            formatted_quantity: { type: 'string', example: '500 g' },
            aisle_id: { type: 'integer', example: 1 },
            aisle_name: { type: 'string', example: 'Fruits & Légumes' },
            aisle_icon: { type: 'string', example: '🥬' },
            checked: { type: 'boolean', example: false },
            added_by_source: { type: ['string', 'null'], example: 'ChatGPT' },
          },
        },
        ShoppingListGroup: {
          type: 'object',
          required: ['aisle', 'items'],
          properties: {
            aisle: { $ref: '#/components/schemas/Aisle' },
            items: {
              type: 'array',
              items: { $ref: '#/components/schemas/ShoppingItem' },
            },
          },
        },
        ShoppingListResponse: {
          type: 'object',
          required: ['items', 'grouped', 'counts'],
          properties: {
            items: { type: 'array', items: { $ref: '#/components/schemas/ShoppingItem' } },
            grouped: { type: 'array', items: { $ref: '#/components/schemas/ShoppingListGroup' } },
            counts: {
              type: 'object',
              required: ['total', 'unchecked', 'checked'],
              properties: {
                total: { type: 'integer', example: 5 },
                unchecked: { type: 'integer', example: 4 },
                checked: { type: 'integer', example: 1 },
              },
            },
          },
        },
        ShoppingItemInput: {
          type: 'object',
          required: ['name'],
          properties: {
            name: { type: 'string', description: 'Nom de l’article', example: 'Tomates' },
            quantity: { type: 'number', minimum: 0.01, default: 1, description: 'Quantité', example: 500 },
            unit: { type: 'string', description: 'Unité optionnelle (g, kg, ml, l, pièce, gousse…)', example: 'g' },
            aisle: { type: 'string', description: 'Rayon optionnel (détecté automatiquement sinon)', example: 'Fruits & Légumes' },
          },
        },
        AddShoppingItemsRequest: {
          type: 'object',
          required: ['items'],
          properties: {
            items: {
              type: 'array',
              minItems: 1,
              items: { $ref: '#/components/schemas/ShoppingItemInput' },
            },
          },
        },
        AddShoppingItemsResponse: {
          type: 'object',
          required: ['added', 'merged', 'list'],
          properties: {
            added: { type: 'array', items: { type: 'object' } },
            merged: { type: 'array', items: { type: 'object' } },
            list: { $ref: '#/components/schemas/ShoppingListResponse' },
          },
        },
        CheckItemsRequest: {
          type: 'object',
          required: ['names'],
          properties: {
            names: {
              type: 'array',
              minItems: 1,
              items: { type: 'string' },
              description: 'Liste des noms d’articles à cocher ou décocher',
            },
            checked: {
              type: 'boolean',
              default: true,
              description: 'true pour cocher, false pour décocher',
            },
          },
        },
        CheckItemsResponse: {
          type: 'object',
          required: ['updated_count', 'updated_names', 'list'],
          properties: {
            updated_count: { type: 'integer', example: 2 },
            updated_names: { type: 'array', items: { type: 'string' } },
            list: { $ref: '#/components/schemas/ShoppingListResponse' },
          },
        },
        RemoveItemsRequest: {
          type: 'object',
          required: ['names'],
          properties: {
            names: {
              type: 'array',
              minItems: 1,
              items: { type: 'string' },
              description: 'Liste des noms d’articles à supprimer',
            },
          },
        },
        RemoveItemsResponse: {
          type: 'object',
          required: ['removed_count', 'removed_names', 'list'],
          properties: {
            removed_count: { type: 'integer', example: 1 },
            removed_names: { type: 'array', items: { type: 'string' } },
            list: { $ref: '#/components/schemas/ShoppingListResponse' },
          },
        },
        ClearCheckedResponse: {
          type: 'object',
          required: ['removed_count', 'list'],
          properties: {
            removed_count: { type: 'integer', example: 3 },
            list: { $ref: '#/components/schemas/ShoppingListResponse' },
          },
        },
        RecipeIngredient: {
          type: 'object',
          required: ['name', 'quantity', 'unit'],
          properties: {
            name: { type: 'string', example: 'Spaghetti' },
            quantity: { type: 'number', example: 400 },
            unit: { type: 'string', example: 'g' },
            aisle_name: { type: ['string', 'null'], example: 'Épicerie salée' },
          },
        },
        Recipe: {
          type: 'object',
          required: ['id', 'title', 'servings', 'ingredients', 'steps', 'tags', 'is_public'],
          properties: {
            id: { type: 'integer', example: 1 },
            title: { type: 'string', example: 'Pâtes Carbonara authentiques' },
            author_name: { type: 'string', example: 'Communauté Food' },
            image_url: { type: 'string', example: '' },
            servings: { type: 'integer', example: 4 },
            prep_time_min: { type: 'integer', example: 10 },
            cook_time_min: { type: 'integer', example: 15 },
            total_time_min: { type: 'integer', example: 25 },
            tags: { type: 'array', items: { type: 'string' }, example: ['italien', 'rapide'] },
            is_public: { type: 'boolean', example: false },
            ingredients: { type: 'array', items: { $ref: '#/components/schemas/RecipeIngredient' } },
            steps: { type: 'array', items: { type: 'string' } },
          },
        },
        CreateRecipeRequest: {
          type: 'object',
          required: ['title', 'ingredients', 'steps'],
          properties: {
            title: { type: 'string', description: 'Nom de la recette', example: 'Omelette aux champignons' },
            image_url: { type: 'string', description: 'URL de photo optionnelle (https://…)' },
            servings: { type: 'integer', minimum: 1, maximum: 100, default: 4, example: 2 },
            prep_time_min: { type: 'integer', minimum: 0, default: 0, example: 5 },
            cook_time_min: { type: 'integer', minimum: 0, default: 0, example: 10 },
            tags: { type: 'array', items: { type: 'string' }, example: ['rapide', 'végétarien'] },
            is_public: { type: 'boolean', default: false, description: 'Publier dans la communauté' },
            ingredients: {
              type: 'array',
              items: { $ref: '#/components/schemas/ShoppingItemInput' },
            },
            steps: {
              type: 'array',
              items: { type: 'string' },
              description: 'Étapes de préparation dans l’ordre',
            },
          },
        },
        AddRecipeToListResponse: {
          type: 'object',
          required: ['recipe', 'added', 'merged', 'list'],
          properties: {
            recipe: {
              type: 'object',
              properties: {
                id: { type: 'integer', example: 1 },
                title: { type: 'string', example: 'Pâtes Carbonara authentiques' },
                base_servings: { type: 'integer', example: 4 },
                requested_servings: { type: 'integer', example: 6 },
              },
            },
            added: { type: 'array', items: { type: 'object' } },
            merged: { type: 'array', items: { type: 'object' } },
            list: { $ref: '#/components/schemas/ShoppingListResponse' },
          },
        },
      },
    },
  }));
}

/* Listes datées (calendrier) : paramètres date / list_id et routes /lists. */
const DATE_DESC = "Jour de la liste visée : AAAA-MM-JJ, « aujourd'hui », « demain » ou un jour de la semaine (« samedi » = le prochain). Sans date ni list_id : la prochaine liste prévue.";
const LIST_TARGET_PROPS = {
  date: { type: 'string', description: DATE_DESC, example: '2026-12-20' },
  list_id: { type: 'integer', minimum: 1, description: 'Identifiant de la liste (prioritaire sur date)' },
};
const LIST_QUERY_PARAMS = [
  { name: 'date', in: 'query', required: false, description: DATE_DESC, schema: { type: 'string' }, example: 'samedi' },
  { name: 'list_id', in: 'query', required: false, description: 'Identifiant de la liste', schema: { type: 'integer', minimum: 1 } },
];
const ERR = {
  '400': { $ref: '#/components/responses/BadRequestError' },
  '401': { $ref: '#/components/responses/UnauthorizedError' },
  '429': { $ref: '#/components/responses/RateLimitError' },
};
const ID_PARAM = { name: 'id', in: 'path', required: true, description: 'Identifiant de la liste', schema: { type: 'integer', minimum: 1 } };

function withDatedLists(spec) {
  spec.info.version = '1.1.0';
  spec.tags.unshift({ name: 'Listes', description: 'Plusieurs listes de courses, chacune rattachée à un jour du calendrier (une par jour).' });
  const p = spec.paths;
  const sc = spec.components.schemas;

  p['/shopping-list/items'].get.parameters = [...LIST_QUERY_PARAMS];
  p['/shopping-list/items'].get.description += ' Par défaut, la prochaine liste prévue ; `date` ou `list_id` pour en viser une autre.';
  p['/shopping-list/items'].post.description += ' La liste du jour `date` est créée automatiquement si elle n’existe pas.';
  p['/shopping-list/clear-checked'].post.parameters = [...LIST_QUERY_PARAMS];
  for (const name of ['AddShoppingItemsRequest', 'CheckItemsRequest', 'RemoveItemsRequest']) {
    Object.assign(sc[name].properties, LIST_TARGET_PROPS);
  }
  const recipeBody = p['/recipes/{id}/add-to-list'].post.requestBody.content['application/json'].schema;
  Object.assign(recipeBody.properties, LIST_TARGET_PROPS);
  sc.ShoppingListResponse.properties.list = { oneOf: [{ $ref: '#/components/schemas/ShoppingList' }, { type: 'null' }] };

  sc.ShoppingList = {
    type: 'object',
    required: ['id', 'date', 'counts'],
    properties: {
      id: { type: 'integer', example: 3 },
      date: { type: 'string', format: 'date', example: '2026-12-20' },
      name: { type: 'string', example: 'Marché' },
      label: { type: 'string', example: 'Marché' },
      date_long: { type: 'string', example: 'samedi 20 décembre 2026' },
      relative: { type: 'string', example: 'samedi' },
      status: { type: 'string', enum: ['today', 'upcoming', 'past'] },
      counts: {
        type: 'object',
        properties: { total: { type: 'integer' }, checked: { type: 'integer' }, unchecked: { type: 'integer' } },
      },
      preview: { type: 'array', items: { type: 'string' }, description: 'Premiers articles restant à acheter' },
    },
  };
  sc.ListsOverview = {
    type: 'object',
    properties: {
      today: { type: 'string', format: 'date' },
      today_long: { type: 'string' },
      timezone: { type: 'string', example: 'Europe/Zurich' },
      next_list_id: { type: ['integer', 'null'] },
      lists: { type: 'array', items: { $ref: '#/components/schemas/ShoppingList' } },
      totals: {
        type: 'object',
        properties: {
          lists: { type: 'integer' },
          upcoming_lists: { type: 'integer' },
          items_to_buy: { type: 'integer' },
          items_checked: { type: 'integer' },
        },
      },
    },
  };
  const listBody = (required) => ({
    required: true,
    content: {
      'application/json': {
        schema: {
          type: 'object',
          ...(required ? { required: ['date'] } : {}),
          properties: {
            date: { type: 'string', description: DATE_DESC },
            name: { type: 'string', maxLength: 80, description: 'Nom optionnel de la liste' },
          },
        },
        example: { date: '2026-12-20', name: 'Marché' },
      },
    },
  });
  const listJson = (description) => ({
    description,
    content: { 'application/json': { schema: { type: 'object', properties: { list: { $ref: '#/components/schemas/ShoppingList' } } } } },
  });

  p['/lists'] = {
    get: {
      tags: ['Listes'],
      operationId: 'listShoppingLists',
      summary: 'Voir toutes les listes (tableau de bord)',
      description: 'Renvoie la date du jour, toutes les listes du calendrier avec leurs compteurs et un aperçu, et la prochaine liste.',
      parameters: [
        { name: 'from', in: 'query', required: false, description: 'Date de début', schema: { type: 'string' } },
        { name: 'to', in: 'query', required: false, description: 'Date de fin', schema: { type: 'string' } },
      ],
      responses: { '200': { description: 'Vue d’ensemble', content: { 'application/json': { schema: { $ref: '#/components/schemas/ListsOverview' } } } }, ...ERR },
    },
    post: {
      tags: ['Listes'],
      operationId: 'createShoppingList',
      summary: 'Planifier une liste pour un jour',
      description: 'Crée une liste vide pour le jour donné. S’il en existe déjà une, elle est renvoyée (200) et renommée si `name` est fourni.',
      requestBody: listBody(true),
      responses: { '201': listJson('Liste créée'), '200': listJson('Liste déjà existante'), ...ERR },
    },
  };
  p['/lists/{id}'] = {
    patch: {
      tags: ['Listes'],
      operationId: 'updateShoppingList',
      summary: 'Renommer ou déplacer une liste',
      parameters: [ID_PARAM],
      requestBody: listBody(false),
      responses: { '200': listJson('Liste mise à jour'), '404': { description: 'Liste introuvable' }, '409': { description: 'Une liste existe déjà ce jour-là' }, ...ERR },
    },
    delete: {
      tags: ['Listes'],
      operationId: 'deleteShoppingList',
      summary: 'Supprimer une liste et ses articles',
      parameters: [ID_PARAM],
      responses: { '200': { description: 'Liste supprimée' }, '404': { description: 'Liste introuvable' }, ...ERR },
    },
  };
  return spec;
}

/* Magasins : un article peut être rattaché à un magasin, sinon il s'achète partout. */
function withStores(spec) {
  spec.info.version = '1.2.0';
  spec.tags.push({ name: 'Magasins', description: 'Magasins de l’utilisateur (Migros, Coop, marché…). Chaque article peut être rattaché à un magasin ; sans magasin, il s’achète n’importe où.' });
  const p = spec.paths;
  const sc = spec.components.schemas;
  const STORE_PROP = { type: ['string', 'null'], description: 'Magasin (nom). Inconnu = créé automatiquement ; « partout » ou vide = aucun magasin.', example: 'Migros' };
  sc.Store = { type: 'object', properties: { id: { type: 'integer', example: 1 }, name: { type: 'string', example: 'Migros' }, sort_order: { type: 'integer', example: 10 } } };
  Object.assign(sc.ShoppingItem.properties, {
    store_id: { type: ['integer', 'null'], example: 1 },
    store_name: { type: ['string', 'null'], description: 'null = n’importe quel magasin', example: 'Migros' },
  });
  if (sc.AddShoppingItemsRequest) {
    sc.AddShoppingItemsRequest.properties.store = { ...STORE_PROP, description: 'Magasin appliqué à tous les articles ajoutés (chaque article peut aussi avoir son propre champ store).' };
  }
  p['/shopping-list/items'].get.parameters.push({ name: 'store', in: 'query', required: false, description: 'Ne renvoyer que les articles de ce magasin et ceux à acheter partout', schema: { type: 'string' } });
  p['/shopping-list/items/store'] = {
    post: {
      tags: ['Magasins'],
      operationId: 'setItemsStore',
      summary: 'Choisir le magasin d’articles (par nom)',
      requestBody: {
        required: true,
        content: { 'application/json': { schema: { type: 'object', required: ['names'], properties: { names: { type: 'array', items: { type: 'string' }, example: ['Lait', 'Pain'] }, store: STORE_PROP, date: { type: 'string' }, list_id: { type: 'integer' } } } } },
      },
      responses: { '200': { description: 'Articles mis à jour' }, ...ERR },
    },
  };
  const storeJson = (description) => ({ description, content: { 'application/json': { schema: { type: 'object', properties: { store: { $ref: '#/components/schemas/Store' } } } } } });
  const nameBody = (required) => ({ required, content: { 'application/json': { schema: { type: 'object', ...(required ? { required: ['name'] } : {}), properties: { name: { type: 'string', maxLength: 40, example: 'Coop' } } } } } });
  const SID = { name: 'id', in: 'path', required: true, description: 'Identifiant du magasin', schema: { type: 'integer', minimum: 1 } };
  p['/stores'] = {
    get: {
      tags: ['Magasins'], operationId: 'listStores', summary: 'Lister les magasins',
      responses: { '200': { description: 'Magasins', content: { 'application/json': { schema: { type: 'object', properties: { stores: { type: 'array', items: { $ref: '#/components/schemas/Store' } } } } } } }, ...ERR },
    },
    post: {
      tags: ['Magasins'], operationId: 'createStore', summary: 'Ajouter un magasin', requestBody: nameBody(true),
      responses: { '201': storeJson('Magasin créé'), '200': storeJson('Magasin déjà existant'), ...ERR },
    },
  };
  p['/stores/{id}'] = {
    patch: { tags: ['Magasins'], operationId: 'renameStore', summary: 'Renommer un magasin', parameters: [SID], requestBody: nameBody(true), responses: { '200': storeJson('Magasin renommé'), '404': { description: 'Magasin introuvable' }, '409': { description: 'Nom déjà utilisé' }, ...ERR } },
    delete: { tags: ['Magasins'], operationId: 'deleteStore', summary: 'Supprimer un magasin (ses articles repassent en « partout »)', parameters: [SID], responses: { '200': { description: 'Magasin supprimé' }, '404': { description: 'Magasin introuvable' }, ...ERR } },
  };
  return spec;
}

module.exports = { buildOpenApiSpec };
