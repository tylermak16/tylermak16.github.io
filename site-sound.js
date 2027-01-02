/* Sound for the ocean. Off until the visitor turns it on. The sounds themselves are only fetched then. */
(() => {
  'use strict';
  const pause = document.getElementById('pause'), contact = document.querySelector('header .contactButton'), meter = document.querySelector('.depth');
  if (!pause || !contact || !(window.AudioContext || window.webkitAudioContext)) return;
  const style = document.createElement('style');
  style.textContent = '#sound{display:grid;place-items:center;width:44px;height:44px;margin-left:auto;flex:none}#sound svg{width:35px;height:35px;border:1px solid #d9f7ff88;border-radius:50%;background:#03142c66;padding:7px;stroke-width:1.9}#sound:hover svg,#sound[aria-pressed=true] svg{border-color:#5bf4dc}#sound[aria-pressed=true]{color:#5bf4dc}#controls #sound+#pause{margin-left:14px}header #sound{margin:0 -8px 0 0}@media print{#sound{display:none}}';
  document.head.append(style);
  const b = document.createElement('button'); b.id = 'sound'; b.type = 'button';
  const draw = on => {
    b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', 'Sound'); b.title = on ? 'Turn sound off' : 'Turn sound on';
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5Z"/>' + (on ? '<path d="M15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>' : '<path d="m16 9.5 5 5m0-5-5 5"/>') + '</svg>';
  };
  // Beside "Pause motion" on a laptop. A phone has no room there, so it sits in the header.
  const phone = matchMedia('(max-width:800px)'), seat = () => phone.matches ? contact.before(b) : pause.before(b);
  draw(false); seat(); phone.addEventListener('change', seat);

  // Where the visitor is, read from the depth meter: "20 m" under water, "30 km" on the way to space.
  const page = /about/.test(location.pathname) ? 'about' : /underground/.test(location.pathname) ? 'underground' : 'home';
  const where = was => {
    if (page === 'underground') return ['underground', 0.3];
    const n = parseFloat(meter?.textContent) || 0;
    if (page === 'about') return [/km/.test(meter?.textContent) && n > 4 ? 'space' : 'surface', Math.min(1, Math.log10(Math.max(1, n)) / 3)];
    return n > (was === 'deep' ? 8 : 12) ? ['deep', Math.min(1, n / 200)] : ['surface', 0];
  };
  let S, loading, spot = '', depth = -1, splashed = -1e9;
  const follow = () => {
    if (!S || !S.isOn()) return;
    const [place, d] = where(spot);
    if (place !== spot) {
      const crossed = spot && page === 'home', t = performance.now();
      spot = place; depth = d; S.place(place, d);
      if (crossed && t - splashed > 5000) { splashed = t; S.play('splash'); }
    } else if (Math.abs(d - depth) > 0.03) { depth = d; S.setDepth(d); }
  };
  if (meter) new MutationObserver(follow).observe(meter, { childList: true, characterData: true, subtree: true });
  const load = () => loading ||= new Promise((ok, no) => {
    const s = document.createElement('script'); s.src = 'ocean-sound.js';
    s.onload = () => { S = window.OceanSound; S.onChange(draw); ok(S); };
    s.onerror = () => { loading = null; s.remove(); no(); };
    document.head.append(s);
  });
  const start = () => { spot = ''; const [p, d] = where(''); spot = p; depth = d; S.place(p, d); S.on(); };
  b.onclick = () => S ? S.isOn() ? S.off() : start() : load().then(start, () => {});
  // Some browsers only let sound begin on a tap. An empty sound wakes it without being heard.
  addEventListener('pointerup', () => { if (S?.isOn()) S.play(''); }, { passive: true });
  document.addEventListener('click', e => { if (S?.isOn() && e.target.closest?.('.primary,.contactButton,#play')) S.play('bubble'); });
  addEventListener('gamesound', e => { if (S?.isOn()) S.play(e.detail.name); });
  document.addEventListener('click', e => { if (!S?.isOn()) return; if (e.target.closest?.('#shrimp')) S.play('shrimp'); else if (e.target.closest?.('#wreck')) S.play('creature'); }, true);

  // Left on last time, here or in a game: go on at once if the browser allows it, otherwise with the first tap or key.
  let on = false; try { on = localStorage.getItem('ocean_sound_enabled') === '1'; } catch {}
  if (on) addEventListener('load', () => load().then(() => {
    let probe; try { probe = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
    setTimeout(() => {
      const allowed = probe.state === 'running'; probe.close().catch(() => {});
      if (allowed) return S.isOn() || start();
      const go = e => { removeEventListener('pointerup', go, true); removeEventListener('keydown', go, true); if (!S.isOn() && !b.contains(e.target)) start(); };
      addEventListener('pointerup', go, true); addEventListener('keydown', go, true);
    }, 250);
  }, () => {}));
})();
