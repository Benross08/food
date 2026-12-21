const { getDb } = require('./database');
const { normalizeIngredientName, normalizeUnit } = require('../services/units');

const DEFAULT_AISLES = [
  { name: 'Fruits & Légumes', icon: '🥬', sort_order: 10 },
  { name: 'Viandes & Poissons', icon: '🥩', sort_order: 20 },
  { name: 'Produits laitiers & Œufs', icon: '🧀', sort_order: 30 },
  { name: 'Boulangerie', icon: '🥖', sort_order: 40 },
  { name: 'Épicerie salée', icon: '🍝', sort_order: 50 },
  { name: 'Épicerie sucrée', icon: '🍯', sort_order: 60 },
  { name: 'Condiments & Épices', icon: '🧂', sort_order: 70 },
  { name: 'Surgelés', icon: '🧊', sort_order: 80 },
  { name: 'Boissons', icon: '🥤', sort_order: 90 },
  { name: 'Autres', icon: '📦', sort_order: 999 },
];

const SEED_INGREDIENTS = [
  // Fruits & Légumes
  { name: 'Tomates', aisle: 'Fruits & Légumes', unit: 'g' },
  { name: 'Oignons', aisle: 'Fruits & Légumes', unit: 'pièce' },
  { name: 'Ail', aisle: 'Fruits & Légumes', unit: 'gousse' },
  { name: 'Carottes', aisle: 'Fruits & Légumes', unit: 'g' },
  { name: 'Pommes de terre', aisle: 'Fruits & Légumes', unit: 'g' },
  { name: 'Courgettes', aisle: 'Fruits & Légumes', unit: 'pièce' },
  { name: 'Poivrons', aisle: 'Fruits & Légumes', unit: 'pièce' },
  { name: 'Champignons de Paris', aisle: 'Fruits & Légumes', unit: 'g' },
  { name: 'Épinards frais', aisle: 'Fruits & Légumes', unit: 'g' },
  { name: 'Citron', aisle: 'Fruits & Légumes', unit: 'pièce' },
  { name: 'Basilic frais', aisle: 'Fruits & Légumes', unit: 'bouquet' },
  { name: 'Avocat', aisle: 'Fruits & Légumes', unit: 'pièce' },

  // Viandes & Poissons
  { name: 'Blanc de poulet', aisle: 'Viandes & Poissons', unit: 'g' },
  { name: 'Lardons fumés', aisle: 'Viandes & Poissons', unit: 'g' },
  { name: 'Bœuf haché', aisle: 'Viandes & Poissons', unit: 'g' },
  { name: 'Pavé de saumon', aisle: 'Viandes & Poissons', unit: 'g' },

  // Produits laitiers & Œufs
  { name: 'Œufs', aisle: 'Produits laitiers & Œufs', unit: 'pièce' },
  { name: 'Lait', aisle: 'Produits laitiers & Œufs', unit: 'ml' },
  { name: 'Beurre', aisle: 'Produits laitiers & Œufs', unit: 'g' },
  { name: 'Crème fraîche', aisle: 'Produits laitiers & Œufs', unit: 'ml' },
  { name: 'Parmesan râpé', aisle: 'Produits laitiers & Œufs', unit: 'g' },
  { name: 'Gruyère râpé', aisle: 'Produits laitiers & Œufs', unit: 'g' },
  { name: 'Mozzarella', aisle: 'Produits laitiers & Œufs', unit: 'g' },
  { name: 'Yaourt nature', aisle: 'Produits laitiers & Œufs', unit: 'g' },

  // Boulangerie
  { name: 'Pain de campagne', aisle: 'Boulangerie', unit: 'tranche' },
  { name: 'Pâte brisée', aisle: 'Boulangerie', unit: 'pièce' },

  // Épicerie salée
  { name: 'Spaghetti', aisle: 'Épicerie salée', unit: 'g' },
  { name: 'Riz basmati', aisle: 'Épicerie salée', unit: 'g' },
  { name: 'Farine', aisle: 'Épicerie salée', unit: 'g' },
  { name: 'Tomates concassées', aisle: 'Épicerie salée', unit: 'g' },
  { name: 'Lait de coco', aisle: 'Épicerie salée', unit: 'ml' },
  { name: 'Pois chiches', aisle: 'Épicerie salée', unit: 'g' },

  // Épicerie sucrée
  { name: 'Sucre', aisle: 'Épicerie sucrée', unit: 'g' },
  { name: 'Chocolat noir', aisle: 'Épicerie sucrée', unit: 'g' },

  // Condiments & Épices
  { name: "Huile d'olive", aisle: 'Condiments & Épices', unit: 'c. à soupe' },
  { name: 'Sel', aisle: 'Condiments & Épices', unit: 'pincée' },
  { name: 'Poivre noir', aisle: 'Condiments & Épices', unit: 'pincée' },
  { name: 'Curry en poudre', aisle: 'Condiments & Épices', unit: 'c. à soupe' },
  { name: 'Sauce soja', aisle: 'Condiments & Épices', unit: 'c. à soupe' },
];

