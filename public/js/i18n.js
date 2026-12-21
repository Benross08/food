/* ============================================================
   i18n — français / anglais, partagé par benross.ch, Grade et Food
   ------------------------------------------------------------
   Le français est la langue source : le code et le HTML restent
   écrits en français. En anglais, ce script traduit ce qui
   s'affiche, au fil de l'eau :
   - les textes et les attributs (placeholder, title, aria-label,
     alt) via un dictionnaire de phrases exactes et de modèles
     avec trous ({0}, {1}…) ;
   - les dates (toLocaleDateString('fr-…') → anglais) ;
   - alert / confirm / prompt ;
   - les graphiques Chart.js (libellés, légendes, titres).
   En français, il ne fait rien.

   Choix de langue : cookie `lang` sur .benross.ch (partagé par les
   trois sites), sinon la langue du navigateur. Changer de langue
   recharge la page.

   Utilisation :
     balise script src="/js/i18n.js" data-dict="/js/i18n-en.js", en premier dans <head>
     Le dictionnaire appelle I18N.add({ exact: {...}, patterns: [[fr, en], …] }).
     Un élément [data-lang-switch] devient le bouton FR/EN.
     translate="no" ou .notranslate : jamais traduit (données saisies).
     data-en="…" sur un élément : sa traduction exacte (textes ambigus).
   ============================================================ */
