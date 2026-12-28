(function () {
'use strict';

// Deepest Point v18: 2x-Scale Slingshot Expedition (2.3x2.3 Ocean, 3 Hull Lives, Ocean Currents)
// Built directly on v15's refined slingshot submarine mechanics:
// - 2.3 x 2.3 single-screen ocean (2.07x area of v15, zero camera-toggle friction)
// - 3 Hull Integrity (Lives): blind crashes into ridges/reefs/canyon walls cost 1 Hull (0 Hull = Hull Breach)
// - Ocean Currents: revealed stream ribbons physically bend and boost slingshot trajectories (Surge cuts drift 75%)
// - Concave fuel curve, Approximate Seismic Bands (+-0.20), Wall-Blocked Tiered Sonar (5 charges), Surge (2 charges)

const SETTINGS = {
  worldSize: 2.3,          // 2.3 x 2.3 single-screen ocean (5.29 sq u = 2.07x area of v15)
  hullMax: 3,              // 3 Hull Integrity lives; wall/reef/ridge impacts cost 1 Hull
  batteryMax: 110,         // Expedition battery for the 2x ocean
  minLaunchCost: 4,
  costBase: 2.5,
  costSpan: 7.5,           // concave curve (frac^0.75): bold full launches beat timid half-hops
  costExp: 0.75,
  maxStep: 0.29,           // ~9.2 jumps across full ocean width
  surgeCharges: 2,         // 2 tactical Surges (vaults walls with 0 Hull damage, cuts current drift 75%)
  surgeMul: 1.65,          // 0.4125 leap
  surgeExtraCost: 6,
  sonarCharges: 5,         // 5 wide 60-deg wall-blocked tiered Sonar sweeps
  sonarCost: 5,
  sonarLen: 0.78,          // finite range (< minStartDist 1.25 so cannot snipe Abyss from Start)
  sonarHalfAng: 0.52,      // 60-deg wide acoustic sweep
  sonarRays: 27,
  sonarBounceLen: 0.26,
  wallDepth: 0.34,         // shallow ridges, canyon walls, and coral reefs (< 0.34) block launches & damage Hull
  hydroRange: 0.88,        // senses untapped deep basins across the 2.3x2.3 sea
  hydroDepthMin: 0.64,
  ventDepthMin: 0.64,      // deep vents grant +24% fuel + Approximate Seismic Distance Band
  ventMinSep: 0.28,
  ventBonus: 24,
  bandHalfWidth: 0.20,     // approximate seismic annulus width (+-0.20)
  targetRefill: 15,
  glideBonusMax: 0.32,     // Canyons aligned glide
  glideFuelDiscount: 3,
  currentScale: 0.68,      // how strongly ocean currents bend/boost a normal slingshot launch
  currentSurgeMul: 0.25,   // Surge cuts current drift by 75%
  lightRadius: 0.115,
  corridorRadius: 0.052,
  foundRadius: 0.048,
  minStartDist: 1.25,      // strictly enforced on ALL 3 terrains
  metres: 1000,
  gd: { rate: 0.024 },
  momentum: { rate: 0.024, keep: 0.78 }
};

const TERRAINS = {
  clear: {
    id: 'clear',
    name: 'Ridges',
    accent: '#4ae6c8',
    note: 'A 2x volcanic sea with cross-ocean currents and 3 Hull lives. Tap deep vents (640m+) for +24% fuel and Seismic Bands, scout ridges with Sonar, and ride or lead around currents.',
    why: 'Seismic bands narrow the 2x sea, Sonar prevents Hull-damaging crashes, and currents reward leading your slingshot.'
  },
  canyons: {
    id: 'canyons',
    name: 'Canyons',
    accent: '#f6c55c',
    note: 'A multi-forked rift network with downstream rift currents and sheer walls. Glide with the flow, scout branch splits with Sonar, and guard your 3 Hull pips.',
    why: 'Riding downstream canyon currents saves fuel across long rifts, while sloppy turns slam into sheer canyon walls.'
  },
  atolls: {
    id: 'atolls',
    name: 'Atolls',
    accent: '#e87a5d',
    note: 'Clustered coral rings and swirling tidal currents. Sonar reveals reef walls and lagoon channels; lead your shots across currents or Surge cleanly over coral rims.',
    why: 'Tidal currents bend careless shots straight into Hull-damaging coral rims, making channel alignment and Surge timing critical.'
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
  const r = rng('v18-day:' + dateStr)();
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
        const gw = h.gapW || 0.44;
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

// Smooth Gaussian-ribbon ocean current vector at (x, y)
function currentAt(f, x, y) {
  let vx = 0, vy = 0;
  if (!f || !f.currents) return { x: 0, y: 0, speed: 0 };
  for (const c of f.currents) {
    const dx = x - c.x, dy = y - c.y;
    const u = dx * c.ca + dy * c.sa;
    const v = -dx * c.sa + dy * c.ca;
    const w = Math.exp(-0.5 * ((u * u) / (c.rx * c.rx) + (v * v) / (c.ry * c.ry)));
    vx += c.vx * w;
    vy += c.vy * w;
  }
  return { x: vx, y: vy, speed: Math.hypot(vx, vy) };
}

// Concave fuel curve: bold full launches are strictly more fuel-efficient per unit than half-hops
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

function checkThermalVent(f, pt, tappedVents) {
  if (pt.d < SETTINGS.ventDepthMin) return null;
  for (const v of tappedVents) {
    if (dist(pt, v) < SETTINGS.ventMinSep) return null;
  }
  const trueR = f && f.best ? dist(pt, f.best) : 0;
  const rn = rng(`band:${f ? f.seed : ''}:${Math.round(pt.x * 10)}:${Math.round(pt.y * 10)}`)();
  const jitter = (rn - 0.5) * 0.12;
  const centerR = Math.max(0.10, trueR + jitter);
  const rIn = Math.max(0.05, centerR - SETTINGS.bandHalfWidth);
  const rOut = centerR + SETTINGS.bandHalfWidth;
  const vent = { x: pt.x, y: pt.y, d: pt.d, trueR, centerR, rIn, rOut };
  tappedVents.push(vent);
  return vent;
}

function hydrophoneArcs(f, pos, tappedVents = []) {
  const out = [];
  const isTapped = h => tappedVents.some(v => dist(v, h) < SETTINGS.ventMinSep);
  for (const h of f.holes) {
    if (h.d < SETTINGS.hydroDepthMin) continue;
    if (isTapped(h)) continue;
    const d = dist(pos, h);
    if (d < 0.10 || d > SETTINGS.hydroRange) continue;
    const ang = Math.atan2(h.y - pos.y, h.x - pos.x);
    const strength = clamp(1 - (d - 0.10) / (SETTINGS.hydroRange - 0.10), 0.35, 1);
    out.push({ ang, strength, distant: false });
  }
  if (!out.length && f.holes.length) {
    let bestH = null, bestD = 1e9;
    for (const h of f.holes) {
      if (h.d < SETTINGS.hydroDepthMin || isTapped(h)) continue;
      const d = dist(pos, h);
      if (d >= 0.10 && d < bestD) { bestD = d; bestH = h; }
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

// Launch physics with Ocean Current trajectory integration + Hull-damaging wall collisions
// opts.canSeeCurrent(x, y): optional predicate used by drag preview so hidden currents are never leaked
// opts.ignoreWalls: optional boolean used by drag preview when aiming into unrevealed dark water
function resolveLaunch(f, a, pull, opts = {}) {
  const W = SETTINGS.worldSize;
  const surge = !!opts.surge;
  const prevDir = opts.prevDir || null;
  const canSeeCurrent = opts.canSeeCurrent || null;
  const ignoreWalls = !!opts.ignoreWalls;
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

  const steps = 24;
  const stepDx = (px * glideMul) / steps;
  const stepDy = (py * glideMul) / steps;
  const curScale = SETTINGS.currentScale * (surge ? SETTINGS.currentSurgeMul : 1.0) * (usedDist / SETTINGS.maxStep);
  const startD = rawDepth(f, a.x, a.y);
  const blockD = f.terrain === 'atolls' ? SETTINGS.wallDepth : f.terrain === 'canyons' ? SETTINGS.wallDepth - 0.04 : SETTINGS.wallDepth - 0.03;

  let sx = a.x, sy = a.y;
  let driftX = 0, driftY = 0;
  let wallHit = false;
  const pathPts = [{ x: sx, y: sy }];

  for (let i = 1; i <= steps; i++) {
    let cx = 0, cy = 0;
    if (!canSeeCurrent || canSeeCurrent(sx, sy)) {
      const cv = currentAt(f, sx, sy);
      cx = (cv.x * curScale) / steps;
      cy = (cv.y * curScale) / steps;
      driftX += cx;
      driftY += cy;
    }
    sx = clamp(sx + stepDx + cx, 0.04, W - 0.04);
    sy = clamp(sy + stepDy + cy, 0.04, W - 0.04);
    if (i % 3 === 0 || i === steps) pathPts.push({ x: sx, y: sy });

    if (!surge && !ignoreWalls && usedDist > 0.04 && i >= 2) {
      const sd = rawDepth(f, sx, sy);
      if (sd < blockD && startD >= blockD - 0.04) {
        wallHit = true;
        if (pathPts[pathPts.length - 1].x !== sx || pathPts[pathPts.length - 1].y !== sy) {
          pathPts.push({ x: sx, y: sy });
        }
        break;
      }
    }
  }

  const pt = { x: sx, y: sy };
  const rawEnd = {
    x: clamp(a.x + px * glideMul + driftX, 0.04, W - 0.04),
    y: clamp(a.y + py * glideMul + driftY, 0.04, W - 0.04)
  };
  const driftMag = Math.hypot(driftX, driftY);
  const actualDist = wallHit ? dist(a, pt) : usedDist;
  const cost = wallHit
    ? Math.min(fuelCost(usedDist, surge, glideDiscount), fuelCost(actualDist, false, 0) + 2)
    : fuelCost(usedDist, surge, glideDiscount);

  const moveX = pt.x - a.x, moveY = pt.y - a.y;
  const moveL = Math.hypot(moveX, moveY);
  const dir = moveL > 1e-4 ? { x: moveX / moveL, y: moveY / moveL } : null;
  return {
    pt, rawEnd, pathPts, cost, usedDist, surge, glideMul, glideDiscount,
    reefHit: wallHit, hullDamage: wallHit ? 1 : 0, driftMag, dir
  };
}

function sonarSweep(f, origin, target) {
  const W = SETTINGS.worldSize;
  let dx = target.x - origin.x, dy = target.y - origin.y;
  const l = Math.hypot(dx, dy);
  if (l < 1e-4) return null;
  const baseAng = Math.atan2(dy, dx);
  const half = SETTINGS.sonarHalfAng;
  const nRays = SETTINGS.sonarRays;
  const step = 0.018;
  const maxSteps = Math.ceil(SETTINGS.sonarLen / step);
  const bounceSteps = Math.ceil(SETTINGS.sonarBounceLen / step);
  const startD = rawDepth(f, origin.x, origin.y);
  const wallThresh = SETTINGS.wallDepth;

  const rays = [];
  let wallHits = 0;
  let peakD = 0;

  for (let ri = 0; ri < nRays; ri++) {
    const frac = nRays === 1 ? 0 : (ri / (nRays - 1)) * 2 - 1;
    const ang = baseAng + frac * half;
    let ux = Math.cos(ang), uy = Math.sin(ang);
    let x = origin.x, y = origin.y;
    const primary = [];
    let hitWall = null;
    let deepHit = null;
    let leftOwnBasin = startD < SETTINGS.ventDepthMin - 0.04;

    for (let s = 1; s <= maxSteps; s++) {
      x += ux * step; y += uy * step;
      if (x < 0.03 || x > W - 0.03 || y < 0.03 || y > W - 0.03) break;
      const d = rawDepth(f, x, y);
      primary.push({ x, y, d });
      if (!leftOwnBasin) {
        if (d < SETTINGS.ventDepthMin - 0.06 || s >= 16) leftOwnBasin = true;
      }
      if (s >= 5 && leftOwnBasin) {
        if (d > peakD) peakD = d;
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
    bandLabel = wallHits >= 8 ? 'Deep vent + Wall' : 'Deep vent (640m+)';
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
  let x = p.x, y = p.y, st = 0.045;
  for (let i = 0; i < 65; i++) {
    const g = rawSlope(f, x, y), m = Math.hypot(g.x, g.y);
    if (m < 1e-5) break;
    const nx = clamp(x + (g.x / m) * st, 0.06, W - 0.06);
    const ny = clamp(y + (g.y / m) * st, 0.06, W - 0.06);
    if (rawDepth(f, nx, ny) > rawDepth(f, x, y)) { x = nx; y = ny; }
    else st *= 0.5;
  }
  return { x, y, d: rawDepth(f, x, y) };
}

function holesOf(f) {
  const W = SETTINGS.worldSize;
  const out = [];
  for (const h of f.hills) {
    if (h.a <= 0 || h.broad) continue;
    const q = settle(f, { x: clamp(h.x, 0.08, W - 0.08), y: clamp(h.y, 0.08, W - 0.08) });
    if (!out.some(o => dist(o, q) < 0.18)) out.push(q);
  }
  return out.sort((a, b) => b.d - a.d);
}

function addCurrent(f, x, y, rx, ry, ang, speed) {
  const ca = Math.cos(ang), sa = Math.sin(ang);
  f.currents.push({ x, y, rx, ry, ang, ca, sa, speed, vx: ca * speed, vy: sa * speed });
}

function makeFloor(seed, terrainId = 'clear') {
  const W = SETTINGS.worldSize;
  const r = rng('v18:' + terrainId + ':' + seed);
  const R = (a, b) => a + r() * (b - a);
  const f = { seed, terrain: terrainId, worldSize: W, base: 0.36, hills: [], currents: [], best: null, holes: [], start: null, targetD: 0 };

  if (terrainId === 'canyons') {
    // 2.3x2.3 Multi-Forked Rift Network: trunk -> junction -> 2 main arms -> secondary sub-fork on one arm + downstream currents!
    f.base = 0.25;
    const trunkAng = R(0, Math.PI * 2);
    const ca = Math.cos(trunkAng), sa = Math.sin(trunkAng);
    const jx = clamp(W * 0.5 - ca * 0.14 + (r() - 0.5) * 0.10, 0.78, W - 0.78);
    const jy = clamp(W * 0.5 - sa * 0.14 + (r() - 0.5) * 0.10, 0.78, W - 0.78);

    // 1. Long main trunk canyon + downstream trunk current
    const tx = clamp(jx - ca * 0.44, 0.26, W - 0.26);
    const ty = clamp(jy - sa * 0.44, 0.26, W - 0.26);
    f.hills.push({ x: tx, y: ty, rx: 0.52, ry: 0.135, ang: trunkAng, ca, sa, a: R(0.30, 0.35) });
    addCurrent(f, tx, ty, 0.48, 0.15, trunkAng, R(0.085, 0.115));

    // 2. Two primary arms (+-0.68 rad), plus a secondary fork on the abyss arm or decoy arm
    const armSpread = R(0.64, 0.74);
    const abyssArmSign = r() < 0.5 ? 1 : -1;
    const subForkSign = r() < 0.5 ? 1 : -1;
    const armLen = R(0.68, 0.78);

    for (const sign of [1, -1]) {
      const aArm = trunkAng + sign * armSpread;
      const ca2 = Math.cos(aArm), sa2 = Math.sin(aArm);
      const mx = clamp(jx + ca2 * (armLen * 0.48), 0.24, W - 0.24);
      const my = clamp(jy + sa2 * (armLen * 0.48), 0.24, W - 0.24);
      f.hills.push({ x: mx, y: my, rx: 0.36, ry: 0.125, ang: aArm, ca: ca2, sa: sa2, a: R(0.30, 0.34) });
      addCurrent(f, mx, my, 0.38, 0.14, aArm, R(0.08, 0.11));

      if (sign === abyssArmSign) {
        // Secondary Y-fork off the abyss arm!
        const j2x = clamp(jx + ca2 * (armLen * 0.62), 0.36, W - 0.36);
        const j2y = clamp(jy + sa2 * (armLen * 0.62), 0.36, W - 0.36);
        for (const sub of [1, -1]) {
          const aSub = aArm + sub * 0.52;
          const cs = Math.cos(aSub), ss = Math.sin(aSub);
          const ex = clamp(j2x + cs * 0.40, 0.22, W - 0.22);
          const ey = clamp(j2y + ss * 0.40, 0.22, W - 0.22);
          const isAbyss = sub === subForkSign;
          f.hills.push({ x: clamp(j2x + cs * 0.20, 0.22, W - 0.22), y: clamp(j2y + ss * 0.20, 0.22, W - 0.22), rx: 0.24, ry: 0.112, ang: aSub, ca: cs, sa: ss, a: 0.26 });
          f.hills.push({ x: ex, y: ey, rx: R(0.16, 0.19), ry: R(0.105, 0.125), ang: aSub, ca: cs, sa: ss, a: isAbyss ? R(0.47, 0.53) : R(0.32, 0.37) });
        }
        // Secondary divider ridge between sub-forks
        f.hills.push({ x: clamp(j2x + ca2 * 0.26, 0.22, W - 0.22), y: clamp(j2y + sa2 * 0.26, 0.22, W - 0.22), rx: 0.20, ry: 0.085, ang: aArm, ca: ca2, sa: sa2, a: -R(0.28, 0.34) });
      } else {
        // Deep decoy terminus on the other primary arm
        const ex = clamp(jx + ca2 * armLen, 0.22, W - 0.22);
        const ey = clamp(jy + sa2 * armLen, 0.22, W - 0.22);
        f.hills.push({ x: ex, y: ey, rx: R(0.18, 0.22), ry: R(0.10, 0.12), ang: aArm, ca: ca2, sa: sa2, a: R(0.34, 0.39) });
      }
    }

    // 3. Steep primary divider ridge between the two main arms
    const dxR = clamp(jx + ca * 0.44, 0.26, W - 0.26);
    const dyR = clamp(jy + sa * 0.44, 0.26, W - 0.26);
    f.hills.push({ x: dxR, y: dyR, rx: 0.34, ry: 0.11, ang: trunkAng, ca, sa, a: -R(0.32, 0.38) });

    // 4. Three side-vent alcoves connected to trunk/junction by open passes
    for (const side of [1, -1]) {
      const vx = clamp(jx - ca * 0.28 - sa * side * 0.50, 0.22, W - 0.22);
      const vy = clamp(jy - sa * 0.28 + ca * side * 0.50, 0.22, W - 0.22);
      const px = clamp(jx - ca * 0.32 - sa * side * 0.28, 0.22, W - 0.22);
      const py = clamp(jy - sa * 0.32 + ca * side * 0.28, 0.22, W - 0.22);
      const aPass = trunkAng + side * 1.15;
      f.hills.push({ x: px, y: py, rx: 0.24, ry: 0.095, ang: aPass, ca: Math.cos(aPass), sa: Math.sin(aPass), a: 0.19 });
      f.hills.push({ x: vx, y: vy, rx: 0.17, ry: 0.105, ang: trunkAng + side * 0.5, ca: Math.cos(trunkAng + side * 0.5), sa: Math.sin(trunkAng + side * 0.5), a: R(0.42, 0.47) });
    }

    const holes = holesOf(f);
    f.holes = holes;
    f.best = holes[0];

    // Start at the foot of the trunk (strictly >= 1.25 from Abyss)
    let bestSt = null, bestD = -1;
    for (const along of [-0.84, -0.76, -0.68, -0.60]) {
      for (const side of [-0.08, 0, 0.08]) {
        const sx = clamp(jx + ca * along - sa * side, 0.16, W - 0.16);
        const sy = clamp(jy + sa * along + ca * side, 0.16, W - 0.16);
        const dA = dist({ x: sx, y: sy }, f.best);
        if (rawDepth(f, sx, sy) >= SETTINGS.wallDepth + 0.04 && dA > bestD) { bestD = dA; bestSt = { x: sx, y: sy }; }
      }
    }
    f.start = bestSt || { x: clamp(jx - ca * 0.72, 0.16, W - 0.16), y: clamp(jy - sa * 0.72, 0.16, W - 0.16) };
    const decoyMax = holes[1] ? holes[1].d : f.best.d - 0.14;
    f.targetD = Math.min(f.best.d - 0.024, decoyMax + Math.max(0.028, (f.best.d - decoyMax) * 0.48));
    return f;
  }

  if (terrainId === 'atolls') {
    f.base = 0.40;
    const ang = R(0, Math.PI * 2);
    const bx = clamp(W * 0.5 + Math.cos(ang) * R(0.62, 0.80), 0.28, W - 0.28);
    const by = clamp(W * 0.5 + Math.sin(ang) * R(0.62, 0.80), 0.28, W - 0.28);
    const toCenter = Math.atan2(W * 0.5 - by, W * 0.5 - bx);
    const abyssGap = toCenter + R(-0.50, 0.50);
    f.hills.push({ x: bx, y: by, s: 0.14, a: R(0.49, 0.55), ring: true, R: R(0.22, 0.26), rim: R(0.31, 0.36), w: 0.044, gapAng: abyssGap, gapW: 0.48 });

    // 7 outer basins: 3 ringed decoy atolls + 4 open thermal vents
    const used = [{ x: bx, y: by }];
    for (let i = 0; i < 7; i++) {
      for (let t = 0; t < 60; t++) {
        const px = R(0.24, W - 0.24), py = R(0.24, W - 0.24);
        if (used.every(u => dist(u, { x: px, y: py }) > 0.46)) {
          if (i < 3) {
            f.hills.push({ x: px, y: py, s: 0.12, a: R(0.29, 0.35), ring: true, R: R(0.20, 0.23), rim: R(0.29, 0.34), w: 0.042, gapAng: R(0, Math.PI * 2), gapW: 0.45 });
          } else {
            f.hills.push({ x: px, y: py, s: 0.11, a: R(0.29, 0.36) });
          }
          used.push({ x: px, y: py });
          break;
        }
      }
    }

    // 3 swirling inter-atoll tidal currents
    for (let i = 0; i < 3; i++) {
      const ca = R(0, Math.PI * 2);
      const cx = clamp(W * 0.5 + Math.cos(ca + i * 2.1) * R(0.30, 0.62), 0.35, W - 0.35);
      const cy = clamp(W * 0.5 + Math.sin(ca + i * 2.1) * R(0.30, 0.62), 0.35, W - 0.35);
      addCurrent(f, cx, cy, R(0.44, 0.60), R(0.16, 0.22), ca + Math.PI * 0.5, R(0.08, 0.115));
    }

    const holes = holesOf(f);
    f.holes = holes;
    f.best = holes[0];

    let bestSt = null, bestSc = -1e9;
    const rings = f.hills.filter(h => h.ring);
    for (let k = 0; k < 180; k++) {
      const p = { x: R(0.18, W - 0.18), y: R(0.18, W - 0.18) };
      const dB = dist(p, f.best);
      if (dB < SETTINGS.minStartDist) continue;
      if (rawDepth(f, p.x, p.y) < SETTINGS.wallDepth + 0.06) continue;
      if (rings.some(h => dist(p, h) < h.R + h.w * 2.3)) continue;
      const nearDecoy = Math.min(...holes.slice(1).map(h => dist(p, h)));
      const sc = (nearDecoy > 0.25 && nearDecoy < 0.55 ? 2.0 : 0) + dB * 0.5;
      if (sc > bestSc) { bestSc = sc; bestSt = p; }
    }
    f.start = bestSt || { x: clamp(W - bx, 0.20, W - 0.20), y: clamp(by, 0.20, W - 0.20) };
    const decoyMax = holes[1] ? holes[1].d : f.best.d - 0.14;
    f.targetD = Math.min(f.best.d - 0.024, decoyMax + Math.max(0.028, (f.best.d - decoyMax) * 0.48));
    return f;
  }

  // 'clear' ('Ridges'): 2.3x2.3 sea with broad macro-trough + 9 basins + 7 volcanic ridges + 3 cross-ocean currents
  f.base = 0.32;
  const bx = R(0.28, W - 0.28), by = R(0.28, W - 0.28);
  f.hills.push({ x: clamp(bx + R(-0.18, 0.18), 0.28, W - 0.28), y: clamp(by + R(-0.18, 0.18), 0.28, W - 0.28), s: 0.85, a: 0.24, broad: true });
  const deep = { x: bx, y: by, s: R(0.12, 0.15), a: R(0.43, 0.49) };
  f.hills.push(deep);

  const used = [deep];
  for (let i = 0; i < 8; i++) {
    for (let t = 0; t < 55; t++) {
      const p = { x: R(0.20, W - 0.20), y: R(0.20, W - 0.20) };
      if (used.every(u => dist(u, p) > 0.44)) {
        const h = { x: p.x, y: p.y, s: R(0.11, 0.15), a: R(0.32, 0.39) };
        f.hills.push(h);
        used.push(h);
        break;
      }
    }
  }
  // 7 volcanic ridges creating acoustic shadows and Hull-crash hazards
  for (let i = 0; i < 7; i++) {
    for (let t = 0; t < 40; t++) {
      const rx = R(0.28, W - 0.28), ry = R(0.28, W - 0.28);
      if (used.every(u => dist(u, { x: rx, y: ry }) > 0.26)) {
        const ra = R(0, Math.PI * 2);
        f.hills.push({ x: rx, y: ry, rx: R(0.24, 0.38), ry: R(0.058, 0.075), ang: ra, ca: Math.cos(ra), sa: Math.sin(ra), a: -R(0.28, 0.36) });
        break;
      }
    }
  }
  // 3 cross-ocean currents
  for (let i = 0; i < 3; i++) {
    const cx = R(0.45, W - 0.45), cy = R(0.45, W - 0.45);
    const ca = R(0, Math.PI * 2);
    addCurrent(f, cx, cy, R(0.55, 0.78), R(0.18, 0.24), ca, R(0.085, 0.12));
  }

  const holes = holesOf(f);
  f.holes = holes;
  f.best = holes[0];

  let bestStart = null, bestSc = -1e9;
  for (let k = 0; k < 180; k++) {
    const p = { x: R(0.16, W - 0.16), y: R(0.16, W - 0.16) };
    const db = dist(p, f.best);
    if (db < SETTINGS.minStartDist) continue;
    if (rawDepth(f, p.x, p.y) < SETTINGS.wallDepth + 0.05) continue;
    const nearDecoy = Math.min(...holes.slice(1).map(h => dist(p, h)));
    const sc = (nearDecoy > 0.22 && nearDecoy < 0.50 ? 2.0 : 0) + db * 0.5;
    if (sc > bestSc) { bestSc = sc; bestStart = p; }
  }
  f.start = bestStart || { x: f.best.x > W * 0.5 ? 0.24 : W - 0.24, y: f.best.y > W * 0.5 ? 0.24 : W - 0.24 };
  const decoyMax = holes[1] ? holes[1].d : f.best.d - 0.13;
  f.targetD = Math.min(f.best.d - 0.022, decoyMax + Math.max(0.028, (f.best.d - decoyMax) * 0.50));
  return f;
}

function optimizer(f, kind) {
  if (kind === 'multistart') {
    const W = SETTINGS.worldSize;
    const r = rng('ms:' + f.terrain + ':' + f.seed);
    // 4 spread-out restart probes sharing the 120% expedition fuel budget (30% each)
    const probes = [
      { x: f.start.x, y: f.start.y },
      { x: clamp(W - f.start.x + (r() - 0.5) * 0.45, 0.24, W - 0.24), y: clamp(f.start.y + (r() - 0.5) * 0.55, 0.24, W - 0.24) },
      { x: clamp(f.start.x + (r() - 0.5) * 0.55, 0.24, W - 0.24), y: clamp(W - f.start.y + (r() - 0.5) * 0.45, 0.24, W - 0.24) },
      { x: clamp(W - f.start.x + (r() - 0.5) * 0.50, 0.24, W - 0.24), y: clamp(W - f.start.y + (r() - 0.5) * 0.50, 0.24, W - 0.24) }
    ];
    let bestD = 0, totalBat = SETTINGS.batteryMax, foundAny = false;
    const path = [];
    for (let pi = 0; pi < probes.length && totalBat >= SETTINGS.minLaunchCost; pi++) {
      let x = probes[pi].x, y = probes[pi].y;
      let segBat = pi === probes.length - 1 ? totalBat : Math.min(totalBat, 30);
      totalBat -= segBat;
      const d0 = rawDepth(f, x, y);
      if (d0 > bestD) bestD = d0;
      const hit0 = dist({ x, y }, f.best) < SETTINGS.foundRadius;
      if (hit0) foundAny = true;
      path.push({ x, y, d: d0, battery: totalBat + segBat, restart: pi > 0, cleared: bestD >= f.targetD || foundAny, found: hit0 });
      for (let step = 0; step < 6 && segBat >= SETTINGS.minLaunchCost; step++) {
        const g = rawSlope(f, x, y), l = Math.hypot(g.x, g.y);
        if (l < 0.008) break;
        const reach = Math.min(maxReachForBattery(segBat, false), Math.max(0.06, Math.min(0.20, l * 0.15)));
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
  for (let i = 0; i < 20 && battery >= SETTINGS.minLaunchCost; i++) {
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
  rawDepth, rawSlope, depth, slope, currentAt, fuelCost, maxReachForBattery,
  hydrophoneArcs, checkThermalVent, resolveLaunch, sonarSweep,
  settle, holesOf, makeFloor, optimizer
};

if (typeof module !== 'undefined' && module.exports) module.exports = API;
else if (typeof globalThis !== 'undefined') globalThis.DeepestRules = API;

if (typeof require !== 'undefined' && require.main === module) {
  const W = SETTINGS.worldSize;
  const halfUnit = fuelCost(SETTINGS.maxStep * 0.5, false) / (SETTINGS.maxStep * 0.5);
  const fullUnit = fuelCost(SETTINGS.maxStep, false) / SETTINGS.maxStep;
  console.log(`v18 Ocean: ${W}x${W} (${(W*W/(1.6*1.6)).toFixed(2)}x v15 area) | Hull=${SETTINGS.hullMax} | Fuel=${SETTINGS.batteryMax}`);
  console.log(`Fuel efficiency: half-hop=${halfUnit.toFixed(1)}%/u vs full-launch=${fullUnit.toFixed(1)}%/u (full is ${((1 - fullUnit/halfUnit)*100).toFixed(0)}% more efficient)`);

  for (const t of TERRAIN_IDS) {
    let gdWin = 0, msWin = 0, randWin = 0, standSonarWin = 0, smartWin = 0, smartExact = 0, smartBreach = 0, avgPulls = 0, avgHull = 0;
    let deadHydroAtVent = 0, selfContam = 0, selfContamTries = 0, avgAbyssDist = 0, wallBlocks = 0;
    const N = 100;
    for (let i = 0; i < N; i++) {
      const fl = makeFloor(`v17-${t}-${i}`, t);
      avgAbyssDist += dist(fl.start, fl.best);
      if (optimizer(fl, 'gd').at(-1).cleared) gdWin++;
      if (optimizer(fl, 'multistart').at(-1).cleared) msWin++;

      const firstVent = fl.holes[1] || fl.start;
      const vList = [];
      checkThermalVent(fl, firstVent, vList);
      if (hydrophoneArcs(fl, firstVent, vList).length === 0) deadHydroAtVent++;
      for (let aTry = 0; aTry < 12; aTry++) {
        const angT = (aTry / 12) * Math.PI * 2;
        const tx = firstVent.x + Math.cos(angT) * 0.6, ty = firstVent.y + Math.sin(angT) * 0.6;
        const hasRealBasin = fl.holes.some(h => {
          const dh = dist(firstVent, h);
          if (dh < 0.18 || dh > SETTINGS.sonarLen + 0.14) return false;
          const da = Math.abs(Math.atan2(Math.sin(Math.atan2(h.y - firstVent.y, h.x - firstVent.x) - angT), Math.cos(Math.atan2(h.y - firstVent.y, h.x - firstVent.x) - angT)));
          return da < SETTINGS.sonarHalfAng + 0.16;
        });
        if (!hasRealBasin) {
          selfContamTries++;
          const swC = sonarSweep(fl, firstVent, { x: tx, y: ty });
          if (swC && swC.rays.some(r => r.deepHit && dist(firstVent, r.deepHit) < 0.26)) selfContam++;
          break;
        }
      }

      const sw0 = sonarSweep(fl, fl.start, { x: W * 0.5, y: W * 0.5 });
      if (sw0 && sw0.wallHits > 0) wallBlocks++;

      // Random
      {
        const r = rng('rand:' + t + ':' + i);
        let rx = fl.start.x, ry = fl.start.y, rbat = SETTINGS.batteryMax, rhull = SETTINGS.hullMax, rbest = rawDepth(fl, rx, ry);
        for (let k = 0; k < 14 && rbat >= SETTINGS.minLaunchCost && rhull > 0; k++) {
          const a = r() * Math.PI * 2, d0 = SETTINGS.maxStep * (0.5 + r() * 0.5);
          const res = resolveLaunch(fl, { x: rx, y: ry }, { x: Math.cos(a) * d0, y: Math.sin(a) * d0 }, {});
          if (res.cost > rbat) break;
          rbat -= res.cost; rhull -= res.hullDamage; rx = res.pt.x; ry = res.pt.y;
          rbest = Math.max(rbest, rawDepth(fl, rx, ry));
        }
        if (rbest >= fl.targetD) randWin++;
      }

      // Stand-and-Sonar exploit
      {
        let ex = fl.start.x, ey = fl.start.y, ebat = SETTINGS.batteryMax, ehull = SETTINGS.hullMax, eSurge = SETTINGS.surgeCharges;
        let ebest = rawDepth(fl, ex, ey), pDir = null;
        let aimAng = Math.atan2(W * 0.5 - ey, W * 0.5 - ex);
        for (let q = 0; q < SETTINGS.sonarCharges && ebat >= SETTINGS.sonarCost; q++) {
          const a = aimAng + q * 1.05;
          const sw = sonarSweep(fl, { x: ex, y: ey }, { x: ex + Math.cos(a) * 0.6, y: ey + Math.sin(a) * 0.6 });
          ebat -= SETTINGS.sonarCost;
          if (sw && sw.tier === 'abyssal') { aimAng = a; break; }
        }
        for (let k = 0; k < 12 && ebat >= SETTINGS.minLaunchCost && ehull > 0; k++) {
          const useSurge = (k === 0 && eSurge > 0);
          const reach = SETTINGS.maxStep * (useSurge ? SETTINGS.surgeMul : 1);
          const res = resolveLaunch(fl, { x: ex, y: ey }, { x: Math.cos(aimAng) * reach, y: Math.sin(aimAng) * reach }, { surge: useSurge, prevDir: pDir });
          if (res.cost > ebat) break;
          if (useSurge) eSurge--;
          ebat -= res.cost; ehull -= res.hullDamage; ex = res.pt.x; ey = res.pt.y; pDir = res.dir;
          ebest = Math.max(ebest, rawDepth(fl, ex, ey));
          if (ebest >= fl.targetD) break;
        }
        if (ebest >= fl.targetD) standSonarWin++;
      }

      // SmartPuzzleBot with 3 Hull Lives & Current compensation
      {
        let hx = fl.start.x, hy = fl.start.y, hbat = SETTINGS.batteryMax, hhull = SETTINGS.hullMax, hSurge = SETTINGS.surgeCharges, hSonar = SETTINGS.sonarCharges;
        let hbest = rawDepth(fl, hx, hy), vents = [], tgtRef = false, pDir = null, pulls = 0, hitExact = false;
        let lockedCluster = null;
        const excluded = [];
        checkThermalVent(fl, { x: hx, y: hy, d: hbest }, vents);

        const getOverlapClusters = () => {
          if (vents.length < 2) return [];
          const G = 26, pts = [];
          for (let gx = 0; gx < G; gx++) for (let gy = 0; gy < G; gy++) {
            const px = 0.08 + (gx + 0.5) / G * (W - 0.16);
            const py = 0.08 + (gy + 0.5) / G * (W - 0.16);
            if (vents.every(v => { const d = dist(v, { x: px, y: py }); return d >= v.rIn && d <= v.rOut; })) {
              if (excluded.every(e => dist(e, { x: px, y: py }) > 0.34)) pts.push({ x: px, y: py });
            }
          }
          if (!pts.length) return [];
          const c1 = pts[0], g1 = [], g2 = [];
          for (const p of pts) (dist(p, c1) < 0.62 ? g1 : g2).push(p);
          const avg = arr => ({ x: arr.reduce((s, p) => s + p.x, 0) / arr.length, y: arr.reduce((s, p) => s + p.y, 0) / arr.length });
          const out = [avg(g1)];
          if (g2.length >= 3) out.push(avg(g2));
          return out;
        };

        for (let k = 0; k < 24 && hbat >= SETTINGS.minLaunchCost && hhull > 0; k++) {
          const curD = rawDepth(fl, hx, hy);
          const g = rawSlope(fl, hx, hy), gm = Math.hypot(g.x, g.y);
          const clusters = getOverlapClusters();

          let ang, reach = SETTINGS.maxStep, useSurge = false;
          if (lockedCluster && curD >= 0.58 && gm > 0.05) {
            ang = Math.atan2(g.y, g.x);
            reach = curD >= 0.68 ? 0.065 : 0.10;
          } else if (lockedCluster) {
            const dL = dist({ x: hx, y: hy }, lockedCluster);
            ang = Math.atan2(lockedCluster.y - hy, lockedCluster.x - hx);
            if (dL < 0.22 && gm > 0.04) {
              ang = Math.atan2(g.y, g.x);
              reach = curD >= 0.65 ? 0.065 : 0.105;
            } else {
              reach = Math.min(SETTINGS.maxStep, Math.max(0.07, fl.terrain === 'canyons' ? dL * 0.78 : dL));
              if (dL > 0.30 && hSurge > 0) { useSurge = true; reach = Math.min(SETTINGS.maxStep * SETTINGS.surgeMul, dL); }
            }
          } else if (clusters.length >= 1) {
            clusters.sort((a, b) => dist({ x: hx, y: hy }, a) - dist({ x: hx, y: hy }, b));
            let target = clusters[0];
            const dToT = dist({ x: hx, y: hy }, target);
            if (hSonar > 0 && hbat >= SETTINGS.sonarCost + 14 && dToT > 0.08 && dToT <= SETTINGS.sonarLen) {
              const sw = sonarSweep(fl, { x: hx, y: hy }, target);
              if (sw) {
                hSonar--; hbat -= SETTINGS.sonarCost;
                if (sw.tier === 'abyssal') lockedCluster = target;
                else if (sw.tier !== 'blocked' && clusters.length >= 2) { excluded.push(target); target = clusters[1]; }
              }
            }
            const dT = dist({ x: hx, y: hy }, target);
            if (dT < 0.22 && gm > 0.04) {
              ang = Math.atan2(g.y, g.x);
              reach = curD >= 0.65 ? 0.065 : 0.105;
            } else {
              ang = Math.atan2(target.y - hy, target.x - hx);
              reach = Math.min(SETTINGS.maxStep, Math.max(0.07, fl.terrain === 'canyons' ? dT * 0.78 : dT));
              if (dT > 0.32 && hSurge > 0 && fl.terrain !== 'atolls' && (lockedCluster || clusters.length === 1)) {
                useSurge = true; reach = Math.min(SETTINGS.maxStep * SETTINGS.surgeMul, dT);
              }
            }
          } else {
            const arcs = hydrophoneArcs(fl, { x: hx, y: hy }, vents);
            if (curD >= 0.62 && vents.every(v => dist(v, { x: hx, y: hy }) > SETTINGS.ventMinSep) && gm > 0.08) {
              ang = Math.atan2(g.y, g.x);
              reach = Math.min(SETTINGS.maxStep * 0.78, Math.max(0.07, gm * 0.07));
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
            // Try flanking to avoid losing Hull
            for (const off of [0.55, -0.55, 1.1, -1.1, 1.8, -1.8]) {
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
          hbat -= res.cost; hhull = Math.max(0, hhull - res.hullDamage);
          hx = res.pt.x; hy = res.pt.y; pDir = res.dir; pulls++;
          if (hhull <= 0) { smartBreach++; break; }
          const nd = rawDepth(fl, hx, hy); hbest = Math.max(hbest, nd);
          const nv = checkThermalVent(fl, { x: hx, y: hy, d: nd }, vents);
          if (nv) hbat = Math.min(SETTINGS.batteryMax, hbat + SETTINGS.ventBonus);
          if (!tgtRef && hbest >= fl.targetD) { hbat = Math.min(SETTINGS.batteryMax, hbat + SETTINGS.targetRefill); tgtRef = true; }
          if (dist({ x: hx, y: hy }, fl.best) < SETTINGS.foundRadius) { smartExact++; hitExact = true; break; }
        }
        avgPulls += pulls;
        avgHull += hhull;
        if ((hbest >= fl.targetD || hitExact) && hhull > 0) smartWin++;
      }
    }
    const scPct = selfContamTries ? Math.round((selfContam / selfContamTries) * 100) : 0;
    console.log(`${t.padEnd(8)} | avgDist=${(avgAbyssDist/N).toFixed(2)} | deadHydro=${deadHydroAtVent}% | selfContam=${scPct}% | GD=${gdWin}% | MS=${msWin}% | Rand=${randWin}% | StandSonar=${standSonarWin}% | Smart=${smartWin}% (exact ${smartExact}%, breach ${smartBreach}%, avgHull ${(avgHull/N).toFixed(2)}, avg ${(avgPulls/N).toFixed(1)} pulls)`);
  }
}
})();
