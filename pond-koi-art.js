/*
 * pond-koi-art.js
 * Standalone Vector Koi Art & Skin Registry for Pond.
 *
 * Uses the exact same smooth vector spine, midpoint-quadratic body curve,
 * translucent bezier fins, soft floor shadow, and radial glow style as PondLook.
 *
 * Art is strictly decoupled from game rules and unlock logic (see pond-rules.js).
 * Another task can drop in new koi skins via PondKoiArt.registerSkin(def).
 */
window.PondKoiArt = (() => {
  'use strict';

  const TAU = Math.PI * 2;
  const FRAMES = 20;
  const N = 18;

  // Sleek koi proportions: longer torpedo body, fuller shoulders, tapered peduncle
  const KOI_SPEC = { body: 0.72, wide: 0.172, a: 0.48, b: 0.86, ped: 0.032, amp: 0.064, k: 2.75, len: 1.08 };

  const DEFAULT_SKINS = [
    {
      id: 'ogon',
      name: 'Yamabuki Ogon',
      palette: {
        back: '#f5b82e',
        belly: '#fff4c8',
        primary: '#ffd966',
        secondary: '#d48d18',
        fin: 'rgba(255,222,126,0.72)',
        rim: 'rgba(255,246,210,0.75)',
        eye: '#382204',
        glow: '#ffd873',
        barbel: '#ffe599'
      },
      pattern: 'ogon'
    },
    {
      id: 'kohaku',
      name: 'Kohaku',
      palette: {
        back: '#eef4f5',
        belly: '#ffffff',
        primary: '#e24932',
        secondary: '#ff7d63',
        fin: 'rgba(232,244,246,0.74)',
        rim: 'rgba(255,255,255,0.78)',
        eye: '#141e26',
        glow: '#ff9c82',
        barbel: '#f6d4cc'
      },
      pattern: 'kohaku'
    },
    {
      id: 'tancho',
      name: 'Tancho',
      palette: {
        back: '#f0f6f8',
        belly: '#ffffff',
        primary: '#dc2b38',
        secondary: '#d4e4ea',
        fin: 'rgba(235,246,250,0.75)',
        rim: 'rgba(255,255,255,0.82)',
        eye: '#121b22',
        glow: '#ff8a92',
        barbel: '#f4f8fa'
      },
      pattern: 'tancho'
    },
    {
      id: 'sanke',
      name: 'Taisho Sanke',
      palette: {
        back: '#eef4f4',
        belly: '#ffffff',
        primary: '#e04730',
        secondary: '#18202c',
        fin: 'rgba(230,242,244,0.74)',
        rim: 'rgba(255,255,255,0.76)',
        eye: '#101822',
        glow: '#ffb088',
        barbel: '#f5e2dc'
      },
      pattern: 'sanke'
    },
    {
      id: 'asagi',
      name: 'Asagi',
      palette: {
        back: '#6d9ec2',
        belly: '#c6dfee',
        primary: '#e46348',
        secondary: '#2d5375',
        fin: 'rgba(236,128,100,0.72)',
        rim: 'rgba(216,240,252,0.70)',
        eye: '#112233',
        glow: '#7fd0e8',
        barbel: '#f0a690'
      },
      pattern: 'asagi'
    },
    {
      id: 'showa',
      name: 'Showa',
      palette: {
        back: '#1c2432',
        belly: '#334054',
        primary: '#e44a32',
        secondary: '#f2f7f7',
        fin: 'rgba(230,240,244,0.68)',
        rim: 'rgba(235,245,248,0.72)',
        eye: '#ffd670',
        glow: '#ff8e72',
        barbel: '#e8eff2'
      },
      pattern: 'showa'
    },
    {
      id: 'matsuba',
      name: 'Kin Matsuba',
      palette: {
        back: '#e8ad2c',
        belly: '#ffe9a6',
        primary: '#ffe07d',
        secondary: '#5e3f0e',
        fin: 'rgba(248,208,112,0.72)',
        rim: 'rgba(255,242,196,0.72)',
        eye: '#2b1b05',
        glow: '#ffd666',
        barbel: '#ffe088'
      },
      pattern: 'matsuba'
    },
    {
      id: 'kumonryu',
      name: 'Kumonryu',
      palette: {
        back: '#1a2636',
        belly: '#2f435a',
        primary: '#eaf4f7',
        secondary: '#5982a1',
        fin: 'rgba(214,238,246,0.68)',
        rim: 'rgba(218,240,248,0.75)',
        eye: '#6fe0e6',
        glow: '#88d4e8',
        barbel: '#d6eef5'
      },
      pattern: 'kumonryu'
    },
    {
      id: 'platinum',
      name: 'Platinum Ogon',
      palette: {
        back: '#c8dde6',
        belly: '#ffffff',
        primary: '#ffffff',
        secondary: '#8cb3c4',
        fin: 'rgba(222,244,250,0.78)',
        rim: 'rgba(255,255,255,0.88)',
        eye: '#152a38',
        glow: '#c2f0f7',
        barbel: '#ffffff'
      },
      pattern: 'platinum'
    },
    {
      id: 'kinshowa',
      name: 'Kin Showa',
      palette: {
        back: '#151c28',
        belly: '#2b3446',
        primary: '#f6c23e',
        secondary: '#e04234',
        fin: 'rgba(255,216,120,0.70)',
        rim: 'rgba(255,232,164,0.76)',
        eye: '#ffe699',
        glow: '#ffd873',
        barbel: '#ffd873'
      },
      pattern: 'kinshowa'
    }
  ];

  const registry = new Map();
  const spriteCache = new Map();
  const glowCache = new Map();
  const imgCache = new Map();

  function registerSkin(def) {
    if (!def || !def.id) return;
    registry.set(def.id, { ...def });
    for (const key of Array.from(spriteCache.keys())) {
      if (key.startsWith(def.id + ':')) spriteCache.delete(key);
    }
    if (typeof def.image === 'string') {
      const im = new Image();
      im.src = def.image;
      imgCache.set(def.id, im);
    }
  }

  function registerSkins(list) {
    if (Array.isArray(list)) list.forEach(registerSkin);
  }

  DEFAULT_SKINS.forEach(registerSkin);

  function getSkin(id) {
    return registry.get(id) || registry.get('ogon');
  }

  function listSkins() {
    return Array.from(registry.values());
  }

  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  function getGlow(col) {
    if (glowCache.has(col)) return glowCache.get(col);
    const c = makeCanvas(64, 64);
    const g = c.getContext('2d');
    const G = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    G.addColorStop(0.06, col + '6b');
    G.addColorStop(0.45, col + '29');
    G.addColorStop(0.94, col + '00');
    g.fillStyle = G;
    g.fillRect(0, 0, 64, 64);
    glowCache.set(col, c);
    return c;
  }

  // Same smooth 18-segment spline math as PondLook
  function spine(L, ph) {
    const S = KOI_SPEC, pts = [];
    let norm = 0;
    for (let i = 1; i < 40; i++) {
      const u = i / 40;
      norm = Math.max(norm, u ** S.a * (1 - u) ** S.b);
    }
    const nose = 0.5 * L, len = S.body * L;
    const at = u => Math.sin(ph - u * S.k) * S.amp * L * (0.1 + 0.9 * u * u) - Math.sin(ph) * S.amp * L * 0.12 * (1 - u);
    for (let i = 0; i <= N; i++) {
      const u = i / N, e = 0.5 - 0.5 * Math.cos(u * Math.PI), v = u * 0.5 + e * 0.5;
      pts.push({
        u: v,
        x: nose - v * len,
        y: at(v),
        w: S.wide * L * (v ** S.a * (1 - v) ** S.b) / norm + S.ped * L * v
      });
    }
    for (let i = 0; i <= N; i++) {
      const p = pts[i], q = pts[Math.min(N, i + 1)], r = pts[Math.max(0, i - 1)];
      const dx = q.x - r.x, dy = q.y - r.y, d = Math.hypot(dx, dy) || 1;
      p.nx = dy / d; p.ny = -dx / d;
    }
    const sample = u => {
      let k = 0;
      while (k < N - 1 && pts[k].u < u) k++;
      return pts[k];
    };
    return { pts, sample, S, len, nose };
  }

  function loop(g, P) {
    const n = P.length;
    g.beginPath();
    g.moveTo((P[n - 1][0] + P[0][0]) / 2, (P[n - 1][1] + P[0][1]) / 2);
    for (let i = 0; i < n; i++) {
      const a = P[i], b = P[(i + 1) % n];
      g.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    }
    g.closePath();
  }

  function bodyPath(g, s) {
    const P = [];
    for (let i = 1; i <= N; i++) { const p = s.pts[i]; P.push([p.x + p.nx * p.w, p.y + p.ny * p.w]); }
    for (let i = N; i >= 1; i--) { const p = s.pts[i]; P.push([p.x - p.nx * p.w, p.y - p.ny * p.w]); }
    const a = s.pts[1];
    P.push([s.nose + a.w * 0.05, a.y - a.w * 0.56], [s.nose + a.w * 0.05, a.y + a.w * 0.56]);
    loop(g, P);
  }

  function paintFins(g, L, ph, s, C) {
    const end = s.pts[N], tx = end.x, ty = end.y;
    const sw = Math.sin(ph - s.S.k - 1.05), sw2 = Math.sin(ph - s.S.k - 2.15), flap = Math.sin(ph - 1.15);

    g.fillStyle = C.fin;
    g.strokeStyle = C.rim;
    g.lineWidth = Math.max(0.7, L * 0.018);

    // Wide rounded koi pectoral fins
    for (const side of [-1, 1]) {
      const p = s.sample(0.28);
      const bx = p.x, by = p.y + side * p.w * 0.78;
      const fl = 0.25 * L, fw = 0.145 * L, f = flap * side * L * 0.025;
      g.beginPath();
      g.moveTo(bx + fw * 0.34, by - side * p.w * 0.18);
      g.bezierCurveTo(bx + fw * 0.28, by + side * fw * 0.95 + f, bx - fl * 0.48, by + side * fw * 1.42 + f * 1.6, bx - fl, by + side * fw * 0.92 + f * 2.0);
      g.bezierCurveTo(bx - fl * 0.98, by + side * fw * 0.32 + f, bx - fl * 0.52, by + side * fw * 0.02, bx - fw * 0.42, by - side * p.w * 0.24);
      g.closePath();
      g.fill();
    }

    // Small pelvic fins near rear belly
    for (const side of [-1, 1]) {
      const p = s.sample(0.62);
      const bx = p.x, by = p.y + side * p.w * 0.72;
      const fl = 0.12 * L, fw = 0.075 * L, f = flap * side * L * 0.014;
      g.beginPath();
      g.moveTo(bx + fw * 0.2, by);
      g.bezierCurveTo(bx - fl * 0.25, by + side * fw * 1.15 + f, bx - fl * 0.85, by + side * fw * 0.95 + f, bx - fl, by + side * fw * 0.2);
      g.closePath();
      g.fill();
    }

    // Flowing deeply forked koi caudal tail
    const l = 0.34 * L, sp_ = 0.195 * L, y1 = ty + sw * 0.062 * L, y2 = ty + sw2 * 0.095 * L, w = end.w;
    g.beginPath();
    g.moveTo(tx + 0.03 * L, ty - w * 0.95);
    g.bezierCurveTo(tx - l * 0.32, y1 - sp_ * 0.42, tx - l * 0.58, y2 - sp_ * 1.12, tx - l, y2 - sp_ * 0.96);
    g.bezierCurveTo(tx - l * 1.06, y2 - sp_ * 0.48, tx - l * 0.64, y2 - sp_ * 0.18, tx - l * 0.50, y1);
    g.bezierCurveTo(tx - l * 0.64, y2 + sp_ * 0.18, tx - l * 1.06, y2 + sp_ * 0.48, tx - l, y2 + sp_ * 0.96);
    g.bezierCurveTo(tx - l * 0.58, y2 + sp_ * 1.12, tx - l * 0.32, y1 + sp_ * 0.42, tx + 0.03 * L, ty + w * 0.95);
    g.closePath();
    g.fill();

    // Subtle tapered koi barbels (whiskers) at snout
    const head = s.pts[1];
    g.strokeStyle = C.barbel || C.rim;
    g.lineWidth = Math.max(0.8, L * 0.02);
    for (const side of [-1, 1]) {
      const bx = s.nose - 0.01 * L, by = head.y + side * head.w * 0.55;
      g.beginPath();
      g.moveTo(bx, by);
      g.quadraticCurveTo(bx + 0.045 * L, by + side * 0.055 * L, bx + 0.015 * L, by + side * 0.095 * L);
      g.stroke();
    }
  }

  // Helper to paint an organic spine-following koi patch inside the clipped body
  function blob(g, s, u, lat, rx, ry, col, alpha = 1) {
    const p = s.sample(u);
    const p2 = s.sample(Math.min(0.98, u + 0.06));
    const ang = Math.atan2(p.y - p2.y, p.x - p2.x);
    const cx = p.x + p.nx * p.w * lat;
    const cy = p.y + p.ny * p.w * lat;
    g.save();
    g.globalAlpha = alpha;
    g.translate(cx, cy);
    g.rotate(ang);
    g.fillStyle = col;
    g.beginPath();
    g.ellipse(0, 0, rx * s.len, ry * p.w, 0, 0, TAU);
    g.fill();
    g.restore();
  }

  function paintMarkings(g, skin, s, L, ph) {
    const C = skin.palette;
    const pat = skin.pattern || 'ogon';

    if (typeof skin.paintMarkings === 'function') {
      skin.paintMarkings(g, s, L, ph);
      return;
    }

    if (pat === 'ogon' || pat === 'platinum') {
      // Sleek metallic dorsal sheen + soft flank shimmer
      blob(g, s, 0.36, -0.18, 0.28, 0.52, C.primary, 0.55);
      blob(g, s, 0.68, 0.10, 0.22, 0.42, C.secondary, 0.22);
    } else if (pat === 'kohaku') {
      // Classic bold crimson hi saddles on pure white
      blob(g, s, 0.22, -0.10, 0.17, 0.92, C.primary, 0.96);
      blob(g, s, 0.56, 0.14, 0.19, 0.95, C.primary, 0.96);
      blob(g, s, 0.84, -0.05, 0.11, 0.78, C.primary, 0.94);
    } else if (pat === 'tancho') {
      // Pure snow-white body with one crisp crimson crown circle
      const p = s.sample(0.18);
      g.fillStyle = C.primary;
      g.beginPath();
      g.arc(p.x, p.y, p.w * 0.56, 0, TAU);
      g.fill();
      blob(g, s, 0.58, 0, 0.26, 0.45, C.secondary, 0.28);
    } else if (pat === 'sanke') {
      // White base + vermilion saddles + crisp ink sumi accents
      blob(g, s, 0.22, -0.18, 0.16, 0.86, C.primary, 0.95);
      blob(g, s, 0.58, 0.20, 0.18, 0.88, C.primary, 0.95);
      blob(g, s, 0.38, 0.36, 0.085, 0.52, C.secondary, 0.94);
      blob(g, s, 0.70, -0.34, 0.09, 0.55, C.secondary, 0.94);
      blob(g, s, 0.84, 0.18, 0.065, 0.48, C.secondary, 0.92);
    } else if (pat === 'asagi') {
      // Coral-red flanks + sleek staggered indigo dorsal scales
      blob(g, s, 0.48, 0.82, 0.35, 0.46, C.primary, 0.92);
      blob(g, s, 0.48, -0.82, 0.35, 0.46, C.primary, 0.92);
      blob(g, s, 0.50, 0, 0.34, 0.52, C.secondary, 0.28);
      let row = 0;
      for (let u = 0.24; u <= 0.78; u += 0.11) {
        const lats = (row++ % 2 === 0) ? [-0.28, 0.28] : [0];
        for (const lat of lats) {
          blob(g, s, u, lat, 0.048, 0.24, C.secondary, 0.52);
        }
      }
    } else if (pat === 'showa') {
      // Sumi black body with bold red and white wrap bands
      blob(g, s, 0.22, 0.12, 0.16, 0.96, C.primary, 0.96);
      blob(g, s, 0.44, -0.15, 0.14, 0.92, C.secondary, 0.94);
      blob(g, s, 0.68, 0.14, 0.16, 0.94, C.primary, 0.96);
      blob(g, s, 0.87, 0, 0.10, 0.82, C.secondary, 0.92);
    } else if (pat === 'matsuba') {
      // Metallic gold with smooth staggered pine-cone dorsal scales
      blob(g, s, 0.42, 0, 0.32, 0.56, C.primary, 0.42);
      let row = 0;
      for (let u = 0.26; u <= 0.78; u += 0.11) {
        const lats = (row++ % 2 === 0) ? [-0.26, 0.26] : [0];
        for (const lat of lats) {
          blob(g, s, u, lat, 0.050, 0.24, C.secondary, 0.48);
        }
      }
    } else if (pat === 'kumonryu') {
      // Deep ink body with flowing white dragon-cloud bands
      blob(g, s, 0.20, -0.25, 0.15, 0.88, C.primary, 0.95);
      blob(g, s, 0.52, 0.28, 0.19, 0.90, C.primary, 0.95);
      blob(g, s, 0.36, 0.02, 0.11, 0.55, C.secondary, 0.55);
      blob(g, s, 0.82, -0.16, 0.12, 0.78, C.primary, 0.92);
    } else if (pat === 'kinshowa') {
      // Charcoal ink with metallic gold & crimson koi bands
      blob(g, s, 0.21, 0.10, 0.16, 0.95, C.primary, 0.96);
      blob(g, s, 0.45, -0.18, 0.14, 0.88, C.secondary, 0.95);
      blob(g, s, 0.68, 0.15, 0.16, 0.92, C.primary, 0.96);
      blob(g, s, 0.86, -0.05, 0.10, 0.75, C.secondary, 0.92);
    }
  }

  function paintVectorKoi(g, skin, L, ph, dim) {
    const s = spine(L, ph);
    const C = skin.palette;
    const lw = Math.max(1, L * 0.026);
    g.lineJoin = g.lineCap = 'round';

    // 1. Translucent fins & barbels
    paintFins(g, L, ph, s, C);

    // 2. Smooth body gradient
    const W = s.S.wide * L;
    const gr = g.createLinearGradient(0, -W * 1.15, 0, W * 1.15);
    gr.addColorStop(0, C.back);
    gr.addColorStop(0.38, C.back);
    gr.addColorStop(1, C.belly);
    bodyPath(g, s);
    g.fillStyle = gr;
    g.fill();

    // 3. Clipped vector Nishikigoi markings
    g.save();
    bodyPath(g, s);
    g.clip();
    paintMarkings(g, skin, s, L, ph);
    g.restore();

    // 4. Soft rim outline (matching PondLook.fish)
    bodyPath(g, s);
    g.strokeStyle = C.rim;
    g.lineWidth = lw * 0.62;
    g.stroke();

    // 5. Specular highlight & flowing dorsal fin ray along the spine
    const a = s.sample(0.32);
    g.fillStyle = 'rgba(255,255,255,0.68)';
    g.beginPath();
    g.ellipse(a.x, a.y - a.w * 0.34, L * 0.055, a.w * 0.22, Math.atan(Math.cos(ph) * 0.15), 0, TAU);
    g.fill();

    g.strokeStyle = 'rgba(255,255,255,0.42)';
    g.lineWidth = lw * 0.95;
    g.beginPath();
    const d0 = s.sample(0.36), d1 = s.sample(0.56), d2 = s.sample(0.78);
    g.moveTo(d0.x, d0.y);
    g.quadraticCurveTo(d1.x, d1.y, d2.x, d2.y);
    g.stroke();

    // 6. Crisp eyes matching PondLook.fish
    const e = s.sample(0.14), er = Math.max(0.95, L * 0.023);
    for (const side of [-1, 1]) {
      const ex = e.x, ey = e.y + side * e.w * 0.62;
      g.fillStyle = 'rgba(255,255,255,0.92)';
      g.beginPath(); g.arc(ex, ey, er * 1.35, 0, TAU); g.fill();
      g.fillStyle = C.eye;
      g.beginPath(); g.arc(ex + er * 0.2, ey, er, 0, TAU); g.fill();
    }

    if (dim) {
      g.globalCompositeOperation = 'source-atop';
      g.fillStyle = 'rgba(18,34,46,0.42)';
      g.fillRect(-L, -L, L * 2, L * 2);
      g.globalCompositeOperation = 'source-over';
    }
  }

  function getSprite(skin, L, dpr, f, dim) {
    const l = Math.round(L * KOI_SPEC.len * 2) / 2;
    const key = `${skin.id}:${l}:${dpr}:${f}:${dim ? 1 : 0}`;
    if (spriteCache.has(key)) return spriteCache.get(key);
    const w = Math.ceil(l * 1.32), h = Math.ceil(l * 0.84);
    const c = makeCanvas(Math.ceil(w * dpr), Math.ceil(h * dpr));
    c.w = w; c.h = h;
    const g = c.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, c.width / 2, c.height / 2);
    paintVectorKoi(g, skin, l, (f / FRAMES) * TAU, dim);
    if (spriteCache.size > 900) spriteCache.clear();
    spriteCache.set(key, c);
    return c;
  }

  function drawKoi(ctx, x, y, ang, L, phase, dpr, k = 1, opts = {}) {
    const skin = getSkin(opts.skinId || 'ogon');
    const lit = opts.lit !== undefined ? opts.lit : 1;
    const dim = !!opts.dim;

    const extImg = typeof skin.image === 'string' ? imgCache.get(skin.id) : skin.image;
    if (extImg && extImg.complete && extImg.naturalWidth > 0) {
      const w = L * k * 1.3;
      const h = w * (extImg.naturalHeight / extImg.naturalWidth);
      ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
      ctx.drawImage(extImg, -w / 2, -h / 2, w, h);
      ctx.restore();
      return;
    }

    const l = Math.round(L * KOI_SPEC.len * 2) / 2;
    const f = ((Math.round((phase / TAU) * FRAMES) % FRAMES) + FRAMES) % FRAMES;
    const im = getSprite(skin, L, dpr, f, dim);

    // Soft water floor shadow (identical to PondLook.fish)
    ctx.fillStyle = 'rgba(4,8,14,0.30)';
    ctx.beginPath();
    ctx.ellipse(
      x + l * 0.09 * k + Math.cos(ang) * l * k * (0.5 - KOI_SPEC.body / 2),
      y + l * 0.17 * k + Math.sin(ang) * l * k * (0.5 - KOI_SPEC.body / 2),
      l * KOI_SPEC.body * k / 2,
      l * KOI_SPEC.wide * k * 0.92,
      ang, 0, TAU
    );
    ctx.fill();

    // Soft radial water glow when active
    if (lit > 0.01 && !dim) {
      const r = L * k * 1.04;
      const a = ctx.globalAlpha;
      ctx.globalAlpha = a * Math.min(1, lit);
      ctx.drawImage(getGlow(skin.palette.glow || '#ffd873'), x - r, y - r, 2 * r, 2 * r);
      ctx.globalAlpha = a;
    }

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.drawImage(im, -im.w * k / 2, -im.h * k / 2, im.w * k, im.h * k);
    ctx.restore();
  }

  function preview(canvas, skinId, phase = 0, locked = false) {
    const g = canvas.getContext('2d');
    const w = canvas.width, h = canvas.height;
    g.clearRect(0, 0, w, h);
    const skin = getSkin(skinId);
    const L = Math.min(w * 0.66, h * 0.96);

    if (locked) {
      const tmp = makeCanvas(w, h);
      const tg = tmp.getContext('2d');
      tg.save();
      tg.translate(w / 2, h / 2);
      tg.rotate(-0.18);
      paintVectorKoi(tg, skin, L, phase, false);
      tg.restore();
      tg.globalCompositeOperation = 'source-in';
      tg.fillStyle = '#1b3e4f';
      tg.fillRect(0, 0, w, h);
      g.drawImage(tmp, 0, 0);
      return;
    }

    g.save();
    g.translate(w / 2, h / 2);
    g.rotate(-0.18);
    paintVectorKoi(g, skin, L, phase, false);
    g.restore();
  }

  return {
    DEFAULT_SKINS,
    registerSkin,
    registerSkins,
    getSkin,
    listSkins,
    drawKoi,
    preview
  };
})();
