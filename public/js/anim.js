/* Moteur d'animations de Food (GSAP + Flip + SplitText).
   Toutes les fonctions sont sûres à appeler même si GSAP est absent ou si le mode « sobre » est actif :
   elles se rabattent alors sur un rendu direct ou de simples fondus. */
window.FoodAnim = (() => {
  const gsap = window.gsap;
  const Flip = window.Flip;
  const SplitText = window.SplitText;
  const ok = Boolean(gsap);

  if (ok) {
    const plugins = [Flip, SplitText, window.CustomEase].filter(Boolean);
    gsap.registerPlugin(...plugins);
    if (window.CustomEase) {
      try {
        window.CustomEase.create('food', '0.22,1,0.36,1');
        window.CustomEase.create('foodSpring', 'M0,0 C0.12,0.6 0.22,1.14 0.42,1.08 0.6,1.02 0.74,0.99 1,1');
      } catch {
        /* eases par défaut */
      }
    }
    gsap.defaults({ ease: 'power3.out', duration: 0.5 });
  }

  const EASE = window.CustomEase ? 'food' : 'expo.out';
  const SPRING = window.CustomEase ? 'foodSpring' : 'back.out(1.8)';
  const CORAL = ['#c0694a', '#e7a98c', '#f0cdb9', '#d9b48f', '#b2c49c', '#f3e9dc'];

  const isCalm = () => !ok || (window.FoodPrefs ? window.FoodPrefs.isCalm() : false);
  const finePointer = window.matchMedia ? window.matchMedia('(hover: hover) and (pointer: fine)') : { matches: false };

  let loops = [];
  let viewToken = 0;
  let lastPct = null;

  // ── Couche d'effets plein écran ─────────────────────────────────────────────
  function fxLayer() {
    let layer = document.getElementById('fx-layer');
    if (!layer) {
      layer = document.createElement('div');
      layer.id = 'fx-layer';
      layer.className = 'fx-layer';
      layer.setAttribute('aria-hidden', 'true');
      document.body.appendChild(layer);
    }
    return layer;
  }

  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  /* Gerbe de particules depuis un point (x, y) en coordonnées écran */
  function burst(x, y, { count = 14, spread = 90, colors = CORAL, size = [4, 8], gravity = 160, duration = 0.9 } = {}) {
    if (isCalm()) return;
    const layer = fxLayer();
    for (let i = 0; i < count; i += 1) {
      const p = document.createElement('div');
      const s = rand(size[0], size[1]);
      p.className = 'fx-particle';
      p.style.width = `${s}px`;
      p.style.height = `${Math.random() > 0.5 ? s : s * 0.45}px`;
      p.style.borderRadius = Math.random() > 0.4 ? '50%' : '2px';
      p.style.background = pick(colors);
      layer.appendChild(p);
      const angle = rand(0, Math.PI * 2);
      const dist = rand(spread * 0.35, spread);
      const d = duration * rand(0.75, 1.2);
      gsap.set(p, { x: x - s / 2, y: y - s / 2, rotation: rand(0, 360) });
      const tl = gsap.timeline({ onComplete: () => p.remove() });
      tl.to(p, { x: `+=${Math.cos(angle) * dist}`, duration: d, ease: 'power3.out' }, 0)
        .to(p, { y: `+=${Math.sin(angle) * dist - 20}`, duration: d * 0.55, ease: 'power3.out' }, 0)
        .to(p, { y: `+=${gravity}`, duration: d * 0.6, ease: 'power2.in' }, d * 0.45)
        .to(p, { rotation: `+=${rand(-540, 540)}`, duration: d, ease: 'none' }, 0)
        .to(p, { opacity: 0, scale: 0.3, duration: d * 0.35 }, d * 0.7);
    }
  }

  /* Pluie de confettis (liste terminée) */
  function confetti() {
    if (isCalm()) return;
    const layer = fxLayer();
    const w = window.innerWidth;
    const h = window.innerHeight;
    for (let i = 0; i < 140; i += 1) {
      const p = document.createElement('div');
      const s = rand(6, 12);
      p.className = 'fx-particle';
      p.style.width = `${s}px`;
      p.style.height = `${s * rand(0.35, 1)}px`;
      p.style.borderRadius = Math.random() > 0.6 ? '50%' : '2px';
      p.style.background = pick(CORAL);
      layer.appendChild(p);
      const fromLeft = i % 2 === 0;
      const x0 = fromLeft ? -20 : w + 20;
      const y0 = h * rand(0.55, 0.9);
      const d = rand(1.8, 3.2);
      gsap.set(p, { x: x0, y: y0, rotation: rand(0, 360) });
      const tl = gsap.timeline({ delay: rand(0, 0.35), onComplete: () => p.remove() });
      tl.to(p, { x: fromLeft ? rand(w * 0.1, w * 0.9) : rand(w * 0.1, w * 0.9), duration: d, ease: 'power2.out' }, 0)
        .to(p, { y: rand(-h * 0.1, h * 0.35), duration: d * 0.4, ease: 'power3.out' }, 0)
        .to(p, { y: h + 40, duration: d * 0.65, ease: 'power1.in' }, d * 0.38)
        .to(p, { rotation: `+=${rand(-900, 900)}`, rotationX: rand(-720, 720), duration: d, ease: 'none' }, 0)
        .to(p, { opacity: 0, duration: 0.4 }, d - 0.4);
    }
  }

  /* Message plein écran animé lettre par lettre */
  function bigMessage(text, sub) {
    if (isCalm()) return;
    const layer = fxLayer();
    const wrap = document.createElement('div');
    wrap.style.cssText = 'position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:1rem;background:radial-gradient(60% 40% at 50% 50%, color-mix(in srgb, var(--bg) 88%, transparent), transparent 75%);';
    wrap.innerHTML = `<div class="serif-title" style="font-size:clamp(2.4rem,10vw,4.6rem);color:var(--text);text-shadow:0 10px 50px var(--accent-glow);">${text}</div>
      <div style="margin-top:0.6rem;font-weight:600;color:var(--accent);letter-spacing:0.14em;text-transform:uppercase;font-size:0.8rem;">${sub || ''}</div>`;
    layer.appendChild(wrap);
    const title = wrap.firstElementChild;
    const subEl = wrap.lastElementChild;
    let chars = [title];
    let split = null;
    if (SplitText) {
      split = new SplitText(title, { type: 'chars' });
      chars = split.chars;
    }
    const tl = gsap.timeline({ onComplete: () => wrap.remove() });
    tl.from(chars, { yPercent: 120, rotationX: -90, opacity: 0, scale: 0.6, stagger: 0.035, duration: 0.8, ease: 'back.out(2)', transformOrigin: '50% 100%' })
      .from(subEl, { opacity: 0, y: 14, letterSpacing: '0.5em', duration: 0.6 }, '-=0.4')
      .to(chars, { y: -30, opacity: 0, stagger: 0.02, duration: 0.45, ease: 'power2.in' }, '+=1.1')
      .to(subEl, { opacity: 0, duration: 0.3 }, '<');
  }

  // ── Halo d'arrière-plan qui respire ─────────────────────────────────────────
  let haloTl = null;
  function startHalo() {
    if (!ok) return;
    const a = document.querySelector('.halo-a');
    const b = document.querySelector('.halo-b');
    if (!a || !b) return;
    if (haloTl) haloTl.kill();
    gsap.set([a, b], { clearProps: 'transform,opacity' });
    if (isCalm()) return;
    haloTl = gsap.timeline({ repeat: -1, yoyo: true, defaults: { ease: 'sine.inOut' } });
    haloTl
      .to(a, { scale: 1.18, xPercent: 6, yPercent: 8, opacity: 0.75, duration: 7 }, 0)
      .to(b, { scale: 1.3, xPercent: -14, yPercent: 12, opacity: 1, duration: 9 }, 0);
  }

  function flareHalo() {
    if (isCalm()) return;
    const a = document.querySelector('.halo-a');
    if (!a) return;
    gsap.fromTo(a, { filter: 'blur(70px) brightness(1)' }, { filter: 'blur(60px) brightness(2.2)', duration: 0.5, yoyo: true, repeat: 1, ease: 'sine.inOut' });
  }

  // ── Barre du haut : bordure au défilement + parallaxe du halo ───────────────
  function bindScroll() {
    const topbar = document.querySelector('.topbar');
    const mesh = document.querySelector('.bg-mesh');
    let ticking = false;
    window.addEventListener(
      'scroll',
      () => {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(() => {
          const y = window.scrollY;
          if (topbar) topbar.classList.toggle('scrolled', y > 4);
          if (mesh && ok && !isCalm()) gsap.set(mesh, { y: -Math.min(y * 0.35, 220) });
          ticking = false;
        });
      },
      { passive: true }
    );
  }

  // ── Onde au clic sur les boutons ────────────────────────────────────────────
  function bindRipples() {
    document.addEventListener(
      'pointerdown',
      (e) => {
        const btn = e.target.closest('.btn');
        if (!btn || btn.disabled || isCalm()) return;
        const r = btn.getBoundingClientRect();
        const size = Math.max(r.width, r.height) * 2.4;
        const dot = document.createElement('span');
        dot.className = 'ripple';
        dot.style.width = dot.style.height = `${size}px`;
        dot.style.left = `${e.clientX - r.left - size / 2}px`;
        dot.style.top = `${e.clientY - r.top - size / 2}px`;
        btn.appendChild(dot);
        gsap.fromTo(dot, { scale: 0, opacity: 0.32 }, { scale: 1, opacity: 0, duration: 0.7, ease: 'power2.out', onComplete: () => dot.remove() });
        gsap.fromTo(btn, { scale: 0.96 }, { scale: 1, duration: 0.5, ease: 'elastic.out(1.2, 0.45)' });
      },
      { passive: true }
    );
  }

  // ── Indicateur de navigation qui glisse ─────────────────────────────────────
  function moveNavIndicator(instant = false) {
    document.querySelectorAll('.desktop-nav, .mobile-nav').forEach((nav) => {
      const ind = nav.querySelector('.nav-indicator');
      const active = nav.querySelector('[data-view].active');
      if (!ind || !active || active.offsetParent === null) return;
      const props = { x: active.offsetLeft, width: active.offsetWidth };
      if (!ok) {
        ind.style.transform = `translateX(${props.x}px)`;
        ind.style.width = `${props.width}px`;
        return;
      }
      const first = !ind.dataset.placed;
      ind.dataset.placed = '1';
      if (instant || first || isCalm()) {
        gsap.set(ind, props);
        return;
      }
      const currentX = gsap.getProperty(ind, 'x');
      const currentW = gsap.getProperty(ind, 'width');
      const left = Math.min(currentX, props.x);
      const right = Math.max(currentX + currentW, props.x + props.width);
      gsap.timeline()
        .to(ind, { x: left, width: right - left, duration: 0.18, ease: 'power2.in' })
        .to(ind, { x: props.x, width: props.width, duration: 0.55, ease: 'elastic.out(1, 0.6)' });
      const ico = active.querySelector('.svg-ico');
      if (ico) {
        gsap.fromTo(ico, { y: 0, scale: 1, rotation: 0 }, { keyframes: [{ y: -7, scale: 1.25, rotation: -10, duration: 0.18, ease: 'power2.out' }, { y: 0, scale: 1, rotation: 0, duration: 0.6, ease: 'elastic.out(1.1, 0.4)' }] });
      }
    });
  }

  function bounceNav(view) {
    if (isCalm()) return;
    document.querySelectorAll(`[data-view="${view}"]`).forEach((btn) => {
      if (btn.offsetParent === null) return;
      const ico = btn.querySelector('.svg-ico');
      gsap.fromTo(ico || btn, { scale: 1 }, { keyframes: [{ scale: 1.45, rotation: 12, duration: 0.14 }, { scale: 1, rotation: 0, duration: 0.7, ease: 'elastic.out(1.2, 0.35)' }] });
    });
  }

  /* Points corail qui volent d'un élément vers l'onglet Courses */
  function flyToCart(fromEl, count = 9) {
    if (isCalm() || !fromEl) return;
    const target = Array.from(document.querySelectorAll('[data-view="shopping"]')).find((b) => b.offsetParent !== null);
    if (!target) return;
    const a = fromEl.getBoundingClientRect();
    const b = target.getBoundingClientRect();
    const layer = fxLayer();
    const tx = b.left + b.width / 2;
    const ty = b.top + b.height / 2;
    for (let i = 0; i < count; i += 1) {
      const p = document.createElement('div');
      const s = rand(7, 12);
      p.className = 'fx-particle';
      p.style.cssText += `width:${s}px;height:${s}px;border-radius:50%;background:${pick(CORAL)};box-shadow:0 0 12px var(--accent-glow);`;
      layer.appendChild(p);
      const sx = rand(a.left, a.right);
      const sy = rand(a.top, a.bottom);
      gsap.set(p, { x: sx, y: sy });
      const d = rand(0.7, 1.05);
      const delay = i * 0.045;
      gsap.timeline({ delay, onComplete: () => p.remove() })
        .to(p, { x: tx - s / 2, duration: d, ease: 'power1.inOut' }, 0)
        .to(p, { y: Math.min(sy, ty) - rand(80, 180), duration: d * 0.45, ease: 'power2.out' }, 0)
        .to(p, { y: ty - s / 2, duration: d * 0.55, ease: 'power2.in' }, d * 0.45)
        .to(p, { scale: 0.4, opacity: 0.2, duration: 0.2 }, d - 0.15);
    }
    gsap.delayedCall(0.95, () => {
      bounceNav('shopping');
      burst(tx, ty, { count: 12, spread: 46, gravity: 40, duration: 0.6 });
    });
  }

  // ── Entrées de vue ──────────────────────────────────────────────────────────
  function killLoops() {
    loops.forEach((t) => t.kill());
    loops = [];
  }

  function splitTitle(h1) {
    if (!h1 || !SplitText) return { targets: [h1].filter(Boolean), revert: () => {} };
    const split = new SplitText(h1, { type: 'words,chars', wordsClass: 'split-word' });
    split.words.forEach((w) => {
      w.style.display = 'inline-block';
      w.style.overflow = 'hidden';
      w.style.paddingBottom = '0.08em';
      w.style.marginBottom = '-0.08em';
    });
    return { targets: split.chars, revert: () => split.revert() };
  }

  function entranceTargets(container) {
    return Array.from(container.children).filter((el) => !el.classList.contains('view-header'));
  }

  function enterView(container, dir = 1) {
    if (!ok) return;
    if (isCalm()) {
      gsap.fromTo(container, { opacity: 0 }, { opacity: 1, duration: 0.2, ease: 'none', clearProps: 'opacity' });
      return;
    }
    const header = container.querySelector('.view-header');
    const h1 = header?.querySelector('h1');
    const eyebrow = header?.querySelector('.eyebrow');
    const actions = header ? Array.from(header.children).filter((c) => !c.contains(h1)) : [];
    const split = splitTitle(h1);
    const blocks = entranceTargets(container);
    const innerCards = container.querySelectorAll('.recipe-card, .settings-grid > section, .aisle-card, .stat-tile, .home-grid > section, .list-card');
    const rows = container.querySelectorAll('.swipe-wrap');

    const tl = gsap.timeline({
      onComplete: () => {
        split.revert();
        gsap.set([...blocks, ...innerCards, ...rows, ...actions], { clearProps: 'transform,opacity,filter' });
      },
    });
    gsap.set(container, { opacity: 1, clearProps: 'transform' });
    if (eyebrow) tl.from(eyebrow, { opacity: 0, x: -24 * dir, letterSpacing: '0.5em', duration: 0.6, ease: EASE }, 0);
    tl.from(split.targets, { yPercent: 115, rotationX: -80, opacity: 0, transformOrigin: '50% 100%', stagger: 0.018, duration: 0.75, ease: 'back.out(1.7)' }, 0.04);
    if (actions.length) tl.from(actions, { opacity: 0, scale: 0.7, y: 10, stagger: 0.06, duration: 0.55, ease: SPRING }, 0.15);

    const cardsInBlocks = new Set(Array.from(innerCards));
    const topBlocks = blocks.filter((b) => !b.querySelector('.recipe-card, .settings-grid > section, .stat-tile, .home-grid > section, .list-card') && !cardsInBlocks.has(b));
    tl.from(topBlocks, { opacity: 0, y: 46, x: 30 * dir, scale: 0.94, filter: 'blur(8px)', stagger: 0.07, duration: 0.75, ease: EASE }, 0.1);
    if (innerCards.length) {
      tl.from(innerCards, { opacity: 0, y: 70, rotationX: -28, scale: 0.9, transformPerspective: 900, transformOrigin: '50% 0%', stagger: { each: 0.06, from: 'start' }, duration: 0.85, ease: EASE }, 0.16);
    }
    if (rows.length) {
      tl.from(rows, { opacity: 0, x: -36 * dir, stagger: 0.025, duration: 0.55, ease: EASE }, 0.28);
    }
  }

  /* Change de vue : sortie rapide de l'ancienne, rendu, entrée en cascade */
  function swapView(container, render, dir = 1) {
    const token = ++viewToken;
    killLoops();
    if (!ok || isCalm() || !container.children.length) {
      render();
      enterView(container, dir);
      return;
    }
    gsap.killTweensOf(container);
    gsap.to(container, {
      opacity: 0,
      x: -40 * dir,
      scale: 0.985,
      filter: 'blur(6px)',
      duration: 0.2,
      ease: 'power2.in',
      onComplete: () => {
        if (token !== viewToken) return;
        gsap.set(container, { x: 0, scale: 1, filter: 'none' });
        render();
        window.scrollTo({ top: 0 });
        enterView(container, dir);
      },
    });
  }

  // ── Rendu avec Flip (réorganisations, apparitions) ──────────────────────────
  /* hints : { addedFromInput, checkedId, remoteIds:Set, remoteSource, celebrate } */
  function flipRender(container, render, hints = {}) {
    if (!ok || !Flip || isCalm()) {
      render();
      return;
    }
    const before = Array.from(container.querySelectorAll('[data-flip-id]'));
    if (!before.length) {
      render();
      return;
    }
    const inputEl = container.querySelector('#qa-name');
    const inputRect = inputEl ? inputEl.getBoundingClientRect() : null;
    const state = Flip.getState(before);
    render();
    const after = container.querySelectorAll('[data-flip-id]');
    Flip.from(state, {
      targets: after,
      duration: 0.7,
      ease: 'power3.inOut',
      nested: true,
      prune: true,
      onEnter: (els) => {
        els.forEach((el, i) => {
          const isRow = el.classList.contains('swipe-wrap');
          const id = el.dataset.itemId ? Number(el.dataset.itemId) : null;
          if (isRow && hints.remoteIds && id !== null && hints.remoteIds.has(id)) {
            remoteArrival(el, i);
          } else if (isRow && hints.addedFromInput && inputRect) {
            const r = el.getBoundingClientRect();
            gsap.from(el, { y: inputRect.top - r.top, x: inputRect.left - r.left, scale: 0.7, opacity: 0, duration: 0.9, ease: 'back.out(1.5)', delay: i * 0.05, clearProps: 'transform,opacity' });
            gsap.delayedCall(0.55, () => {
              const rr = el.getBoundingClientRect();
              burst(rr.left + 22, rr.top + rr.height / 2, { count: 10, spread: 50, gravity: 50 });
            });
          } else {
            gsap.from(el, { opacity: 0, scale: 0.85, y: 24, duration: 0.6, ease: SPRING, delay: i * 0.04, clearProps: 'transform,opacity' });
          }
        });
        return null;
      },
    });
  }

  /* Arrivée d'un article ajouté par l'IA / un autre appareil */
  function remoteArrival(wrap, i = 0) {
    if (isCalm()) return;
    const row = wrap.querySelector('.shopping-row') || wrap;
    const glow = document.createElement('div');
    glow.className = 'ai-glow';
    row.appendChild(glow);
    const badge = row.querySelector('.provenance-badge');
    const delay = 0.15 + i * 0.12;
    const tl = gsap.timeline({ delay, onComplete: () => glow.remove() });
    tl.from(wrap, { opacity: 0, x: 120, rotation: 4, scale: 0.9, duration: 0.8, ease: 'back.out(1.4)', clearProps: 'transform,opacity' }, 0)
      .fromTo(glow, { opacity: 0 }, { opacity: 1, duration: 0.3 }, 0.2)
      .to(glow, { opacity: 0.35, duration: 0.6, yoyo: true, repeat: 3, ease: 'sine.inOut' }, 0.5)
      .to(glow, { opacity: 0, duration: 0.6 }, '>');
    if (badge) {
      tl.from(badge, { scale: 0, opacity: 0, transformOrigin: '0% 50%', duration: 0.6, ease: 'elastic.out(1.1, 0.45)' }, 0.45);
      const ico = badge.querySelector('.svg-ico');
      if (ico) tl.fromTo(ico, { rotation: 0 }, { rotation: 360, duration: 1.1, ease: 'power3.inOut' }, 0.5);
    }
    tl.call(() => {
      const r = row.getBoundingClientRect();
      burst(r.left + 40, r.top + r.height / 2, { count: 16, spread: 70, gravity: 60, colors: ['#c0694a', '#f0cdb9', '#f9f3eb'] });
    }, null, 0.55);
  }

  /* Animation après rendu de la vue Courses */
  function afterShoppingRender(container, hints = {}) {
    killLoops();
    progress(container);
    emptyLoop(container);
    if (!ok || isCalm()) return;
    if (hints.checkedId != null) {
      const wrap = container.querySelector(`[data-item-id="${hints.checkedId}"]`);
      const row = wrap?.querySelector('.shopping-row');
      if (row) checkEffect(row, row.classList.contains('checked'));
    }
    if (hints.celebrate) {
      gsap.delayedCall(0.35, () => {
        confetti();
        bigMessage('Liste terminée !', 'Tout est dans le panier');
        flareHalo();
      });
    }
  }

  function checkEffect(row, checked) {
    const strike = row.querySelector('.strike');
    const circle = row.querySelector('.check-circle');
    const name = row.querySelector('.item-name');
    if (checked) {
      if (strike) gsap.fromTo(strike, { scaleX: 0 }, { scaleX: 1, duration: 0.45, ease: 'power2.inOut', delay: 0.05 });
      if (circle) {
        gsap.fromTo(circle, { scale: 0.4, rotation: -90 }, { scale: 1, rotation: 0, duration: 0.7, ease: 'elastic.out(1.2, 0.4)' });
        const svg = circle.querySelector('svg path');
        if (svg && svg.getTotalLength) {
          const len = svg.getTotalLength();
          gsap.fromTo(svg, { strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, duration: 0.35, delay: 0.1, ease: 'power2.out' });
        }
        const r = circle.getBoundingClientRect();
        burst(r.left + r.width / 2, r.top + r.height / 2, { count: 12, spread: 44, gravity: 30, size: [3, 6], duration: 0.65 });
      }
      if (name) gsap.fromTo(name, { x: 0 }, { keyframes: [{ x: 6, duration: 0.12 }, { x: 0, duration: 0.5, ease: 'elastic.out(1, 0.4)' }] });
    } else {
      if (strike) gsap.fromTo(strike, { scaleX: 1, transformOrigin: 'right center' }, { scaleX: 0, duration: 0.35, ease: 'power2.inOut' });
      if (circle) gsap.fromTo(circle, { scale: 1.3 }, { scale: 1, duration: 0.6, ease: 'elastic.out(1, 0.4)' });
    }
  }

  function progress(container) {
    const fill = container.querySelector('.progress-fill');
    const label = container.querySelector('.progress-pct');
    if (!fill) {
      lastPct = null;
      return;
    }
    const pct = Number(fill.dataset.pct) || 0;
    const from = lastPct == null ? 0 : lastPct;
    lastPct = pct;
    if (!ok || isCalm() || from === pct) {
      fill.style.width = `${pct}%`;
      if (label) label.textContent = `${pct}%`;
      return;
    }
    fill.style.width = `${from}%`;
    gsap.to(fill, { width: `${pct}%`, duration: 1, ease: 'elastic.out(1, 0.7)' });
    if (label) {
      const obj = { v: from };
      gsap.to(obj, { v: pct, duration: 0.9, ease: 'power2.out', onUpdate: () => { label.textContent = `${Math.round(obj.v)}%`; } });
      gsap.fromTo(label, { scale: 1.35 }, { scale: 1, duration: 0.6, ease: 'elastic.out(1, 0.45)' });
    }
  }

  /* Accueil : chiffres qui défilent, jours du calendrier en cascade, jauge de la prochaine liste */
  function afterHomeRender(container, { entering = false } = {}) {
    killLoops();
    emptyLoop(container);
    if (!ok || isCalm() || !entering) return;
    container.querySelectorAll('.stat-v').forEach((el, i) => {
      const target = Number(el.textContent) || 0;
      if (!target) return;
      const obj = { v: 0 };
      el.textContent = '0';
      gsap.to(obj, { v: target, duration: 1.1, delay: 0.25 + i * 0.08, ease: 'power3.out', onUpdate: () => { el.textContent = String(Math.round(obj.v)); } });
    });
    const cells = container.querySelectorAll('.cal-days .cal-cell:not(.cal-pad)');
    if (cells.length) {
      gsap.from(cells, { opacity: 0, scale: 0.6, y: 10, duration: 0.45, ease: 'back.out(1.8)', stagger: { each: 0.012, from: 'start' }, delay: 0.3, clearProps: 'transform,opacity' });
    }
    const dots = container.querySelectorAll('.cal-dot');
    if (dots.length) gsap.from(dots, { scale: 0, duration: 0.6, ease: 'elastic.out(1.2, 0.45)', stagger: 0.05, delay: 0.75, clearProps: 'transform' });
    const fill = container.querySelector('.next-card .progress-fill');
    if (fill) {
      const pct = Number(fill.dataset.pct) || 0;
      gsap.fromTo(fill, { width: '0%' }, { width: `${pct}%`, duration: 1.2, delay: 0.45, ease: 'elastic.out(1, 0.7)' });
    }
    const rel = container.querySelector('.next-rel');
    if (rel) gsap.from(rel, { opacity: 0, x: -30, skewX: -12, duration: 0.8, delay: 0.2, ease: 'expo.out', clearProps: 'transform,opacity' });
  }

  function emptyLoop(container) {
    if (!ok || isCalm()) return;
    container.querySelectorAll('.empty-icon-wrap').forEach((wrap) => {
      loops.push(gsap.to(wrap, { y: -8, rotation: -4, duration: 1.8, yoyo: true, repeat: -1, ease: 'sine.inOut' }));
      const ico = wrap.querySelector('.svg-ico');
      if (ico) loops.push(gsap.to(ico, { rotation: 8, duration: 1.2, yoyo: true, repeat: -1, ease: 'sine.inOut', delay: 0.3 }));
    });
  }

  /* Effets « vivants » génériques après chaque rendu (inclinaison 3D des cartes) */
  function decorate(container) {
    if (!ok || isCalm() || !finePointer.matches) return;
    container.querySelectorAll('.recipe-card').forEach((card) => {
      if (card.dataset.tilt) return;
      card.dataset.tilt = '1';
      const img = card.querySelector('.recipe-cover img, .recipe-cover-fallback');
      const qx = gsap.quickTo(card, 'rotationY', { duration: 0.6, ease: 'power3.out' });
      const qy = gsap.quickTo(card, 'rotationX', { duration: 0.6, ease: 'power3.out' });
      const qix = img ? gsap.quickTo(img, 'x', { duration: 0.8, ease: 'power3.out' }) : null;
      const qiy = img ? gsap.quickTo(img, 'y', { duration: 0.8, ease: 'power3.out' }) : null;
      gsap.set(card, { transformPerspective: 900 });
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        qx(px * 10);
        qy(-py * 8);
        if (qix) {
          qix(-px * 14);
          qiy(-py * 10);
        }
      });
      card.addEventListener('pointerleave', () => {
        qx(0);
        qy(0);
        if (qix) {
          qix(0);
          qiy(0);
        }
      });
    });
  }

  // ── Sortie d'une ligne (suppression) ────────────────────────────────────────
  function removeRow(wrap, { direction = 1, fromSwipe = false } = {}) {
    return new Promise((resolve) => {
      if (!wrap) return resolve();
      if (!ok || isCalm()) {
        if (ok) gsap.to(wrap, { opacity: 0, duration: 0.15, onComplete: resolve });
        else resolve();
        return;
      }
      const row = wrap.querySelector('.shopping-row');
      const r = wrap.getBoundingClientRect();
      const tl = gsap.timeline({ onComplete: resolve });
      if (!fromSwipe && row) {
        tl.to(row, { x: 70 * direction, opacity: 0, rotation: 3 * direction, scale: 0.92, duration: 0.3, ease: 'power2.in' });
      } else if (row) {
        tl.to(row, { x: direction * (r.width + 40), duration: 0.25, ease: 'power2.in' });
      }
      tl.to(wrap, { height: 0, opacity: 0, marginTop: 0, marginBottom: 0, duration: 0.3, ease: 'power3.inOut' }, '-=0.05');
      tl.call(() => burst(direction > 0 ? r.right - 26 : r.left + 30, r.top + r.height / 2, { count: 14, spread: 55, colors: ['#b5483b', '#ec9a8c', '#f3c9bf'], gravity: 80 }), null, 0.15);
    });
  }

  // ── Swipe sur les articles ──────────────────────────────────────────────────
  const CHECK_RATIO = 0.35;
  const DELETE_RATIO = 0.6;

  function attachSwipe(wrap, { onRight, onLeft }) {
    const row = wrap.querySelector('.shopping-row');
    const bg = wrap.querySelector('.swipe-bg');
    if (!row || !bg) return;
    let startX = 0;
    let startY = 0;
    let dx = 0;
    let mode = null; // null | 'swipe' | 'scroll'
    let armed = false;
    let width = 0;
    let pid = null;

    const setX = (x) => {
      if (ok) gsap.set(row, { x });
      else row.style.transform = `translateX(${x}px)`;
    };

    function reset(animated = true) {
      bg.classList.remove('armed');
      if (ok && animated) {
        gsap.to(row, { x: 0, duration: isCalm() ? 0.2 : 0.75, ease: isCalm() ? 'power2.out' : 'elastic.out(1, 0.45)' });
        gsap.to(bg, { opacity: 0, duration: 0.3 });
      } else {
        setX(0);
        bg.style.opacity = '0';
      }
    }

    row.addEventListener('pointerdown', (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      startX = e.clientX;
      startY = e.clientY;
      dx = 0;
      mode = null;
      armed = false;
      width = wrap.offsetWidth;
      pid = e.pointerId;
      if (ok) gsap.killTweensOf(row);
    });

    row.addEventListener('pointermove', (e) => {
      if (pid !== e.pointerId) return;
      const mx = e.clientX - startX;
      const my = e.clientY - startY;
      if (!mode) {
        if (Math.abs(mx) > 10 && Math.abs(mx) > Math.abs(my) * 1.2) {
          mode = 'swipe';
          try { row.setPointerCapture(e.pointerId); } catch { /* ignore */ }
        } else if (Math.abs(my) > 10) {
          mode = 'scroll';
          pid = null;
          return;
        } else {
          return;
        }
      }
      if (mode !== 'swipe') return;
      e.preventDefault();
      dx = mx;
      const limit = width * 0.95;
      const eased = Math.abs(dx) > limit ? Math.sign(dx) * (limit + (Math.abs(dx) - limit) * 0.25) : dx;
      setX(eased);
      const dirClass = dx > 0 ? 'right' : 'left';
      bg.classList.toggle('right', dx > 0);
      bg.classList.toggle('left', dx < 0);
      bg.style.opacity = String(Math.min(1, Math.abs(dx) / 50));
      const nowArmed = Math.abs(dx) > width * (dirClass === 'right' ? CHECK_RATIO : DELETE_RATIO);
      if (nowArmed !== armed) {
        armed = nowArmed;
        bg.classList.toggle('armed', armed);
        const ico = bg.querySelector(dirClass === 'right' ? '.sb-check' : '.sb-del');
        if (ok && ico && !isCalm()) gsap.fromTo(ico, { scale: armed ? 0.6 : 1.2 }, { scale: 1, duration: 0.5, ease: 'elastic.out(1.2, 0.4)' });
      }
    });

    const end = (e) => {
      if (pid !== e.pointerId) return;
      pid = null;
      if (mode !== 'swipe') return;
      wrap.dataset.swiped = '1';
      setTimeout(() => { delete wrap.dataset.swiped; }, 60);
      if (armed && dx > 0) {
        reset(true);
        onRight && onRight();
      } else if (armed && dx < 0) {
        bg.classList.add('armed');
        removeRow(wrap, { direction: -1, fromSwipe: true }).then(() => onLeft && onLeft());
      } else {
        reset(true);
      }
      mode = null;
    };
    row.addEventListener('pointerup', end);
    row.addEventListener('pointercancel', (e) => {
      if (pid !== e.pointerId) return;
      pid = null;
      mode = null;
      reset(true);
    });
  }

  // ── Modales ─────────────────────────────────────────────────────────────────
  let modalOrigin = null;

  function modalIn(root, panel, origin) {
    modalOrigin = origin || null;
    if (!ok) return;
    gsap.killTweensOf([root, panel]);
    if (isCalm()) {
      gsap.fromTo(root, { opacity: 0 }, { opacity: 1, duration: 0.15 });
      return;
    }
    gsap.fromTo(root, { opacity: 0, backdropFilter: 'blur(0px)' }, { opacity: 1, backdropFilter: 'blur(6px)', duration: 0.35, ease: 'power2.out' });
    const pr = panel.getBoundingClientRect();
    const o = origin && origin.isConnected ? origin.getBoundingClientRect() : null;
    const tl = gsap.timeline();
    if (o && o.width > 0) {
      // L'élément d'origine (carte de recette) « devient » la modale
      const sx = o.width / pr.width;
      const sy = o.height / pr.height;
      tl.fromTo(panel,
        { x: o.left - pr.left, y: o.top - pr.top, scaleX: sx, scaleY: sy, transformOrigin: '0 0', borderRadius: 40, opacity: 0.4 },
        { x: 0, y: 0, scaleX: 1, scaleY: 1, borderRadius: window.innerWidth >= 640 ? 26 : '26px 26px 0 0', opacity: 1, duration: 0.7, ease: 'expo.out', clearProps: 'transform,transformOrigin' });
      gsap.to(origin, { opacity: 0.25, scale: 0.97, duration: 0.3 });
    } else {
      tl.fromTo(panel, { y: Math.min(window.innerHeight * 0.6, 420), scale: 0.96, opacity: 0.5 }, { y: 0, scale: 1, opacity: 1, duration: 0.75, ease: 'expo.out', clearProps: 'transform' });
    }
    const kids = panel.querySelectorAll('.modal-header, .modal-panel > div:not(.picker-grid), .detail-ing-row, .detail-step-item, .form-stack > *, .picker-tab, .ing-card');
    tl.from(kids, { opacity: 0, y: 22, stagger: 0.025, duration: 0.5, ease: EASE, clearProps: 'transform,opacity' }, 0.18);
    const title = panel.querySelector('.modal-header h2');
    if (title && SplitText) {
      const split = new SplitText(title, { type: 'words' });
      tl.from(split.words, { yPercent: 80, opacity: 0, rotationX: -60, stagger: 0.05, duration: 0.6, ease: 'back.out(1.8)', onComplete: () => split.revert() }, 0.2);
    }
  }

  function modalOut(root, panel, done) {
    const origin = modalOrigin;
    modalOrigin = null;
    if (!ok || !panel) return done();
    gsap.killTweensOf([root, panel]);
    if (origin && origin.isConnected) gsap.to(origin, { opacity: 1, scale: 1, duration: 0.5, ease: 'back.out(1.6)', clearProps: 'transform,opacity' });
    if (isCalm()) {
      gsap.to(root, { opacity: 0, duration: 0.12, onComplete: done });
      return;
    }
    gsap.to(panel, { y: Math.min(window.innerHeight * 0.4, 260), scale: 0.94, opacity: 0, duration: 0.3, ease: 'power3.in' });
    gsap.to(root, { opacity: 0, duration: 0.3, delay: 0.05, ease: 'power2.in', onComplete: done });
  }

  // ── Toasts ──────────────────────────────────────────────────────────────────
  function toastIn(el) {
    if (!ok) return;
    if (isCalm()) {
      gsap.from(el, { opacity: 0, duration: 0.15 });
      return;
    }
    gsap.from(el, { y: -40, scale: 0.85, opacity: 0, rotationX: -50, transformPerspective: 600, duration: 0.7, ease: 'elastic.out(1, 0.6)' });
  }

  function toastOut(el, done) {
    if (!ok) return done();
    gsap.to(el, { y: -16, opacity: 0, scale: 0.9, height: 0, paddingTop: 0, paddingBottom: 0, marginTop: 0, duration: isCalm() ? 0.12 : 0.35, ease: 'power2.in', onComplete: done });
  }

  // ── Écran de connexion ──────────────────────────────────────────────────────
  function enterAuth() {
    if (!ok || isCalm()) return;
    const card = document.querySelector('.auth-card');
    if (!card) return;
    const mark = card.querySelector('.brand-mark');
    const title = card.querySelector('.auth-brand .brand-title');
    const split = splitTitle(title);
    gsap.timeline({ onComplete: () => split.revert() })
      .from(card, { y: 60, opacity: 0, scale: 0.94, rotationX: -12, transformPerspective: 900, duration: 0.9, ease: EASE, clearProps: 'transform,opacity' })
      .from(mark, { scale: 0, rotation: -180, duration: 0.9, ease: 'elastic.out(1, 0.5)' }, 0.15)
      .from(split.targets, { yPercent: 110, opacity: 0, stagger: 0.05, duration: 0.6, ease: 'back.out(2)' }, 0.3)
      .from(card.querySelectorAll('.auth-brand p, .auth-tabs, form:not(.hidden) > *, .auth-footer'), { opacity: 0, y: 18, stagger: 0.05, duration: 0.5, ease: EASE, clearProps: 'transform,opacity' }, 0.4);
  }

  function swapAuthForm(form) {
    if (!ok || isCalm() || !form) return;
    gsap.from(form.children, { opacity: 0, x: 20, stagger: 0.05, duration: 0.45, ease: EASE, clearProps: 'transform,opacity' });
  }

  // ── Contrôles segmentés (réglages) ──────────────────────────────────────────
  function placeSegThumbs(container, animated = false) {
    container.querySelectorAll('.segmented').forEach((seg) => {
      let thumb = seg.querySelector('.seg-thumb');
      if (!thumb) {
        thumb = document.createElement('span');
        thumb.className = 'seg-thumb';
        seg.prepend(thumb);
      }
      const active = seg.querySelector('button.active');
      if (!active) return;
      const props = { x: active.offsetLeft - 3, width: active.offsetWidth };
      if (ok && animated && !isCalm()) gsap.to(thumb, { ...props, duration: 0.55, ease: 'elastic.out(1, 0.65)' });
      else if (ok) gsap.set(thumb, props);
      else {
        thumb.style.transform = `translateX(${props.x}px)`;
        thumb.style.width = `${props.width}px`;
      }
      thumb.style.left = '3px';
    });
  }

  /* Bascule de thème : révélation circulaire depuis le point cliqué (View Transitions API) */
  function themeTransition(apply, event) {
    if (!document.startViewTransition || isCalm()) {
      apply();
      return;
    }
    const x = event?.clientX ?? window.innerWidth / 2;
    const y = event?.clientY ?? window.innerHeight / 2;
    const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    const vt = document.startViewTransition(() => apply());
    vt.ready
      .then(() => {
        document.documentElement.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
          { duration: 700, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', pseudoElement: '::view-transition-new(root)' }
        );
      })
      .catch(() => {});
  }

  // ── Sélecteur d'ingrédients et barre d'ajout ────────────────────────────────
  function pop(el) {
    if (!ok || isCalm() || !el) return;
    gsap.fromTo(el, { scale: 0.88 }, { scale: 1, duration: 0.5, ease: 'elastic.out(1.2, 0.45)', clearProps: 'transform' });
  }

  function staggerIn(els) {
    const list = Array.from(els || []);
    if (!ok || !list.length) return;
    if (isCalm()) {
      gsap.fromTo(list, { opacity: 0 }, { opacity: 1, duration: 0.15, clearProps: 'opacity' });
      return;
    }
    gsap.fromTo(list,
      { opacity: 0, y: 18, scale: 0.86, rotationX: -35, transformPerspective: 600 },
      { opacity: 1, y: 0, scale: 1, rotationX: 0, duration: 0.5, ease: 'back.out(1.6)', stagger: { each: 0.018, grid: 'auto', from: 'start' }, clearProps: 'transform,opacity' });
  }

  function selectCard(card, nextBtn) {
    if (!ok || isCalm() || !card) return;
    const emoji = card.querySelector('.ing-emoji');
    gsap.fromTo(card, { scale: 0.9 }, { scale: 1, duration: 0.6, ease: 'elastic.out(1.2, 0.4)', clearProps: 'transform' });
    if (emoji) gsap.fromTo(emoji, { rotation: -25, scale: 1.5 }, { rotation: 0, scale: 1, duration: 0.7, ease: 'elastic.out(1.1, 0.35)' });
    const r = card.getBoundingClientRect();
    burst(r.left + r.width / 2, r.top + r.height / 2, { count: 10, spread: 48, gravity: 30, size: [3, 6], duration: 0.6 });
    if (nextBtn) gsap.fromTo(nextBtn, { x: 0 }, { keyframes: [{ x: 6, duration: 0.12 }, { x: 0, duration: 0.5, ease: 'elastic.out(1, 0.35)' }] });
  }

  /* Une étiquette « 🍅 Tomates » vole de la carte choisie jusqu'au champ de saisie */
  function flyIntoInput(fromRect, input, label, done) {
    const finish = () => { if (typeof done === 'function') done(); };
    if (!ok || isCalm() || !fromRect || !input) {
      if (input) pop(input);
      finish();
      return;
    }
    input.scrollIntoView({ block: 'center', behavior: 'auto' });
    const to = input.getBoundingClientRect();
    const ghost = document.createElement('div');
    ghost.textContent = label;
    ghost.style.cssText = 'position:fixed;left:0;top:0;z-index:95;padding:0.55rem 0.9rem;border-radius:12px;background:var(--accent);color:var(--on-accent);font-weight:650;font-size:0.95rem;white-space:nowrap;box-shadow:0 14px 40px -10px var(--accent-glow);pointer-events:none;';
    document.body.appendChild(ghost);
    const gw = ghost.offsetWidth;
    const gh = ghost.offsetHeight;
    const sx = fromRect.left + fromRect.width / 2 - gw / 2;
    const sy = fromRect.top + fromRect.height / 2 - gh / 2;
    const tx = to.left + 14;
    const ty = to.top + to.height / 2 - gh / 2;
    gsap.set(ghost, { x: sx, y: sy, scale: 0.6, opacity: 0 });
    gsap.timeline({ onComplete: () => { ghost.remove(); finish(); } })
      .to(ghost, { opacity: 1, scale: 1.1, duration: 0.18, ease: 'power2.out' })
      .to(ghost, { x: tx, duration: 0.7, ease: 'power2.inOut' }, 0.12)
      .to(ghost, { y: Math.min(sy, ty) - 90, duration: 0.32, ease: 'power2.out' }, 0.12)
      .to(ghost, { y: ty, duration: 0.38, ease: 'power2.in' }, 0.44)
      .to(ghost, { scale: 0.9, opacity: 0, duration: 0.18 }, 0.72)
      .call(() => {
        const r = input.getBoundingClientRect();
        burst(r.left + 40, r.top + r.height / 2, { count: 14, spread: 60, gravity: 40 });
        gsap.fromTo(input, { boxShadow: '0 0 0 0 rgba(192,105,74,0.55)' }, { boxShadow: '0 0 0 10px rgba(192,105,74,0)', duration: 0.8, ease: 'power2.out', clearProps: 'boxShadow' });
        pop(input);
      }, null, 0.78);
  }

  /* Diagnostic affiché dans les réglages */
  function diagnostics() {
    const parts = [];
    parts.push(ok ? `GSAP ${gsap.version}` : 'GSAP absent');
    parts.push(`Flip ${Flip ? 'oui' : 'non'}`);
    parts.push(`SplitText ${SplitText ? 'oui' : 'non'}`);
    parts.push(`mode ${document.documentElement.getAttribute('data-motion')}`);
    parts.push(`réduire-système ${window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'oui' : 'non'}`);
    parts.push(`${window.innerWidth}px`);
    if (lastTest) parts.push(`test : ${lastTest}`);
    const errs = window.__foodErrors || [];
    parts.push(errs.length ? `erreurs : ${errs.slice(-3).join(' | ')}` : 'aucune erreur');
    return parts.join(' · ');
  }

  let lastTest = '';
  /* Lance une démonstration et mesure si GSAP fait réellement bouger les éléments */
  function selfTest(btn) {
    if (!ok) {
      lastTest = 'GSAP indisponible';
      return;
    }
    const probe = document.createElement('div');
    probe.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:1px;';
    document.body.appendChild(probe);
    const tw = gsap.to(probe, { x: 100, duration: 0.6, ease: 'none' });
    const t0 = performance.now();
    let frames = 0;
    const count = () => {
      frames += 1;
      if (performance.now() - t0 < 1000) requestAnimationFrame(count);
    };
    requestAnimationFrame(count);
    setTimeout(() => {
      const x = Math.round(gsap.getProperty(probe, 'x'));
      lastTest = `${x === 100 ? 'OK' : `bloqué (x=${x})`} · ${frames} img/s · ticker ${gsap.ticker.fps ? 'actif' : '?'}`;
      tw.kill();
      probe.remove();
    }, 1100);
    const r = btn.getBoundingClientRect();
    const wasCalm = isCalm();
    if (wasCalm) {
      lastTest = 'mode sobre actif : démonstration désactivée';
      return;
    }
    burst(r.left + r.width / 2, r.top + r.height / 2, { count: 24, spread: 90 });
    confetti();
    bigMessage('Ça bouge !', 'Test des animations');
    flareHalo();
    bounceNav('settings');
  }

  function init() {
    bindScroll();
    bindRipples();
    startHalo();
    window.addEventListener('resize', () => moveNavIndicator(true));
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => moveNavIndicator(true));
  }

  function onMotionChange() {
    killLoops();
    startHalo();
    lastPct = null;
  }

  return {
    init,
    isCalm,
    moveNavIndicator,
    bounceNav,
    flyToCart,
    swapView,
    enterView,
    flipRender,
    afterShoppingRender,
    afterHomeRender,
    decorate,
    removeRow,
    attachSwipe,
    modalIn,
    modalOut,
    toastIn,
    toastOut,
    enterAuth,
    swapAuthForm,
    placeSegThumbs,
    themeTransition,
    onMotionChange,
    burst,
    confetti,
    diagnostics,
    selfTest,
    pop,
    staggerIn,
    selectCard,
    flyIntoInput,
  };
})();
