/* whale-piece.js — Self-contained interactive Blue Whale & Golden Remoras module
 * API: window.whalePiece = { mount(element, { base, onError, onReady }), preload(), isReady(), show(opacity), hide(), pause(on) }
 * - Loads nothing until preload() or show() is first called; shows the still immediately.
 * - Stops video & animation completely while hidden, out of view, paused, or reduced-motion.
 * - Seamless edge masking & lighten blend: preserves page sea color, zero dark patch or sliver.
 * - Live Canvas2D golden remoras (2x sharp) tracked to per-frame anchors.json, < 3 ms/frame.
 * - Document-level click/tap/hover via elementFromPoint so overlays under page text stay interactive
 *   without blocking links, buttons, text selection, or touch scrolling.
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
.wp-media-mask {
  position: absolute;
  inset: 0;
  pointer-events: none;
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
.wp-root.wp-phone .wp-media-mask {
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
.wp-fish-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
}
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
.wp-lines {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
  overflow: visible;
}
.wp-lines-phone { display: none; }
.wp-root.wp-phone .wp-lines-wide { display: none; }
.wp-root.wp-phone .wp-lines-phone { display: block; }
.wp-label {
  position: absolute;
  font-family: "Segoe UI", -apple-system, BlinkMacSystemFont, "Inter", "Helvetica Neue", Arial, sans-serif;
  font-size: clamp(11px, 0.94vw, 14px);
  line-height: 1.3;
  letter-spacing: 0.005em;
  white-space: nowrap;
  text-shadow: 0 2px 12px rgba(2, 10, 24, 0.96);
  pointer-events: none;
}
.wp-label-whale {
  right: 31.5%;
  top: 11.2%;
  text-align: right;
  font-weight: 500;
  color: rgba(222, 238, 248, 0.92);
}
.wp-label-lora {
  right: 38.5%;
  top: 87.1%;
  text-align: right;
  font-weight: 600;
  color: #ebb84d;
}
.wp-root.wp-phone .wp-label {
  font-size: clamp(11px, 2.95vw, 15px);
}
.wp-root.wp-phone .wp-label-whale {
  left: 50%;
  right: auto;
  top: 21.2%;
  transform: translateX(-50%);
  text-align: center;
}
.wp-root.wp-phone .wp-label-lora {
  left: 6.5%;
  right: auto;
  top: 64.4%;
  text-align: left;
}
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
    still: null,
    video: null,
    eyeCanvas: null,
    eyeCtx: null,
    fishCanvas: null,
    fishCtx: null,
    callouts: null,
    wideSvg: null,
    phoneSvg: null,
    lblWhale: null,
    lblLora: null,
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
    return false;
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
          const rightFade = clamp((0.995 - nx) / 0.135, 0, 1);
          a *= rightFade;
        }
        const p = idx * 4;
        d[p] = 0;
        d[p + 1] = 0;
        d[p + 2] = 0;
        d[p + 3] = Math.round(clamp(a, 0, 1) * 255);
      }
    }
    rctx.putImageData(img, 0, 0);

    // Upscale 2x and apply soft organic feather so whale edge melts into any sea color with zero dark halo
    const out = document.createElement('canvas');
    out.width = m.w * 2;
    out.height = m.h * 2;
    const octx = out.getContext('2d');
    octx.imageSmoothingEnabled = true;
    octx.filter = isPhone ? 'blur(2.6px)' : 'blur(3.2px)';
    octx.drawImage(raw, 0, 0, out.width, out.height);
    // Reinforce inner core to 100% solid while keeping feathered outer silhouette
    octx.filter = isPhone ? 'blur(1.2px)' : 'blur(1.4px)';
    octx.drawImage(raw, 0, 0, out.width, out.height);
    octx.filter = 'none';

    const url = out.toDataURL('image/png');
    S.silMasks[mode] = url;
    return url;
  }

  function applySilhouetteMask() {
    if (!S.mediaMask || !S.anchors) return;
    const url = buildSilhouetteMask(S.mode);
    if (!url) return;
    const val = `url("${url}")`;
    S.mediaMask.style.webkitMaskImage = val;
    S.mediaMask.style.maskImage = val;
    S.mediaMask.style.webkitMaskComposite = 'source-over';
    S.mediaMask.style.maskComposite = 'add';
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

    // Update compact callout positions & SVG leader lines when container is shorter than native aspect
    if (isPhone && S.phoneSvg && S.lblWhale && S.lblLora) {
      if (H < cov.ch * 0.65) {
        const bx = cov.ox + (535 / 720) * cov.cw;
        const by = cov.oy + (431 / 1280) * cov.ch;
        const fx = cov.ox + (349 / 720) * cov.cw;
        const fy = cov.oy + (768 / 1280) * cov.ch;

        S.lblWhale.style.left = '12px';
        S.lblWhale.style.right = 'auto';
        S.lblWhale.style.top = '4px';
        S.lblWhale.style.bottom = 'auto';
        S.lblWhale.style.transform = 'none';
        S.lblWhale.style.textAlign = 'left';
        S.lblWhale.style.fontSize = '10.5px';

        S.lblLora.style.left = '12px';
        S.lblLora.style.right = 'auto';
        S.lblLora.style.top = 'auto';
        S.lblLora.style.bottom = '4px';
        S.lblLora.style.textAlign = 'left';
        S.lblLora.style.fontSize = '11px';

        const topY1 = 11;
        const topX1 = Math.min(262, bx - 12);
        const botY1 = H - 20;
        const botX1 = Math.max(60, Math.min(fx - 14, W * 0.42));

        S.phoneSvg.setAttribute('viewBox', `0 0 ${W} ${H}`);
        S.phoneSvg.setAttribute('preserveAspectRatio', 'none');
        S.phoneSvg.innerHTML =
          `<line x1="${topX1.toFixed(1)}" y1="${topY1.toFixed(1)}" x2="${bx.toFixed(1)}" y2="${by.toFixed(1)}" stroke="rgba(176, 214, 232, 0.48)" stroke-width="1.15" />` +
          `<circle cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="2.6" fill="rgba(202, 232, 246, 0.88)" />` +
          `<line x1="${botX1.toFixed(1)}" y1="${botY1.toFixed(1)}" x2="${fx.toFixed(1)}" y2="${fy.toFixed(1)}" stroke="rgba(238, 178, 66, 0.60)" stroke-width="1.15" />` +
          `<circle cx="${fx.toFixed(1)}" cy="${fy.toFixed(1)}" r="2.6" fill="rgba(248, 198, 86, 0.94)" />`;
      } else {
        S.lblWhale.style.cssText = '';
        S.lblLora.style.cssText = '';
        S.phoneSvg.setAttribute('viewBox', '0 0 720 1280');
        S.phoneSvg.setAttribute('preserveAspectRatio', 'xMidYMid slice');
        S.phoneSvg.innerHTML =
          '<line x1="360" y1="306" x2="535" y2="431" stroke="rgba(176, 214, 232, 0.44)" stroke-width="1.8" />' +
          '<circle cx="535" cy="431" r="4.4" fill="rgba(202, 232, 246, 0.86)" />' +
          '<line x1="278" y1="818" x2="349" y2="768" stroke="rgba(238, 178, 66, 0.58)" stroke-width="1.8" />' +
          '<circle cx="349" cy="768" r="4.4" fill="rgba(248, 198, 86, 0.94)" />';
      }
    } else if (!isPhone && S.wideSvg && S.lblWhale && S.lblLora) {
      if (H < cov.ch * 0.92) {
        // Compact tablet band using wide whale (full uncropped snout, clear of top/bottom!)
        const bx = cov.ox + (1261 / 1440) * cov.cw;
        const by = cov.oy + (217 / 900) * cov.ch;
        const fx = cov.ox + (1238 / 1440) * cov.cw;
        const fy = cov.oy + (562 / 900) * cov.ch;

        S.lblWhale.style.left = 'auto';
        S.lblWhale.style.right = '36%';
        S.lblWhale.style.top = '10px';
        S.lblWhale.style.bottom = 'auto';
        S.lblWhale.style.fontSize = '13px';

        S.lblLora.style.left = 'auto';
        S.lblLora.style.right = '44%';
        S.lblLora.style.top = 'auto';
        S.lblLora.style.bottom = '10px';
        S.lblLora.style.fontSize = '13px';

        const topX1 = W * 0.65;
        const topY1 = 19;
        const botX1 = W * 0.57;
        const botY1 = H - 18;

        S.wideSvg.setAttribute('viewBox', `0 0 ${W} ${H}`);
        S.wideSvg.setAttribute('preserveAspectRatio', 'none');
        S.wideSvg.innerHTML =
          `<line x1="${topX1.toFixed(1)}" y1="${topY1.toFixed(1)}" x2="${bx.toFixed(1)}" y2="${by.toFixed(1)}" stroke="rgba(176, 214, 232, 0.48)" stroke-width="1.15" />` +
          `<circle cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="2.6" fill="rgba(202, 232, 246, 0.88)" />` +
          `<line x1="${botX1.toFixed(1)}" y1="${botY1.toFixed(1)}" x2="${fx.toFixed(1)}" y2="${fy.toFixed(1)}" stroke="rgba(238, 178, 66, 0.60)" stroke-width="1.15" />` +
          `<circle cx="${fx.toFixed(1)}" cy="${fy.toFixed(1)}" r="2.6" fill="rgba(248, 198, 86, 0.94)" />`;
      } else {
        S.lblWhale.style.cssText = '';
        S.lblLora.style.cssText = '';
        S.wideSvg.setAttribute('viewBox', '0 0 1440 900');
        S.wideSvg.setAttribute('preserveAspectRatio', 'xMidYMid slice');
        S.wideSvg.innerHTML =
          '<line x1="994" y1="111" x2="1261" y2="217" stroke="rgba(176, 214, 232, 0.44)" stroke-width="1.15" />' +
          '<circle cx="1261" cy="217" r="2.6" fill="rgba(202, 232, 246, 0.86)" />' +
          '<line x1="894" y1="794" x2="1238" y2="562" stroke="rgba(238, 178, 66, 0.58)" stroke-width="1.15" />' +
          '<circle cx="1238" cy="562" r="2.6" fill="rgba(248, 198, 86, 0.94)" />';
      }
    }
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
    const dt = S.lastFrameMs ? Math.min(0.05, (now - S.lastFrameMs) / 1000) : 0.016;
    S.lastFrameMs = now;
    if (!isStaticMode()) S.fallbackClock += dt;

    const phase = currentLoopPhase();
    const frame = sampleAnchors(mode, phase);
    if (!frame) return;

    const ctx = S.fishCtx;
    ctx.clearRect(0, 0, W, H);

    // 1. Eye Blink Overlay (drawn on eyeCanvas inside .wp-media-mask, in cov local coords!)
    const ectx = S.eyeCtx;
    ectx.clearRect(0, 0, cov.cw, cov.ch);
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
      if (st.glowPulseStart >= 0) {
        const gp = (now - st.glowPulseStart) / 1000;
        if (gp >= 1.0) {
          st.glowPulseStart = -1;
        } else if (gp >= 0) {
          glowPulse = Math.sin(Math.PI * gp);
        }
      }

      st.curX = drawX;
      st.curY = drawY;
      st.curLen = fishLenPx;
      st.curAngle = drawAngle;
      st.bankX = bankX;

      const mSample = sampleMask(mode, (drawX - cov.ox) / cov.cw, (drawY - cov.oy) / cov.ch);
      const edgeVis = clamp(mSample.vis * 1.15, 0, 1);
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

    const elapsedMs = performance.now() - tPerf0;
    if (S.perfSamples.length >= 120) S.perfSamples.shift();
    S.perfSamples.push(elapsedMs);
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
    if (!S.root || !S.anchors || !S.stageW || !S.stageH) return null;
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

    if (isStaticMode()) {
      if (isAnyGlowPulsing(now)) return;
      if (hit.type === 'fish') {
        S.fishState[hit.index].glowPulseStart = now;
      } else {
        for (let i = 0; i < 6; i++) S.fishState[i].glowPulseStart = now;
      }
      dispatchWhaleSound();
      ensureLoop();
      return;
    }

    if (isAnySwimming()) return;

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
      if (!S.shown || S.opacity <= 0.25 || S.failed || e.buttons) {
        setHoverCursor(false);
        return;
      }
      if (isBlockedAt(e.clientX, e.clientY)) {
        setHoverCursor(false);
        return;
      }
      const hit = hitTestClient(e.clientX, e.clientY, false);
      setHoverCursor(!!hit);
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
      if (hit) handleActivation(hit);
    }, { passive: true });

    document.addEventListener('pointercancel', (e) => {
      if (S.pointerDown && S.pointerDown.id === e.pointerId) S.pointerDown = null;
    }, { passive: true });

    window.addEventListener('blur', () => {
      S.pointerDown = null;
      setHoverCursor(false);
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

    mediaMask.appendChild(still);
    mediaMask.appendChild(video);
    mediaMask.appendChild(eyeCanvas);
    mediaClip.appendChild(mediaMask);

    const fishCanvas = document.createElement('canvas');
    fishCanvas.className = 'wp-fish-canvas';
    fishCanvas.setAttribute('aria-hidden', 'true');

    const callouts = document.createElement('div');
    callouts.className = 'wp-callouts';
    callouts.innerHTML =
      '<svg class="wp-lines wp-lines-wide" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
        '<line x1="994" y1="111" x2="1261" y2="217" stroke="rgba(176, 214, 232, 0.44)" stroke-width="1.15" />' +
        '<circle cx="1261" cy="217" r="2.6" fill="rgba(202, 232, 246, 0.86)" />' +
        '<line x1="894" y1="794" x2="1238" y2="562" stroke="rgba(238, 178, 66, 0.58)" stroke-width="1.15" />' +
        '<circle cx="1238" cy="562" r="2.6" fill="rgba(248, 198, 86, 0.94)" />' +
      '</svg>' +
      '<svg class="wp-lines wp-lines-phone" viewBox="0 0 720 1280" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
        '<line x1="360" y1="306" x2="535" y2="431" stroke="rgba(176, 214, 232, 0.44)" stroke-width="1.8" />' +
        '<circle cx="535" cy="431" r="4.4" fill="rgba(202, 232, 246, 0.86)" />' +
        '<line x1="278" y1="818" x2="349" y2="768" stroke="rgba(238, 178, 66, 0.58)" stroke-width="1.8" />' +
        '<circle cx="349" cy="768" r="4.4" fill="rgba(248, 198, 86, 0.94)" />' +
      '</svg>' +
      '<div class="wp-label wp-label-whale">NVIDIA Nemotron 3 Nano, 31.6 billion parameters</div>' +
      '<div class="wp-label wp-label-lora">LoRA trains about 880 million, 2.7%</div>';

    root.appendChild(mediaClip);
    root.appendChild(fishCanvas);
    root.appendChild(callouts);

    element.innerHTML = '';
    element.appendChild(root);

    S.root = root;
    S.mediaMask = mediaMask;
    S.still = still;
    S.video = video;
    S.eyeCanvas = eyeCanvas;
    S.eyeCtx = eyeCanvas.getContext('2d');
    S.fishCanvas = fishCanvas;
    S.fishCtx = fishCanvas.getContext('2d');
    S.callouts = callouts;
    S.wideSvg = callouts.querySelector('.wp-lines-wide');
    S.phoneSvg = callouts.querySelector('.wp-lines-phone');
    S.lblWhale = callouts.querySelector('.wp-label-whale');
    S.lblLora = callouts.querySelector('.wp-label-lora');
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
    applyOpacity(0);
    S.root.classList.remove('wp-visible');
    if (S.video) S.video.pause();
    stopLoop();
  }

  function pause(on) {
    S.userPaused = !!on;
    syncPlayback();
  }

  const api = { mount, preload, isReady, show, hide, pause };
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
      samples: S.perfSamples.length
    })
  });

  window.whalePiece = api;
})();
