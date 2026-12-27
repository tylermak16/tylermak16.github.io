/* whale-piece.js — Self-contained interactive Blue Whale & Golden Remoras module
 * API: window.whalePiece = { mount(element, { base, onError, onReady }), preload(), isReady(), show(opacity), hide(), pause(on) }
 * - Loads nothing until preload() or show() is first called; shows the still immediately.
 * - Stops video & animation completely while hidden, out of view, paused, or reduced-motion.
 * - Seamless edge masking & lighten blend: preserves page sea color, zero dark patch or sliver.
 * - Live Canvas2D golden remoras (2x sharp) tracked to per-frame anchors.json, < 3 ms/frame.
 * - Document-level click/tap/hover via elementFromPoint so overlays under page text stay interactive
 *   without blocking links, buttons, text selection, or touch scrolling.
 * - A forward pass inside the whale (net-*.webp, net.json): a puzzle is swallowed, light crosses 52 ribs,
 *   the fish add gold as it passes, the answer leaves the blowhole as a bubble. Optional: without its files
 *   the whale works as before.
 * - scene({ net, skin, fish }) shows it in parts: first the lattice, then the body behind it, then the fish. body() says
 *   where it is, so that the page's own particles can fly to the nodes. `deep` lies over the skin: the light of its
 *   depth and the page's own water color, painted by the page. mount option `avoid`: a selector for things that labels must stay clear of.
 */
