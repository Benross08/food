/* Catalogue d'ingrédients courants pour le sélecteur par rayon.
   Chaque entrée : [nom affiché, emoji (null = emoji du rayon), unité habituelle].
   Les noms de rayons doivent correspondre à ceux de la base ; les ingrédients déjà connus de Food
   (recettes, listes) sont fusionnés à l'affichage par app.js. */
window.FoodCatalog = (() => {
  const AISLES = {
    'Fruits & Légumes': {
      color: '#8aa876',
      items: [
        ['Tomates', '🍅', 'g'], ['Tomates cerises', '🍅', 'g'], ['Oignons', '🧅', 'pièce'], ['Oignon rouge', '🧅', 'pièce'],
        ['Échalotes', '🧅', 'pièce'], ['Ail', '🧄', 'gousse'], ['Carottes', '🥕', 'g'], ['Pommes de terre', '🥔', 'kg'],
        ['Patate douce', '🍠', 'pièce'], ['Courgettes', '🥒', 'pièce'], ['Aubergine', '🍆', 'pièce'], ['Poivron', '🫑', 'pièce'],
        ['Piment', '🌶️', 'pièce'], ['Concombre', '🥒', 'pièce'], ['Salade', '🥬', 'pièce'], ['Roquette', '🥬', 'g'],
        ['Épinards', '🥬', 'g'], ['Chou', '🥬', 'pièce'], ['Chou-fleur', '🥦', 'pièce'], ['Brocoli', '🥦', 'pièce'],
        ['Poireau', '🥬', 'pièce'], ['Céleri', '🥬', 'pièce'], ['Fenouil', null, 'pièce'], ['Radis', null, 'botte'],
        ['Betterave', null, 'pièce'], ['Courge butternut', '🎃', 'pièce'], ['Potimarron', '🎃', 'pièce'],
        ['Champignons de Paris', '🍄', 'g'], ['Champignons shiitake', '🍄', 'g'], ['Petits pois', '🫛', 'g'],
        ['Haricots verts', '🫛', 'g'], ['Asperges', null, 'botte'], ['Avocat', '🥑', 'pièce'], ['Épi de maïs', '🌽', 'pièce'],
        ['Pousses de soja', '🌱', 'g'], ['Gingembre', '🫚', 'g'], ['Citronnelle', '🌿', 'pièce'], ['Persil', '🌿', 'botte'],
        ['Basilic', '🌿', 'botte'], ['Coriandre', '🌿', 'botte'], ['Ciboulette', '🌿', 'botte'], ['Menthe', '🌿', 'botte'],
        ['Aneth', '🌿', 'botte'], ['Thym', '🌿', 'botte'], ['Romarin', '🌿', 'branche'],
        ['Citron', '🍋', 'pièce'], ['Citron vert', '🍋', 'pièce'], ['Orange', '🍊', 'pièce'], ['Clémentines', '🍊', 'kg'],
        ['Pommes', '🍎', 'kg'], ['Poires', '🍐', 'pièce'], ['Bananes', '🍌', 'pièce'], ['Fraises', '🍓', 'g'],
        ['Framboises', null, 'g'], ['Myrtilles', '🫐', 'g'], ['Cerises', '🍒', 'g'], ['Raisin', '🍇', 'g'], ['Pêches', '🍑', 'pièce'],
        ['Abricots', null, 'pièce'], ['Kiwis', '🥝', 'pièce'], ['Mangue', '🥭', 'pièce'], ['Ananas', '🍍', 'pièce'],
        ['Melon', '🍈', 'pièce'], ['Pastèque', '🍉', 'pièce'], ['Noix de coco', '🥥', 'pièce'], ['Rhubarbe', null, 'g'],
      ],
    },
    'Viandes & Poissons': {
      color: '#d07a6a',
      items: [
        ['Blanc de poulet', '🍗', 'g'], ['Cuisses de poulet', '🍗', 'pièce'], ['Poulet entier', '🐔', 'pièce'],
        ['Émincé de poulet', '🍗', 'g'], ['Escalope de dinde', '🦃', 'g'], ['Magret de canard', '🦆', 'pièce'],
        ['Bœuf haché', '🥩', 'g'], ['Steak', '🥩', 'pièce'], ['Entrecôte', '🥩', 'pièce'], ['Émincé de bœuf', '🥩', 'g'],
        ['Veau', '🥩', 'g'], ['Porc', '🥓', 'g'], ['Côtes de porc', '🥓', 'pièce'], ['Agneau', '🍖', 'g'],
        ['Jambon', '🍖', 'tranche'], ['Jambon cru', '🍖', 'tranche'], ['Lardons', '🥓', 'g'], ['Bacon', '🥓', 'tranche'],
        ['Saucisses', '🌭', 'pièce'], ['Cervelas', '🌭', 'pièce'], ['Chorizo', null, 'g'], ['Salami', null, 'tranche'],
        ['Viande séchée', null, 'g'], ['Saumon', '🐟', 'g'], ['Saumon fumé', '🐟', 'g'], ['Thon frais', '🐟', 'g'],
        ['Cabillaud', '🐟', 'g'], ['Filets de perche', '🐟', 'g'], ['Truite', '🐟', 'pièce'], ['Sardines', '🐟', 'pièce'],
        ['Crevettes', '🦐', 'g'], ['Moules', '🦪', 'kg'], ['Calamars', '🦑', 'g'], ['Noix de Saint-Jacques', '🐚', 'pièce'],
      ],
    },
    'Produits laitiers & Œufs': {
      color: '#d9b45a',
      items: [
        ['Œufs', '🥚', 'pièce'], ['Lait', '🥛', 'l'], ['Beurre', '🧈', 'g'], ['Crème fraîche', '🥛', 'dl'],
        ['Crème entière', '🥛', 'dl'], ['Demi-crème', '🥛', 'dl'], ['Yaourt nature', null, 'pièce'], ['Yaourt grec', null, 'g'],
        ['Fromage blanc', null, 'g'], ['Séré', null, 'g'], ['Mozzarella', '🧀', 'pièce'], ['Burrata', '🧀', 'pièce'],
        ['Parmesan', '🧀', 'g'], ['Gruyère', '🧀', 'g'], ['Emmental', '🧀', 'g'], ['Vacherin fribourgeois', '🧀', 'g'],
        ['Fromage à raclette', '🧀', 'g'], ['Mélange fondue', '🫕', 'g'], ['Feta', '🧀', 'g'], ['Chèvre', '🧀', 'g'],
        ['Mascarpone', null, 'g'], ['Ricotta', null, 'g'], ['Cheddar', '🧀', 'g'], ['Tofu', null, 'g'],
      ],
    },
    Boulangerie: {
      color: '#c99a6b',
      items: [
        ['Pain', '🍞', 'pièce'], ['Baguette', '🥖', 'pièce'], ['Pain de mie', '🍞', 'paquet'], ['Pain complet', '🍞', 'pièce'],
        ['Tresse', '🍞', 'pièce'], ['Croissants', '🥐', 'pièce'], ['Pains à burger', '🍔', 'pièce'], ['Tortillas', '🫓', 'paquet'],
        ['Pita', '🫓', 'pièce'], ['Naan', '🫓', 'pièce'], ['Bagels', '🥯', 'pièce'], ['Pâte à pizza', '🍕', 'pièce'],
        ['Pâte feuilletée', null, 'pièce'], ['Pâte brisée', null, 'pièce'],
      ],
    },
    'Épicerie salée': {
      color: '#d98a55',
      items: [
        ['Riz basmati', '🍚', 'g'], ['Riz à risotto', '🍚', 'g'], ['Riz à sushi', '🍙', 'g'], ['Spaghetti', '🍝', 'g'],
        ['Penne', '🍝', 'g'], ['Fusilli', '🍝', 'g'], ['Lasagnes', '🍝', 'paquet'], ['Gnocchis', null, 'g'],
        ['Nouilles de riz', '🍜', 'g'], ['Nouilles udon', '🍜', 'g'], ['Ramen', '🍜', 'paquet'], ['Couscous', null, 'g'],
        ['Quinoa', null, 'g'], ['Lentilles', null, 'g'], ['Lentilles corail', null, 'g'], ['Pois chiches', '🫘', 'boîte'],
        ['Haricots rouges', '🫘', 'boîte'], ['Maïs', '🌽', 'boîte'], ['Tomates concassées', '🥫', 'boîte'],
        ['Coulis de tomate', '🥫', 'g'], ['Lait de coco', '🥥', 'boîte'], ['Thon en boîte', '🥫', 'boîte'],
        ['Farine', null, 'kg'], ['Maïzena', null, 'g'], ['Chapelure', null, 'g'], ['Bouillon de légumes', '🍲', 'pièce'],
        ['Bouillon de volaille', '🍲', 'pièce'], ['Olives', '🫒', 'g'], ['Cornichons', '🥒', 'pot'], ['Feuilles de nori', null, 'paquet'],
        ['Kimchi', null, 'g'], ['Chips', null, 'paquet'], ['Spätzli', null, 'g'], ['Rösti', '🥔', 'paquet'],
      ],
    },
    'Épicerie sucrée': {
      color: '#d793a0',
      items: [
        ['Sucre', null, 'g'], ['Sucre glace', null, 'g'], ['Sucre roux', null, 'g'], ['Miel', '🍯', 'pot'],
        ['Sirop d\'érable', '🍁', 'ml'], ['Confiture', '🍓', 'pot'], ['Chocolat noir', '🍫', 'g'], ['Chocolat au lait', '🍫', 'g'],
        ['Pépites de chocolat', '🍫', 'g'], ['Cacao en poudre', null, 'g'], ['Pâte à tartiner', null, 'pot'],
        ['Extrait de vanille', null, 'ml'], ['Levure chimique', null, 'sachet'], ['Flocons d\'avoine', '🥣', 'g'],
        ['Muesli', '🥣', 'g'], ['Céréales', '🥣', 'paquet'], ['Biscuits', '🍪', 'paquet'], ['Amandes', null, 'g'],
        ['Poudre d\'amande', null, 'g'], ['Noisettes', '🌰', 'g'], ['Noix', null, 'g'], ['Noix de cajou', null, 'g'],
        ['Cacahuètes', '🥜', 'g'], ['Beurre de cacahuète', '🥜', 'pot'], ['Raisins secs', null, 'g'], ['Dattes', null, 'g'],
        ['Graines de chia', null, 'g'], ['Compote', null, 'pot'],
      ],
    },
    'Condiments & Épices': {
      color: '#a893c4',
      items: [
        ['Sel', '🧂', 'pincée'], ['Poivre', '⚫', 'pincée'], ['Huile d\'olive', '🫒', 'c. à soupe'],
        ['Huile de tournesol', '🌻', 'c. à soupe'], ['Huile de sésame', '🫙', 'c. à café'], ['Vinaigre balsamique', '🍶', 'c. à soupe'],
        ['Vinaigre de riz', '🍶', 'c. à soupe'], ['Moutarde', '🌭', 'c. à café'], ['Mayonnaise', '🥚', 'c. à soupe'],
        ['Ketchup', '🍅', 'c. à soupe'], ['Sauce soja', '🥢', 'c. à soupe'], ['Sauce huître', '🦪', 'c. à soupe'],
        ['Nuoc-mâm', '🐟', 'c. à soupe'], ['Gochujang', '🌶️', 'c. à soupe'], ['Sriracha', '🌶️', 'c. à café'],
        ['Harissa', '🌶️', 'c. à café'], ['Pesto', '🌿', 'pot'], ['Miso', '🫙', 'c. à soupe'], ['Concentré de tomate', '🍅', 'c. à soupe'],
        ['Paprika', '🌶️', 'c. à café'], ['Curcuma', '🟡', 'c. à café'], ['Cumin', '🟤', 'c. à café'], ['Curry', '🍛', 'c. à café'],
        ['Cannelle', '🪵', 'c. à café'], ['Piment d\'Espelette', '🌶️', 'pincée'], ['Herbes de Provence', '🌿', 'c. à café'],
        ['Origan', '🌿', 'c. à café'], ['Laurier', '🍃', 'feuille'], ['Graines de sésame', '⚪', 'c. à soupe'],
        ['Aromat', null, 'pincée'], ['Ras el hanout', '🟠', 'c. à café'],
      ],
    },
    Surgelés: {
      color: '#7fa7bf',
      items: [
        ['Petits pois surgelés', '🫛', 'g'], ['Épinards surgelés', '🥬', 'g'], ['Légumes surgelés', '🥦', 'g'],
        ['Frites surgelées', '🍟', 'g'], ['Pizza surgelée', '🍕', 'pièce'], ['Fruits rouges surgelés', '🍓', 'g'],
        ['Crevettes surgelées', '🦐', 'g'], ['Glace', '🍨', 'pot'], ['Sorbet', '🍧', 'pot'],
      ],
    },
    Boissons: {
      color: '#6fb0a4',
      items: [
        ['Eau', '💧', 'l'], ['Eau gazeuse', '💧', 'l'], ['Jus d\'orange', '🧃', 'l'], ['Jus de pomme', '🧃', 'l'],
        ['Thé froid', '🧋', 'l'], ['Rivella', null, 'l'], ['Soda', '🥤', 'l'], ['Bière', '🍺', 'bouteille'],
        ['Vin rouge', '🍷', 'bouteille'], ['Vin blanc', '🥂', 'bouteille'], ['Café', '☕', 'paquet'], ['Thé', '🍵', 'paquet'],
        ['Lait d\'avoine', '🥛', 'l'], ['Lait d\'amande', '🥛', 'l'],
      ],
    },
  };

  /* Familles d'unités pour la barre d'ajout */
  const UNIT_GROUPS = [
    { id: 'mass', label: 'Masse', units: ['g', 'kg'] },
    { id: 'liquid', label: 'Liquide', units: ['ml', 'cl', 'dl', 'l'] },
    { id: 'count', label: 'Quantité', units: ['pièce', 'gousse', 'tranche', 'botte', 'boîte', 'paquet', 'pot', 'sachet', 'c. à soupe', 'c. à café', 'pincée'] },
  ];

  function unitGroupOf(unit) {
    const u = String(unit || '').trim();
    if (!u) return 'count';
    const g = UNIT_GROUPS.find((grp) => grp.units.includes(u));
    return g ? g.id : 'count';
  }

  return { AISLES, UNIT_GROUPS, unitGroupOf };
})();