const SEED_RECIPES = [
  {
    title: 'Pâtes Carbonara authentiques',
    image_url: 'https://images.unsplash.com/photo-1612874742237-6526221588e3?auto=format&fit=crop&w=900&q=80',
    servings: 4,
    prep_time_min: 10,
    cook_time_min: 15,
    tags: ['italien', 'rapide', 'pâtes'],
    ingredients: [
      { name: 'Spaghetti', quantity: 400, unit: 'g' },
      { name: 'Lardons fumés', quantity: 200, unit: 'g' },
      { name: 'Œufs', quantity: 4, unit: 'pièce' },
      { name: 'Parmesan râpé', quantity: 100, unit: 'g' },
      { name: 'Poivre noir', quantity: 2, unit: 'pincée' },
    ],
    steps: [
      'Porte une grande casserole d’eau salée à ébullition et cuis les spaghetti al dente.',
      'Fais dorer les lardons fumés dans une poêle sans matière grasse jusqu’à ce qu’ils soient croustillants.',
      'Dans un bol, fouette les œufs avec le parmesan râpé et une généreuse dose de poivre noir.',
      'Égoutte les pâtes en gardant une louche d’eau de cuisson, puis mélange-les aux lardons hors du feu.',
      'Incorpore le mélange œufs-parmesan en remuant vivement avec un peu d’eau de cuisson pour obtenir une sauce crémeuse.',
    ],
  },
  {
    title: 'Curry de poulet au lait de coco',
    image_url: 'https://images.unsplash.com/photo-1565557623262-b51c2513a641?auto=format&fit=crop&w=900&q=80',
    servings: 4,
    prep_time_min: 15,
    cook_time_min: 25,
    tags: ['curry', 'asiatique', 'familial'],
    ingredients: [
      { name: 'Blanc de poulet', quantity: 600, unit: 'g' },
      { name: 'Lait de coco', quantity: 400, unit: 'ml' },
      { name: 'Riz basmati', quantity: 300, unit: 'g' },
      { name: 'Oignons', quantity: 2, unit: 'pièce' },
      { name: 'Ail', quantity: 2, unit: 'gousse' },
      { name: 'Tomates concassées', quantity: 200, unit: 'g' },
      { name: 'Curry en poudre', quantity: 2, unit: 'c. à soupe' },
      { name: "Huile d'olive", quantity: 2, unit: 'c. à soupe' },
    ],
    steps: [
      'Coupe le poulet en dés, émince les oignons et hache l’ail.',
      'Fais revenir les oignons et l’ail dans l’huile d’olive pendant 5 minutes.',
      'Ajoute le poulet et le curry en poudre, fais dorer 5 minutes sur feu vif.',
      'Verse les tomates concassées et le lait de coco, puis laisse mijoter 15 minutes à feu doux.',
      'Pendant ce temps, cuis le riz basmati et sers le curry bien chaud par-dessus.',
    ],
  },
  {
    title: 'Quiche Lorraine maison',
    image_url: 'https://images.unsplash.com/photo-1608039829572-78524f79c4c7?auto=format&fit=crop&w=900&q=80',
    servings: 6,
    prep_time_min: 15,
    cook_time_min: 35,
    tags: ['français', 'four', 'classique'],
    ingredients: [
      { name: 'Pâte brisée', quantity: 1, unit: 'pièce' },
      { name: 'Lardons fumés', quantity: 200, unit: 'g' },
      { name: 'Œufs', quantity: 3, unit: 'pièce' },
      { name: 'Crème fraîche', quantity: 250, unit: 'ml' },
      { name: 'Lait', quantity: 150, unit: 'ml' },
      { name: 'Gruyère râpé', quantity: 100, unit: 'g' },
      { name: 'Poivre noir', quantity: 1, unit: 'pincée' },
    ],
    steps: [
      'Préchauffe le four à 180 °C et fonce un moule à tarte avec la pâte brisée.',
      'Fais revenir les lardons à la poêle puis égoutte l’excès de gras.',
      'Bats les œufs avec la crème fraîche, le lait et le poivre.',
      'Répartis les lardons et le gruyère sur la pâte, puis verse l’appareil.',
      'Enfourne 35 minutes jusqu’à ce que le dessus soit bien doré.',
    ],
  },
  {
    title: 'Bowl saumon, avocat et riz',
    image_url: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=900&q=80',
    servings: 2,
    prep_time_min: 15,
    cook_time_min: 15,
    tags: ['healthy', 'poisson', 'rapide'],
    ingredients: [
      { name: 'Pavé de saumon', quantity: 300, unit: 'g' },
      { name: 'Riz basmati', quantity: 160, unit: 'g' },
      { name: 'Avocat', quantity: 1, unit: 'pièce' },
      { name: 'Carottes', quantity: 150, unit: 'g' },
      { name: 'Citron', quantity: 1, unit: 'pièce' },
      { name: 'Sauce soja', quantity: 2, unit: 'c. à soupe' },
    ],
    steps: [
      'Rince et cuis le riz basmati selon les instructions, puis laisse tiédir.',
      'Coupe le saumon en cubes et fais-le revenir 4 minutes avec la sauce soja.',
      'Râpe les carottes et tranche l’avocat en lamelles arrosées de jus de citron.',
      'Assemble les bols avec le riz, le saumon laqué, l’avocat et les carottes râpées.',
    ],
  },
  {
    title: 'Fondant au chocolat noir',
    image_url: 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=900&q=80',
    servings: 6,
    prep_time_min: 10,
    cook_time_min: 20,
    tags: ['dessert', 'chocolat', 'gourmand'],
    ingredients: [
      { name: 'Chocolat noir', quantity: 200, unit: 'g' },
      { name: 'Beurre', quantity: 150, unit: 'g' },
      { name: 'Sucre', quantity: 120, unit: 'g' },
      { name: 'Œufs', quantity: 4, unit: 'pièce' },
      { name: 'Farine', quantity: 60, unit: 'g' },
    ],
    steps: [
      'Préchauffe le four à 180 °C et beurre un moule rond de 20 cm.',
      'Fais fondre doucement le chocolat noir avec le beurre.',
      'Fouette les œufs avec le sucre jusqu’à blanchiment, puis incorpore le chocolat fondu.',
      'Ajoute la farine tamisée et mélange délicatement.',
      'Enfourne 18 à 20 minutes : le cœur doit rester légèrement fondant.',
    ],
  },
];

