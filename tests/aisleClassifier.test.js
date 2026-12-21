/**
 * Tests du dictionnaire de rayons : node tests/aisleClassifier.test.js
 * Ajoutez ici chaque ingrédient mal classé rencontré, avec le rayon attendu.
 */
const { classifyAisleName } = require('../src/services/aisleClassifier');

const FL = 'Fruits & Légumes';
const VP = 'Viandes & Poissons';
const LO = 'Produits laitiers & Œufs';
const BO = 'Boulangerie';
const ES = 'Épicerie salée';
const SU = 'Épicerie sucrée';
const CE = 'Condiments & Épices';
const SG = 'Surgelés';
const BS = 'Boissons';

const CASES = {
  // cas signalés
  'Poivron rouge': FL, 'Persil frais': FL, 'Petits pois surgelés': SG, Paprika: CE, Curcuma: CE, Poivre: CE,
  'Bouillon de volaille': ES, Eau: BS, 'Pousses de soja': FL, 'Beurre ou huile': LO,
  // pièges : mot d'un autre rayon dans le nom
  'Lait de coco': ES, 'Crème de coco': ES, Lait: LO, 'Lait concentré sucré': SU, "Lait d'avoine": BS,
  'Sucre en poudre': SU, 'Sucre glace': SU, 'Glace vanille': SG, 'Crème glacée': SG, 'Épinards congelés': SG,
  'Germe de soja': FL, 'Sauce soja': CE, 'Persil haché': FL, 'Persil séché': CE, 'Jus de citron': FL,
  "Jus d'orange": BS, 'Jus de pomme': BS, 'Tomates concassées': ES, 'Tomates cerises': FL, 'Tomates séchées': ES,
  'Sauce tomate': ES, 'Concentré de tomate': CE, "Huile d'olive": CE, 'Olives noires': ES, Pâtes: ES,
  'Pâte feuilletée': BO, 'Pâte de curry rouge': CE, 'Pâté de campagne': VP, 'Pois chiches': ES, 'Petits pois': FL,
  'Haricots verts': FL, 'Haricots rouges': ES, 'Noix de muscade': CE, 'Noix de cajou': SU, 'Beurre de cacahuète': SU,
  Beurre: LO, 'Gingembre frais': FL, 'Gingembre moulu': CE, 'Pommes de terre': FL, Pommes: FL, Maïs: ES,
  'Épi de maïs': FL, 'Pousses de bambou': ES, 'Chocolat chaud': BS, 'Chocolat noir': SU, 'Sirop de grenadine': BS,
  "Sirop d'érable": SU, 'Fruits de mer': VP, 'Fruits secs': SU, "Œufs de poisson": VP, Œufs: LO, 'Jaunes d\'œufs': LO,
  'Bouillon de légumes': ES, 'Vinaigre balsamique': CE, 'Pain de mie': BO, 'Tortillas': BO,
  // fruits et légumes
  Courgettes: FL, Aubergine: FL, Carottes: FL, 'Oignon rouge': FL, Échalotes: FL, Ail: FL, Brocoli: FL,
  'Chou-fleur': FL, 'Choux de Bruxelles': FL, Poireaux: FL, Céleri: FL, Fenouil: FL, Radis: FL, Betteraves: FL,
  Potimarron: FL, 'Champignons de Paris': FL, Shiitakés: FL, Asperges: FL, Avocat: FL, Concombre: FL, Roquette: FL,
  Coriandre: FL, Basilic: FL, Ciboulette: FL, Menthe: FL, Citron: FL, 'Citron vert': FL, Bananes: FL, Fraises: FL,
  Myrtilles: FL, Mangue: FL, Ananas: FL, Rhubarbe: FL, Edamame: FL, Citronnelle: FL,
  // viandes et poissons
  'Blanc de poulet': VP, 'Cuisses de poulet': VP, 'Bœuf haché': VP, 'Viande hachée': VP, Entrecôte: VP, Lardons: VP,
  'Jambon cru': VP, Cervelas: VP, 'Viande séchée des Grisons': VP, 'Saucisse de veau': VP, Chorizo: VP,
  'Filet de saumon': VP, 'Saumon fumé': VP, 'Filets de perche': VP, Cabillaud: VP, Crevettes: VP, Moules: VP,
  'Noix de Saint-Jacques': VP, Calamars: VP, 'Thon frais': VP,
  // laitiers
  'Crème fraîche': LO, 'Crème entière': LO, 'Demi-crème': LO, 'Yaourt grec': LO, 'Fromage blanc': LO, Séré: LO,
  Mozzarella: LO, Parmesan: LO, Gruyère: LO, 'Vacherin fribourgeois': LO, 'Fromage à raclette': LO, Feta: LO,
  'Fromage de chèvre': LO, Mascarpone: LO, Ricotta: LO, Tofu: LO,
  // boulangerie
  Baguette: BO, Tresse: BO, Croissants: BO, 'Pain complet': BO, 'Pains à burger': BO, Naan: BO, 'Pâte à pizza': BO,
  // épicerie salée
  'Riz basmati': ES, 'Riz à risotto': ES, Spaghetti: ES, Penne: ES, Lasagnes: ES, Gnocchis: ES, 'Nouilles udon': ES,
  'Nouilles de riz': ES, 'Vermicelles de riz': ES, Semoule: ES, Couscous: ES, Quinoa: ES, Lentilles: ES,
  'Lentilles corail': ES, Farine: ES, Maïzena: ES, Chapelure: ES, Panko: ES, 'Levure de boulanger': ES,
  'Thon en boîte': ES, 'Feuilles de nori': ES, Kimchi: ES, Cornichons: ES, Câpres: ES, Chips: ES, Spätzli: ES,
  // épicerie sucrée
  Sucre: SU, 'Sucre roux': SU, Miel: SU, Confiture: SU, Cacao: SU, 'Extrait de vanille': SU, 'Levure chimique': SU,
  Gélatine: SU, "Flocons d'avoine": SU, Amandes: SU, 'Poudre d\'amande': SU, Noisettes: SU, Noix: SU,
  'Raisins secs': SU, Dattes: SU, 'Pépites de chocolat': SU, Biscuits: SU, Speculoos: SU, Ovomaltine: SU,
  // condiments et épices
  Sel: CE, 'Fleur de sel': CE, Cumin: CE, 'Cumin moulu': CE, Cannelle: CE, 'Piment d\'Espelette': CE,
  'Herbes de Provence': CE, Origan: CE, 'Feuilles de laurier': CE, 'Graines de sésame': CE, 'Huile de sésame': CE,
  Moutarde: CE, Mayonnaise: CE, Ketchup: CE, 'Sauce huître': CE, 'Nuoc-mâm': CE, Gochujang: CE, Miso: CE,
  Sriracha: CE, Harissa: CE, Pesto: CE, Tahini: CE, Mirin: CE, Aromat: CE, 'Ras el hanout': CE, 'Garam masala': CE,
  // surgelés
  'Frites surgelées': SG, Sorbet: SG, 'Pizza surgelée': SG,
  // boissons
  'Eau gazeuse': BS, Bière: BS, 'Vin blanc': BS, 'Vin rouge': BS, Café: BS, Thé: BS, 'Thé vert': BS, Rivella: BS,
  'Lait d\'amande': BS, Kirsch: BS,
  'Pâte miso': CE, 'Piment doux ou chili en poudre': CE,
  // inconnu
  'Truc introuvable': null,
};

let failures = 0;
for (const [name, expected] of Object.entries(CASES)) {
  const got = classifyAisleName(name);
  if (got !== expected) {
    failures += 1;
    console.log(`✗ ${name} → ${got} (attendu : ${expected})`);
  }
}
const total = Object.keys(CASES).length;
console.log(`${total - failures}/${total} ingrédients bien classés`);
process.exit(failures ? 1 : 0);
