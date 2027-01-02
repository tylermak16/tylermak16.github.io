/*
 * pond-rules.js
 * Game progression, Koi skin unlock rules, Daily Tide schedule,
 * Endless stages & upgrades, Mastery Medals, and ML Field Notes.
 *
 * Strictly decoupled from fish artwork: only references skin IDs defined in pond-koi-art.js.
 */
window.PondRules = (() => {
  'use strict';

  const SKIN_UNLOCKS = [
    { id: 'ogon',     pts: 0,    stage: 0,  rule: 'Starter' },
    { id: 'kohaku',   pts: 40,   stage: 0,  rule: '40 lifetime pts' },
    { id: 'tancho',   pts: 100,  stage: 2,  rule: '100 pts or Endless 2' },
    { id: 'sanke',    pts: 200,  stage: 4,  rule: '200 pts or Endless 4' },
    { id: 'asagi',    pts: 350,  stage: 6,  rule: '350 pts or Endless 6' },
    { id: 'showa',    pts: 550,  stage: 8,  rule: '550 pts or Endless 8' },
    { id: 'matsuba',  pts: 800,  stage: 10, rule: '800 pts or Endless 10' },
    { id: 'kumonryu', pts: 1200, stage: 12, rule: '1200 pts or Endless 12' },
    { id: 'platinum', pts: 1800, stage: 15, rule: '1800 pts or Endless 15' },
    { id: 'kinshowa', pts: 2600, stage: 18, rule: '2600 pts or Endless 18' }
  ];

  const ML_NOTES = [
    {
      id: 'boundary',
      title: 'Decision Boundary',
      tag: 'Core',
      text: 'Your net separates positive and negative classes in 2D space. More dots add capacity so the curve can bend around tighter clusters.'
    },
    {
      id: 'parity',
      title: 'Odd Parity (XOR)',
      tag: 'Koi',
      text: 'Koi multiply only on odd counts (1, 3, 5). Parity is non-linear: adding one more koi can drop your score, forcing global choices.'
    },
    {
      id: 'flip',
      title: 'Local Label Flip',
      tag: 'Illusion',
      text: 'Illusion Fish invert class labels inside their ring. Catching one can turn a negative cluster positive or flip a Shy Koi guard.'
    },
    {
      id: 'interaction',
      title: 'Feature Interaction',
      tag: 'Pair',
      text: 'Bonded Pair fish only score (+5) when both linked fish are inside your net. Like an AND feature interaction, neither counts alone.'
    },
    {
      id: 'outlier',
      title: 'Outlier Sensitivity',
      tag: 'Ink',
      text: 'An Ink Fish silences every right fish inside its ring if caught. A single corrupted outlier inside a region can ruin nearby predictions.'
    },
    {
      id: 'margin',
      title: 'Maximum Margin',
      tag: 'SVM',
      text: 'Support Vector Machines maximize distance from the boundary to the closest points. Keeping a wide margin resists noise better than scraping edges.'
    },
    {
      id: 'ensemble',
      title: 'Ensemble Union',
      tag: 'Twin Net',
      text: 'One simple net struggles to bridge two separate clusters without catching bad space between them. Two smaller nets cover split clusters cleanly.'
    },
    {
      id: 'generalization',
      title: 'Generalization',
      tag: 'Test Wave',
      text: 'Snaking around isolated noisy fish overfits the training pond. The Test Wave samples unseen fish from the true field to test generalization.'
    },
    {
      id: 'cutout',
      title: 'Kernel Cutout',
      tag: 'RBF',
      text: 'A single loop struggles when wrong or Ink fish sit in the middle of a good ring. Punching a cutout creates a non-convex ring boundary, like an RBF kernel.'
    },
    {
      id: 'trim',
      title: 'Regularization',
      tag: 'Occam Trim',
      text: 'Extra dots let a net overfit small pockets. Rewarding fewer vertices mirrors L0 regularization: the simplest boundary that still fits wins.'
    },
    {
      id: 'linear',
      title: 'Linear Classifier',
      tag: 'Perceptron',
      text: 'A straight line slicing the pond has the lowest capacity (VC dimension 3). On linearly separable or noisy Test Wave ponds, a clean half-plane avoids overfitting.'
    }
  ];

  const UPGRADES = [
    { id: 'dot',    name: '+1 Dot',      desc: 'Drag the extra dot to bend your net tighter.' },
    { id: 'twin',   name: 'Twin Net',    desc: 'Toggle in Abilities to split your dots into two nets.' },
    { id: 'cutout', name: 'Cutout Loop', desc: 'Toggle in Abilities to punch a 3-dot hole inside your net.' },
    { id: 'linear', name: 'Linear Cut',  desc: 'Toggle in Abilities to slice the pond with a 2-dot line for +6 bonus.' },
    { id: 'trim',   name: 'Occam Trim',  desc: 'Drop unused dots in Abilities for +2 bonus per dot removed.' },
    { id: 'margin', name: 'Wide Margin', desc: 'Keep fish clear of the net edge for +2 extra margin.' },
    { id: 'pure',   name: 'Pure Bonus',  desc: 'Catch 0 wrong fish in your net for +4 bonus.' },
    { id: 'calm',   name: 'Calm Koi',    desc: 'Shy Koi stays active with 1 wrong fish in its ring.' }
  ];

  const TIDE_ROTATION = [
    { label: 'Cutout + Ink',       n: 54, K: 7, koi: 4, sp: 8.4, ls: 16, cutout: true, ink: 2, ringBias: true },
    { label: 'Linear + Margin',    n: 50, K: 6, koi: 4, sp: 8.6, ls: 17, linear: true, margin: true, linearBias: true },
    { label: 'Trim + Pair',        n: 50, K: 7, koi: 4, sp: 8.6, ls: 17, trim: true, pairs: 2, margin: true },
    { label: 'Twin Net + Pair',    n: 58, K: 8, koi: 4, sp: 8.2, ls: 15, twin: true, pairs: 2, splitBias: true },
    { label: 'Linear + Test Wave', n: 46, K: 6, koi: 4, sp: 9.0, ls: 18, linear: true, testWave: 8, linearBias: true },
    { label: 'Ink + Illusion',     n: 52, K: 6, koi: 4, sp: 8.6, ls: 17, ink: 2, flip: 2 },
    { label: 'Twin Net + Shy Koi', n: 58, K: 8, koi: 4, sp: 8.2, ls: 15, twin: true, shy: true, splitBias: true },
    { label: 'Cutout + Illusion',  n: 54, K: 7, koi: 4, sp: 8.4, ls: 16, cutout: true, flip: 2, ringBias: true },
    { label: 'Test Wave + Pair',   n: 46, K: 6, koi: 4, sp: 9.0, ls: 18, testWave: 8, pairs: 2 },
    { label: 'Test Wave + Ink',    n: 48, K: 6, koi: 4, sp: 8.8, ls: 18, testWave: 8, ink: 2, margin: true }
  ];

  const MEDAL_RANK = { bronze: 1, silver: 2, gold: 3, crown: 4 };
  function medalFor(score, best) {
    if (!best || best <= 0 || score <= 0) return null;
    if (score > best) return { id: 'crown', label: 'Beat computer', rank: 4 };
    const pct = Math.round((score / best) * 100);
    if (pct >= 98) return { id: 'gold', label: 'Gold', rank: 3 };
    if (pct >= 90) return { id: 'silver', label: 'Silver', rank: 2 };
    if (pct >= 75) return { id: 'bronze', label: 'Bronze', rank: 1 };
    return null;
  }

  const pair = i => {
    const a = [[[1], [0]], [[2], [0]], [[0], [1]], [[2], [1]], [[1], [2]]][((i % 5) + 5) % 5];
    return { good: a[0], bad: a[1] };
  };
  const trio = i => [
    { good: [1, 2], bad: [0] },
    { good: [0, 1], bad: [2] },
    { good: [2], bad: [0, 1] },
    { good: [1], bad: [0, 2] }
  ][((i % 4) + 4) % 4];

  function dailyTideSpec(dn, overrideIdx = null, overrideSeed = null) {
    const rawIdx = overrideIdx !== null && Number.isFinite(overrideIdx) ? overrideIdx : dn;
    const idx = ((rawIdx % TIDE_ROTATION.length) + TIDE_ROTATION.length) % TIDE_ROTATION.length;
    const base = TIDE_ROTATION[idx];
    const seed = overrideSeed !== null && Number.isFinite(overrideSeed) ? overrideSeed : (dn * 17 + 503);
    const colors = idx % 3 === 2 ? trio(seed + 1) : pair(seed + 3);
    return {
      ...base,
      ...colors,
      tideIdx: idx,
      tideName: base.label,
      seed
    };
  }

  // Endless progression: clear early-to-late escalation with real spatial decisions
  function endlessSpec(r, seed, perks = {}) {
    const z = Math.min(r, 7);
    const n = [28, 36, 44, 48, 48, 56, 62, 68][z];
    const baseK = [4, 5, 6, 6, 6, 7, 7, 8][z];
    const K = Math.min(10, baseK + (perks.dot || 0));
    const sp = [11.8, 10.4, 9.4, 8.9, 8.9, 8.3, 7.9, 7.6][z];
    const ls = [24, 21, 18.5, 17.5, 17.5, 16, 15, 14.5][z];
    const koi = r < 2 ? 2 : r < 6 ? 4 : 5;
    let goal = Math.min(0.52, 0.32 + r * 0.026);

    const spec = {
      n, K, koi, sp, ls, goal,
      stage: r + 1,
      perks: { ...perks },
      ...(r >= 5 && r % 2 === 1 ? trio(seed) : pair(seed))
    };

    if (r === 1) {
      spec.pairs = 2;
    } else if (r === 2) {
      spec.ink = 2;
      spec.shy = true;
    } else if (r === 3) {
      spec.flip = 2;
      spec.margin = true;
      spec.pairs = 2;
    } else if (r === 4) {
      spec.pairs = 2;
      spec.testWave = 8;
      spec.margin = true;
    } else if (r === 5) {
      spec.ink = 2;
      spec.pairs = 2;
      spec.splitBias = true;
      if (perks.twin) spec.twin = true;
    } else if (r >= 6) {
      const m = r % 4;
      if (m === 0) { spec.ink = 3; spec.testWave = 8; spec.flip = 2; }
      else if (m === 1) { spec.pairs = 2; spec.flip = 2; spec.splitBias = true; }
      else if (m === 2) { spec.shy = true; spec.flip = 2; spec.ink = 2; spec.margin = true; }
      else { spec.testWave = 10; spec.pairs = 2; spec.shy = true; }
      if (perks.twin) spec.twin = true;
    }
    if (spec.testWave) spec.goal = Math.min(spec.goal, 0.38);
    if (perks.twin && r >= 2) spec.twin = true;
    if (perks.cutout && r >= 2) { spec.cutout = true; if (spec.ink && !spec.splitBias) spec.ringBias = true; }
    if (perks.linear && r >= 1) spec.linear = true;
    if (perks.trim && r >= 1) spec.trim = true;
    return spec;
  }

  function pickUpgrades(stageCleared, perks = {}) {
    const pool = UPGRADES.filter(u => {
      if (u.id === 'twin' && perks.twin) return false;
      if (u.id === 'cutout' && perks.cutout) return false;
      if (u.id === 'linear' && perks.linear) return false;
      if (u.id === 'trim' && perks.trim) return false;
      if (u.id === 'calm' && perks.calm) return false;
      if (u.id === 'pure' && perks.pure) return false;
      if (u.id === 'dot' && (perks.dot || 0) >= 2) return false;
      if (u.id === 'margin' && (perks.margin || 0) >= 2) return false;
      return true;
    });
    if (pool.length <= 2) return pool;
    const out = [];
    if (stageCleared === 2 && !perks.twin && !perks.cutout && !perks.linear) {
      const ab = pool.find(u => u.id === 'cutout') || pool.find(u => u.id === 'linear') || pool.find(u => u.id === 'twin');
      if (ab) out.push(ab);
    } else if (stageCleared >= 4 && !perks.twin) {
      const tw = pool.find(u => u.id === 'twin');
      if (tw) out.push(tw);
    }
    const rest = pool.filter(u => !out.includes(u));
    const pickIdx = (stageCleared * 5 + Object.keys(perks).length * 3) % rest.length;
    out.push(rest[pickIdx]);
    if (out.length < 2) {
      out.push(rest[(pickIdx + 1) % rest.length]);
    }
    return out.slice(0, 2);
  }

  // previewMode: null (real saved progress) | 'all' (?koi=all) | 'locked' (?koi=locked)
  function createProgressStore(storage, previewMode = null) {
    const isPreview = previewMode === 'all' || previewMode === 'locked';
    const load = (k, d) => {
      try { const v = JSON.parse(storage.getItem('pond2:' + k)); return v == null ? d : v; } catch { return d; }
    };
    const save = (k, v) => {
      if (isPreview) return;
      try { storage.setItem('pond2:' + k, JSON.stringify(v)); } catch {}
    };

    const state = {
      lifetime: load('lifetime', 0),
      maxStage: load('longest', 0),
      banked: load('banked', {}),
      medals: load('medals', {}),
      bestRun: load('bestRun', null),
      skin: load('skin', 'ogon'),
      mixSkins: load('mixSkins', false),
      notes: (() => {
        const n = load('notes', { boundary: 1, parity: 1 });
        return n && typeof n === 'object' && !Array.isArray(n) ? n : { boundary: 1, parity: 1 };
      })()
    };

    function isUnlocked(skinId) {
      if (previewMode === 'all') return true;
      if (previewMode === 'locked') return skinId === 'ogon';
      const u = SKIN_UNLOCKS.find(s => s.id === skinId);
      if (!u) return true;
      if (u.pts === 0 && u.stage === 0) return true;
      if (u.pts > 0 && state.lifetime >= u.pts) return true;
      if (u.stage > 0 && state.maxStage >= u.stage) return true;
      return false;
    }

    function unlockedIds() {
      return SKIN_UNLOCKS.filter(s => isUnlocked(s.id)).map(s => s.id);
    }

    function snapshotUnlocked() {
      return new Set(unlockedIds());
    }

    function bankScore(pondKey, score) {
      if (isPreview || !pondKey || score <= 0) return [];
      const before = snapshotUnlocked();
      const prev = state.banked[pondKey] || 0;
      if (score > prev) {
        const delta = score - prev;
        state.banked[pondKey] = score;
        state.lifetime += delta;
        save('banked', state.banked);
        save('lifetime', state.lifetime);
      }
      const after = unlockedIds();
      return after.filter(id => !before.has(id));
    }

    function recordMedal(pondKey, score, best) {
      if (isPreview || !pondKey) return null;
      const m = medalFor(score, best);
      if (!m) return null;
      const prev = state.medals[pondKey];
      if (!prev || (MEDAL_RANK[m.id] || 0) > (MEDAL_RANK[prev] || 0)) {
        state.medals[pondKey] = m.id;
        save('medals', state.medals);
      }
      return m;
    }

    function getMedal(pondKey) {
      return (pondKey && state.medals[pondKey]) || null;
    }

    function recordBestRun(stages, totalPts, avgPct) {
      if (isPreview || stages <= 0) return;
      const b = state.bestRun;
      if (!b || stages > b.stages || (stages === b.stages && totalPts > b.totalPts)) {
        state.bestRun = { stages, totalPts, avgPct };
        save('bestRun', state.bestRun);
      }
    }

    function recordStage(stageNum) {
      if (isPreview || stageNum <= state.maxStage) return [];
      const before = snapshotUnlocked();
      state.maxStage = stageNum;
      save('longest', state.maxStage);
      const after = unlockedIds();
      return after.filter(id => !before.has(id));
    }

    function setSkin(skinId) {
      if (!isUnlocked(skinId)) return false;
      state.skin = skinId;
      state.mixSkins = false;
      save('skin', state.skin);
      save('mixSkins', false);
      return true;
    }

    function setMixSkins(flag) {
      state.mixSkins = !!flag;
      save('mixSkins', state.mixSkins);
    }

    function hasNote(noteId) {
      if (previewMode === 'all') return true;
      if (previewMode === 'locked') return false;
      return !!(state.notes && typeof state.notes === 'object' && state.notes[noteId]);
    }

    function discoverNote(noteId) {
      if (state.notes[noteId]) return false;
      state.notes[noteId] = 1;
      save('notes', state.notes);
      return true;
    }

    function skinForKoi(koiIndex) {
      if (previewMode === 'locked') return 'ogon';
      if (state.mixSkins) {
        const list = unlockedIds();
        return list[koiIndex % list.length] || 'ogon';
      }
      return isUnlocked(state.skin) ? state.skin : 'ogon';
    }

    function nextUnlock() {
      for (const u of SKIN_UNLOCKS) {
        if (!isUnlocked(u.id)) return u;
      }
      return null;
    }

    return {
      state,
      isPreview,
      previewMode,
      isUnlocked,
      unlockedIds,
      bankScore,
      recordMedal,
      getMedal,
      recordBestRun,
      recordStage,
      setSkin,
      setMixSkins,
      hasNote,
      setMix: setMixSkins,
      discoverNote,
      discover: discoverNote,
      skinForKoi,
      nextUnlock
    };
  }

  return {
    SKIN_UNLOCKS,
    ML_NOTES,
    UPGRADES,
    TIDE_ROTATION,
    medalFor,
    dailyTideSpec,
    endlessSpec,
    pickUpgrades,
    createProgressStore
  };
})();