function runSeed() {
  const db = getDb();

  const seedTx = db.transaction(() => {
    const insertAisle = db.prepare(
      'INSERT OR IGNORE INTO aisles (name, icon, sort_order) VALUES (?, ?, ?)'
    );
    for (const a of DEFAULT_AISLES) {
      insertAisle.run(a.name, a.icon, a.sort_order);
    }

    const aisleByName = new Map(
      db.prepare('SELECT id, name FROM aisles').all().map((a) => [a.name, a.id])
    );

    const insertIng = db.prepare(`
      INSERT OR IGNORE INTO ingredients (name, normalized_name, aisle_id, default_unit)
      VALUES (?, ?, ?, ?)
    `);
    for (const ing of SEED_INGREDIENTS) {
      insertIng.run(
        ing.name,
        normalizeIngredientName(ing.name),
        aisleByName.get(ing.aisle) || aisleByName.get('Autres'),
        normalizeUnit(ing.unit)
      );
    }

    // Ne seed les 5 recettes publiques que s'il n'existe encore aucune recette publique seedée (user_id IS NULL)
    const existingPublicSeed = db
      .prepare('SELECT COUNT(*) AS n FROM recipes WHERE user_id IS NULL AND is_public = 1')
      .get();

    if (existingPublicSeed.n === 0) {
      const insertRecipe = db.prepare(`
        INSERT INTO recipes (user_id, title, image_url, servings, prep_time_min, cook_time_min, steps_json, tags_json, is_public)
        VALUES (NULL, ?, ?, ?, ?, ?, ?, ?, 1)
      `);
      const findIng = db.prepare('SELECT id, aisle_id FROM ingredients WHERE normalized_name = ?');
      const insertRecipeIng = db.prepare(`
        INSERT INTO recipe_ingredients (recipe_id, ingredient_id, name, quantity, unit, aisle_id, position)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `);

      for (const r of SEED_RECIPES) {
        const info = insertRecipe.run(
          r.title,
          r.image_url,
          r.servings,
          r.prep_time_min,
          r.cook_time_min,
          JSON.stringify(r.steps),
          JSON.stringify(r.tags)
        );
        const recipeId = info.lastInsertRowid;
        r.ingredients.forEach((ing, idx) => {
          const norm = normalizeIngredientName(ing.name);
          const dbIng = findIng.get(norm);
          insertRecipeIng.run(
            recipeId,
            dbIng ? dbIng.id : null,
            ing.name,
            ing.quantity,
            normalizeUnit(ing.unit),
            dbIng ? dbIng.aisle_id : aisleByName.get('Autres'),
            idx
          );
        });
      }
    }
  });

  seedTx();
}

if (require.main === module) {
  runSeed();
  console.log('Seed exécuté avec succès.');
}

module.exports = { runSeed };
