/* Préférences d'affichage, chargées dans <head> avant le rendu pour éviter un flash de thème.
   - Thème : "dark" (défaut) | "light"
   - Animations : "full" (défaut) | "calm" ; le réglage système « réduire les animations » force "calm". */
(function () {
  /* Journal des erreurs JS, affiché dans le diagnostic des réglages */
  window.__foodErrors = [];
  window.addEventListener('error', function (e) {
    window.__foodErrors.push((e.message || 'erreur') + (e.filename ? ' @' + e.filename.split('/').pop() + ':' + e.lineno : ''));
  });
  window.addEventListener('unhandledrejection', function (e) {
    window.__foodErrors.push('promesse : ' + (e.reason && e.reason.message ? e.reason.message : String(e.reason)));
  });

  var root = document.documentElement;
  function read(key, fallback) {
    try { return localStorage.getItem(key) || fallback; } catch (e) { return fallback; }
  }
  function write(key, value) {
    try { localStorage.setItem(key, value); } catch (e) { /* stockage indisponible */ }
  }
  var reduceQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;

  var prefs = {
    theme: read('food.theme', 'light') === 'dark' ? 'dark' : 'light',
    // null = l'utilisateur n'a rien choisi : on suit le réglage système
    motion: (function () { var m = read('food.motion', ''); return m === 'calm' || m === 'full' ? m : null; })(),
  };

  function systemReduced() { return Boolean(reduceQuery && reduceQuery.matches); }

  /* Le choix fait dans l'appli prime ; sans choix, on suit « réduire les animations » du système */
  function effectiveMotion() {
    if (prefs.motion) return prefs.motion;
    return systemReduced() ? 'calm' : 'full';
  }

  function apply() {
    root.setAttribute('data-theme', prefs.theme);
    root.setAttribute('data-motion', effectiveMotion());
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', prefs.theme === 'light' ? '#efe6da' : '#3b2f28');
  }

  window.FoodPrefs = {
    get: function () { return { theme: prefs.theme, motion: effectiveMotion(), motionChosen: Boolean(prefs.motion), systemReduced: systemReduced() }; },
    isCalm: function () { return root.getAttribute('data-motion') === 'calm'; },
    setTheme: function (t) { prefs.theme = t === 'dark' ? 'dark' : 'light'; write('food.theme', prefs.theme); apply(); },
    setMotion: function (m) { prefs.motion = m === 'calm' ? 'calm' : 'full'; write('food.motion', prefs.motion); apply(); },
  };

  if (reduceQuery && reduceQuery.addEventListener) reduceQuery.addEventListener('change', apply);
  apply();
  document.addEventListener('DOMContentLoaded', apply);
})();