(function () {
  'use strict';

  const PORTRAIT_QUERY = '(max-width: 600px)';
  const REDUCED_QUERY = '(prefers-reduced-motion: reduce)';
  const STYLE_ID = 'whale-piece-styles-v3';

  const CSS = `
.wp-root {
  position: relative;
  width: 100%;
  height: 100%;
  visibility: hidden;
  pointer-events: none;
  user-select: none;
  -webkit-user-select: none;
  -webkit-tap-highlight-color: transparent;
}
.wp-root.wp-visible {
  visibility: visible;
}
.wp-media-clip {
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
}
@media (max-width: 800px) {
  .wp-media-clip {
    -webkit-mask-image: linear-gradient(#000 86%, transparent);
    mask-image: linear-gradient(#000 86%, transparent);
  }
}
.wp-media-mask,
.wp-body {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
.wp-deep {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
.wp-body {
  -webkit-mask-size: 100% 100%;
  mask-size: 100% 100%;
  -webkit-mask-repeat: no-repeat;
  mask-repeat: no-repeat;
  -webkit-mask-image:
    radial-gradient(ellipse 52% 42% at 80% 53%,
      rgba(0,0,0,1) 0%, rgba(0,0,0,1) 46%, rgba(0,0,0,0.75) 65%,
      rgba(0,0,0,0.22) 82%, rgba(0,0,0,0) 98%),
    linear-gradient(to right,
      rgba(0,0,0,1) 0%, rgba(0,0,0,1) 86%, rgba(0,0,0,0.74) 91%,
      rgba(0,0,0,0.28) 95.5%, rgba(0,0,0,0) 99.5%, rgba(0,0,0,0) 100%);
  mask-image:
    radial-gradient(ellipse 52% 42% at 80% 53%,
      rgba(0,0,0,1) 0%, rgba(0,0,0,1) 46%, rgba(0,0,0,0.75) 65%,
      rgba(0,0,0,0.22) 82%, rgba(0,0,0,0) 98%),
    linear-gradient(to right,
      rgba(0,0,0,1) 0%, rgba(0,0,0,1) 86%, rgba(0,0,0,0.74) 91%,
      rgba(0,0,0,0.28) 95.5%, rgba(0,0,0,0) 99.5%, rgba(0,0,0,0) 100%);
  -webkit-mask-composite: source-in;
  mask-composite: intersect;
}
.wp-root.wp-phone .wp-body {
  -webkit-mask-image:
    radial-gradient(ellipse 62% 28% at 54% 48.5%,
      rgba(0,0,0,1) 0%, rgba(0,0,0,1) 56%, rgba(0,0,0,0.78) 73%,
      rgba(0,0,0,0.28) 87%, rgba(0,0,0,0) 99%),
    linear-gradient(to right,
      rgba(0,0,0,0) 0%, rgba(0,0,0,0.44) 5.5%, rgba(0,0,0,1) 12.5%,
      rgba(0,0,0,1) 76%, rgba(0,0,0,0.70) 84%, rgba(0,0,0,0.26) 92%,
      rgba(0,0,0,0) 99.5%, rgba(0,0,0,0) 100%),
    radial-gradient(ellipse 22% 17% at 94% 72%,
      rgba(0,0,0,0) 0%, rgba(0,0,0,0) 60%, rgba(0,0,0,0.45) 78%, rgba(0,0,0,1) 100%);
  mask-image:
    radial-gradient(ellipse 62% 28% at 54% 48.5%,
      rgba(0,0,0,1) 0%, rgba(0,0,0,1) 56%, rgba(0,0,0,0.78) 73%,
      rgba(0,0,0,0.28) 87%, rgba(0,0,0,0) 99%),
    linear-gradient(to right,
      rgba(0,0,0,0) 0%, rgba(0,0,0,0.44) 5.5%, rgba(0,0,0,1) 12.5%,
      rgba(0,0,0,1) 76%, rgba(0,0,0,0.70) 84%, rgba(0,0,0,0.26) 92%,
      rgba(0,0,0,0) 99.5%, rgba(0,0,0,0) 100%),
    radial-gradient(ellipse 22% 17% at 94% 72%,
      rgba(0,0,0,0) 0%, rgba(0,0,0,0) 60%, rgba(0,0,0,0.45) 78%, rgba(0,0,0,1) 100%);
  -webkit-mask-composite: source-in, source-in;
  mask-composite: intersect, intersect;
}
.wp-still,
.wp-video,
.wp-eye-canvas,
.wp-fish-canvas,
.wp-net canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
}
.wp-still:not([src]){display:none}
.wp-still,
.wp-video {
  object-fit: cover;
  pointer-events: none;
}
.wp-video {
  opacity: 0;
  transition: opacity 0.4s ease;
}
.wp-video.wp-playing {
  opacity: 1;
}
.wp-eye-canvas,
.wp-fish-canvas {
  pointer-events: none;
}
.wp-callouts {
  position: absolute;
  inset: 0;
  z-index: 2;
  pointer-events: none;
}
.wp-net {
  position: absolute;
  transform-origin: 0 0;
  will-change: transform;
  pointer-events: none;
}
.wp-tip {
  position: absolute;
  left: 0;
  top: 0;
  padding: 7px 12px 8px;
  border: 1px solid rgba(150, 208, 244, 0.26);
  border-radius: 9px;
  background: rgba(4, 17, 37, 0.78);
  font-family: "Segoe UI", -apple-system, BlinkMacSystemFont, "Inter", "Helvetica Neue", Arial, sans-serif;
  font-size: 13.5px;
  line-height: 1.36;
  white-space: nowrap;
  color: #c9deee;
  opacity: 0;
  transition: opacity 0.32s ease;
  pointer-events: none;
}
.wp-tip.wp-on { opacity: 1; }
.wp-tip b { display: block; font-size: 15px; font-weight: 600; color: #f2faff; }
.wp-tip-lora { border-color: rgba(244, 190, 84, 0.42); color: #ecd9ae; }
.wp-tip-lora b { color: #ffcf6b; }
.wp-root.wp-phone .wp-tip { padding: 4px 8px 5px; font-size: 11.5px; line-height: 1.3; }
.wp-root.wp-phone .wp-tip b { font-size: 12.5px; }
html.wp-hover-whale,
html.wp-hover-whale main,
html.wp-hover-whale section,
html.wp-hover-whale .hold {
  cursor: pointer;
}
`;

  const BLOCKED_SEL = 'a,button,input,textarea,select,summary,label,dialog,header,#gauge,#controls,.copy,.copy-block,#overview,[role="button"],[role="application"]';

  // Individual calm loose-loop parameters per fish (each distinct path, direction, speed; 4-5s total)
  const SWIM_PROFILES = [
    { dirY:  1, fwd: 1.25, out: 0.78, skew: 0.28, wobble:  0.14, dur: 4.35, waveHz: 2.95 },
    { dirY: -1, fwd: 1.32, out: 0.72, skew: 0.22, wobble: -0.16, dur: 4.10, waveHz: 3.15 },
    { dirY: -1, fwd: 0.92, out: 0.80, skew: 0.18, wobble:  0.12, dur: 3.90, waveHz: 3.45 },
    { dirY:  1, fwd: 1.36, out: 0.68, skew: 0.30, wobble: -0.12, dur: 4.45, waveHz: 2.85 },
    { dirY: -1, fwd: 1.48, out: 0.74, skew: 0.24, wobble:  0.15, dur: 4.20, waveHz: 3.25 },
    { dirY:  1, fwd: 1.40, out: 0.66, skew: 0.20, wobble: -0.14, dur: 4.00, waveHz: 3.50 }
  ];

  // Draw order: back-to-front so hero foreground remoras layer naturally above distant ones
  const DRAW_ORDER = [5, 4, 2, 3, 1, 0];

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = CSS;
    document.head.appendChild(style);
  }

  function makeGlowSprites() {
    const gc = document.createElement('canvas');
    gc.width = 128; gc.height = 128;
    const gctx = gc.getContext('2d');
    const grad = gctx.createRadialGradient(64, 64, 1, 64, 64, 62);
    grad.addColorStop(0.00, 'rgba(255, 194, 82, 0.88)');
    grad.addColorStop(0.22, 'rgba(242, 146, 36, 0.46)');
    grad.addColorStop(0.52, 'rgba(186, 86, 14, 0.14)');
    grad.addColorStop(0.80, 'rgba(125, 44, 6, 0.03)');
    grad.addColorStop(1.00, 'rgba(90, 28, 4, 0)');
    gctx.fillStyle = grad;
    gctx.fillRect(0, 0, 128, 128);

    const sc = document.createElement('canvas');
    sc.width = 128; sc.height = 64;
    const sctx = sc.getContext('2d');
    sctx.save();
    sctx.translate(64, 32);
    sctx.scale(1, 0.42);
    const sgrad = sctx.createRadialGradient(0, 0, 4, 0, 0, 58);
    sgrad.addColorStop(0.00, 'rgba(1, 4, 12, 0.78)');
    sgrad.addColorStop(0.48, 'rgba(1, 4, 12, 0.38)');
    sgrad.addColorStop(1.00, 'rgba(1, 4, 12, 0)');
    sctx.fillStyle = sgrad;
    sctx.beginPath();
    sctx.arc(0, 0, 58, 0, Math.PI * 2);
    sctx.fill();
    sctx.restore();

    return { glow: gc, shadow: sc };
  }

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function lerpAngle(a, b, t) {
    let d = b - a;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return a + d * t;
  }

  const S = {
    mounted: false,
    host: null,
    root: null,
    mediaMask: null,
    body: null,
    deep: null,
    silClips: {},
    rv: { net: 1, skin: 1, fish: 1 },
    still: null,
    video: null,
    eyeCanvas: null,
    eyeCtx: null,
    fishCanvas: null,
    fishCtx: null,
    callouts: null,
    net: null,
    avoid: '',
    base: 'media/',
    mode: 'wide',
    loaded: false,
    stillReady: false,
    failed: false,
    onError: null,
    onReady: null,
    shown: false,
    opacity: 0,
    inView: true,
    userPaused: false,
    reducedMotion: false,
    videoModeLoaded: null,
    videoPlaying: false,
    videoFailed: false,
    videoTimer: 0,
    anchors: null,
    fishImgs: [null, null, null, null, null, null],
    eyeImgs: { wide: null, phone: null },
    sprites: null,
    maskHitArr: { wide: null, phone: null },
    silMasks: { wide: null, phone: null },
    stageW: 0,
    stageH: 0,
    dpr: 1,
    rafId: 0,
    lastFrameMs: 0,
    fallbackClock: 0,
    fishState: [],
    blinkState: { active: false, startMs: 0 },
    pointerDown: null,
    docBound: false,
    io: null,
    ro: null,
    portraitMQ: null,
    reducedMQ: null,
    perfSamples: []
  };

  function initFishStates() {
    S.fishState = [];
    for (let i = 0; i < 6; i++) {
      S.fishState.push({
        swimming: false,
        startMs: 0,
        delay: 0,
        dur: SWIM_PROFILES[i].dur,
        posePhase: i * 1.1,
        curX: 0,
        curY: 0,
        curLen: 0,
        curAngle: 0,
        bankX: 1,
        glowPulseStart: -1
      });
    }
  }

  function isAnySwimming() {
    for (let i = 0; i < S.fishState.length; i++) {
      if (S.fishState[i].swimming) return true;
    }
    return false;
  }

  function isAnyGlowPulsing(now) {
    for (let i = 0; i < S.fishState.length; i++) {
      const gs = S.fishState[i].glowPulseStart;
      if (gs >= 0 && (now - gs) < 1100) return true;
    }
    return hoverMoving();
  }

  function isStaticMode() {
    return S.userPaused || S.reducedMotion;
  }

  function shouldRunLoop(now) {
    if (!S.mounted || !S.shown || !S.inView || document.hidden || S.failed) return false;
    if (isStaticMode()) {
      return isAnyGlowPulsing(now || performance.now());
    }
    return true;
  }

  function setHoverCursor(on) {
    document.documentElement.classList.toggle('wp-hover-whale', !!on);
  }

  function decodeMaskHex(maskObj) {
    if (!maskObj) return null;
    const len = maskObj.w * maskObj.h;
    const hit = new Uint8Array(len);
    const vis = new Uint8Array(len);
    const hStr = maskObj.hit || '';
    const vStr = maskObj.vis || '';
    for (let i = 0; i < len; i++) {
      hit[i] = parseInt(hStr[i] || '0', 16) || 0;
      vis[i] = parseInt(vStr[i] || 'f', 16) || 0;
    }
    return { w: maskObj.w, h: maskObj.h, hit, vis };
  }

  function buildSilhouetteMask(mode) {
    if (S.silMasks[mode]) return S.silMasks[mode];
    const m = S.maskHitArr[mode];
    if (!m) return null;
    const isPhone = mode === 'phone';
    const raw = document.createElement('canvas');
    raw.width = m.w;
    raw.height = m.h;
    const rctx = raw.getContext('2d');
    const img = rctx.createImageData(m.w, m.h);
    const d = img.data;

    const topY = new Array(m.w).fill(m.h), botY = new Array(m.w).fill(0);
    for (let i = 0; i < m.hit.length; i++) {
      if (m.hit[i] > 5) { const x = i % m.w, y = (i / m.w) | 0; topY[x] = Math.min(topY[x], y); botY[x] = Math.max(botY[x], y); }
    }
    for (let y = 0; y < m.h; y++) {
      const ny = (y + 0.5) / m.h;
      for (let x = 0; x < m.w; x++) {
        const nx = (x + 0.5) / m.w;
        const idx = y * m.w + x;
        let a = m.hit[idx] / 15;
        // Soft edge dissolution at left/right frame boundaries
        if (isPhone) {
          const leftFade = clamp(nx / 0.055, 0, 1);
          const rightFade = clamp((0.995 - nx) / 0.075, 0, 1);
          // Smoothly remove lower-right pectoral fin sliver
          const fdx = (nx - 0.94) / 0.22;
          const fdy = (ny - 0.72) / 0.17;
          const fd = Math.sqrt(fdx * fdx + fdy * fdy);
          const finCut = clamp((fd - 0.62) / 0.36, 0, 1);
          a *= leftFade * rightFade * finCut;
        } else {
          a *= Math.pow(clamp((0.995 - nx) / 0.2, 0, 1), 0.8);
        }
        // The belly gives way to the water
        const v = (y - topY[x]) / Math.max(1, botY[x] - topY[x]);
        a *= 1 - 0.6 * smooth((v - 0.58) / 0.42);
        const p = idx * 4;
        d[p] = 0;
        d[p + 1] = 0;
        d[p + 2] = 0;
        d[p + 3] = Math.round(clamp(a, 0, 1) * 255);
      }
    }
    rctx.putImageData(img, 0, 0);

    // A wide, soft edge that starts inside the outline: the whale melts into the water without a dark rim
    const out = document.createElement('canvas');
    out.width = m.w * 2;
    out.height = m.h * 2;
    const octx = out.getContext('2d');
    octx.imageSmoothingEnabled = true;
    octx.filter = isPhone ? 'blur(3px)' : 'blur(3.4px)';
    octx.drawImage(raw, 0, 0, out.width, out.height);
    octx.filter = 'none';
    const soft = octx.getImageData(0, 0, out.width, out.height);
    for (let i = 3; i < soft.data.length; i += 4) {
      const e = soft.data[i] / 255;
      soft.data[i] = 255 * Math.min(1, e * smooth((e - 0.06) / 0.5));
    }
    octx.putImageData(soft, 0, 0);
    // The box that the whale fills: nothing outside it has to be drawn
    let bx0 = out.width, by0 = out.height, bx1 = 0, by1 = 0;
    for (let i = 3; i < soft.data.length; i += 4) {
      if (soft.data[i] < 2) continue;
      const x = (i >> 2) % out.width, y = ((i >> 2) / out.width) | 0;
      if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (y < by0) by0 = y; if (y > by1) by1 = y;
    }
    const pc = (v, n) => Math.max(0, v / n * 100).toFixed(2) + '%';
    S.silClips[mode] = bx1 > bx0 ? `inset(${pc(by0 - 1, out.height)} ${pc(out.width - bx1 - 2, out.width)} ${pc(out.height - by1 - 2, out.height)} ${pc(bx0 - 1, out.width)})` : '';

    const url = out.toDataURL('image/png');
    S.silMasks[mode] = url;
    return url;
  }

  function applySilhouetteMask() {
    if (!S.body || !S.anchors) return;
    const url = buildSilhouetteMask(S.mode);
    if (!url) return;
    const val = `url("${url}")`;
    S.body.style.webkitMaskImage = val;
    S.body.style.maskImage = val;
    S.body.style.webkitMaskComposite = 'source-over';
    S.body.style.maskComposite = 'add';
    S.body.style.clipPath = S.silClips[S.mode] || '';
  }

  function sampleMask(mode, nx, ny) {
    const m = S.maskHitArr[mode];
    if (!m) return { hit: 0, vis: 1 };
    // Exclude the masked-out lower-right pectoral fin sliver in phone mode from hit-testing
    if (mode === 'phone') {
      const dx = (nx - 0.94) / 0.22;
      const dy = (ny - 0.72) / 0.17;
      if (dx * dx + dy * dy < 0.64) return { hit: 0, vis: 0 };
    }
    const ix = clamp(Math.floor(nx * m.w), 0, m.w - 1);
    const iy = clamp(Math.floor(ny * m.h), 0, m.h - 1);
    const idx = iy * m.w + ix;
    return { hit: m.hit[idx] / 15, vis: m.vis[idx] / 15 };
  }

  function currentLoopPhase() {
    const dur = (S.anchors && S.anchors.duration) ? S.anchors.duration : 9.0;
    if (isStaticMode()) return 0.0;
    if (S.video && S.videoPlaying && !S.video.paused && !S.videoFailed && S.video.duration > 0) {
      const t = S.video.currentTime % dur;
      return ((t / dur) + 1) % 1;
    }
    return ((S.fallbackClock / dur) % 1 + 1) % 1;
  }

  function sampleAnchors(mode, phase) {
    if (!S.anchors || !S.anchors[mode]) return null;
    const frames = S.anchors[mode].frames;
    const n = frames.length;
    const f = ((phase % 1) + 1) % 1 * n;
    const i0 = Math.floor(f) % n;
    const i1 = (i0 + 1) % n;
    const t = f - Math.floor(f);
    const a0 = frames[i0];
    const a1 = frames[i1];

    const fish = new Array(6);
    for (let i = 0; i < 6; i++) {
      const f0 = a0.fish[i], f1 = a1.fish[i];
      fish[i] = {
        x: lerp(f0.x, f1.x, t),
        y: lerp(f0.y, f1.y, t),
        a: lerpAngle(f0.a, f1.a, t),
        s: lerp(f0.s, f1.s, t)
      };
    }
    const eye = {
      x: lerp(a0.eye.x, a1.eye.x, t),
      y: lerp(a0.eye.y, a1.eye.y, t),
      s: lerp(a0.eye.s, a1.eye.s, t)
    };
    return { fish, eye };
  }

  function evalSwimLoop(i, u, anchorX, anchorY, anchorAngle, fishLenPx, W, H, isPhone) {
    const prof = SWIM_PROFILES[i];
    const scaleM = isPhone ? 0.72 : 1.0;
    const fwd = prof.fwd * fishLenPx * scaleM;
    const out = prof.out * fishLenPx * scaleM;
    const skew = prof.skew * fishLenPx * scaleM;
    const wobble = prof.wobble * fishLenPx * scaleM;

    function posAt(uu) {
      const s = 0.5 - 0.5 * Math.cos(Math.PI * uu);
      const th = s * Math.PI * 2;
      const lx = -fwd * Math.sin(th) - skew * Math.sin(2 * th) * 0.22;
      const ly = prof.dirY * out * (1 - Math.cos(th)) * 0.52 + wobble * Math.sin(th) * (1 - Math.cos(th)) * 0.25;
      const ca = Math.cos(anchorAngle), sa = Math.sin(anchorAngle);
      let wx = anchorX + lx * ca - ly * sa;
      let wy = anchorY + lx * sa + ly * ca;
      const minX = isPhone ? W * 0.08 : W * 0.40;
      const maxX = W * 0.94;
      const minY = isPhone ? H * 0.14 : H * 0.14;
      const maxY = isPhone ? H * 0.86 : H * 0.90;
      wx = clamp(wx, minX, maxX);
      wy = clamp(wy, minY, maxY);
      return { x: wx, y: wy };
    }

    const p = posAt(u);
    const eps = 0.004;
    const pPrev = posAt(Math.max(0, u - eps));
    const pNext = posAt(Math.min(1, u + eps));
    const vx = (pNext.x - pPrev.x) / (2 * eps);
    const vy = (pNext.y - pPrev.y) / (2 * eps);
    const speed = Math.hypot(vx, vy);

    const rawBank = speed > 1e-2 ? Math.tanh((-vx / (speed * 0.32 + 1e-4))) : 1;
    const minBank = 0.26;
    let bankX = rawBank >= 0 ? Math.max(minBank, rawBank) : Math.min(-minBank, rawBank);

    let swimAngle;
    if (bankX >= 0) {
      swimAngle = Math.atan2(-vy, Math.max(-vx, speed * 0.42));
    } else {
      swimAngle = Math.atan2(vy, Math.max(vx, speed * 0.42));
    }
    swimAngle = clamp(swimAngle, -0.68, 0.68);

    const endBlend = Math.min(clamp(u / 0.09, 0, 1), clamp((1 - u) / 0.14, 0, 1));
    const smoothEnd = endBlend * endBlend * (3 - 2 * endBlend);
    const angle = lerpAngle(anchorAngle, swimAngle, smoothEnd);
    bankX = lerp(1.0, bankX, smoothEnd);

    const lift = Math.sin(Math.PI * u);
    const speedNorm = clamp(speed / (fishLenPx * 6.0 + 1), 0.25, 1.45);

    return { x: p.x, y: p.y, angle, bankX, lift, speedNorm };
  }

  function getCoverRect(stageW, stageH, nativeW, nativeH, isPhone) {
    const scale = Math.max(stageW / nativeW, stageH / nativeH);
    const cw = nativeW * scale;
    const ch = nativeH * scale;
    let oy = (stageH - ch) * 0.5;
    // In a compact band (shorter than native aspect), nudge slightly so top label has clean breathing room
    if (isPhone && stageH < ch * 0.65) {
      oy += stageH * 0.04;
    }
    return { ox: (stageW - cw) * 0.5, oy, cw, ch };
  }

  function layoutMediaAndCallouts() {
    if (!S.root || !S.mediaMask || !S.stageW || !S.stageH) return;
    const W = S.stageW;
    const H = S.stageH;
    const isPhone = S.mode === 'phone';
    const natW = isPhone ? 720 : 1440;
    const natH = isPhone ? 1280 : 900;
    const cov = getCoverRect(W, H, natW, natH, isPhone);

    // Lock .wp-media-mask to exact cover rect so CSS masks align 1:1 with the whale media at any stage aspect
    S.mediaMask.style.left = cov.ox.toFixed(1) + 'px';
    S.mediaMask.style.top = cov.oy.toFixed(1) + 'px';
    S.mediaMask.style.width = cov.cw.toFixed(1) + 'px';
    S.mediaMask.style.height = cov.ch.toFixed(1) + 'px';

    layoutNet(cov, natW, natH);
  }

  function resizeCanvases() {
    if (!S.root || !S.fishCanvas || !S.eyeCanvas) return;
    const rect = S.root.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const changed = w !== S.stageW || h !== S.stageH || dpr !== S.dpr;
    S.stageW = w;
    S.stageH = h;
    S.dpr = dpr;
    layoutMediaAndCallouts();
    if (!changed) return;

    const isPhone = S.mode === 'phone';
    const cov = getCoverRect(w, h, isPhone ? 720 : 1440, isPhone ? 1280 : 900, isPhone);
    S.fishCanvas.width = Math.round(w * dpr);
    S.fishCanvas.height = Math.round(h * dpr);
    S.fishCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Eye canvas sits inside .wp-media-mask (which is cov.cw x cov.ch)
    S.eyeCanvas.width = Math.max(1, Math.round(cov.cw * dpr));
    S.eyeCanvas.height = Math.max(1, Math.round(cov.ch * dpr));
    S.eyeCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (S.loaded && S.anchors) renderOnce(performance.now());
  }

  function renderOnce(now) {
    if (!S.anchors || !S.fishCtx || !S.stageW || !S.stageH) return;
    const tPerf0 = performance.now();

    const mode = S.mode;
    const W = S.stageW;
    const H = S.stageH;
    const modeData = S.anchors[mode];
    const isPhone = mode === 'phone';
    const cov = getCoverRect(W, H, modeData.w, modeData.h, isPhone);
    const gap = S.lastFrameMs ? Math.min(0.2, (now - S.lastFrameMs) / 1000) : 0.016;
    const dt = S.lastFrameMs ? Math.min(0.05, (now - S.lastFrameMs) / 1000) : 0.016;
    S.lastFrameMs = now;
    if (!isStaticMode()) S.fallbackClock += dt;

    const phase = currentLoopPhase();
    const frame = sampleAnchors(mode, phase);
    if (!frame) return;

    // A canvas with nothing on it steps aside: cleared and laid over the page at full size it would cost every frame
    const ctx = S.fishCtx, bare = S.rv.fish <= 0 && S.rv.skin < 0.55;
    if (S.fishCanvas._off !== bare) {
      S.fishCanvas._off = bare;
      S.fishCanvas.style.display = bare ? 'none' : '';
    }
    if (!bare) ctx.clearRect(0, 0, W, H);

    // 1. Eye Blink Overlay (drawn on eyeCanvas inside .wp-media-mask, in cov local coords!)
    const ectx = S.eyeCtx;
    if (S.eyeCanvas._on !== S.blinkState.active) {
      S.eyeCanvas._on = S.blinkState.active;
      S.eyeCanvas.style.display = S.blinkState.active ? 'block' : 'none';
    }
    if (S.blinkState.active) ectx.clearRect(0, 0, cov.cw, cov.ch);
    if (S.blinkState.active) {
      const elapsed = (now - S.blinkState.startMs) / 1000;
      const delay = 0.40;
      const closeDur = 0.24;
      const holdDur = 0.18;
      const openDur = 0.36;
      const total = delay + closeDur + holdDur + openDur;

      if (elapsed >= total) {
        S.blinkState.active = false;
      } else if (elapsed > delay) {
        const bt = elapsed - delay;
        let amt = 0;
        if (bt < closeDur) {
          const p = bt / closeDur;
          amt = p * p * (3 - 2 * p);
        } else if (bt < closeDur + holdDur) {
          amt = 1.0;
        } else {
          const p = 1 - (bt - closeDur - holdDur) / openDur;
          amt = p * p * (3 - 2 * p);
        }

        const eyeImg = S.eyeImgs[mode];
        const eyeMeta = modeData.eyeCrop;
        if (eyeImg && eyeImg.complete && eyeImg.naturalWidth > 0 && eyeMeta && amt > 0.02) {
          const nFrames = eyeMeta.frames;
          const fIdx = clamp(Math.round(amt * (nFrames - 1)), 0, nFrames - 1);
          const scaleX = cov.cw / modeData.w;
          const scaleY = cov.ch / modeData.h;
          const dw = eyeMeta.w * scaleX;
          const dh = eyeMeta.h * scaleY;
          const ex = frame.eye.x * cov.cw;
          const ey = frame.eye.y * cov.ch;
          ectx.save();
          ectx.globalAlpha = clamp(amt * 2.4, 0, 1);
          ectx.drawImage(eyeImg, fIdx * eyeMeta.w, 0, eyeMeta.w, eyeMeta.h, ex - dw * 0.5, ey - dh * 0.5, dw, dh);
          ectx.restore();
        }
      }
    }

    stepStory(gap, cov, phase, now);   // real time, like the fish, even when frames are slow
    drawNet(phase);
    if (bare) return;

    // 2. Render 6 Golden Remoras + Warm Skin Glow + Contact Shadow (back to front)
    const staticNow = isStaticMode();
    const spritesMeta = S.anchors.sprites;
    const glowImg = S.sprites.glow;
    const shadowImg = S.sprites.shadow;

    for (let k = 0; k < DRAW_ORDER.length; k++) {
      const i = DRAW_ORDER[k];
      const anc = frame.fish[i];
      const spMeta = spritesMeta[i];
      const img = S.fishImgs[i];
      const st = S.fishState[i];

      const ancX = cov.ox + anc.x * cov.cw;
      const ancY = cov.oy + anc.y * cov.ch;
      const fishLenPx = anc.s * cov.cw;

      let drawX = ancX;
      let drawY = ancY;
      let drawAngle = anc.a;
      let bankX = 1.0;
      let lift = 0.0;
      let poseIdx = 1;

      if (st.swimming && !staticNow) {
        const tSwim = (now - st.startMs) / 1000 - st.delay;
        if (tSwim < 0) {
          poseIdx = 1;
        } else if (tSwim >= st.dur) {
          st.swimming = false;
          poseIdx = 1;
        } else {
          const u = tSwim / st.dur;
          const sw = evalSwimLoop(i, u, ancX, ancY, anc.a, fishLenPx, W, H, isPhone);
          drawX = sw.x;
          drawY = sw.y;
          drawAngle = sw.angle;
          bankX = sw.bankX;
          lift = sw.lift;
          st.posePhase = (st.posePhase + dt * SWIM_PROFILES[i].waveHz * sw.speedNorm * Math.PI * 2) % (Math.PI * 2);
          const swimFrame = Math.floor((st.posePhase / (Math.PI * 2)) * 8) % 8;
          poseIdx = u > 0.94 ? 1 : (3 + swimFrame);
        }
      } else if (!staticNow) {
        const swayVal = Math.sin(phase * Math.PI * 2 * spMeta.harm + spMeta.phase);
        poseIdx = swayVal < -0.38 ? 0 : (swayVal > 0.38 ? 2 : 1);
        drawAngle += swayVal * 0.018;
      }

      let glowPulse = 0;
      const extra = fishGlow(i);
      if (st.glowPulseStart >= 0) {
        const gp = (now - st.glowPulseStart) / 1000;
        if (gp >= 1.0) {
          st.glowPulseStart = -1;
        } else if (gp >= 0) {
          glowPulse = Math.sin(Math.PI * gp);
        }
      }

      glowPulse = Math.max(glowPulse, extra);

      st.curX = drawX;
      st.curY = drawY;
      st.curLen = fishLenPx;
      st.curAngle = drawAngle;
      st.bankX = bankX;

      const mSample = sampleMask(mode, (drawX - cov.ox) / cov.cw, (drawY - cov.oy) / cov.ch);
      const edgeVis = clamp(mSample.vis * 1.15, 0, 1) * fishIn(i);
      if (edgeVis <= 0.01) continue;

      const skinProx = clamp(0.18 + 0.82 * mSample.hit, 0, 1);
      const bright = spMeta.bright;

      // A. Warm golden skin glow hugging the whale's skin & throat grooves
      const depthScale = bright < 0.8 ? 0.58 : 1.0;
      const glowR = fishLenPx * (0.86 + 0.18 * lift + 0.15 * glowPulse);
      const glowAlpha = clamp((0.20 + 0.42 * bright) * depthScale * skinProx * (1.0 - 0.26 * lift) * (1.0 + 0.72 * glowPulse) * edgeVis, 0, 0.90);
      if (glowAlpha > 0.01) {
        ctx.save();
        ctx.translate(drawX, drawY + fishLenPx * (0.075 + 0.04 * lift));
        ctx.rotate(drawAngle);
        ctx.scale(1.32, 0.46);
        ctx.globalCompositeOperation = 'screen';
        ctx.globalAlpha = glowAlpha * 0.62;
        ctx.drawImage(glowImg, -glowR, -glowR, glowR * 2, glowR * 2);
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = glowAlpha * 0.24;
        const innerR = glowR * 0.56;
        ctx.drawImage(glowImg, -innerR, -innerR, innerR * 2, innerR * 2);
        ctx.restore();
      }

      // B. Grounded dark contact shadow directly beneath fish
      const shAlpha = 0.56 * (1.0 - 0.74 * lift) * skinProx * edgeVis;
      if (shAlpha > 0.01) {
        ctx.save();
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = shAlpha;
        ctx.translate(drawX + fishLenPx * 0.02, drawY + fishLenPx * (0.045 + 0.055 * lift));
        ctx.rotate(drawAngle);
        const sw = fishLenPx * 1.06;
        const sh = fishLenPx * 0.30;
        ctx.drawImage(shadowImg, -sw * 0.5, -sh * 0.5, sw, sh);
        ctx.restore();
      }

      // C. Draw sharp 2x golden remora sprite
      if (img && img.complete && img.naturalWidth > 0) {
        const cw = spMeta.cw;
        const ch = spMeta.ch;
        const col = poseIdx % spMeta.cols;
        const row = Math.floor(poseIdx / spMeta.cols);
        const drawW = fishLenPx * spMeta.lenRatio;
        const drawH = drawW * (ch / cw);

        ctx.save();
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = edgeVis * (bright < 0.8 ? 0.88 : 1.0);
        ctx.translate(drawX, drawY);
        ctx.rotate(drawAngle);
        ctx.scale(bankX, 1);
        ctx.drawImage(img, col * cw, row * ch, cw, ch, -drawW * 0.5, -drawH * 0.5, drawW, drawH);

        if (glowPulse > 0.01) {
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = glowPulse * 0.42 * edgeVis;
          ctx.drawImage(img, col * cw, row * ch, cw, ch, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
        }
        ctx.restore();
      }
    }

    drawStory(ctx, cov);

    const elapsedMs = performance.now() - tPerf0;
    if (S.perfSamples.length >= 120) S.perfSamples.shift();
    S.perfSamples.push(elapsedMs);
  }


  /* ---------- A forward pass, inside the whale ---------- */

  // The two real kinds of puzzle. Every answer is checked by solve() in the test script.
  const PUZZLES = [
    ['flip 10110 \u2192 ?', '01001'],
    ['2x + 6 = 14', 'x = 4'],
    ['reverse 11010 \u2192 ?', '01011'],
    ['3x \u2212 5 = 16', 'x = 7'],
    ['flip 00101 \u2192 ?', '11010'],
    ['5x = 2x + 18', 'x = 6'],
    ['reverse 10011 \u2192 ?', '11001'],
    ['x + 9 = 4x', 'x = 3']
  ];
  const LAYERS = 52;
  const CYCLE = 9.2;
  const NET_FILES = ['rest', 'rim', 'lit', 'gold'];
  // Where things are on the resting whale, in pixels of the video
  const SPOT = {
    wide: { mouth: [572, 417], hole: [1126, 238], ask: [716, 286] },
    phone: { mouth: [36, 584], hole: [446, 444], ask: [0, 0] }
  };
  const nets = { wide: null, phone: null };
  const tips = {
    whale: { el: null, on: false, until: 0, x: 0, y: 0, w: 0, h: 0, ax: 0, ay: 0 },
    lora: { el: null, on: false, until: 0, x: 0, y: 0, w: 0, h: 0, ax: 0, ay: 0 }
  };
  const hover = { type: '', index: -1, x: 0, y: 0, whale: 0, fish: [0, 0, 0, 0, 0, 0], check: 0 };
  const story = { on: false, t: 0, n: 0, sw: 2.1, ld: 2.6, gave: [0, 0, 0, 0, 0, 0], told: false, shy: 1, ask: null, front: -9 };
  const reply = { on: false, t: 0, img: null, r: 0, x: 0, y: 0, sure: true, shy: 1 };
  const intro = { whale: false, lora: false };
  const glyphs = new Map();
  let netMs = [];


  function loadNet(mode) {
    if (nets[mode] || typeof createImageBitmap !== 'function') return;
    const N = nets[mode] = { ready: false, img: {} };
    const get = (f, how) => fetch(S.base + f).then((r) => { if (!r.ok) throw new Error(f); return r[how](); });
    Promise.all([get('net.json', 'json'), ...NET_FILES.map((k) => get('net-' + k + '-' + mode + '.webp', 'blob')
      .then((b) => createImageBitmap(b)).then((b) => { N.img[k] = b; }))])
      .then(([data]) => { Object.assign(N, data[mode]); return buildNet(N, mode); })
      .then(() => {
        N.ready = true;
        if (S.mode === mode) {
          S.stageW = 0;
          resizeCanvases();
        }
      })
      .catch(() => { N.ready = false; N.failed = true; });
  }

  // One rib: a ring around the body, seen a little from the front. Returns its x at height v (0 top, 1 bottom).
  function ring(N, i) {
    const last = N.ribs.length - 1;
    const k = clamp(Math.floor(i), 0, last - 1);
    const x = N.ribs[k] + (N.ribs[k + 1] - N.ribs[k]) * (i - k);
    const u = clamp((x - N.x[0]) / (N.x[1] - N.x[0]), 0, 1) * (N.top.length - 1);
    const j = Math.min(Math.floor(u), N.top.length - 2);
    const top = lerp(N.top[j], N.top[j + 1], u - j), bot = lerp(N.bot[j], N.bot[j + 1], u - j);
    return { x, mid: (top + bot) / 2, half: (bot - top) / 2 };
  }

  async function buildNet(N, mode) {
    const [x0, y0, x1, y1] = N.box;
    const k = 0.25, mw = Math.round((x1 - x0) * k), mh = Math.round((y1 - y0) * k);
    const canvas = () => { const c = document.createElement('canvas'); c.width = mw; c.height = mh; return c; };
    N.k = k;
    N.mask = canvas(); N.maskCtx = N.mask.getContext('2d');
    N.grow = canvas(); N.growCtx = N.grow.getContext('2d');
    for (const p of N.nodes) p[3] = clamp((p[0] - N.nodes[0][0]) / (N.nodes[N.nodes.length - 1][0] - N.nodes[0][0]), 0, 1);
    N.goldMask = canvas(); N.goldCtx = N.goldMask.getContext('2d');
    // The strip of body that belongs to each rib, and a few more behind the last one
    N.bands = [];
    const edge = (i) => {
      const r = ring(N, i), P = [];
      for (let q = 0; q <= 10; q++) {
        const th = (q / 10 - 0.5) * Math.PI;
        P.push([(r.x + r.half * 0.36 * Math.cos(th) - x0) * k, (r.mid + r.half * 1.12 * Math.sin(th) - y0) * k]);
      }
      return P;
    };
    for (let i = 0; i < LAYERS + 8; i++) {
      const p = new Path2D(), A = edge(i - 0.55), B = edge(i + 0.55).reverse();
      A.concat(B).forEach((q, j) => (j ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])));
      p.closePath();
      const r = ring(N, i);
      N.bands.push({ p, l: r.x - 24, r: r.x + r.half * 0.36 + 30 });
    }
    // What each fish adds: gold that starts at the fish and spreads as the light moves on
    const f = S.anchors[mode], w = f.w, h = f.h;
    N.fishRib = [];
    N.cones = [];
    for (const q of f.frames[0].fish) {
      // One at a time, between frames, so that scrolling past stays smooth
      await new Promise((r) => (window.requestIdleCallback ? requestIdleCallback(r, { timeout: 300 }) : setTimeout(r, 30)));
      const fx = q.x * w, fy = q.y * h;
      let i = 0;
      for (; i < LAYERS + 6; i += 0.25) {
        const r = ring(N, i), s = clamp((fy - r.mid) / r.half, -1, 1);
        if (r.x + r.half * 0.36 * Math.sqrt(1 - s * s) >= fx) break;
      }
      N.fishRib.push(i);
      const c = canvas(), g = c.getContext('2d'), im = g.createImageData(mw, mh);
      for (let y = 0; y < mh; y++) for (let x = 0; x < mw; x++) {
        const dx = x / k + x0 - fx, dy = y / k + y0 - fy;
        const wide = 34 + Math.max(0, dx) * 0.62;
        im.data[(y * mw + x) * 4 + 3] = 235 * smooth((dx + 46) / 92) * Math.exp(-(dy * dy) / (wide * wide));
      }
      g.putImageData(im, 0, 0);
      N.cones.push(c);
    }
  }

  function layoutNet(cov, natW, natH) {
    const N = nets[S.mode], c = S.net;
    if (!N || !N.ready || !c) return;
    const [x0, y0, x1, y1] = N.box, k = cov.cw / natW;
    c.box.style.left = (x0 * k) + 'px';
    c.box.style.top = (y0 * k) + 'px';
    c.box.style.width = ((x1 - x0) * k) + 'px';
    c.box.style.height = ((y1 - y0) * k) + 'px';
    // Everything is made at the size of the screen once, so that a frame only copies pixels
    const q = Math.min(k * S.dpr, 1), w = Math.round((x1 - x0) * q), h = Math.round((y1 - y0) * q);
    if (N.w !== w || N.h !== h || c.mode !== S.mode) {
      N.w = w; N.h = h; N.fit = null; c.mode = S.mode;
      const now = () => S.mode === c.mode && N.w === w && N.h === h && N === nets[S.mode];
      const use = (b) => {
        if (!now()) return;
        N.fit = {};
        NET_FILES.forEach((n, i) => {
          N.fit[n] = b[i];
          c[n].width = w; c[n].height = h; c[n]._l = c[n]._r = 0; c[n]._part = undefined; c[n]._edge = 0;
        });
        for (const n of ['rest', 'rim']) c[n].getContext('2d').drawImage(N.fit[n], 0, 0, w, h);
        if (S.shown) renderOnce(performance.now());
      };
      Promise.all(NET_FILES.map((n) => createImageBitmap(N.img[n], { resizeWidth: w, resizeHeight: h, resizeQuality: 'high' })))
        .then(use, () => use(NET_FILES.map((n) => N.img[n])));
    }
    N.scale = k;
  }

  // How the whale has moved since the first picture of the video, as a transform
  function bodyMove(N, phase) {
    const M = N.move, f = (((phase % 1) + 1) % 1) * M.length, a = M[Math.floor(f) % M.length], b = M[(Math.floor(f) + 1) % M.length], t = f % 1;
    const m = new Array(6);
    for (let i = 0; i < 6; i++) m[i] = lerp(a[i], b[i], t);
    return m;
  }
  function onStage(p, cov) {
    const N = nets[S.mode], d = S.anchors[S.mode], m = N.now || [0, 0, 0, 0, 0, 0];
    const x = p[0] + m[0] + m[1] * p[0] + m[2] * p[1], y = p[1] + m[3] + m[4] * p[0] + m[5] * p[1];
    return [cov.ox + x / d.w * cov.cw, cov.oy + y / d.h * cov.ch];
  }

  // How bright rib i is when the light has reached rib f
  function lightAt(d) {
    return d < 0 ? Math.exp(-d * d / 1.6) : 0.8 * Math.exp(-d / 8) + 0.2 * Math.exp(-d / 24);
  }

  function stampLight(e, img, mask, l, r, W, H) {
    const g = e._g || (e._g = e.getContext('2d')), w = r - l, s = mask.width / W;
    // Clear what the last frame left, then lay the light down inside its mask
    if (e._r > e._l) g.clearRect(e._l, 0, e._r - e._l, H);
    e._l = l; e._r = r;
    if (w < 2) return;
    g.save();
    g.beginPath(); g.rect(l, 0, w, H); g.clip();
    const z = img.width / W;
    g.drawImage(img, l * z, 0, w * z, H * z, l, 0, w, H);
    g.globalCompositeOperation = 'destination-in';
    g.drawImage(mask, l * s, 0, w * s, mask.height, l, 0, w, H);
    g.restore();
  }

  // How far the lines around a node have grown. u: 0 at the nose, 1 at the tail.
  function nodeIn(u, grown) { return clamp((grown - 0.62 * u) / 0.38, 0, 1); }
  let blob = null;
  function drawGrowth(N, e, grown) {
    if (e._part === grown) return;
    e._part = grown < 1 ? grown : 0;
    const g = N.growCtx, k = N.k, [x0, y0] = N.box;
    if (!blob) {
      blob = document.createElement('canvas');
      blob.width = blob.height = 64;
      const b = blob.getContext('2d'), q = b.createRadialGradient(32, 32, 0, 32, 32, 32);
      q.addColorStop(0, '#000'); q.addColorStop(0.5, '#000'); q.addColorStop(1, 'rgba(0,0,0,0)');
      b.fillStyle = q; b.fillRect(0, 0, 64, 64);
    }
    g.clearRect(0, 0, N.grow.width, N.grow.height);
    for (const p of N.nodes) {
      const t = nodeIn(p[3], grown);
      if (t <= 0) continue;
      const r = (9 + 118 * smooth((t - 0.2) / 0.8)) * k;
      g.globalAlpha = smooth(t / 0.24);
      g.drawImage(blob, (p[0] - x0) * k - r, (p[1] - y0) * k - r, r * 2, r * 2);
    }
    const all = smooth((grown - 0.88) / 0.12);
    if (all > 0) { g.globalAlpha = all; g.fillRect(0, 0, N.grow.width, N.grow.height); }
    g.globalAlpha = 1;
    stampLight(e, N.fit.rest, N.grow, 0, N.w, N.w, N.h);
  }

  function drawNet(phase) {
    const N = nets[S.mode], el = S.net;
    if (!N || !N.ready || !N.scale) return;
    const t0 = performance.now();
    const [x0, y0] = N.box, k = N.scale, m = N.now = bodyMove(N, phase);
    // The lattice is still; only its box follows the body
    el.box.style.transform = `matrix(${(1 + m[1]).toFixed(5)},${m[4].toFixed(5)},${m[2].toFixed(5)},${(1 + m[5]).toFixed(5)},${((m[0] + m[1] * x0 + m[2] * y0) * k).toFixed(2)},${((m[3] + m[4] * x0 + m[5] * y0) * k).toFixed(2)})`;
    const setOp = (e, v) => { const o = v.toFixed(2); if (e._o !== o) { e._o = o; e.style.opacity = o; } };
    const grown = S.rv.net, seen = grown > 0.001;
    if (el.box._v !== seen) { el.box._v = seen; el.box.style.visibility = seen ? 'inherit' : 'hidden'; }
    if (!seen) return;
    // Before the body is there, the lattice is the only light
    setOp(el.rest, Math.min(1, lerp(1, isStaticMode() ? 0.78 : 0.64, S.rv.skin) + 0.3 * hover.whale));
    const whole = smooth((S.rv.skin - 0.55) / 0.4), f = story.front, live = whole > 0.01 && f > -3 && f < LAYERS + 34 && !!N.fit;
    const show = (e, on) => { if (e._v !== on) { e._v = on; e.style.visibility = on ? 'inherit' : 'hidden'; } };
    const gold = live && story.gave.some((v) => v > 0);
    // Once the whale is whole, its faint edge light is drawn into the lattice: one layer less in every frame
    const base = isStaticMode() ? 0.78 : 0.64, edge = !!N.fit && grown >= 1 && S.rv.skin >= 1;
    const rim = edge ? (0.6 - 0.06 / base) * hover.whale : S.rv.skin * (0.2 + 0.6 * hover.whale);
    show(el.rim, rim > 0.01);
    if (rim > 0.01) setOp(el.rim, rim);
    if (N.fit && (grown < 1 || el.rest._part)) drawGrowth(N, el.rest, grown);
    const kind = edge ? base : 0;
    if (N.fit && grown >= 1 && (el.rest._edge || 0) !== kind) {
      const e = el.rest, g = e._g || (e._g = e.getContext('2d'));
      e._edge = kind; e._l = 0; e._r = N.w;
      g.clearRect(0, 0, N.w, N.h);
      g.drawImage(N.fit.rest, 0, 0, N.w, N.h);
      if (edge) { g.globalAlpha = 0.2 / base; g.drawImage(N.fit.rim, 0, 0, N.w, N.h); g.globalAlpha = 1; }
    }
    if (grown < 1) el.rest._edge = 0;
    show(el.lit, live); show(el.gold, gold);
    if (live) { setOp(el.lit, whole); setOp(el.gold, whole); }
    if (live) {
      const M = N.maskCtx, W = N.w, H = N.h, q = W / (N.box[2] - x0);
      const fade = smooth((LAYERS + 34 - f) / 26);
      M.clearRect(0, 0, N.mask.width, N.mask.height);
      let l = 1e9, r = -1e9;
      for (let i = 0; i < N.bands.length; i++) {
        const a = lightAt(f - i) * fade;
        if (a < 0.03) continue;
        M.globalAlpha = Math.min(1, a);
        M.fill(N.bands[i].p);
        l = Math.min(l, N.bands[i].l); r = Math.max(r, N.bands[i].r);
      }
      M.globalAlpha = 1;
      l = clamp(Math.floor((l - x0) * q), 0, W); r = clamp(Math.ceil((r - x0) * q), 0, W);
      const stamp = (e, img, mask) => stampLight(e, img, mask, l, r, W, H);
      stamp(el.lit, N.fit.lit, N.mask);
      if (gold) {
        const G = N.goldCtx;
        G.globalCompositeOperation = 'source-over';
        G.clearRect(0, 0, N.mask.width, N.mask.height);
        for (let i = 0; i < 6; i++) if (story.gave[i] > 0) G.drawImage(N.cones[i], 0, 0);
        G.globalCompositeOperation = 'destination-in';
        G.drawImage(N.mask, 0, 0);
        stamp(el.gold, N.fit.gold, N.goldMask);
      }
    }
    noteMs(performance.now() - t0);
  }

  // The fish come last, one after the other
  function fishIn(i) { return S.rv.fish >= 1 ? 1 : smooth((S.rv.fish * 1.75 - [0.6, 0.3, 0, 0.45, 0.75, 0.7][i]) / 1); }

  function scene(v) {
    const r = S.rv, was = r.skin;
    r.net = v.net; r.skin = v.skin; r.fish = v.fish;
    if (was !== v.skin && S.body) S.body.style.opacity = v.skin >= 1 ? '' : v.skin.toFixed(3);
    if (v.fish < 0.02) for (const f of S.fishState) f.swimming = false;
  }
  // Where the body is now: the video's pixels as pixels of the stage, and the fish
  function whereabouts() {
    const N = nets[S.mode];
    if (!N || !N.ready || !N.fit || !S.stageW) return null;
    const d = S.anchors[S.mode], cov = getCoverRect(S.stageW, S.stageH, d.w, d.h, S.mode === 'phone');
    const ph = currentLoopPhase(), m = bodyMove(N, ph), k = cov.cw / d.w, l = cov.ch / d.h, a = sampleAnchors(S.mode, ph);
    return {
      N, mode: S.mode, rect: cov, k, deep: S.deep, eye: a.eye,
      m: [k * (1 + m[1]), l * m[4], k * m[2], l * (1 + m[5]), cov.ox + k * m[0], cov.oy + l * m[3]],
      fish: a.fish.map((f) => ({ x: cov.ox + f.x * cov.cw, y: cov.oy + f.y * cov.ch, a: f.a, len: f.s * cov.cw }))
    };
  }

  function fishGlow(i) {
    const N = nets[S.mode];
    let v = hover.fish[i] * 0.85;
    if (N && N.ready && story.gave[i] > 0) {
      const d = story.front - N.fishRib[i];
      v = Math.max(v, d < 1 ? smooth((d + 2) / 3) : Math.exp(-(d - 1) / 9));
    }
    return v;
  }

  /* The story's clock */
  function resetStory() {
    story.on = false; story.t = 0; story.front = -9; story.gave.fill(0); story.ask = null;
    reply.on = false;
  }
  function startStory(quick) {
    story.on = true; story.t = 0; story.told = false; story.front = -9; story.gave.fill(0);
    story.sw = quick ? 0.75 : 2.1; story.ld = quick ? 1.9 : 2.6;
    story.ask = null;
  }
  // The fish have just let go: bring the next question now, so that it passes while they are away.
  function hurryQuestion() {
    const N = nets[S.mode];
    if (!N || !N.ready || isStaticMode() || !story.on || S.host.classList.contains('coming')) return;
    if (story.t < story.sw) { story.sw = Math.min(story.sw, Math.max(story.t, 0) + 0.55); story.ld = 1.9; }
    else if (story.told) { story.n++; startStory(true); }
  }
  function fishAway(i, now) {
    const f = S.fishState[i];
    if (!f.swimming) return false;
    const t = (now - f.startMs) / 1000 - f.delay;
    return t > 0.12 && t < f.dur * 0.9;
  }

  // Is fish i the one that is being named now?
  function named(i) { return hover.type === 'fish' && hover.index === i || tips.lora.on && tips.lora.index === i; }

  function stepStory(dt, cov, phase, now) {
    // Hover fades. Also run while paused.
    const ease = 1 - Math.exp(-dt * 9), on = hover.type;
    hover.whale += ((on === 'whale' || tips.whale.on ? 1 : 0) - hover.whale) * ease;
    for (let i = 0; i < 6; i++) hover.fish[i] += ((named(i) ? 1 : 0) - hover.fish[i]) * ease;
    if (on && hover.x && now > hover.check) {
      hover.check = now + 220;
      const hit = hitTestClient(hover.x, hover.y, false);
      if (!hit || hit.type !== on || hit.index !== (on === 'fish' ? hover.index : undefined)) hoverAt(hit, hover.x, hover.y);
    }
    for (const k in tips) if (tips[k].on && tips[k].until && now > tips[k].until) dropTip(k);

    const N = nets[S.mode];
    if (!N || !N.ready || isStaticMode()) return;
    N.now = bodyMove(N, phase);
    if (S.rv.skin < 0.55) { if (story.on) resetStory(); if (tips.whale.on || tips.lora.on) dropTips(); return; }
    if (!story.on || story.told) warmGlyphs(story.on ? story.n + 1 : story.n, cov);
    if (!story.on) {
      if (S.host.classList.contains('coming') || S.opacity < 0.98) return;
      startStory(false);
      story.t = -0.35;
    }
    story.t += dt;
    const t = story.t, t0 = story.sw + 0.62;
    if (t > t0) {
      const was = story.front;
      story.front = -1 + (LAYERS + 1) * Math.pow((t - t0) / story.ld, 1.06);
      for (let i = 0; i < 6; i++) {
        const at = N.fishRib[i] - 2;
        if (was < at && story.front >= at && !fishAway(i, now)) story.gave[i] = 1;
      }
    }
    if (!story.told && t > t0 + story.ld) {
      story.told = true;
      // Unsure when most of the trained part was missing
      const sure = story.gave.reduce((a, b) => a + b, 0) >= 4;
      openReply(sure ? PUZZLES[story.n % PUZZLES.length][1] : '?', sure);
    }
    if (t > CYCLE - 2.1 + story.sw) { story.n++; startStory(false); }
    if (reply.on) { reply.t += dt; if (reply.t > 3.5) reply.on = false; }

    // Once per visit each label shows itself
    if (!intro.whale && t > 0.4 && !on) { intro.whale = true; showTip('whale', introSpot(cov), 2500); }
    else if (intro.whale && !intro.lora && t > 3.2 && !tips.whale.on && !on) { intro.lora = true; showTip('lora', fishSpot(1), 2500); }
  }
  function introSpot(cov) {
    const p = onStage(S.mode === 'phone' ? [250, 520] : [1010, 330], cov);
    return { x: p[0], y: p[1], index: -1 };
  }
  function fishSpot(i) { return { x: S.fishState[i].curX, y: S.fishState[i].curY, index: i }; }

  /* The question and the answer */
  function textFont(px) { return '600 ' + px + 'px Consolas, "SF Mono", Menlo, "DejaVu Sans Mono", monospace'; }
  function glyph(ch, px) {
    const key = ch + px + '@' + S.dpr;
    let g = glyphs.get(key);
    if (!g) {
      const c = document.createElement('canvas'), x = c.getContext('2d'), pad = 10, w = Math.ceil(px * 0.72) + pad * 2, h = Math.ceil(px * 1.4) + pad * 2;
      c.width = w * S.dpr; c.height = h * S.dpr;
      x.scale(S.dpr, S.dpr);
      x.font = textFont(px); x.textAlign = 'center'; x.textBaseline = 'middle';
      x.shadowColor = 'rgba(70, 190, 255, 0.95)'; x.shadowBlur = 9 * S.dpr;
      x.fillStyle = '#d9f3ff';
      x.fillText(ch, w / 2, h / 2);
      x.shadowBlur = 0;
      x.fillText(ch, w / 2, h / 2);
      g = { c, w, h };
      if (glyphs.size > 90) glyphs.clear();
      glyphs.set(key, g);
    }
    return g;
  }
  // Draw the letters of a coming question ahead of time, one per frame
  let warm = 0;
  function warmGlyphs(n, cov) {
    const text = PUZZLES[n % PUZZLES.length][0], ch = text[warm++ % text.length];
    if (ch !== ' ') glyph(ch, askSize(cov));
  }
  const askSize = (cov) => (S.mode === 'phone' ? 13 : Math.round(clamp(cov.cw * 0.0165, 14, 21)));
  function charWidth(px) {
    const x = S.fishCtx;
    x.save(); x.font = textFont(px);
    const w = x.measureText('0').width;
    x.restore();
    return w + 0.3;
  }
  function askLayout(cov) {
    const phone = S.mode === 'phone', text = PUZZLES[(isStaticMode() ? 0 : story.n) % PUZZLES.length][0];
    const px = askSize(cov), adv = charWidth(px), w = adv * text.length;
    let x, y;
    if (phone) { x = 16; y = S.stageH - 30; } else {   // phone: open water under the jaw
      const p = onStage(SPOT.wide.ask, cov);
      x = p[0] - w; y = p[1];
      // Stay clear of the section's text: slide along the snout
      const c = avoidRects().find((r) => r.text);
      if (c && c.b > y - px && c.t < y + px * 2 && c.r + 22 > x) { const go = c.r + 22 - x; x += go; y -= go * 0.36; }
    }
    return { text, px, adv, w, x, y, key: S.stageW + 'x' + S.stageH + S.mode };
  }
  function drawStory(ctx, cov) {
    const N = nets[S.mode];
    if (!N || !N.ready) return;
    const t0 = performance.now(), still = isStaticMode();
    if (!still && !story.on) return;
    const whole = still ? 1 : smooth((S.rv.skin - 0.55) / 0.4);
    if (!story.ask || story.ask.key !== S.stageW + 'x' + S.stageH + S.mode) story.ask = askLayout(cov);
    const A = story.ask, t = still ? 1.6 : story.t, phone = S.mode === 'phone';
    story.shy += ((overlapsTip(A.x - 8, A.y - A.px, A.w + 16, A.px * 2) ? 0.12 : 1) - story.shy) * (still ? 1 : 0.12);
    if (still || (t > -0.2 && t < story.sw + 1.25)) {
      const mouth = onStage(SPOT[S.mode].mouth, cov), n = A.text.length;
      const inn = still ? 1 : smooth((t + 0.2) / 0.7), far = still ? 0 : (1 - smooth((t + 0.2) / Math.max(0.9, story.sw))) * (phone ? 14 : 46);
      for (let i = 0; i < n; i++) {
        if (A.text[i] === ' ') continue;
        const bob = still ? 0 : Math.sin(t * 1.9 + i * 0.42) * 2.2;
        const sx = A.x + A.adv * (i + 0.5) - far * 0.55, sy = A.y - far * (phone ? -0.3 : 0.5) + bob;
        const u = still ? 0 : clamp((t - story.sw - i * 0.026) / 0.72, 0, 1), e = u * u * (3 - 2 * u) * 0.35 + u * u * 0.65;
        const bx = mouth[0] - (phone ? 16 : 74), by = lerp(sy, mouth[1], 0.8), ex = mouth[0] + cov.cw * 0.026, ey = mouth[1];
        const x = (1 - e) * (1 - e) * sx + 2 * e * (1 - e) * bx + e * e * ex, y = (1 - e) * (1 - e) * sy + 2 * e * (1 - e) * by + e * e * ey;
        const a = inn * (1 - smooth((e - 0.74) / 0.26)) * story.shy * whole, g = glyph(A.text[i], A.px), z = 1 - 0.62 * e;
        if (a < 0.01) continue;
        ctx.globalAlpha = a;
        ctx.drawImage(g.c, x - g.w * z / 2, y - g.h * z / 2, g.w * z, g.h * z);
      }
      ctx.globalAlpha = 1;
    }
    if (still && (!reply.img || reply.text !== PUZZLES[0][1] || reply.key !== S.mode + S.dpr)) openReply(PUZZLES[0][1], true);
    if (reply.on || still) drawReply(ctx, cov, still, whole);
    netMs[netMs.length - 1] += performance.now() - t0;
  }

  function openReply(text, sure) {
    const phone = S.mode === 'phone', px = sure ? (phone ? 13 : Math.round(clamp(S.stageW * 0.0152, 15, 19))) : (phone ? 16 : 22);
    const c = document.createElement('canvas'), g = c.getContext('2d');
    const r = Math.max(px * 1.15, text.length * px * 0.56 / 2 + px * 0.62), s = Math.ceil(r + 12), d = S.dpr;
    c.width = c.height = s * 2 * d;
    g.scale(d, d); g.translate(s, s);
    const body = g.createRadialGradient(-r * 0.2, -r * 0.25, r * 0.1, 0, 0, r);
    const tone = sure ? '150, 222, 255' : '120, 165, 200';
    body.addColorStop(0, 'rgba(6, 30, 58, 0.55)');
    body.addColorStop(0.72, 'rgba(8, 40, 74, 0.45)');
    body.addColorStop(0.93, `rgba(${tone}, ${sure ? 0.34 : 0.2})`);
    body.addColorStop(1, `rgba(${tone}, 0.05)`);
    g.fillStyle = body;
    g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill();
    g.lineCap = 'round';
    g.lineWidth = 1.1; g.strokeStyle = `rgba(${tone}, ${sure ? 0.62 : 0.34})`;
    g.beginPath(); g.arc(0, 0, r - 0.8, 0, 7); g.stroke();
    // Light on the wet edge: strong at the top left, a warm echo below when the fish helped
    g.lineWidth = 2; g.strokeStyle = `rgba(235, 250, 255, ${sure ? 0.85 : 0.4})`;
    g.beginPath(); g.arc(0, 0, r - 3.4, 3.55, 4.35); g.stroke();
    g.lineWidth = 1.5; g.strokeStyle = sure ? 'rgba(255, 200, 96, 0.75)' : 'rgba(150, 190, 220, 0.3)';
    g.beginPath(); g.arc(0, 0, r - 3, 0.35, 1.35); g.stroke();
    g.font = textFont(px); g.textAlign = 'center'; g.textBaseline = 'middle';
    g.shadowColor = sure ? 'rgba(255, 176, 52, 0.95)' : 'rgba(90, 150, 200, 0.6)'; g.shadowBlur = 8 * d;
    g.fillStyle = sure ? '#ffeec2' : 'rgba(172, 200, 222, 0.72)';
    g.fillText(text, 0, 0.5);
    g.shadowBlur = 0;
    if (sure) g.fillText(text, 0, 0.5);
    Object.assign(reply, { on: !isStaticMode(), t: 0, img: c, s, r, sure, text, key: S.mode + S.dpr });
  }
  function drawReply(ctx, cov, still, whole) {
    const phone = S.mode === 'phone', t = still ? 1.9 : reply.t, hole = onStage(SPOT[S.mode].hole, cov), r = reply.r;
    const up = 1 - Math.pow(1 - clamp(t / 2.2, 0, 1), 2.4), late = clamp((t - 2.95) / 0.5, 0, 1);
    const tx = phone ? Math.max(174, hole[0] - 98) : hole[0] - cov.cw * 0.028;
    const ty = phone ? r + 3 : Math.max(r + 8, hole[1] - cov.ch * 0.155);
    const x = lerp(hole[0], tx, phone ? Math.sqrt(up) : up) + Math.sin(t * 2.6) * 3 * up, y = lerp(hole[1] - 2, ty, up) - (still ? 0 : t * 1.5);
    const z = lerp(0.18, 1, smooth(t / 0.75)) * (1 + late * 0.16), a = smooth(t / 0.25) * (1 - smooth(late)) * (reply.sure ? 1 : 0.8) * whole;
    reply.x = x; reply.y = y;
    reply.shy += ((overlapsTip(x - r, y - r, r * 2, r * 2) ? 0.12 : 1) - reply.shy) * (still ? 1 : 0.12);
    if (a < 0.01) return;
    // Small bubbles that come along, smaller and slower
    for (let i = 0; i < (reply.sure ? 4 : 2); i++) {
      const q = clamp((t - 0.12 - i * 0.17) / 2.7, 0, 1);
      if (q <= 0 || q >= 1) continue;
      const v = 1 - Math.pow(1 - q, 1.8), br = [5.5, 3.2, 4.2, 2.4][i] * (phone ? 0.7 : 1);
      const bx = lerp(hole[0], tx, v * 0.7) + [1.05, -0.4, 0.5, 1.5][i] * r * v + Math.sin(t * 4 + i * 2) * 2.4, by = lerp(hole[1], ty + r * 0.9, v * 0.86);
      ctx.globalAlpha = a * 0.75 * reply.shy;
      ctx.strokeStyle = 'rgba(168, 226, 255, 0.9)'; ctx.lineWidth = 1;
      ctx.fillStyle = 'rgba(90, 170, 220, 0.18)';
      ctx.beginPath(); ctx.arc(bx, by, br, 0, 7); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(bx, by, br * 0.6, 3.6, 4.5); ctx.stroke();
    }
    ctx.globalAlpha = a * reply.shy;
    const s = reply.s * z;
    ctx.drawImage(reply.img, x - s, y - s * (1 + Math.sin(t * 5) * 0.012), s * 2, s * 2);
    ctx.globalAlpha = 1;
  }

  /* Labels */
  let avoidCache = null, avoidAt = 0;
  function avoidRects() {
    const now = performance.now();
    if (avoidCache && now - avoidAt < 700) return avoidCache;
    const b = S.root.getBoundingClientRect(), out = [];
    if (S.avoid) document.querySelectorAll(S.avoid).forEach((e) => {
      const r = e.getBoundingClientRect();
      if (r.width && r.height && r.bottom > 0 && r.top < innerHeight) {
        const text = e.classList.contains('copy');
        // On small screens the text's panel darkens the water just above it
        out.push({ l: r.left - b.left, t: r.top - b.top - (text && innerWidth <= 800 ? 44 : 0), r: r.right - b.left, b: r.bottom - b.top, text });
      }
    });
    avoidAt = now;
    out.view = { l: 8 - b.left, t: 8 - b.top, r: document.documentElement.clientWidth - 8 - b.left, b: innerHeight - 8 - b.top };
    return (avoidCache = out);
  }
  function overlapsTip(x, y, w, h) {
    for (const k in tips) {
      const p = tips[k];
      if (p.on && x < p.x + p.w && x + w > p.x && y < p.y + p.h && y + h > p.y) return true;
    }
    return false;
  }
  // The nearest place to the thing it names that hides neither that thing, nor the text, nor the other fish.
  function placeTip(kind, at) {
    const p = tips[kind], rects = avoidRects(), V = rects.view, w = p.w, h = p.h;
    const cov = getCoverRect(S.stageW, S.stageH, S.anchors[S.mode].w, S.anchors[S.mode].h, S.mode === 'phone');
    const A = story.ask, step = 12;
    let best = null;
    const hits = (x, y, l, t, r, b) => Math.max(0, Math.min(x + w, r) - Math.max(x, l)) * Math.max(0, Math.min(y + h, b) - Math.max(y, t)) / (w * h);
    const x0 = Math.max(V.l, at.x - w - 260), x1 = Math.min(V.r - w, at.x + 260), y0 = Math.max(V.t, at.y - h - 340), y1 = Math.min(V.b - h, at.y + 340);
    for (let y = y0; y <= y1; y += step) for (let x = x0; x <= x1; x += step) {
      const dx = Math.max(x - at.x, 0, at.x - x - w), dy = Math.max(y - at.y, 0, at.y - y - h);
      let cost = Math.hypot(dx, dy) + Math.abs(x + w / 2 - at.x) * 0.08;
      if (best && cost >= best.cost) continue;
      for (const r of rects) cost += 9000 * hits(x, y, r.l - 8, r.t - 6, r.r + 8, r.b + 6);
      if (best && cost >= best.cost) continue;
      for (let i = 0; i < 6; i++) {
        // Room for the fish to sway with the whale while the label stands still
        const f = S.fishState[i], own = i === at.index, a = f.curLen * 0.56 + 9, b = f.curLen * 0.16 + (own ? 16 : 7);
        const o = hits(x, y, f.curX - a, f.curY - b, f.curX + a, f.curY + b);
        if (o > 0) cost += own ? 4000 : 260 + 900 * o;
      }
      {
        // Open water first: the whale's label stays off the whale, a fish's label off the passing light if it can
        let n = 0;
        for (let j = 0; j < 4; j++) for (let k = 0; k < 3; k++) {
          if (sampleMask(S.mode, (x + w * j / 3 - cov.ox) / cov.cw, (y + h * k / 2 - cov.oy) / cov.ch).hit > 0.3) n++;
        }
        cost += n * (kind === 'whale' ? 160 : 16);
      }
      if (kind === 'lora') {
        const e = sampleAnchors(S.mode, 0).eye, ex = cov.ox + e.x * cov.cw, ey = cov.oy + e.y * cov.ch;
        cost += 700 * hits(x, y, ex - cov.cw * 0.06, ey - cov.cw * 0.04, ex + cov.cw * 0.06, ey + cov.cw * 0.04);
      }
      if (A) cost += 500 * hits(x, y, A.x - 20, A.y - A.px * 1.6, A.x + A.w + 26, A.y + A.px * 1.6);
      if (!best || cost < best.cost) best = { x, y, cost };
    }
    return best;
  }
  function showTip(kind, at, ms) {
    const p = tips[kind], other = tips[kind === 'whale' ? 'lora' : 'whale'];
    if (!p.el || !S.anchors) return;
    if (other.on) dropTip(kind === 'whale' ? 'lora' : 'whale');
    if (!p.w || p.mode !== S.mode) { p.w = p.el.offsetWidth; p.h = p.el.offsetHeight; p.mode = S.mode; }
    const b = placeTip(kind, at);
    if (!b) return;
    p.x = Math.round(b.x); p.y = Math.round(b.y); p.ax = at.x; p.ay = at.y; p.index = at.index;
    p.until = ms ? performance.now() + ms : 0;
    p.el.style.transform = `translate(${p.x}px, ${p.y}px)`;
    p.el.classList.add('wp-on');
    p.on = true;
    if (ms) { clearTimeout(p.timer); p.timer = setTimeout(() => { if (p.until && performance.now() >= p.until - 5) { dropTip(kind); ensureLoop(); } }, ms); }
  }
  function dropTip(kind) {
    const p = tips[kind];
    p.on = false; p.until = 0;
    if (p.el) p.el.classList.remove('wp-on');
  }
  function dropTips() { dropTip('whale'); dropTip('lora'); hover.type = ''; hover.index = -1; hover.whale = 0; hover.fish.fill(0); avoidCache = null; }
  function hoverAt(hit, cx, cy) {
    const type = hit ? hit.type : '', index = hit && type === 'fish' ? hit.index : -1;
    if (!type) {
      if (hover.type) { dropTip(hover.type === 'fish' ? 'lora' : 'whale'); hover.type = ''; hover.index = -1; ensureLoop(); }
      return;
    }
    const kind = type === 'fish' ? 'lora' : 'whale', p = tips[kind], same = hover.type === type && hover.index === index;
    hover.x = cx; hover.y = cy;
    // The whale's label follows the pointer in steps, so that it can be read
    if (same && p.on && (type === 'fish' || Math.hypot(hit.x - p.ax, hit.y - p.ay) < 70)) return;
    hover.type = type; hover.index = index;
    if (type === 'fish') intro.lora = intro.whale = true;
    showTip(kind, type === 'fish' ? fishSpot(index) : { x: hit.x, y: hit.y, index: -1 }, 0);
    ensureLoop();
  }
  function touchTip(hit) {
    intro.whale = intro.lora = true;
    if (hit.type === 'fish') { showTip('lora', fishSpot(hit.index), 3000); hover.fish[hit.index] = 1; }
    else showTip('whale', { x: hit.x, y: hit.y, index: -1 }, 3000);
    ensureLoop();
  }
  // While paused, the loop runs only as long as a hover fade is on its way.
  function hoverMoving() {
    if (!S.shown || S.failed) return false;
    const near = (v, on) => Math.abs(v - (on ? 1 : 0)) < 0.02;
    if (!near(hover.whale, hover.type === 'whale' || tips.whale.on)) return true;
    for (let i = 0; i < 6; i++) if (!near(hover.fish[i], named(i))) return true;
    return false;
  }
  function noteMs(v) { if (netMs.length >= 240) netMs.shift(); netMs.push(v); }
  function netDebug() {
    const a = netMs.slice().sort((x, y) => x - y), N = nets[S.mode];
    return {
      ready: !!(N && N.ready), t: +story.t.toFixed(2), front: +story.front.toFixed(1), n: story.n % PUZZLES.length, gave: story.gave.slice(), told: story.told,
      on: story.on, reply: reply.on ? { t: +reply.t.toFixed(2), text: reply.text, x: reply.x, y: reply.y, r: reply.r } : null, ask: story.ask, puzzles: PUZZLES,
      tips: { whale: tips.whale.on, lora: tips.lora.on }, ms: a.length ? { p50: a[a.length >> 1], p95: a[Math.floor(a.length * 0.95)], max: a[a.length - 1] } : null
    };
  }

  function tick(now) {
    S.rafId = 0;
    if (!shouldRunLoop(now)) return;
    renderOnce(now);
    if (shouldRunLoop(now)) {
      S.rafId = requestAnimationFrame(tick);
    }
  }

  function ensureLoop() {
    if (!S.rafId && shouldRunLoop(performance.now())) {
      S.lastFrameMs = 0;
      S.rafId = requestAnimationFrame(tick);
    }
  }

  function stopLoop() {
    if (S.rafId) {
      cancelAnimationFrame(S.rafId);
      S.rafId = 0;
    }
  }

  function isBlockedAt(clientX, clientY) {
    const topEl = document.elementFromPoint(clientX, clientY);
    if (!topEl) return false;
    return !!topEl.closest(BLOCKED_SEL);
  }

  function hitTestClient(clientX, clientY, isTouch) {
    if (!S.root || !S.anchors || !S.stageW || !S.stageH || S.rv.skin < 0.6) return null;
    const rect = S.root.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    if (x < 0 || y < 0 || x > rect.width || y > rect.height) return null;

    // 1. Check the 6 fish first (front-to-back)
    const pad = isTouch ? 18 : 10;
    for (let k = DRAW_ORDER.length - 1; k >= 0; k--) {
      const i = DRAW_ORDER[k];
      const st = S.fishState[i];
      if (!st || !st.curLen) continue;
      const dx = x - st.curX;
      const dy = y - st.curY;
      const ca = Math.cos(-st.curAngle), sa = Math.sin(-st.curAngle);
      const lx = dx * ca - dy * sa;
      const ly = dx * sa + dy * ca;
      const rx = st.curLen * 0.56 + pad;
      const ry = Math.max(st.curLen * 0.22, 11) + pad;
      if ((lx * lx) / (rx * rx) + (ly * ly) / (ry * ry) <= 1.0) {
        return { type: 'fish', index: i, x, y };
      }
    }

    // 2. Check exact whale body silhouette mask
    const modeData = S.anchors[S.mode];
    const cov = getCoverRect(rect.width, rect.height, modeData.w, modeData.h, S.mode === 'phone');
    const mnx = (x - cov.ox) / cov.cw;
    const mny = (y - cov.oy) / cov.ch;
    const m = sampleMask(S.mode, mnx, mny);
    if (m.hit >= 0.35) {
      return { type: 'whale', x, y };
    }
    return null;
  }

  function dispatchWhaleSound() {
    const ev = new CustomEvent('gamesound', { detail: { name: 'whale_click' }, bubbles: true });
    if (S.host && S.host.isConnected) {
      S.host.dispatchEvent(ev);
    } else {
      window.dispatchEvent(ev);
    }
  }

  function handleActivation(hit) {
    if (!hit) return;
    const now = performance.now();
    if (hit.type === 'fish') {
      window.dispatchEvent(new CustomEvent('whalefishclick', { detail: { index: hit.index } }));
    }

    if (isStaticMode()) {
      if (S.fishState.some((f) => f.glowPulseStart >= 0 && now - f.glowPulseStart < 1100)) return;
      if (hit.type === 'fish') {
        S.fishState[hit.index].glowPulseStart = now;
      } else {
        for (let i = 0; i < 6; i++) S.fishState[i].glowPulseStart = now;
      }
      dispatchWhaleSound();
      ensureLoop();
      return;
    }

    if (isAnySwimming()) {
      if (hit.type === 'fish') {
        S.fishState[hit.index].glowPulseStart = now;
        dispatchWhaleSound();
        ensureLoop();
      }
      return;
    }

    dispatchWhaleSound();

    if (hit.type === 'fish') {
      const st = S.fishState[hit.index];
      st.swimming = true;
      st.startMs = now;
      st.delay = 0;
      st.dur = SWIM_PROFILES[hit.index].dur;
    } else {
      const order = [0, 1, 2, 3, 4, 5].sort((a, b) => {
        const da = Math.hypot(S.fishState[a].curX - hit.x, S.fishState[a].curY - hit.y);
        const db = Math.hypot(S.fishState[b].curX - hit.x, S.fishState[b].curY - hit.y);
        return da - db;
      });
      for (let rank = 0; rank < 6; rank++) {
        const idx = order[rank];
        const st = S.fishState[idx];
        st.swimming = true;
        st.startMs = now;
        st.delay = rank * 0.088;
        st.dur = SWIM_PROFILES[idx].dur;
      }
      S.blinkState.active = true;
      S.blinkState.startMs = now;
    }

    hurryQuestion();
    ensureLoop();
  }

  function triggerFailure() {
    if (S.failed) return;
    S.failed = true;
    hide();
    if (typeof S.onError === 'function') S.onError();
  }

  function loadVideoForMode(mode) {
    if (!S.video || S.videoModeLoaded === mode || S.failed) return;
    S.videoModeLoaded = mode;
    S.videoPlaying = false;
    S.videoFailed = false;
    S.video.pause();
    S.video.classList.remove('wp-playing');
    S.video.poster = S.base + 'whale-' + mode + '.webp';
    S.video.innerHTML = '';

    const sWebm = document.createElement('source');
    sWebm.src = S.base + 'whale-' + mode + '.webm';
    sWebm.type = 'video/webm';

    const sMp4 = document.createElement('source');
    sMp4.src = S.base + 'whale-' + mode + '.mp4';
    sMp4.type = 'video/mp4';

    let errs = 0;
    const onSrcErr = () => {
      errs++;
      if (errs >= 2) {
        S.videoFailed = true;
        S.videoPlaying = false;
        S.video.classList.remove('wp-playing');
      }
    };
    sWebm.addEventListener('error', onSrcErr);
    sMp4.addEventListener('error', onSrcErr);

    S.video.appendChild(sWebm);
    S.video.appendChild(sMp4);
    S.video.load();
  }

  function updateModeClass() {
    if (!S.root || !S.portraitMQ) return;
    const newMode = S.portraitMQ.matches ? 'phone' : 'wide';
    const changed = newMode !== S.mode;
    S.mode = newMode;
    S.root.classList.toggle('wp-phone', newMode === 'phone');
    if (changed) {
      S.stageW = 0;
      resizeCanvases();
      if (S.loaded && !S.failed) {
        if (S.still) {
          S.stillReady = false;
          S.still.src = S.base + 'whale-' + newMode + '.webp';
        }
        applySilhouetteMask();
        ensureEyeImgLoaded(newMode);
        loadNet(newMode);
        dropTips();
        if (!isStaticMode() && S.shown) scheduleVideoStart();
        if (S.anchors) renderOnce(performance.now());
        syncPlayback();
      }
    }
  }

  function ensureEyeImgLoaded(mode) {
    if (S.eyeImgs[mode]) return;
    const img = new Image();
    img.decoding = 'async';
    img.src = S.base + 'eye-' + mode + '.webp';
    S.eyeImgs[mode] = img;
  }

  function startLazyLoad() {
    if (S.loaded || S.failed || !S.mounted) return;
    S.loaded = true;
    const mode = S.mode;

    // 1. Load & pre-decode crisp still immediately (off critical scroll frames)
    S.still.src = S.base + 'whale-' + mode + '.webp';
    if (typeof S.still.decode === 'function') S.still.decode().catch(() => {});

    // 2. Load anchors.json & 6 remora strips + eye blink strip
    if (!S.sprites) S.sprites = makeGlowSprites();
    ensureEyeImgLoaded(mode);

    fetch(S.base + 'anchors.json')
      .then((r) => {
        if (!r.ok) throw new Error('anchors HTTP ' + r.status);
        return r.json();
      })
      .then((data) => {
        if (!data || !data.wide || !data.phone) throw new Error('anchors invalid');
        S.anchors = data;
        S.maskHitArr.wide = decodeMaskHex(data.wide.mask);
        S.maskHitArr.phone = decodeMaskHex(data.phone.mask);
        applySilhouetteMask();
        for (let i = 0; i < 6; i++) {
          const sp = data.sprites && data.sprites[i];
          if (!sp) continue;
          const img = new Image();
          img.decoding = 'async';
          img.onload = () => {
            if (S.shown) renderOnce(performance.now());
          };
          img.src = S.base + sp.file;
          S.fishImgs[i] = img;
        }
        loadNet(S.mode);
        S.stageW = 0;
        resizeCanvases();
        if (S.shown) {
          renderOnce(performance.now());
          ensureLoop();
        }
        if (S.stillReady && typeof S.onReady === 'function') S.onReady();
      })
      .catch(() => {
        triggerFailure();
      });

    if (S.shown) syncPlayback();
  }

  function clearVideoTimer() {
    if (S.videoTimer) {
      clearTimeout(S.videoTimer);
      S.videoTimer = 0;
    }
  }

  function scheduleVideoStart() {
    clearVideoTimer();
    if (!S.mounted || !S.loaded || S.failed || !S.shown || !S.inView || document.hidden || isStaticMode()) return;
    const startNow = () => {
      S.videoTimer = 0;
      if (!S.mounted || !S.shown || !S.inView || document.hidden || isStaticMode() || S.failed) return;
      loadVideoForMode(S.mode);
      if (S.video && !S.videoFailed) {
        try {
          const p = S.video.play();
          if (p && typeof p.catch === 'function') {
            p.catch(() => {
              S.videoPlaying = false;
              S.video.classList.remove('wp-playing');
            });
          }
        } catch (_) {}
      }
    };
    // Defer initial video decoder setup slightly so fast scrolling straight past stop 5 never stalls a frame
    if (S.videoModeLoaded !== S.mode) {
      S.videoTimer = setTimeout(startNow, 160);
    } else {
      startNow();
    }
  }

  function syncPlayback() {
    if (!S.mounted || !S.loaded || S.failed) return;

    const active = S.shown && S.inView && !document.hidden;
    if (!active) {
      clearVideoTimer();
      if (S.video) S.video.pause();
      stopLoop();
      return;
    }

    if (isStaticMode()) {
      resetStory();
      clearVideoTimer();
      if (S.video) {
        S.video.pause();
        S.video.classList.remove('wp-playing');
        S.videoPlaying = false;
      }
      for (let i = 0; i < 6; i++) S.fishState[i].swimming = false;
      S.blinkState.active = false;
      if (S.anchors) renderOnce(performance.now());
      if (!isAnyGlowPulsing(performance.now())) stopLoop();
      return;
    }

    scheduleVideoStart();
    ensureLoop();
  }

  function bindDocumentEvents() {
    if (S.docBound) return;
    S.docBound = true;

    document.addEventListener('pointermove', (e) => {
      if (S.pointerDown && S.pointerDown.id === e.pointerId) {
        if (Math.hypot(e.clientX - S.pointerDown.x, e.clientY - S.pointerDown.y) >= 10 ||
            Math.abs(window.scrollY - S.pointerDown.sy) >= 10) {
          S.pointerDown = null;
        }
      }
      if (e.pointerType !== 'mouse') return;
      if (!S.shown || S.opacity <= 0.25 || S.failed || e.buttons || isBlockedAt(e.clientX, e.clientY)) {
        setHoverCursor(false);
        hoverAt(null);
        return;
      }
      const hit = hitTestClient(e.clientX, e.clientY, false);
      setHoverCursor(!!hit);
      hoverAt(hit, e.clientX, e.clientY);
    }, { passive: true });

    document.addEventListener('pointerdown', (e) => {
      if (!S.shown || S.opacity <= 0.25 || S.failed) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (isBlockedAt(e.clientX, e.clientY)) return;
      S.pointerDown = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        sy: window.scrollY,
        t: performance.now(),
        isTouch: e.pointerType === 'touch'
      };
    }, { passive: true });

    document.addEventListener('pointerup', (e) => {
      if (!S.pointerDown || S.pointerDown.id !== e.pointerId) return;
      const pd = S.pointerDown;
      S.pointerDown = null;
      if (!S.shown || S.opacity <= 0.25 || S.failed) return;
      const dist = Math.hypot(e.clientX - pd.x, e.clientY - pd.y);
      const dScroll = Math.abs(window.scrollY - pd.sy);
      const dtMs = performance.now() - pd.t;
      if (dist >= 10 || dScroll >= 10 || dtMs >= 350) return;
      const sel = window.getSelection ? window.getSelection().toString() : '';
      if (sel && sel.trim().length > 0) return;
      if (isBlockedAt(e.clientX, e.clientY)) return;
      const hit = hitTestClient(e.clientX, e.clientY, pd.isTouch);
      if (hit) {
        if (pd.isTouch) touchTip(hit);
        handleActivation(hit);
      }
    }, { passive: true });

    document.documentElement.addEventListener('pointerleave', () => { setHoverCursor(false); hoverAt(null); });

    document.addEventListener('pointercancel', (e) => {
      if (S.pointerDown && S.pointerDown.id === e.pointerId) S.pointerDown = null;
    }, { passive: true });

    window.addEventListener('blur', () => {
      S.pointerDown = null;
      setHoverCursor(false);
      hoverAt(null);
    });
  }

  function applyOpacity(op) {
    const s = op < 0.999 ? String(op) : '';
    if (S.mediaMask) S.mediaMask.style.opacity = s;
    if (S.fishCanvas) S.fishCanvas.style.opacity = s;
    if (S.callouts) S.callouts.style.opacity = s;
  }

  function mount(element, opts) {
    if (!element) throw new Error('whalePiece.mount: element is required');
    injectStyles();

    if (S.io) { S.io.disconnect(); S.io = null; }
    if (S.ro) { S.ro.disconnect(); S.ro = null; }
    stopLoop();

    let base = (opts && opts.base != null) ? String(opts.base) : 'media/';
    if (base && !base.endsWith('/')) base += '/';

    S.host = element;
    S.base = base;
    S.onError = (opts && typeof opts.onError === 'function') ? opts.onError : null;
    S.onReady = (opts && typeof opts.onReady === 'function') ? opts.onReady : null;
    S.avoid = (opts && opts.avoid) ? String(opts.avoid) : '';
    S.loaded = false;
    S.stillReady = false;
    S.failed = false;
    S.shown = false;
    S.opacity = 0;
    S.videoModeLoaded = null;
    S.videoPlaying = false;
    S.videoFailed = false;
    S.anchors = null;
    S.fishImgs = [null, null, null, null, null, null];
    S.eyeImgs = { wide: null, phone: null };
    S.blinkState = { active: false, startMs: 0 };
    S.perfSamples = [];
    S.stageW = 0;
    S.stageH = 0;
    initFishStates();

    S.portraitMQ = window.matchMedia(PORTRAIT_QUERY);
    S.reducedMQ = window.matchMedia(REDUCED_QUERY);
    S.reducedMotion = S.reducedMQ.matches;
    S.mode = S.portraitMQ.matches ? 'phone' : 'wide';

    // Build DOM — ZERO media src attributes set until preload() or show() is first called!
    const root = document.createElement('div');
    root.className = 'wp-root' + (S.mode === 'phone' ? ' wp-phone' : '');

    const mediaClip = document.createElement('div');
    mediaClip.className = 'wp-media-clip';

    const mediaMask = document.createElement('div');
    mediaMask.className = 'wp-media-mask';

    const still = document.createElement('img');
    still.className = 'wp-still';
    still.alt = 'Deep-ocean blue whale with six golden remoras clinging to its throat and flank';
    still.draggable = false;
    still.addEventListener('load', () => {
      S.stillReady = true;
      if (S.anchors && typeof S.onReady === 'function') S.onReady();
    });
    still.addEventListener('error', () => {
      if (S.loaded) triggerFailure();
    });

    const video = document.createElement('video');
    video.className = 'wp-video';
    video.muted = true;
    video.loop = true;
    video.playsInline = true;
    video.setAttribute('muted', '');
    video.setAttribute('loop', '');
    video.setAttribute('playsinline', '');
    video.preload = 'none';
    video.setAttribute('aria-hidden', 'true');

    video.addEventListener('playing', () => {
      if (!isStaticMode() && S.shown) {
        S.videoPlaying = true;
        S.videoFailed = false;
        video.classList.add('wp-playing');
      }
    });
    video.addEventListener('error', () => {
      S.videoFailed = true;
      S.videoPlaying = false;
      video.classList.remove('wp-playing');
    });

    const eyeCanvas = document.createElement('canvas');
    eyeCanvas.className = 'wp-eye-canvas';
    eyeCanvas.setAttribute('aria-hidden', 'true');

    const body = document.createElement('div');
    body.className = 'wp-body';
    // Light of the deep: an overlay that dims the skin toward the belly and adds the water's own color
    const deep = document.createElement('canvas');
    deep.className = 'wp-deep';
    deep.width = 40;
    deep.height = 25;
    body.append(still, video, eyeCanvas, deep);
    mediaMask.appendChild(body);
    const net = { box: document.createElement('div'), mode: '' };
    net.box.className = 'wp-net';
    for (const n of NET_FILES) {
      net[n] = document.createElement('canvas');
      net[n].width = net[n].height = 1;
      net.box.appendChild(net[n]);
    }
    mediaMask.appendChild(net.box);
    mediaClip.appendChild(mediaMask);

    const fishCanvas = document.createElement('canvas');
    fishCanvas.className = 'wp-fish-canvas';
    fishCanvas.setAttribute('aria-hidden', 'true');

    const callouts = document.createElement('div');
    callouts.className = 'wp-callouts';
    callouts.innerHTML =
      '<div class="wp-tip wp-tip-whale"><b>NVIDIA Nemotron 3 Nano</b>Frozen: 31.6 billion parameters</div>' +
      '<div class="wp-tip wp-tip-lora"><b>LoRA adapter</b>Trained: 880 million parameters, 2.7%</div>';

    root.appendChild(mediaClip);
    root.appendChild(fishCanvas);
    root.appendChild(callouts);

    element.innerHTML = '';
    element.appendChild(root);

    S.root = root;
    S.mediaMask = mediaMask;
    S.body = body;
    S.deep = deep;
    S.still = still;
    S.video = video;
    S.eyeCanvas = eyeCanvas;
    S.eyeCtx = eyeCanvas.getContext('2d');
    S.fishCanvas = fishCanvas;
    S.fishCtx = fishCanvas.getContext('2d');
    S.callouts = callouts;
    S.net = net;
    tips.whale.el = callouts.querySelector('.wp-tip-whale');
    tips.lora.el = callouts.querySelector('.wp-tip-lora');
    S.mounted = true;

    applyOpacity(0);
    bindDocumentEvents();

    S.io = new IntersectionObserver(
      (entries) => {
        S.inView = entries.some((e) => e.isIntersecting);
        syncPlayback();
      },
      { threshold: 0.02 }
    );
    S.io.observe(root);

    if (typeof ResizeObserver !== 'undefined') {
      S.ro = new ResizeObserver(() => resizeCanvases());
      S.ro.observe(root);
    }
    window.addEventListener('resize', resizeCanvases, { passive: true });
    document.addEventListener('visibilitychange', syncPlayback);
    S.portraitMQ.addEventListener('change', updateModeClass);
    S.reducedMQ.addEventListener('change', () => {
      S.reducedMotion = S.reducedMQ.matches;
      syncPlayback();
    });

    resizeCanvases();
  }

  function preload() {
    if (!S.mounted || S.failed) return;
    if (!S.loaded) startLazyLoad();
  }

  function isReady() {
    return !S.failed && S.stillReady && !!S.anchors;
  }

  function show(opacity) {
    if (!S.mounted || S.failed) return;
    const op = (opacity === undefined || opacity === null) ? 1 : clamp(Number(opacity), 0, 1);
    if (op <= 0) {
      hide();
      return;
    }
    const wasShown = S.shown;
    S.shown = true;
    S.opacity = op;
    S.root.classList.add('wp-visible');
    applyOpacity(op);

    if (!S.loaded) {
      startLazyLoad();
    } else if (!wasShown) {
      resizeCanvases();
      if (S.anchors) renderOnce(performance.now());
      syncPlayback();
    }
  }

  function hide() {
    if (!S.mounted) return;
    if (!S.shown && S.opacity === 0) return;
    clearVideoTimer();
    S.shown = false;
    S.opacity = 0;
    S.pointerDown = null;
    setHoverCursor(false);
    dropTips();
    resetStory();
    applyOpacity(0);
    S.root.classList.remove('wp-visible');
    if (S.video) S.video.pause();
    stopLoop();
  }

  function pause(on) {
    S.userPaused = !!on;
    syncPlayback();
  }

  const api = { mount, preload, isReady, show, hide, pause, scene, body: whereabouts, nodeIn, fishIn, bare: () => typeof createImageBitmap !== 'function' || !!(nets[S.mode] && nets[S.mode].failed) };
  Object.defineProperty(api, '_debug', {
    enumerable: false,
    value: () => ({
      loaded: S.loaded,
      stillReady: S.stillReady,
      failed: S.failed,
      shown: S.shown,
      opacity: S.opacity,
      mode: S.mode,
      videoPlaying: S.videoPlaying,
      videoFailed: S.videoFailed,
      swimming: isAnySwimming(),
      blinking: S.blinkState.active,
      stageW: S.stageW,
      stageH: S.stageH,
      fishStates: S.fishState.map((f, i) => ({ i, swimming: f.swimming, x: Math.round(f.curX), y: Math.round(f.curY) })),
      avgFrameMs: S.perfSamples.length ? +(S.perfSamples.reduce((a, b) => a + b, 0) / S.perfSamples.length).toFixed(3) : 0,
      maxFrameMs: S.perfSamples.length ? +Math.max(...S.perfSamples).toFixed(3) : 0,
      samples: S.perfSamples.length,
      net: netDebug()
    })
  });

  window.whalePiece = api;
})();
