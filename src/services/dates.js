/* Dates « calendrier » (YYYY-MM-DD) dans le fuseau de l'application.
   Les listes de courses sont rattachées à un jour, pas à un instant. */

const APP_TZ = process.env.APP_TIMEZONE || 'Europe/Zurich';
const ISO_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

const WEEKDAYS = {
  dimanche: 0, sunday: 0, sun: 0, dim: 0,
  lundi: 1, monday: 1, mon: 1, lun: 1,
  mardi: 2, tuesday: 2, tue: 2, mar: 2,
  mercredi: 3, wednesday: 3, wed: 3, mer: 3,
  jeudi: 4, thursday: 4, thu: 4, jeu: 4,
  vendredi: 5, friday: 5, fri: 5, ven: 5,
  samedi: 6, saturday: 6, sat: 6, sam: 6,
};

const MONTHS_FR = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const DAYS_FR = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];

function pad(n) {
  return String(n).padStart(2, '0');
}

function todayISO(now = new Date()) {
  // en-CA formate en YYYY-MM-DD
  return new Intl.DateTimeFormat('en-CA', { timeZone: APP_TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

function toUTCDate(iso) {
  const m = ISO_RE.exec(iso);
  return new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
}

function fromUTCDate(d) {
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

function isValidISO(iso) {
  const m = ISO_RE.exec(String(iso || ''));
  if (!m) return false;
  const d = toUTCDate(iso);
  return fromUTCDate(d) === iso;
}

function addDays(iso, n) {
  const d = toUTCDate(iso);
  d.setUTCDate(d.getUTCDate() + n);
  return fromUTCDate(d);
}

function weekday(iso) {
  return toUTCDate(iso).getUTCDay();
}

function diffDays(a, b) {
  return Math.round((toUTCDate(b) - toUTCDate(a)) / 86400000);
}

function badDate(input) {
  const err = new Error(`Date non reconnue : « ${input} ». Utilisez AAAA-MM-JJ (ex. ${todayISO()}), « aujourd'hui », « demain » ou un jour de la semaine.`);
  err.status = 400;
  return err;
}

/* Accepte : 2026-12-20, 20.12.2026, 20/12, aujourd'hui, demain, après-demain,
   samedi, « samedi prochain », today, tomorrow… Les jours de la semaine désignent
   la prochaine occurrence (aujourd'hui inclus). */
function parseDateInput(input, { today = todayISO() } = {}) {
  if (input === undefined || input === null || input === '') return null;
  const raw = String(input).trim();
  if (isValidISO(raw)) return raw;

  const s = raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[’']/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (['aujourdhui', 'auj', 'today', 'ce jour'].includes(s)) return today;
  if (['demain', 'tomorrow'].includes(s)) return addDays(today, 1);
  if (['apres-demain', 'apres demain', 'apresdemain'].includes(s)) return addDays(today, 2);
  if (['hier', 'yesterday'].includes(s)) return addDays(today, -1);

  const dm = /^(\d{1,2})[./-](\d{1,2})(?:[./-](\d{2,4}))?$/.exec(s);
  if (dm) {
    const day = Number(dm[1]);
    const month = Number(dm[2]);
    let year = dm[3] ? Number(dm[3]) : Number(today.slice(0, 4));
    if (year < 100) year += 2000;
    let iso = `${year}-${pad(month)}-${pad(day)}`;
    if (!isValidISO(iso)) throw badDate(input);
    // Sans année : si la date est passée de plus d'un mois, on vise l'an prochain
    if (!dm[3] && diffDays(today, iso) < -31) iso = `${year + 1}-${pad(month)}-${pad(day)}`;
    return iso;
  }

  const words = s.replace(/^(ce |cette )/, '').split(' ');
  const next = words.length > 1 && ['prochain', 'prochaine', 'next'].includes(words[words.length - 1]);
  const nextFirst = words[0] === 'next';
  const dayWord = nextFirst ? words[1] : words[0];
  if (dayWord in WEEKDAYS && words.length <= 2) {
    const target = WEEKDAYS[dayWord];
    let delta = (target - weekday(today) + 7) % 7;
    if ((next || nextFirst) && delta === 0) delta = 7;
    return addDays(today, delta);
  }

  throw badDate(input);
}

function formatLongFR(iso) {
  const d = toUTCDate(iso);
  return `${DAYS_FR[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS_FR[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

function relativeLabelFR(iso, today = todayISO()) {
  const n = diffDays(today, iso);
  if (n === 0) return "aujourd'hui";
  if (n === 1) return 'demain';
  if (n === -1) return 'hier';
  if (n === 2) return 'après-demain';
  if (n > 0 && n < 7) return DAYS_FR[weekday(iso)];
  if (n > 0) return `dans ${n} jours`;
  return `il y a ${-n} jours`;
}

module.exports = {
  APP_TZ,
  todayISO,
  isValidISO,
  addDays,
  diffDays,
  weekday,
  parseDateInput,
  formatLongFR,
  relativeLabelFR,
};
