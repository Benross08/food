(() => {
  const { esc, toast, openModal, closeModal, copyText, formatDate, formatQty } = window.FoodUI;
  const IDB = window.FoodIDB;
  const API = window.FoodAPI;

  const ICONS = {
    plus: '<svg class="svg-ico" viewBox="0 0 24 24"><path d="M5 12h14"/><path d="M12 5v14"/></svg>',
    minus: '<svg class="svg-ico" viewBox="0 0 24 24"><path d="M5 12h14"/></svg>',
    check: '<svg class="svg-ico svg-ico-sm" viewBox="0 0 24 24" style="stroke-width:2.6;"><path d="M20 6 9 17l-5-5"/></svg>',
    x: '<svg class="svg-ico svg-ico-sm" viewBox="0 0 24 24"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>',
    trash: '<svg class="svg-ico svg-ico-sm" viewBox="0 0 24 24"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>',
    copy: '<svg class="svg-ico svg-ico-sm" viewBox="0 0 24 24"><rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>',
    cart: '<svg class="svg-ico svg-ico-sm" viewBox="0 0 24 24"><circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/></svg>',
    search: '<svg class="svg-ico search-ico" viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>',
    clock: '<svg class="svg-ico svg-ico-sm" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',
    users: '<svg class="svg-ico svg-ico-sm" viewBox="0 0 24 24"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    sparkles: '<svg class="svg-ico svg-ico-sm" viewBox="0 0 24 24"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/></svg>',
    edit: '<svg class="svg-ico svg-ico-sm" viewBox="0 0 24 24"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>',
    globe: '<svg class="svg-ico svg-ico-sm" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/></svg>',
    lock: '<svg class="svg-ico svg-ico-sm" viewBox="0 0 24 24"><rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',
    key: '<svg class="svg-ico svg-ico-sm" viewBox="0 0 24 24"><circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/></svg>',
    logout: '<svg class="svg-ico svg-ico-sm" viewBox="0 0 24 24"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/></svg>',
    book: '<svg class="svg-ico svg-ico-sm" viewBox="0 0 24 24"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>',
    utensils: '<svg class="svg-ico" style="width:42px;height:42px;stroke-width:1.25;" viewBox="0 0 24 24"><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/></svg>',
    save: '<svg class="svg-ico svg-ico-sm" viewBox="0 0 24 24"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>',
    eyeOff: '<svg class="svg-ico svg-ico-sm" viewBox="0 0 24 24"><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" x2="22" y1="2" y2="22"/></svg>',
    swipeCheck: '<svg class="svg-ico" viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5"/></svg>',
    swipeTrash: '<svg class="svg-ico" viewBox="0 0 24 24"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>',
    grid: '<svg class="svg-ico" viewBox="0 0 24 24"><rect width="7" height="7" x="3" y="3" rx="1.5"/><rect width="7" height="7" x="14" y="3" rx="1.5"/><rect width="7" height="7" x="14" y="14" rx="1.5"/><rect width="7" height="7" x="3" y="14" rx="1.5"/></svg>',
    arrowRight: '<svg class="svg-ico" viewBox="0 0 24 24"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>',
    home: '<svg class="svg-ico" viewBox="0 0 24 24"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5"/></svg>',
    calendar: '<svg class="svg-ico svg-ico-sm" viewBox="0 0 24 24"><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/></svg>',
    calendarLg: '<svg class="svg-ico" viewBox="0 0 24 24"><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/><path d="M8 14h.01"/><path d="M12 14h.01"/><path d="M16 14h.01"/><path d="M8 18h.01"/><path d="M12 18h.01"/></svg>',
    chevL: '<svg class="svg-ico" viewBox="0 0 24 24"><path d="m15 18-6-6 6-6"/></svg>',
    chevR: '<svg class="svg-ico" viewBox="0 0 24 24"><path d="m9 18 6-6-6-6"/></svg>',
    store: '<svg class="svg-ico svg-ico-sm" viewBox="0 0 24 24"><path d="M3 9 4.6 4.2A1.8 1.8 0 0 1 6.3 3h11.4a1.8 1.8 0 0 1 1.7 1.2L21 9"/><path d="M3 9h18v1.5a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0Z"/><path d="M5 12.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-7.5"/><path d="M10 21v-5h4v5"/></svg>',
    basket: '<svg class="svg-ico svg-ico-sm" viewBox="0 0 24 24"><path d="m5 11 4-7"/><path d="m19 11-4-7"/><path d="M2 11h20"/><path d="m3.5 11 1.6 7.4a2 2 0 0 0 2 1.6h9.8a2 2 0 0 0 2-1.6l1.6-7.4"/><path d="M9 15v1"/><path d="M15 15v1"/></svg>',
    gear: '<svg class="svg-ico svg-ico-sm" viewBox="0 0 24 24"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>',
    shield: '<svg class="svg-ico svg-ico-sm" viewBox="0 0 24 24"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/></svg>',
    more: '<svg class="svg-ico svg-ico-sm" viewBox="0 0 24 24"><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/></svg>',
    external: '<svg class="svg-ico svg-ico-sm" viewBox="0 0 24 24"><path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></svg>',
  };

  const state = {
    user: null,
    appUrl: window.location.origin,
    forgotPasswordUrl: 'https://grade.benross.ch',
    view: 'home',
    lists: null,
    currentListId: null,
    calMonth: null,
    selectedDate: null,
    aisles: [],
    ingredients: [],
    shopping: { items: [], grouped: [], counts: { total: 0, unchecked: 0, checked: 0 } },
    stores: null,
    adminStats: null,
    adminMetric: 'items',
    storeFilter: (() => { try { return Number(localStorage.getItem('food.storeFilter')) || null; } catch { return null; } })(),
    recipes: [],
    community: [],
    keys: [],
    newlyCreatedKey: null,
    activeAiGuide: 'claude',
    recipeSearch: '',
    qaDraft: { name: '', quantity: '1', unit: '', unitGroup: 'mass', aisleId: '' },
    communitySearch: '',
    socket: null,
    renderedView: null,
    animHints: null,
  };

  const Anim = window.FoodAnim;
  const VIEW_ORDER = ['home', 'shopping', 'recipes', 'community', 'ai', 'settings', 'admin'];
  const PROFILE_VIEWS = ['ai', 'settings', 'admin'];

  // ── Dates « calendrier » (YYYY-MM-DD) ───────────────────────────────────────
  // Noms de mois et de jours : anglais si l'interface est en anglais (js/i18n.js)
  const EN = !!(window.I18N && window.I18N.lang === 'en');
  const MONTHS = EN
    ? ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
    : ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  const MONTHS_SHORT = EN
    ? ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    : ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  const DAYS = EN
    ? ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
    : ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  const DAYS_SHORT = EN
    ? ['Sun.', 'Mon.', 'Tue.', 'Wed.', 'Thu.', 'Fri.', 'Sat.']
    : ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];

  function pad2(n) { return String(n).padStart(2, '0'); }
  function localISO(d) { return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`; }
  function isoToDate(iso) { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); }
  function addDaysISO(iso, n) { const d = isoToDate(iso); d.setDate(d.getDate() + n); return localISO(d); }
  function todayISO() { return localISO(new Date()); }
  function diffDaysISO(a, b) { return Math.round((isoToDate(b) - isoToDate(a)) / 86400000); }
  function longDate(iso) { const d = isoToDate(iso); return `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`; }
  function shortDate(iso) { const d = isoToDate(iso); return `${DAYS_SHORT[d.getDay()]} ${d.getDate()} ${MONTHS_SHORT[d.getMonth()]}`; }
  function relativeDay(iso) {
    const n = diffDaysISO(todayISO(), iso);
    if (n === 0) return "Aujourd'hui";
    if (n === 1) return 'Demain';
    if (n === -1) return 'Hier';
    if (n === 2) return 'Après-demain';
    if (n > 0 && n < 7) { const w = DAYS[isoToDate(iso).getDay()]; return w[0].toUpperCase() + w.slice(1); }
    if (n > 0) return `Dans ${n} jours`;
    return `Il y a ${-n} jours`;
  }
  function listTitle(list) { return list?.name || 'Liste de courses'; }
  function allLists() { return state.lists?.lists || []; }
  function upcomingLists() { const t = todayISO(); return allLists().filter((l) => l.date >= t); }
  function listOnDate(iso) { return allLists().find((l) => l.date === iso) || null; }
  function currentList() { return state.shopping?.list || null; }

  // ── Magasins : chaque article peut avoir un magasin, sinon il s'achète partout ─
  const STORE_COLORS = ['#c0694a', '#6b8a5a', '#c4954a', '#7d8fac', '#ad7896', '#5f978e', '#9c7b5c'];
  const STORE_SUGGESTIONS = ['Migros', 'Coop', 'Lidl', 'Aldi', 'Denner', 'Marché'];
  function storeList() { return state.stores || state.shopping?.stores || []; }
  function storeColor(id) {
    const idx = storeList().findIndex((st) => st.id === id);
    return STORE_COLORS[(idx < 0 ? Number(id) || 0 : idx) % STORE_COLORS.length];
  }
  function activeStore() {
    return state.storeFilter ? storeList().find((st) => st.id === state.storeFilter) || null : null;
  }
  function setStoreFilter(id) {
    state.storeFilter = id || null;
    try {
      if (id) localStorage.setItem('food.storeFilter', String(id));
      else localStorage.removeItem('food.storeFilter');
    } catch { /* stockage indisponible */ }
  }
  /* Vue affichée : tout, ou seulement ce qui s'achète dans le magasin choisi (+ les articles « partout ») */
  function visibleShopping() {
    const st = activeStore();
    if (!st) return state.shopping;
    const items = (state.shopping.items || []).filter((i) => !i.store_id || i.store_id === st.id);
    return rebuildShoppingGrouped(items, state.shopping.items);
  }

  function shoppingSignature(list) {
    const l = list?.list;
    return `${l ? `${l.id}:${l.date}:${l.name}` : '-'}#` + (list?.items || [])
      .map((i) => `${i.id}:${i.checked ? 1 : 0}:${i.quantity}:${i.unit}:${i.name}:${i.aisle_id}:${i.store_id || ''}:${i.store_name || ''}:${i.added_by_source || ''}`)
      .sort()
      .join('|');
  }

  // ── Service Worker ──────────────────────────────────────────────────────────
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    });
  }

  // ── Indicateur Hors ligne / Synchronisé ─────────────────────────────────────
  API.onStatusChange(({ mode, label }) => {
    const badge = document.getElementById('sync-badge');
    const text = document.getElementById('sync-badge-text');
    if (!badge || !text) return;
    badge.classList.remove('offline', 'syncing');
    if (mode === 'offline') badge.classList.add('offline');
    if (mode === 'syncing') badge.classList.add('syncing');
    text.textContent = label;
  });

  API.onSyncComplete((list) => {
    if (list) {
      state.shopping = list;
      state.currentListId = list.list?.id || state.currentListId;
      scheduleListsRefresh();
      if (state.view === 'shopping') renderView();
      toast('Modifications hors ligne synchronisées', 'success');
    }
  });

  // ── Socket.io temps réel (rooms par utilisateur) ────────────────────────────
  function connectSocket() {
    if (state.socket) {
      state.socket.disconnect();
      state.socket = null;
    }
    if (typeof window.io !== 'function') return;

    const socket = window.io({
      withCredentials: true,
      transports: ['websocket', 'polling'],
    });

    socket.on('lists:updated', async (evt) => {
      await loadLists(state.view === 'home');
      if (evt?.list_id && (evt.list_id === currentList()?.id || !currentList())) {
        if (evt.action === 'delete') state.currentListId = null;
        await loadShopping(state.view === 'shopping');
      }
      if (evt?.source) toast(`Calendrier mis à jour par ${evt.source}`, 'info');
    });

    socket.on('shopping:updated', async (evt) => {
      scheduleListsRefresh();
      const shown = currentList();
      if (evt?.list_id && shown && evt.list_id !== shown.id) {
        if (evt?.source) toast(`Liste du ${shortDate((allLists().find((l) => l.id === evt.list_id) || {}).date || todayISO())} mise à jour par ${evt.source}`, 'info');
        return;
      }
      const prevIds = new Set((state.shopping.items || []).map((i) => i.id));
      const hadItems = prevIds.size > 0;
      const prevSig = shoppingSignature(state.shopping);
      await loadShopping(false);
      if (shoppingSignature(state.shopping) === prevSig) {
        if (evt?.source) toast(`Liste mise à jour par ${evt.source}`, 'info');
        return;
      }
      const remoteIds = new Set((state.shopping.items || []).filter((i) => !prevIds.has(i.id)).map((i) => i.id));
      if (state.view === 'shopping') {
        state.animHints = { remoteIds: hadItems || remoteIds.size ? remoteIds : null };
        renderView();
      } else if (remoteIds.size) {
        Anim.bounceNav('shopping');
      }
      if (evt?.source) {
        toast(`Liste mise à jour par ${evt.source}`, 'info');
      }
    });

    socket.on('stores:updated', async () => {
      await loadStores();
      if (state.view === 'shopping') renderView();
    });

    socket.on('ingredients:updated', () => {
      loadIngredients();
    });

    socket.on('recipes:updated', async (evt) => {
      loadIngredients();
      await loadRecipes(true);
      if (evt?.source) {
        toast(`Recettes mises à jour par ${evt.source}`, 'info');
      }
    });

    state.socket = socket;
  }

  // ── Auth UI ─────────────────────────────────────────────────────────────────
  function showAuthScreen() {
    document.getElementById('app-shell').classList.add('hidden');
    document.getElementById('auth-screen').classList.remove('hidden');
    state.renderedView = null;
    Anim.enterAuth();
  }

  function showAppShell() {
    document.getElementById('auth-screen').classList.add('hidden');
    document.getElementById('app-shell').classList.remove('hidden');
    const isAdmin = state.user?.role === 'admin';
    document.querySelectorAll('.admin-only').forEach((el) => {
      el.classList.toggle('hidden', !isAdmin);
    });
    const initials = document.getElementById('profile-initials');
    if (initials) initials.textContent = userInitials();
  }

  function userInitials() {
    const src = String(state.user?.nom || state.user?.username || '?').trim();
    const parts = src.split(/\s+/).filter(Boolean);
    const letters = parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : src.slice(0, 1);
    return letters.toUpperCase();
  }

  function setAuthError(msg) {
    const el = document.getElementById('auth-error');
    if (!msg) {
      el.classList.add('hidden');
      el.textContent = '';
    } else {
      el.textContent = msg;
      el.classList.remove('hidden');
    }
  }

  // Connexion / inscription : sur auth.benross.ch (boutons = liens vers /api/auth/oidc/login).
  function bindAuthHandlers() {
    const err = new URLSearchParams(window.location.search).get('auth_error');
    if (err) {
      setAuthError(err === 'cancelled' ? 'Connexion annulée.' : 'La connexion a échoué, réessayez.');
      history.replaceState(null, '', window.location.pathname);
    }
  }

  // ── Navigation ──────────────────────────────────────────────────────────────
  function syncNavState() {
    document.querySelectorAll('[data-view]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.view === state.view);
    });
    const inProfile = PROFILE_VIEWS.includes(state.view);
    document.querySelectorAll('.desktop-nav, .mobile-nav').forEach((nav) => nav.classList.toggle('no-active', inProfile));
    document.getElementById('profile-btn')?.classList.toggle('is-active', inProfile);
  }

  /* Le panneau admin a sa propre adresse : /admin */
  function syncUrl({ replace = false } = {}) {
    const want = state.view === 'admin' ? '/admin' : '/';
    if (window.location.pathname === want) return;
    const fn = replace ? 'replaceState' : 'pushState';
    try { history[fn]({ view: state.view }, '', want + window.location.search); } catch { /* ignore */ }
  }

  function setView(viewName, { fromHistory = false } = {}) {
    if (viewName === 'admin' && state.user?.role !== 'admin') return;
    closeProfileMenu();
    const prev = state.view;
    state.view = viewName;
    if (!fromHistory) syncUrl();
    syncNavState();
    Anim.moveNavIndicator();
    if (prev !== viewName) {
      const dir = VIEW_ORDER.indexOf(viewName) >= VIEW_ORDER.indexOf(prev) ? 1 : -1;
      const container = document.getElementById('main-view');
      Anim.swapView(container, () => renderView({ plain: true }), dir);
    } else {
      renderView();
    }
    if (viewName === 'home') loadLists(true);
    if (viewName === 'community') loadCommunity(true);
    if (viewName === 'ai') loadKeys(true);
    if (viewName === 'admin') {
      loadAdminStats(true);
      loadCommunity(true);
      loadAisles(true);
    }
  }

  function bindNavHandlers() {
    document.querySelectorAll('[data-view]').forEach((btn) => {
      btn.addEventListener('click', () => setView(btn.dataset.view));
    });
    document.getElementById('profile-btn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleProfileMenu();
    });
    document.addEventListener('click', (e) => {
      if (!e.target.closest('#profile-menu') && !e.target.closest('#profile-btn')) closeProfileMenu();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeProfileMenu(true);
    });
    window.addEventListener('popstate', () => {
      if (!state.user) return;
      const wantAdmin = window.location.pathname === '/admin';
      if (wantAdmin && state.user.role === 'admin' && state.view !== 'admin') setView('admin', { fromHistory: true });
      else if (!wantAdmin && state.view === 'admin') setView('home', { fromHistory: true });
    });
  }

  // ── Menu du profil (bouton rond en haut à droite) ───────────────────────────
  function renderProfileMenu() {
    const isAdmin = state.user?.role === 'admin';
    const item = (view, icon, title, sub) => `
      <button type="button" class="pm-item ${state.view === view ? 'active' : ''}" role="menuitem" data-pm-view="${view}">
        <span class="pm-ico">${icon}</span>
        <span class="pm-text"><strong>${title}</strong><small>${sub}</small></span>
      </button>`;
    return `
      <div class="pm-head">
        <span class="profile-btn pm-avatar" aria-hidden="true"><span class="profile-initials">${esc(userInitials())}</span></span>
        <div class="pm-who">
          <strong>${esc(state.user?.nom || state.user?.username || '')}</strong>
          <small>${esc(state.user?.email || '@' + (state.user?.username || ''))}</small>
        </div>
      </div>
      <div class="pm-items">
        ${item('ai', ICONS.sparkles, 'Assistant IA', 'Clés, Claude, ChatGPT, MCP')}
        ${item('settings', ICONS.gear, 'Réglages', 'Compte, thème, animations')}
        ${isAdmin ? item('admin', ICONS.shield, 'Panneau admin', 'food.benross.ch/admin') : ''}
      </div>
      <div class="pm-sep"></div>
      <button type="button" class="pm-item pm-logout" role="menuitem" data-pm-logout>
        <span class="pm-ico">${ICONS.logout}</span>
        <span class="pm-text"><strong>Déconnexion</strong></span>
      </button>`;
  }

  function toggleProfileMenu() {
    const menu = document.getElementById('profile-menu');
    if (!menu) return;
    if (menu.classList.contains('hidden')) openProfileMenu();
    else closeProfileMenu();
  }

  function openProfileMenu() {
    const menu = document.getElementById('profile-menu');
    const btn = document.getElementById('profile-btn');
    if (!menu || !state.user) return;
    menu.innerHTML = renderProfileMenu();
    menu.classList.remove('hidden');
    btn?.setAttribute('aria-expanded', 'true');
    menu.querySelectorAll('[data-pm-view]').forEach((b) => b.addEventListener('click', () => setView(b.dataset.pmView)));
    menu.querySelector('[data-pm-logout]')?.addEventListener('click', () => { closeProfileMenu(); logout(); });
    const g = window.gsap;
    if (g && !Anim.isCalm()) {
      g.killTweensOf(menu);
      g.fromTo(menu, { opacity: 0, scale: 0.86, y: -10, transformOrigin: '100% 0%' }, { opacity: 1, scale: 1, y: 0, duration: 0.5, ease: 'back.out(1.7)' });
      g.fromTo(menu.querySelectorAll('.pm-head, .pm-item'), { opacity: 0, x: 14 }, { opacity: 1, x: 0, duration: 0.4, stagger: 0.045, delay: 0.06, ease: 'power3.out', clearProps: 'transform,opacity' });
      if (btn) g.fromTo(btn, { scale: 0.88 }, { scale: 1, duration: 0.55, ease: 'elastic.out(1.2, 0.45)', clearProps: 'transform' });
    } else if (g) {
      g.fromTo(menu, { opacity: 0 }, { opacity: 1, duration: 0.15 });
    }
    menu.querySelector('.pm-item')?.focus({ preventScroll: true });
  }

  function closeProfileMenu(refocus = false) {
    const menu = document.getElementById('profile-menu');
    const btn = document.getElementById('profile-btn');
    if (!menu || menu.classList.contains('hidden')) return;
    btn?.setAttribute('aria-expanded', 'false');
    const done = () => { menu.classList.add('hidden'); menu.innerHTML = ''; menu.style.opacity = ''; menu.style.transform = ''; };
    const g = window.gsap;
    if (g && !Anim.isCalm()) {
      g.killTweensOf(menu);
      g.to(menu, { opacity: 0, scale: 0.92, y: -6, duration: 0.18, ease: 'power2.in', onComplete: done });
    } else done();
    if (refocus) btn?.focus();
  }

  async function logout() {
    try {
      await API.request('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    if (state.socket) state.socket.disconnect();
    await IDB.clearAllCache();
    state.user = null;
    state.newlyCreatedKey = null;
    // Ferme aussi la session auth.benross.ch, qui ramène ensuite sur food.
    window.location.href = '/api/auth/oidc/logout';
  }

  // ── Chargement des données (avec cache IndexedDB pour le hors ligne) ────────
  function populateIngredientsDatalist() {
    const dl = document.getElementById('ingredients-datalist');
    if (!dl) return;
    dl.innerHTML = state.ingredients.map((i) => `<option value="${esc(i.name)}"></option>`).join('');
  }

  async function loadAisles(render = false) {
    try {
      const res = await API.request('/api/aisles');
      state.aisles = res.aisles || [];
      await IDB.setCache('aisles', state.aisles);
    } catch {
      const cached = await IDB.getCache('aisles');
      if (cached) state.aisles = cached;
    }
    if (render) renderView();
  }

  async function loadIngredients() {
    try {
      const res = await API.request('/api/ingredients');
      state.ingredients = res.ingredients || [];
      await IDB.setCache('ingredients', state.ingredients);
    } catch {
      const cached = await IDB.getCache('ingredients');
      if (cached) state.ingredients = cached;
    }
    populateIngredientsDatalist();
  }

  async function loadLists(render = false) {
    try {
      const res = await API.request('/api/lists');
      state.lists = res;
      await IDB.setCache('lists', res);
    } catch {
      const cached = await IDB.getCache('lists');
      if (cached && !state.lists) state.lists = cached;
    }
    if (render && state.view === 'home') renderView();
  }

  let listsRefreshTimer = null;
  function scheduleListsRefresh() {
    clearTimeout(listsRefreshTimer);
    listsRefreshTimer = setTimeout(() => loadLists(state.view === 'home'), 350);
  }

  async function loadStores() {
    try {
      const res = await API.request('/api/stores');
      state.stores = res.stores || [];
      await IDB.setCache('stores', state.stores);
    } catch {
      const cached = await IDB.getCache('stores');
      if (cached) state.stores = cached;
    }
    if (state.storeFilter && !activeStore() && state.stores) setStoreFilter(null);
  }

  async function loadShopping(render = false) {
    const before = shoppingSignature(state.shopping);
    try {
      let res;
      try {
        res = await API.request(`/api/shopping-list${state.currentListId ? `?list_id=${state.currentListId}` : ''}`);
      } catch (err) {
        if (err.status !== 404 || !state.currentListId) throw err;
        state.currentListId = null;
        res = await API.request('/api/shopping-list');
      }
      if (render && shoppingSignature(res) === before) {
        state.shopping = res;
        await IDB.setCache('shoppingList', res);
        return;
      }
      state.shopping = res;
      await IDB.setCache('shoppingList', res);
    } catch {
      const cached = await IDB.getCache('shoppingList');
      if (cached) state.shopping = cached;
    }
    if (render && state.view === 'shopping') renderView();
  }

  async function loadRecipes(render = false) {
    try {
      const res = await API.request('/api/recipes');
      state.recipes = res.recipes || [];
      await IDB.setCache('recipes', state.recipes);
    } catch {
      const cached = await IDB.getCache('recipes');
      if (cached) state.recipes = cached;
    }
    if (render && state.view === 'recipes') renderView();
  }

  async function loadCommunity(render = false) {
    try {
      const res = await API.request('/api/community/recipes');
      state.community = res.recipes || [];
      await IDB.setCache('community', state.community);
    } catch {
      const cached = await IDB.getCache('community');
      if (cached) state.community = cached;
    }
    if (render && (state.view === 'community' || state.view === 'admin')) renderView();
  }

  async function loadAdminStats(render = false) {
    if (state.user?.role !== 'admin') return;
    try {
      state.adminStats = await API.request('/api/admin/stats');
      state.adminStatsFresh = true;
    } catch (err) {
      if (!API.isNetworkError(err)) toast(err.message, 'error');
    }
    if (render && state.view === 'admin') renderView({ plain: true });
  }

  async function loadKeys(render = false) {
    try {
      const res = await API.request('/api/keys');
      state.keys = res.keys || [];
    } catch {
      // Hors ligne
    }
    if (render && state.view === 'ai') renderView();
  }

  // ── Helpers locaux pour mise à jour optimiste hors ligne ────────────────────
  function rebuildShoppingGrouped(items, _allItems = null) {
    const map = new Map();
    for (const item of items) {
      const key = item.aisle_id || 0;
      if (!map.has(key)) {
        map.set(key, {
          aisle: {
            id: key,
            name: item.aisle_name || 'Autres',
            icon: item.aisle_icon || '📦',
            sort_order: item.aisle_sort_order ?? 999,
          },
          items: [],
        });
      }
      map.get(key).items.push(item);
    }
    const grouped = Array.from(map.values()).sort(
      (a, b) => a.aisle.sort_order - b.aisle.sort_order || a.aisle.name.localeCompare(b.aisle.name)
    );
    for (const g of grouped) {
      g.items.sort((a, b) => Number(a.checked) - Number(b.checked) || a.name.localeCompare(b.name));
    }
    const checked = items.filter((i) => i.checked).length;
    return {
      list: state.shopping?.list || null,
      items,
      grouped,
      counts: { total: items.length, unchecked: items.length - checked, checked },
      stores: state.shopping?.stores || [],
    };
  }

  // ── Actions Liste de courses ────────────────────────────────────────────────
  async function handleAddShoppingItem({ name, quantity, unit, aisle_id }) {
    const cleanName = String(name || '').trim();
    if (!cleanName) return;
    const shop = activeStore(); // en magasin : ce qu'on ajoute est pour ce magasin
    const payload = {
      name: cleanName,
      quantity: Number(quantity) || 1,
      unit: String(unit || '').trim(),
      ...(aisle_id ? { aisle_id: Number(aisle_id) } : {}),
      ...(shop ? { store_id: shop.id } : {}),
    };
    const targetListId = currentList()?.id || null;

    try {
      const res = await API.request('/api/shopping-list/items', {
        method: 'POST',
        body: JSON.stringify({ items: [payload], ...(targetListId ? { list_id: targetListId } : {}) }),
      });
      const firstOfList = !currentList();
      state.shopping = res.list;
      state.currentListId = res.list.list?.id || null;
      await IDB.setCache('shoppingList', state.shopping);
      state.animHints = { addedFromInput: true };
      renderView();
      if (firstOfList && res.list.list) toast(`Nouvelle liste créée pour ${res.list.list.relative}`, 'success');
      scheduleListsRefresh();
      if (res.created_ingredients?.length) loadIngredients();
    } catch (err) {
      if (API.isNetworkError(err)) {
        const aisleObj = state.aisles.find((a) => a.id === Number(aisle_id)) || {
          id: 0,
          name: 'Autres',
          icon: '📦',
          sort_order: 999,
        };
        const tempItem = {
          id: -Date.now(),
          name: payload.name,
          quantity: payload.quantity,
          unit: payload.unit,
          formatted_quantity: formatQty(payload.quantity, payload.unit),
          aisle_id: aisleObj.id,
          aisle_name: aisleObj.name,
          aisle_icon: aisleObj.icon,
          aisle_sort_order: aisleObj.sort_order,
          store_id: shop ? shop.id : null,
          store_name: shop ? shop.name : null,
          checked: false,
          added_by_source: null,
        };
        state.shopping = rebuildShoppingGrouped([...state.shopping.items, tempItem]);
        await IDB.setCache('shoppingList', state.shopping);
        await API.enqueueOffline('ADD_ITEM', { ...payload, ...(targetListId ? { list_id: targetListId } : {}) });
        state.animHints = { addedFromInput: true };
        renderView();
        toast('Ajouté hors ligne — sera synchronisé au retour du réseau', 'info');
      } else {
        toast(err.message, 'error');
      }
    }
  }

  async function handleToggleShoppingItem(itemId) {
    const target = state.shopping.items.find((i) => i.id === itemId);
    if (!target) return;
    const nextChecked = !target.checked;

    const updatedItems = state.shopping.items.map((i) =>
      i.id === itemId ? { ...i, checked: nextChecked } : i
    );
    const wasIncomplete = state.shopping.counts.unchecked > 0;
    state.shopping = rebuildShoppingGrouped(updatedItems);
    await IDB.setCache('shoppingList', state.shopping);
    state.animHints = {
      checkedId: itemId,
      celebrate: nextChecked && wasIncomplete && state.shopping.counts.unchecked === 0 && state.shopping.counts.total > 0,
    };
    renderView();

    if (itemId < 0) return;

    try {
      const res = await API.request(`/api/shopping-list/items/${itemId}/toggle`, {
        method: 'POST',
        body: JSON.stringify({ checked: nextChecked }),
      });
      const same = shoppingSignature(res) === shoppingSignature(state.shopping);
      state.shopping = res;
      await IDB.setCache('shoppingList', state.shopping);
      if (!same) renderView();
      scheduleListsRefresh();
    } catch (err) {
      if (API.isNetworkError(err)) {
        await API.enqueueOffline('TOGGLE_ITEM', { id: itemId, checked: nextChecked });
      } else {
        toast(err.message, 'error');
        await loadShopping(true);
      }
    }
  }

  async function handleDeleteShoppingItem(itemId) {
    const updatedItems = state.shopping.items.filter((i) => i.id !== itemId);
    state.shopping = rebuildShoppingGrouped(updatedItems);
    await IDB.setCache('shoppingList', state.shopping);
    renderView();

    if (itemId < 0) return;

    try {
      const res = await API.request(`/api/shopping-list/items/${itemId}`, { method: 'DELETE' });
      const same = shoppingSignature(res) === shoppingSignature(state.shopping);
      state.shopping = res;
      await IDB.setCache('shoppingList', state.shopping);
      if (!same) renderView();
      scheduleListsRefresh();
    } catch (err) {
      if (API.isNetworkError(err)) {
        await API.enqueueOffline('DELETE_ITEM', { id: itemId });
      } else {
        toast(err.message, 'error');
        await loadShopping(true);
      }
    }
  }

  async function handleSetItemStore(itemId, storeId) {
    const target = state.shopping.items.find((i) => i.id === itemId);
    if (!target) return;
    const st = storeId ? storeList().find((x) => x.id === storeId) : null;
    if ((target.store_id || null) === (st ? st.id : null)) return;
    const updatedItems = state.shopping.items.map((i) =>
      i.id === itemId ? { ...i, store_id: st ? st.id : null, store_name: st ? st.name : null } : i
    );
    state.shopping = { ...rebuildShoppingGrouped(updatedItems), list: state.shopping.list };
    await IDB.setCache('shoppingList', state.shopping);
    renderView();
    Anim.pop(document.querySelector(`[data-store-item="${itemId}"]`));
    if (itemId < 0) return;
    try {
      const res = await API.request(`/api/shopping-list/items/${itemId}`, {
        method: 'PATCH',
        body: JSON.stringify({ store_id: st ? st.id : null }),
      });
      const same = shoppingSignature(res) === shoppingSignature(state.shopping);
      state.shopping = res;
      await IDB.setCache('shoppingList', state.shopping);
      if (!same) renderView();
    } catch (err) {
      if (API.isNetworkError(err)) {
        await API.enqueueOffline('UPDATE_ITEM', { id: itemId, store_id: st ? st.id : null });
      } else {
        toast(err.message, 'error');
        await loadShopping(true);
      }
    }
  }

  async function createStoreByName(name) {
    const clean = String(name || '').trim();
    if (!clean) return null;
    const res = await API.request('/api/stores', { method: 'POST', body: JSON.stringify({ name: clean }) });
    await loadStores();
    return res.store;
  }

  async function handleClearChecked() {
    if (state.shopping.counts.checked === 0) return;
    const remaining = state.shopping.items.filter((i) => !i.checked);
    state.shopping = rebuildShoppingGrouped(remaining);
    await IDB.setCache('shoppingList', state.shopping);
    renderView();

    try {
      const res = await API.request('/api/shopping-list/clear-checked', {
        method: 'POST',
        body: JSON.stringify({ list_id: currentList()?.id || null }),
      });
      state.shopping = res.list;
      scheduleListsRefresh();
      await IDB.setCache('shoppingList', state.shopping);
      renderView();
      toast('Articles cochés vidés', 'success');
    } catch (err) {
      if (API.isNetworkError(err)) {
        await API.enqueueOffline('CLEAR_CHECKED', { list_id: currentList()?.id || null });
        toast('Action enregistrée hors ligne', 'info');
      } else {
        toast(err.message, 'error');
        await loadShopping(true);
      }
    }
  }

  function buildExportTextLocal() {
    const view = visibleShopping();
    const shop = activeStore();
    if (!view.counts.total) return 'Liste de courses vide.';
    const l = currentList();
    const lines = [(l ? `${listTitle(l)} — ${longDate(l.date)}` : 'Liste de courses') + (shop ? ` — ${shop.name}` : '')];
    for (const g of view.grouped) {
      lines.push('', `${g.aisle.icon} ${g.aisle.name}`);
      for (const it of g.items) {
        const box = it.checked ? '[x]' : '[ ]';
        const qty = it.formatted_quantity || formatQty(it.quantity, it.unit);
        const src = it.added_by_source ? ` (ajouté par ${it.added_by_source})` : '';
        const where = it.store_name && !shop ? ` @${it.store_name}` : '';
        lines.push(`  ${box} ${it.name} — ${qty}${where}${src}`);
      }
    }
    return lines.join('\n');
  }

  // ── Vue Courses ─────────────────────────────────────────────────────────────
  // ── Barre d'ajout : nom, quantité, unité (Masse / Liquide / Quantité), rayon ─
  const CAT = window.FoodCatalog;

  function unitStep(unit) {
    return { g: 50, kg: 0.5, ml: 50, cl: 10, dl: 1, l: 0.5 }[unit] || 1;
  }

  /* Quantité de départ cohérente quand on change d'unité (100 g, 1 kg, 25 cl, 1 boîte…) */
  function defaultQtyFor(unit) {
    return { g: '100', ml: '100', cl: '25', dl: '2', kg: '1', l: '1' }[unit] || '1';
  }

  function renderUnitChips(group, unit) {
    const g = CAT.UNIT_GROUPS.find((x) => x.id === group) || CAT.UNIT_GROUPS[0];
    return g.units
      .map((u) => `<button type="button" class="unit-chip ${u === unit ? 'active' : ''}" data-unit="${esc(u)}" aria-pressed="${u === unit}">${esc(u)}</button>`)
      .join('');
  }

  function renderQuickAddForm(aisleOptions) {
    const d = state.qaDraft;
    return `
      <form id="quick-add-form" class="glass quick-add-card" autocomplete="off">
        <div class="qa-row1">
          <button type="button" id="btn-open-picker" class="btn qa-picker-btn" title="Catalogue d'ingrédients par rayon">${ICONS.grid}<span>Catalogue</span></button>
          <input id="qa-name" type="text" list="ingredients-datalist" value="${esc(d.name)}" placeholder="${activeStore() ? `Article pour ${esc(activeStore().name)}…` : 'Article (tomates, lait…)'}" required />
        </div>
        <div class="qa-row2">
          <div class="qty-stepper">
            <button type="button" class="qty-btn" data-qty-step="-1" aria-label="Moins">${ICONS.minus}</button>
            <input id="qa-qty" type="number" inputmode="decimal" step="any" min="0.01" value="${esc(d.quantity)}" aria-label="Quantité" class="mono" />
            <button type="button" class="qty-btn" data-qty-step="1" aria-label="Plus">${ICONS.plus}</button>
          </div>
          <select id="qa-aisle" aria-label="Rayon">
            <option value="">Rayon auto</option>
            ${aisleOptions.replace(`value="${d.aisleId}"`, `value="${d.aisleId}" selected`)}
          </select>
          <button type="submit" class="btn btn-primary btn-icon qa-submit" title="Ajouter">${ICONS.plus}</button>
        </div>
        <div class="unit-picker">
          <div class="segmented unit-tabs" role="tablist" aria-label="Type d'unité">
            ${CAT.UNIT_GROUPS.map((g) => `<button type="button" role="tab" data-unit-group="${g.id}" class="${g.id === d.unitGroup ? 'active' : ''}" aria-selected="${g.id === d.unitGroup}">${g.label}</button>`).join('')}
          </div>
          <div class="unit-chips" id="unit-chips">${renderUnitChips(d.unitGroup, d.unit)}</div>
        </div>
      </form>`;
  }

  function bindQuickAddForm(container) {
    const form = container.querySelector('#quick-add-form');
    const nameEl = form.querySelector('#qa-name');
    const qtyEl = form.querySelector('#qa-qty');
    const aisleEl = form.querySelector('#qa-aisle');
    const chipsEl = form.querySelector('#unit-chips');
    const d = state.qaDraft;

    nameEl.addEventListener('input', () => { d.name = nameEl.value; });
    qtyEl.addEventListener('input', () => { d.quantity = qtyEl.value; });
    aisleEl.addEventListener('change', () => { d.aisleId = aisleEl.value; });

    form.querySelectorAll('[data-qty-step]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const step = unitStep(d.unit) * Number(btn.dataset.qtyStep);
        const next = Math.max(step > 0 ? 0 : unitStep(d.unit), Math.round(((Number(qtyEl.value) || 0) + step) * 100) / 100);
        qtyEl.value = String(next > 0 ? next : unitStep(d.unit));
        d.quantity = qtyEl.value;
        Anim.pop(qtyEl);
      });
    });

    function bindChips() {
      chipsEl.querySelectorAll('[data-unit]').forEach((chip) => {
        chip.addEventListener('click', () => {
          const prev = d.unit;
          d.unit = d.unit === chip.dataset.unit ? '' : chip.dataset.unit;
          if (d.unit && d.unit !== prev) {
            qtyEl.value = defaultQtyFor(d.unit);
            d.quantity = qtyEl.value;
            Anim.pop(qtyEl);
          }
          chipsEl.querySelectorAll('[data-unit]').forEach((c) => {
            const on = c.dataset.unit === d.unit;
            c.classList.toggle('active', on);
            c.setAttribute('aria-pressed', String(on));
          });
          if (d.unit) Anim.pop(chip);
        });
      });
    }
    bindChips();

    form.querySelectorAll('[data-unit-group]').forEach((tab) => {
      tab.addEventListener('click', () => {
        if (d.unitGroup === tab.dataset.unitGroup) return;
        d.unitGroup = tab.dataset.unitGroup;
        if (CAT.unitGroupOf(d.unit) !== d.unitGroup) d.unit = '';
        form.querySelectorAll('[data-unit-group]').forEach((t) => {
          const on = t.dataset.unitGroup === d.unitGroup;
          t.classList.toggle('active', on);
          t.setAttribute('aria-selected', String(on));
        });
        Anim.placeSegThumbs(form, true);
        chipsEl.innerHTML = renderUnitChips(d.unitGroup, d.unit);
        bindChips();
        Anim.staggerIn(chipsEl.children);
      });
    });
    Anim.placeSegThumbs(form, false);

    form.querySelector('#btn-open-picker').addEventListener('click', () => openIngredientPicker());

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const payload = { name: nameEl.value, quantity: qtyEl.value, unit: d.unit, aisle_id: aisleEl.value || null };
      state.qaDraft = { name: '', quantity: '1', unit: '', unitGroup: d.unitGroup, aisleId: '' };
      await handleAddShoppingItem(payload);
      const fresh = document.getElementById('qa-name');
      if (fresh) fresh.focus();
    });
  }

  // ── Pop-up « Choisir par rayon » ─────────────────────────────────────────────
  const normKey = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/œ/g, 'oe').replace(/s\b/g, '').trim();

  function buildPickerGroups() {
    const groups = [];
    for (const aisle of state.aisles) {
      const def = CAT.AISLES[aisle.name];
      const items = [];
      const seen = new Set();
      for (const [name, emoji, unit] of def ? def.items : []) {
        seen.add(normKey(name));
        items.push({ name, emoji: emoji || aisle.icon, unit });
      }
      for (const ing of state.ingredients) {
        if (ing.aisle_id !== aisle.id || seen.has(normKey(ing.name))) continue;
        seen.add(normKey(ing.name));
        items.push({ name: ing.name, emoji: aisle.icon, unit: ing.default_unit || '', mine: true });
      }
      if (!items.length) continue;
      groups.push({ aisle, color: def ? def.color : '#a8998a', items });
    }
    return groups;
  }

  function openIngredientPicker() {
    let groups = buildPickerGroups();
    if (!groups.length) {
      toast('Catalogue indisponible hors ligne pour le moment', 'info');
      return;
    }
    let activeIdx = 0;
    let selected = null;
    let query = '';

    const cardsHtml = () => {
      const q = normKey(query);
      const list = q
        ? groups.flatMap((g) => g.items.filter((it) => normKey(it.name).includes(q)).map((it) => ({ ...it, g })))
        : groups[activeIdx].items.map((it) => ({ ...it, g: groups[activeIdx] }));
      const typed = query.trim();
      const exact = typed && groups.some((g) => g.items.some((it) => normKey(it.name) === normKey(typed)));
      const createCard = typed && !exact
        ? `<button type="button" class="ing-card ing-create" data-create-name="${esc(typed)}">
            <span class="ing-emoji" aria-hidden="true">${ICONS.plus}</span>
            <span class="ing-name">Créer « ${esc(typed)} »</span>
          </button>`
        : '';
      // Hors recherche : carte « Nouvel ingrédient » en tête de chaque rayon
      const newCard = !typed
        ? `<button type="button" class="ing-card ing-create" data-new-ingredient="${groups[activeIdx].aisle.id}">
            <span class="ing-emoji" aria-hidden="true">${ICONS.plus}</span>
            <span class="ing-name">Nouvel ingrédient</span>
          </button>`
        : '';
      if (!list.length) return createCard || newCard || `<p class="picker-empty">Aucun ingrédient dans ce rayon.</p>`;
      return createCard + newCard + list
        .map((it) => {
          const isSel = selected && selected.aisle && selected.name === it.name && selected.aisle.id === it.g.aisle.id;
          return `<button type="button" class="ing-card ${isSel ? 'selected' : ''}" style="--c:${it.g.color}" data-pick-name="${esc(it.name)}" data-pick-aisle="${it.g.aisle.id}" data-pick-unit="${esc(it.unit || '')}" aria-pressed="${isSel}">
            <span class="ing-emoji" aria-hidden="true">${esc(it.emoji)}</span>
            <span class="ing-name">${esc(it.name)}</span>
            ${it.mine ? '<span class="ing-mine" title="Déjà utilisé dans vos recettes ou listes"></span>' : ''}
            <span class="ing-check" aria-hidden="true">${ICONS.check}</span>
          </button>`;
        })
        .join('');
    };

    const tabsHtml = () => groups
      .map((g, i) => `<button type="button" role="tab" class="picker-tab ${i === activeIdx ? 'active' : ''}" style="--c:${g.color}" data-picker-tab="${i}" aria-selected="${i === activeIdx}"><span aria-hidden="true">${esc(g.aisle.icon)}</span>${esc(g.aisle.name)}<span class="picker-count">${g.items.length}</span></button>`)
      .join('');

    const html = `
      <div class="modal-header">
        <div>
          <div class="eyebrow">Catalogue</div>
          <h2>Choisir un ingrédient</h2>
        </div>
        <button type="button" class="btn btn-icon btn-ghost" data-close-modal aria-label="Fermer">${ICONS.x}</button>
      </div>
      <div class="search-wrap picker-search">
        ${ICONS.search}
        <input id="picker-search" type="search" placeholder="Filtrer (ex : tomate, riz…)" autocomplete="off" />
      </div>
      <div class="picker-tabs" role="tablist" aria-label="Rayons">${tabsHtml()}</div>
      <div class="picker-grid" id="picker-grid">${cardsHtml()}</div>
      <div class="picker-footer">
        <div class="picker-selection" id="picker-selection">Touchez une carte pour la sélectionner</div>
        <button type="button" id="picker-next" class="btn btn-primary" disabled><span>Suivant</span>${ICONS.arrowRight}</button>
      </div>`;

    openModal(html, (panel) => {
      panel.classList.add('picker-panel');
      const grid = panel.querySelector('#picker-grid');
      const nextBtn = panel.querySelector('#picker-next');
      const selLabel = panel.querySelector('#picker-selection');
      const tabsEl = panel.querySelector('.picker-tabs');

      function refreshGrid(animate = true) {
        grid.innerHTML = cardsHtml();
        if (animate) Anim.staggerIn(grid.querySelectorAll('.ing-card'));
      }

      function setActiveTab(i) {
        activeIdx = i;
        tabsEl.querySelectorAll('[data-picker-tab]').forEach((t) => {
          const on = Number(t.dataset.pickerTab) === i;
          t.classList.toggle('active', on);
          t.setAttribute('aria-selected', String(on));
          if (on) t.scrollIntoView({ block: 'nearest', inline: 'center', behavior: Anim.isCalm() ? 'auto' : 'smooth' });
        });
        refreshGrid();
      }

      tabsEl.addEventListener('click', (e) => {
        const t = e.target.closest('[data-picker-tab]');
        if (!t) return;
        if (query) {
          query = '';
          panel.querySelector('#picker-search').value = '';
        }
        setActiveTab(Number(t.dataset.pickerTab));
      });

      panel.querySelector('#picker-search').addEventListener('input', (e) => {
        query = e.target.value;
        refreshGrid(false);
      });

      grid.addEventListener('click', async (e) => {
        // Carte « Nouvel ingrédient » : ouvre un petit formulaire dans la grille, rayon déjà choisi
        const newBtn = e.target.closest('[data-new-ingredient]');
        if (newBtn) {
          const aisleId = Number(newBtn.dataset.newIngredient);
          const aisleName = groups[activeIdx].aisle.name;
          const form = document.createElement('form');
          form.className = 'ing-new-form';
          form.innerHTML = `
            <label class="field-label" for="new-ing-name">Nouvel ingrédient · ${esc(aisleName)}</label>
            <div class="ing-new-row">
              <input id="new-ing-name" type="text" maxlength="120" placeholder="Ex : Fleur de courgette" autocomplete="off" required />
              <button type="submit" class="btn btn-primary">${ICONS.plus}<span>Créer</span></button>
              <button type="button" class="btn btn-icon btn-ghost" data-cancel-new aria-label="Annuler">${ICONS.x}</button>
            </div>`;
          newBtn.replaceWith(form);
          Anim.staggerIn([form]);
          const input = form.querySelector('input');
          input.focus();
          form.querySelector('[data-cancel-new]').addEventListener('click', () => refreshGrid(false));
          form.addEventListener('submit', (ev) => {
            ev.preventDefault();
            const name = input.value.trim();
            if (name) createIngredientFlow(name, aisleId, form.querySelector('button[type=submit]'));
          });
          return;
        }
        const createBtn = e.target.closest('[data-create-name]');
        if (createBtn) {
          createIngredientFlow(createBtn.dataset.createName, null, createBtn);
          return;
        }
        if (e.target.closest('.ing-new-form')) return;
        const card = e.target.closest('.ing-card');
        if (!card) return;
        selectCardEl(card);
      });

      async function createIngredientFlow(name, aisleId, trigger) {
        {
          if (trigger) trigger.disabled = true;
          const createBtn = trigger;
          try {
            const res = await API.request('/api/ingredients', { method: 'POST', body: JSON.stringify({ name, aisle_id: aisleId || undefined }) });
            const ing = res.ingredient;
            if (!state.ingredients.some((i) => i.id === ing.id)) state.ingredients.push(ing);
            populateIngredientsDatalist();
            groups = buildPickerGroups();
            const gi = groups.findIndex((g) => g.aisle.id === ing.aisle_id);
            activeIdx = gi >= 0 ? gi : 0;
            tabsEl.innerHTML = tabsHtml();
            query = '';
            panel.querySelector('#picker-search').value = '';
            if (gi >= 0) setActiveTab(gi);
            const card = Array.from(grid.querySelectorAll('.ing-card')).find((c) => c.dataset.pickName === ing.name);
            if (card) {
              card.scrollIntoView({ block: 'center', behavior: Anim.isCalm() ? 'auto' : 'smooth' });
              selectCardEl(card);
            }
            toast(res.created ? `« ${ing.name} » ajouté au catalogue (${ing.aisle_name || 'Autres'})` : `« ${ing.name} » existait déjà`, 'success');
          } catch (err) {
            if (API.isNetworkError(err)) {
              // Hors ligne : on passe directement le nom à la barre d'ajout (créé à la synchronisation)
              selected = { name, unit: '', aisle: null };
              nextBtn.disabled = false;
              nextBtn.click();
            } else {
              toast(err.message, 'error');
              if (createBtn) createBtn.disabled = false;
            }
          }
        }
      }

      function selectCardEl(card) {
        const aisle = state.aisles.find((a) => a.id === Number(card.dataset.pickAisle));
        const same = selected && selected.aisle && selected.name === card.dataset.pickName && selected.aisle.id === aisle.id;
        selected = same ? null : { name: card.dataset.pickName, unit: card.dataset.pickUnit, aisle, card };
        grid.querySelectorAll('.ing-card').forEach((c) => {
          const on = selected && c === card;
          c.classList.toggle('selected', Boolean(on));
          c.setAttribute('aria-pressed', String(Boolean(on)));
        });
        nextBtn.disabled = !selected;
        selLabel.innerHTML = selected
          ? `<span class="picker-sel-emoji">${card.querySelector('.ing-emoji').textContent}</span><strong>${esc(selected.name)}</strong><span class="picker-sel-aisle">${esc(aisle.name)}</span>`
          : 'Touchez une carte pour la sélectionner';
        if (selected) Anim.selectCard(card, nextBtn);
      }

      grid.addEventListener('dblclick', (e) => {
        if (e.target.closest('.ing-card') && selected) nextBtn.click();
      });

      nextBtn.addEventListener('click', () => {
        if (!selected) return;
        const card = grid.querySelector('.ing-card.selected');
        const fromRect = card ? card.getBoundingClientRect() : null;
        const emoji = card ? card.querySelector('.ing-emoji').textContent : '';
        const unit = selected.unit || '';
        state.qaDraft = {
          name: selected.name,
          quantity: defaultQtyFor(unit),
          unit,
          unitGroup: CAT.unitGroupOf(unit),
          aisleId: selected.aisle ? String(selected.aisle.id) : '',
        };
        closeModal();
        if (state.view !== 'shopping') setView('shopping');
        const container = document.getElementById('main-view');
        const oldForm = container.querySelector('#quick-add-form');
        const aisleOptions = state.aisles.map((a) => `<option value="${a.id}">${esc(a.icon)} ${esc(a.name)}</option>`).join('');
        if (oldForm) {
          oldForm.outerHTML = renderQuickAddForm(aisleOptions);
          bindQuickAddForm(container);
        }
        const nameEl = document.getElementById('qa-name');
        const qtyEl = document.getElementById('qa-qty');
        Anim.flyIntoInput(fromRect, nameEl, `${emoji} ${selected.name}`.trim(), () => {
          if (qtyEl) {
            qtyEl.focus({ preventScroll: true });
            qtyEl.select();
          }
        });
      });
    });
  }

  function renderShoppingView(container) {
    const allCounts = state.shopping.counts;
    const shop = activeStore();
    const { grouped, counts } = visibleShopping();
    const pct = counts.total > 0 ? Math.round((counts.checked / counts.total) * 100) : 0;
    const aisleOptions = state.aisles
      .map((a) => `<option value="${a.id}">${esc(a.icon)} ${esc(a.name)}</option>`)
      .join('');

    const cur = currentList();
    container.innerHTML = `
      <div class="view-header">
        <div>
          <div class="eyebrow">${cur ? `${esc(relativeDay(cur.date))} · ${esc(longDate(cur.date))}` : 'Aucune liste prévue'}</div>
          <h1>${esc(listTitle(cur))}</h1>
        </div>
        <div class="view-actions">
          ${cur ? `<button type="button" id="btn-edit-list" class="btn btn-sm" title="Renommer, déplacer ou supprimer cette liste">${ICONS.calendar}<span>Modifier</span></button>` : ''}
          <button type="button" id="btn-export-list" class="btn btn-sm">
            ${ICONS.copy}<span>Exporter</span>
          </button>
          <button type="button" id="btn-clear-checked" class="btn btn-sm btn-danger" ${allCounts.checked === 0 ? 'disabled' : ''}>
            ${ICONS.trash}<span>Vider (${allCounts.checked})</span>
          </button>
        </div>
      </div>

      ${renderListSwitcher()}

      ${renderStoreBar()}

      ${
        counts.total > 0
          ? `
        <div class="glass progress-strip">
          <div class="progress-stats">
            <span><strong class="mono">${counts.unchecked}</strong> restant${counts.unchecked > 1 ? 's' : ''}</span>
            <span style="opacity:0.35;">·</span>
            <span><strong class="mono">${counts.checked}/${counts.total}</strong> dans le panier</span>
          </div>
          <div class="progress-track" aria-label="Progression des courses">
            <div class="progress-fill" data-pct="${pct}" style="width:${pct}%;"></div>
          </div>
          <span class="mono progress-pct">${pct}%</span>
        </div>
      `
          : ''
      }

      ${renderQuickAddForm(aisleOptions)}

      ${
        counts.total === 0
          ? `<div class="glass empty-state">
               <div class="empty-icon-wrap">${ICONS.cart}</div>
               <h3>${shop && allCounts.total ? `Rien à acheter chez ${esc(shop.name)}` : cur ? 'Cette liste est vide' : 'Aucune liste prévue'}</h3>
               <p>${shop && allCounts.total
                 ? `Les autres articles de la liste sont prévus dans un autre magasin. Touchez « Tout » pour les voir.`
                 : cur
                 ? "Ajoutez un article ci-dessus, importez les ingrédients d'une recette ou demandez directement à votre assistant IA."
                 : "Ajoutez un article pour créer la liste d'aujourd'hui, ou planifiez une liste pour un autre jour depuis le calendrier."}</p>
             </div>`
          : grouped
              .map(
                (group) => `
              <section class="glass aisle-card" data-flip-id="aisle-${group.aisle.id}">
                <div class="aisle-header">
                  <div class="aisle-title">
                    <span class="aisle-emoji">${esc(group.aisle.icon)}</span>
                    <span>${esc(group.aisle.name)}</span>
                  </div>
                  <span class="aisle-count">${group.items.filter((i) => !i.checked).length} / ${group.items.length}</span>
                </div>
                <ul class="shopping-list-ul">
                  ${group.items
                    .map(
                      (item) => `
                    <li class="swipe-wrap" data-flip-id="item-${item.id}" data-item-id="${item.id}">
                    <div class="swipe-bg" aria-hidden="true">
                      <span class="sb-check">${ICONS.swipeCheck}<span>${item.checked ? 'Décocher' : 'Dans le panier'}</span></span>
                      <span class="sb-del"><span>Supprimer</span>${ICONS.swipeTrash}</span>
                    </div>
                    <div class="shopping-row ${item.checked ? 'checked' : ''}" data-toggle-id="${item.id}">
                      <span class="check-circle" aria-hidden="true">${ICONS.check}</span>
                      <div class="item-main">
                        <div class="item-top">
                          <span class="item-name">${esc(item.name)}<span class="strike" aria-hidden="true"></span></span>
                          <span class="item-qty">${esc(item.formatted_quantity || formatQty(item.quantity, item.unit))}</span>
                        </div>
                        <div class="item-meta">
                          ${renderStorePill(item, shop)}
                          ${
                            item.added_by_source
                              ? `<span class="provenance-badge">${ICONS.sparkles}<span>ajouté par ${esc(item.added_by_source)}</span></span>`
                              : ''
                          }
                        </div>
                      </div>
                      <button type="button" class="item-del-btn" data-delete-id="${item.id}" title="Supprimer">${ICONS.x}</button>
                    </div>
                    </li>
                  `
                    )
                    .join('')}
                </ul>
              </section>
            `
              )
              .join('')
      }
    `;

    bindQuickAddForm(container);
    bindListSwitcher(container);
    bindStoreBar(container);
    document.getElementById('btn-edit-list')?.addEventListener('click', (e) => openListModal({ list: cur, origin: e.currentTarget }));

    document.getElementById('btn-clear-checked').addEventListener('click', handleClearChecked);

    document.getElementById('btn-export-list').addEventListener('click', async () => {
      const txt = buildExportTextLocal();
      await copyText(txt, 'Liste copiée dans le presse-papiers');
    });

    container.querySelectorAll('[data-toggle-id]').forEach((row) => {
      row.addEventListener('click', (e) => {
        if (e.target.closest('[data-delete-id]') || e.target.closest('[data-store-item]')) return;
        if (row.closest('.swipe-wrap')?.dataset.swiped) return;
        handleToggleShoppingItem(Number(row.dataset.toggleId));
      });
    });

    container.querySelectorAll('[data-store-item]').forEach((btn) => {
      btn.addEventListener('pointerdown', (e) => e.stopPropagation());
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const item = state.shopping.items.find((i) => i.id === Number(btn.dataset.storeItem));
        if (item) openStorePicker(item, btn);
      });
    });

    container.querySelectorAll('[data-delete-id]').forEach((btn) => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const id = Number(btn.dataset.deleteId);
        await Anim.removeRow(btn.closest('.swipe-wrap'));
        handleDeleteShoppingItem(id);
      });
    });

    container.querySelectorAll('.swipe-wrap').forEach((wrap) => {
      const id = Number(wrap.dataset.itemId);
      Anim.attachSwipe(wrap, {
        onRight: () => handleToggleShoppingItem(id),
        onLeft: () => handleDeleteShoppingItem(id),
      });
    });
  }

  // ── Barre des magasins (onglet Liste) ───────────────────────────────────────
  function renderStoreBar() {
    const stores = storeList();
    const items = state.shopping.items || [];
    const shop = activeStore();
    const left = (pred) => items.filter((i) => !i.checked && pred(i)).length;
    const anywhere = left((i) => !i.store_id);
    const chip = (id, label, n, dot = '') => `<button type="button" class="store-chip ${(shop ? shop.id : 0) === id ? 'active' : ''}" data-store-filter="${id}" role="tab" aria-selected="${(shop ? shop.id : 0) === id}">${dot}<span>${label}</span>${n ? `<span class="sc-count mono">${n}</span>` : ''}</button>`;
    return `
      <div class="store-bar-wrap">
        <div class="store-bar" role="tablist" aria-label="Magasin">
          ${chip(0, 'Tout', left(() => true), ICONS.basket)}
          ${stores.map((st) => chip(st.id, esc(st.name), left((i) => i.store_id === st.id), `<span class="store-dot" style="--c:${storeColor(st.id)}"></span>`)).join('')}
          <button type="button" class="store-chip store-chip-add" data-manage-stores title="Gérer les magasins">${stores.length ? ICONS.plus : `${ICONS.store}<span>Choisir les magasins</span>`}</button>
        </div>
        ${shop ? `<div class="store-note">Chez <strong>${esc(shop.name)}</strong> : ${left((i) => i.store_id === shop.id)} article${left((i) => i.store_id === shop.id) > 1 ? 's' : ''} prévu${left((i) => i.store_id === shop.id) > 1 ? 's' : ''} ici${anywhere ? ` + ${anywhere} à prendre n'importe où` : ''}.</div>` : ''}
      </div>`;
  }

  function renderStorePill(item, shop) {
    if (item.store_id) {
      if (shop && shop.id === item.store_id) return '';
      return `<button type="button" class="store-pill" data-store-item="${item.id}" style="--c:${storeColor(item.store_id)}" title="Changer de magasin"><span class="store-dot"></span>${esc(item.store_name || 'Magasin')}</button>`;
    }
    return `<button type="button" class="store-pill empty" data-store-item="${item.id}" title="Choisir un magasin" aria-label="Choisir un magasin pour ${esc(item.name)}">${ICONS.store}${shop || storeList().length ? '<span>partout</span>' : ''}</button>`;
  }

  function bindStoreBar(container) {
    container.querySelectorAll('[data-store-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = Number(btn.dataset.storeFilter) || null;
        if ((state.storeFilter || null) === id) return;
        setStoreFilter(id);
        renderView();
        const active = document.querySelector(`[data-store-filter="${id || 0}"]`);
        if (active) {
          Anim.pop(active);
          active.scrollIntoView({ block: 'nearest', inline: 'center', behavior: Anim.isCalm() ? 'auto' : 'smooth' });
        }
      });
    });
    container.querySelectorAll('[data-manage-stores]').forEach((btn) => {
      btn.addEventListener('click', (e) => openStoresModal(e.currentTarget));
    });
  }

  function storeSuggestionsHtml() {
    const have = new Set(storeList().map((st) => st.name.toLowerCase()));
    const sugg = STORE_SUGGESTIONS.filter((n) => !have.has(n.toLowerCase()));
    if (!sugg.length) return '';
    return `<div class="store-suggest"><span class="field-label">Suggestions</span><div class="store-suggest-chips">${sugg.map((n) => `<button type="button" class="unit-chip" data-suggest-store="${esc(n)}">${ICONS.plus}${esc(n)}</button>`).join('')}</div></div>`;
  }

  /* Choix du magasin pour un article */
  function openStorePicker(item, origin) {
    const body = () => {
      const cur = state.shopping.items.find((i) => i.id === item.id) || item;
      const opt = (id, title, sub, icon) => `<button type="button" class="store-option ${(cur.store_id || 0) === id ? 'active' : ''}" data-pick-store="${id}">
          ${icon}<span class="so-text"><strong>${title}</strong>${sub ? `<small>${sub}</small>` : ''}</span>
          <span class="so-check" aria-hidden="true">${ICONS.check}</span>
        </button>`;
      return `
        <div class="modal-header">
          <div>
            <div class="eyebrow">Où l'acheter ?</div>
            <h2>${esc(cur.name)}</h2>
          </div>
          <button type="button" class="btn btn-icon btn-ghost" data-close-modal aria-label="Fermer">${ICONS.x}</button>
        </div>
        <div class="store-options">
          ${opt(0, 'Partout', "N'importe quel magasin", `<span class="so-icon">${ICONS.basket}</span>`)}
          ${storeList().map((st) => opt(st.id, esc(st.name), '', `<span class="so-icon" style="--c:${storeColor(st.id)}"><span class="store-dot"></span></span>`)).join('')}
        </div>
        <form class="store-new-form" data-new-store-form>
          <input type="text" maxlength="40" placeholder="Autre magasin (ex. Migros)…" aria-label="Nouveau magasin" />
          <button type="submit" class="btn btn-primary btn-icon" title="Ajouter">${ICONS.plus}</button>
        </form>
        ${storeSuggestionsHtml()}`;
    };
    openModal(body(), (panel) => {
      const choose = async (storeId) => {
        closeModal();
        await handleSetItemStore(item.id, storeId);
        const st = storeId ? storeList().find((x) => x.id === storeId) : null;
        toast(st ? `${item.name} : chez ${st.name}` : `${item.name} : n'importe où`, 'success');
      };
      const createAndChoose = async (name) => {
        try {
          const st = await createStoreByName(name);
          if (st) await choose(st.id);
        } catch (err) {
          toast(err.message, 'error');
        }
      };
      panel.querySelectorAll('[data-pick-store]').forEach((btn) => {
        btn.addEventListener('click', () => choose(Number(btn.dataset.pickStore) || null));
      });
      panel.querySelector('[data-new-store-form]').addEventListener('submit', (e) => {
        e.preventDefault();
        createAndChoose(e.currentTarget.querySelector('input').value);
      });
      panel.querySelectorAll('[data-suggest-store]').forEach((btn) => {
        btn.addEventListener('click', () => createAndChoose(btn.dataset.suggestStore));
      });
      Anim.staggerIn && Anim.staggerIn(panel.querySelectorAll('.store-option'));
    }, { origin });
  }

  /* Gestion des magasins : ajouter, renommer, supprimer */
  function openStoresModal(origin) {
    const html = () => `
      <div class="modal-header">
        <div>
          <div class="eyebrow">Où faites-vous vos courses ?</div>
          <h2>Magasins</h2>
        </div>
        <button type="button" class="btn btn-icon btn-ghost" data-close-modal aria-label="Fermer">${ICONS.x}</button>
      </div>
      <p class="store-help">Rangez chaque article dans un magasin en touchant sa pastille ${ICONS.store} dans la liste. Les articles sans magasin peuvent s'acheter n'importe où : vous pouvez donc aussi tout faire au même endroit.</p>
      <div class="store-manage">
        ${storeList().length
          ? storeList().map((st) => `
            <div class="store-manage-row" data-store-row="${st.id}">
              <span class="store-dot" style="--c:${storeColor(st.id)}"></span>
              <input type="text" maxlength="40" value="${esc(st.name)}" aria-label="Nom du magasin" data-rename-store="${st.id}" />
              <button type="button" class="item-del-btn" data-delete-store="${st.id}" title="Supprimer ${esc(st.name)}">${ICONS.trash}</button>
            </div>`).join('')
          : '<div class="store-empty">Aucun magasin pour l\'instant.</div>'}
      </div>
      <form class="store-new-form" data-new-store-form>
        <input type="text" maxlength="40" placeholder="Nouveau magasin…" aria-label="Nouveau magasin" />
        <button type="submit" class="btn btn-primary btn-icon" title="Ajouter">${ICONS.plus}</button>
      </form>
      ${storeSuggestionsHtml()}`;

    const refresh = async (panel) => {
      await loadShopping(false);
      panel.innerHTML = html();
      mount(panel);
      if (state.view === 'shopping') renderView();
    };
    function mount(panel) {
      panel.querySelectorAll('[data-close-modal]').forEach((b) => b.addEventListener('click', closeModal));
      const add = async (name) => {
        try {
          const st = await createStoreByName(name);
          if (st) toast(`${st.name} ajouté`, 'success');
          await refresh(panel);
          const row = panel.querySelector(`[data-store-row="${st?.id}"]`);
          if (row) Anim.pop(row);
        } catch (err) {
          toast(err.message, 'error');
        }
      };
      panel.querySelector('[data-new-store-form]').addEventListener('submit', (e) => {
        e.preventDefault();
        add(e.currentTarget.querySelector('input').value);
      });
      panel.querySelectorAll('[data-suggest-store]').forEach((b) => b.addEventListener('click', () => add(b.dataset.suggestStore)));
      panel.querySelectorAll('[data-rename-store]').forEach((input) => {
        input.addEventListener('change', async () => {
          try {
            await API.request(`/api/stores/${input.dataset.renameStore}`, { method: 'PATCH', body: JSON.stringify({ name: input.value }) });
            await loadStores();
            toast('Magasin renommé', 'success');
            await refresh(panel);
          } catch (err) {
            toast(err.message, 'error');
          }
        });
      });
      panel.querySelectorAll('[data-delete-store]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const st = storeList().find((x) => x.id === Number(btn.dataset.deleteStore));
          if (!st || !confirm(`Supprimer « ${st.name} » ? Ses articles pourront s'acheter n'importe où.`)) return;
          try {
            const row = btn.closest('.store-manage-row');
            if (row) await Anim.removeRow(row);
            await API.request(`/api/stores/${st.id}`, { method: 'DELETE' });
            if (state.storeFilter === st.id) setStoreFilter(null);
            await loadStores();
            await refresh(panel);
          } catch (err) {
            toast(err.message, 'error');
          }
        });
      });
    }
    openModal(html(), mount, { origin });
  }

  // ── Sélecteur de liste (onglet Liste) ───────────────────────────────────────
  function renderListSwitcher() {
    const cur = currentList();
    const shown = upcomingLists();
    if (cur && !shown.some((l) => l.id === cur.id)) shown.unshift(cur);
    shown.sort((a, b) => a.date.localeCompare(b.date));
    if (!shown.length) {
      return `<div class="list-switcher"><button type="button" class="list-chip list-chip-add" data-plan-list>${ICONS.plus}<span>Planifier une liste</span></button></div>`;
    }
    return `
      <div class="list-switcher" role="tablist" aria-label="Listes prévues">
        ${shown.map((l) => {
          const d = isoToDate(l.date);
          const active = cur && l.id === cur.id;
          const left = l.counts.unchecked;
          return `<button type="button" class="list-chip ${active ? 'active' : ''} ${l.date === todayISO() ? 'is-today' : ''}" data-open-list="${l.id}" role="tab" aria-selected="${active}">
            <span class="lc-day">${DAYS_SHORT[d.getDay()].replace('.', '')}</span>
            <span class="lc-num">${d.getDate()}</span>
            <span class="lc-count mono">${left ? left : '✓'}</span>
          </button>`;
        }).join('')}
        <button type="button" class="list-chip list-chip-add" data-plan-list title="Planifier une nouvelle liste">${ICONS.plus}</button>
      </div>`;
  }

  function bindListSwitcher(container) {
    container.querySelectorAll('[data-open-list]').forEach((btn) => {
      btn.addEventListener('click', () => openList(Number(btn.dataset.openList)));
    });
    container.querySelectorAll('[data-plan-list]').forEach((btn) => {
      btn.addEventListener('click', (e) => openListModal({ date: null, origin: e.currentTarget }));
    });
  }

  /* Ouvre une liste dans l'onglet Liste (avec transition si on y est déjà). */
  async function openList(listId) {
    const prevDate = currentList()?.date || '';
    state.currentListId = listId;
    const target = allLists().find((l) => l.id === listId);
    if (state.view !== 'shopping') {
      await loadShopping(false);
      setView('shopping');
      return;
    }
    await loadShopping(false);
    const dir = target && target.date < prevDate ? -1 : 1;
    Anim.swapView(document.getElementById('main-view'), () => renderView({ plain: true }), dir);
  }

  /* Crée (date imposée ou choisie) ou modifie une liste : nom, jour, suppression. */
  function openListModal({ list = null, date = null, origin = null, then = 'open' } = {}) {
    const editing = Boolean(list);
    const initialDate = editing ? list.date : (date || (() => {
      let d = todayISO();
      while (listOnDate(d)) d = addDaysISO(d, 1);
      return d;
    })());
    const html = `
      <div class="modal-header">
        <div>
          <div class="eyebrow">${editing ? 'Modifier la liste' : 'Planifier une liste'}</div>
          <h2>${editing ? esc(listTitle(list)) : 'Nouvelle liste de courses'}</h2>
        </div>
        <button type="button" class="btn btn-icon btn-ghost" data-close-modal aria-label="Fermer">${ICONS.x}</button>
      </div>
      <form id="list-form" class="form-stack">
        <div>
          <label class="field-label" for="list-date">Jour des courses</label>
          <input id="list-date" type="date" value="${esc(initialDate)}" required />
          <div id="list-date-hint" class="list-date-hint"></div>
        </div>
        <div>
          <label class="field-label" for="list-name">Nom (optionnel)</label>
          <input id="list-name" type="text" maxlength="80" value="${esc(list?.name || '')}" placeholder="Ex. Marché, Repas de Noël, Migros…" />
        </div>
        <div class="list-form-actions">
          ${editing ? `<button type="button" id="btn-delete-list" class="btn btn-sm btn-danger">${ICONS.trash}<span>Supprimer</span></button>` : '<span></span>'}
          <button type="submit" class="btn btn-primary">${editing ? ICONS.save : ICONS.plus}<span>${editing ? 'Enregistrer' : 'Créer la liste'}</span></button>
        </div>
      </form>`;

    openModal(html, (panel) => {
      const dateEl = panel.querySelector('#list-date');
      const hintEl = panel.querySelector('#list-date-hint');
      const submitBtn = panel.querySelector('button[type="submit"]');
      function refreshHint() {
        const v = dateEl.value;
        const clash = v && listOnDate(v);
        const conflict = clash && (!editing || clash.id !== list.id);
        hintEl.textContent = !v ? '' : conflict
          ? `Une liste existe déjà ${relativeDay(v).toLowerCase()} (${shortDate(v)}).`
          : `${relativeDay(v)} · ${longDate(v)}`;
        hintEl.classList.toggle('warn', Boolean(conflict));
        if (editing) submitBtn.disabled = Boolean(conflict);
        else submitBtn.querySelector('span').textContent = conflict ? 'Ouvrir cette liste' : 'Créer la liste';
      }
      dateEl.addEventListener('input', refreshHint);
      refreshHint();

      panel.querySelector('#list-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const body = { date: dateEl.value, name: panel.querySelector('#list-name').value.trim() };
        if (!body.date) return;
        try {
          let saved;
          if (editing) {
            saved = (await API.request(`/api/lists/${list.id}`, { method: 'PATCH', body: JSON.stringify(body) })).list;
            toast('Liste mise à jour', 'success');
          } else {
            const res = await API.request('/api/lists', { method: 'POST', body: JSON.stringify(body) });
            saved = res.list;
            toast(res.created ? `Liste prévue ${saved.relative}` : 'Liste existante ouverte', 'success');
          }
          closeModal();
          await loadLists(false);
          state.selectedDate = saved.date;
          if (then === 'open' || state.view === 'shopping') {
            await openList(saved.id);
          } else {
            renderView();
          }
        } catch (err) {
          toast(err.message, 'error');
        }
      });

      panel.querySelector('#btn-delete-list')?.addEventListener('click', async () => {
        const n = list.counts?.total ?? state.shopping.counts.total;
        if (!confirm(`Supprimer la liste du ${longDate(list.date)}${n ? ` et ses ${n} article(s)` : ''} ?`)) return;
        try {
          await API.request(`/api/lists/${list.id}`, { method: 'DELETE' });
          closeModal();
          toast('Liste supprimée', 'success');
          if (state.currentListId === list.id || currentList()?.id === list.id) state.currentListId = null;
          await Promise.all([loadLists(false), loadShopping(false)]);
          renderView();
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    }, { origin });
  }

  // ── Accueil : tableau de bord + calendrier ──────────────────────────────────
  function renderCalendar() {
    const today = todayISO();
    if (!state.calMonth) state.calMonth = today.slice(0, 7);
    if (!state.selectedDate) state.selectedDate = today;
    const [y, m] = state.calMonth.split('-').map(Number);
    const first = new Date(y, m - 1, 1);
    const offset = (first.getDay() + 6) % 7; // semaine commençant lundi
    const daysInMonth = new Date(y, m, 0).getDate();
    const byDate = new Map(allLists().map((l) => [l.date, l]));
    const cells = [];
    for (let i = 0; i < offset; i += 1) cells.push('<span class="cal-cell cal-pad" aria-hidden="true"></span>');
    for (let d = 1; d <= daysInMonth; d += 1) {
      const iso = `${y}-${pad2(m)}-${pad2(d)}`;
      const l = byDate.get(iso);
      const cls = [
        'cal-cell',
        iso === today ? 'is-today' : '',
        iso === state.selectedDate ? 'is-selected' : '',
        iso < today ? 'is-past' : '',
        l ? 'has-list' : '',
        l && l.counts.total > 0 && l.counts.unchecked === 0 ? 'is-done' : '',
      ].filter(Boolean).join(' ');
      const label = `${longDate(iso)}${l ? ` — liste, ${l.counts.unchecked} article(s) à acheter` : ''}`;
      cells.push(`<button type="button" class="${cls}" data-cal-date="${iso}" aria-label="${esc(label)}" aria-pressed="${iso === state.selectedDate}">
        <span class="cal-num">${d}</span>
        ${l ? `<span class="cal-dot">${l.counts.unchecked || ''}</span>` : ''}
      </button>`);
    }
    return `
      <div class="cal-head">
        <button type="button" class="btn btn-sm btn-icon btn-ghost" data-cal-nav="-1" aria-label="Mois précédent">${ICONS.chevL}</button>
        <div class="cal-title">${MONTHS[m - 1]} <span class="mono">${y}</span></div>
        <button type="button" class="btn btn-sm btn-icon btn-ghost" data-cal-nav="1" aria-label="Mois suivant">${ICONS.chevR}</button>
      </div>
      <div class="cal-grid cal-weekdays" aria-hidden="true">${['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((d) => `<span>${d}</span>`).join('')}</div>
      <div class="cal-grid cal-days">${cells.join('')}</div>
      <div class="cal-day-panel">${renderDayPanel(state.selectedDate)}</div>`;
  }

  function renderDayPanel(iso) {
    const l = listOnDate(iso);
    const isPast = iso < todayISO();
    if (l) {
      return `
        <div class="cdp-info">
          <div class="cdp-date">${esc(relativeDay(iso))} · ${esc(shortDate(iso))}</div>
          <div class="cdp-title">${esc(listTitle(l))}</div>
          <div class="cdp-meta mono">${l.counts.unchecked} à acheter · ${l.counts.checked}/${l.counts.total} dans le panier</div>
        </div>
        <button type="button" class="btn btn-sm btn-primary" data-open-list="${l.id}">Ouvrir ${ICONS.arrowRight}</button>`;
    }
    return `
      <div class="cdp-info">
        <div class="cdp-date">${esc(relativeDay(iso))} · ${esc(shortDate(iso))}</div>
        <div class="cdp-meta">Aucune liste ce jour-là.</div>
      </div>
      ${isPast ? '' : `<button type="button" class="btn btn-sm" data-create-on="${iso}">${ICONS.plus}<span>Créer une liste</span></button>`}`;
  }

  function bindCalendar(card) {
    card.querySelectorAll('[data-cal-nav]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [y, m] = state.calMonth.split('-').map(Number);
        const d = new Date(y, m - 1 + Number(btn.dataset.calNav), 1);
        state.calMonth = `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`;
        card.innerHTML = renderCalendar();
        bindCalendar(card);
        Anim.staggerIn(card.querySelectorAll('.cal-days .cal-cell:not(.cal-pad)'));
      });
    });
    card.querySelectorAll('[data-cal-date]').forEach((cell) => {
      cell.addEventListener('click', () => {
        const iso = cell.dataset.calDate;
        if (state.selectedDate === iso && listOnDate(iso)) {
          openList(listOnDate(iso).id);
          return;
        }
        state.selectedDate = iso;
        card.querySelectorAll('[data-cal-date]').forEach((c) => {
          const on = c.dataset.calDate === iso;
          c.classList.toggle('is-selected', on);
          c.setAttribute('aria-pressed', String(on));
        });
        const panel = card.querySelector('.cal-day-panel');
        panel.innerHTML = renderDayPanel(iso);
        bindDayPanel(panel);
        Anim.pop(cell);
        Anim.staggerIn(panel.children);
      });
    });
    bindDayPanel(card.querySelector('.cal-day-panel'));
  }

  function bindDayPanel(panel) {
    panel.querySelectorAll('[data-open-list]').forEach((btn) => {
      btn.addEventListener('click', () => openList(Number(btn.dataset.openList)));
    });
    panel.querySelectorAll('[data-create-on]').forEach((btn) => {
      btn.addEventListener('click', (e) => openListModal({ date: btn.dataset.createOn, origin: e.currentTarget }));
    });
  }

  function renderListCard(l, { past = false } = {}) {
    const d = isoToDate(l.date);
    const pct = l.counts.total ? Math.round((l.counts.checked / l.counts.total) * 100) : 0;
    const done = l.counts.total > 0 && l.counts.unchecked === 0;
    return `
      <article class="glass list-card ${past ? 'is-past' : ''} ${done ? 'is-done' : ''}" data-flip-id="list-${l.id}" data-open-list="${l.id}" tabindex="0" role="button" aria-label="Ouvrir ${esc(listTitle(l))} du ${esc(longDate(l.date))}">
        <div class="lcard-date">
          <span class="lcard-wd">${DAYS_SHORT[d.getDay()].replace('.', '')}</span>
          <span class="lcard-num">${d.getDate()}</span>
          <span class="lcard-mo">${MONTHS_SHORT[d.getMonth()]}</span>
        </div>
        <div class="lcard-body">
          <div class="lcard-rel">${esc(relativeDay(l.date))}</div>
          <div class="lcard-title">${esc(listTitle(l))}</div>
          <div class="lcard-preview">${l.preview?.length
            ? esc(l.preview.join(' · ')) + (l.counts.unchecked > l.preview.length ? ` <span class="lcard-more">+${l.counts.unchecked - l.preview.length}</span>` : '')
            : (done ? 'Tout est dans le panier ✓' : 'Liste vide')}</div>
          <div class="lcard-progress">
            <div class="progress-track"><div class="progress-fill" style="width:${pct}%;"></div></div>
            <span class="mono">${l.counts.checked}/${l.counts.total}</span>
          </div>
        </div>
        ${past ? `<button type="button" class="item-del-btn" data-delete-list="${l.id}" title="Supprimer cette liste">${ICONS.x}</button>` : ''}
      </article>`;
  }

  function renderHomeView(container) {
    const today = todayISO();
    const lists = allLists();
    const upcoming = lists.filter((l) => l.date >= today);
    const past = lists.filter((l) => l.date < today).reverse();
    const next = lists.find((l) => l.id === state.lists?.next_list_id) || null;
    const toBuy = upcoming.reduce((n, l) => n + l.counts.unchecked, 0);
    const inCart = upcoming.reduce((n, l) => n + l.counts.checked, 0);
    const firstName = String(state.user?.nom || state.user?.username || '').split(' ')[0];
    const hour = new Date().getHours();
    const hello = hour < 5 || hour >= 18 ? 'Bonsoir' : 'Bonjour';

    const nextPct = next && next.counts.total ? Math.round((next.counts.checked / next.counts.total) * 100) : 0;
    const hero = next
      ? `
        <section class="glass next-card" data-open-list="${next.id}" tabindex="0" role="button" aria-label="Ouvrir la prochaine liste">
          <div class="eyebrow">Prochaine liste</div>
          <div class="next-rel">${esc(relativeDay(next.date))}</div>
          <div class="next-date">${esc(longDate(next.date))}${next.name ? ` · ${esc(next.name)}` : ''}</div>
          <div class="next-stats">
            <div><strong class="mono">${next.counts.unchecked}</strong><span>à acheter</span></div>
            <div><strong class="mono">${next.counts.checked}</strong><span>dans le panier</span></div>
          </div>
          <div class="progress-track"><div class="progress-fill" data-pct="${nextPct}" style="width:${nextPct}%;"></div></div>
          ${next.preview?.length ? `<div class="next-preview">${next.preview.map((n) => `<span class="tag">${esc(n)}</span>`).join('')}${next.counts.unchecked > next.preview.length ? `<span class="tag">+${next.counts.unchecked - next.preview.length}</span>` : ''}</div>` : ''}
          <div class="next-cta"><span>Ouvrir la liste</span>${ICONS.arrowRight}</div>
        </section>`
      : `
        <section class="glass empty-state next-empty">
          <div class="empty-icon-wrap">${ICONS.calendarLg}</div>
          <h3>Aucune liste prévue</h3>
          <p>Choisissez un jour dans le calendrier pour planifier vos courses, ou demandez à votre assistant IA : « ajoute du lait à ma liste de samedi ».</p>
          <button type="button" class="btn btn-primary" data-plan-list style="margin-top:1rem;">${ICONS.plus}<span>Planifier une liste</span></button>
        </section>`;

    container.innerHTML = `
      <div class="view-header">
        <div>
          <div class="eyebrow">${esc(longDate(today))}</div>
          <h1>${hello}${firstName ? ` ${esc(firstName)}` : ''}</h1>
        </div>
        <div class="view-actions">
          <button type="button" class="btn btn-sm btn-primary" data-plan-list>${ICONS.plus}<span>Planifier</span></button>
        </div>
      </div>

      <div class="stat-row">
        <div class="glass stat-tile"><span class="stat-v mono">${upcoming.length}</span><span class="stat-k">liste${upcoming.length > 1 ? 's' : ''} à venir</span></div>
        <div class="glass stat-tile"><span class="stat-v mono">${toBuy}</span><span class="stat-k">article${toBuy > 1 ? 's' : ''} à acheter</span></div>
        <div class="glass stat-tile"><span class="stat-v mono">${inCart}</span><span class="stat-k">dans le panier</span></div>
      </div>

      <div class="home-grid">
        ${hero}
        <section class="glass cal-card" id="cal-card" aria-label="Calendrier des listes">${renderCalendar()}</section>
      </div>

      <section class="home-section">
        <div class="home-section-head">
          <h2>Listes à venir</h2>
          <span class="mono home-count">${upcoming.length}</span>
        </div>
        ${upcoming.length
          ? `<div class="list-cards">${upcoming.map((l) => renderListCard(l)).join('')}</div>`
          : '<p class="home-muted">Rien de prévu pour l’instant.</p>'}
      </section>

      ${past.length ? `
        <details class="home-section home-past">
          <summary><h2>Listes passées</h2><span class="mono home-count">${past.length}</span></summary>
          <div class="list-cards">${past.map((l) => renderListCard(l, { past: true })).join('')}</div>
        </details>` : ''}
    `;

    bindCalendar(container.querySelector('#cal-card'));
    container.querySelectorAll('.next-card[data-open-list], .list-card[data-open-list]').forEach((el) => {
      const go = (e) => {
        if (e.target.closest('[data-delete-list]')) return;
        openList(Number(el.dataset.openList));
      };
      el.addEventListener('click', go);
      el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(e); } });
    });
    container.querySelectorAll('[data-plan-list]').forEach((btn) => {
      btn.addEventListener('click', (e) => openListModal({ date: state.selectedDate && state.selectedDate >= today && !listOnDate(state.selectedDate) ? state.selectedDate : null, origin: e.currentTarget }));
    });
    container.querySelectorAll('[data-delete-list]').forEach((btn) => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const l = lists.find((x) => x.id === Number(btn.dataset.deleteList));
        if (!l || !confirm(`Supprimer la liste du ${longDate(l.date)}${l.counts.total ? ` et ses ${l.counts.total} article(s)` : ''} ?`)) return;
        try {
          await Anim.removeRow(btn.closest('.list-card'));
          await API.request(`/api/lists/${l.id}`, { method: 'DELETE' });
          if (currentList()?.id === l.id) { state.currentListId = null; loadShopping(false); }
          await loadLists(true);
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    });
  }

  // ── Modales Recette ─────────────────────────────────────────────────────────
  function openRecipeDetailModal(recipe, { isCommunity = false, origin = null } = {}) {
    let currentServings = recipe.servings || 4;
    const isOwner = state.user && recipe.user_id === state.user.id;
    const isAdmin = state.user?.role === 'admin';

    function renderDetailHtml() {
      const factor = currentServings / (recipe.servings || 1);
      return `
        <div class="modal-header">
          <div>
            <div class="eyebrow">${recipe.is_public ? 'Recette publique' : 'Recette privée'} · ${esc(recipe.author_name || 'Moi')}</div>
            <h2>${esc(recipe.title)}</h2>
          </div>
          <button type="button" class="btn btn-icon btn-ghost" data-close-modal aria-label="Fermer">${ICONS.x}</button>
        </div>

        ${
          recipe.image_url
            ? `<div style="border-radius:20px;overflow:hidden;max-height:240px;margin-bottom:1.1rem;border:1px solid var(--border-strong);">
                 <img src="${esc(recipe.image_url)}" alt="${esc(recipe.title)}" style="width:100%;height:240px;object-fit:cover;display:block;" />
               </div>`
            : ''
        }

        <div style="display:flex;flex-wrap:wrap;gap:0.75rem;margin-bottom:0.95rem;font-size:0.84rem;color:var(--text-secondary);">
          <span class="glass-pill">${ICONS.clock}<span>Prépa <span class="mono">${recipe.prep_time_min || 0}</span>m · Cuisson <span class="mono">${recipe.cook_time_min || 0}</span>m</span></span>
          <span class="glass-pill">${ICONS.users}<span>Base <span class="mono">${recipe.servings}</span> pers.</span></span>
        </div>

        ${
          recipe.tags?.length
            ? `<div class="tag-list" style="margin-bottom:1.1rem;">${recipe.tags.map((t) => `<span class="tag">#${esc(t)}</span>`).join('')}</div>`
            : ''
        }

        <div class="detail-scaler-bar">
          <div class="servings-scaler">
            <button type="button" id="serv-minus" class="btn btn-sm btn-icon btn-ghost">${ICONS.minus}</button>
            <span class="mono" style="min-width:86px;text-align:center;font-size:0.92rem;"><strong id="serv-val">${currentServings}</strong> pers.</span>
            <button type="button" id="serv-plus" class="btn btn-sm btn-icon btn-ghost">${ICONS.plus}</button>
          </div>
          <button type="button" id="btn-add-recipe-to-list" class="btn btn-primary btn-sm">
            ${ICONS.cart}<span>Ajouter à la liste (<span id="serv-btn-val" class="mono">${currentServings}</span>)</span>
          </button>
        </div>

        <div class="recipe-target">
          <label class="field-label" for="recipe-target-list">${ICONS.calendar}<span>Pour la liste du</span></label>
          <select id="recipe-target-list">
            ${(() => {
              const opts = upcomingLists();
              const cur = currentList();
              if (cur && !opts.some((l) => l.id === cur.id)) opts.unshift(cur);
              const sel = cur?.id || state.lists?.next_list_id;
              return opts.map((l) => `<option value="id:${l.id}" ${l.id === sel ? 'selected' : ''}>${esc(shortDate(l.date))} — ${esc(relativeDay(l.date))}${l.name ? ` · ${esc(l.name)}` : ''}</option>`).join('')
                + `<option value="date" ${opts.length ? '' : 'selected'}>Autre jour…</option>`;
            })()}
          </select>
          <input id="recipe-target-date" type="date" class="${upcomingLists().length || currentList() ? 'hidden' : ''}" value="${todayISO()}" />
        </div>

        <div class="eyebrow" style="margin-bottom:0.55rem;">Ingrédients</div>
        <ul id="detail-ings-list" style="list-style:none;padding:0;margin:0 0 1.35rem;display:flex;flex-direction:column;gap:0.4rem;">
          ${(recipe.ingredients || [])
            .map((ing) => {
              const scaled = Math.round(ing.quantity * factor * 100) / 100;
              return `<li class="detail-ing-row">
                <span>${esc(ing.name)}</span>
                <span class="item-qty">${esc(formatQty(scaled, ing.unit))}</span>
              </li>`;
            })
            .join('')}
        </ul>

        <div class="eyebrow" style="margin-bottom:0.55rem;">Préparation</div>
        <ol class="detail-steps-list">
          ${(recipe.steps || [])
            .map(
              (st, idx) => `<li class="detail-step-item">
                <span class="step-badge">${idx + 1}</span>
                <span>${esc(st)}</span>
              </li>`
            )
            .join('') || '<li class="detail-step-item"><span class="step-badge">–</span><span>Aucune étape renseignée.</span></li>'}
        </ol>

        <div style="display:flex;flex-wrap:wrap;gap:0.5rem;justify-content:flex-end;border-top:1px solid var(--border);padding-top:1rem;">
          ${isCommunity && !isOwner ? `<button type="button" id="btn-copy-recipe" class="btn btn-sm">${ICONS.copy}<span>Copier dans mes recettes</span></button>` : ''}
          ${isOwner ? `<button type="button" id="btn-edit-recipe" class="btn btn-sm">${ICONS.edit}<span>Modifier</span></button>` : ''}
          ${isOwner ? `<button type="button" id="btn-delete-recipe" class="btn btn-sm btn-danger">${ICONS.trash}<span>Supprimer</span></button>` : ''}
          ${!isOwner && isAdmin && recipe.is_public ? `<button type="button" id="btn-admin-unpublish" class="btn btn-sm">${ICONS.eyeOff}<span>Dépublier</span></button>` : ''}
          ${!isOwner && isAdmin && recipe.is_public ? `<button type="button" id="btn-admin-delete" class="btn btn-sm btn-danger">${ICONS.trash}<span>Supprimer (admin)</span></button>` : ''}
        </div>
      `;
    }

    function mount(panel) {
      function updateScaledQuantities() {
        panel.querySelector('#serv-val').textContent = currentServings;
        panel.querySelector('#serv-btn-val').textContent = currentServings;
        const factor = currentServings / (recipe.servings || 1);
        panel.querySelector('#detail-ings-list').innerHTML = (recipe.ingredients || [])
          .map((ing) => {
            const scaled = Math.round(ing.quantity * factor * 100) / 100;
            return `<li class="detail-ing-row">
              <span>${esc(ing.name)}</span>
              <span class="item-qty">${esc(formatQty(scaled, ing.unit))}</span>
            </li>`;
          })
          .join('');
      }

      panel.querySelector('#serv-minus').addEventListener('click', () => {
        if (currentServings > 1) {
          currentServings -= 1;
          updateScaledQuantities();
        }
      });
      panel.querySelector('#serv-plus').addEventListener('click', () => {
        if (currentServings < 100) {
          currentServings += 1;
          updateScaledQuantities();
        }
      });

      const targetSel = panel.querySelector('#recipe-target-list');
      const targetDate = panel.querySelector('#recipe-target-date');
      targetSel.addEventListener('change', () => {
        targetDate.classList.toggle('hidden', targetSel.value !== 'date');
        if (targetSel.value === 'date') targetDate.focus();
      });

      panel.querySelector('#btn-add-recipe-to-list').addEventListener('click', async (ev) => {
        const sourceEl = ev.currentTarget;
        const target = targetSel.value.startsWith('id:')
          ? { list_id: Number(targetSel.value.slice(3)) }
          : { date: targetDate.value || todayISO() };
        try {
          const res = await API.request(`/api/recipes/${recipe.id}/add-to-list`, {
            method: 'POST',
            body: JSON.stringify({ servings: currentServings, ...target }),
          });
          state.shopping = res.list;
          state.currentListId = res.list.list?.id || null;
          await IDB.setCache('shoppingList', state.shopping);
          scheduleListsRefresh();
          toast(`Ajouté à la liste ${res.list.list ? `du ${shortDate(res.list.list.date)}` : ''} pour ${currentServings} pers. (${res.added.length} ajouté(s), ${res.merged.length} fusionné(s))`, 'success');
          Anim.flyToCart(sourceEl, Math.min(14, 4 + (res.added.length + res.merged.length)));
          closeModal();
        } catch (err) {
          toast(err.message, 'error');
        }
      });

      panel.querySelector('#btn-copy-recipe')?.addEventListener('click', async () => {
        try {
          await API.request(`/api/community/recipes/${recipe.id}/copy`, { method: 'POST' });
          await loadRecipes(false);
          toast('Recette copiée dans « Mes recettes »', 'success');
          closeModal();
        } catch (err) {
          toast(err.message, 'error');
        }
      });

      panel.querySelector('#btn-edit-recipe')?.addEventListener('click', () => {
        openRecipeFormModal(recipe);
      });

      panel.querySelector('#btn-delete-recipe')?.addEventListener('click', async () => {
        if (!confirm(`Supprimer définitivement « ${recipe.title} » ?`)) return;
        try {
          await API.request(`/api/recipes/${recipe.id}`, { method: 'DELETE' });
          await loadRecipes(true);
          toast('Recette supprimée', 'success');
          closeModal();
        } catch (err) {
          toast(err.message, 'error');
        }
      });

      panel.querySelector('#btn-admin-unpublish')?.addEventListener('click', async () => {
        try {
          await API.request(`/api/admin/recipes/${recipe.id}/unpublish`, { method: 'POST' });
          await loadCommunity(true);
          toast('Recette dépubliée', 'success');
          closeModal();
        } catch (err) {
          toast(err.message, 'error');
        }
      });

      panel.querySelector('#btn-admin-delete')?.addEventListener('click', async () => {
        if (!confirm(`Supprimer cette recette publique « ${recipe.title} » ?`)) return;
        try {
          await API.request(`/api/admin/recipes/${recipe.id}`, { method: 'DELETE' });
          await loadCommunity(true);
          toast('Recette publique supprimée', 'success');
          closeModal();
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    }

    openModal(renderDetailHtml(), mount, { origin });
  }

  function openRecipeFormModal(existing = null) {
    const isEdit = Boolean(existing);
    const initIngs = existing?.ingredients?.length
      ? existing.ingredients
      : [{ quantity: 200, unit: 'g', name: '', aisle_id: '' }];
    const initSteps = existing?.steps?.length ? existing.steps : [''];

    function makeIngRowHtml(ing = {}) {
      return `
        <div class="ing-editor-row">
          <input type="number" step="any" min="0.01" class="ing-qty mono" value="${esc(ing.quantity ?? 1)}" placeholder="Qté" required />
          <input type="text" class="ing-unit" value="${esc(ing.unit ?? '')}" placeholder="Unité" />
          <input type="text" class="ing-name" list="ingredients-datalist" value="${esc(ing.name ?? '')}" placeholder="Ingrédient" required />
          <select class="ing-aisle">
            <option value="">Rayon auto</option>
            ${state.aisles
              .map(
                (a) =>
                  `<option value="${a.id}" ${Number(ing.aisle_id) === a.id ? 'selected' : ''}>${esc(a.icon)} ${esc(a.name)}</option>`
              )
              .join('')}
          </select>
          <button type="button" class="btn btn-icon btn-danger rm-row" title="Retirer">${ICONS.x}</button>
        </div>
      `;
    }

    function makeStepRowHtml(text = '', index = 1) {
      return `
        <div class="step-editor-row">
          <span class="step-badge step-num" style="margin-top:0.45rem;">${index}</span>
          <textarea class="step-text" rows="2" placeholder="Décrivez cette étape…">${esc(text)}</textarea>
          <button type="button" class="btn btn-icon btn-danger rm-row" title="Retirer">${ICONS.x}</button>
        </div>
      `;
    }

    const html = `
      <div class="modal-header">
        <div>
          <div class="eyebrow">${isEdit ? 'Édition' : 'Création'}</div>
          <h2>${isEdit ? 'Modifier la recette' : 'Nouvelle recette'}</h2>
        </div>
        <button type="button" class="btn btn-icon btn-ghost" data-close-modal aria-label="Fermer">${ICONS.x}</button>
      </div>
      <form id="recipe-form" class="form-stack">
        <div>
          <label class="field-label" for="rf-title">Nom de la recette *</label>
          <input id="rf-title" type="text" maxlength="150" value="${esc(existing?.title || '')}" placeholder="ex: Risotto aux champignons" required />
        </div>
        <div>
          <label class="field-label" for="rf-img">Photo par URL (optionnelle)</label>
          <input id="rf-img" type="url" value="${esc(existing?.image_url || '')}" placeholder="https://…" />
        </div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:0.6rem;">
          <div>
            <label class="field-label" for="rf-servings">Portions</label>
            <input id="rf-servings" type="number" min="1" max="100" value="${esc(existing?.servings ?? 4)}" class="mono" required />
          </div>
          <div>
            <label class="field-label" for="rf-prep">Prépa (min)</label>
            <input id="rf-prep" type="number" min="0" value="${esc(existing?.prep_time_min ?? 10)}" class="mono" />
          </div>
          <div>
            <label class="field-label" for="rf-cook">Cuisson (min)</label>
            <input id="rf-cook" type="number" min="0" value="${esc(existing?.cook_time_min ?? 20)}" class="mono" />
          </div>
        </div>
        <div>
          <label class="field-label" for="rf-tags">Tags (séparés par des virgules)</label>
          <input id="rf-tags" type="text" value="${esc((existing?.tags || []).join(', '))}" placeholder="rapide, végétarien, italien" />
        </div>

        <div>
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:0.5rem;">
            <label class="field-label" style="margin:0;">Ingrédients structurés</label>
            <button type="button" id="btn-add-ing-row" class="btn btn-sm">${ICONS.plus}<span>Ingrédient</span></button>
          </div>
          <div id="ings-container">
            ${initIngs.map((i) => makeIngRowHtml(i)).join('')}
          </div>
        </div>

        <div>
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:0.5rem;">
            <label class="field-label" style="margin:0;">Étapes de préparation</label>
            <button type="button" id="btn-add-step-row" class="btn btn-sm">${ICONS.plus}<span>Étape</span></button>
          </div>
          <div id="steps-container">
            ${initSteps.map((s, idx) => makeStepRowHtml(s, idx + 1)).join('')}
          </div>
        </div>

        <label style="display:flex;align-items:center;gap:0.7rem;cursor:pointer;padding:0.75rem 0.9rem;border-radius:14px;background:var(--surface-2);border:1px solid var(--border);">
          <input id="rf-public" type="checkbox" style="width:18px;min-height:18px;margin:0;accent-color:var(--accent);" ${existing?.is_public ? 'checked' : ''} />
          <span style="display:inline-flex;align-items:center;gap:0.45rem;font-size:0.9rem;">${ICONS.globe}<span>Publier cette recette dans la communauté</span></span>
        </label>

        <div style="display:flex;justify-content:flex-end;gap:0.55rem;margin-top:0.4rem;">
          <button type="button" class="btn" data-close-modal>Annuler</button>
          <button type="submit" class="btn btn-primary">${isEdit ? 'Enregistrer' : 'Créer la recette'}</button>
        </div>
      </form>
    `;

    openModal(html, (panel) => {
      const ingsContainer = panel.querySelector('#ings-container');
      const stepsContainer = panel.querySelector('#steps-container');

      function renumberSteps() {
        stepsContainer.querySelectorAll('.step-num').forEach((el, idx) => {
          el.textContent = `${idx + 1}`;
        });
      }

      panel.addEventListener('click', (e) => {
        if (e.target.closest('.rm-row')) {
          const row = e.target.closest('.ing-editor-row, .step-editor-row');
          if (row && row.parentElement.children.length > 1) {
            row.remove();
            renumberSteps();
          }
        }
      });

      panel.querySelector('#btn-add-ing-row').addEventListener('click', () => {
        ingsContainer.insertAdjacentHTML('beforeend', makeIngRowHtml({ quantity: 1, unit: '', name: '' }));
      });

      panel.querySelector('#btn-add-step-row').addEventListener('click', () => {
        const count = stepsContainer.children.length + 1;
        stepsContainer.insertAdjacentHTML('beforeend', makeStepRowHtml('', count));
      });

      panel.querySelector('#recipe-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const ingredients = Array.from(ingsContainer.querySelectorAll('.ing-editor-row'))
          .map((row) => ({
            quantity: Number(row.querySelector('.ing-qty').value) || 1,
            unit: row.querySelector('.ing-unit').value.trim(),
            name: row.querySelector('.ing-name').value.trim(),
            aisle_id: row.querySelector('.ing-aisle').value ? Number(row.querySelector('.ing-aisle').value) : null,
          }))
          .filter((i) => i.name);

        const steps = Array.from(stepsContainer.querySelectorAll('.step-text'))
          .map((ta) => ta.value.trim())
          .filter(Boolean);

        const body = {
          title: panel.querySelector('#rf-title').value.trim(),
          image_url: panel.querySelector('#rf-img').value.trim(),
          servings: Number(panel.querySelector('#rf-servings').value) || 4,
          prep_time_min: Number(panel.querySelector('#rf-prep').value) || 0,
          cook_time_min: Number(panel.querySelector('#rf-cook').value) || 0,
          tags: panel.querySelector('#rf-tags').value.split(',').map((s) => s.trim()).filter(Boolean),
          is_public: panel.querySelector('#rf-public').checked,
          ingredients,
          steps,
        };

        try {
          if (isEdit) {
            await API.request(`/api/recipes/${existing.id}`, { method: 'PUT', body: JSON.stringify(body) });
            toast('Recette mise à jour', 'success');
          } else {
            await API.request('/api/recipes', { method: 'POST', body: JSON.stringify(body) });
            toast('Recette créée', 'success');
          }
          await loadRecipes(true);
          closeModal();
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    });
  }

  // ── Cartes Recette (style magazine glass) ───────────────────────────────────
  function filterList(list, query) {
    const q = (query || '').trim().toLowerCase();
    if (!q) return list;
    return list.filter((r) => {
      const hay = [r.title, ...(r.tags || []), ...(r.ingredients || []).map((i) => i.name)]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }

  function renderRecipeCard(r, { isCommunity = false } = {}) {
    const isAdmin = state.user?.role === 'admin';
    const isOwner = state.user && r.user_id === state.user.id;
    return `
      <article class="glass recipe-card" data-recipe-id="${r.id}" data-flip-id="recipe-${r.id}">
        <div class="recipe-cover" data-open-recipe="${r.id}">
          ${
            r.image_url
              ? `<img src="${esc(r.image_url)}" alt="${esc(r.title)}" loading="lazy" />`
              : `<div class="recipe-cover-fallback">${ICONS.utensils}</div>`
          }
          <div class="recipe-cover-badges">
            <span class="glass-pill ${r.is_public ? 'public' : ''}">
              ${r.is_public ? ICONS.globe : ICONS.lock}
              <span>${r.is_public ? 'Publique' : 'Privée'}</span>
            </span>
          </div>
          <div class="recipe-cover-meta-bottom">
            <span>${ICONS.users}<span class="mono">${r.servings}</span> pers.</span>
            <span>${ICONS.clock}<span class="mono">${r.total_time_min || 0}</span> min</span>
          </div>
        </div>
        <div class="recipe-body">
          <h3 class="recipe-title" data-open-recipe="${r.id}">${esc(r.title)}</h3>
          ${isCommunity ? `<div class="recipe-author">Par ${esc(r.author_name)}</div>` : ''}
          ${
            r.tags?.length
              ? `<div class="tag-list">${r.tags.map((t) => `<span class="tag">#${esc(t)}</span>`).join('')}</div>`
              : ''
          }
          <div class="recipe-card-actions">
            <button type="button" class="btn btn-primary btn-sm" data-quick-list="${r.id}">
              ${ICONS.cart}<span>+ Liste</span>
            </button>
            ${isCommunity && !isOwner ? `<button type="button" class="btn btn-sm" data-copy-id="${r.id}">${ICONS.copy}<span>Copier</span></button>` : ''}
            ${!isCommunity ? `<button type="button" class="btn btn-sm btn-icon" data-edit-id="${r.id}" title="Modifier">${ICONS.edit}</button>` : ''}
            ${isCommunity && isAdmin ? `<button type="button" class="btn btn-sm btn-danger" data-unpub-id="${r.id}">${ICONS.eyeOff}<span>Dépublier</span></button>` : ''}
          </div>
        </div>
      </article>
    `;
  }

  // ── Vue Mes Recettes ────────────────────────────────────────────────────────
  function renderRecipesView(container) {
    const filtered = filterList(state.recipes, state.recipeSearch);
    container.innerHTML = `
      <div class="view-header">
        <div>
          <div class="eyebrow">Carnet personnel</div>
          <h1>Mes recettes</h1>
        </div>
        <button type="button" id="btn-new-recipe" class="btn btn-primary">${ICONS.plus}<span>Nouvelle recette</span></button>
      </div>
      <div class="search-wrap">
        ${ICONS.search}
        <input id="recipe-search" type="search" value="${esc(state.recipeSearch)}" placeholder="Rechercher par titre, ingrédient ou tag…" />
      </div>
      ${
        filtered.length === 0
          ? `<div class="glass empty-state">
               <div class="empty-icon-wrap">${ICONS.book}</div>
               <h3>${state.recipes.length ? 'Aucun résultat' : 'Votre carnet est encore vierge'}</h3>
               <p>${state.recipes.length ? 'Essayez un autre mot-clé ou un autre ingrédient.' : 'Créez votre première recette ou copiez-en une depuis l’onglet Communauté.'}</p>
             </div>`
          : `<div class="recipes-grid">${filtered.map((r) => renderRecipeCard(r)).join('')}</div>`
      }
    `;

    document.getElementById('btn-new-recipe').addEventListener('click', () => openRecipeFormModal(null));
    const searchEl = document.getElementById('recipe-search');
    searchEl.addEventListener('input', (e) => {
      state.recipeSearch = e.target.value;
      Anim.flipRender(container, () => renderRecipesView(container));
      Anim.decorate(container);
      const next = document.getElementById('recipe-search');
      next.focus();
      next.setSelectionRange(next.value.length, next.value.length);
    });

    container.querySelectorAll('[data-open-recipe]').forEach((el) => {
      el.addEventListener('click', () => {
        const r = state.recipes.find((x) => x.id === Number(el.dataset.openRecipe));
        if (r) openRecipeDetailModal(r, { isCommunity: false, origin: el.closest('.recipe-card') });
      });
    });

    container.querySelectorAll('[data-edit-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const r = state.recipes.find((x) => x.id === Number(btn.dataset.editId));
        if (r) openRecipeFormModal(r);
      });
    });

    container.querySelectorAll('[data-quick-list]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const r = state.recipes.find((x) => x.id === Number(btn.dataset.quickList));
        if (r) openRecipeDetailModal(r, { isCommunity: false, origin: btn.closest('.recipe-card') });
      });
    });
  }

  // ── Vue Communauté ──────────────────────────────────────────────────────────
  function renderCommunityView(container) {
    const filtered = filterList(state.community, state.communitySearch);
    container.innerHTML = `
      <div class="view-header">
        <div>
          <div class="eyebrow">Recettes partagées</div>
          <h1>Communauté</h1>
          <div class="view-sub">Inspirez-vous et copiez vos coups de cœur dans votre carnet privé.</div>
        </div>
      </div>
      <div class="search-wrap">
        ${ICONS.search}
        <input id="community-search" type="search" value="${esc(state.communitySearch)}" placeholder="Rechercher une recette publique…" />
      </div>
      ${
        filtered.length === 0
          ? `<div class="glass empty-state">
               <div class="empty-icon-wrap">${ICONS.globe}</div>
               <h3>Aucune recette trouvée</h3>
               <p>Modifiez votre recherche ou publiez l'une de vos recettes personnelles.</p>
             </div>`
          : `<div class="recipes-grid">${filtered.map((r) => renderRecipeCard(r, { isCommunity: true })).join('')}</div>`
      }
    `;

    const searchEl = document.getElementById('community-search');
    searchEl.addEventListener('input', (e) => {
      state.communitySearch = e.target.value;
      Anim.flipRender(container, () => renderCommunityView(container));
      Anim.decorate(container);
      const next = document.getElementById('community-search');
      next.focus();
      next.setSelectionRange(next.value.length, next.value.length);
    });

    container.querySelectorAll('[data-open-recipe], [data-quick-list]').forEach((el) => {
      el.addEventListener('click', () => {
        const id = Number(el.dataset.openRecipe || el.dataset.quickList);
        const r = state.community.find((x) => x.id === id);
        if (r) openRecipeDetailModal(r, { isCommunity: true, origin: el.closest('.recipe-card') });
      });
    });

    container.querySelectorAll('[data-copy-id]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          await API.request(`/api/community/recipes/${btn.dataset.copyId}/copy`, { method: 'POST' });
          await loadRecipes(false);
          toast('Recette copiée dans « Mes recettes »', 'success');
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    });

    container.querySelectorAll('[data-unpub-id]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          await API.request(`/api/admin/recipes/${btn.dataset.unpubId}/unpublish`, { method: 'POST' });
          await loadCommunity(true);
          toast('Recette dépubliée', 'success');
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    });
  }

  // ── Vue Réglages & Connecter une IA ─────────────────────────────────────────
  function renderAiGuideHtml(guideId, sampleKey) {
    const base = state.appUrl;
    const keyVal = sampleKey || '<VOTRE_CLE>';
    const mcpUrlWithKey = `${base}/mcp/${keyVal}`;
    const mcpUrlHeader = `${base}/mcp`;
    const openApiUrl = `${base}/api/v1/openapi.json`;
    const ideJson = JSON.stringify(
      {
        mcpServers: {
          food: {
            url: mcpUrlHeader,
            headers: { Authorization: `Bearer ${keyVal}` },
          },
        },
      },
      null,
      2
    );

    const guides = {
      claude: `
        <p style="margin-top:0;color:#fff;"><strong>Claude — Connecteur personnalisé MCP</strong></p>
        <ol>
          <li>Ouvrez <em>Paramètres → Connecteurs → Ajouter un connecteur personnalisé</em>.</li>
          <li>Nommez-le <code>Food</code> et collez votre URL MCP dédiée :</li>
        </ol>
        <div class="copy-block">
          <code>${esc(mcpUrlWithKey)}</code>
          <button type="button" class="btn btn-sm" data-copy-val="${esc(mcpUrlWithKey)}">${ICONS.copy}<span>Copier</span></button>
        </div>
        <p style="margin:0.75rem 0 0;font-size:0.83rem;">Exemples : <em>« Ajoute des tomates et du lait à ma liste de samedi »</em>, <em>« Qu’est-ce qu’il y a sur ma liste de demain ? »</em>, <em>« Prévois une liste pour le 24 décembre avec les ingrédients des pâtes carbonara pour 6 personnes »</em>.</p>
      `,
      chatgpt: `
        <p style="margin-top:0;color:#fff;"><strong>Option 1 — Connecteur MCP (Mode développeur)</strong></p>
        <ol>
          <li>Dans <em>Paramètres → Connecteurs → Mode développeur</em>, ajoutez un serveur MCP distant.</li>
          <li>Collez <code>${esc(mcpUrlWithKey)}</code> (ou <code>${esc(mcpUrlHeader)}</code> avec Bearer).</li>
        </ol>
        <p style="margin-top:0.85rem;color:#fff;"><strong>Option 2 — GPT personnalisé (Actions OpenAPI 3.1)</strong></p>
        <ol>
          <li>Créez un GPT personnalisé → <em>Actions → Importer depuis l’URL</em> :</li>
        </ol>
        <div class="copy-block">
          <code>${esc(openApiUrl)}</code>
          <button type="button" class="btn btn-sm" data-copy-val="${esc(openApiUrl)}">${ICONS.copy}<span>Copier</span></button>
        </div>
        <ol start="2">
          <li>Sélectionnez <em>Authentification : API Key → Bearer</em> et collez votre clé <code>food_…</code>.</li>
        </ol>
      `,
      mistral: `
        <p style="margin-top:0;color:#fff;"><strong>Mistral Le Chat — Connecteur MCP personnalisé</strong></p>
        <ol>
          <li>Dans Le Chat, ouvrez <em>Connecteurs → Ajouter un connecteur MCP</em>.</li>
          <li>Indiquez le nom <code>Food</code> et collez l’URL Streamable HTTP :</li>
        </ol>
        <div class="copy-block">
          <code>${esc(mcpUrlWithKey)}</code>
          <button type="button" class="btn btn-sm" data-copy-val="${esc(mcpUrlWithKey)}">${ICONS.copy}<span>Copier</span></button>
        </div>
      `,
      ide: `
        <p style="margin-top:0;color:#fff;"><strong>Cursor / Gemini CLI — Configuration JSON MCP</strong></p>
        <p>Ajoutez ce bloc dans <code>~/.cursor/mcp.json</code> ou <code>~/.gemini/settings.json</code> :</p>
        <div class="copy-block">
          <code>${esc(ideJson)}</code>
          <button type="button" class="btn btn-sm" data-copy-val="${esc(ideJson)}">${ICONS.copy}<span>Copier</span></button>
        </div>
      `,
      ios: `
        <p style="margin-top:0;color:#fff;"><strong>Raccourcis iPhone (Siri / Apple Shortcuts)</strong></p>
        <ol>
          <li>Ajoutez l’action <em>Demander une entrée</em> (« Quel article ajouter ? »).</li>
          <li>Ajoutez <em>Obtenir le contenu de l’URL</em> en <code>POST</code> sur <code>${esc(base)}/api/v1/shopping-list/items</code>.</li>
          <li>En-tête <code>Authorization</code> : <code>Bearer ${esc(keyVal)}</code>.</li>
          <li>Corps JSON : <code>{"items":[{"name":"&lt;Entrée&gt;","quantity":1}]}</code>.</li>
        </ol>
      `,
    };
    return guides[guideId] || guides.claude;
  }

  function renderSettingsView(container) {
    const base = state.appUrl;
    const nk = state.newlyCreatedKey;
    const sampleKey = nk?.key || null;
    const prefs = window.FoodPrefs ? window.FoodPrefs.get() : { theme: 'light', motion: 'full', systemReduced: false };
    const curlExample = `curl -X POST "${base}/api/v1/shopping-list/items" \\\n  -H "Authorization: Bearer ${sampleKey || '<VOTRE_CLE>'}" \\\n  -H "Content-Type: application/json" \\\n  -d '{"items":[{"name":"Tomates","quantity":500,"unit":"g"}]}'`;

    const isAi = state.view === 'ai';
    container.innerHTML = `
      <div class="view-header">
        <div>
          <div class="eyebrow">${isAi ? 'Connecteurs MCP · OpenAPI' : 'Compte · Affichage'}</div>
          <h1>${isAi ? 'Assistant IA' : 'Réglages'}</h1>
        </div>
        ${isAi ? '' : `<button type="button" id="btn-logout" class="btn btn-danger btn-sm">
          ${ICONS.logout}<span>Déconnexion</span>
        </button>`}
      </div>

      <div class="settings-grid ${isAi ? 'settings-grid-ai' : ''}">
        ${isAi ? '' : `
        <section class="glass card-pad">
          <div class="eyebrow">Profil synchronisé</div>
          <h2>Mon compte</h2>
          <div class="profile-grid">
            <div class="profile-stat"><div class="k">Nom</div><div class="v">${esc(state.user.nom)}</div></div>
            <div class="profile-stat"><div class="k">Pseudo</div><div class="v mono">${esc(state.user.username)}</div></div>
            <div class="profile-stat"><div class="k">Email</div><div class="v">${esc(state.user.email)}</div></div>
            <div class="profile-stat"><div class="k">Rôle</div><div class="v"><span class="tag">${esc(state.user.role)}</span></div></div>
          </div>
        </section>

        <section class="glass card-pad">
          <div class="eyebrow">Affichage</div>
          <h2>Apparence</h2>
          <div class="pref-row">
            <div>
              <div class="pref-label">Thème</div>
              <div class="pref-desc">Beige par défaut, sombre espresso pour le soir.</div>
            </div>
            <div class="segmented" role="radiogroup" aria-label="Thème">
              <button type="button" data-pref-theme="light" class="${prefs.theme === 'light' ? 'active' : ''}" role="radio" aria-checked="${prefs.theme === 'light'}">Beige</button>
              <button type="button" data-pref-theme="dark" class="${prefs.theme === 'dark' ? 'active' : ''}" role="radio" aria-checked="${prefs.theme === 'dark'}">Sombre</button>
            </div>
          </div>
          <div class="pref-row">
            <div>
              <div class="pref-label">Animations</div>
              <div class="pref-desc">${prefs.systemReduced && !prefs.motionChosen ? 'Votre appareil demande de réduire les animations : choisissez « Complètes » pour les activer quand même.' : 'Complètes ou sobres (simples fondus).'}</div>
            </div>
            <div class="segmented" role="radiogroup" aria-label="Animations">
              <button type="button" data-pref-motion="full" class="${prefs.motion === 'full' ? 'active' : ''}" role="radio" aria-checked="${prefs.motion === 'full'}">Complètes</button>
              <button type="button" data-pref-motion="calm" class="${prefs.motion === 'calm' ? 'active' : ''}" role="radio" aria-checked="${prefs.motion === 'calm'}">Sobres</button>
            </div>
          </div>
          <div class="pref-row">
            <div>
              <div class="pref-label">Tester les animations</div>
              <div class="pref-desc mono" id="anim-diag">${esc(Anim.diagnostics())}</div>
            </div>
            <button type="button" id="btn-test-anim" class="btn btn-sm">${ICONS.sparkles}<span>Lancer</span></button>
          </div>
        </section>
        `}
        ${isAi ? `

        <section class="glass card-pad">
          <div class="eyebrow">Accès personnel &amp; révocable</div>
          <h2>Clés d’accès IA</h2>
          <p style="margin-top:0;font-size:0.9rem;color:var(--text-secondary);font-weight:300;">
            Générez une clé par assistant (« Claude », « ChatGPT », « Raccourcis »…). Chaque clé est strictement limitée à vos données, affiche un badge de provenance et peut être révoquée instantanément.
          </p>

          <form id="create-key-form" style="display:flex;gap:0.6rem;flex-wrap:wrap;">
            <input id="new-key-name" type="text" maxlength="60" placeholder="Nom de la clé (Claude, ChatGPT, Raccourcis…)" style="flex:1;min-width:220px;" required />
            <button type="submit" class="btn btn-primary">${ICONS.key}<span>Générer une clé</span></button>
          </form>

          ${
            nk
              ? `
            <div class="new-key-banner">
              <div style="display:flex;align-items:center;gap:0.45rem;font-weight:600;color:var(--success);margin-bottom:0.5rem;">
                ${ICONS.key}
                <span>Clé « ${esc(nk.name)} » générée — copiez-la maintenant, elle ne sera plus affichée.</span>
              </div>

              <label class="field-label" style="margin-top:0.65rem;">URL MCP prête à copier</label>
              <div class="copy-block">
                <code>${esc(base)}/mcp/${esc(nk.key)}</code>
                <button type="button" class="btn btn-sm" data-copy-val="${esc(base)}/mcp/${esc(nk.key)}">${ICONS.copy}<span>Copier</span></button>
              </div>

              <label class="field-label" style="margin-top:0.65rem;">Clé Bearer (REST / Cursor / Raccourcis)</label>
              <div class="copy-block">
                <code>${esc(nk.key)}</code>
                <button type="button" class="btn btn-sm" data-copy-val="${esc(nk.key)}">${ICONS.copy}<span>Copier</span></button>
              </div>

              <label class="field-label" style="margin-top:0.65rem;">URL OpenAPI 3.1</label>
              <div class="copy-block">
                <code>${esc(base)}/api/v1/openapi.json</code>
                <button type="button" class="btn btn-sm" data-copy-val="${esc(base)}/api/v1/openapi.json">${ICONS.copy}<span>Copier</span></button>
              </div>

              <label class="field-label" style="margin-top:0.65rem;">Exemple curl</label>
              <div class="copy-block">
                <code>${esc(curlExample)}</code>
                <button type="button" class="btn btn-sm" data-copy-val="${esc(curlExample)}">${ICONS.copy}<span>Copier</span></button>
              </div>
            </div>
          `
              : ''
          }

          <div style="margin-top:1.25rem;">
            ${
              state.keys.length === 0
                ? `<p style="color:var(--text-muted);font-size:0.88rem;margin:0;">Aucune clé générée pour le moment.</p>`
                : state.keys
                    .map(
                      (k) => `
                  <div class="key-row ${k.revoked_at ? 'revoked' : ''}">
                    <div>
                      <div style="display:flex;align-items:center;gap:0.5rem;flex-wrap:wrap;font-weight:600;">
                        <span>${esc(k.name)}</span>
                        <span class="mono" style="font-size:0.78rem;color:var(--text-muted);">${esc(k.key_prefix)}…</span>
                        ${k.revoked_at ? '<span class="tag">Révoquée</span>' : ''}
                      </div>
                      <div style="font-size:0.77rem;color:var(--text-muted);margin-top:0.15rem;">
                        Créée le ${esc(formatDate(k.created_at))} · Dernière utilisation : ${esc(formatDate(k.last_used_at))}
                      </div>
                    </div>
                    <div>
                      ${
                        !k.revoked_at
                          ? `<button type="button" class="btn btn-sm btn-danger" data-revoke-key="${k.id}">Révoquer</button>`
                          : ''
                      }
                    </div>
                  </div>
                `
                    )
                    .join('')
            }
          </div>
        </section>

        <section class="glass card-pad">
          <div style="display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:0.75rem;margin-bottom:1rem;">
            <div>
              <div class="eyebrow">Guides de configuration</div>
              <h2 style="margin:0;">Connecter une IA</h2>
            </div>
            <a href="/api/v1/docs" target="_blank" rel="noopener" class="btn btn-sm">
              ${ICONS.external}<span>Documentation OpenAPI</span>
            </a>
          </div>

          <div class="ai-guide-tabs">
            ${[
              ['claude', 'Claude'],
              ['chatgpt', 'ChatGPT'],
              ['mistral', 'Mistral Le Chat'],
              ['ide', 'Cursor / Gemini CLI'],
              ['ios', 'Raccourcis iPhone'],
            ]
              .map(
                ([id, label]) => `
              <button type="button" class="btn btn-sm ${state.activeAiGuide === id ? 'btn-primary' : 'btn-ghost'}" data-guide="${id}">
                ${esc(label)}
              </button>
            `
              )
              .join('')}
          </div>

          <div class="ai-guide-content">
            ${renderAiGuideHtml(state.activeAiGuide, sampleKey)}
          </div>

          <div style="margin-top:0.95rem;">
            <label class="field-label">URL spécification OpenAPI 3.1</label>
            <div class="copy-block">
              <code>${esc(base)}/api/v1/openapi.json</code>
              <button type="button" class="btn btn-sm" data-copy-val="${esc(base)}/api/v1/openapi.json">${ICONS.copy}<span>Copier</span></button>
            </div>
          </div>
        </section>
        ` : ''}
      </div>
    `;

    document.getElementById('btn-logout')?.addEventListener('click', logout);

    document.getElementById('create-key-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const input = document.getElementById('new-key-name');
      try {
        const res = await API.request('/api/keys', {
          method: 'POST',
          body: JSON.stringify({ name: input.value.trim() }),
        });
        state.newlyCreatedKey = res.key;
        input.value = '';
        await loadKeys(true);
        toast(`Clé « ${res.key.name} » créée`, 'success');
      } catch (err) {
        toast(err.message, 'error');
      }
    });

    container.querySelectorAll('[data-revoke-key]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!confirm('Révoquer cette clé immédiatement ?')) return;
        try {
          await API.request(`/api/keys/${btn.dataset.revokeKey}`, { method: 'DELETE' });
          if (state.newlyCreatedKey && Number(btn.dataset.revokeKey) === state.newlyCreatedKey.id) {
            state.newlyCreatedKey = null;
          }
          await loadKeys(true);
          toast('Clé révoquée', 'success');
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    });

    container.querySelectorAll('[data-guide]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.activeAiGuide = btn.dataset.guide;
        renderSettingsView(container);
      });
    });

    container.querySelectorAll('[data-copy-val]').forEach((btn) => {
      btn.addEventListener('click', () => copyText(btn.dataset.copyVal));
    });

    function setSegActive(attr, value) {
      container.querySelectorAll(`[${attr}]`).forEach((b) => {
        const on = b.getAttribute(attr) === value;
        b.classList.toggle('active', on);
        b.setAttribute('aria-checked', String(on));
      });
      Anim.placeSegThumbs(container, true);
    }

    container.querySelectorAll('[data-pref-theme]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        const theme = btn.dataset.prefTheme;
        if (!window.FoodPrefs || window.FoodPrefs.get().theme === theme) return;
        setSegActive('data-pref-theme', theme);
        Anim.themeTransition(() => window.FoodPrefs.setTheme(theme), e);
      });
    });

    container.querySelectorAll('[data-pref-motion]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const motion = btn.dataset.prefMotion;
        if (!window.FoodPrefs) return;
        const cur = window.FoodPrefs.get();
        if (cur.motion === motion && cur.motionChosen) return;
        window.FoodPrefs.setMotion(motion);
        const desc = btn.closest('.pref-row')?.querySelector('.pref-desc');
        if (desc) desc.textContent = 'Complètes ou sobres (simples fondus).';
        setSegActive('data-pref-motion', motion);
        Anim.onMotionChange();
        toast(motion === 'calm' ? 'Animations sobres activées' : 'Animations complètes activées', 'success');
      });
    });

    document.getElementById('btn-test-anim')?.addEventListener('click', (e) => {
      Anim.selfTest(e.currentTarget);
      setTimeout(() => {
        const d = document.getElementById('anim-diag');
        if (d) d.textContent = Anim.diagnostics();
      }, 1500);
    });

    Anim.placeSegThumbs(container, false);
  }

  // ── Vue Admin ───────────────────────────────────────────────────────────────
  // ── Tableau de bord admin : bulles de stats, activité, utilisateurs ─────────
  function sqlToDate(ts) { return ts ? new Date(String(ts).replace(' ', 'T') + 'Z') : null; }
  function timeAgo(ts) {
    const d = sqlToDate(ts);
    if (!d || Number.isNaN(d.getTime())) return '—';
    const min = Math.round((Date.now() - d.getTime()) / 60000);
    if (min < 2) return "à l'instant";
    if (min < 60) return `il y a ${min} min`;
    const h = Math.round(min / 60);
    if (h < 24) return `il y a ${h} h`;
    const days = Math.round(h / 24);
    if (days === 1) return 'hier';
    if (days < 31) return `il y a ${days} j`;
    return `${EN ? 'on' : 'le'} ${d.getDate()} ${MONTHS_SHORT[d.getMonth()]} ${d.getFullYear()}`;
  }
  function fmtShortDay(iso) { const d = isoToDate(iso); return `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]}`; }
  function pctOf(a, b) { return b ? Math.round((a / b) * 100) : 0; }

  const ADMIN_METRICS = [
    { id: 'items', label: 'Articles', title: 'Articles ajoutés par jour', unit: ['article', 'articles'] },
    { id: 'recipes', label: 'Recettes', title: 'Recettes créées par jour', unit: ['recette', 'recettes'] },
    { id: 'signups', label: 'Inscriptions', title: 'Nouveaux utilisateurs par jour', unit: ['inscription', 'inscriptions'] },
  ];

  function renderActivityChart(series, metric) {
    const W = 640, H = 200, padL = 28, padR = 8, padT = 14, padB = 26;
    const max = Math.max(1, ...series.map((d) => d.count));
    const step = max <= 4 ? 1 : max <= 10 ? 2 : Math.ceil(max / 4 / 5) * 5;
    const top = Math.ceil(max / step) * step;
    const n = series.length;
    const slot = (W - padL - padR) / n;
    const bw = Math.max(3, slot - 3);
    const y = (v) => padT + (H - padT - padB) * (1 - v / top);
    const ticks = [];
    for (let v = 0; v <= top; v += step) ticks.push(v);
    const grid = ticks.map((v) => `<line class="ac-grid" x1="${padL}" x2="${W - padR}" y1="${y(v)}" y2="${y(v)}"/><text class="ac-tick" x="${padL - 6}" y="${y(v) + 3.5}" text-anchor="end">${v}</text>`).join('');
    const bars = series.map((d, i) => {
      const x = padL + i * slot + (slot - bw) / 2;
      const h = Math.max(0, y(0) - y(d.count));
      const r = Math.min(4, bw / 2, h);
      const path = h > 0
        ? `M${x},${y(0)} V${y(0) - h + r} Q${x},${y(0) - h} ${x + r},${y(0) - h} H${x + bw - r} Q${x + bw},${y(0) - h} ${x + bw},${y(0) - h + r} V${y(0)} Z`
        : '';
      const label = `${fmtShortDay(d.date)} : ${d.count} ${d.count > 1 ? metric.unit[1] : metric.unit[0]}`;
      return `<g class="ac-col" data-tip="${esc(label)}">
          <rect class="ac-hit" x="${padL + i * slot}" y="${padT}" width="${slot}" height="${H - padT - padB}"/>
          ${path ? `<path class="ac-bar" d="${path}"/>` : ''}
        </g>`;
    }).join('');
    const labelIdx = [0, Math.floor(n / 3), Math.floor((2 * n) / 3), n - 1];
    const xlabels = labelIdx.map((i) => `<text class="ac-tick" x="${padL + i * slot + slot / 2}" y="${H - 8}" text-anchor="middle">${i === n - 1 ? "Auj." : fmtShortDay(series[i].date)}</text>`).join('');
    return `<svg class="activity-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(metric.title)} sur ${n} jours">
      ${grid}<line class="ac-base" x1="${padL}" x2="${W - padR}" y1="${y(0)}" y2="${y(0)}"/>${bars}${xlabels}</svg>`;
  }

  function renderAdminDashboard(st) {
    if (!st) {
      return `<div class="adm-loading glass">${ICONS.sparkles}<span>Chargement des statistiques…</span></div>`;
    }
    const t = st.totals;
    const bubble = (icon, value, label, sub, tone = '', suffix = '') => `
      <div class="adm-bubble ${tone}">
        <span class="ab-ico">${icon}</span>
        <span class="ab-val" data-count="${value}" data-suffix="${suffix}">${value}${suffix}</span>
        <span class="ab-label">${label}</span>
        ${sub ? `<span class="ab-sub">${sub}</span>` : ''}
      </div>`;
    const metric = ADMIN_METRICS.find((m) => m.id === state.adminMetric) || ADMIN_METRICS[0];
    const series = st.activity[metric.id] || [];
    const total30 = series.reduce((a, d) => a + d.count, 0);
    const maxAct = Math.max(1, ...st.users.map((u) => u.activity));
    const usersByAct = [...st.users].sort((a, b) => b.activity - a.activity);
    const srcTotal = st.sources.reduce((a, x) => a + x.count, 0);
    const maxIng = Math.max(1, ...st.top_ingredients.map((x) => x.count));
    const maxAisle = Math.max(1, ...st.aisles.map((x) => x.count));
    const hbar = (label, count, max, extra = '') => `
      <div class="adm-hbar" title="${esc(label)} : ${count}">
        <span class="ah-label">${label}</span>
        <span class="ah-track"><span class="ah-fill" style="width:${Math.max(3, (count / max) * 100)}%"></span></span>
        <span class="ah-val mono">${count}${extra}</span>
      </div>`;

    return `
      <div class="adm-bubbles">
        ${bubble(ICONS.users, t.users, 'Utilisateurs', `+${t.new_users_7d} cette semaine`, 'tone-accent')}
        ${bubble(ICONS.sparkles, t.active_users_7d, 'Actifs sur 7 jours', `${t.active_users_1d} aujourd'hui`)}
        ${bubble(ICONS.book, t.recipes, 'Recettes', `${t.public_recipes} publiques`)}
        ${bubble(ICONS.calendar, t.lists, 'Listes', `${t.upcoming_lists} à venir`)}
        ${bubble(ICONS.cart, t.items, 'Articles en liste', `${t.items_checked} dans le panier`)}
        ${bubble(ICONS.sparkles, t.ai_items, 'Ajoutés par une IA', `${pctOf(t.ai_items, t.items)} % des articles`, 'tone-accent')}
        ${bubble(ICONS.key, t.api_keys_active, 'Clés IA actives', `${t.ai_users} utilisateur${t.ai_users > 1 ? 's' : ''} connecté${t.ai_users > 1 ? 's' : ''}`)}
        ${bubble(ICONS.store, t.stores, 'Magasins créés', st.top_stores[0] ? `${esc(st.top_stores[0].name)} en tête` : 'aucun pour l’instant')}
        ${bubble(ICONS.grid, t.ingredients, 'Ingrédients au catalogue', `${t.aisles} rayons`)}
        ${bubble(ICONS.check, pctOf(t.items_checked, t.items), 'Panier rempli', `${t.items - t.items_checked} article${t.items - t.items_checked > 1 ? 's' : ''} encore à acheter`, '', '\u202f%')}
      </div>

      <div class="adm-grid">
        <section class="glass card-pad adm-card adm-wide">
          <div class="adm-card-head">
            <div>
              <div class="eyebrow">30 derniers jours · ${total30} ${total30 > 1 ? metric.unit[1] : metric.unit[0]}</div>
              <h2>${metric.title}</h2>
            </div>
            <div class="segmented adm-metric" role="radiogroup" aria-label="Indicateur">
              ${ADMIN_METRICS.map((m) => `<button type="button" role="radio" data-adm-metric="${m.id}" class="${m.id === metric.id ? 'active' : ''}" aria-checked="${m.id === metric.id}">${m.label}</button>`).join('')}
            </div>
          </div>
          <div class="ac-wrap">
            ${renderActivityChart(series, metric)}
            <div class="ac-tip" role="status" aria-live="polite"></div>
          </div>
        </section>

        <section class="glass card-pad adm-card">
          <div class="eyebrow">Taille = activité</div>
          <h2>Utilisateurs</h2>
          <div class="user-bubbles">
            ${usersByAct.map((u) => {
              const size = Math.round(52 + 58 * Math.sqrt(u.activity / maxAct));
              const ini = (u.nom || u.username || '?').trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
              return `<button type="button" class="user-bubble ${u.role === 'admin' ? 'is-admin' : ''} ${u.activity === 0 ? 'is-idle' : ''}" style="--s:${size}px" data-user-bubble="${u.id}" title="${esc(u.nom || u.username)} · ${u.activity} pts d'activité">
                <span class="ub-ini">${esc(ini)}</span>
                <span class="ub-name">${esc(u.username)}</span>
              </button>`;
            }).join('')}
          </div>
        </section>

        <section class="glass card-pad adm-card">
          <div class="eyebrow">Origine des articles</div>
          <h2>Qui remplit les listes</h2>
          <div class="adm-hbars">
            ${st.sources.length ? st.sources.map((x) => hbar(esc(x.source), x.count, srcTotal, ` · ${pctOf(x.count, srcTotal)} %`)).join('') : '<p class="adm-empty">Aucun article.</p>'}
          </div>
          <div class="eyebrow" style="margin-top:1.3rem;">Rayons les plus remplis</div>
          <div class="adm-hbars">
            ${st.aisles.map((a) => hbar(`${esc(a.icon)} ${esc(a.name)}`, a.count, maxAisle)).join('') || '<p class="adm-empty">Aucun article.</p>'}
          </div>
        </section>

        <section class="glass card-pad adm-card">
          <div class="eyebrow">Listes &amp; recettes</div>
          <h2>Ingrédients populaires</h2>
          <div class="ing-bubbles">
            ${st.top_ingredients.map((x) => `<span class="ing-bubble" style="--k:${(0.35 + 0.65 * (x.count / maxIng)).toFixed(2)}" title="${esc(x.name)} : ${x.count}"><span>${esc(x.name)}</span><span class="mono">${x.count}</span></span>`).join('') || '<p class="adm-empty">Rien pour l’instant.</p>'}
          </div>
          ${st.top_stores.length ? `<div class="eyebrow" style="margin-top:1.3rem;">Magasins utilisés</div>
          <div class="ing-bubbles">${st.top_stores.map((x) => `<span class="ing-bubble" style="--k:0.5"><span>${esc(x.name)}</span><span class="mono">${x.users}</span></span>`).join('')}</div>` : ''}
        </section>

        <section class="glass card-pad adm-card adm-wide">
          <div class="adm-card-head">
            <div>
              <div class="eyebrow">${t.users} comptes · ${t.admins} admin${t.admins > 1 ? 's' : ''}</div>
              <h2>Statistiques par utilisateur</h2>
            </div>
          </div>
          <div class="adm-table" role="table" aria-label="Statistiques par utilisateur">
            <div class="adm-tr adm-th" role="row">
              <span role="columnheader">Utilisateur</span>
              <span role="columnheader">Inscrit</span>
              <span role="columnheader">Dernière activité</span>
              <span role="columnheader" class="num">Recettes</span>
              <span role="columnheader" class="num">Listes</span>
              <span role="columnheader" class="num">Articles</span>
              <span role="columnheader" class="num">Via IA</span>
              <span role="columnheader" class="num">Magasins</span>
              <span role="columnheader" class="num">Clés</span>
            </div>
            ${usersByAct.map((u) => `
              <div class="adm-tr" role="row" data-user-row="${u.id}">
                <span role="cell" class="adm-user">
                  <strong>${esc(u.nom || u.username)}</strong>
                  <small>@${esc(u.username)}${u.role === 'admin' ? ' · <span class="tag">admin</span>' : ''}</small>
                </span>
                <span role="cell" data-k="Inscrit">${esc(timeAgo(u.created_at))}</span>
                <span role="cell" data-k="Activité">${esc(timeAgo(u.last_active))}</span>
                <span role="cell" class="num mono" data-k="Recettes">${u.recipes}${u.public_recipes ? `<small> · ${u.public_recipes} pub.</small>` : ''}</span>
                <span role="cell" class="num mono" data-k="Listes">${u.lists}</span>
                <span role="cell" class="num mono" data-k="Articles">${u.items}</span>
                <span role="cell" class="num mono" data-k="Via IA">${u.ai_items}</span>
                <span role="cell" class="num mono" data-k="Magasins">${u.stores}</span>
                <span role="cell" class="num mono" data-k="Clés">${u.active_keys}</span>
              </div>`).join('')}
          </div>
        </section>
      </div>

      <div class="adm-section-title">
        <div class="eyebrow">Modération &amp; taxonomie</div>
        <h2>Gestion</h2>
      </div>`;
  }

  function bindAdminDashboard(container) {
    const st = state.adminStats;
    if (!st) return;
    container.querySelectorAll('[data-adm-metric]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (state.adminMetric === btn.dataset.admMetric) return;
        state.adminMetric = btn.dataset.admMetric;
        renderView({ plain: true });
        animateAdmin(container, { chartOnly: true });
      });
    });
    const tip = container.querySelector('.ac-tip');
    const wrap = container.querySelector('.ac-wrap');
    container.querySelectorAll('.ac-col').forEach((col) => {
      const show = () => {
        container.querySelectorAll('.ac-col.hover').forEach((c) => c.classList.remove('hover'));
        col.classList.add('hover');
        tip.textContent = col.dataset.tip;
        const r = col.querySelector('.ac-hit').getBoundingClientRect();
        const wr = wrap.getBoundingClientRect();
        tip.style.left = `${Math.min(wr.width - 8, Math.max(8, r.left - wr.left + r.width / 2))}px`;
        tip.classList.add('on');
      };
      col.addEventListener('pointerenter', show);
      col.addEventListener('click', show);
    });
    wrap?.addEventListener('pointerleave', () => {
      tip.classList.remove('on');
      container.querySelectorAll('.ac-col.hover').forEach((c) => c.classList.remove('hover'));
    });
    container.querySelectorAll('[data-user-bubble]').forEach((b) => {
      b.addEventListener('click', () => {
        const row = container.querySelector(`[data-user-row="${b.dataset.userBubble}"]`);
        if (!row) return;
        row.scrollIntoView({ block: 'center', behavior: Anim.isCalm() ? 'auto' : 'smooth' });
        row.classList.remove('flash');
        void row.offsetWidth;
        row.classList.add('flash');
      });
    });
    container.querySelector('#btn-adm-refresh')?.addEventListener('click', async (e) => {
      Anim.pop(e.currentTarget);
      await loadAdminStats(false);
      renderView({ plain: true });
      animateAdmin(container);
      toast('Statistiques mises à jour', 'success');
    });
  }

  /* Bulles qui gonflent, chiffres qui défilent, barres qui poussent */
  function animateAdmin(container, { chartOnly = false } = {}) {
    const g = window.gsap;
    if (!g || Anim.isCalm()) return;
    const bars = container.querySelectorAll('.ac-bar');
    g.fromTo(bars, { scaleY: 0, transformOrigin: '50% 100%' }, { scaleY: 1, duration: 0.7, ease: 'back.out(1.4)', stagger: 0.015, clearProps: 'transform' });
    if (chartOnly) return;
    g.fromTo(container.querySelectorAll('.adm-bubble'), { opacity: 0, scale: 0.6, y: 18 }, { opacity: 1, scale: 1, y: 0, duration: 0.7, ease: 'back.out(1.8)', stagger: 0.05, clearProps: 'transform,opacity' });
    container.querySelectorAll('.ab-val[data-count]').forEach((el) => {
      const end = Number(el.dataset.count) || 0;
      const o = { v: 0 };
      g.to(o, { v: end, duration: 1.1, ease: 'power3.out', delay: 0.15, onUpdate: () => { el.textContent = String(Math.round(o.v)) + (el.dataset.suffix || ''); } });
    });
    g.fromTo(container.querySelectorAll('.user-bubble'), { opacity: 0, scale: 0 }, { opacity: 1, scale: 1, duration: 0.8, ease: 'elastic.out(1, 0.55)', stagger: 0.06, delay: 0.25, clearProps: 'transform,opacity' });
    g.fromTo(container.querySelectorAll('.ing-bubble'), { opacity: 0, scale: 0.5 }, { opacity: 1, scale: 1, duration: 0.5, ease: 'back.out(2)', stagger: 0.03, delay: 0.35, clearProps: 'transform,opacity' });
    g.fromTo(container.querySelectorAll('.ah-fill'), { scaleX: 0, transformOrigin: '0 50%' }, { scaleX: 1, duration: 0.8, ease: 'power3.out', stagger: 0.05, delay: 0.3, clearProps: 'transform' });
  }

  function renderAdminView(container) {
    const st = state.adminStats;
    const updated = st ? new Date(st.generated_at) : null;
    container.innerHTML = `
      <div class="view-header">
        <div>
          <div class="eyebrow">Tableau de bord${updated ? ` · mis à jour à ${pad2(updated.getHours())}:${pad2(updated.getMinutes())}` : ''}</div>
          <h1>Administration</h1>
        </div>
        <button type="button" id="btn-adm-refresh" class="btn btn-sm">${ICONS.clock}<span>Actualiser</span></button>
      </div>

      ${renderAdminDashboard(st)}

      <div class="settings-grid">
        <section class="glass card-pad">
          <div class="eyebrow">Communauté</div>
          <h2>Recettes publiques (${state.community.length})</h2>
          ${
            state.community.length === 0
              ? `<p style="color:var(--text-muted);">Aucune recette publique.</p>`
              : state.community
                  .map(
                    (r) => `
                <div class="key-row">
                  <div>
                    <div style="font-weight:600;">${esc(r.title)}</div>
                    <div style="font-size:0.79rem;color:var(--text-muted);">Par ${esc(r.author_name)} · ${r.ingredients.length} ingrédients</div>
                  </div>
                  <div style="display:flex;gap:0.45rem;">
                    <button type="button" class="btn btn-sm" data-adm-unpub="${r.id}">${ICONS.eyeOff}<span>Dépublier</span></button>
                    <button type="button" class="btn btn-sm btn-danger" data-adm-del="${r.id}">${ICONS.trash}<span>Supprimer</span></button>
                  </div>
                </div>
              `
                  )
                  .join('')
          }
        </section>

        <section class="glass card-pad">
          <div class="eyebrow">Supermarché</div>
          <h2>Rayons (${state.aisles.length})</h2>
          <form id="add-aisle-form" style="display:grid;grid-template-columns:64px 1fr 82px auto;gap:0.5rem;margin-bottom:1.1rem;">
            <input id="aa-icon" type="text" value="🧺" maxlength="6" placeholder="Icône" style="text-align:center;" required />
            <input id="aa-name" type="text" maxlength="60" placeholder="Nom du rayon" required />
            <input id="aa-order" type="number" value="100" class="mono" placeholder="Ordre" />
            <button type="submit" class="btn btn-primary btn-sm">${ICONS.plus}<span>Ajouter</span></button>
          </form>

          ${state.aisles
            .map(
              (a) => `
            <div class="key-row" data-aisle-row="${a.id}">
              <div style="display:flex;align-items:center;gap:0.55rem;flex:1;flex-wrap:wrap;">
                <input type="text" class="ea-icon" value="${esc(a.icon)}" style="width:54px;text-align:center;" />
                <input type="text" class="ea-name" value="${esc(a.name)}" style="flex:1;min-width:150px;" />
                <input type="number" class="ea-order mono" value="${a.sort_order}" style="width:76px;" title="Ordre" />
              </div>
              <div style="display:flex;gap:0.4rem;">
                <button type="button" class="btn btn-sm btn-icon" data-save-aisle="${a.id}" title="Enregistrer">${ICONS.save}</button>
                <button type="button" class="btn btn-sm btn-icon btn-danger" data-del-aisle="${a.id}" title="Supprimer">${ICONS.trash}</button>
              </div>
            </div>
          `
            )
            .join('')}
        </section>
      </div>
    `;

    bindAdminDashboard(container);
    if (st && state.adminStatsFresh) {
      state.adminStatsFresh = false;
      animateAdmin(container);
    }

    container.querySelectorAll('[data-adm-unpub]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          await API.request(`/api/admin/recipes/${btn.dataset.admUnpub}/unpublish`, { method: 'POST' });
          await loadCommunity(true);
          toast('Recette dépubliée', 'success');
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    });

    container.querySelectorAll('[data-adm-del]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!confirm('Supprimer définitivement cette recette publique ?')) return;
        try {
          await API.request(`/api/admin/recipes/${btn.dataset.admDel}`, { method: 'DELETE' });
          await loadCommunity(true);
          toast('Recette supprimée', 'success');
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    });

    document.getElementById('add-aisle-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await API.request('/api/admin/aisles', {
          method: 'POST',
          body: JSON.stringify({
            icon: document.getElementById('aa-icon').value.trim(),
            name: document.getElementById('aa-name').value.trim(),
            sort_order: Number(document.getElementById('aa-order').value) || 100,
          }),
        });
        await loadAisles(true);
        toast('Rayon ajouté', 'success');
      } catch (err) {
        toast(err.message, 'error');
      }
    });

    container.querySelectorAll('[data-save-aisle]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const row = btn.closest('[data-aisle-row]');
        try {
          await API.request(`/api/admin/aisles/${btn.dataset.saveAisle}`, {
            method: 'PUT',
            body: JSON.stringify({
              icon: row.querySelector('.ea-icon').value.trim(),
              name: row.querySelector('.ea-name').value.trim(),
              sort_order: Number(row.querySelector('.ea-order').value) || 100,
            }),
          });
          await loadAisles(true);
          toast('Rayon mis à jour', 'success');
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    });

    container.querySelectorAll('[data-del-aisle]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!confirm('Supprimer ce rayon ? Les articles associés basculeront dans « Autres ».')) return;
        try {
          await API.request(`/api/admin/aisles/${btn.dataset.delAisle}`, { method: 'DELETE' });
          await loadAisles(true);
          toast('Rayon supprimé', 'success');
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    });
  }

  // ── Routeur de vues ─────────────────────────────────────────────────────────
  function renderViewRaw(container) {
    if (state.view === 'home') renderHomeView(container);
    else if (state.view === 'shopping') renderShoppingView(container);
    else if (state.view === 'recipes') renderRecipesView(container);
    else if (state.view === 'community') renderCommunityView(container);
    else if (state.view === 'settings' || state.view === 'ai') renderSettingsView(container);
    else if (state.view === 'admin') renderAdminView(container);
  }

  /* Rendu de la vue courante.
     - plain : rendu direct (utilisé par la transition de vue, qui gère l'entrée elle-même)
     - sinon, si la vue est déjà affichée : rendu « Flip » (les éléments glissent vers leur nouvelle place) */
  function renderView({ plain = false } = {}) {
    const container = document.getElementById('main-view');
    if (!container || !state.user) return;
    const hints = state.animHints || {};
    state.animHints = null;
    if (!plain && state.renderedView === state.view) {
      Anim.flipRender(container, () => renderViewRaw(container), hints);
    } else {
      renderViewRaw(container);
    }
    const entering = plain || state.renderedView !== state.view;
    state.renderedView = state.view;
    if (state.view === 'shopping') Anim.afterShoppingRender(container, hints);
    if (state.view === 'home') Anim.afterHomeRender(container, { entering });
    Anim.decorate(container);
  }

  // ── Entrée dans l'app & bootstrap ───────────────────────────────────────────
  async function enterApp() {
    showAppShell();
    const cStores = await IDB.getCache('stores');
    if (cStores) state.stores = cStores;
    const [cAisles, cIngs, cShop, cRec, cComm, cLists] = await Promise.all([
      IDB.getCache('aisles'),
      IDB.getCache('ingredients'),
      IDB.getCache('shoppingList'),
      IDB.getCache('recipes'),
      IDB.getCache('community'),
      IDB.getCache('lists'),
    ]);
    if (cLists) state.lists = cLists;
    if (cAisles) state.aisles = cAisles;
    if (cIngs) {
      state.ingredients = cIngs;
      populateIngredientsDatalist();
    }
    if (cShop) {
      state.shopping = cShop;
      state.currentListId = cShop.list?.id || null;
    }
    if (cRec) state.recipes = cRec;
    if (cComm) state.community = cComm;

    // /admin ouvre directement le panneau admin (sinon retour à l'accueil)
    if (window.location.pathname === '/admin') {
      if (state.user?.role === 'admin') state.view = 'admin';
      else {
        if (state.view === 'admin') state.view = 'home';
        toast("Le panneau admin est réservé aux administrateurs", 'error');
      }
    } else if (state.view === 'admin') {
      state.view = 'home';
    }
    syncUrl({ replace: true });
    syncNavState();
    state.renderedView = null;
    renderView({ plain: true });
    Anim.enterView(document.getElementById('main-view'), 1);
    requestAnimationFrame(() => Anim.moveNavIndicator(true));
    await API.notifyStatus();

    if (navigator.onLine) {
      state.currentListId = null; // à l'ouverture, l'onglet Liste montre la prochaine liste du calendrier
      const snapshot = () => JSON.stringify([state.aisles, shoppingSignature(state.shopping), state.shopping?.list?.id, state.recipes, state.community, state.lists]);
      const before = snapshot();
      await API.flushQueue();
      await Promise.all([
        loadAisles(false),
        loadIngredients(),
        loadStores(),
        loadShopping(false),
        loadLists(false),
        loadRecipes(false),
        loadCommunity(false),
      ]);
      if (snapshot() !== before) renderView();
      if (state.view === 'admin') loadAdminStats(true);
      connectSocket();
    }
  }

  async function bootstrap() {
    Anim.init();
    bindAuthHandlers();
    bindNavHandlers();

    try {
      const cfg = await API.request('/api/auth/config');
      if (cfg?.app_url) state.appUrl = cfg.app_url;
      if (cfg?.forgot_password_url) {
        state.forgotPasswordUrl = cfg.forgot_password_url;
        const link = document.getElementById('forgot-password-link');
        if (link) link.href = state.forgotPasswordUrl;
      }
    } catch {
      // Hors ligne
    }

    try {
      const res = await API.request('/api/auth/me');
      state.user = res.user;
      await IDB.setCache('user', state.user);
      await enterApp();
    } catch (err) {
      if (API.isNetworkError(err)) {
        const cachedUser = await IDB.getCache('user');
        if (cachedUser) {
          state.user = cachedUser;
          await enterApp();
          return;
        }
      }
      // Pas de session : page d'accueil publique (boutons vers auth.benross.ch).
      showAuthScreen();
    }
  }

  bootstrap();
})();
