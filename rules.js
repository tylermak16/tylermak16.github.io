'use strict';

// Deepest Point v23: Living Abyss
// Full simulation & generation engine (browser + Node testable).

(function (global) {
  const TAU = Math.PI * 2;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  const SETTINGS = {
    worldSize: 1.8,
    metres: 1000,
    maxStep: 0.22,
    surgeMul: 1.65,
    overchargeMul: 1.35,
    apexMul: 1.15,
    costBase: 2.5,
    costSlope: 17,
    costExp: 0.72,
    minLaunchCost: 3,
    sonarCost: 3,
    surgeExtraCost: 4,
    sonarHalfAng: 0.52,
    sonarRays: 27,
    ventDepthMin: 0.64,
    targetRefill: 22,
    lightRadius: 0.22,
    corridorRadius: 0.10,
    wallDepth: 0.34,
    foundRadius: 0.095,
    gd: { rate: 0.14 },
    momentum: { rate: 0.11, keep: 0.62 }
  };

  const metres = (d, f) => Math.round(d * (f && f.depthScale ? f.depthScale : SETTINGS.metres));

  const UPGRADE_COSTS = [70, 160, 310, 560, 920];
  const overclockCost = lv => Math.round(520 * Math.pow(1.38, Math.max(0, lv)));

  const UPGRADES = {
    thrusters: {
      id: 'thrusters', name: 'Thrusters', short: 'Launch reach',
      capstone: 'Apex Boost (+15% full-pull reach)',
      levels: [
        { maxStep: 0.22, desc: '0.22 reach' },
        { maxStep: 0.255, desc: '0.26 reach' },
        { maxStep: 0.295, desc: '0.30 reach' },
        { maxStep: 0.335, desc: '0.34 reach' },
        { maxStep: 0.365, desc: '0.37 + Apex Boost' },
        { maxStep: 0.40, desc: '0.40 + Apex Boost' }
      ]
    },
    battery: {
      id: 'battery', name: 'Battery Cell', short: 'Fuel tank',
      capstone: 'Current Dynamo (+8% fuel riding currents)',
      levels: [
        { batteryMax: 95, desc: '95% tank' },
        { batteryMax: 120, desc: '120% tank' },
        { batteryMax: 145, desc: '145% tank' },
        { batteryMax: 170, desc: '170% tank' },
        { batteryMax: 195, desc: '195% + Current Dynamo' },
        { batteryMax: 220, desc: '220% + Current Dynamo' }
      ]
    },
    efficiency: {
      id: 'efficiency', name: 'Hydro-Propeller', short: 'Lower fuel burn',
      capstone: 'Slipstream Glide (soft hops cost <= 4%)',
      levels: [
        { fuelMul: 1.00, desc: 'Standard fuel burn' },
        { fuelMul: 0.92, desc: '-8% fuel per launch' },
        { fuelMul: 0.85, desc: '-15% fuel per launch' },
        { fuelMul: 0.78, desc: '-22% fuel per launch' },
        { fuelMul: 0.72, desc: '-28% + Slipstream' },
        { fuelMul: 0.66, desc: '-34% + Slipstream' }
      ]
    },
    floodlight: {
      id: 'floodlight', name: 'Abyssal Optics', short: 'Light & Sonar',
      capstone: 'Deep Scanner (wider glow & ping)',
      levels: [
        { lightMul: 1.00, sonarMul: 1.00, desc: '1.0x beam' },
        { lightMul: 1.12, sonarMul: 1.08, desc: '1.12x beam' },
        { lightMul: 1.24, sonarMul: 1.16, desc: '1.24x beam' },
        { lightMul: 1.36, sonarMul: 1.24, desc: '1.36x beam' },
        { lightMul: 1.48, sonarMul: 1.32, desc: '1.48x + Scanner' },
        { lightMul: 1.60, sonarMul: 1.40, desc: '1.60x + Scanner' }
      ]
    },
    hull: {
      id: 'hull', name: 'Titanium Hull', short: 'Crash lives',
      capstone: 'Ramming Prow (1 free wall smash/dive)',
      levels: [
        { hullMax: 2, desc: '2 Hull' },
        { hullMax: 3, desc: '3 Hull' },
        { hullMax: 4, desc: '4 Hull' },
        { hullMax: 5, desc: '5 Hull' },
        { hullMax: 5, desc: '5 Hull + Ramming Prow' },
        { hullMax: 6, desc: '6 Hull + Ramming Prow' }
      ]
    },
    siphon: {
      id: 'siphon', name: 'Vent Siphon', short: 'Vent fuel & bands',
      capstone: 'Double Overcharge (2 free hops/vent)',
      levels: [
        { ventBonus: 22, bandHalfWidth: 0.23, desc: '+22% fuel' },
        { ventBonus: 28, bandHalfWidth: 0.20, desc: '+28% fuel' },
        { ventBonus: 35, bandHalfWidth: 0.17, desc: '+35% fuel' },
        { ventBonus: 42, bandHalfWidth: 0.14, desc: '+42% fuel' },
        { ventBonus: 48, bandHalfWidth: 0.12, desc: '+48% + 2x Overcharge' },
        { ventBonus: 54, bandHalfWidth: 0.10, desc: '+54% + 2x Overcharge' }
      ]
    },
    bay: {
      id: 'bay', name: 'Sonar & Surge', short: 'Tools & rescue',
      capstone: 'Emergency Surge (0%-fuel rescue)',
      levels: [
        { sonarCharges: 2, surgeCharges: 1, desc: '2 Sonar / 1 Surge' },
        { sonarCharges: 3, surgeCharges: 1, desc: '3 Sonar / 1 Surge' },
        { sonarCharges: 4, surgeCharges: 2, desc: '4 Sonar / 2 Surge' },
        { sonarCharges: 5, surgeCharges: 2, desc: '5 Sonar / 2 Surge' },
        { sonarCharges: 6, surgeCharges: 3, desc: '6 Sonar / 3 Surge + Rescue' },
        { sonarCharges: 7, surgeCharges: 4, desc: '7 Sonar / 4 Surge + Rescue' }
      ]
    }
  };
  const UPGRADE_IDS = ['thrusters', 'battery', 'efficiency', 'floodlight', 'hull', 'siphon', 'bay'];

  // 4 Swappable Sub Chassis
  const CHASSIS = {
    explorer: {
      id: 'explorer', name: 'Explorer Mk-I', cost: 0, accent: '#4ae6c8',
      perk: 'Balanced hull with standard Surge vaults. Reliable across every biome.'
    },
    ricochet: {
      id: 'ricochet', name: 'Ricochet Hull', cost: 260, accent: '#f6c55c',
      perk: 'First wall impact per launch bounces at +18% speed with 0 Hull damage.'
    },
    drill: {
      id: 'drill', name: 'Bore Drill Hull', cost: 400, accent: '#e87a5d',
      perk: 'Surge becomes Bore Charge: carves a permanent deep channel through walls.'
    },
    hydrofoil: {
      id: 'hydrofoil', name: 'Hydrofoil Skimmer', cost: 540, accent: '#7cd8ff',
      perk: '2.1x current & Maelstrom boost +5% fuel on rides (-10% base pull reach).'
    }
  };
  const CHASSIS_IDS = ['explorer', 'ricochet', 'drill', 'hydrofoil'];

  // 4 Active Tactical Tools (Key 3, 2 charges per dive)
  const TOOLS = {
    anchor: {
      id: 'anchor', name: 'Anchor Brake', cost: 0, accent: '#7cd8ff',
      charges: 2,
      perk: 'Next launch ignores currents/Maelstroms and gains +25% precision reach.'
    },
    charge: {
      id: 'charge', name: 'Depth Charge', cost: 220, accent: '#e87a5d',
      charges: 2,
      perk: 'Next launch blasts a permanent crater through the first wall & stuns nearby predators.'
    },
    blink: {
      id: 'blink', name: 'Phase Blink', cost: 340, accent: '#b892ff',
      charges: 2,
      perk: 'Warps straight through solid walls, magma, and Leviathans with 0 Hull damage.'
    },
    grapnel: {
      id: 'grapnel', name: 'Beacon Grapnel', cost: 420, accent: '#f6c55c',
      charges: 2,
      perk: 'Instant 0%-fuel tether pull to nearest untapped Vent or Sunken Cache within 0.85u.'
    }
  };
  const TOOL_IDS = ['anchor', 'charge', 'blink', 'grapnel'];

  // 4 Passive Core Modules
  const MODULES = {
    standard: {
      id: 'standard', name: 'Standard Core', cost: 0, accent: '#8fb9d0',
      perk: 'Baseline reactor. No trade-offs.'
    },
    vampire: {
      id: 'vampire', name: 'Vampiric Siphon', cost: 280, accent: '#f4889a',
      perk: 'Slaying Stalkers, shattering Seams, or skimming Maelstroms restores +10% fuel.'
    },
    magnet: {
      id: 'magnet', name: 'Magnetic Salvager', cost: 320, accent: '#f6c55c',
      perk: '2.1x Sunken Cache pickup & glint radius, plus +30% Cache Salvage.'
    },
    adrenaline: {
      id: 'adrenaline', name: 'Adrenaline Core', cost: 460, accent: '#e87a5d',
      perk: 'At 1 Hull (or Glass Cannon): +30% reach, +1 Overcharge on vents, 1.35x Salvage.'
    }
  };
  const MODULE_IDS = ['standard', 'vampire', 'magnet', 'adrenaline'];

  // 4 Pre-Dive Contracts
  const MODS = {
    standard: { id: 'standard', name: 'Standard Dive', salMul: 1.0, desc: 'Baseline rules, 1.0x Salvage.' },
    glass: { id: 'glass', name: 'Glass Cannon', salMul: 1.75, desc: '1 Hull max, +35% reach, 1.75x Salvage.' },
    blind: { id: 'blind', name: 'Blind Descent', salMul: 1.60, desc: '0 Sonar, +1 free Surge, 1.6x Salvage.' },
    riptide: { id: 'riptide', name: 'Riptide Protocol', salMul: 1.50, desc: '1.8x currents & Maelstroms, 1.5x Salvage.' }
  };
  const MOD_IDS = ['standard', 'glass', 'blind', 'riptide'];

  // 10 Mid-Dive Roguelike Augments (draft 1 of 3 at 50% Target Depth!)
  const AUGMENTS = [
    { id: 'twin_jet', name: 'Turbo Thrusters', desc: '+35% launch reach & -25% fuel burn for this dive.', col: '#4ae6c8' },
    { id: 'wide_sonar', name: 'Echo Array', desc: '+3 Sonar charges, +65% wider cone & 0% fuel Sonar.', col: '#7cd8ff' },
    { id: 'chain_bolt', name: 'Surge Overdrive', desc: '+2 Surge charges now & +15% reach per Chain stack.', col: '#f6c55c' },
    { id: 'nanobots', name: 'Hull Nanobots', desc: 'Full Hull repair + 2 Ramming Shields (smash walls free).', col: '#4ae6c8' },
    { id: 'harvester', name: 'Slipstream Reactor', desc: 'Currents & Maelstroms restore +18% fuel & boost 35% further.', col: '#7cd8ff' },
    { id: 'hunter', name: 'Salvage Magnet', desc: '+2 Tool charges, +35% Salvage this dive & 2x creature bounties.', col: '#e87a5d' },
    { id: 'super_vent', name: 'Thermal Surge', desc: '+45% fuel & +2 free Overcharged launches immediately.', col: '#f6c55c' },
    { id: 'deep_beam', name: 'Abyssal Floodlight', desc: '+60% headlamp vision radius & instant wide scan pulse.', col: '#b892ff' }
  ];

  // 7 Permanent Mastery Feats (+5% permanent Salvage each!)
  const BOUNTIES = [
    { id: 'b_jellies', name: 'Bioluminescent Harvest', desc: 'Touch 2 Drift Jellies in one dive.', reward: 95 },
    { id: 'b_chain3', name: 'Momentum Pilot', desc: 'Reach a x3 Chain in one dive.', reward: 110 },
    { id: 'b_vents2', name: 'Thermal Runner', desc: 'Tap 2 Deep Vents in one dive.', reward: 105 },
    { id: 'b_manta', name: 'Slipstream Rider', desc: 'Ride a Manta Glider wake.', reward: 120 },
    { id: 'b_stalker', name: 'Abyssal Bounty', desc: 'Slay an Angler Stalker.', reward: 130 },
    { id: 'b_stun', name: 'Acoustic Pulse', desc: 'Flash-stun a Stalker with Sonar.', reward: 100 },
    { id: 'b_seam', name: 'Seam Breaker', desc: 'Shatter a Fractured Seam or bore a tunnel.', reward: 115 },
    { id: 'b_clean', name: 'Full Reserve', desc: 'Surface intact with 50%+ fuel left.', reward: 90 },
    { id: 'b_cache2', name: 'Salvage Diver', desc: 'Collect 2 Sunken Caches in one dive.', reward: 125 },
    { id: 'b_levi', name: 'Scale Severer', desc: 'Sever an Abyssal Leviathan tail scale.', reward: 220 }
  ];

  const FEATS = [
    { id: 'first_blood', name: 'First Blood', reward: 120, desc: 'Slay an Angler Stalker with Surge or Overcharge.' },
    { id: 'bank_shot', name: 'Ocean Billiards', reward: 160, desc: 'Clear any Zone using the Ricochet Hull.' },
    { id: 'tunnel_rat', name: 'Tunnel Rat', reward: 160, desc: 'Carve 3 permanent Bore Tunnels or Depth Craters.' },
    { id: 'leviathan', name: 'Leviathan Hunter', reward: 240, desc: 'Sever a glowing scale off an Abyssal Leviathan.' },
    { id: 'chain4', name: 'Chain Master', reward: 180, desc: 'Reach Momentum Chain x4 in a single dive.' },
    { id: 'glass_clear', name: 'Glass Diver', reward: 280, desc: 'Clear any Zone with the Glass Cannon contract.' },
    { id: 'hadal3', name: 'Hadal Legend', reward: 360, desc: 'Clear Endless Hadal Tier 3.' }
  ];

  // 5 Distinct Biomes!
  const ZONES = {
    zone1: {
      id: 'zone1', index: 1, name: 'Sunlight Shelf', subtitle: 'Zone 1: Ridges',
      terrain: 'clear', worldSize: 1.8, depthScale: 1000, minStartDist: 0.96, clearBonus: 40,
      accent: '#4ae6c8', palette: 'shelf',
      note: 'Volcanic ridges, Sunken Caches, and gentle currents. Chain vents for Overcharge leaps.',
      why: 'Vent Overcharge chains and Sunken Cache perks let you cross volcanic ridges fast.'
    },
    zone2: {
      id: 'zone2', index: 2, name: 'Twilight Rift', subtitle: 'Zone 2: Canyons',
      terrain: 'canyons', worldSize: 2.2, depthScale: 1450, minStartDist: 1.30, clearBonus: 90,
      accent: '#f6c55c', palette: 'rift',
      note: 'Forked rifts, Maelstroms, and patrolling Angler Stalkers. Flash-stun Stalkers with Sonar or ram them with Surge.',
      why: 'Skimming Maelstrom rims and stunning or slaying Stalkers turns the rift into a high-speed highway.'
    },
    zone3: {
      id: 'zone3', index: 3, name: 'Midnight Ring', subtitle: 'Zone 3: Atolls',
      terrain: 'atolls', worldSize: 2.4, depthScale: 1950, minStartDist: 1.44, clearBonus: 155,
      accent: '#e87a5d', palette: 'atoll',
      note: 'Coral rings, Fractured Seams, Stalkers, and a patrolling Abyssal Leviathan guarding the deep.',
      why: 'Ride the Leviathan wake or sever its glowing tail with Surge to stun it and claim massive Salvage.'
    },
    zone4: {
      id: 'zone4', index: 4, name: 'Thermal Caldera', subtitle: 'Zone 4: Magma Basin',
      terrain: 'caldera', worldSize: 2.6, depthScale: 2450, minStartDist: 1.56, clearBonus: 210,
      accent: '#ff7066', palette: 'caldera',
      note: 'Volcanic caldera with Magma Fissures, Steam Plumes, Fractured Basalt, and a Caldera Leviathan. Surge over Magma to erupt!',
      why: 'Surging or Overcharging across crimson Magma Fissures launches you across the entire caldera.'
    },
    zone5: {
      id: 'zone5', index: 5, name: 'Hadal Abyss', subtitle: 'Zone 5: Endless',
      terrain: 'hadal', worldSize: 2.7, depthScale: 3000, minStartDist: 1.68, clearBonus: 260,
      accent: '#b892ff', palette: 'hadal',
      note: 'Endless scaling gauntlet (up to 4.2x). Layers Crush Pressure (T2), Plumes (T3), Magma (T4), Blackout (T5), Leech (T6), and Dual Leviathans (T7+).',
      why: 'Every Hadal Tier scales map size and ecology, rewarding full Hull + Tool + Module + Augment buildcraft.'
    }
  };
  const ZONE_IDS = ['zone1', 'zone2', 'zone3', 'zone4', 'zone5'];

  function defaultUpgrades() {
    return { thrusters: 0, battery: 0, efficiency: 0, floodlight: 0, hull: 0, siphon: 0, bay: 0 };
  }

  function subSpec(upg, opts = {}) {
    const u = upg || defaultUpgrades();
    const tl = clamp(u.thrusters || 0, 0, 5);
    const bl = clamp(u.battery || 0, 0, 5);
    const el = clamp(u.efficiency || 0, 0, 5);
    const fl_ = clamp(u.floodlight || 0, 0, 5);
    const hl = clamp(u.hull || 0, 0, 5);
    const sl = clamp(u.siphon || 0, 0, 5);
    const yl = clamp(u.bay || 0, 0, 5);
    const oc = Math.max(0, Number(opts.overclock) || 0);
    const ch = CHASSIS[opts.chassis] ? opts.chassis : 'explorer';
    const tool = TOOLS[opts.tool] ? opts.tool : 'anchor';
    const modCore = MODULES[opts.module] ? opts.module : 'standard';
    const contract = MODS[opts.mod] ? opts.mod : 'standard';
    const augs = opts.augments || [];
    const featsCount = Math.max(0, Number(opts.featsCount) || 0);
    const cores = Math.max(0, Number(opts.cores) || 0);
    const diveReachBonus = Number(opts.diveReachBonus) || 0;
    const chain = Math.max(0, Number(opts.chain) || 0);
    const lowHull = !!opts.lowHull || contract === 'glass';

    const adrenalineActive = modCore === 'adrenaline' && lowHull;
    const chainReach = augs.includes('chain_bolt') ? Math.min(0.60, chain * 0.15) : 0;
    const twinJet = augs.includes('twin_jet') ? 0.35 : 0;

    let maxStep = UPGRADES.thrusters.levels[tl].maxStep * (1 + oc * 0.025 + cores * 0.04 + diveReachBonus + chainReach + twinJet);
    if (ch === 'hydrofoil') maxStep *= 0.90;
    if (contract === 'glass') maxStep *= 1.35;
    if (adrenalineActive) maxStep *= 1.30;

    const batteryMax = Math.round(UPGRADES.battery.levels[bl].batteryMax + oc * 7 + cores * 10);
    let hullMax = UPGRADES.hull.levels[hl].hullMax;
    if (contract === 'glass') hullMax = 1;

    let sonarCharges = UPGRADES.bay.levels[yl].sonarCharges;
    let surgeCharges = UPGRADES.bay.levels[yl].surgeCharges;
    if (contract === 'blind') { sonarCharges = 0; surgeCharges += 1; }

    const toolCharges = TOOLS[tool].charges;
    const featMul = 1 + featsCount * 0.05;
    const salMul = MODS[contract].salMul * (1 + oc * 0.06) * (1 + cores * 0.25) * featMul * (adrenalineActive ? 1.35 : 1.0);

    return {
      chassis: ch, tool, module: modCore, mod: contract, overclock: oc,
      maxStep,
      apexBoost: tl >= 4,
      batteryMax,
      currentDynamo: bl >= 4,
      fuelMul: UPGRADES.efficiency.levels[el].fuelMul * (augs.includes('twin_jet') ? 0.75 : 1.0),
      slipstreamGlide: el >= 4,
      lightMul: UPGRADES.floodlight.levels[fl_].lightMul,
      sonarMul: UPGRADES.floodlight.levels[fl_].sonarMul,
      deepScanner: fl_ >= 4,
      hullMax,
      ramCharges: (hl >= 4 && ch !== 'ricochet') ? 1 : 0,
      ventBonus: UPGRADES.siphon.levels[sl].ventBonus,
      bandHalfWidth: UPGRADES.siphon.levels[sl].bandHalfWidth,
      overchargeGrants: (sl >= 4 ? 2 : 1) + (adrenalineActive ? 1 : 0),
      sonarCharges,
      surgeCharges,
      toolCharges,
      emergencySurge: yl >= 4,
      currentMul: (ch === 'hydrofoil' ? 2.1 : 1.0) * (contract === 'riptide' ? 1.8 : 1.0) * (augs.includes('harvester') ? 1.35 : 1.0),
      wideSonar: augs.includes('wide_sonar'),
      deepBeam: augs.includes('deep_beam'),
      harvester: augs.includes('harvester'),
      hunter: augs.includes('hunter'),
      salMul: salMul * (augs.includes('hunter') ? 1.35 : 1.0)
    };
  }

  const DAILY_SPEC = subSpec({ thrusters: 2, battery: 2, efficiency: 2, floodlight: 2, hull: 1, siphon: 1, bay: 2 }, { chassis: 'explorer', tool: 'anchor', module: 'standard', mod: 'standard', overclock: 0 });

  function rng(seed) {
    let h = 2166136261 >>> 0;
    const s = String(seed);
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return () => {
      h += 0x6D2B79F5;
      let t = Math.imul(h ^ (h >>> 15), 1 | h);
      t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function dayZone(dateStr) {
    const r = rng('v22-day:' + dateStr)();
    return ZONE_IDS[Math.floor(r * 4) % 4];
  }

  function segDistSq(px, py, ax, ay, bx, by) {
    const abx = bx - ax, aby = by - ay;
    const l2 = abx * abx + aby * aby;
    const t = l2 > 1e-8 ? clamp(((px - ax) * abx + (py - ay) * aby) / l2, 0, 1) : 0;
    const cx = ax + abx * t, cy = ay + aby * t;
    const dx = px - cx, dy = py - cy;
    return dx * dx + dy * dy;
  }

  function rawDepth(f, x, y) {
    let d = f.base;
    const hills = f.hills;
    for (let hi = 0, hl = hills.length; hi < hl; hi++) {
      const h = hills[hi];
      if (h._inv2s2 === undefined) {
        h._inv2s2 = 1 / (2 * h.s * h.s);
        if (h.ring) {
          h._inv2rw2 = 1 / (2 * h.rw * h.rw);
          const gw = h.gapW || 0.42;
          h._inv2gw2 = 1 / (2 * gw * gw);
        } else if (h.ridge) {
          h._ca = Math.cos(h.ang);
          h._sa = Math.sin(h.ang);
          h._inv2su2 = 1 / (2 * h.su * h.su);
          h._inv2sv2 = 1 / (2 * h.sv * h.sv);
        }
      }
      const dx = x - h.x, dy = y - h.y;
      if (h.ring) {
        const d2 = dx * dx + dy * dy;
        const e0 = d2 * h._inv2s2;
        if (e0 < 11) d += h.a * Math.exp(-e0);
        const r = Math.sqrt(d2);
        const dr = r - h.R;
        const er = dr * dr * h._inv2rw2;
        if (er < 11) {
          let gapMask = 1;
          if (h.gapAng !== undefined && r > 1e-4) {
            const a0 = Math.atan2(dy, dx);
            let da1 = a0 - h.gapAng;
            if (da1 > Math.PI) da1 -= 6.283185307179586;
            else if (da1 < -Math.PI) da1 += 6.283185307179586;
            if (da1 > Math.PI) da1 -= 6.283185307179586;
            else if (da1 < -Math.PI) da1 += 6.283185307179586;
            const eg1 = da1 * da1 * h._inv2gw2;
            if (eg1 < 11) gapMask *= 1 - Math.exp(-eg1);
            if (h.gapAng2 !== undefined) {
              let da2 = a0 - h.gapAng2;
              if (da2 > Math.PI) da2 -= 6.283185307179586;
              else if (da2 < -Math.PI) da2 += 6.283185307179586;
              if (da2 > Math.PI) da2 -= 6.283185307179586;
              else if (da2 < -Math.PI) da2 += 6.283185307179586;
              const eg2 = da2 * da2 * h._inv2gw2;
              if (eg2 < 11) gapMask *= 1 - Math.exp(-eg2);
            }
          }
          d -= h.w * Math.exp(-er) * gapMask;
        }
      } else if (h.ridge) {
        const u = dx * h._ca + dy * h._sa, v = -dx * h._sa + dy * h._ca;
        const e = u * u * h._inv2su2 + v * v * h._inv2sv2;
        if (e < 11) d += h.a * Math.exp(-e);
      } else {
        const e = (dx * dx + dy * dy) * h._inv2s2;
        if (e < 11) d += h.a * Math.exp(-e);
      }
    }
    if (f.tunnels && f.tunnels.length) {
      const tunnels = f.tunnels;
      for (let ti = 0, tl = tunnels.length; ti < tl; ti++) {
        const tn = tunnels[ti];
        const d2 = segDistSq(x, y, tn.ax, tn.ay, tn.bx, tn.by);
        const rad = tn.r || 0.085;
        if (d2 < rad * rad * 4.5) {
          const boost = Math.exp(-d2 / (2 * rad * rad));
          if (d < 0.48) d = Math.max(d, 0.48 * boost + d * (1 - boost));
        }
      }
    }
    return d < 0.04 ? 0.04 : (d > 1.35 ? 1.35 : d);
  }

  function rawSlope(f, x, y) {
    const e = 0.004;
    return {
      x: (rawDepth(f, x + e, y) - rawDepth(f, x - e, y)) / (2 * e),
      y: (rawDepth(f, x, y + e) - rawDepth(f, x, y - e)) / (2 * e)
    };
  }

  function depth(f, x, y) { return rawDepth(f, x, y); }
  function slope(f, x, y) { return rawSlope(f, x, y); }

  // Leviathan wake current + ocean currents
  function currentAt(f, x, y) {
    let vx = 0, vy = 0;
    if (f.currents && f.currents.length) {
      const curs = f.currents;
      for (let ci = 0, cl = curs.length; ci < cl; ci++) {
        const c = curs[ci];
        if (c._inv2rx2 === undefined) {
          if (c.ca === undefined) c.ca = Math.cos(c.ang);
          if (c.sa === undefined) c.sa = Math.sin(c.ang);
          c._inv2rx2 = 1 / (2 * c.rx * c.rx);
          c._inv2ry2 = 1 / (2 * c.ry * c.ry);
        }
        const dx = x - c.x, dy = y - c.y;
        const u = dx * c.ca + dy * c.sa, v = -dx * c.sa + dy * c.ca;
        const e = u * u * c._inv2rx2 + v * v * c._inv2ry2;
        if (e < 4.0) {
          const w = Math.exp(-e);
          if (w > 0.02) {
            vx += c.ca * c.speed * w;
            vy += c.sa * c.speed * w;
          }
        }
      }
    }
    if (f.leviathans && f.leviathans.length) {
      for (const lv of f.leviathans) {
        if (lv.stun > 0 || !lv.segs || lv.segs.length < 3) continue;
        const tail = lv.segs[lv.segs.length - 1];
        const prev = lv.segs[lv.segs.length - 2];
        const dd = Math.hypot(x - tail.x, y - tail.y);
        if (dd < 0.22) {
          const ang = Math.atan2(prev.y - tail.y, prev.x - tail.x);
          const w = Math.exp(-(dd * dd) / (2 * 0.11 * 0.11));
          vx += Math.cos(ang) * 0.14 * w;
          vy += Math.sin(ang) * 0.14 * w;
        }
      }
    }
    return { x: vx, y: vy, speed: Math.hypot(vx, vy) };
  }

  function shiftCurrents(f, deltaAng = 0.38) {
    if (f.currents) for (const c of f.currents) c.ang += deltaAng;
    if (f.maelstroms) for (const ml of f.maelstroms) ml.dir = -ml.dir;
  }

  function spawnSteamPlume(f, seedTag) {
    const W = f.worldSize || SETTINGS.worldSize;
    const r = rng(f.seed + ':plume:' + seedTag);
    for (let t = 0; t < 20; t++) {
      const x = 0.25 + r() * (W - 0.50), y = 0.25 + r() * (W - 0.50);
      if (rawDepth(f, x, y) >= 0.42 && dist({ x, y }, f.best) > 0.22) {
        f.plumes = [{ x, y, ttl: 2, r: 0.115 }];
        return f.plumes[0];
      }
    }
    return null;
  }

  // Turn-based creature patrol step (runs after every launch!)
  function stepCreatures(f) {
    if (f.stalkers && f.stalkers.length) {
      for (const st of f.stalkers) {
        if (!st.alive) continue;
        st.prevX = st.x; st.prevY = st.y;
        if (st.stun > 0) { st.stun -= 1; continue; }
        st.ang += st.spd;
        st.x = st.cx + Math.cos(st.ang) * st.rad;
        st.y = st.cy + Math.sin(st.ang) * st.rad;
      }
    }
    if (f.leviathans && f.leviathans.length) {
      for (const lv of f.leviathans) {
        if (lv.stun > 0) { lv.stun -= 1; continue; }
        lv.ang += lv.spd;
        lv.segs = [];
        for (let k = 0; k < 5; k++) {
          const a = lv.ang - k * 0.24 * Math.sign(lv.spd);
          lv.segs.push({
            x: lv.cx + Math.cos(a) * lv.rad,
            y: lv.cy + Math.sin(a) * lv.rad
          });
        }
      }
    }
    if (f.jellies && f.jellies.length) {
      for (const jl of f.jellies) {
        if (jl.cd > 0) jl.cd -= 1;
        jl.ang += jl.spd;
        jl.x = jl.cx + Math.cos(jl.ang) * jl.rx;
        jl.y = jl.cy + Math.sin(jl.ang) * jl.ry;
      }
    }
    if (f.mantas && f.mantas.length) {
      for (const mn of f.mantas) {
        if (mn.cd > 0) mn.cd -= 1;
        mn.ang += mn.spd;
        mn.x = mn.cx + Math.cos(mn.ang) * mn.rx;
        mn.y = mn.cy + Math.sin(mn.ang) * mn.ry;
        mn.dirAng = Math.atan2(Math.cos(mn.ang) * mn.ry * mn.spd, -Math.sin(mn.ang) * mn.rx * mn.spd);
      }
    }
  }

  function fuelCost(pullDist, surge, glideDiscount = 0, spec = null, overcharged = false, emergencySurge = false) {
    if (overcharged || emergencySurge) return 0;
    const maxS = spec ? spec.maxStep : SETTINGS.maxStep;
    const norm = clamp(pullDist / (surge ? maxS * SETTINGS.surgeMul : maxS), 0, 1);
    const fMul = (spec && spec.fuelMul) ? spec.fuelMul : 1.0;
    const raw = (SETTINGS.costBase + SETTINGS.costSlope * Math.pow(norm, SETTINGS.costExp) + (surge ? SETTINGS.surgeExtraCost : 0)) * fMul;
    const base = Math.round(raw);
    if (spec && spec.slipstreamGlide && !surge && norm <= 0.36) return Math.min(4, Math.max(2, base - glideDiscount));
    return Math.max(SETTINGS.minLaunchCost, base - glideDiscount);
  }

  function maxReachForBattery(battery, surge, spec = null) {
    const maxS = spec ? spec.maxStep : SETTINGS.maxStep;
    const avail = battery - SETTINGS.costBase - (surge ? SETTINGS.surgeExtraCost : 0);
    if (avail <= 0) return 0;
    const norm = clamp(Math.pow(avail / SETTINGS.costSlope, 1 / SETTINGS.costExp), 0, 1);
    return norm * maxS * (surge ? SETTINGS.surgeMul : 1);
  }

  function checkThermalVent(f, pt, tappedVents, spec = null) {
    const d = rawDepth(f, pt.x, pt.y);
    if (d < SETTINGS.ventDepthMin) return false;
    for (const v of tappedVents) if (dist(pt, v) < 0.22) return false;
    const bw = spec ? spec.bandHalfWidth : 0.20;
    const exactDist = dist(pt, f.best);
    const r = rng('band:' + f.seed + ':' + tappedVents.length);
    const offset = (r() - 0.5) * bw * 0.90;
    const rInner = Math.max(0.08, exactDist + offset - bw);
    const rOuter = exactDist + offset + bw;
    tappedVents.push({ x: pt.x, y: pt.y, d, rInner, rOuter });
    return true;
  }

  function hydrophoneArcs(f, pos, tappedVents = []) {
    const arcs = [];
    for (const h of f.hills) {
      if (h.a < 0.30 || h.ridge) continue;
      if (dist(h, f.best) < 0.14) continue;
      if (tappedVents.some(tv => dist(h, tv) < 0.24)) continue;
      const dd = dist(pos, h);
      if (dd < 0.13) continue;
      arcs.push({
        ang: Math.atan2(h.y - pos.y, h.x - pos.x),
        dist: dd,
        strength: clamp(1 - (dd - 0.16) / 0.85, 0.22, 1),
        distant: dd > 0.72
      });
    }
    arcs.sort((a, b) => a.dist - b.dist);
    return arcs.slice(0, 3);
  }

  // Beacon Grapnel instant target finder
  function findGrapnelTarget(f, pos, tappedVents = []) {
    let bestT = null, bestD = 0.85;
    if (f.caches) {
      for (const ch of f.caches) {
        if (ch.taken) continue;
        const dd = dist(pos, ch);
        if (dd > 0.08 && dd < bestD) { bestD = dd; bestT = { x: ch.x, y: ch.y, kind: 'cache' }; }
      }
    }
    for (const h of f.hills) {
      if (h.a < 0.30 || h.ridge || dist(h, f.best) < 0.14) continue;
      if (tappedVents.some(tv => dist(h, tv) < 0.24)) continue;
      const dd = dist(pos, h);
      if (dd > 0.10 && dd < bestD) { bestD = dd; bestT = { x: h.x, y: h.y, kind: 'vent' }; }
    }
    return bestT;
  }

  function resolveLaunch(f, a, pull, opts = {}) {
    const W = f.worldSize || SETTINGS.worldSize;
    const spec = opts.spec || DAILY_SPEC;
    const chassis = spec.chassis || 'explorer';
    const surge = !!opts.surge;
    const overcharged = !!opts.overcharged && !surge;
    const emergencySurge = !!opts.emergencySurge && surge;
    const ramReady = !!opts.ramReady && !surge;
    const toolActive = opts.toolActive || null; // 'anchor' | 'charge' | 'blink' | null
    const prevDir = opts.prevDir || null;
    const canSeeCurrent = opts.canSeeCurrent || null;
    const ignoreWalls = !!opts.ignoreWalls;
    const previewOnly = !!opts.previewOnly;

    const isBlink = toolActive === 'blink';
    const isAnchor = toolActive === 'anchor';
    const isCharge = toolActive === 'charge';

    const baseMax = spec.maxStep * (isAnchor ? 1.25 : 1.0);
    const mul = surge ? SETTINGS.surgeMul : overcharged ? SETTINGS.overchargeMul : 1;
    const maxS = isBlink ? Math.max(0.38, baseMax * 1.35) : baseMax * mul;
    const l = Math.hypot(pull.x, pull.y);
    let px = pull.x, py = pull.y;
    if (l > maxS) { px = (px / l) * maxS; py = (py / l) * maxS; }
    const usedDist = Math.min(l, maxS);

    const pullFrac = maxS > 1e-4 ? usedDist / maxS : 0;
    const apexTriggered = !!(spec.apexBoost && !surge && !isBlink && pullFrac >= 0.85);
    const apexMul = apexTriggered ? SETTINGS.apexMul : 1;

    let glideMul = 1, glideDiscount = 0;
    if (f.terrain === 'canyons' && prevDir && usedDist > 0.04 && !isBlink) {
      const align = (px * prevDir.x + py * prevDir.y) / usedDist;
      if (align > 0.72) {
        glideMul = 1 + 0.30 * ((align - 0.72) / 0.28);
        if (!overcharged && !emergencySurge) glideDiscount = Math.round(3 * ((align - 0.72) / 0.28));
      }
    }

    const totalMul = glideMul * apexMul;
    const curFactor = (isAnchor || isBlink) ? 0 : (surge ? 0.25 : 1.0) * (spec.currentMul || 1.0);
    const steps = Math.max(12, Math.ceil((usedDist * totalMul) / 0.015));

    let vx = (px * totalMul) / steps;
    let vy = (py * totalMul) / steps;
    let sx = a.x, sy = a.y;
    let driftX = 0, driftY = 0;
    let wallHit = false, ramTriggered = false, bounced = false, boreCarved = null, boreStart = null;
    let chargeBlasted = false, shatteredFractures = [], maelstromSkim = false, maelstromTrapped = false;
    let collectedCaches = [], magmaErupted = false, magmaHit = false, plumeHit = false;
    let stalkersSlain = [], stalkerBite = false, leviathanSevered = false, leviathanBite = false, jellyFuel = 0, jelliesTouched = [], mantaRidden = false, mantasRidden = [];

    const startD = rawDepth(f, a.x, a.y);
    const blockD = SETTINGS.wallDepth;
    const pathPts = [{ x: sx, y: sy }];
    const isHeavy = surge || overcharged || pullFrac >= 0.85;
    const curMaelHit = new Set();
    const cacheRadius = spec.module === 'magnet' ? 0.175 : 0.088;

    for (let i = 1; i <= steps; i++) {
      const c = currentAt(f, sx, sy);
      const vis = !canSeeCurrent || canSeeCurrent(sx, sy);
      let cx = 0, cy = 0;
      if (curFactor > 0 && vis && c.speed > 0.001) {
        cx = (c.x * curFactor) / steps;
        cy = (c.y * curFactor) / steps;
        driftX += cx; driftY += cy;
      }

      if (!isAnchor && !isBlink && f.maelstroms && f.maelstroms.length) {
        for (let mi = 0; mi < f.maelstroms.length; mi++) {
          const ml = f.maelstroms[mi];
          if (canSeeCurrent && !canSeeCurrent(ml.x, ml.y)) continue;
          const mdx = sx - ml.x, mdy = sy - ml.y;
          const mr = Math.hypot(mdx, mdy);
          if (mr < ml.r * 1.18 && mr > 0.005) {
            if (mr < ml.r * 0.44 && !surge) {
              vx *= 0.88; vy *= 0.88; maelstromTrapped = true;
            } else if (!curMaelHit.has(mi)) {
              curMaelHit.add(mi);
              const tx = (-mdy / mr) * ml.dir, ty = (mdx / mr) * ml.dir;
              const vMag = Math.hypot(vx, vy) || 0.014;
              const boost = (0.45 * (spec.currentMul || 1)) * vMag;
              vx += tx * boost; vy += ty * boost;
              maelstromSkim = true;
            }
          }
        }
      }

      const nx = clamp(sx + vx + cx, 0.04, W - 0.04);
      const ny = clamp(sy + vy + cy, 0.04, W - 0.04);

      // Sunken Caches
      if (f.caches && f.caches.length) {
        for (let ci = 0; ci < f.caches.length; ci++) {
          const ch = f.caches[ci];
          if (!ch.taken && dist({ x: nx, y: ny }, ch) < cacheRadius && !collectedCaches.includes(ci)) {
            collectedCaches.push(ci);
          }
        }
      }

      // Steam Plumes
      if (f.plumes && f.plumes.length) {
        for (const pl of f.plumes) if (dist({ x: nx, y: ny }, pl) < pl.r) plumeHit = true;
      }

      // Magma Fissures
      if (!isBlink && f.magmas && f.magmas.length && !magmaErupted && !magmaHit) {
        for (const mg of f.magmas) {
          if (dist({ x: nx, y: ny }, mg) < mg.r) {
            if (surge || overcharged) { magmaErupted = true; vx *= 1.55; vy *= 1.55; }
            else { magmaHit = true; }
          }
        }
      }

      // Angler Stalkers (Zone 2+)
      if (!isBlink && f.stalkers && f.stalkers.length) {
        for (let si = 0; si < f.stalkers.length; si++) {
          const st = f.stalkers[si];
          if (!st.alive || stalkersSlain.includes(si)) continue;
          if (dist({ x: nx, y: ny }, st) < 0.09) {
            if (surge || overcharged || isCharge || st.stun > 0) {
              stalkersSlain.push(si);
            } else if (!stalkerBite) {
              stalkerBite = true;
            }
          }
        }
      }

      // Abyssal Leviathans (Zone 3+): head bites, glowing tail segments (2..4) can be severed!
      if (!isBlink && f.leviathans && f.leviathans.length) {
        for (const lv of f.leviathans) {
          if (!lv.segs || !lv.segs.length) continue;
          const head = lv.segs[0];
          if (lv.stun <= 0 && !leviathanBite && !surge && dist({ x: nx, y: ny }, head) < 0.095) {
            leviathanBite = true;
          }
          if (!leviathanSevered && !lv.severed && (surge || overcharged || bounced || isCharge)) {
            for (let k = 2; k < lv.segs.length; k++) {
              if (dist({ x: nx, y: ny }, lv.segs[k]) < 0.095) {
                leviathanSevered = true;
                if (!previewOnly) { lv.severed = true; lv.stun = 2; }
                break;
              }
            }
          }
        }
      }

      // Drift Jellies (Zone 1+, friendly bioluminescent fuel bloom)
      if (f.jellies && f.jellies.length) {
        for (let ji = 0; ji < f.jellies.length; ji++) {
          const jl = f.jellies[ji];
          if (jl.cd > 0 || jelliesTouched.includes(ji)) continue;
          if (dist({ x: nx, y: ny }, jl) < 0.095) {
            jelliesTouched.push(ji);
            jellyFuel += spec && spec.currentDynamo ? 18 : 14;
          }
        }
      }

      // Manta Gliders (Zone 2+, slipstream boost + fuel + salvage)
      if (f.mantas && f.mantas.length) {
        for (let mi = 0; mi < f.mantas.length; mi++) {
          const mn = f.mantas[mi];
          if (mn.cd > 0 || mantasRidden.includes(mi)) continue;
          if (dist({ x: nx, y: ny }, mn) < 0.115) {
            mantasRidden.push(mi);
            mantaRidden = true;
            vx *= 1.18; vy *= 1.18;
          }
        }
      }

      // Wall collision, Depth Charge crater, Fractured Seams, Drill Bore, Ricochet Bounce, Ramming Prow
      const sd = rawDepth(f, nx, ny);
      const inWall = !isBlink && usedDist > 0.04 && i >= 2 && sd < blockD && startD >= blockD - 0.04;

      if (surge && chassis === 'drill') {
        if (inWall && !boreStart) boreStart = { x: sx, y: sy };
        if ((!inWall || i === steps) && boreStart && !boreCarved) {
          boreCarved = { ax: boreStart.x, ay: boreStart.y, bx: nx, by: ny, r: 0.088 };
        }
      }

      if (!surge && !ignoreWalls && inWall) {
        if (isCharge && !chargeBlasted) {
          chargeBlasted = true;
          if (!previewOnly) {
            f.tunnels.push({ ax: sx, ay: sy, bx: clamp(nx + vx * 4, 0.04, W - 0.04), by: clamp(ny + vy * 4, 0.04, W - 0.04), r: 0.115 });
            if (f.stalkers) for (const st of f.stalkers) if (st.alive && dist(st, { x: nx, y: ny }) < 0.35) st.stun = 2;
          }
          sx = nx; sy = ny;
        } else {
          let hitFrac = -1;
          if (isHeavy && f.fractures && f.fractures.length) {
            for (let fi = 0; fi < f.fractures.length; fi++) {
              const fr = f.fractures[fi];
              if (!fr.broken && dist({ x: nx, y: ny }, fr) < fr.r) { hitFrac = fi; break; }
            }
          }
          if (hitFrac >= 0) {
            if (!shatteredFractures.includes(hitFrac)) shatteredFractures.push(hitFrac);
            sx = nx; sy = ny;
          } else if (chassis === 'ricochet' && !bounced) {
            const sl = rawSlope(f, nx, ny);
            const slL = Math.hypot(sl.x, sl.y);
            const nrmX = slL > 1e-4 ? sl.x / slL : -vx;
            const nrmY = slL > 1e-4 ? sl.y / slL : -vy;
            const nL = Math.hypot(nrmX, nrmY) || 1;
            const ux = nrmX / nL, uy = nrmY / nL;
            const dot = vx * ux + vy * uy;
            if (dot < 0) { vx = (vx - 2 * dot * ux) * 1.18; vy = (vy - 2 * dot * uy) * 1.18; }
            else { vx = -vx * 1.18; vy = -vy * 1.18; }
            bounced = true;
            pathPts.push({ x: sx, y: sy, bounce: true });
            sx = clamp(sx + vx, 0.04, W - 0.04);
            sy = clamp(sy + vy, 0.04, W - 0.04);
          } else if (ramReady && !ramTriggered) {
            ramTriggered = true;
            sx = nx; sy = ny;
          } else if (!ramTriggered) {
            wallHit = true; sx = nx; sy = ny;
            pathPts.push({ x: sx, y: sy });
            break;
          }
        }
      } else {
        sx = nx; sy = ny;
      }

      if (i % 3 === 0 || i === steps) pathPts.push({ x: sx, y: sy });
    }

    const pt = { x: sx, y: sy };
    const driftMag = Math.hypot(driftX, driftY);
    const aimUx = usedDist > 1e-4 ? px / usedDist : 0;
    const aimUy = usedDist > 1e-4 ? py / usedDist : 0;
    const tailwind = driftX * aimUx + driftY * aimUy;
    const rodeCurrent = tailwind > 0.018 || maelstromSkim;

    let dynamoFuel = 0;
    if (rodeCurrent && !wallHit) {
      if (spec.currentDynamo) dynamoFuel += 8;
      if (chassis === 'hydrofoil') dynamoFuel += 5;
      if (spec.harvester) dynamoFuel += 18;
    }
    if (spec.module === 'vampire' && (stalkersSlain.length > 0 || shatteredFractures.length > 0 || maelstromSkim || leviathanSevered)) {
      dynamoFuel += 10;
    }

    const actualDist = wallHit ? dist(a, pt) : usedDist;
    const baseCost = fuelCost(usedDist, surge, glideDiscount, spec, overcharged || isBlink, emergencySurge);
    let cost = wallHit
      ? Math.min(baseCost, fuelCost(actualDist, false, 0, spec, overcharged, false) + (overcharged ? 0 : 2))
      : baseCost;
    if (maelstromTrapped && !overcharged && !emergencySurge && !isBlink) cost += 8;
    if (stalkerBite) cost += 12;

    const endD = rawDepth(f, pt.x, pt.y);
    const pressurePenalty = (f.zoneId === 'zone5' && f.hadalTier >= 2 && endD < 0.38 && !overcharged && !emergencySurge && !isBlink)
      ? (f.hadalTier >= 6 ? 5 : 3) : 0;
    const leechPenalty = (f.zoneId === 'zone5' && f.hadalTier >= 6 && !overcharged && !emergencySurge && !isBlink)
      ? (f.hadalTier >= 9 ? 2 : 1) : 0;
    cost += pressurePenalty + leechPenalty;

    const hullDamage = (wallHit ? 1 : 0) + (magmaHit ? 1 : 0) + (stalkerBite ? 1 : 0) + (leviathanBite ? 1 : 0);
    const moveX = pt.x - a.x, moveY = pt.y - a.y;
    const moveL = Math.hypot(moveX, moveY);
    const dir = moveL > 1e-4 ? { x: moveX / moveL, y: moveY / moveL } : null;

    if (!previewOnly) {
      if (boreCarved) f.tunnels.push(boreCarved);
      for (const fi of shatteredFractures) {
        const fr = f.fractures[fi];
        if (fr && !fr.broken) {
          fr.broken = true;
          f.tunnels.push({
            ax: fr.x - Math.cos(fr.ang) * 0.09, ay: fr.y - Math.sin(fr.ang) * 0.09,
            bx: fr.x + Math.cos(fr.ang) * 0.09, by: fr.y + Math.sin(fr.ang) * 0.09, r: 0.095
          });
        }
      }
      for (const ci of collectedCaches) if (f.caches[ci]) f.caches[ci].taken = true;
      for (const si of stalkersSlain) if (f.stalkers[si]) f.stalkers[si].alive = false;
      for (const ji of jelliesTouched) if (f.jellies && f.jellies[ji]) f.jellies[ji].cd = 2;
      for (const mi of mantasRidden) if (f.mantas && f.mantas[mi]) f.mantas[mi].cd = 2;
    }

    return {
      pt, pathPts, cost, usedDist, surge, overcharged, emergencySurge, toolActive,
      apexTriggered, ramTriggered, bounced, boreCarved: !!boreCarved, chargeBlasted,
      shatteredCount: shatteredFractures.length, maelstromSkim, maelstromTrapped,
      collectedCaches, magmaErupted, magmaHit, plumeHit, pressurePenalty,
      stalkersSlainCount: stalkersSlain.length, stalkerBite, leviathanSevered, leviathanBite, jellyFuel, jelliesCount: jelliesTouched.length, mantaRidden, mantaCount: mantasRidden.length,
      glideMul, glideDiscount, reefHit: wallHit, hullDamage, driftMag, tailwind, rodeCurrent, dynamoFuel, dir
    };
  }

  function sonarSweep(f, origin, target, spec = null) {
    const W = f.worldSize || SETTINGS.worldSize;
    let dx = target.x - origin.x, dy = target.y - origin.y;
    const l = Math.hypot(dx, dy);
    if (l < 1e-4) return null;
    const baseAng = Math.atan2(dy, dx);
    const half = SETTINGS.sonarHalfAng * (spec && spec.wideSonar ? 1.65 : 1.0);
    const nRays = SETTINGS.sonarRays;
    const step = 0.018;
    const sLen = Math.max(0.68, W * 0.35) * (spec && spec.sonarMul ? spec.sonarMul : 1.0);
    const maxSteps = Math.ceil(sLen / step);
    const startD = rawDepth(f, origin.x, origin.y);
    const wallThresh = SETTINGS.wallDepth;

    const rays = [];
    let wallHits = 0, peakD = 0, stunnedCount = 0;

    // Flash-stun any Angler Stalkers inside the Sonar cone!
    if (f.stalkers && f.stalkers.length) {
      for (const st of f.stalkers) {
        if (!st.alive) continue;
        const dd = dist(origin, st);
        if (dd <= sLen) {
          const sa = Math.atan2(st.y - origin.y, st.x - origin.x);
          const da = Math.abs(Math.atan2(Math.sin(sa - baseAng), Math.cos(sa - baseAng)));
          if (da <= half + 0.08) { st.stun = 2; stunnedCount++; }
        }
      }
    }

    for (let ri = 0; ri < nRays; ri++) {
      const frac = nRays === 1 ? 0 : (ri / (nRays - 1)) * 2 - 1;
      const ang = baseAng + frac * half;
      const ux = Math.cos(ang), uy = Math.sin(ang);
      const primary = [];
      let hitWall = null, deepHit = null, rayPeak = 0;
      let leftOwnBasin = startD < SETTINGS.ventDepthMin - 0.04;
      for (let s = 1; s <= maxSteps; s++) {
        const x = origin.x + ux * (s * step);
        const y = origin.y + uy * (s * step);
        if (x <= 0.02 || x >= W - 0.02 || y <= 0.02 || y >= W - 0.02) {
          primary.push({ x: clamp(x, 0.02, W - 0.02), y: clamp(y, 0.02, W - 0.02) });
          break;
        }
        const d = rawDepth(f, x, y);
        if (!leftOwnBasin && (d < SETTINGS.ventDepthMin - 0.06 || s >= 12)) leftOwnBasin = true;
        if (s >= 2 && d < wallThresh && startD >= wallThresh - 0.04) {
          hitWall = { x, y }; primary.push({ x, y }); wallHits++; break;
        }
        if (s % 2 === 0 || s === maxSteps) primary.push({ x, y });
        if (s >= 5 && leftOwnBasin) {
          if (d > peakD) peakD = d;
          if (d >= SETTINGS.ventDepthMin && d > rayPeak) { rayPeak = d; deepHit = { x, y, d }; }
        }
      }
      rays.push({ primary, hitWall, deepHit });
    }

    const blockedRatio = wallHits / nRays;
    const blocked = blockedRatio >= 0.72;
    let tier, bandLabel;
    if (blocked && peakD < SETTINGS.ventDepthMin) { tier = 'blocked'; bandLabel = 'Blocked by wall'; }
    else if (peakD >= f.targetD) { tier = 'abyssal'; bandLabel = 'Abyssal (Target+)'; }
    else if (peakD >= SETTINGS.ventDepthMin) { tier = 'deep'; bandLabel = 'Deep vent (640m+)'; }
    else { tier = 'shallow'; bandLabel = 'Shallow water'; }
    if (stunnedCount > 0) bandLabel += ` · Stunned ${stunnedCount}!`;

    const b = { x: clamp(origin.x + Math.cos(baseAng) * sLen, 0.02, W - 0.02), y: clamp(origin.y + Math.sin(baseAng) * sLen, 0.02, W - 0.02) };
    return { a: { x: origin.x, y: origin.y }, b, ang: baseAng, sLen, rays, wallHits, blockedRatio, blocked, peakD, tier, bandLabel, label: bandLabel, stunnedCount };
  }

  function settle(f, p) {
    const W = f.worldSize || SETTINGS.worldSize;
    let x = p.x, y = p.y;
    for (let i = 0; i < 65; i++) {
      const g = rawSlope(f, x, y), l = Math.hypot(g.x, g.y);
      if (l < 1e-4) break;
      const step = Math.min(0.015, 0.03 * l);
      x = clamp(x + (g.x / l) * step, 0.02, W - 0.02);
      y = clamp(y + (g.y / l) * step, 0.02, W - 0.02);
    }
    return { x, y, d: rawDepth(f, x, y) };
  }

  function holesOf(f) {
    const out = [];
    for (const h of f.hills) {
      if (h.a < 0.25 || h.ridge) continue;
      const s = settle(f, h);
      if (!out.some(o => dist(o, s) < 0.14)) out.push(s);
    }
    out.sort((a, b) => b.d - a.d);
    return out;
  }

  function addCurrent(f, x, y, rx, ry, ang, speed) {
    f.currents.push({ x, y, rx, ry, ang, speed });
  }

  function makeFloor(seed, zoneId = 'zone1', hadalTier = 1) {
    const Z = ZONES[zoneId] || ZONES.zone1;
    const terrainId = Z.terrain;
    const tier = zoneId === 'zone5' ? Math.max(1, hadalTier) : 1;
    const W = zoneId === 'zone5' ? Math.min(4.2, +(2.7 + (tier - 1) * 0.20).toFixed(2)) : Z.worldSize;
    const depthScale = zoneId === 'zone5' ? Z.depthScale + (tier - 1) * 600 : Z.depthScale;
    const minStartDist = zoneId === 'zone5' ? Math.min(W * 0.68, Z.minStartDist + (tier - 1) * 0.13) : Z.minStartDist;

    const r = rng('v22:' + zoneId + ':t' + tier + ':' + seed);
    const f = {
      seed, zoneId, hadalTier: tier, terrain: terrainId, palette: Z.palette, worldSize: W, depthScale,
      base: 0.42, hills: [], currents: [], tunnels: [], maelstroms: [], caches: [], fractures: [], magmas: [], plumes: [],
      stalkers: [], leviathans: [], jellies: [], mantas: [],
      start: { x: W * 0.5, y: W * 0.5 }
    };
    const M = 0.22, spread = W - M * 2, cx = W * 0.5, cy = W * 0.5;
    const pick = () => ({ x: M + r() * spread, y: M + r() * spread });
    const far = (p, d) => f.hills.every(h => dist(p, h) > d);

    if (terrainId === 'clear') {
      f.base = 0.38;
      const bestAng = r() * TAU, bestR = W * (0.28 + r() * 0.08);
      const bx = clamp(cx + Math.cos(bestAng) * bestR, M, W - M), by = clamp(cy + Math.sin(bestAng) * bestR, M, W - M);
      f.hills.push({ x: bx, y: by, s: 0.20, a: 0.66 });
      f.hills.push({ x: bx, y: by, s: 0.60, a: 0.16 });
      for (let i = 0; i < 6; i++) {
        for (let t = 0; t < 45; t++) {
          const p = pick();
          if (far(p, 0.42)) { f.hills.push({ x: p.x, y: p.y, s: 0.14 + r() * 0.04, a: 0.42 + r() * 0.14 }); break; }
        }
      }
      for (let i = 0; i < 4; i++) {
        for (let t = 0; t < 40; t++) {
          const p = { x: 0.30 + r() * (W - 0.60), y: 0.30 + r() * (W - 0.60) };
          if (dist(p, { x: bx, y: by }) < 0.32) continue;
          f.hills.push({ x: p.x, y: p.y, ridge: true, ang: r() * TAU, su: 0.30 + r() * 0.12, sv: 0.068, a: -0.44 });
          break;
        }
      }
      for (let i = 0; i < 2; i++) addCurrent(f, 0.36 + r() * (W - 0.72), 0.36 + r() * (W - 0.72), 0.48, 0.18, r() * TAU, 0.085);
    } else if (terrainId === 'canyons') {
      f.base = 0.25;
      const trunkAng = r() * TAU, tx = Math.cos(trunkAng), ty = Math.sin(trunkAng);
      const sx0 = clamp(cx - tx * 0.78, M, W - M), sy0 = clamp(cy - ty * 0.78, M, W - M);
      const jx = cx - tx * 0.14, jy = cy - ty * 0.14;
      f.hills.push({ x: (sx0 + jx) * 0.5, y: (sy0 + jy) * 0.5, ridge: true, ang: trunkAng, su: 0.44, sv: 0.19, a: 0.30 });
      const armAngles = [trunkAng - 0.58, trunkAng + 0.58];
      const winIdx = r() < 0.5 ? 0 : 1;
      for (let ai = 0; ai < 2; ai++) {
        const aa = armAngles[ai], ax = Math.cos(aa), ay = Math.sin(aa);
        const ex = clamp(jx + ax * 0.96, M + 0.04, W - M - 0.04), ey = clamp(jy + ay * 0.96, M + 0.04, W - M - 0.04);
        f.hills.push({ x: jx + (ex - jx) * 0.58, y: jy + (ey - jy) * 0.58, ridge: true, ang: aa, su: 0.48, sv: 0.19, a: 0.32 });
        f.hills.push({ x: ex, y: ey, s: 0.19, a: ai === winIdx ? 0.78 : 0.48 });
        addCurrent(f, (jx + ex) * 0.5, (jy + ey) * 0.5, 0.54, 0.16, aa, 0.135);
      }
      addCurrent(f, (sx0 + jx) * 0.5, (sy0 + jy) * 0.5, 0.48, 0.16, trunkAng, 0.125);
      f.hills.push({ x: jx + tx * 0.48, y: jy + ty * 0.48, ridge: true, ang: trunkAng, su: 0.38, sv: 0.092, a: -0.48 });
      f.hills.push({ x: jx, y: jy, s: 0.14, a: 0.16 });
      for (let i = 0; i < 6; i++) {
        for (let t = 0; t < 40; t++) {
          const p = pick();
          if (far(p, 0.44)) { f.hills.push({ x: p.x, y: p.y, s: 0.15, a: 0.48 + r() * 0.09 }); break; }
        }
      }
      f.start = { x: sx0, y: sy0 };
    } else if (terrainId === 'atolls') {
      f.base = 0.42;
      const bestAng = r() * TAU, bestR = W * 0.28;
      const bx = clamp(cx + Math.cos(bestAng) * bestR, M + 0.10, W - M - 0.10);
      const by = clamp(cy + Math.sin(bestAng) * bestR, M + 0.10, W - M - 0.10);
      const toCenter = Math.atan2(cy - by, cx - bx);
      const gap1 = toCenter + (r() < 0.5 ? 0.68 : -0.68), gap2 = gap1 + Math.PI + (r() - 0.5) * 0.55;
      const ringR = 0.27;
      f.hills.push({ x: bx, y: by, ring: true, R: ringR, rw: 0.056, w: 0.38, s: 0.18, a: 0.64, gapAng: gap1, gapAng2: gap2, gapW: 0.45 });
      const fracAng = toCenter + (r() - 0.5) * 0.35;
      f.fractures.push({ x: bx + Math.cos(fracAng) * ringR, y: by + Math.sin(fracAng) * ringR, ang: fracAng + Math.PI * 0.5, r: 0.10, broken: false });
      for (let i = 0; i < 6; i++) {
        for (let t = 0; t < 45; t++) {
          const p = { x: 0.30 + r() * (W - 0.60), y: 0.30 + r() * (W - 0.60) };
          if (far(p, 0.54)) {
            const ga = r() * TAU, rRad = 0.22 + r() * 0.04;
            f.hills.push({ x: p.x, y: p.y, ring: true, R: rRad, rw: 0.052, w: 0.32, s: 0.14, a: 0.44 + r() * 0.12, gapAng: ga, gapAng2: ga + Math.PI, gapW: 0.48 });
            if (i < 2) {
              const fa = ga + Math.PI * 0.5;
              f.fractures.push({ x: p.x + Math.cos(fa) * rRad, y: p.y + Math.sin(fa) * rRad, ang: fa + Math.PI * 0.5, r: 0.10, broken: false });
            }
            break;
          }
        }
      }
      for (let i = 0; i < 4; i++) addCurrent(f, 0.36 + r() * (W - 0.72), 0.36 + r() * (W - 0.72), 0.52, 0.17, r() * TAU, 0.115);
    } else if (terrainId === 'caldera') {
      // Zone 4: Thermal Caldera (volcanic rim, magma fissures, basalt ridges, deep caldera abyss)
      f.base = 0.41;
      const bestAng = r() * TAU, bestR = W * 0.27;
      const bx = clamp(cx + Math.cos(bestAng) * bestR, M + 0.12, W - M - 0.12);
      const by = clamp(cy + Math.sin(bestAng) * bestR, M + 0.12, W - M - 0.12);
      const toCenter = Math.atan2(cy - by, cx - bx);
      const ringR = 0.29;
      f.hills.push({ x: bx, y: by, ring: true, R: ringR, rw: 0.060, w: 0.40, s: 0.19, a: 0.67, gapAng: toCenter + 0.75, gapAng2: toCenter - 2.2, gapW: 0.44 });
      f.fractures.push({ x: bx + Math.cos(toCenter) * ringR, y: by + Math.sin(toCenter) * ringR, ang: toCenter + Math.PI * 0.5, r: 0.105, broken: false });
      for (let i = 0; i < 7; i++) {
        for (let t = 0; t < 45; t++) {
          const p = pick();
          if (far(p, 0.46)) { f.hills.push({ x: p.x, y: p.y, s: 0.15 + r() * 0.03, a: 0.45 + r() * 0.14 }); break; }
        }
      }
      for (let i = 0; i < 5; i++) {
        for (let t = 0; t < 40; t++) {
          const p = { x: 0.32 + r() * (W - 0.64), y: 0.32 + r() * (W - 0.64) };
          if (dist(p, { x: bx, y: by }) < 0.38) continue;
          const ra = r() * TAU;
          f.hills.push({ x: p.x, y: p.y, ridge: true, ang: ra, su: 0.34 + r() * 0.12, sv: 0.068, a: -0.46 });
          if (i < 3) f.fractures.push({ x: p.x, y: p.y, ang: ra, r: 0.11, broken: false });
          break;
        }
      }
      for (let i = 0; i < 3; i++) addCurrent(f, 0.36 + r() * (W - 0.72), 0.36 + r() * (W - 0.72), 0.55, 0.18, r() * TAU, 0.12);
      for (let i = 0; i < 3; i++) {
        for (let t = 0; t < 35; t++) {
          const p = { x: 0.34 + r() * (W - 0.68), y: 0.34 + r() * (W - 0.68) };
          if (dist(p, { x: bx, y: by }) > 0.36 && rawDepth(f, p.x, p.y) >= 0.38) { f.magmas.push({ x: p.x, y: p.y, r: 0.095 }); break; }
        }
      }
    } else {
      // Zone 5: Endless Hadal Abyss
      f.base = 0.40;
      const bestAng = r() * TAU, bestR = W * (0.28 + r() * 0.06);
      const bx = clamp(cx + Math.cos(bestAng) * bestR, M + 0.14, W - M - 0.14);
      const by = clamp(cy + Math.sin(bestAng) * bestR, M + 0.14, W - M - 0.14);
      const toCenter = Math.atan2(cy - by, cx - bx);
      const ringR = 0.28;
      f.hills.push({ x: bx, y: by, ring: true, R: ringR, rw: 0.058, w: 0.42, s: 0.19, a: 0.68, gapAng: toCenter + 0.72, gapAng2: toCenter - 2.3, gapW: Math.max(0.35, 0.46 - (tier - 1) * 0.02) });
      f.fractures.push({ x: bx + Math.cos(toCenter) * ringR, y: by + Math.sin(toCenter) * ringR, ang: toCenter + Math.PI * 0.5, r: 0.10, broken: false });
      const nVents = Math.min(14, 8 + tier);
      for (let i = 0; i < nVents; i++) {
        for (let t = 0; t < 45; t++) {
          const p = pick();
          if (far(p, 0.46)) { f.hills.push({ x: p.x, y: p.y, s: 0.15 + r() * 0.03, a: 0.45 + r() * 0.14 }); break; }
        }
      }
      const nRidges = Math.min(12, 6 + tier);
      for (let i = 0; i < nRidges; i++) {
        for (let t = 0; t < 40; t++) {
          const p = { x: 0.32 + r() * (W - 0.64), y: 0.32 + r() * (W - 0.64) };
          if (dist(p, { x: bx, y: by }) < 0.38) continue;
          const ra = r() * TAU;
          f.hills.push({ x: p.x, y: p.y, ridge: true, ang: ra, su: 0.34 + r() * 0.14, sv: 0.068, a: -0.46 });
          if (i < 4) f.fractures.push({ x: p.x, y: p.y, ang: ra, r: 0.11, broken: false });
          break;
        }
      }
      const nCur = Math.min(8, 4 + Math.floor(tier / 2));
      for (let i = 0; i < nCur; i++) addCurrent(f, 0.36 + r() * (W - 0.72), 0.36 + r() * (W - 0.72), 0.58, 0.18, r() * TAU, 0.125 + Math.min(0.05, (tier - 1) * 0.01));
      if (tier >= 4) {
        const nMagma = Math.min(6, 2 + (tier - 4));
        for (let i = 0; i < nMagma; i++) {
          for (let t = 0; t < 35; t++) {
            const p = { x: 0.34 + r() * (W - 0.68), y: 0.34 + r() * (W - 0.68) };
            if (dist(p, { x: bx, y: by }) > 0.36 && rawDepth(f, p.x, p.y) >= 0.38) { f.magmas.push({ x: p.x, y: p.y, r: 0.095 }); break; }
          }
        }
      }
    }

    // Solve true Abyss
    let best = { x: cx, y: cy, d: 0 };
    for (let i = 1; i < 64; i++) {
      for (let j = 1; j < 64; j++) {
        const x = (i / 64) * W, y = (j / 64) * W, d = rawDepth(f, x, y);
        if (d > best.d) best = { x, y, d };
      }
    }
    f.best = settle(f, best);
    f.holes = holesOf(f);
    const secondD = f.holes[1] ? f.holes[1].d : f.best.d * 0.72;
    f.targetD = Math.min(f.best.d - 0.025, Math.max(secondD + 0.055, f.best.d * 0.88));

    if (terrainId !== 'canyons') {
      let bestStart = null, bestScore = -1e9;
      for (let t = 0; t < 90; t++) {
        const p = { x: M + r() * spread, y: M + r() * spread };
        const d = rawDepth(f, p.x, p.y), dd = dist(p, f.best);
        if (d < 0.37 || d > 0.58 || dd < minStartDist) continue;
        const score = dd - Math.abs(d - 0.45) * 0.8;
        if (score > bestScore) { bestScore = score; bestStart = p; }
      }
      if (!bestStart) {
        const oppAng = Math.atan2(cy - f.best.y, cx - f.best.x);
        bestStart = { x: clamp(cx + Math.cos(oppAng) * (W * 0.34), M, W - M), y: clamp(cy + Math.sin(oppAng) * (W * 0.34), M, W - M) };
      }
      f.start = bestStart;
    }

    // Maelstroms (Zone 2+)
    const nMael = Z.index === 1 ? 0 : Z.index === 2 ? 2 : Z.index === 3 ? 3 : Z.index === 4 ? 3 : Math.min(7, 3 + tier);
    for (let i = 0; i < nMael; i++) {
      for (let t = 0; t < 40; t++) {
        const p = { x: 0.34 + r() * (W - 0.68), y: 0.34 + r() * (W - 0.68) };
        if (dist(p, f.start) < 0.34 || dist(p, f.best) < 0.34) continue;
        if (f.maelstroms.some(ml => dist(ml, p) < 0.56)) continue;
        if (rawDepth(f, p.x, p.y) < 0.36) continue;
        f.maelstroms.push({ x: p.x, y: p.y, r: 0.19 + r() * 0.04, dir: r() < 0.5 ? 1 : -1 });
        break;
      }
    }

    // Sunken Caches (all zones)
    const nCaches = Z.index === 1 ? 2 : Z.index === 5 ? Math.min(6, 3 + Math.floor(tier / 2)) : 3;
    const perkTypes = ['hull', 'fuel', 'sonar', 'reach', 'tool'];
    for (let i = 0; i < nCaches; i++) {
      for (let t = 0; t < 40; t++) {
        const p = { x: 0.24 + r() * (W - 0.48), y: 0.24 + r() * (W - 0.48) };
        if (dist(p, f.start) < 0.36 || dist(p, f.best) < 0.26) continue;
        if (f.caches.some(c => dist(c, p) < 0.48)) continue;
        if (rawDepth(f, p.x, p.y) < 0.38) continue;
        f.caches.push({ x: p.x, y: p.y, perk: perkTypes[Math.floor(r() * perkTypes.length)], sal: 22 + Z.index * 8 + (tier - 1) * 10, taken: false });
        break;
      }
    }

    // Patrolling Angler Stalkers (Zone 2+)
    const nStalkers = Z.index === 1 ? 0 : Z.index === 2 ? 2 : Z.index === 3 ? 3 : Z.index === 4 ? 3 : Math.min(7, 3 + tier);
    for (let i = 0; i < nStalkers; i++) {
      for (let t = 0; t < 35; t++) {
        const p = { x: 0.36 + r() * (W - 0.72), y: 0.36 + r() * (W - 0.72) };
        if (dist(p, f.start) < 0.42 || dist(p, f.best) < 0.32) continue;
        if (f.stalkers.some(st => dist({ x: st.cx, y: st.cy }, p) < 0.50)) continue;
        const rad = 0.14 + r() * 0.08, ang = r() * TAU, spd = (r() < 0.5 ? 1 : -1) * (0.48 + r() * 0.22);
        f.stalkers.push({ cx: p.x, cy: p.y, rad, ang, spd, x: p.x + Math.cos(ang) * rad, y: p.y + Math.sin(ang) * rad, prevX: p.x, prevY: p.y, stun: 0, alive: true });
        break;
      }
    }

    // Abyssal Leviathan(s) (Zone 3+, Dual Leviathans at Hadal Tier 7+)
    const nLev = Z.index <= 2 ? 0 : (zoneId === 'zone5' && tier >= 7) ? 2 : 1;
    for (let i = 0; i < nLev; i++) {
      const lcx = i === 0 ? f.best.x : cx;
      const lcy = i === 0 ? f.best.y : cy;
      const lrad = i === 0 ? 0.38 : Math.min(0.70, W * 0.24);
      const lang = r() * TAU;
      const lspd = (i === 0 ? 1 : -1) * 0.34;
      const segs = [];
      for (let k = 0; k < 5; k++) {
        const a = lang - k * 0.24 * Math.sign(lspd);
        segs.push({ x: lcx + Math.cos(a) * lrad, y: lcy + Math.sin(a) * lrad });
      }
      f.leviathans.push({ cx: lcx, cy: lcy, rad: lrad, ang: lang, spd: lspd, segs, stun: 0, severed: false });
    }

    // Friendly Drift Jellies (Zone 1+ bioluminescent fuel blooms)
    const nJellies = Z.index === 1 ? 3 : Z.index === 2 ? 4 : Z.index === 3 ? 5 : Z.index === 4 ? 5 : Math.min(8, 4 + Math.floor(tier / 2));
    for (let i = 0; i < nJellies; i++) {
      for (let t = 0; t < 35; t++) {
        const p = { x: 0.28 + r() * (W - 0.56), y: 0.28 + r() * (W - 0.56) };
        if (dist(p, f.start) < 0.24) continue;
        if (f.jellies.some(j => dist({ x: j.cx, y: j.cy }, p) < 0.42)) continue;
        if (rawDepth(f, p.x, p.y) < 0.36) continue;
        const rx = 0.08 + r() * 0.07, ry = 0.07 + r() * 0.07, ang = r() * TAU, spd = (r() < 0.5 ? 1 : -1) * (0.28 + r() * 0.16);
        f.jellies.push({ cx: p.x, cy: p.y, rx, ry, ang, spd, x: p.x + Math.cos(ang) * rx, y: p.y + Math.sin(ang) * ry, cd: 0, phase: r() * TAU });
        break;
      }
    }

    // Manta Gliders (Zone 2+ slipstream current riders)
    const nMantas = Z.index === 1 ? 0 : Z.index === 2 ? 2 : Z.index === 3 ? 2 : Z.index === 4 ? 3 : Math.min(5, 2 + Math.floor(tier / 2));
    for (let i = 0; i < nMantas; i++) {
      for (let t = 0; t < 35; t++) {
        const p = { x: 0.34 + r() * (W - 0.68), y: 0.34 + r() * (W - 0.68) };
        if (dist(p, f.start) < 0.36) continue;
        if (f.mantas.some(m => dist({ x: m.cx, y: m.cy }, p) < 0.58)) continue;
        const rx = 0.22 + r() * 0.10, ry = 0.12 + r() * 0.08, ang = r() * TAU, spd = (r() < 0.5 ? 1 : -1) * (0.36 + r() * 0.14);
        const dirAng = Math.atan2(Math.cos(ang) * ry * spd, -Math.sin(ang) * rx * spd);
        f.mantas.push({ cx: p.x, cy: p.y, rx, ry, ang, spd, dirAng, x: p.x + Math.cos(ang) * rx, y: p.y + Math.sin(ang) * ry, cd: 0, phase: r() * TAU });
        break;
      }
    }

    return f;
  }

  function calcSalvage(f, stats, spec = null) {
    const z = ZONES[f.zoneId] || ZONES.zone1;
    const bestM = metres(stats.bestD || 0, f);
    const depthSal = Math.round(Math.pow(Math.max(0, bestM), 0.85) / 8.5);
    const ventSal = (stats.ventsTapped || 0) * 12;
    const currentSal = (stats.currentRides || 0) * 8;
    const bonusSal = stats.bonusSalvage || 0;
    const clearBonus = stats.won ? (f.zoneId === 'zone5' ? z.clearBonus + (Math.max(1, f.hadalTier) - 1) * 65 : z.clearBonus) : 0;
    const chainMul = 1 + Math.min(0.40, (stats.maxChain || 0) * 0.10);
    const specMul = spec ? (spec.salMul || 1.0) : 1.0;
    const baseRaw = depthSal + ventSal + currentSal + bonusSal + clearBonus;
    const raw = Math.round(baseRaw * chainMul * specMul);
    const hullPenalty = !!stats.hullBreached;
    const total = hullPenalty ? Math.round(raw * 0.70) : raw;
    return { depthSal, ventSal, currentSal, bonusSal, clearBonus, chainMul, specMul, raw, hullPenalty, total };
  }

  function optimizer(f, kind) {
    const W = f.worldSize || SETTINGS.worldSize;
    const spec = DAILY_SPEC;
    if (kind === 'multistart') {
      const r = rng('ms:' + f.zoneId + ':' + f.seed);
      const probes = [
        { x: f.start.x, y: f.start.y },
        { x: clamp(W - f.start.x + (r() - 0.5) * 0.45, 0.22, W - 0.22), y: clamp(f.start.y + (r() - 0.5) * 0.50, 0.22, W - 0.22) },
        { x: clamp(f.start.x + (r() - 0.5) * 0.50, 0.22, W - 0.22), y: clamp(W - f.start.y + (r() - 0.5) * 0.45, 0.22, W - 0.22) },
        { x: clamp(W - f.start.x + (r() - 0.5) * 0.50, 0.22, W - 0.22), y: clamp(W - f.start.y + (r() - 0.5) * 0.50, 0.22, W - 0.22) }
      ];
      let bestD = 0, totalBat = spec.batteryMax, foundAny = false;
      const path = [];
      for (let pi = 0; pi < probes.length && totalBat >= SETTINGS.minLaunchCost; pi++) {
        let x = probes[pi].x, y = probes[pi].y;
        let segBat = pi === probes.length - 1 ? totalBat : Math.min(totalBat, Math.floor(spec.batteryMax / 4));
        totalBat -= segBat;
        const d0 = rawDepth(f, x, y);
        if (d0 > bestD) bestD = d0;
        const hit0 = dist({ x, y }, f.best) < SETTINGS.foundRadius;
        if (hit0) foundAny = true;
        path.push({ x, y, d: d0, battery: totalBat + segBat, restart: pi > 0, cleared: bestD >= f.targetD || foundAny, found: hit0 });
        for (let step = 0; step < 6 && segBat >= SETTINGS.minLaunchCost; step++) {
          const g = rawSlope(f, x, y), l = Math.hypot(g.x, g.y);
          if (l < 0.008) break;
          const reach = Math.min(maxReachForBattery(segBat, false, spec), Math.max(0.06, Math.min(0.20, l * 0.15)));
          const res = resolveLaunch(f, { x, y }, { x: (g.x / l) * reach, y: (g.y / l) * reach }, { surge: false, spec, previewOnly: true });
          if (res.cost > segBat) break;
          segBat -= res.cost; x = res.pt.x; y = res.pt.y;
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
    let x = f.start.x, y = f.start.y, vx = 0, vy = 0, battery = spec.batteryMax, bestD = rawDepth(f, x, y);
    const path = [{ x, y, d: bestD, battery, cleared: bestD >= f.targetD, found: dist(f.start, f.best) < SETTINGS.foundRadius }];
    for (let i = 0; i < 20 && battery >= SETTINGS.minLaunchCost; i++) {
      const g = rawSlope(f, x, y);
      let dx, dy;
      if (kind === 'momentum') { vx = SETTINGS.momentum.keep * vx + g.x * SETTINGS.momentum.rate; vy = SETTINGS.momentum.keep * vy + g.y * SETTINGS.momentum.rate; dx = vx; dy = vy; }
      else { dx = g.x * SETTINGS.gd.rate; dy = g.y * SETTINGS.gd.rate; }
      const maxR = maxReachForBattery(battery, false, spec), l = Math.hypot(dx, dy);
      if (l < 0.004) break;
      if (l > maxR) { dx = (dx / l) * maxR; dy = (dy / l) * maxR; }
      const res = resolveLaunch(f, { x, y }, { x: dx, y: dy }, { surge: false, spec, previewOnly: true });
      if (res.cost > battery) break;
      battery -= res.cost; x = res.pt.x; y = res.pt.y;
      const nd = rawDepth(f, x, y), hit = dist({ x, y }, f.best) < SETTINGS.foundRadius;
      if (nd > bestD) bestD = nd;
      path.push({ x, y, d: nd, battery, cleared: bestD >= f.targetD || hit, found: hit });
      if (hit) break;
    }
    return path;
  }

  function foundRadiusFor(f) {
    const ws = (f && f.worldSize) ? f.worldSize : 1;
    return SETTINGS.foundRadius * Math.max(1, Math.min(1.6, ws * 0.85));
  }

  const API = {
    SETTINGS, UPGRADE_COSTS, overclockCost, UPGRADES, UPGRADE_IDS,
    CHASSIS, CHASSIS_IDS, TOOLS, TOOL_IDS, MODULES, MODULE_IDS, MODS, MOD_IDS,
    AUGMENTS, FEATS, BOUNTIES, ZONES, ZONE_IDS, DAILY_SPEC, foundRadiusFor,
    defaultUpgrades, subSpec, rng, dayZone, clamp, dist, metres,
    rawDepth, rawSlope, depth, slope, currentAt, shiftCurrents, spawnSteamPlume, stepCreatures,
    fuelCost, maxReachForBattery, hydrophoneArcs, checkThermalVent, findGrapnelTarget,
    resolveLaunch, sonarSweep, calcSalvage, settle, holesOf, makeFloor, optimizer
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else if (typeof global !== 'undefined') global.DeepestRules = API;

  if (typeof require !== 'undefined' && require.main === module) {
    console.log('=== V23 BIOME & ECOLOGY BENCHMARK ===');
    for (const [z, t] of [['zone1',1],['zone2',1],['zone3',1],['zone4',1],['zone5',1],['zone5',4],['zone5',7]]) {
      const fl = makeFloor('v22-check', z, t);
      stepCreatures(fl);
      const sw = sonarSweep(fl, fl.start, fl.best, DAILY_SPEC);
      console.log(`${z} T${t} (${fl.palette.padEnd(7)}) | W=${fl.worldSize.toFixed(2)} | d=${dist(fl.start, fl.best).toFixed(2)} | stalk=${fl.stalkers.length} lev=${fl.leviathans.length} mael=${fl.maelstroms.length} magma=${fl.magmas.length} | sonar=${sw.bandLabel}`);
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);
