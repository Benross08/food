/* Helpers UI : échappement HTML, toasts, modales, presse-papiers */
window.FoodUI = (() => {
  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function toast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = message;
    container.appendChild(el);
    if (window.FoodAnim) window.FoodAnim.toastIn(el);
    setTimeout(() => {
      if (window.FoodAnim) window.FoodAnim.toastOut(el, () => el.remove());
      else el.remove();
    }, 3200);
  }

  let modalToken = 0;

  /* opts.origin : élément d'où la modale « jaillit » (ex. carte de recette) */
  function openModal(html, onMount, opts = {}) {
    const root = document.getElementById('modal-root');
    modalToken += 1;
    const wasOpen = !root.classList.contains('hidden') && root.innerHTML !== '';
    root.innerHTML = `<div class="glass-strong modal-panel">${html}</div>`;
    root.classList.remove('hidden');
    root.style.opacity = '';

    const closeOnBackdrop = (e) => {
      if (e.target === root) closeModal();
    };
    root.onclick = closeOnBackdrop;

    root.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', closeModal);
    });

    const panel = root.querySelector('.modal-panel');
    if (typeof onMount === 'function') {
      onMount(panel);
    }
    if (window.FoodAnim) window.FoodAnim.modalIn(root, panel, wasOpen ? null : opts.origin);
  }

  function closeModal() {
    const root = document.getElementById('modal-root');
    if (root.classList.contains('hidden')) return;
    const token = modalToken;
    const finish = () => {
      if (token !== modalToken) return; // une autre modale a été ouverte entre-temps
      root.classList.add('hidden');
      root.innerHTML = '';
      root.style.opacity = '';
    };
    if (window.FoodAnim) window.FoodAnim.modalOut(root, root.querySelector('.modal-panel'), finish);
    else finish();
  }

  async function copyText(text, label = 'Copié !') {
    try {
      await navigator.clipboard.writeText(text);
      toast(label, 'success');
      return true;
    } catch {
      // Fallback
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        toast(label, 'success');
        return true;
      } catch {
        toast('Impossible de copier automatiquement', 'error');
        return false;
      } finally {
        ta.remove();
      }
    }
  }

  function formatDate(iso) {
    if (!iso) return 'Jamais';
    const d = new Date(iso.includes('T') ? iso : iso.replace(' ', 'T') + 'Z');
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleString('fr-CH', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  function formatQty(qty, unit) {
    const num = Math.round((Number(qty) || 0) * 100) / 100;
    const u = String(unit || '').trim();
    if (!u) return `${num}`;
    if (u === 'pièce') return `${num} ${num > 1 ? 'pièces' : 'pièce'}`;
    return `${num} ${u}`;
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
  });

  return { esc, toast, openModal, closeModal, copyText, formatDate, formatQty };
})();
