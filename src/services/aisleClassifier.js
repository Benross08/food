/**
 * Détection automatique du rayon d'un ingrédient à partir de son nom (dictionnaire de mots-clés français).
 *
 * Fonctionnement :
 * - Mots-clés et noms sont normalisés de la même façon (sans accents, minuscules, singulier, œ → oe),
 *   puis comparés en mots ou expressions entières : « poivre » ne correspond pas à « poivron ».
 * - Les rayons marqués `priority` (Surgelés) l'emportent dès qu'un de leurs mots apparaît
 *   (« petits pois surgelés » → Surgelés).
 * - Sinon, parmi toutes les correspondances, on retient celle qui apparaît le plus tôt dans le nom
 *   (« beurre ou huile » → Produits laitiers), puis la plus longue (« lait de coco » plutôt que « lait »).
 * - Les noms de rayons doivent correspondre à ceux de la table `aisles` ; un rayon absent est ignoré.
 *
 * Pour enrichir : ajouter des mots au rayon voulu (au singulier, accents facultatifs), puis lancer
 * `node tests/aisleClassifier.test.js`. Les expressions précises (« tomate concassée ») peuvent
 * cohabiter avec le mot général (« tomate ») d'un autre rayon : la plus longue gagne.
 */
const { normalizeIngredientName } = require('./units');

