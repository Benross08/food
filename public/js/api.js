/* Couche réseau + synchronisation hors ligne (file d'attente IndexedDB, dernier écrit gagne) */
window.FoodAPI = (() => {
  let isSyncing = false;
  let statusListeners = [];
  let syncCompleteListeners = [];

  function onStatusChange(fn) {
    statusListeners.push(fn);
  }

  function onSyncComplete(fn) {
    syncCompleteListeners.push(fn);
  }

  async function notifyStatus() {
    const queue = await window.FoodIDB.getQueue();
    const online = navigator.onLine;
    let mode = 'synced';
    let label = 'Synchronisé';
    if (!online) {
      mode = 'offline';
      label = queue.length > 0 ? `Hors ligne (${queue.length})` : 'Hors ligne';
    } else if (isSyncing) {
      mode = 'syncing';
      label = 'Synchronisation…';
    } else if (queue.length > 0) {
      mode = 'offline';
      label = `En attente (${queue.length})`;
    }
    for (const fn of statusListeners) fn({ mode, label, pending: queue.length, online });
  }

  async function request(url, options = {}) {
    const res = await fetch(url, {
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
      ...options,
    });
    let data = null;
    try {
      data = await res.json();
    } catch {
      data = null;
    }
    if (!res.ok) {
      const err = new Error((data && data.error) || `Erreur HTTP ${res.status}`);
      err.status = res.status;
      throw err;
    }
    return data;
  }

  function isNetworkError(err) {
    return !navigator.onLine || err instanceof TypeError || err.name === 'AbortError';
  }

  async function enqueueOffline(type, payload) {
    await window.FoodIDB.enqueueOp(type, payload);
    await notifyStatus();
  }

  async function flushQueue() {
    if (isSyncing || !navigator.onLine) {
      await notifyStatus();
      return null;
    }
    const queue = await window.FoodIDB.getQueue();
    if (!queue.length) {
      await notifyStatus();
      return null;
    }

    isSyncing = true;
    await notifyStatus();
    try {
      const result = await request('/api/shopping-list/sync', {
        method: 'POST',
        body: JSON.stringify({ operations: queue }),
      });
      await window.FoodIDB.clearQueueIds(queue.map((q) => q.id));
      if (result?.list) {
        await window.FoodIDB.setCache('shoppingList', result.list);
      }
      isSyncing = false;
      await notifyStatus();
      for (const fn of syncCompleteListeners) fn(result?.list || null);
      return result;
    } catch (err) {
      isSyncing = false;
      await notifyStatus();
      return null;
    }
  }

  window.addEventListener('online', () => {
    flushQueue();
  });
  window.addEventListener('offline', () => {
    notifyStatus();
  });

  // Tentative douce toutes les 30s s'il reste des éléments en file d'attente
  setInterval(() => {
    if (navigator.onLine) flushQueue();
  }, 30000);

  return {
    request,
    isNetworkError,
    enqueueOffline,
    flushQueue,
    notifyStatus,
    onStatusChange,
    onSyncComplete,
  };
})();
