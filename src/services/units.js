/**
 * Normalisation des noms d'ingrédients, des unités et fusion/conversion intelligente.
 */

const INVARIANT_S_WORDS = new Set([
  'mais', 'riz', 'radis', 'ananas', 'jus', 'pois', 'houmous', 'couscous',
  'saumon', 'thon', 'persil', 'coulis', 'cassis', 'brebis', 'cervelas',
  'chips', 'speculoos', 'spaghetti', 'macaroni', 'ravioli', 'gnocchi',
]);

function stripDiacritics(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function normalizeIngredientName(name) {
  const cleaned = stripDiacritics(name)
    .toLowerCase()
    .replace(/['’]/g, "'")
    .replace(/[^a-z0-9'\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) return '';

  // Singularise le premier mot si pluriel simple (ex: "tomates cerises" -> "tomate cerise", "oignons" -> "oignon")
  const words = cleaned.split(' ').map((w) => {
    if (w.length <= 3 || INVARIANT_S_WORDS.has(w)) return w;
    if (w.endsWith('eaux') && w.length > 5) return w.slice(0, -1); // poireaux -> poireau
    if (w.endsWith('aux') && w.length > 4) return w; // keep special cases safe
    if (w.endsWith('s') && !w.endsWith('ss') && !w.endsWith('us') && !w.endsWith('is')) {
      return w.slice(0, -1);
    }
    return w;
  });

  return words.join(' ');
}

const MASS_TO_G = {
  mg: 0.001,
  g: 1,
  kg: 1000,
};

const VOLUME_TO_ML = {
  ml: 1,
  cl: 10,
  dl: 100,
  l: 1000,
};

const UNIT_ALIASES = {
  // Masse
  mg: 'mg',
  milligramme: 'mg',
  milligrammes: 'mg',
  g: 'g',
  gr: 'g',
  gramme: 'g',
  grammes: 'g',
  kg: 'kg',
  kilo: 'kg',
  kilos: 'kg',
  kilogramme: 'kg',
  kilogrammes: 'kg',

  // Volume
  ml: 'ml',
  millilitre: 'ml',
  millilitres: 'ml',
  cl: 'cl',
  centilitre: 'cl',
  centilitres: 'cl',
  dl: 'dl',
  decilitre: 'dl',
  decilitres: 'dl',
  l: 'l',
  lt: 'l',
  litre: 'l',
  litres: 'l',

  // Pièces / unités
  piece: 'pièce',
  pieces: 'pièce',
  pce: 'pièce',
  pces: 'pièce',
  unite: 'pièce',
  unites: 'pièce',
  u: 'pièce',

  // Mesures culinaires
  cs: 'c. à soupe',
  cas: 'c. à soupe',
  'c.s': 'c. à soupe',
  'c.s.': 'c. à soupe',
  'c a s': 'c. à soupe',
  'c. a s.': 'c. à soupe',
  'c. a soupe': 'c. à soupe',
  'cuillere a soupe': 'c. à soupe',
  'cuilleres a soupe': 'c. à soupe',
  tbsp: 'c. à soupe',

  cc: 'c. à café',
  cac: 'c. à café',
  'c.c': 'c. à café',
  'c.c.': 'c. à café',
  'c a c': 'c. à café',
  'c. a c.': 'c. à café',
  'c. a cafe': 'c. à café',
  'cuillere a cafe': 'c. à café',
  'cuilleres a cafe': 'c. à café',
  tsp: 'c. à café',

  // Autres unités fréquentes
  gousse: 'gousse',
  gousses: 'gousse',
  tranche: 'tranche',
  tranches: 'tranche',
  boite: 'boîte',
  boites: 'boîte',
  sachet: 'sachet',
  sachets: 'sachet',
  botte: 'botte',
  bottes: 'botte',
  pincee: 'pincée',
  pincees: 'pincée',
  feuille: 'feuille',
  feuilles: 'feuille',
  branche: 'branche',
  branches: 'branche',
  brin: 'brin',
  brins: 'brin',
  pot: 'pot',
  pots: 'pot',
  paquet: 'paquet',
  paquets: 'paquet',
  bouteille: 'bouteille',
  bouteilles: 'bouteille',
  verre: 'verre',
  verres: 'verre',
  tasse: 'tasse',
  tasses: 'tasse',
  bouquet: 'bouquet',
  bouquets: 'bouquet',
  filet: 'filet',
  filets: 'filet',
};

function normalizeUnit(rawUnit) {
  const trimmed = String(rawUnit || '').trim();
  if (!trimmed) return '';
  const key = stripDiacritics(trimmed).toLowerCase().replace(/\s+/g, ' ');
  return UNIT_ALIASES[key] || trimmed.toLowerCase();
}

function roundQty(n) {
  const num = Number(n);
  if (!Number.isFinite(num) || num <= 0) return 1;
  return Math.round(num * 100) / 100;
}

function getUnitDimension(canonicalUnit) {
  if (canonicalUnit in MASS_TO_G) return 'mass';
  if (canonicalUnit in VOLUME_TO_ML) return 'volume';
  if (canonicalUnit === '' || canonicalUnit === 'pièce') return 'count';
  return `exact:${canonicalUnit}`;
}

/**
 * Fusionne deux quantités si leurs unités sont compatibles.
 * Retourne { quantity, unit } ou null si incompatibles.
 */
function mergeQuantities(qty1, rawUnit1, qty2, rawUnit2) {
  const q1 = Number(qty1) || 0;
  const q2 = Number(qty2) || 0;
  const u1 = normalizeUnit(rawUnit1);
  const u2 = normalizeUnit(rawUnit2);

  const dim1 = getUnitDimension(u1);
  const dim2 = getUnitDimension(u2);
  if (dim1 !== dim2) return null;

  if (dim1 === 'mass') {
    const totalG = q1 * MASS_TO_G[u1] + q2 * MASS_TO_G[u2];
    if (totalG >= 1000) {
      return { quantity: roundQty(totalG / 1000), unit: 'kg' };
    }
    return { quantity: roundQty(totalG), unit: 'g' };
  }

  if (dim1 === 'volume') {
    const totalMl = q1 * VOLUME_TO_ML[u1] + q2 * VOLUME_TO_ML[u2];
    if (totalMl >= 1000) {
      return { quantity: roundQty(totalMl / 1000), unit: 'l' };
    }
    return { quantity: roundQty(totalMl), unit: 'ml' };
  }

  if (dim1 === 'count') {
    const preferredUnit = u1 === 'pièce' || u2 === 'pièce' ? 'pièce' : '';
    return { quantity: roundQty(q1 + q2), unit: preferredUnit };
  }

  // Même unité exacte (ex: gousse + gousse)
  return { quantity: roundQty(q1 + q2), unit: u1 };
}

function formatQuantityUnit(qty, unit) {
  const q = roundQty(qty);
  const u = normalizeUnit(unit);
  if (!u) return `${q}`;
  if (u === 'pièce') return `${q} ${q > 1 ? 'pièces' : 'pièce'}`;
  const pluralMap = {
    gousse: 'gousses',
    tranche: 'tranches',
    boîte: 'boîtes',
    sachet: 'sachets',
    botte: 'bottes',
    pincée: 'pincées',
    feuille: 'feuilles',
    branche: 'branches',
    brin: 'brins',
    pot: 'pots',
    paquet: 'paquets',
    bouteille: 'bouteilles',
    verre: 'verres',
    tasse: 'tasses',
    bouquet: 'bouquets',
    filet: 'filets',
  };
  if (q > 1 && pluralMap[u]) return `${q} ${pluralMap[u]}`;
  return `${q} ${u}`;
}

module.exports = {
  stripDiacritics,
  normalizeIngredientName,
  normalizeUnit,
  roundQty,
  mergeQuantities,
  formatQuantityUnit,
};