const DICTIONARY = [
  {
    aisle: 'Surgelés',
    priority: true,
    keywords: [
      'surgele', 'surgelee', 'congele', 'congelee',
    ],
  },
  {
    // sans priorité : « sucre glace » reste en épicerie sucrée (expression plus longue)
    aisle: 'Surgelés',
    keywords: ['glace', 'glace vanille', 'creme glacee', 'sorbet', 'esquimau', 'buche glacee', 'frite', 'potatoes', 'nugget surgele'],
  },
  {
    aisle: 'Fruits & Légumes',
    keywords: [
      // légumes
      'tomate', 'tomate cerise', 'tomate grappe', 'tomate coeur de boeuf', 'oignon', 'oignon rouge', 'oignon blanc',
      'oignon jaune', 'oignon nouveau', 'oignon vert', 'cebette', 'ciboule', 'echalote', 'ail', 'gousse d\'ail', 'ail frais',
      'carotte', 'pomme de terre', 'patate', 'patate douce', 'grenaille', 'courgette', 'aubergine', 'poivron',
      'poivron rouge', 'poivron vert', 'poivron jaune', 'piment', 'piment vert', 'piment rouge', 'jalapeno',
      'concombre', 'cornichon frais', 'salade', 'laitue', 'iceberg', 'romaine', 'batavia', 'feuille de chene', 'roquette',
      'mache', 'mesclun', 'cresson', 'endive', 'chicoree', 'frisee', 'epinard', 'pousse d\'epinard', 'blette', 'bette',
      'chou', 'chou blanc', 'chou rouge', 'chou vert', 'chou frise', 'chou-fleur', 'chou de bruxelles', 'chou chinois',
      'chou pointu', 'choux', 'choux de bruxelles', 'kale', 'brocoli', 'romanesco', 'pak choi', 'bok choy', 'poireau', 'celeri', 'celeri branche',
      'celeri-rave', 'celeri rave', 'fenouil', 'radis', 'radis noir', 'daikon', 'betterave', 'navet', 'panais', 'rutabaga',
      'topinambour', 'salsifis', 'potiron', 'citrouille', 'courge', 'butternut', 'potimarron', 'courge spaghetti',
      'champignon', 'champignon de paris', 'champignon brun', 'shiitake', 'pleurote', 'girolle', 'cepe', 'morille',
      'enoki', 'petit pois', 'pois gourmand', 'mange-tout', 'haricot vert', 'haricot plat', 'feve', 'edamame', 'asperge',
      'asperge verte', 'asperge blanche', 'artichaut', 'avocat', 'epi de mais', 'mais frais', 'germe de soja',
      'pousse de soja', 'pousse de bambou fraiche', 'gingembre', 'gingembre frais', 'curcuma frais', 'citronnelle',
      'galanga', 'okra', 'gombo', 'chayotte', 'manioc', 'igname', 'taro',
      // herbes fraîches
      'herbe fraiche', 'persil', 'persil plat', 'persil frise', 'basilic', 'basilic thai', 'coriandre', 'ciboulette',
      'menthe', 'aneth', 'estragon', 'cerfeuil', 'thym', 'thym frais', 'romarin', 'sauge', 'livèche', 'oseille',
      'feuille de shiso', 'shiso', 'feuille de kaffir', 'combava',
      // fruits
      'fruit', 'legume', 'citron', 'citron jaune', 'citron vert', 'lime', 'jus de citron', 'jus de citron vert',
      'zeste', 'zeste de citron', 'orange', 'orange sanguine', 'clementine', 'mandarine', 'pamplemousse', 'pomelo',
      'pomme', 'poire', 'coing', 'banane', 'plantain', 'fraise', 'framboise', 'myrtille', 'mure', 'groseille', 'cassis',
      'cerise', 'raisin', 'peche', 'nectarine', 'brugnon', 'abricot', 'prune', 'mirabelle', 'reine-claude', 'quetsche',
      'kiwi', 'mangue', 'ananas', 'melon', 'pasteque', 'grenade', 'figue', 'kaki', 'fruit de la passion', 'maracuja',
      'litchi', 'papaye', 'goyave', 'noix de coco fraiche', 'physalis', 'rhubarbe', 'fruit rouge',
    ],
  },
  {
    aisle: 'Viandes & Poissons',
    keywords: [
      'viande', 'viande hachee', 'hache de boeuf', 'boeuf hache', 'poulet', 'poulet entier', 'blanc de poulet',
      'filet de poulet', 'escalope de poulet', 'cuisse de poulet', 'haut de cuisse', 'pilon', 'aile de poulet',
      'emince de poulet', 'volaille', 'dinde', 'escalope de dinde', 'canard', 'magret', 'confit de canard', 'pintade',
      'caille', 'lapin', 'boeuf', 'steak', 'steak hache', 'entrecote', 'faux-filet', 'rumsteck', 'bavette', 'onglet',
      'filet de boeuf', 'roti de boeuf', 'paleron', 'joue de boeuf', 'bourguignon', 'pot-au-feu', 'carpaccio',
      'emince de boeuf', 'bulgogi', 'veau', 'escalope de veau', 'blanquette', 'osso buco', 'porc', 'filet mignon',
      'cote de porc', 'echine', 'travers', 'ribs', 'poitrine', 'poitrine de porc', 'samgyeopsal', 'roti de porc',
      'agneau', 'gigot', 'souris d\'agneau', 'cote d\'agneau', 'kebab', 'escalope', 'cote', 'roti', 'jambon',
      'jambon blanc', 'jambon cru', 'prosciutto', 'speck', 'bresaola', 'viande sechee', 'viande sechee des grison',
      'lardon', 'bacon', 'pancetta', 'saucisse', 'saucisse de veau', 'saucisse de vienne', 'saucisson', 'cervelas',
      'chipolata', 'chorizo', 'merguez', 'salami', 'mortadelle', 'rillette', 'pate de campagne', 'terrine', 'foie gras',
      'boudin', 'andouillette', 'nugget', 'cordon bleu', 'boulette', 'boulette de viande',
      'poisson', 'filet de poisson', 'saumon', 'saumon fume', 'pave de saumon', 'truite', 'truite fumee', 'thon',
      'steak de thon', 'cabillaud', 'dos de cabillaud', 'colin', 'lieu', 'merlu', 'merlan', 'sole', 'bar', 'loup',
      'dorade', 'daurade', 'perche', 'filet de perche', 'fera', 'sandre', 'brochet', 'tilapia', 'pangasius', 'haddock',
      'sardine', 'maquereau', 'anchois', 'hareng', 'crevette', 'gambas', 'langoustine', 'homard', 'crabe', 'moule',
      'huitre', 'saint-jacques', 'noix de saint-jacques', 'coquille saint-jacques', 'palourde', 'calamar', 'encornet',
      'seiche', 'poulpe', 'surimi', 'fruit de mer', 'oeufs de poisson', 'tarama',
    ],
  },
  {
    aisle: 'Produits laitiers & Œufs',
    keywords: [
      'oeuf', 'oeuf frais', 'jaune d\'oeuf', 'blanc d\'oeuf', 'lait', 'lait entier', 'lait demi-ecreme', 'lait ecreme',
      'lait sans lactose', 'babeurre', 'lait ribot', 'beurre', 'beurre doux', 'beurre demi-sel', 'beurre sale',
      'creme', 'creme fraiche', 'creme epaisse', 'creme liquide', 'creme entiere', 'creme double', 'creme acidulee',
      'demi-creme', 'creme a cafe', 'creme fouettee', 'chantilly', 'yaourt', 'yogourt', 'yaourt grec', 'skyr',
      'fromage blanc', 'faisselle', 'petit suisse', 'sere', 'quark', 'dessert lacte', 'flan', 'creme dessert',
      'fromage', 'fromage rape', 'fromage frais', 'mascarpone', 'ricotta', 'mozzarella', 'burrata', 'parmesan',
      'grana padano', 'pecorino', 'gruyere', 'emmental', 'comte', 'beaufort', 'appenzeller', 'tete de moine',
      'vacherin', 'vacherin fribourgeois', 'tomme', 'raclette', 'fromage a raclette', 'fondue', 'moitie-moitie',
      'reblochon', 'cheddar', 'gouda', 'edam', 'mimolette', 'feta', 'chevre', 'buche de chevre', 'roquefort',
      'gorgonzola', 'bleu', 'camembert', 'brie', 'munster', 'mont d\'or', 'cancoillotte', 'philadelphia',
      'fromage a tartiner', 'cottage cheese', 'cottage', 'halloumi', 'paneer', 'tofu', 'tofu soyeux', 'tempeh',
    ],
  },
  {
    aisle: 'Boulangerie',
    keywords: [
      'pain', 'pain de mie', 'pain complet', 'pain de campagne', 'pain aux cereales', 'pain burger', 'pain a burger',
      'pain hot-dog', 'pain pita', 'pain naan', 'baguette', 'ficelle', 'brioche', 'tresse', 'zopf', 'croissant',
      'pain au chocolat', 'viennoiserie', 'tortilla', 'wrap', 'galette de ble', 'pita', 'naan', 'chapati', 'bagel',
      'muffin anglais', 'focaccia', 'ciabatta', 'biscotte', 'pain grille', 'gressin', 'pain azyme',
      'pate brisee', 'pate feuilletee', 'pate sablee', 'pate a pizza', 'pate a tarte', 'pate filo', 'pate phyllo',
      'feuille de brick', 'galette des rois',
    ],
  },
  {
    aisle: 'Épicerie salée',
    keywords: [
      // féculents
      'riz', 'riz basmati', 'riz thai', 'riz jasmin', 'riz rond', 'riz arborio', 'riz a risotto', 'riz a sushi',
      'riz complet', 'riz sauvage', 'riz gluant', 'pate', 'pates fraiches', 'spaghetti', 'spaghettini', 'penne',
      'fusilli', 'farfalle', 'tagliatelle', 'linguine', 'macaroni', 'coquillette', 'rigatoni', 'conchiglie', 'orzo',
      'lasagne', 'feuille de lasagne', 'cannelloni', 'ravioli', 'raviolis', 'tortellini', 'tortellinis', 'gnocchi', 'gnocchis', 'spaghettis', 'macaronis', 'spatzli', 'knopfli', 'nouille',
      'nouille de riz', 'nouille chinoise', 'nouille instantanee', 'ramen', 'udon', 'soba', 'vermicelle',
      'vermicelle de riz', 'galette de riz', 'feuille de riz', 'semoule', 'couscous', 'boulgour', 'quinoa', 'sarrasin',
      'millet', 'orge', 'epeautre', 'polenta', 'tapioca', 'puree en flocon', 'rosti',
      // légumineuses et conserves
      'lentille', 'lentille corail', 'lentille verte', 'pois chiche', 'pois casse', 'haricot rouge', 'haricot blanc',
      'haricot noir', 'haricot coco', 'flageolet', 'feve seche', 'conserve', 'boite', 'mais', 'mais doux', 'mais en conserve',
      'tomate concassee', 'tomate pelee', 'tomate en conserve', 'tomate en boite', 'coulis de tomate', 'passata',
      'pulpe de tomate', 'puree de tomate', 'sauce tomate', 'tomate sechee', 'thon en boite', 'thon en conserve',
      'sardine en boite', 'maquereau en conserve', 'lait de coco', 'creme de coco', 'champignon noir',
      'champignon seche', 'pousse de bambou', 'menma', 'chataigne', 'cornichon', 'olive', 'olive noire', 'olive verte',
      'capre', 'artichaut en conserve', 'coeur de palmier', 'poivron grille', 'kimchi',
      // farines, aides à la cuisine, apéritif
      'farine', 'farine de ble', 'farine complete', 'farine de riz', 'farine de mais', 'fecule', 'fecule de mais',
      'maizena', 'chapelure', 'panko', 'levure de boulanger', 'levure seche', 'levure', 'bouillon', 'bouillon cube',
      'cube de bouillon', 'bouillon de legume', 'bouillon de volaille', 'bouillon de boeuf', 'fond de veau',
      'fond de volaille', 'fumet de poisson', 'soupe', 'soupe instantanee', 'algue', 'nori', 'feuille de nori',
      'wakame', 'kombu', 'chips', 'cracker', 'biscuit aperitif', 'bretzel', 'cacahuete salee', 'pop-corn',
    ],
  },
  {
    aisle: 'Épicerie sucrée',
    keywords: [
      'sucre', 'sucre en poudre', 'sucre glace', 'sucre roux', 'sucre de canne', 'sucre vanille', 'sucre vanilline',
      'cassonade', 'vergeoise', 'edulcorant', 'miel', 'sirop', 'sirop d\'erable', 'sirop d\'agave', 'sirop de riz',
      'melasse', 'confiture', 'gelee', 'marmelade', 'compote', 'puree de fruit', 'pate a tartiner', 'nutella',
      'chocolat', 'chocolat noir', 'chocolat au lait', 'chocolat blanc', 'chocolat patissier', 'pepite de chocolat',
      'cacao', 'cacao en poudre', 'poudre de cacao', 'ovomaltine', 'vanille', 'gousse de vanille', 'extrait de vanille',
      'arome', 'colorant alimentaire', 'levure chimique', 'poudre a lever', 'bicarbonate', 'gelatine', 'agar-agar',
      'pectine', 'biscuit', 'speculoos', 'boudoir', 'biscuit cuillere', 'petit beurre', 'cookie', 'madeleine',
      'gaufre', 'cereale', 'muesli', 'birchermuesli', 'granola', 'flocon d\'avoine', 'avoine', 'son d\'avoine',
      'amande', 'amande effilee', 'poudre d\'amande', 'amande en poudre', 'noisette', 'poudre de noisette', 'noix',
      'cerneau de noix', 'noix de cajou', 'noix de pecan', 'noix du bresil', 'noix de macadamia', 'pistache',
      'pignon de pin', 'cacahuete', 'beurre de cacahuete', 'puree d\'amande', 'graine de chia', 'graine de lin',
      'graine de courge', 'graine de tournesol', 'noix de coco rapee', 'lait concentre', 'raisin sec', 'datte',
      'abricot sec', 'pruneau', 'figue seche', 'cranberry sechee', 'fruit sec', 'bonbon', 'caramel', 'meringue',
      'pralin', 'nougat', 'marron glace', 'creme de marron',
    ],
  },
  {
    aisle: 'Condiments & Épices',
    keywords: [
      // sel, poivre, épices
      'sel', 'sel fin', 'gros sel', 'fleur de sel', 'sel de mer', 'poivre', 'poivre noir', 'poivre blanc',
      'poivre du sichuan', 'baie rose', 'paprika', 'paprika fume', 'curcuma', 'curcuma en poudre', 'cumin', 'carvi',
      'curry', 'pate de curry', 'curry vert', 'curry rouge', 'cannelle', 'baton de cannelle', 'muscade',
      'noix de muscade', 'cardamome', 'clou de girofle', 'anis', 'anis etoile', 'badiane', 'safran', 'piment d\'espelette',
      'piment de cayenne', 'cayenne', 'chili', 'piment en poudre', 'flocon de piment', 'piment seche', 'gochugaru',
      'ras el hanout', 'garam masala', 'cinq epice', '5 epice', 'quatre epice', 'tandoori', 'colombo', 'zaatar',
      'sumac', 'fenugrec', 'graine de fenouil', 'graine de moutarde', 'graine de coriandre', 'graine de sesame',
      'sesame', 'sesame grille', 'epice', 'melange d\'epice', 'aromat', 'herbe de provence', 'herbe sechee', 'origan',
      'laurier', 'feuille de laurier', 'bouquet garni', 'persil seche', 'basilic seche', 'thym seche', 'romarin seche',
      'origan seche', 'menthe sechee', 'ciboulette sechee', 'coriandre moulue', 'coriandre en poudre',
      'gingembre moulu', 'gingembre en poudre', 'ail en poudre', 'ail semoule', 'oignon en poudre', 'oignon frit',
      // huiles et vinaigres
      'huile', 'huile d\'olive', 'huile de tournesol', 'huile de colza', 'huile de sesame', 'huile de coco',
      'huile d\'arachide', 'huile neutre', 'vinaigre', 'vinaigre balsamique', 'vinaigre de vin', 'vinaigre de cidre',
      'vinaigre de riz', 'vinaigre blanc', 'creme de balsamique',
      // sauces et condiments
      'moutarde', 'moutarde a l\'ancienne', 'ketchup', 'mayonnaise', 'sauce', 'sauce soja', 'sauce soja sucree',
      'tamari', 'nuoc mam', 'sauce poisson', 'sauce huitre', 'sauce hoisin', 'sauce teriyaki', 'sauce barbecue',
      'sauce worcestershire', 'sauce piquante', 'sauce sriracha', 'sriracha', 'tabasco', 'harissa', 'sambal',
      'pesto', 'tapenade', 'tahini', 'tahin', 'houmous', 'miso', 'gochujang', 'doenjang', 'wasabi', 'mirin', 'sake',
      'pate miso', 'pate de sesame', 'piment doux', 'ponzu', 'cenovis', 'marmite', 'concentre', 'concentre de tomate', 'jus de viande', 'vinaigrette', 'relish',
      'chutney', 'raifort',
    ],
  },
  {
    aisle: 'Boissons',
    keywords: [
      'eau', 'eau minerale', 'eau gazeuse', 'eau petillante', 'jus', 'jus d\'orange', 'jus de pomme', 'jus de fruit',
      'nectar', 'smoothie', 'soda', 'coca', 'cola', 'limonade', 'rivella', 'ice tea', 'the froid', 'sirop de grenadine',
      'boisson', 'boisson energisante', 'biere', 'vin', 'vin blanc', 'vin rouge', 'vin rose', 'champagne', 'prosecco',
      'cidre', 'porto', 'rhum', 'cognac', 'kirsch', 'liqueur', 'whisky', 'vodka', 'gin', 'cafe', 'cafe moulu',
      'capsule de cafe', 'cafe soluble', 'the', 'the vert', 'the noir', 'infusion', 'tisane', 'chocolat chaud',
      'lait d\'avoine', 'lait d\'amande', 'lait de soja', 'lait de riz', 'boisson vegetale', 'kombucha',
    ],
  },
];

