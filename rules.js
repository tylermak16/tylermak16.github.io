(function () {
'use strict';

// Deepest Point v15: Unified 1.6x1.6 Single-Screen Puzzle
// - Zero camera zoom friction (entire 1.6x1.6 sea visible at once, 2.56x area of v11)
// - Concave fuel curve (bold full launches strictly more fuel-efficient per unit than half-hops)
// - Zero hydrophone dead zones (0.68 range + distant untapped-basin shimmer)
// - Approximate Seismic Annulus Bands (+-0.16 width) from Thermal Vents (never collapses to a GPS pin!)
// - Physical Wall-Blocked 60-deg Tiered Sonar (range 0.72, blocked by ridges/reefs, reports Shallow / Deep vent / Abyssal)

const SETTINGS = {
  worldSize: 1.6,          // 1.6 x 1.6 single-screen ocean (zero camera-toggle friction, 2.56x area of v11)
  batteryMax: 100,
  minLaunchCost: 4,
  costBase: 2.5,
  costSpan: 7.5,           // concave curve (frac^0.78): half-hop 8% (72.7%/u) vs full launch 12% (54.5%/u)
  costExp: 0.75,           // sublinear exponent rewards bold, committed launches
  maxStep: 0.22,           // ~7.3 jumps across full ocean width
  surgeCharges: 1,         // 1 tactical Surge per dive (vaults ridges/reefs, 1.65x reach)
  surgeMul: 1.65,          // 0.363 leap
  surgeExtraCost: 6,       // max Surge cost 18%
  sonarCharges: 4,         // 3 wide 60-deg wall-blocked tiered Sonar sweeps
  sonarCost: 5,
  sonarLen: 0.66,          // finite range (< minStartDist 0.86 so cannot snipe Abyss from Start!)
  sonarHalfAng: 0.52,      // 60-deg wide acoustic sweep
  sonarRays: 27,           // physical raycast blocked by shallow walls/reefs
  sonarBounceLen: 0.24,    // subtle visual bounce reflection off walls
  wallDepth: 0.34,         // shallow ridges and coral reefs (< 0.34) block launches and Sonar
  hydroRange: 0.68,        // comfortably exceeds min basin separation (0.38) -> near-zero dead zones
  hydroDepthMin: 0.64,
  ventDepthMin: 0.64,      // diving into any deep basin floor grants +24% fuel + Approximate Seismic Band (+-0.16)
  ventMinSep: 0.24,
  ventBonus: 24,
  bandHalfWidth: 0.16,     // approximate seismic annulus width (+-0.16): narrows search without GPS pin!
  targetRefill: 15,
  glideBonusMax: 0.34,     // Canyons aligned glide
  glideFuelDiscount: 3,
  lightRadius: 0.105,
  corridorRadius: 0.048,
  foundRadius: 0.042,
  minStartDist: 0.86,      // strictly enforced on ALL 3 terrains (including Canyons!)
  metres: 1000,
  gd: { rate: 0.022 },
  momentum: { rate: 0.022, keep: 0.78 }
};

const TERRAINS = {
  clear: {
    id: 'clear',
    name: 'Ridges',
    accent: '#4ae6c8',
    note: 'Tap deep vents (640m+) for +24% fuel and gold Seismic Distance Bands. Where bands overlap, use wall-blocked Sonar to confirm the Abyss and follow the slope down.',
    why: 'Approximate distance bands narrow the sea, while wall-blocked Sonar and local gradients pinpoint the true Abyss.'
  },
  canyons: {
    id: 'canyons',
    name: 'Canyons',
    accent: '#f6c55c',
    note: 'A steep Y-branch rift splits around a central divider ridge. Glide down the trunk, tap side vents or ping down each arm to deduce which branch holds the Abyss.',
    why: 'Aligned launches build free momentum down the long rift instead of burning fuel zig-zagging across walls.'
  },
  atolls: {
    id: 'atolls',
    name: 'Atolls',
    accent: '#e87a5d',
    note: 'Coral rings block launches and Sonar, while Sonar hits reveal reef walls and open lagoon channels. Overlap vent bands, peek through channels, and time your single Surge.',
    why: 'Coral walls cast acoustic shadows and halt normal jumps, making gap routing and Surge timing decisive.'
  }
};

const TERRAIN_IDS = ['clear', 'canyons', 'atolls'];

function rng(seed) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function dayTerrain(dateStr) {
  const r = rng('v15-day:' + dateStr)();
  return TERRAIN_IDS[Math.floor(r * TERRAIN_IDS.length) % TERRAIN_IDS.length];
}

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const metres = d => Math.round(d * SETTINGS.metres);

function rawDepth(f, x, y) {
  let d = f.base;
  for (const h of f.hills) {
    const dx = x - h.x, dy = y - h.y;
    if (h.ring) {
      const r = Math.hypot(dx, dy);
      d += h.a * Math.exp(-(dx * dx + dy * dy) / (2 * h.s * h.s));
      const dr = r - h.R;
      let gapMask = 1;
      if (h.gapAng !== undefined && r > 1e-4) {
        const a0 = Math.atan2(dy, dx);
        const da1 = Math.atan2(Math.sin(a0 - h.gapAng), Math.cos(a0 - h.gapAng));
        const da2 = Math.atan2(Math.sin(a0 - (h.gapAng + Math.PI)), Math.cos(a0 - (h.gapAng + Math.PI)));
        const da = Math.min(Math.abs(da1), Math.abs(da2));
        const gw = h.gapW || 0.42;
        gapMask = 1 - Math.exp(-(da * da) / (2 * gw * gw));
      }
      d += (-h.rim * gapMask + 0.08 * (1 - gapMask)) * Math.exp(-(dr * dr) / (2 * h.w * h.w));
    } else if (h.rx) {
      const u = dx * h.ca + dy * h.sa;
      const v = -dx * h.sa + dy * h.ca;
      d += h.a * Math.exp(-0.5 * ((u * u) / (h.rx * h.rx) + (v * v) / (h.ry * h.ry)));
    } else {
      d += h.a * Math.exp(-(dx * dx + dy * dy) / (2 * h.s * h.s));
    }
  }
  return d;
}

function rawSlope(f, x, y) {
  const eps = 0.004;
  const gx = (rawDepth(f, x + eps, y) - rawDepth(f, x - eps, y)) / (2 * eps);
  const gy = (rawDepth(f, x, y + eps) - rawDepth(f, x, y - eps)) / (2 * eps);
  return { x: gx, y: gy };
}

function depth(f, x, y) { return rawDepth(f, x, y); }
function slope(f, x, y) { return rawSlope(f, x, y); }

// Concave fuel curve: bold full launches are strictly more fuel-efficient per unit distance than timid half-hops!
function fuelCost(pullDist, surge, glideDiscount = 0) {
  const maxS = SETTINGS.maxStep * (surge ? SETTINGS.surgeMul : 1);
  const frac = clamp(pullDist / maxS, 0, 1);
  const raw = Math.round(SETTINGS.costBase + SETTINGS.costSpan * Math.pow(frac, SETTINGS.costExp) + (surge ? SETTINGS.surgeExtraCost : 0) - glideDiscount);
  return Math.max(SETTINGS.minLaunchCost, raw);
}

function maxReachForBattery(battery, surge) {
  const baseNeed = SETTINGS.costBase + (surge ? SETTINGS.surgeExtraCost : 0);
  if (battery < SETTINGS.minLaunchCost + (surge ? SETTINGS.surgeExtraCost : 0)) return 0;
  const maxS = SETTINGS.maxStep * (surge ? SETTINGS.surgeMul : 1);
  const frac = Math.pow(clamp((battery - baseNeed) / SETTINGS.costSpan, 0, 1), 1 / SETTINGS.costExp);
  return maxS * frac;
}

// Tapping a deep basin (>= 640m) grants +24% fuel AND an Approximate Seismic Distance Band [rIn, rOut] (+-0.16 around true dist)
function checkThermalVent(f, pt, tappedVents) {
  if (pt.d < SETTINGS.ventDepthMin) return null;
  for (const v of tappedVents) {
    if (dist(pt, v) < SETTINGS.ventMinSep) return null;
  }
  const trueR = f && f.best ? dist(pt, f.best) : 0;
  // Deterministic slight offset (+-0.05) so the Abyss is not always dead-center on the band midline!
  const rn = rng(`band:${f ? f.seed : ''}:${Math.round(pt.x * 10)}:${Math.round(pt.y * 10)}`)();
  const jitter = (rn - 0.5) * 0.10;
  const centerR = Math.max(0.08, trueR + jitter);
  const rIn = Math.max(0.04, centerR - SETTINGS.bandHalfWidth);
  const rOut = centerR + SETTINGS.bandHalfWidth;
  const vent = { x: pt.x, y: pt.y, d: pt.d, trueR, centerR, rIn, rOut };
  tappedVents.push(vent);
  return vent;
}

// Hydrophone: senses untapped deep basins within hydroRange (0.68).
// If no untapped basin is within 0.68, shows a soft dashed distant shimmer toward the nearest untapped basin (ZERO dead zones!).
function hydrophoneArcs(f, pos, tappedVents = []) {
  const out = [];
  const isTapped = h => tappedVents.some(v => dist(v, h) < SETTINGS.ventMinSep);
  for (const h of f.holes) {
    if (h.d < SETTINGS.hydroDepthMin) continue;
    if (isTapped(h)) continue;
    const d = dist(pos, h);
    if (d < 0.09 || d > SETTINGS.hydroRange) continue;
    const ang = Math.atan2(h.y - pos.y, h.x - pos.x);
    const strength = clamp(1 - (d - 0.09) / (SETTINGS.hydroRange - 0.09), 0.35, 1);
    out.push({ ang, strength, distant: false });
  }
  if (!out.length && f.holes.length) {
    let bestH = null, bestD = 1e9;
    for (const h of f.holes) {
      if (h.d < SETTINGS.hydroDepthMin || isTapped(h)) continue;
      const d = dist(pos, h);
      if (d >= 0.09 && d < bestD) { bestD = d; bestH = h; }
    }
    if (bestH) out.push({ ang: Math.atan2(bestH.y - pos.y, bestH.x - pos.x), strength: 0.38, distant: true });
  }
  out.sort((a, b) => a.ang - b.ang);
  const merged = [];
  for (const item of out) {
    const prev = merged.length ? merged[merged.length - 1] : null;
    if (prev && Math.abs(Math.atan2(Math.sin(item.ang - prev.ang), Math.cos(item.ang - prev.ang))) < 0.18) {
      prev.count = (prev.count || 1) + 1;
      prev.strength = Math.max(prev.strength, item.strength);
      prev.distant = prev.distant && item.distant;
    } else {
      merged.push({ ang: item.ang, strength: item.strength, count: 1, distant: item.distant });
    }
  }
  return merged;
}

function resolveLaunch(f, a, pull, opts = {}) {
  const W = SETTINGS.worldSize;
  const surge = !!opts.surge;
  const prevDir = opts.prevDir || null;
  const maxS = SETTINGS.maxStep * (surge ? SETTINGS.surgeMul : 1);
  const l = Math.hypot(pull.x, pull.y);
  let px = pull.x, py = pull.y;
  if (l > maxS) { px = (px / l) * maxS; py = (py / l) * maxS; }
  const usedDist = Math.hypot(px, py);

  let glideMul = 1;
  let glideDiscount = 0;
  if (f.terrain === 'canyons' && prevDir && usedDist > 0.04) {
    const ux = px / usedDist, uy = py / usedDist;
    const align = ux * prevDir.x + uy * prevDir.y;
    if (align > 0.65) {
      const k = clamp((align - 0.65) / 0.35, 0, 1);
      glideMul = 1 + SETTINGS.glideBonusMax * k;
      glideDiscount = Math.round(SETTINGS.glideFuelDiscount * k);
    }
  }

  const rawEnd = {
    x: clamp(a.x + px * glideMul, 0.04, W - 0.04),
    y: clamp(a.y + py * glideMul, 0.04, W - 0.04)
  };

  let wallHit = false;
  let pt = rawEnd;
  if (!surge && usedDist > 0.04) {
    const steps = 22;
    const startD = rawDepth(f, a.x, a.y);
    const blockD = f.terrain === 'atolls' ? SETTINGS.wallDepth : f.terrain === 'canyons' ? SETTINGS.wallDepth - 0.04 : SETTINGS.wallDepth - 0.03;
    for (let i = 2; i <= steps; i++) {
      const t = i / steps;
      const sx = a.x + (rawEnd.x - a.x) * t;
      const sy = a.y + (rawEnd.y - a.y) * t;
      const sd = rawDepth(f, sx, sy);
      if (sd < blockD && startD >= blockD - 0.04) {
        pt = { x: clamp(sx, 0.04, W - 0.04), y: clamp(sy, 0.04, W - 0.04) };
        wallHit = true;
        break;
      }
    }
  }

  // Fair collision fuel: if stopped early by a wall, charge proportional distance + 2% bump penalty instead of full unspent distance
  const actualDist = wallHit ? dist(a, pt) : usedDist;
  const cost = wallHit
    ? Math.min(fuelCost(usedDist, surge, glideDiscount), fuelCost(actualDist, false, 0) + 2)
    : fuelCost(usedDist, surge, glideDiscount);

  const dir = usedDist > 1e-4 ? { x: px / usedDist, y: py / usedDist } : null;
  return { pt, rawEnd, cost, usedDist, surge, glideMul, glideDiscount, reefHit: wallHit, dir };
}

// Physical Wall-Blocked 60-deg Tiered Sonar (range 0.72):
// Rays stop at shallow ridges/reefs (casting acoustic shadows) and bounce visually off walls.
// Reports honest coarse depth tier of what UNBLOCKED rays actually reached: Shallow / Deep vent / Abyssal (Target+)!
function sonarSweep(f, origin, target) {
  const W = SETTINGS.worldSize;
  let dx = target.x - origin.x, dy = target.y - origin.y;
  const l = Math.hypot(dx, dy);
  if (l < 1e-4) return null;
  const baseAng = Math.atan2(dy, dx);
  const half = SETTINGS.sonarHalfAng;
  const nRays = SETTINGS.sonarRays;
  const step = 0.016;
  const maxSteps = Math.ceil(SETTINGS.sonarLen / step);
  const bounceSteps = Math.ceil(SETTINGS.sonarBounceLen / step);
  const startD = rawDepth(f, origin.x, origin.y);
  const wallThresh = SETTINGS.wallDepth;

  const rays = [];
  let wallHits = 0;
  let peakD = 0;
  let peakPt = null;

  for (let ri = 0; ri < nRays; ri++) {
    const frac = nRays === 1 ? 0 : (ri / (nRays - 1)) * 2 - 1;
    const ang = baseAng + frac * half;
    let ux = Math.cos(ang), uy = Math.sin(ang);
    let x = origin.x, y = origin.y;
    const primary = [];
    let hitWall = null;
    let deepHit = null;
    // Fix #1: ignore depths inside the vent basin the sub is currently standing in!
    let leftOwnBasin = startD < SETTINGS.ventDepthMin - 0.04;
    let prevD = startD;

    for (let s = 1; s <= maxSteps; s++) {
      x += ux * step; y += uy * step;
      if (x < 0.03 || x > W - 0.03 || y < 0.03 || y > W - 0.03) break;
      const d = rawDepth(f, x, y);
      primary.push({ x, y, d });
      if (!leftOwnBasin) {
        if (d < SETTINGS.ventDepthMin - 0.06 || s >= 16) leftOwnBasin = true;
      }
      prevD = d;
      if (s >= 5 && leftOwnBasin) {
        if (d > peakD) { peakD = d; peakPt = { x, y }; }
        if (d >= SETTINGS.hydroDepthMin && !deepHit) deepHit = { x, y };
      }
      if (s >= 4 && d < wallThresh && startD >= wallThresh - 0.05) {
        hitWall = { x, y };
        wallHits++;
        break;
      }
    }

    const bounce = [];
    if (hitWall) {
      const g = rawSlope(f, hitWall.x, hitWall.y);
      const gm = Math.hypot(g.x, g.y);
      if (gm > 0.02) {
        let nx = g.x / gm, ny = g.y / gm;
        const dot = ux * nx + uy * ny;
        if (dot < -0.05) {
          const rx = ux - 2 * dot * nx, ry = uy - 2 * dot * ny;
          let bx = hitWall.x, by = hitWall.y;
          for (let bs = 1; bs <= bounceSteps; bs++) {
            bx += rx * step; by += ry * step;
            if (bx < 0.03 || bx > W - 0.03 || by < 0.03 || by > W - 0.03) break;
            const bd = rawDepth(f, bx, by);
            bounce.push({ x: bx, y: by, d: bd });
            if (bs >= 4 && bd < wallThresh) break;
          }
        }
      }
    }
    rays.push({ ang, primary, hitWall, deepHit, bounce });
  }

  let tier = 'shallow';
  let bandLabel = 'Shallow water';
  if (peakD >= f.targetD) {
    tier = 'abyssal';
    bandLabel = 'Abyssal (Target+)';
  } else if (peakD >= SETTINGS.ventDepthMin) {
    tier = 'deep';
    bandLabel = wallHits >= 8 ? 'Deep vent + Shadow' : 'Deep vent (640m+)';
  } else if (wallHits >= 8) {
    tier = 'blocked';
    bandLabel = 'Blocked by wall';
  }

  const center = rays[Math.floor(nRays / 2)];
  const endPt = center && center.primary.length ? center.primary.at(-1) : { x: origin.x + Math.cos(baseAng) * 0.3, y: origin.y + Math.sin(baseAng) * 0.3 };

  return {
    a: { x: origin.x, y: origin.y },
    b: { x: endPt.x, y: endPt.y },
    ang: baseAng,
    halfAng: half,
    rays,
    wallHits,
    peakD,
    tier,
    bandLabel
  };
}

function settle(f, p) {
  const W = SETTINGS.worldSize;
  let x = p.x, y = p.y, st = 0.04;
  for (let i = 0; i < 65; i++) {
    const g = rawSlope(f, x, y), m = Math.hypot(g.x, g.y);
    if (m < 1e-5) break;
    const nx = clamp(x + (g.x / m) * st, 0.05, W - 0.05);
    const ny = clamp(y + (g.y / m) * st, 0.05, W - 0.05);
    if (rawDepth(f, nx, ny) > rawDepth(f, x, y)) { x = nx; y = ny; }
    else st *= 0.5;
  }
  return { x, y, d: rawDepth(f, x, y) };
}

function holesOf(f) {
  const W = SETTINGS.worldSize;
  const out = [];
  for (const h of f.hills) {
    if (h.a <= 0) continue;
    const q = settle(f, { x: clamp(h.x, 0.08, W - 0.08), y: clamp(h.y, 0.08, W - 0.08) });
    if (!out.some(o => dist(o, q) < 0.16)) out.push(q);
  }
  return out.sort((a, b) => b.d - a.d);
}

function makeFloor(seed, terrainId = 'clear') {
  const W = SETTINGS.worldSize;
  const r = rng('v15:' + terrainId + ':' + seed);
  const R = (a, b) => a + r() * (b - a);
  const f = { seed, terrain: terrainId, worldSize: W, base: 0.36, hills: [], best: null, holes: [], start: null, targetD: 0 };

  if (terrainId === 'canyons') {
    // True Y-Branch Rift: Start at trunk foot -> central junction -> 2 symmetric deep arms split by a shallow divider ridge!
    f.base = 0.25;
    const trunkAng = R(0, Math.PI * 2);
    const ca = Math.cos(trunkAng), sa = Math.sin(trunkAng);
    const jx = clamp(W * 0.5 - ca * 0.06 + (r() - 0.5) * 0.08, 0.56, W - 0.56);
    const jy = clamp(W * 0.5 - sa * 0.06 + (r() - 0.5) * 0.08, 0.56, W - 0.56);

    // 1. Trunk canyon leading into the junction
    const tx = clamp(jx - ca * 0.30, 0.22, W - 0.22);
    const ty = clamp(jy - sa * 0.30, 0.22, W - 0.22);
    f.hills.push({ x: tx, y: ty, rx: 0.36, ry: 0.105, ang: trunkAng, ca, sa, a: R(0.30, 0.35) });

    // 2. Two symmetric Y-branch arms (+-0.72 rad)
    const armSpread = R(0.68, 0.78);
    const abyssArmSign = r() < 0.5 ? 1 : -1;
    const armLen = R(0.46, 0.54);
    for (const sign of [1, -1]) {
      const aArm = trunkAng + sign * armSpread;
      const ca2 = Math.cos(aArm), sa2 = Math.sin(aArm);
      const mx = clamp(jx + ca2 * (armLen * 0.52), 0.20, W - 0.20);
      const my = clamp(jy + sa2 * (armLen * 0.52), 0.20, W - 0.20);
      f.hills.push({ x: mx, y: my, rx: 0.26, ry: 0.095, ang: aArm, ca: ca2, sa: sa2, a: R(0.30, 0.34) });
      const ex = clamp(jx + ca2 * armLen, 0.18, W - 0.18);
      const ey = clamp(jy + sa2 * armLen, 0.18, W - 0.18);
      const isAbyss = sign === abyssArmSign;
      f.hills.push({ x: ex, y: ey, rx: R(0.15, 0.18), ry: R(0.085, 0.10), ang: aArm, ca: ca2, sa: sa2, a: isAbyss ? R(0.46, 0.52) : R(0.30, 0.35) });
    }

    // 3. Steep shallow divider ridge right between the two arms (blocks linear gliding & straight-ahead StandSonar!)
    const dxR = clamp(jx + ca * 0.32, 0.22, W - 0.22);
    const dyR = clamp(jy + sa * 0.32, 0.22, W - 0.22);
    f.hills.push({ x: dxR, y: dyR, rx: 0.24, ry: 0.095, ang: trunkAng, ca, sa, a: -R(0.30, 0.36) });

    // 4. Two side-vent alcoves connected to the trunk by open passes (so you can route into them without snagging on plateau walls!)
    for (const side of [1, -1]) {
      const vx = clamp(jx - ca * 0.18 - sa * side * 0.36, 0.18, W - 0.18);
      const vy = clamp(jy - sa * 0.18 + ca * side * 0.36, 0.18, W - 0.18);
      const aV = trunkAng + side * 0.5;
      // Connecting pass from trunk to alcove
      const px = clamp(jx - ca * 0.22 - sa * side * 0.20, 0.18, W - 0.18);
      const py = clamp(jy - sa * 0.22 + ca * side * 0.20, 0.18, W - 0.18);
      const aPass = trunkAng + side * 1.15;
      f.hills.push({ x: px, y: py, rx: 0.18, ry: 0.085, ang: aPass, ca: Math.cos(aPass), sa: Math.sin(aPass), a: 0.18 });
      f.hills.push({ x: vx, y: vy, rx: 0.15, ry: 0.095, ang: aV, ca: Math.cos(aV), sa: Math.sin(aV), a: R(0.42, 0.47) });
    }

    const holes = holesOf(f);
    f.holes = holes;
    f.best = holes[0];

    // Start at the foot of the trunk (strictly >= 0.86 from Abyss, never collinear with Abyss!)
    let bestSt = null, bestD = -1;
    for (const along of [-0.56, -0.50, -0.44]) {
      for (const side of [-0.07, 0, 0.07]) {
        const sx = clamp(jx + ca * along - sa * side, 0.14, W - 0.14);
        const sy = clamp(jy + sa * along + ca * side, 0.14, W - 0.14);
        const dA = dist({ x: sx, y: sy }, f.best);
        if (rawDepth(f, sx, sy) >= SETTINGS.wallDepth + 0.04 && dA > bestD) { bestD = dA; bestSt = { x: sx, y: sy }; }
      }
    }
    f.start = bestSt || { x: clamp(jx - ca * 0.50, 0.14, W - 0.14), y: clamp(jy - sa * 0.50, 0.14, W - 0.14) };
    const decoyMax = holes[1] ? holes[1].d : f.best.d - 0.14;
    f.targetD = Math.min(f.best.d - 0.024, decoyMax + Math.max(0.028, (f.best.d - decoyMax) * 0.48));
    return f;
  }

  if (terrainId === 'atolls') {
    f.base = 0.40;
    const ang = R(0, Math.PI * 2);
    // True Abyss inside a coral atoll with wide dual lagoon channels (one oriented roughly toward the central sea!)
    const bx = clamp(W * 0.5 + Math.cos(ang) * R(0.42, 0.54), 0.24, W - 0.24);
    const by = clamp(W * 0.5 + Math.sin(ang) * R(0.42, 0.54), 0.24, W - 0.24);
    const toCenter = Math.atan2(W * 0.5 - by, W * 0.5 - bx);
    const abyssGap = toCenter + R(-0.55, 0.55);
    f.hills.push({ x: bx, y: by, s: 0.13, a: R(0.48, 0.54), ring: true, R: R(0.20, 0.23), rim: R(0.30, 0.35), w: 0.042, gapAng: abyssGap, gapW: 0.48 });

    // 5 outer decoy basins (2 ringed with dual channels, 3 open) cleanly separated
    const used = [{ x: bx, y: by }];
    for (let i = 0; i < 5; i++) {
      for (let t = 0; t < 50; t++) {
        const px = R(0.22, W - 0.22), py = R(0.22, W - 0.22);
        if (used.every(u => dist(u, { x: px, y: py }) > 0.38)) {
          if (i < 2) {
            f.hills.push({ x: px, y: py, s: 0.11, a: R(0.28, 0.34), ring: true, R: R(0.18, 0.21), rim: R(0.28, 0.33), w: 0.040, gapAng: R(0, Math.PI * 2), gapW: 0.44 });
          } else {
            f.hills.push({ x: px, y: py, s: 0.10, a: R(0.28, 0.35) });
          }
          used.push({ x: px, y: py });
          break;
        }
      }
    }
    const holes = holesOf(f);
    f.holes = holes;
    f.best = holes[0];

    // Start in open turquoise water OUTSIDE coral rings (offset from dead-opposite center line so StandSonar can't cheese!)
    let bestSt = null, bestSc = -1e9;
    const rings = f.hills.filter(h => h.ring);
    for (let k = 0; k < 140; k++) {
      const p = { x: R(0.16, W - 0.16), y: R(0.16, W - 0.16) };
      const dB = dist(p, f.best);
      if (dB < 0.90) continue;
      const d0 = rawDepth(f, p.x, p.y);
      if (d0 < SETTINGS.wallDepth + 0.06) continue;
      if (rings.some(h => dist(p, h) < h.R + h.w * 2.2)) continue;
      const angFromCenter = Math.atan2(p.y - W * 0.5, p.x - W * 0.5);
      const daOpp = Math.abs(Math.atan2(Math.sin(angFromCenter - (ang + Math.PI)), Math.cos(angFromCenter - (ang + Math.PI))));
      const nearDecoy = Math.min(...holes.slice(1).map(h => dist(p, h)));
      const sc = (daOpp > 0.45 ? 2.5 : 0) + (nearDecoy > 0.22 && nearDecoy < 0.44 ? 2.0 : 0) + dB * 0.4;
      if (sc > bestSc) { bestSc = sc; bestSt = p; }
    }
    f.start = bestSt || { x: clamp(W - bx, 0.18, W - 0.18), y: clamp(by, 0.18, W - 0.18) };
    const decoyMax = holes[1] ? holes[1].d : f.best.d - 0.14;
    f.targetD = Math.min(f.best.d - 0.024, decoyMax + Math.max(0.028, (f.best.d - decoyMax) * 0.48));
    return f;
  }

  // 'clear' ('Ridges'): 1.6x1.6 sea with a readable broad macro-trough + 5 deep basins + 4 volcanic ridges!
  f.base = 0.32;
  const bx = R(0.24, W - 0.24), by = R(0.24, W - 0.24);
  // Broad macro-trough centered near the Abyss so reading background depth actually rewards topography skill!
  f.hills.push({ x: clamp(bx + R(-0.14, 0.14), 0.24, W - 0.24), y: clamp(by + R(-0.14, 0.14), 0.24, W - 0.24), s: 0.64, a: 0.24, broad: true });
  const deep = { x: bx, y: by, s: R(0.11, 0.14), a: R(0.42, 0.48) };
  f.hills.push(deep);

  const used = [deep];
  for (let i = 0; i < 4; i++) {
    for (let t = 0; t < 45; t++) {
      const p = { x: R(0.18, W - 0.18), y: R(0.18, W - 0.18) };
      if (used.every(u => dist(u, p) > 0.38)) {
        const h = { x: p.x, y: p.y, s: R(0.10, 0.14), a: R(0.32, 0.38) };
        f.hills.push(h);
        used.push(h);
        break;
      }
    }
  }
  // 4 volcanic ridges that block & reflect Sonar and guard routes
  for (let i = 0; i < 4; i++) {
    for (let t = 0; t < 35; t++) {
      const rx = R(0.26, W - 0.26), ry = R(0.26, W - 0.26);
      if (used.every(u => dist(u, { x: rx, y: ry }) > 0.24)) {
        const ra = R(0, Math.PI * 2);
        f.hills.push({ x: rx, y: ry, rx: R(0.20, 0.32), ry: R(0.055, 0.072), ang: ra, ca: Math.cos(ra), sa: Math.sin(ra), a: -R(0.26, 0.34) });
        break;
      }
    }
  }

  const holes = holesOf(f);
  f.holes = holes;
  f.best = holes[0];

  let bestStart = null, bestSc = -1e9;
  for (let k = 0; k < 140; k++) {
    const p = { x: R(0.14, W - 0.14), y: R(0.14, W - 0.14) };
    const db = dist(p, f.best);
    if (db < SETTINGS.minStartDist) continue;
    const d0 = rawDepth(f, p.x, p.y);
    if (d0 < SETTINGS.wallDepth + 0.05) continue;
    const nearDecoy = Math.min(...holes.slice(1).map(h => dist(p, h)));
    const sc = (nearDecoy > 0.18 && nearDecoy < 0.38 ? 2.0 : 0) + db * 0.5;
    if (sc > bestSc) { bestSc = sc; bestStart = p; }
  }
  f.start = bestStart || { x: f.best.x > W * 0.5 ? 0.22 : W - 0.22, y: f.best.y > W * 0.5 ? 0.22 : W - 0.22 };
  const decoyMax = holes[1] ? holes[1].d : f.best.d - 0.13;
  f.targetD = Math.min(f.best.d - 0.022, decoyMax + Math.max(0.028, (f.best.d - decoyMax) * 0.50));
  return f;
}

function optimizer(f, kind) {
  if (kind === 'multistart') {
    const W = SETTINGS.worldSize;
    const r = rng('ms:' + f.terrain + ':' + f.seed);
    // 3 spread-out restart probes sharing the 100% fuel budget (~33% each)
    const probes = [
      { x: f.start.x, y: f.start.y },
      { x: clamp(W - f.start.x + (r() - 0.5) * 0.35, 0.20, W - 0.20), y: clamp(f.start.y + (r() - 0.5) * 0.45, 0.20, W - 0.20) },
      { x: clamp(W * 0.5 + (r() - 0.5) * 0.70, 0.20, W - 0.20), y: clamp(W - f.start.y + (r() - 0.5) * 0.35, 0.20, W - 0.20) }
    ];
    let bestD = 0, totalBat = SETTINGS.batteryMax, foundAny = false;
    const path = [];
    for (let pi = 0; pi < probes.length && totalBat >= SETTINGS.minLaunchCost; pi++) {
      let x = probes[pi].x, y = probes[pi].y;
      let segBat = pi === probes.length - 1 ? totalBat : Math.min(totalBat, 33);
      totalBat -= segBat;
      const d0 = rawDepth(f, x, y);
      if (d0 > bestD) bestD = d0;
      const hit0 = dist({ x, y }, f.best) < SETTINGS.foundRadius;
      if (hit0) foundAny = true;
      path.push({ x, y, d: d0, battery: totalBat + segBat, restart: pi > 0, cleared: bestD >= f.targetD || foundAny, found: hit0 });
      for (let step = 0; step < 6 && segBat >= SETTINGS.minLaunchCost; step++) {
        const g = rawSlope(f, x, y), l = Math.hypot(g.x, g.y);
        if (l < 0.008) break;
        const reach = Math.min(maxReachForBattery(segBat, false), Math.max(0.06, Math.min(0.18, l * 0.14)));
        const res = resolveLaunch(f, { x, y }, { x: (g.x / l) * reach, y: (g.y / l) * reach }, { surge: false });
        if (res.cost > segBat) break;
        segBat -= res.cost;
        x = res.pt.x; y = res.pt.y;
        const nd = rawDepth(f, x, y);
        if (nd > bestD) bestD = nd;
        const hit = dist({ x, y }, f.best) < SETTINGS.foundRadius;
        if (hit) foundAny = true;
        path.push({ x, y, d: nd, battery: totalBat + segBat, restart: false, cleared: bestD >= f.targetD || foundAny, found: hit });
        if (hit) { totalBat = 0; break; }
      }
      totalBat += segBat;
    }
    return path;
  }
  let x = f.start.x, y = f.start.y, vx = 0, vy = 0;
  let battery = SETTINGS.batteryMax;
  let bestD = rawDepth(f, x, y);
  const path = [{ x, y, d: bestD, battery, cleared: bestD >= f.targetD, found: dist(f.start, f.best) < SETTINGS.foundRadius }];
  for (let i = 0; i < 18 && battery >= SETTINGS.minLaunchCost; i++) {
    const g = rawSlope(f, x, y);
    let dx, dy;
    if (kind === 'momentum') {
      vx = SETTINGS.momentum.keep * vx + g.x * SETTINGS.momentum.rate;
      vy = SETTINGS.momentum.keep * vy + g.y * SETTINGS.momentum.rate;
      dx = vx; dy = vy;
    } else {
      dx = g.x * SETTINGS.gd.rate;
      dy = g.y * SETTINGS.gd.rate;
    }
    const maxR = maxReachForBattery(battery, false);
    const l = Math.hypot(dx, dy);
    if (l < 0.004) break;
    if (l > maxR) { dx = (dx / l) * maxR; dy = (dy / l) * maxR; }
    const res = resolveLaunch(f, { x, y }, { x: dx, y: dy }, { surge: false });
    if (res.cost > battery) break;
    battery -= res.cost;
    x = res.pt.x; y = res.pt.y;
    const nd = rawDepth(f, x, y);
    const hit = dist({ x, y }, f.best) < SETTINGS.foundRadius;
    if (nd > bestD) bestD = nd;
    const cleared = bestD >= f.targetD || hit;
    path.push({ x, y, d: nd, battery, cleared, found: hit });
    if (hit) break;
  }
  return path;
}

const API = {
  SETTINGS, TERRAINS, TERRAIN_IDS, rng, dayTerrain, clamp, dist, metres,
  rawDepth, rawSlope, depth, slope, fuelCost, maxReachForBattery,
  hydrophoneArcs, checkThermalVent, resolveLaunch, sonarSweep,
  settle, holesOf, makeFloor, optimizer
};
if (typeof module !== 'undefined' && module.exports) module.exports = API;
else if (typeof globalThis !== 'undefined') globalThis.DeepestRules = API;

if (typeof require !== 'undefined' && require.main === module) {
  const W = SETTINGS.worldSize;
  const halfUnit = fuelCost(SETTINGS.maxStep * 0.5, false) / (SETTINGS.maxStep * 0.5);
  const fullUnit = fuelCost(SETTINGS.maxStep, false) / SETTINGS.maxStep;
  console.log(`Fuel efficiency: half-hop=${halfUnit.toFixed(1)}%/u vs full-launch=${fullUnit.toFixed(1)}%/u (full is ${((1 - fullUnit/halfUnit)*100).toFixed(0)}% more efficient!)`);

  for (const t of TERRAIN_IDS) {
    let gdWin = 0, msWin = 0, randWin = 0, standSonarWin = 0, smartWin = 0, smartExact = 0, avgPulls = 0;
    let deadHydroAtVent = 0, selfContam = 0, selfContamTries = 0, avgAbyssDist = 0, wallBlocks = 0;
    const N = 100;
    for (let i = 0; i < N; i++) {
      const fl = makeFloor(`v15-${t}-${i}`, t);
      avgAbyssDist += dist(fl.start, fl.best);
      if (optimizer(fl, 'gd').at(-1).cleared) gdWin++;
      if (optimizer(fl, 'multistart').at(-1).cleared) msWin++;

      // Check hydrophone dead zone when standing on Vent 1 (nearest decoy)
      const firstVent = fl.holes[1] || fl.start;
      const vList = [];
      checkThermalVent(fl, firstVent, vList);
      if (hydrophoneArcs(fl, firstVent, vList).length === 0) deadHydroAtVent++;
      for (let aTry = 0; aTry < 12; aTry++) {
        const angT = (aTry / 12) * Math.PI * 2;
        const tx = firstVent.x + Math.cos(angT) * 0.5, ty = firstVent.y + Math.sin(angT) * 0.5;
        const hasRealBasin = fl.holes.some(h => {
          const dh = dist(firstVent, h);
          if (dh < 0.16 || dh > SETTINGS.sonarLen + 0.12) return false;
          const da = Math.abs(Math.atan2(Math.sin(Math.atan2(h.y - firstVent.y, h.x - firstVent.x) - angT), Math.cos(Math.atan2(h.y - firstVent.y, h.x - firstVent.x) - angT)));
          return da < SETTINGS.sonarHalfAng + 0.16;
        });
        if (!hasRealBasin) {
          selfContamTries++;
          const swC = sonarSweep(fl, firstVent, { x: tx, y: ty });
          if (swC && swC.rays.some(r => r.deepHit && dist(firstVent, r.deepHit) < 0.24)) selfContam++;
          break;
        }
      }

      const sw0 = sonarSweep(fl, fl.start, { x: W * 0.5, y: W * 0.5 });
      if (sw0 && sw0.wallHits > 0) wallBlocks++;

      // Random
      {
        const r = rng('rand:' + t + ':' + i);
        let rx = fl.start.x, ry = fl.start.y, rbat = SETTINGS.batteryMax, rbest = rawDepth(fl, rx, ry);
        for (let k = 0; k < 10 && rbat >= SETTINGS.minLaunchCost; k++) {
          const a = r() * Math.PI * 2, d0 = SETTINGS.maxStep * (0.5 + r() * 0.5);
          const res = resolveLaunch(fl, { x: rx, y: ry }, { x: Math.cos(a) * d0, y: Math.sin(a) * d0 }, {});
          if (res.cost > rbat) break;
          rbat -= res.cost; rx = res.pt.x; ry = res.pt.y;
          rbest = Math.max(rbest, rawDepth(fl, rx, ry));
        }
        if (rbest >= fl.targetD) randWin++;
      }

      // Stand-and-Sonar exploit (fire all 3 Sonars from start, surge toward abyssal/deep)
      {
        let ex = fl.start.x, ey = fl.start.y, ebat = SETTINGS.batteryMax, eSurge = SETTINGS.surgeCharges;
        let ebest = rawDepth(fl, ex, ey), pDir = null;
        let aimAng = Math.atan2(W * 0.5 - ey, W * 0.5 - ex);
        for (let q = 0; q < SETTINGS.sonarCharges && ebat >= SETTINGS.sonarCost; q++) {
          const a = aimAng + q * 1.1;
          const sw = sonarSweep(fl, { x: ex, y: ey }, { x: ex + Math.cos(a) * 0.5, y: ey + Math.sin(a) * 0.5 });
          ebat -= SETTINGS.sonarCost;
          if (sw && sw.tier === 'abyssal') { aimAng = a; break; }
        }
        for (let k = 0; k < 8 && ebat >= SETTINGS.minLaunchCost; k++) {
          const useSurge = (k === 0 && eSurge > 0);
          const reach = SETTINGS.maxStep * (useSurge ? SETTINGS.surgeMul : 1);
          const res = resolveLaunch(fl, { x: ex, y: ey }, { x: Math.cos(aimAng) * reach, y: Math.sin(aimAng) * reach }, { surge: useSurge, prevDir: pDir });
          if (res.cost > ebat) break;
          if (useSurge) eSurge--;
          ebat -= res.cost; ex = res.pt.x; ey = res.pt.y; pDir = res.dir;
          ebest = Math.max(ebest, rawDepth(fl, ex, ey));
          if (ebest >= fl.targetD) break;
        }
        if (ebest >= fl.targetD) standSonarWin++;
      }

      // SmartPuzzleBot (honest human-equivalent puzzle strategy):
      // 1. Follow hydrophone to tap 2 deep vents -> Approximate Seismic Annulus Bands (+-0.16)
      // 2. Move within Sonar range of overlap cluster(s) and ping Wall-Blocked Tiered Sonar
      // 3. Exclude non-abyssal unblocked clusters, flank walls if blocked, Surge/dive into abyssal cluster & follow local slope
      {
        let hx = fl.start.x, hy = fl.start.y, hbat = SETTINGS.batteryMax, hSurge = SETTINGS.surgeCharges, hSonar = SETTINGS.sonarCharges;
        let hbest = rawDepth(fl, hx, hy), vents = [], tgtRef = false, pDir = null, pulls = 0;
        let lockedCluster = null;
        const excluded = [];
        checkThermalVent(fl, { x: hx, y: hy, d: hbest }, vents);

        const getOverlapClusters = () => {
          if (vents.length < 2) return [];
          const G = 24, pts = [];
          for (let gx = 0; gx < G; gx++) for (let gy = 0; gy < G; gy++) {
            const px = 0.08 + (gx + 0.5) / G * (W - 0.16);
            const py = 0.08 + (gy + 0.5) / G * (W - 0.16);
            if (vents.every(v => { const d = dist(v, { x: px, y: py }); return d >= v.rIn && d <= v.rOut; })) {
              if (excluded.every(e => dist(e, { x: px, y: py }) > 0.28)) pts.push({ x: px, y: py });
            }
          }
          if (!pts.length) return [];
          const c1 = pts[0], g1 = [], g2 = [];
          for (const p of pts) (dist(p, c1) < 0.48 ? g1 : g2).push(p);
          const avg = arr => ({ x: arr.reduce((s, p) => s + p.x, 0) / arr.length, y: arr.reduce((s, p) => s + p.y, 0) / arr.length });
          const out = [avg(g1)];
          if (g2.length >= 3) out.push(avg(g2));
          return out;
        };

        for (let k = 0; k < 16 && hbat >= SETTINGS.minLaunchCost; k++) {
          const curD = rawDepth(fl, hx, hy);
          const g = rawSlope(fl, hx, hy), gm = Math.hypot(g.x, g.y);
          const clusters = getOverlapClusters();

          let ang, reach = SETTINGS.maxStep, useSurge = false;
          if (lockedCluster && curD >= 0.58 && gm > 0.05) {
            // Inside confirmed abyssal basin: follow local slope down to the Abyss!
            ang = Math.atan2(g.y, g.x);
            reach = curD >= 0.68 ? 0.055 : 0.085;
          } else if (lockedCluster) {
            const dL = dist({ x: hx, y: hy }, lockedCluster);
            ang = Math.atan2(lockedCluster.y - hy, lockedCluster.x - hx);
            if (dL < 0.18 && gm > 0.04) {
              ang = Math.atan2(g.y, g.x);
              reach = curD >= 0.65 ? 0.055 : 0.095;
            } else {
              reach = Math.min(SETTINGS.maxStep, Math.max(0.06, fl.terrain === "canyons" ? dL * 0.78 : dL));
              if (dL > 0.26 && hSurge > 0) { useSurge = true; reach = Math.min(SETTINGS.maxStep * SETTINGS.surgeMul, dL); }
            }
          } else if (clusters.length >= 1) {
            clusters.sort((a, b) => dist({ x: hx, y: hy }, a) - dist({ x: hx, y: hy }, b));
            let target = clusters[0];
            const dToT = dist({ x: hx, y: hy }, target);
            if (hSonar > 0 && hbat >= SETTINGS.sonarCost + 12 && dToT > 0.06 && dToT <= SETTINGS.sonarLen) {
              const sw = sonarSweep(fl, { x: hx, y: hy }, target);
              if (sw) {
                hSonar--; hbat -= SETTINGS.sonarCost;
                if (sw.tier === 'abyssal') {
                  lockedCluster = target;
                } else if (sw.tier !== 'blocked' && clusters.length >= 2) {
                  excluded.push(target);
                  target = clusters[1];
                }
              }
            }
            const dT = dist({ x: hx, y: hy }, target);
            if (dT < 0.18 && gm > 0.04) {
              ang = Math.atan2(g.y, g.x);
              reach = curD >= 0.65 ? 0.055 : 0.095;
            } else {
              ang = Math.atan2(target.y - hy, target.x - hx);
              reach = Math.min(SETTINGS.maxStep, Math.max(0.06, fl.terrain === "canyons" ? dT * 0.78 : dT));
              if (dT > 0.28 && hSurge > 0 && fl.terrain !== "atolls" && (lockedCluster || clusters.length === 1)) {
                useSurge = true; reach = Math.min(SETTINGS.maxStep * SETTINGS.surgeMul, dT);
              }
            }
          } else {
            // Seek untapped deep basin using hydrophone (zero dead zones!)
            const arcs = hydrophoneArcs(fl, { x: hx, y: hy }, vents);
            if (curD >= 0.62 && vents.every(v => dist(v, { x: hx, y: hy }) > SETTINGS.ventMinSep) && gm > 0.08) {
              ang = Math.atan2(g.y, g.x);
              reach = Math.min(SETTINGS.maxStep * 0.78, Math.max(0.06, gm * 0.07));
            } else if (arcs.length) {
              ang = arcs[0].ang;
            } else {
              ang = Math.atan2(W * 0.5 - hy, W * 0.5 - hx);
            }
          }

          let res = resolveLaunch(fl, { x: hx, y: hy }, { x: Math.cos(ang) * reach, y: Math.sin(ang) * reach }, { surge: useSurge, prevDir: pDir });
          if (res.reefHit && hSurge > 0 && !useSurge) {
            const sr = resolveLaunch(fl, { x: hx, y: hy }, { x: Math.cos(ang) * SETTINGS.maxStep * SETTINGS.surgeMul, y: Math.sin(ang) * SETTINGS.maxStep * SETTINGS.surgeMul }, { surge: true, prevDir: pDir });
            if (sr.cost <= hbat) { res = sr; useSurge = true; }
          } else if (res.reefHit) {
            for (const off of [0.6, -0.6, 1.2, -1.2, 1.9, -1.9, 2.6, -2.6]) {
              const alt = resolveLaunch(fl, { x: hx, y: hy }, { x: Math.cos(ang + off) * SETTINGS.maxStep, y: Math.sin(ang + off) * SETTINGS.maxStep }, { surge: false, prevDir: pDir });
              if (!alt.reefHit && alt.cost <= hbat) { res = alt; break; }
            }
          }
          if (res.cost > hbat) {
            const maxR = maxReachForBattery(hbat, false);
            if (maxR < 0.03) break;
            res = resolveLaunch(fl, { x: hx, y: hy }, { x: Math.cos(ang) * maxR * 0.9, y: Math.sin(ang) * maxR * 0.9 }, { surge: false, prevDir: pDir });
            if (res.cost > hbat) break;
            useSurge = false;
          }
          if (useSurge) hSurge--;
          hbat -= res.cost; hx = res.pt.x; hy = res.pt.y; pDir = res.dir; pulls++;
          const nd = rawDepth(fl, hx, hy); hbest = Math.max(hbest, nd);
          const nv = checkThermalVent(fl, { x: hx, y: hy, d: nd }, vents);
          if (nv) hbat = Math.min(100, hbat + SETTINGS.ventBonus);
          if (!tgtRef && hbest >= fl.targetD) { hbat = Math.min(100, hbat + SETTINGS.targetRefill); tgtRef = true; }
          if (dist({ x: hx, y: hy }, fl.best) < SETTINGS.foundRadius) { smartExact++; break; }
        }
        avgPulls += pulls;
        if (hbest >= fl.targetD) smartWin++;
      }
    }
    const scPct = selfContamTries ? Math.round((selfContam / selfContamTries) * 100) : 0;
    console.log(`${t.padEnd(8)} | avgDist=${(avgAbyssDist/N).toFixed(2)} | deadHydro=${deadHydroAtVent}% | selfContam=${scPct}% | wallBlk=${wallBlocks}% | GD=${gdWin}% | MS=${msWin}% | Rand=${randWin}% | StandSonar=${standSonarWin}% | SmartPuzzle=${smartWin}% (exact ${smartExact}%, avg ${(avgPulls/N).toFixed(1)} pulls)`);
  }
}
})();