(function () {
  'use strict';
  if (window.I18N) return;

  var LANGS = ['fr', 'en'];
  var root = document.documentElement;

  function cookieLang() {
    var m = document.cookie.match(/(?:^|;\s*)lang=(fr|en)(?:;|$)/);
    return m ? m[1] : null;
  }
  function detect() {
    var c = cookieLang();
    if (c) return c;
    try { var s = localStorage.getItem('lang'); if (LANGS.indexOf(s) >= 0) return s; } catch (e) {}
    var list = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || 'fr'];
    for (var i = 0; i < list.length; i++) {
      var l = String(list[i]).toLowerCase();
      if (l.indexOf('fr') === 0) return 'fr';
      if (l.indexOf('en') === 0) return 'en';
    }
    return 'en';
  }

  var lang = detect();
  var exact = Object.create(null);
  var patterns = [];
  var cache = Object.create(null);

  var norm = function (s) { return String(s).replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim(); };
  var esc = function (s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); };

  function add(d) {
    if (d.exact) for (var k in d.exact) exact[norm(k)] = d.exact[k];
    if (d.patterns) d.patterns.forEach(function (p) {
      var src = norm(p[0]);
      var re = '^' + esc(src).replace(/\\\{(\d+)\\\}/g, '(.+?)') + '$';
      patterns.push({ re: new RegExp(re), en: p[1] });
    });
    cache = Object.create(null);
  }

  // Traduit une chaîne (renvoie la même si inconnue)
  function t(s) {
    if (lang === 'fr' || s == null) return s;
    var str = String(s);
    var key = norm(str);
    if (!key || !/[A-Za-zÀ-ÿ]/.test(key)) return str;
    var out = cache[key];
    if (out === undefined) {
      out = exact[key];
      if (out === undefined) {
        out = null;
        for (var i = 0; i < patterns.length; i++) {
          var m = patterns[i].re.exec(key);
          if (m) {
            out = patterns[i].en.replace(/\{(\d+)\}/g, function (_, n) {
              var v = m[+n + 1];
              var tv = exact[norm(v)];
              return tv !== undefined ? tv : v;
            });
            break;
          }
        }
      }
      cache[key] = out;
    }
    if (out === null) return str;
    var lead = str.match(/^\s*/)[0], trail = str.match(/\s*$/)[0];
    return lead + out + trail;
  }

  // ── Changer de langue ──
  function set(l) {
    if (LANGS.indexOf(l) < 0 || l === lang) return;
    var dom = /(^|\.)benross\.ch$/.test(location.hostname) ? '; Domain=benross.ch' : '';
    var secure = location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = 'lang=' + l + '; Path=/; Max-Age=31536000; SameSite=Lax' + dom + secure;
    try { localStorage.setItem('lang', l); } catch (e) {}
    try { window.dispatchEvent(new CustomEvent('i18n:change', { detail: { lang: l } })); } catch (e) {}
    location.reload();
  }

  function bindSwitches(scope) {
    var els = (scope || document).querySelectorAll ? (scope || document).querySelectorAll('[data-lang-switch]:not([data-lang-bound])') : [];
    Array.prototype.forEach.call(els, function (el) {
      el.setAttribute('data-lang-bound', '');
      el.setAttribute('translate', 'no');
      var other = lang === 'fr' ? 'en' : 'fr';
      if (!el.children.length) el.textContent = other.toUpperCase();
      el.setAttribute('aria-label', other === 'en' ? 'Switch to English' : 'Passer en français');
      el.setAttribute('title', other === 'en' ? 'English' : 'Français');
      el.setAttribute('lang', other);
      el.addEventListener('click', function (e) { e.preventDefault(); set(other); });
    });
  }

  window.I18N = { lang: lang, t: t, add: add, set: set, bindSwitches: bindSwitches };
  root.setAttribute('lang', lang);

  if (lang === 'en') {
    // Dictionnaire chargé seulement en anglais
    var me = document.currentScript;
    if (me && me.getAttribute('data-dict')) document.write('<script src="' + me.getAttribute('data-dict') + '"><\/script>');

    // ── Dates : les formats français passent en anglais (sauf fr-CA, souvent utilisé pour AAAA-MM-JJ) ──
    var mapLoc = function (loc) {
      if (loc == null) return 'en-GB';
      var a = Array.isArray(loc) ? loc[0] : loc;
      return /^fr(-(FR|CH|BE|LU))?$/i.test(String(a)) ? 'en-GB' : loc;
    };
    ['toLocaleDateString', 'toLocaleTimeString', 'toLocaleString'].forEach(function (fn) {
      var orig = Date.prototype[fn];
      Date.prototype[fn] = function (loc, opt) { return orig.call(this, mapLoc(loc), opt); };
    });
    var DTF = Intl.DateTimeFormat;
    var Wrapped = function (loc, opt) { return new DTF(mapLoc(loc), opt); };
    Wrapped.prototype = DTF.prototype;
    Wrapped.supportedLocalesOf = DTF.supportedLocalesOf;
    Intl.DateTimeFormat = Wrapped;

    // ── Boîtes de dialogue natives ──
    ['alert', 'confirm', 'prompt'].forEach(function (fn) {
      var orig = window[fn];
      if (orig) window[fn] = function (msg) { var a = Array.prototype.slice.call(arguments); a[0] = t(msg); return orig.apply(window, a); };
    });
  }

  // ── Traduction du DOM ──
  var ATTRS = ['placeholder', 'title', 'aria-label', 'alt', 'data-tooltip'];
  var SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, CODE: 1, PRE: 1, NOSCRIPT: 1 };
  function skipped(el) {
    for (var e = el; e && e.nodeType === 1; e = e.parentNode) {
      if (SKIP[e.nodeName] || e.isContentEditable) return true;
      if (e.getAttribute('translate') === 'no' || (e.classList && e.classList.contains('notranslate'))) return true;
    }
    return false;
  }
  function doText(n) {
    var v = n.nodeValue;
    if (!v || !/[A-Za-zÀ-ÿ]/.test(v) || skipped(n.parentNode)) return;
    var tv = t(v);
    if (tv !== v) n.nodeValue = tv;
  }
  function doAttrs(el) {
    // Le contenu d'un champ texte n'est jamais traduit, mais son placeholder oui
    if (el.nodeName === 'TEXTAREA' ? skipped(el.parentNode) : skipped(el)) return;
    // Texte ambigu : data-en="…" donne la traduction exacte de cet élément
    var de = el.getAttribute('data-en');
    if (de && !el.children.length && el.textContent !== de) el.textContent = de;
    for (var i = 0; i < ATTRS.length; i++) {
      var a = el.getAttribute(ATTRS[i]);
      if (a) { var ta = t(a); if (ta !== a) el.setAttribute(ATTRS[i], ta); }
    }
    if (el.nodeName === 'INPUT' && /^(button|submit|reset)$/i.test(el.type) && el.value) {
      var tv = t(el.value); if (tv !== el.value) el.value = tv;
    }
  }
  function walk(node) {
    if (node.nodeType === 3) return doText(node);
    if (node.nodeType !== 1 || SKIP[node.nodeName]) return;
    doAttrs(node);
    var w = document.createTreeWalker(node, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, null);
    var n;
    while ((n = w.nextNode())) {
      if (n.nodeType === 3) doText(n);
      else doAttrs(n);
    }
  }

  function start() {
    var obs = new MutationObserver(function (list) {
      for (var i = 0; i < list.length; i++) {
        var m = list[i];
        if (m.type === 'childList') for (var j = 0; j < m.addedNodes.length; j++) {
          var an = m.addedNodes[j];
          walk(an);
          if (an.nodeType === 1 && (an.hasAttribute('data-lang-switch') || an.querySelector('[data-lang-switch]'))) bindSwitches(an.parentNode || document);
        }
        else if (m.type === 'characterData') doText(m.target);
        else if (m.type === 'attributes') doAttrs(m.target);
      }
    });
    obs.observe(root, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    walk(root);
  }
  if (lang === 'en') start();

  // Graphiques Chart.js : libellés traduits avant chaque dessin
  function patchChart() {
    if (lang !== 'en' || !window.Chart || window.Chart.__i18n) return;
    window.Chart.__i18n = true;
    var tr = function (v) { return Array.isArray(v) ? v.map(tr) : (typeof v === 'string' ? t(v) : v); };
    try {
      window.Chart.register({
        id: 'i18n',
        beforeUpdate: function (c) {
          if (c.data) {
            if (c.data.labels) c.data.labels = c.data.labels.map(tr);
            (c.data.datasets || []).forEach(function (d) { if (d.label) d.label = t(d.label); });
          }
          var o = c.options || {};
          if (o.plugins && o.plugins.title && o.plugins.title.text) o.plugins.title.text = tr(o.plugins.title.text);
          if (o.scales) Object.keys(o.scales).forEach(function (k) {
            var s = o.scales[k]; if (s && s.title && s.title.text) s.title.text = tr(s.title.text);
          });
        }
      });
    } catch (e) {}
  }

  document.addEventListener('DOMContentLoaded', function () { bindSwitches(); patchChart(); });
  window.addEventListener('load', patchChart);
})();