const normalize = (text) =>
  normalizeIngredientName(String(text || '').replace(/œ/g, 'oe').replace(/Œ/g, 'Oe').replace(/æ/g, 'ae')).replace(/-/g, ' ');

// Pré-normalisation des mots-clés une seule fois
const COMPILED = DICTIONARY.map(({ aisle, priority, keywords }) => ({
  aisle,
  priority: Boolean(priority),
  keywords: [...new Set(keywords.map(normalize).filter(Boolean))],
}));

/**
 * Renvoie le nom du rayon le plus probable, ou null si rien ne correspond.
 * @param {string} name nom brut de l'ingrédient (ex. « Petits pois surgelés »)
 */
function classifyAisleName(name) {
  const norm = normalize(name);
  if (!norm) return null;
  const hay = ` ${norm} `;
  let best = null;
  for (const { aisle, priority, keywords } of COMPILED) {
    for (const kw of keywords) {
      const pos = hay.indexOf(` ${kw} `);
      if (pos === -1) continue;
      if (priority) return aisle;
      if (!best || pos < best.pos || (pos === best.pos && kw.length > best.len)) {
        best = { aisle, pos, len: kw.length };
      }
    }
  }
  return best ? best.aisle : null;
}

module.exports = { classifyAisleName, DICTIONARY };
