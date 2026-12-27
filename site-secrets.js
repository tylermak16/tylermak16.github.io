/* site-secrets.js
   Drop-in hidden site easter eggs and friend glossary for tylermak-hi.com and standalone games.
   - Persists unlocked friends in localStorage ("tm_secrets_v1").
   - Summons creatures via window.FRIEND.call(name) when friends.js is on the page,
     or via a bright built-in pixel sprite layer using window.FRIEND_SHEET
     (so it works on underground.html, Deepest Point, Pond, and future Modle).
   - Default view: bottom-left glossary pill showing n / 8. Unfound friends appear as
     black silhouettes named "???"; found friends show in full color and can be clicked
     to summon on command.
   - Public API:
       SiteSecrets.unlock(name, opts)
       SiteSecrets.hit(counterKey, target, name, opts)
       SiteSecrets.resetCounter(counterKey)
       SiteSecrets.has(name)
       SiteSecrets.list()
       SiteSecrets.reset()
   - Force switches (for testing):
       ?secret=<crab|orca|mercat|shark|puffer|turtle|hamster|megalodon>
       ?secrets=all
       ?secrets=reset
       ?secret_style=<minimal|toast|badge>  (default: badge)
*/
(() => {
  'use strict';

  const STORE_KEY = 'tm_secrets_v1';
  const ALL = [
    { id: 'crab', label: 'Crab', page: 'index' },
    { id: 'orca', label: 'Orca', page: 'index' },
    { id: 'mercat', label: 'Mercat', page: 'index' },
    { id: 'shark', label: 'Shark', page: 'index' },
    { id: 'puffer', label: 'Puffer', page: 'index' },
    { id: 'turtle', label: 'Turtle', page: 'index' },
    { id: 'hamster', label: 'Hamster', page: 'about' },
    { id: 'megalodon', label: 'Megalodon', page: 'underground' }
  ];
  const BY_ID = Object.fromEntries(ALL.map((s) => [s.id, s]));

  const params = new URLSearchParams(location.search);
  const forceSecret = (params.get('secret') || '').toLowerCase();
  const forceAll = params.get('secrets') === 'all';
  const forceReset = params.get('secrets') === 'reset';
  const styleParam = (params.get('secret_style') || '').toLowerCase();
  const UI_STYLE = ['minimal', 'toast', 'badge'].includes(styleParam) ? styleParam : 'badge';

  const calmMq = matchMedia('(prefers-reduced-motion: reduce)');
  const isCalm = () => calmMq.matches || document.documentElement.classList.contains('still');

  function readStore() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORE_KEY));
      if (raw && typeof raw === 'object' && raw.found && typeof raw.found === 'object') {
        if (!raw.counts || typeof raw.counts !== 'object') raw.counts = {};
        if (!raw.slides || typeof raw.slides !== 'object') raw.slides = {};
        return raw;
      }
    } catch {}
    return { found: {}, counts: {} };
  }
  function writeStore(data) {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(data)); } catch {}
  }

  if (forceReset) {
    try { localStorage.removeItem(STORE_KEY); } catch {}
  }

  let previewOnly = false;
  let tryWordFn = () => false;
  const sessionCounts = Object.create(null);

  function getFoundIds() {
    const data = readStore();
    const set = new Set(Object.keys(data.found).filter((k) => BY_ID[k]));
    if (forceAll) ALL.forEach((s) => set.add(s.id));
    if (BY_ID[forceSecret]) set.add(forceSecret);
    return [...set];
  }

  function has(id) {
    return getFoundIds().includes(id);
  }

  // ---- Styles and subtle tap cues ----
  function ensureStyles() {
    if (document.getElementById('tm-secrets-css')) return;
    const st = document.createElement('style');
    st.id = 'tm-secrets-css';
    st.textContent = `
      #tm-secret-stage{position:fixed;inset:0;pointer-events:none;z-index:45;overflow:hidden}
      #tm-secret-stage i{position:absolute;left:0;top:0;display:block;image-rendering:pixelated;background-repeat:no-repeat;filter:drop-shadow(0 2px 6px rgba(2,10,20,.45));will-change:transform}
      #tm-secret-toast{position:fixed;left:max(14px,env(safe-area-inset-left));bottom:calc(max(14px,env(safe-area-inset-bottom)) + 44px);z-index:60;display:inline-flex;align-items:center;gap:8px;padding:7px 13px;border-radius:999px;border:1px solid #ffcf7099;background:#041629ee;color:#f5fbff;font:600 13px/1.2 "Segoe UI",system-ui,sans-serif;letter-spacing:.01em;opacity:0;transform:translateY(8px);transition:opacity .25s ease,transform .25s ease;pointer-events:none}
      #tm-secret-toast.low{bottom:max(14px,env(safe-area-inset-bottom))}
      #tm-secret-toast.on{opacity:1;transform:none}
      #tm-secret-toast b{color:#ffcf70;font-weight:700}
      #tm-secret-badge{position:fixed;left:max(14px,env(safe-area-inset-left));bottom:max(14px,env(safe-area-inset-bottom));z-index:60;display:inline-flex;align-items:center;gap:7px;min-height:36px;padding:0 12px;border-radius:999px;border:1px solid #ffcf7077;background:#041629e8;color:#f5fbff;font:600 13px/1 "Segoe UI",system-ui,sans-serif;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
      #tm-secret-badge:hover{border-color:#5bf4dc;color:#5bf4dc}
      #tm-secret-badge .dot{width:7px;height:7px;border-radius:50%;background:#ffcf70;flex:none}
      #tm-secret-drawer{position:fixed;left:max(14px,env(safe-area-inset-left));bottom:calc(max(14px,env(safe-area-inset-bottom)) + 44px);z-index:61;width:min(324px,calc(100vw - 28px));padding:12px;border-radius:14px;border:1px solid #5bf4dc55;background:#041629f5;color:#f5fbff;font:13px/1.3 "Segoe UI",system-ui,sans-serif;box-shadow:0 16px 42px rgba(0,0,0,.55)}
      #tm-secret-drawer[hidden]{display:none}
      #tm-secret-drawer .hd{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;font-weight:650}
      #tm-secret-drawer .hd-left{display:flex;align-items:center;gap:8px}
      #tm-secret-drawer .hd-cnt{color:#ffcf70;font-variant-numeric:tabular-nums}
      #tm-secret-drawer .hd-x{display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;border:1px solid #a3d5e038;border-radius:50%;background:transparent;color:#c2d3e4;font:600 16px/1 "Segoe UI",system-ui,sans-serif;cursor:pointer;touch-action:manipulation}
      #tm-secret-drawer .hd-x:hover{border-color:#5bf4dc;color:#5bf4dc}
      #tm-secret-drawer .grid{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
      #tm-secret-drawer .cell{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;min-height:66px;padding:6px 4px;border-radius:10px;border:1px solid #a3d5e02e;background:#071f36;color:#9cc2cf;font:600 11px/1.1 "Segoe UI",system-ui,sans-serif;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
      #tm-secret-drawer .cell.got{border-color:#ffcf7066;color:#f5fbff}
      #tm-secret-drawer .cell.got:hover{border-color:#5bf4dc;background:#0b2c49}
      #tm-secret-drawer .cell.locked{cursor:default;color:#7da0b2}
      #tm-secret-drawer .spr-box{display:flex;align-items:center;justify-content:center;width:48px;height:34px}
      #tm-secret-drawer .spr{display:block;image-rendering:pixelated;background-repeat:no-repeat;flex:none}
      #tm-secret-drawer .cell.locked .spr{filter:brightness(0) drop-shadow(0 0 1px rgba(163,213,224,.42));opacity:.92}
      .tm-tap-cue{position:fixed;left:0;top:0;pointer-events:none;z-index:55;border-radius:50%}
      .tm-tap-cue.sun{width:28px;height:28px;margin:-14px;border:2px solid #fff3b8;box-shadow:0 0 14px #ffcf70cc;animation:tm-cue-sun .55s ease-out forwards}
      @keyframes tm-cue-sun{0%{opacity:.95;transform:translate(var(--tx),var(--ty)) scale(.55)}100%{opacity:0;transform:translate(var(--tx),var(--ty)) scale(2.1)}}
      .tm-tap-cue.star{width:6px;height:6px;margin:-3px;background:#ffcf70;box-shadow:0 0 8px #ffcf70cc;animation:tm-cue-pop .5s ease-out forwards}
      .tm-tap-cue.ember{width:6px;height:6px;margin:-3px;background:#ffae52;box-shadow:0 0 7px #ff7a1ebb;animation:tm-cue-up .55s ease-out forwards}
      @keyframes tm-cue-up{0%{opacity:.95;transform:translate(var(--tx),var(--ty)) scale(.7)}100%{opacity:0;transform:translate(var(--tx),calc(var(--ty) - 24px)) scale(1.25)}}
      @keyframes tm-cue-pop{0%{opacity:.95;transform:translate(var(--tx),var(--ty)) scale(.6)}50%{opacity:1;transform:translate(var(--tx),var(--ty)) scale(1.5)}100%{opacity:0;transform:translate(var(--tx),var(--ty)) scale(.4)}}
      @media(max-width:800px){#tm-secret-badge{bottom:calc(max(14px,env(safe-area-inset-bottom)) + 48px)}#tm-secret-drawer{bottom:calc(max(14px,env(safe-area-inset-bottom)) + 92px)}#tm-secret-toast{bottom:calc(max(14px,env(safe-area-inset-bottom)) + 92px)}#tm-secret-toast.low{bottom:calc(max(14px,env(safe-area-inset-bottom)) + 48px)}}
      .tm-fb-speech{position:absolute;left:0;top:0;display:inline-flex;align-items:center;padding:6px 11px;border:2px solid #0b1220;border-radius:12px;background:#ffffff;color:#0b1220;font:700 13px/1.15 "Segoe UI",system-ui,sans-serif;letter-spacing:-.01em;white-space:nowrap;box-shadow:0 5px 14px rgba(2,8,18,.44);pointer-events:none;opacity:0;will-change:transform,opacity;transition:opacity .18s ease}.tm-fb-speech svg{position:absolute;bottom:-10px;left:14px;width:15px;height:11px;overflow:visible;pointer-events:none}.tm-fb-speech.flip svg{left:auto;right:14px;transform:scaleX(-1)}@media(max-width:800px){.tm-fb-speech{font-size:11.5px;padding:5px 9px;border-radius:10px}}
      @media print{#tm-secret-stage,#tm-secret-speech-layer,#tm-secret-toast,#tm-secret-badge,#tm-secret-drawer,.tm-tap-cue{display:none!important}}
    `;
    document.head.appendChild(st);
  }

  function spawnTapCue(x, y, kind) {
    if (isCalm()) return;
    ensureStyles();
    const dot = document.createElement('span');
    dot.className = 'tm-tap-cue ' + kind;
    dot.setAttribute('aria-hidden', 'true');
    dot.style.setProperty('--tx', Math.round(x) + 'px');
    dot.style.setProperty('--ty', Math.round(y) + 'px');
    document.body.appendChild(dot);
    setTimeout(() => dot.remove(), 600);
  }

  // ---- Fallback multi-friend sprite renderer + speech bubbles (for pages without #world, e.g. underground.html) ----
  const FB_QUOTES = {
    hamster: 'HUSS HUSS HUSS',
    turtle: 'The one piece is real!',
    mercat: 'Santa Santa',
    shark: 'rawr',
    orca: 'whats that Einstein?',
    puffer: 'its joever',
    megalodon: "I'm a Megaladon",
    crab: "Hi, I'm Adam."
  };
  let fbLayer = null;
  let fbSpeechLayer = null;
  let fbRaf = 0;
  let fbLast = 0;
  const fbActors = [];

  function makeFbSpeech(name) {
    if (!fbSpeechLayer) {
      fbSpeechLayer = document.createElement('div');
      fbSpeechLayer.id = 'tm-secret-speech-layer';
      fbSpeechLayer.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:52;overflow:hidden';
      document.body.appendChild(fbSpeechLayer);
    }
    const el = document.createElement('div');
    el.className = 'tm-fb-speech';
    el.dataset.for = name;
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    const txt = document.createElement('span');
    txt.textContent = (window.FRIEND_SHEET && window.FRIEND_SHEET.quotes && window.FRIEND_SHEET.quotes[name]) || FB_QUOTES[name] || '';
    el.appendChild(txt);
    const ns = 'http://www.w3.org/2000/svg';
    const tail = document.createElementNS(ns, 'svg');
    tail.setAttribute('viewBox', '0 0 15 11');
    tail.setAttribute('aria-hidden', 'true');
    const p = document.createElementNS(ns, 'path');
    p.setAttribute('d', 'M2 0 L13 0 C10 5 6 8.5 1 10.5 C3 7 3.8 3.5 2 0 Z');
    p.setAttribute('fill', '#ffffff');
    p.setAttribute('stroke', '#0b1220');
    p.setAttribute('stroke-width', '2');
    p.setAttribute('stroke-linejoin', 'round');
    const cap = document.createElementNS(ns, 'path');
    cap.setAttribute('d', 'M1.5 0 L13.5 0');
    cap.setAttribute('stroke', '#ffffff');
    cap.setAttribute('stroke-width', '3');
    tail.appendChild(p);
    tail.appendChild(cap);
    el.appendChild(tail);
    fbSpeechLayer.appendChild(el);
    return el;
  }

  function placeFbSpeech(actor) {
    const el = actor.speechEl;
    const W = innerWidth, H = innerHeight;
    const bw = el.offsetWidth || 110, bh = el.offsetHeight || 28;
    let bx = actor.x + actor.w * 0.5 - bw * 0.32;
    const flip = bx + bw > W - 10;
    if (flip) bx = actor.x + actor.w * 0.5 - bw * 0.68;
    bx = Math.max(8, Math.min(Math.max(8, W - bw - 8), bx));
    const by = Math.max(8, Math.min(Math.max(8, H - bh - 16), actor.y - bh - 12));
    el.classList.toggle('flip', flip);
    el.style.transform = `translate(${Math.round(bx)}px,${Math.round(by)}px)`;
  }

  function tickFb(now) {
    fbRaf = 0;
    if (!fbActors.length || document.hidden) return;
    const dt = Math.min(0.08, (now - fbLast) / 1000);
    fbLast = now;
    const W = innerWidth;
    for (let i = fbActors.length - 1; i >= 0; i--) {
      const a = fbActors[i];
      if (!isCalm()) {
        a.elapsed += dt;
        a.x += a.dir * a.speed * dt;
        const f = Math.floor(a.elapsed * 4.5) % Math.min(4, a.frames || 4);
        a.y = a.y0 + Math.sin(a.elapsed * 2.1 + a.phase) * 5;
        a.el.style.backgroundPosition = `${-Math.round(f * a.rw * a.k)}px ${-Math.round(a.row * a.k)}px`;
        a.el.style.transform = `translate(${Math.round(a.x)}px,${Math.round(a.y)}px)${a.dir < 0 ? ' scaleX(-1)' : ''}`;
        if (a.speakUntil > a.elapsed) {
          placeFbSpeech(a);
          a.speechEl.style.opacity = '1';
        } else if (a.speakUntil >= 0) {
          a.speakUntil = -1;
          a.speechEl.style.opacity = '0';
        }
        if (a.dir > 0 ? a.x > W + 36 : a.x < -a.w - 36) {
          a.el.remove();
          a.speechEl.remove();
          fbActors.splice(i, 1);
        }
      }
    }
    if (fbActors.length) fbRaf = requestAnimationFrame(tickFb);
  }

  function summonFallback(name) {
    const info = window.FRIEND_SHEET;
    if (!info || !info.rows || !info.rows[name]) return false;
    ensureStyles();
    if (!fbLayer) {
      fbLayer = document.createElement('div');
      fbLayer.id = 'tm-secret-stage';
      fbLayer.setAttribute('aria-hidden', 'true');
      document.body.appendChild(fbLayer);
      document.addEventListener('click', (e) => {
        if (!fbActors.length || isInteractiveTarget(e.target)) return;
        const pad = innerWidth <= 800 ? 14 : 10;
        for (let i = fbActors.length - 1; i >= 0; i--) {
          const a = fbActors[i];
          if (e.clientX >= a.x - pad && e.clientX <= a.x + a.w + pad && e.clientY >= a.y - pad && e.clientY <= a.y + a.h + pad) {
            placeFbSpeech(a);
            a.speechEl.style.opacity = '1';
            a.speakUntil = a.elapsed + 2.8;
            if (isCalm()) {
              clearTimeout(a.stillSpeechT);
              a.stillSpeechT = setTimeout(() => { a.speechEl.style.opacity = '0'; }, 2400);
            }
            break;
          }
        }
      });
    }

    const existing = fbActors.find((a) => a.name === name);
    if (existing) {
      placeFbSpeech(existing);
      existing.speechEl.style.opacity = '1';
      existing.speakUntil = existing.elapsed + 2.8;
      return true;
    }

    const [row, rw, rh, frames] = info.rows[name];
    const [sw, sh] = info.size;
    const isSm = innerWidth <= 800;
    const k = isSm ? 1.2 : 1.8;
    const w = Math.round(rw * k), h = Math.round(rh * k);
    const W = innerWidth, H = innerHeight;
    const yMin = isSm ? 92 : 100;
    const yMax = Math.max(yMin + 12, H - h - (isSm ? 104 : 68));
    let bestY = yMin, bestGap = -999;
    for (let y = yMin; y <= yMax; y += 14) {
      let minGap = 999;
      for (const o of fbActors) {
        const g = Math.abs((y + h * 0.5) - (o.y + o.h * 0.5)) - (h + o.h) * 0.5;
        if (g < minGap) minGap = g;
      }
      if (minGap > bestGap) { bestGap = minGap; bestY = y; }
    }
    const dir = fbActors.length % 2 === 0 ? 1 : -1;
    const el = document.createElement('i');
    el.style.width = w + 'px';
    el.style.height = h + 'px';
    el.style.backgroundImage = `url(${info.sheet})`;
    el.style.backgroundSize = `${Math.round(sw * k)}px ${Math.round(sh * k)}px`;
    el.style.backgroundPosition = `0px ${-Math.round(row * k)}px`;
    fbLayer.appendChild(el);

    const speechEl = makeFbSpeech(name);
    const actor = {
      name, el, speechEl, row, rw, k, w, h, frames, dir,
      x: isCalm() ? Math.round((W - w) / 2) : (dir > 0 ? -w * 0.15 : W - w * 0.85),
      y: bestY, y0: bestY, speed: isSm ? 20 : 34, elapsed: 0, phase: fbActors.length * 1.1, speakUntil: -1, stillSpeechT: 0
    };
    el.style.transform = `translate(${Math.round(actor.x)}px,${Math.round(actor.y)}px)${dir < 0 ? ' scaleX(-1)' : ''}`;
    fbActors.push(actor);

    if (isCalm()) {
      setTimeout(() => {
        const idx = fbActors.indexOf(actor);
        if (idx >= 0) { fbActors.splice(idx, 1); actor.el.remove(); actor.speechEl.remove(); }
      }, 9000);
      return true;
    }
    fbLast = performance.now();
    if (!fbRaf) fbRaf = requestAnimationFrame(tickFb);
    return true;
  }

  function summonCreature(name) {
    if (window.FRIEND && typeof window.FRIEND.call === 'function') {
      const ok = window.FRIEND.call(name);
      if (ok) return true;
    }
    return summonFallback(name);
  }

  // ---- UI feedback and Glossary Drawer ----
  let toastEl = null;
  let toastTimer = 0;
  let badgeEl = null;
  let drawerEl = null;

  function showToast(name, total) {
    if (UI_STYLE === 'minimal') return;
    ensureStyles();
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.id = 'tm-secret-toast';
      toastEl.setAttribute('role', 'status');
      toastEl.setAttribute('aria-live', 'polite');
      document.body.appendChild(toastEl);
    }
    toastEl.classList.toggle('low', UI_STYLE === 'toast');
    const meta = BY_ID[name] || { label: name };
    toastEl.innerHTML = `<b>${meta.label}</b><span>${total} / ${ALL.length}</span>`;
    clearTimeout(toastTimer);
    requestAnimationFrame(() => toastEl.classList.add('on'));
    toastTimer = setTimeout(() => toastEl.classList.remove('on'), 3400);
  }

  function closeDrawer() {
    if (!drawerEl || drawerEl.hidden) return;
    drawerEl.hidden = true;
    badgeEl?.setAttribute('aria-expanded', 'false');
  }

  function renderDrawer() {
    if (!drawerEl) return;
    const found = new Set(getFoundIds());
    const sheet = window.FRIEND_SHEET;
    drawerEl.innerHTML =
      `<div class="hd"><span class="hd-left">Friends <span class="hd-cnt">${found.size} / ${ALL.length}</span></span>` +
      `<button type="button" class="hd-x" aria-label="Close friends glossary">&times;</button></div>` +
      `<div class="grid"></div>`;
    drawerEl.querySelector('.hd-x').onclick = closeDrawer;

    const grid = drawerEl.querySelector('.grid');
    ALL.forEach((item) => {
      const got = found.has(item.id);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cell ' + (got ? 'got' : 'locked');
      btn.dataset.friend = item.id;
      btn.disabled = !got;
      btn.setAttribute('aria-label', got ? `Summon ${item.label}` : 'Undiscovered friend');

      const box = document.createElement('span');
      box.className = 'spr-box';
      if (sheet && sheet.rows && sheet.rows[item.id]) {
        const [row, w, h] = sheet.rows[item.id];
        const scale = Math.min(46 / w, 32 / h);
        const spr = document.createElement('span');
        spr.className = 'spr';
        spr.style.width = Math.round(w * scale) + 'px';
        spr.style.height = Math.round(h * scale) + 'px';
        spr.style.backgroundImage = `url(${sheet.sheet})`;
        spr.style.backgroundSize = `${Math.round(sheet.size[0] * scale)}px ${Math.round(sheet.size[1] * scale)}px`;
        spr.style.backgroundPosition = `0px ${-Math.round(row * scale)}px`;
        box.appendChild(spr);
      } else {
        box.textContent = '?';
      }
      btn.appendChild(box);

      const lbl = document.createElement('span');
      lbl.textContent = got ? item.label : '???';
      btn.appendChild(lbl);

      if (got) {
        btn.onclick = () => {
          summonCreature(item.id);
          closeDrawer();
        };
      }
      grid.appendChild(btn);
    });
  }

  function syncBadge() {
    if (UI_STYLE !== 'badge' && !forceAll) return;
    const found = getFoundIds();
    ensureStyles();
    if (!badgeEl) {
      badgeEl = document.createElement('button');
      badgeEl.id = 'tm-secret-badge';
      badgeEl.type = 'button';
      badgeEl.setAttribute('aria-label', 'Friends glossary');
      badgeEl.setAttribute('aria-expanded', 'false');
      badgeEl.onclick = () => {
        if (!drawerEl) {
          drawerEl = document.createElement('div');
          drawerEl.id = 'tm-secret-drawer';
          drawerEl.setAttribute('role', 'region');
          drawerEl.setAttribute('aria-label', 'Friends glossary');
          drawerEl.hidden = true;
          document.body.appendChild(drawerEl);
        }
        renderDrawer();
        drawerEl.hidden = !drawerEl.hidden;
        badgeEl.setAttribute('aria-expanded', String(!drawerEl.hidden));
      };
      document.body.appendChild(badgeEl);
      document.addEventListener('pointerdown', (e) => {
        if (!drawerEl || drawerEl.hidden) return;
        if (drawerEl.contains(e.target) || badgeEl.contains(e.target)) return;
        closeDrawer();
      });
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeDrawer();
      });
    }
    badgeEl.innerHTML = `<span class="dot"></span><span>${found.length} / ${ALL.length}</span>`;
    if (drawerEl && !drawerEl.hidden) renderDrawer();
  }

  function recordFound(name) {
    const data = readStore();
    const isNew = !data.found[name];
    if (isNew) {
      data.found[name] = Date.now();
      writeStore(data);
    }
    return isNew;
  }

  function unlock(name, opts = {}) {
    if (!BY_ID[name]) return false;
    const preview = !!opts.preview || previewOnly;
    if (!preview) recordFound(name);
    const found = getFoundIds();
    if (!found.includes(name)) found.push(name);
    summonCreature(name);
    if (UI_STYLE === 'toast' || UI_STYLE === 'badge') showToast(name, found.length);
    if (UI_STYLE === 'badge' || forceAll) syncBadge();
    return true;
  }

  function hit(counterKey, target, name, opts = {}) {
    const persist = !!opts.persist;
    let count;
    if (persist) {
      const data = readStore();
      count = (data.counts[counterKey] || 0) + 1;
      data.counts[counterKey] = count;
      writeStore(data);
    } else {
      count = (sessionCounts[counterKey] || 0) + 1;
      sessionCounts[counterKey] = count;
    }
    if (count >= target) {
      if (!persist) sessionCounts[counterKey] = 0;
      if (count === target || opts.repeatable) {
        unlock(name, opts);
      }
      return { count, unlocked: true };
    }
    return { count, unlocked: false };
  }

  function resetCounter(counterKey) {
    sessionCounts[counterKey] = 0;
  }

  function isInteractiveTarget(el) {
    return !!(el && el.closest && el.closest('a,button,input,select,textarea,summary,dialog,header,#gauge,#controls,#tm-secret-badge,#tm-secret-drawer'));
  }

  // ---- Built-in passive listeners for the 8 site secrets ----
  function wireSiteTriggers() {
    // 1. Crab: pop the 3D pineapple 10 times in a row (index.html)
    window.addEventListener('pineapplepop', () => {
      hit('pineapple_pop', 10, 'crab', { persist: false, repeatable: true });
    });

    // 2. Orca: click/tap the golden fish on the Nemotron whale 25 times (index.html, saved across visits)
    window.addEventListener('whalefishclick', () => {
      hit('whale_fish', 25, 'orca', { persist: true });
    });

    // 3. Mercat: click/tap the sun 10 times at #surface (index.html)
    const surface = document.getElementById('surface');
    if (surface && document.getElementById('world')) {
      document.addEventListener('pointerdown', (e) => {
        if (isInteractiveTarget(e.target)) return;
        const r = surface.getBoundingClientRect();
        if (!(r.top < innerHeight * 0.7 && r.bottom > innerHeight * 0.3)) return;
        const small = innerWidth <= 800;
        const frameH = small ? Math.max(778, innerHeight) : innerHeight;
        const topY = frameH * (small ? 0.794 : 0.621);
        const sunX = innerWidth * (small ? 0.198 : 0.55);
        const sunY = topY - frameH * (small ? 0.018 : 0.031);
        const hitR = Math.max(54, frameH * (small ? 0.068 : 0.078));
        if (Math.hypot(e.clientX - sunX, e.clientY - sunY) <= hitR) {
          spawnTapCue(sunX, sunY, 'sun');
          hit('sun_tap', 10, 'mercat', { persist: false, repeatable: true });
        }
      }, { passive: true });
    }

    // 4. Shark: complete the 3-round "You vs. the model" chain puzzle (index.html)
    window.addEventListener('chainpuzzlewin', () => {
      const dlg = document.getElementById('game');
      if (dlg && dlg.open) {
        if (!previewOnly) recordFound('shark');
        syncBadge();
        dlg.addEventListener('close', () => {
          setTimeout(() => unlock('shark'), 180);
        }, { once: true });
      } else {
        unlock('shark');
      }
    });

    // 5. Puffer: drag/tilt the 3D Philadelphia crime map 8 times (mouse or touch, or 12 arrow-key tilts)
    const grip = document.getElementById('cityGrip');
    if (grip) {
      let dragStart = null;
      let maxDist = 0;
      const endDrag = () => {
        if (!dragStart) return;
        const dist = maxDist;
        dragStart = null;
        maxDist = 0;
        if (dist >= 24) hit('city_tilt', 8, 'puffer', { persist: false, repeatable: true });
      };
      grip.addEventListener('pointerdown', (e) => {
        dragStart = [e.clientX, e.clientY];
        maxDist = 0;
      }, { passive: true });
      grip.addEventListener('pointermove', (e) => {
        if (!dragStart) return;
        const d = Math.hypot(e.clientX - dragStart[0], e.clientY - dragStart[1]);
        if (d > maxDist) maxDist = d;
      }, { passive: true });
      grip.addEventListener('pointerup', endDrag, { passive: true });
      grip.addEventListener('pointercancel', endDrag, { passive: true });
      grip.addEventListener('keydown', (e) => {
        if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
          hit('city_tilt', 12, 'puffer', { persist: false, repeatable: true });
        }
      });
    }

    // 6. Turtle: click every project Slides button (index.html, saved across visits)
    if (surface) {
      const slideLinks = [...document.querySelectorAll('main a')].filter((a) => a.querySelector('use[href="#i-slides"]'));
      if (slideLinks.length) {
        const slideKeys = slideLinks.map((a) => a.getAttribute('href') || a.getAttribute('aria-label') || a.textContent.trim());
        const markSlide = (key) => {
          const data = readStore();
          if (!data.slides || typeof data.slides !== 'object') data.slides = {};
          data.slides[key] = 1;
          if (!previewOnly) writeStore(data);
          if (slideKeys.every((k) => data.slides[k])) unlock('turtle');
        };
        slideLinks.forEach((a, idx) => {
          const key = slideKeys[idx];
          a.addEventListener('click', () => markSlide(key));
          a.addEventListener('auxclick', (e) => { if (e.button === 1) markSlide(key); });
        });
      }
    }

    // 7. Hamster: reach #astronaut on about.html and click/tap the 3D astronaut 10 times
    if (document.getElementById('astronaut')) {
      document.addEventListener('pointerdown', (e) => {
        if (isInteractiveTarget(e.target)) return;
        const astro = document.getElementById('astronaut');
        if (!astro) return;
        const r = astro.getBoundingClientRect();
        const active = document.documentElement.classList.contains('lift')
          ? astro.classList.contains('on')
          : (r.top < innerHeight * 0.7 && r.bottom > innerHeight * 0.3);
        if (!active) return;
        const small = innerWidth <= 800;
        let cx, cy, size;
        if (small) {
          cx = innerWidth * 0.5;
          const hold = astro.querySelector('.hold');
          const top = hold ? hold.getBoundingClientRect().top : innerHeight * 0.44;
          const room = Math.max(108, top - 72);
          cy = document.documentElement.classList.contains('lift') ? (62 + room / 2) : (innerHeight * 0.22);
          size = Math.min(room / 2.1, innerWidth * 0.36);
        } else {
          cx = innerWidth * 0.714;
          cy = innerHeight * 0.485;
          size = Math.min(innerWidth * 0.176, innerHeight * 0.288);
        }
        const hitR = Math.max(60, size * 1.15);
        if (Math.hypot(e.clientX - cx, e.clientY - cy) <= hitR) {
          spawnTapCue(e.clientX, e.clientY, 'star');
          hit('astronaut_tap', 10, 'hamster', { persist: false, repeatable: true });
        }
      }, { passive: true });
    }

    // Typed friend names (hashed, works anywhere on the site; ignores inputs/dialogs)
    const NAME_HASHES = {
      'lo0cc4chjj': 'orca',
      '1u4xbklu5jz': 'turtle',
      'ms1318wfgl': 'hamster',
      'djlgi5sir7': 'puffer',
      '1gj6gg050yc': 'crab',
      'p1pvi4lya3': 'megalodon',
      's1y2pw1i23': 'mercat',
      '2148wl2mqun': 'shark'
    };
    const hashWord = (s) => {
      let a = 32282, b = 0x41c6ce57;
      for (const q of s) {
        const n = q.codePointAt(0);
        a = Math.imul(a ^ n, 2654435761);
        b = Math.imul(b ^ n, 1597334677);
      }
      a = Math.imul(a ^ a >>> 16, 2246822507) ^ Math.imul(b ^ b >>> 13, 3266489909);
      b = Math.imul(b ^ b >>> 16, 2246822507) ^ Math.imul(a ^ a >>> 13, 3266489909);
      return ((b & 2097151) * 4294967296 + (a >>> 0)).toString(36);
    };
    const cleanWord = (s) => String(s || '').normalize('NFD').toLowerCase().replace(/[^a-z0-9]/g, '');
    const matchWord = (raw) => NAME_HASHES[hashWord(cleanWord(raw))] || null;
    tryWordFn = (raw) => {
      const id = matchWord(raw);
      if (!id) return false;
      unlock(id);
      return true;
    };
    let typed = '', typedAt = 0;
    window.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing || e.repeat || e.key.length !== 1) return;
      if (e.target && e.target.closest && e.target.closest('input,textarea,select,[contenteditable],[role=application]')) return;
      if (document.querySelector('dialog[open],#overview:is([open],:target)')) return;
      if (e.timeStamp - typedAt > 8000) typed = '';
      typedAt = e.timeStamp;
      const ch = cleanWord(e.key);
      if (!ch) return;
      typed = (typed + ch).slice(-24);
      for (let len = Math.min(8, typed.length); len >= 4; len--) {
        const id = NAME_HASHES[hashWord(typed.slice(-len))];
        if (id) {
          typed = '';
          unlock(id);
          return;
        }
      }
    }, { passive: true });

    // 8. Megalodon: reach #next on underground.html and click/tap the Earth's glowing core 10 times
    if (document.getElementById('earth') && document.getElementById('next')) {
      document.addEventListener('pointerdown', (e) => {
        if (isInteractiveTarget(e.target)) return;
        const deep = document.getElementById('next');
        const r = deep.getBoundingClientRect();
        if (!(r.top < innerHeight * 0.85 && r.bottom > 0)) return;
        const small = innerWidth <= 800;
        const cx = innerWidth * (small ? 0.5 : 0.727);
        const cy = r.top + innerHeight * (small ? 0.42 : 0.5);
        const rx = Math.max(76, innerWidth * (small ? 0.38 : 0.22));
        const ry = Math.max(76, innerHeight * (small ? 0.24 : 0.32));
        const dx = (e.clientX - cx) / rx;
        const dy = (e.clientY - cy) / ry;
        if (dx * dx + dy * dy <= 1) {
          spawnTapCue(e.clientX, e.clientY, 'ember');
          hit('core_tap', 10, 'megalodon', { persist: false, repeatable: true });
        }
      }, { passive: true });
    }
  }

  function boot() {
    wireSiteTriggers();
    syncBadge();

    if (forceAll) {
      previewOnly = true;
      syncBadge();
      if (badgeEl) {
        setTimeout(() => { if (!drawerEl || drawerEl.hidden) badgeEl.click(); }, 450);
      }
    }
    if (BY_ID[forceSecret]) {
      previewOnly = true;
      setTimeout(() => unlock(forceSecret, { preview: true }), 550);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  window.SiteSecrets = {
    ALL,
    unlock,
    hit,
    resetCounter,
    has,
    list: getFoundIds,
    tryWord(w) { return tryWordFn(w); },
    reset() {
      try { localStorage.removeItem(STORE_KEY); } catch {}
      Object.keys(sessionCounts).forEach((k) => delete sessionCounts[k]);
      syncBadge();
    }
  };
})();
