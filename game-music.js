/* Original Web Audio music and sound design for Pond, Deepest Point, and Modle.
   No samples, no external libraries, no network. Off until the visitor turns sound on. */
(function (root) {
  'use strict';

  var ENABLE_KEY = 'ocean_sound_enabled';
  var MUSIC_KEY = 'game_music_enabled';
  var SFX_KEY = 'game_sfx_enabled';
  var VER_KEY = 'game_music_version';
  var MIN_ATTACK = 0.005; /* >= 4 ms comfort floor everywhere */

  function clamp(v, a, b) { v = +v; return isNaN(v) ? a : v < a ? a : v > b ? b : v; }
  function m2f(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function readBool(k, def) { try { var v = root.localStorage.getItem(k); return v === null ? def : v === '1'; } catch (e) { return def; } }
  function writeBool(k, on) { try { root.localStorage.setItem(k, on ? '1' : '0'); } catch (e) {} }
  function readStr(k, def) { try { var v = root.localStorage.getItem(k); return v || def; } catch (e) { return def; } }
  function writeStr(k, val) { try { root.localStorage.setItem(k, String(val)); } catch (e) {} }

  function deg2semi(scale, d) {
    var len = scale.length, oct = Math.floor(d / len), idx = ((d % len) + len) % len;
    return oct * 12 + scale[idx];
  }
  function chordSemi(chord, idx) {
    var t = chord.t, len = t.length, oct = Math.floor(idx / len), i = ((idx % len) + len) % len;
    return oct * 12 + t[i];
  }
  function expandChords(dict, seq) {
    var out = [];
    for (var i = 0; i < seq.length; i++) out.push(dict[seq[i]]);
    return out;
  }

  /* ===== ORIGINAL COMPOSITIONS (2 distinct versions x 3 games, all >= 64 s before repeat) ===== */
  /* Chord dictionaries: b = bass semitone from (root-24), t = chord tones from root */
  var MAJ_D = {
    Dmaj7:  { n: 'Dmaj7',  b: 0,  t: [0, 4, 7, 11] },
    Dmaj9:  { n: 'Dmaj9',  b: 0,  t: [0, 2, 4, 7, 11] },
    A6C:    { n: 'A6/C#',  b: 11, t: [-5, -1, 2, 4] },
    A6:     { n: 'A6',     b: 7,  t: [-5, -1, 2, 4] },
    A7sus:  { n: 'A7sus4', b: 7,  t: [-5, 0, 2, 5] },
    Bm7:    { n: 'Bm7',    b: 9,  t: [-3, 0, 4, 7] },
    Bm9:    { n: 'Bm9',    b: 9,  t: [-3, 0, 4, 7, 11] },
    Gmaj7:  { n: 'Gmaj7',  b: 5,  t: [-7, -3, 0, 4] },
    Em7:    { n: 'Em7',    b: 2,  t: [-10, -7, -3, 0] },
    Em9:    { n: 'Em9',    b: 2,  t: [-7, -3, 2, 4] },
    Fsm7:   { n: 'F#m7',   b: 4,  t: [-8, -5, -1, 2] }
  };
  var MAJ_G = {
    Gmaj7:  { n: 'Gmaj7',  b: 0,  t: [-5, -1, 0, 4] },
    Gmaj9:  { n: 'Gmaj9',  b: 0,  t: [-5, 0, 2, 4] },
    Cmaj7:  { n: 'Cmaj7',  b: 5,  t: [-7, -3, 0, 4] },
    Cmaj9:  { n: 'Cmaj9',  b: 5,  t: [-7, -5, -3, 0] },
    Am7:    { n: 'Am7',    b: 2,  t: [-10, -7, -3, 0] },
    Am9:    { n: 'Am9',    b: 2,  t: [-7, -3, 0, 4] },
    Bm7:    { n: 'Bm7',    b: 4,  t: [-8, -5, -1, 2] },
    D9sus:  { n: 'D9sus4', b: 7,  t: [-5, -3, 0, 2] },
    D6:     { n: 'D6',     b: 7,  t: [-5, -1, 2, 4] },
    Em7:    { n: 'Em7',    b: 9,  t: [-5, -3, 0, 4] },
    Em9:    { n: 'Em9',    b: 9,  t: [-5, -3, -1, 4] }
  };
  var MAJ_MOD = {
    Imaj7:  { n: 'Imaj7',  b: 0,  t: [-5, 0, 4, 7] },
    Imaj9:  { n: 'Imaj9',  b: 0,  t: [-5, 0, 2, 4] },
    VIm9:   { n: 'VIm9',   b: 9,  t: [-5, -3, 0, 4] },
    IIm9:   { n: 'IIm9',   b: 2,  t: [-7, -3, 0, 2] },
    V9sus:  { n: 'V9sus4', b: 7,  t: [-5, -3, 0, 2] },
    V6:     { n: 'V6',     b: 7,  t: [-5, -1, 2, 4] },
    IIIm7:  { n: 'IIIm7',  b: 4,  t: [-8, -5, -1, 2] },
    IVmaj7: { n: 'IVmaj7', b: 5,  t: [-7, -3, 0, 4] }
  };

  var SONGS = {
    pond: {
      A: {
        title: 'Sunlit Marimba',
        desc: 'D major, 92 bpm — rosewood marimba, warm pluck, kalimba melody',
        key: 'D major', root: 62, scale: [0, 2, 4, 5, 7, 9, 11], bpm: 92, gain: 0.74, reverb: 0.24, style: 'pondA',
        /* 28 bars @ 92 bpm = 73.04 s */
        chords: expandChords(MAJ_D, [
          'Dmaj7','A6C','Bm7','Gmaj7','Em9','A7sus','Dmaj7','A6',
          'Dmaj7','Fsm7','Gmaj7','Em7','Bm9','Gmaj7','A7sus','Dmaj9',
          'Gmaj7','A6','Fsm7','Bm7','Em9','A7sus','Fsm7','A6',
          'Dmaj7','Gmaj7','A7sus','Dmaj9'
        ]),
        melody: [
          [[0,2,3,.72],[4,4,2,.65],[6,5,2,.6],[8,4,4,.7],[14,2,2,.55]],
          [[0,1,4,.68],[6,2,2,.6],[8,4,6,.66]],
          [[0,4,3,.7],[4,5,3,.65],[8,2,4,.62],[12,0,3,.58]],
          [[0,2,6,.66],[8,0,4,.6]],
          [[0,1,3,.64],[4,2,3,.68],[8,4,4,.7],[12,5,3,.62]],
          [[0,4,6,.68],[8,3,4,.6],[12,1,3,.55]],
          [[0,2,4,.7],[6,4,2,.62],[8,7,6,.72]],
          [[0,4,6,.6],[10,2,4,.52]],
          [[0,2,3,.74],[4,4,2,.68],[6,6,2,.65],[8,7,4,.74],[14,6,2,.6]],
          [[0,4,4,.68],[6,2,2,.6],[8,1,6,.62]],
          [[0,2,3,.68],[4,5,3,.66],[8,4,4,.65],[12,2,3,.58]],
          [[0,3,6,.64],[8,1,6,.58]],
          [[0,2,3,.7],[4,4,3,.72],[8,6,4,.72],[12,4,3,.64]],
          [[0,5,4,.68],[6,4,2,.62],[8,2,6,.64]],
          [[0,1,4,.64],[6,2,2,.6],[8,3,4,.62],[12,4,3,.65]],
          [[0,2,8,.7],[10,0,4,.55]],
          [[0,5,4,.7],[6,4,2,.64],[8,2,4,.66],[12,5,3,.62]],
          [[0,4,6,.68],[8,2,6,.6]],
          [[0,6,4,.68],[6,4,2,.62],[8,2,6,.64]],
          [[0,4,6,.66],[10,2,4,.56]],
          [[0,1,4,.64],[6,3,2,.6],[8,5,6,.68]],
          [[0,4,6,.66],[8,3,6,.6]],
          null,
          [[2,1,3,.58],[6,2,3,.62],[10,4,4,.66]],
          [[0,2,3,.74],[4,4,2,.68],[6,5,2,.64],[8,4,4,.7],[14,2,2,.58]],
          [[0,5,4,.68],[6,4,2,.62],[8,2,6,.64]],
          [[0,3,4,.62],[6,1,2,.58],[8,4,6,.66]],
          [[0,2,8,.72],[10,0,5,.6]]
        ]
      },
      B: {
        title: 'Pebble Garden',
        desc: 'G major, 88 bpm — plucked harp, warm electric piano, playful mallet lilt',
        key: 'G major', root: 67, scale: [0, 2, 4, 5, 7, 9, 11], bpm: 88, gain: 0.70, reverb: 0.26, style: 'pondB',
        /* 24 bars @ 88 bpm = 65.45 s */
        chords: expandChords(MAJ_G, [
          'Gmaj7','Cmaj9','Am7','D9sus','Em9','Cmaj7','Am9','D6',
          'Cmaj7','Bm7','Am9','Gmaj7','Em7','Bm7','Am7','D9sus',
          'Gmaj7','Bm7','Cmaj9','D6','Em9','Cmaj7','D9sus','Gmaj9'
        ]),
        melody: [
          [[0,0,3,.7],[3,2,3,.66],[6,4,4,.72],[12,2,3,.6]],
          [[0,3,4,.68],[6,2,3,.62],[10,0,5,.64]],
          [[0,1,3,.66],[3,3,3,.66],[6,4,4,.7],[12,3,3,.6]],
          [[0,1,6,.66],[8,4,6,.58]],
          [[0,4,3,.72],[3,5,3,.68],[6,4,4,.7],[12,2,3,.6]],
          [[0,3,4,.68],[6,4,4,.66],[12,2,3,.58]],
          [[0,1,4,.65],[6,2,4,.66],[12,0,3,.58]],
          [[0,4,8,.66],[10,2,4,.56]],
          [[0,5,4,.68],[6,4,3,.64],[10,2,5,.66]],
          [[0,4,4,.66],[6,1,4,.6],[12,2,3,.58]],
          [[0,3,3,.66],[3,2,3,.62],[6,1,6,.64]],
          [[0,0,6,.66],[8,2,6,.62]],
          [[0,4,4,.68],[6,5,4,.66],[12,4,3,.6]],
          null,
          [[0,3,4,.65],[6,2,4,.62],[12,1,3,.58]],
          [[0,1,6,.66],[8,4,6,.64]],
          [[0,0,3,.72],[3,2,3,.68],[6,4,4,.74],[12,5,3,.65]],
          [[0,4,4,.68],[6,2,4,.64],[12,1,3,.58]],
          [[0,3,3,.68],[3,5,3,.7],[6,4,4,.68],[12,2,3,.6]],
          [[0,4,6,.68],[8,2,6,.62]],
          [[0,5,4,.7],[6,4,4,.68],[12,2,3,.6]],
          [[0,3,4,.68],[6,2,4,.64],[12,0,3,.6]],
          [[0,1,6,.64],[8,4,6,.66]],
          [[0,0,10,.7]]
        ]
      }
    },

    /* Deepest Point has no tune and no bars: see THE BED below. root is the note the chords are built from. */
    deepest: {
      A: { title: 'Open Water', desc: 'D major, no beat: soft felt piano swells and a little air', key: 'D major', root: 50, bed: 'felt', chordSec: [13, 19], noteSec: [12, 23], gain: 0.33, reverb: 0.55 },
      B: { title: 'Warm Current', desc: 'F major, no beat: warm string-like pads', key: 'F major', root: 53, bed: 'strings', chordSec: [16, 24], noteSec: [13, 23], gain: 0.55, reverb: 0.50 }
    },

    modle: {
      A: {
        title: 'Quiet Study',
        desc: 'F major, 82 bpm — cozy electric piano groove, builds by version, rests in B',
        key: 'F major', root: 65, scale: [0, 2, 4, 5, 7, 9, 11], bpm: 82, gain: 0.54, reverb: 0.25, style: 'modleA',
        /* 24 bars @ 82 bpm = 70.24 s */
        chords: expandChords(MAJ_MOD, [
          'Imaj7','VIm9','IIm9','V9sus','Imaj7','IIIm7','IVmaj7','V6',
          'IVmaj7','IIIm7','IIm9','Imaj7','IVmaj7','IIIm7','IIm9','V9sus',
          'Imaj7','VIm9','IVmaj7','V6','IIIm7','VIm9','IIm9','Imaj9'
        ]),
        melody: [
          [[0,2,4,.62],[6,4,4,.64],[12,2,3,.54]],
          [[0,4,4,.62],[6,2,4,.58],[12,0,3,.54]],
          [[0,1,4,.6],[6,3,4,.62],[12,2,3,.54]],
          [[0,1,8,.6]],
          [[0,2,4,.64],[6,4,4,.66],[12,5,3,.58]],
          [[0,4,6,.62],[8,2,6,.56]],
          [[0,3,4,.62],[6,2,4,.6],[12,0,3,.54]],
          [[0,1,8,.58]],
          null, null, null, null, null, null, null, null,
          [[0,2,4,.64],[6,4,4,.66],[12,2,3,.56]],
          [[0,5,4,.64],[6,4,4,.6],[12,2,3,.54]],
          [[0,3,4,.62],[6,5,4,.64],[12,4,3,.58]],
          [[0,4,6,.62],[8,2,6,.56]],
          [[0,2,4,.62],[6,4,4,.64],[12,0,3,.56]],
          [[0,2,6,.6],[8,0,6,.55]],
          [[0,1,4,.6],[6,2,4,.62],[12,3,3,.56]],
          [[0,2,10,.62]]
        ]
      },
      B: {
        title: 'Soft Circuit',
        desc: 'Eb major, 78 bpm — velvety Rhodes, plucked bass pulse, calm spacious breaks',
        key: 'Eb major', root: 63, scale: [0, 2, 4, 5, 7, 9, 11], bpm: 78, gain: 0.54, reverb: 0.27, style: 'modleB',
        /* 24 bars @ 78 bpm = 73.85 s */
        chords: expandChords(MAJ_MOD, [
          'Imaj7','VIm9','IIm9','V9sus','Imaj7','IIIm7','IVmaj7','V6',
          'IVmaj7','IIIm7','IIm9','Imaj7','IVmaj7','IIIm7','IIm9','V9sus',
          'Imaj7','VIm9','IVmaj7','V6','IIIm7','VIm9','IIm9','Imaj9'
        ]),
        melody: [
          [[0,4,4,.62],[6,2,4,.6],[12,0,3,.54]],
          [[0,2,6,.6],[8,4,6,.62]],
          [[0,3,4,.6],[6,1,4,.58],[12,2,3,.54]],
          [[0,4,8,.6]],
          [[0,4,4,.64],[6,5,4,.64],[12,4,3,.56]],
          [[0,2,6,.6],[8,1,6,.56]],
          [[0,3,4,.62],[6,4,4,.62],[12,2,3,.55]],
          [[0,1,8,.58]],
          null, null, null, null, null, null, null, null,
          [[0,4,4,.64],[6,2,4,.62],[12,0,3,.56]],
          [[0,2,4,.62],[6,5,4,.64],[12,4,3,.58]],
          [[0,3,4,.62],[6,2,4,.6],[12,0,3,.55]],
          [[0,1,6,.6],[8,2,6,.58]],
          [[0,4,4,.62],[6,2,4,.6],[12,1,3,.54]],
          [[0,2,6,.6],[8,0,6,.56]],
          [[0,1,4,.58],[6,3,4,.6],[12,2,3,.56]],
          [[0,0,10,.62]]
        ]
      }
    }
  };

  var DEFAULT_VER = { pond: 'A', deepest: 'A', modle: 'A' };

  /* ===== BAR NOTE GENERATOR (declarative & auditable) ===== */
  function barEvents(song, barIdx, state) {
    var evs = [];
    var ch = song.chords[barIdx % song.chords.length];
    var nextCh = song.chords[(barIdx + 1) % song.chords.length];
    var st = song.style, root = song.root, bassMidi = root - 24 + ch.b;
    var mel = song.melody[barIdx % song.melody.length];
    var i, n;
    function ct(k) { return root + chordSemi(ch, k); }
    function sd(d) { return root + deg2semi(song.scale, d); }

    if (st === 'pondA') {
      var patA = [0, 2, 1, 3, 2, 1, 3, 2], breatheA = (barIdx % 28) >= 16 && (barIdx % 28) <= 19;
      for (i = 0; i < 8; i++) {
        if (i === 3 && (barIdx % 4 === 3)) continue;
        if (breatheA && (i % 2 === 1)) continue;
        evs.push({ step: i * 2, layer: 0, inst: 'marimba', midi: ct(patA[i]), dur: 2.2, vel: i % 4 === 0 ? 0.52 : 0.36, pan: i % 2 ? 0.24 : -0.24 });
      }
      evs.push({ step: 0, layer: 1, inst: 'bass', midi: bassMidi, dur: 6.5, vel: 0.66, pan: 0 });
      evs.push({ step: 8, layer: 1, inst: 'bass', midi: bassMidi, dur: 4.5, vel: 0.50, pan: 0 });
      if (barIdx % 2 === 1) evs.push({ step: 14, layer: 1, inst: 'bass', midi: root - 24 + nextCh.b, dur: 2, vel: 0.40, pan: 0 });
      if (mel) for (i = 0; i < mel.length; i++) { n = mel[i]; evs.push({ step: n[0], layer: 2, inst: 'kalimba', midi: sd(n[1]) + 12, dur: Math.max(2, n[2]), vel: n[3] * 0.68, pan: 0.14 }); }
      evs.push({ step: 0, layer: 3, inst: 'epiano', midi: ct(0), dur: 11, vel: 0.24, pan: -0.22 });
      evs.push({ step: 0, layer: 3, inst: 'epiano', midi: ct(2), dur: 11, vel: 0.22, pan: 0.22 });
      if (!breatheA) {
        evs.push({ step: 6, layer: 3, inst: 'pluck', midi: ct(3), dur: 4, vel: 0.38, pan: -0.32 });
        evs.push({ step: 12, layer: 3, inst: 'pluck', midi: ct(1) + 12, dur: 3.5, vel: 0.34, pan: 0.32 });
        evs.push({ step: 0, layer: 4, inst: 'kick', midi: 42, dur: 2, vel: 0.34, pan: 0 });
        evs.push({ step: 4, layer: 4, inst: 'wood', midi: 69, dur: 1, vel: 0.24, pan: -0.2 });
        evs.push({ step: 8, layer: 4, inst: 'kick', midi: 42, dur: 2, vel: 0.26, pan: 0 });
        evs.push({ step: 12, layer: 4, inst: 'wood', midi: 74, dur: 1, vel: 0.22, pan: 0.2 });
        evs.push({ step: 10, layer: 4, inst: 'brush', midi: 60, dur: 1, vel: 0.18, pan: 0.18 });
      }
      if (barIdx % 2 === 0) evs.push({ step: 8, layer: 4, inst: 'kalimba', midi: ct(3) + 12, dur: 5, vel: 0.26, pan: -0.38 });
    } else if (st === 'pondB') {
      var stepsB = [0, 3, 6, 8, 11, 14], degsB = [0, 2, 3, 1, 2, 3], breatheB = (barIdx % 24) >= 8 && (barIdx % 24) <= 11;
      for (i = 0; i < stepsB.length; i++) {
        if (breatheB && (i === 1 || i === 4)) continue;
        evs.push({ step: stepsB[i], layer: 0, inst: 'pluck', midi: ct(degsB[i]), dur: 3.2, vel: i % 3 === 0 ? 0.50 : 0.36, pan: i % 2 ? 0.28 : -0.28 });
      }
      evs.push({ step: 0, layer: 1, inst: 'bass', midi: bassMidi, dur: 5.5, vel: 0.66, pan: 0 });
      evs.push({ step: 6, layer: 1, inst: 'bass', midi: bassMidi, dur: 3.5, vel: 0.46, pan: 0 });
      evs.push({ step: 10, layer: 1, inst: 'bass', midi: bassMidi, dur: 4.5, vel: 0.50, pan: 0 });
      if (mel) for (i = 0; i < mel.length; i++) { n = mel[i]; evs.push({ step: n[0], layer: 2, inst: 'marimba', midi: sd(n[1]) + 12, dur: Math.max(2, n[2]), vel: n[3] * 0.70, pan: -0.14 }); }
      evs.push({ step: 0, layer: 3, inst: 'epiano', midi: ct(0), dur: 13, vel: 0.24, pan: -0.25 });
      evs.push({ step: 0, layer: 3, inst: 'epiano', midi: ct(1), dur: 13, vel: 0.22, pan: 0 });
      evs.push({ step: 0, layer: 3, inst: 'epiano', midi: ct(2), dur: 13, vel: 0.20, pan: 0.25 });
      if (!breatheB) {
        evs.push({ step: 0, layer: 4, inst: 'kick', midi: 43, dur: 2, vel: 0.34, pan: 0 });
        evs.push({ step: 6, layer: 4, inst: 'wood', midi: 67, dur: 1, vel: 0.22, pan: 0.24 });
        evs.push({ step: 10, layer: 4, inst: 'kick', midi: 43, dur: 2, vel: 0.25, pan: 0 });
        evs.push({ step: 14, layer: 4, inst: 'brush', midi: 60, dur: 1, vel: 0.18, pan: -0.24 });
      }
      if (barIdx % 2 === 1) evs.push({ step: 4, layer: 4, inst: 'kalimba', midi: ct(2) + 12, dur: 5, vel: 0.26, pan: 0.35 });
    } else if (st === 'modleA' || st === 'modleB') {
      var bm = barIdx % 24, isRest = bm >= 8 && bm <= 15, isC = bm >= 16;
      if (st === 'modleA') {
        evs.push({ step: 0, layer: 0, inst: 'epiano', midi: ct(0), dur: 11, vel: 0.34, pan: -0.22 });
        evs.push({ step: 0, layer: 0, inst: 'epiano', midi: ct(2), dur: 11, vel: 0.30, pan: 0.22 });
        if (!isRest || barIdx % 2 === 0) evs.push({ step: 6, layer: 0, inst: 'epiano', midi: ct(3), dur: 6, vel: 0.22, pan: 0.1 });
        evs.push({ step: 0, layer: 0, inst: 'bass', midi: bassMidi, dur: 7, vel: 0.68, pan: 0 });
        evs.push({ step: 10, layer: 0, inst: 'bass', midi: bassMidi, dur: 5, vel: 0.50, pan: 0 });
      } else {
        evs.push({ step: 0, layer: 0, inst: 'epiano', midi: ct(0), dur: 13, vel: 0.32, pan: -0.28 });
        evs.push({ step: 2, layer: 0, inst: 'epiano', midi: ct(1), dur: 11, vel: 0.26, pan: 0 });
        evs.push({ step: 0, layer: 0, inst: 'epiano', midi: ct(2), dur: 13, vel: 0.28, pan: 0.28 });
        evs.push({ step: 0, layer: 0, inst: 'bass', midi: bassMidi, dur: 5, vel: 0.66, pan: 0 });
        evs.push({ step: 6, layer: 0, inst: 'bass', midi: bassMidi, dur: 4, vel: 0.46, pan: 0 });
        evs.push({ step: 12, layer: 0, inst: 'bass', midi: bassMidi, dur: 3.5, vel: 0.44, pan: 0 });
      }
      if (!(isRest && bm < 12)) {
        evs.push({ step: 0, layer: 1, inst: 'kick', midi: 41, dur: 2, vel: 0.38, pan: 0 });
        evs.push({ step: 4, layer: 1, inst: 'wood', midi: 66, dur: 1, vel: 0.20, pan: -0.18 });
        evs.push({ step: 10, layer: 1, inst: 'kick', midi: 41, dur: 2, vel: 0.28, pan: 0 });
        evs.push({ step: 12, layer: 1, inst: 'wood', midi: 71, dur: 1, vel: 0.20, pan: 0.18 });
        evs.push({ step: 8, layer: 1, inst: 'brush', midi: 60, dur: 1, vel: 0.15, pan: 0.22 });
      }
      if (mel) for (i = 0; i < mel.length; i++) { n = mel[i]; evs.push({ step: n[0], layer: 2, inst: st === 'modleA' ? 'marimba' : 'kalimba', midi: sd(n[1]) + 12, dur: Math.max(2.5, n[2]), vel: n[3] * 0.56, pan: st === 'modleA' ? 0.16 : -0.16 }); }
      if (!isRest) {
        var arp = st === 'modleA' ? [2, 6, 10, 14] : [3, 7, 11, 15];
        for (i = 0; i < arp.length; i++) evs.push({ step: arp[i], layer: 3, inst: 'pluck', midi: ct((i + 1) % ch.t.length), dur: 3.5, vel: 0.30, pan: i % 2 ? 0.34 : -0.34 });
      }
      if (isRest || isC) {
        evs.push({ step: 0, layer: 4, inst: 'pad', midi: ct(0), dur: 16, vel: 0.24, pan: -0.30 });
        evs.push({ step: 0, layer: 4, inst: 'pad', midi: ct(2), dur: 16, vel: 0.22, pan: 0.30 });
      }
      if (isC && barIdx % 2 === 0) {
        evs.push({ step: 4, layer: 5, inst: 'kalimba', midi: ct(3) + 12, dur: 5, vel: 0.22, pan: -0.38 });
        evs.push({ step: 12, layer: 5, inst: 'kalimba', midi: ct(1) + 12, dur: 5, vel: 0.20, pan: 0.38 });
      }
    }
    return evs;
  }

  function layerGain(game, layer, state) {
    state = state || {};
    if (game === 'pond') {
      var p = clamp(state.progress !== undefined ? state.progress : 0.6, 0, 1);
      var thresh = [0, 0.18, 0.42, 0.68, 0.88][layer] || 0;
      return layer === 0 ? 1 : clamp((p - thresh) / 0.16, 0, 1);
    }
    if (game === 'modle') return layer < Math.max(1, state.version || 1) ? 1 : 0;
    return 1;
  }

  /* ===== WEB AUDIO SYNTHESIS ENGINE ===== */
  function createEngine(ctx, opts) {
    opts = opts || {};
    var SR = ctx.sampleRate, rng = opts.rng || Math.random;
    function makeWave(amps) {
      var re = new Float32Array(amps.length), im = new Float32Array(amps.length);
      for (var i = 0; i < amps.length; i++) im[i] = amps[i];
      return ctx.createPeriodicWave(re, im, { disableNormalization: false });
    }
    var WAVES = {
      marimba: makeWave([0, 1.0, 0.14, 0.04, 0.02]),
      pluck:   makeWave([0, 1.0, 0.44, 0.20, 0.08, 0.03]),
      epiano:  makeWave([0, 1.0, 0.34, 0.12, 0.04, 0.015]),
      kalimba: makeWave([0, 1.0, 0.12, 0.03]),
      bass:    makeWave([0, 1.0, 0.56, 0.20, 0.06, 0.02]),
      pad:     makeWave([0, 1.0, 0.30, 0.10, 0.03])
    };
    var brushBuf = (function () {
      var len = Math.floor(0.075 * SR), b = ctx.createBuffer(1, len, SR), d = b.getChannelData(0);
      var a1 = 0, a2 = 0, lp = 1 - Math.exp(-2 * Math.PI * 1450 / SR), hp = 1 - Math.exp(-2 * Math.PI * 650 / SR);
      var atk = Math.floor(0.010 * SR), seed = 1337;
      for (var i = 0; i < len; i++) {
        seed = (seed * 16807) % 2147483647;
        var x = (seed / 1073741823.5) - 1;
        a1 += lp * (x - a1); a2 += hp * (a1 - a2);
        var env = i < atk ? 0.5 - 0.5 * Math.cos(Math.PI * i / atk) : Math.exp(-(i - atk) / (0.018 * SR));
        d[i] = (a1 - a2) * env * 1.6;
      }
      return b;
    })();
    var roomBuf = (function () {
      var dur = 0.85, len = Math.floor(dur * SR), b = ctx.createBuffer(2, len, SR);
      var lp = 1 - Math.exp(-2 * Math.PI * 2200 / SR), hp = 1 - Math.exp(-2 * Math.PI * 190 / SR), seed = 42421;
      for (var ch = 0; ch < 2; ch++) {
        var d = b.getChannelData(ch), a1 = 0, a2 = 0, a3 = 0, pre = Math.floor((0.014 + ch * 0.004) * SR);
        for (var i = 0; i < len; i++) {
          seed = (seed * 16807) % 2147483647;
          var x = (seed / 1073741823.5) - 1, t = i / SR;
          var env = i < pre ? 0 : Math.pow(Math.min(1, (i - pre) / (0.025 * SR)), 1.5) * Math.exp(-t * 4.4);
          a1 += lp * (x * env - a1); a2 += lp * (a1 - a2); a3 += hp * (a2 - a3);
          d[i] = (a2 - a3) * 0.42;
        }
      }
      return b;
    })();
    var limitCurve = (function () {
      var n = 2048, c = new Float32Array(n), ceil = 0.44;
      for (var i = 0; i < n; i++) { var x = (i * 2 / (n - 1)) - 1; c[i] = ceil * Math.tanh(x / ceil); }
      return c;
    })();

    var musicBus = ctx.createGain(), sfxBus = ctx.createGain(), mix = ctx.createGain();
    var musicTone = ctx.createBiquadFilter(); musicTone.type = 'lowpass'; musicTone.frequency.value = 3800; musicTone.Q.value = 0.55;
    var wetSend = ctx.createGain(); wetSend.gain.value = 0.25;
    var sfxWet = ctx.createGain(); sfxWet.gain.value = 0.18;
    var conv = ctx.createConvolver(); conv.buffer = roomBuf;
    var hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 42; hp.Q.value = 0.6;
    var dip = ctx.createBiquadFilter(); dip.type = 'peaking'; dip.frequency.value = 3200; dip.Q.value = 0.9; dip.gain.value = -4.5;
    var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 4200; lp.Q.value = 0.55;
    var comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.knee.value = 12; comp.ratio.value = 3.5; comp.attack.value = 0.008; comp.release.value = 0.18;
    var shaper = ctx.createWaveShaper(); shaper.curve = limitCurve; shaper.oversample = '4x';
    var master = ctx.createGain(); master.gain.value = opts.masterGain !== undefined ? opts.masterGain : 1;

    musicBus.connect(musicTone); musicTone.connect(mix); musicTone.connect(wetSend);
    sfxBus.connect(mix); sfxBus.connect(sfxWet);
    wetSend.connect(conv); sfxWet.connect(conv); conv.connect(mix);
    mix.connect(hp); hp.connect(dip); dip.connect(lp); lp.connect(comp); comp.connect(shaper); shaper.connect(master); master.connect(ctx.destination);

    function connectOut(node, dest, pan) {
      if (ctx.createStereoPanner && Math.abs(pan || 0) > 0.01) {
        var p = ctx.createStereoPanner(); p.pan.value = clamp(pan, -0.85, 0.85);
        node.connect(p); p.connect(dest);
      } else node.connect(dest);
    }

    function playVoice(dest, inst, midi, t, dur, vel, pan, extra) {
      if (vel <= 0.001) return;
      var freq = m2f(midi);
      if (freq < 28 || freq > 4200) return;
      extra = extra || {};
      var v = vel * 0.135;

      if (inst === 'brush') {
        var bs = ctx.createBufferSource(); bs.buffer = brushBuf;
        var bg = ctx.createGain(); bg.gain.setValueAtTime(v * 0.55, t);
        bs.connect(bg); connectOut(bg, dest, pan); bs.start(t); bs.stop(t + 0.08);
        return;
      }
      if (inst === 'kick') {
        var ko = ctx.createOscillator(), kg = ctx.createGain(), kf = ctx.createBiquadFilter();
        ko.type = 'sine';
        ko.frequency.setValueAtTime(Math.min(130, freq * 1.9), t);
        ko.frequency.exponentialRampToValueAtTime(Math.max(42, freq * 0.82), t + 0.075);
        kf.type = 'lowpass'; kf.frequency.value = 260; kf.Q.value = 0.6;
        kg.gain.setValueAtTime(0.0001, t);
        kg.gain.linearRampToValueAtTime(v * 1.10, t + Math.max(MIN_ATTACK, 0.007));
        kg.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
        ko.connect(kf); kf.connect(kg); connectOut(kg, dest, pan);
        ko.start(t); ko.stop(t + 0.26);
        return;
      }
      if (inst === 'wood') {
        var w1 = ctx.createOscillator(), w2 = ctx.createOscillator(), wg = ctx.createGain(), wf = ctx.createBiquadFilter(), w2g = ctx.createGain();
        w1.type = 'sine'; w2.type = 'sine'; w1.frequency.setValueAtTime(freq, t);
        w2.frequency.setValueAtTime(Math.min(1800, freq * 1.48), t); w2g.gain.value = 0.22;
        wf.type = 'lowpass'; wf.frequency.value = extra.cutoff ? Math.min(1550, extra.cutoff) : 1550; wf.Q.value = 0.7;
        wg.gain.setValueAtTime(0.0001, t);
        wg.gain.linearRampToValueAtTime(v * 0.88, t + Math.max(MIN_ATTACK, extra.attack || 0.005));
        wg.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.055, dur || 0.075));
        w1.connect(wf); w2.connect(w2g); w2g.connect(wf); wf.connect(wg); connectOut(wg, dest, pan);
        w1.start(t); w2.start(t); w1.stop(t + 0.12); w2.stop(t + 0.12);
        return;
      }

      var o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      f.type = 'lowpass'; f.Q.value = 0.55;
      o.setPeriodicWave(WAVES[inst] || WAVES.epiano);
      o.frequency.setValueAtTime(freq, t);
      if (extra.glideTo) o.frequency.exponentialRampToValueAtTime(m2f(extra.glideTo), t + Math.max(0.04, dur));

      var atk = 0.008, dec = Math.max(0.12, dur), peak = v, cut0 = 1800, cut1 = 1100;
      if (inst === 'marimba') {
        atk = 0.007; dec = Math.min(0.85, Math.max(0.24, dur * 0.85)); peak = v * 1.00;
        cut0 = Math.min(2350, freq * 3.1); cut1 = Math.min(1450, freq * 1.6);
        if (freq * 3.98 < 2500) {
          var mo = ctx.createOscillator(), mg = ctx.createGain();
          mo.type = 'sine'; mo.frequency.setValueAtTime(freq * 3.98, t);
          mg.gain.setValueAtTime(0.0001, t); mg.gain.linearRampToValueAtTime(peak * 0.14, t + 0.006);
          mg.gain.exponentialRampToValueAtTime(0.0001, t + 0.048);
          mo.connect(mg); connectOut(mg, dest, pan); mo.start(t); mo.stop(t + 0.055);
        }
      } else if (inst === 'pluck') {
        atk = 0.007; dec = Math.min(1.1, Math.max(0.22, dur * 0.9)); peak = v * 0.94;
        cut0 = Math.min(2450, freq * 3.4); cut1 = Math.min(1250, freq * 1.5);
      } else if (inst === 'kalimba') {
        atk = 0.007; dec = Math.min(1.3, Math.max(0.32, dur * 1.05)); peak = v * 0.86;
        cut0 = Math.min(2500, freq * 2.6); cut1 = Math.min(1600, freq * 1.7);
      } else if (inst === 'epiano') {
        atk = 0.014; dec = Math.max(0.45, dur * 1.15); peak = v * 0.90;
        cut0 = Math.min(2150, freq * 2.8); cut1 = Math.min(1250, freq * 1.5);
        if (freq * 2 < 2300) {
          var to = ctx.createOscillator(), tg = ctx.createGain();
          to.type = 'sine'; to.frequency.setValueAtTime(freq * 2.002, t);
          tg.gain.setValueAtTime(0.0001, t); tg.gain.linearRampToValueAtTime(peak * 0.14, t + 0.012);
          tg.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
          to.connect(tg); connectOut(tg, dest, pan); to.start(t); to.stop(t + 0.24);
        }
      } else if (inst === 'bass') {
        atk = 0.014; dec = Math.max(0.28, dur * 0.95); peak = v * 0.88; cut0 = 740; cut1 = 420;
      } else if (inst === 'pad') {
        atk = Math.min(0.65, Math.max(0.18, dur * 0.35)); dec = Math.max(0.6, dur * 1.1); peak = v * 0.54;
        cut0 = 1350; cut1 = 920;
        var o2 = ctx.createOscillator(); o2.setPeriodicWave(WAVES.pad); o2.frequency.setValueAtTime(freq * 1.0024, t);
        o2.connect(f); o2.start(t); o2.stop(t + dec + 0.25);
      }

      if (extra.attack) atk = Math.max(MIN_ATTACK, extra.attack);
      if (extra.cutoff) { cut0 = Math.min(cut0, extra.cutoff); cut1 = Math.min(cut1, extra.cutoff * 0.72); }
      atk = Math.max(MIN_ATTACK, atk);
      f.frequency.setValueAtTime(Math.max(120, cut0), t);
      f.frequency.exponentialRampToValueAtTime(Math.max(110, cut1), t + Math.min(dec, 0.35));
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(peak, t + atk);
      if (inst === 'pad') {
        g.gain.setValueAtTime(peak, t + Math.max(atk + 0.02, dec * 0.65));
        g.gain.exponentialRampToValueAtTime(0.0001, t + dec + 0.22);
      } else g.gain.exponentialRampToValueAtTime(0.0001, t + dec + 0.08);
      o.connect(f); f.connect(g); connectOut(g, dest, pan);
      o.start(t); o.stop(t + dec + (inst === 'pad' ? 0.26 : 0.12));
    }

    /* ===== THE BED (Deepest Point): slow warm chords, now and then a soft note, never a tune =====
       Every chord is major or open. Two chords that sound together always share a scale without half steps:
       from I the way to IV or V goes over a chord made only of notes both have. Steps are semitones from the song's root. */
    var BED_CHORDS = {
      I:   { v: [[0, 7, 16, 24], [-5, 0, 7, 16], [0, 7, 12, 16], [0, 16, 19, 24], [-5, 7, 12, 16]], c: [14, 21], to: ['I', 'I4', 'I5'] },
      I4:  { v: [[0, 7, 12, 19], [-5, 0, 7, 12], [0, 7, 12, 24]], c: [], to: ['IV'], back: 'I' },
      IV:  { v: [[-7, 0, 9, 17], [-7, 5, 9, 12], [0, 5, 9, 17], [-7, 5, 12, 21]], c: [14, 19], to: ['I4b', 'IV'] },
      I4b: { v: [[0, 7, 12, 19], [-5, 0, 7, 12], [0, 7, 12, 24]], c: [], to: ['I'] },
      I5:  { v: [[-5, 7, 14, 19], [-5, 2, 7, 14], [-5, 2, 7, 19]], c: [], to: ['V'] },
      V:   { v: [[-5, 2, 11, 19], [-5, 7, 11, 14], [2, 7, 11, 19]], c: [16, 21], to: ['I5b'] },
      I5b: { v: [[-5, 7, 14, 19], [-5, 2, 7, 14], [-5, 2, 7, 19]], c: [], to: ['I'] }
    };
    var bed = null;
    function buildBed() {
      var out = ctx.createGain(), sky = ctx.createGain(), wet = ctx.createGain(), hall = ctx.createConvolver(), airGain = ctx.createGain();
      var len = Math.floor(3.6 * SR), hb = ctx.createBuffer(2, len, SR), seed = 90211, i, c, x;
      for (c = 0; c < 2; c++) { /* a long dark hall, soft at its start */
        var d = hb.getChannelData(c), y1 = 0, y2 = 0, k = 1 - Math.exp(-2 * Math.PI * 1500 / SR), h = 1 - Math.exp(-2 * Math.PI * 160 / SR);
        for (i = 0; i < len; i++) { seed = (seed * 16807) % 2147483647; x = seed / 1073741823.5 - 1; var tt = i / SR; y1 += k * (x * Math.min(1, tt / 0.12) * Math.exp(-tt * 1.9) - y1); y2 += h * (y1 - y2); d[i] = (y1 - y2) * 0.10 * Math.min(1, (len - i) / (0.3 * SR)); }
      }
      hall.buffer = hb;
      out.gain.value = 1; sky.gain.value = 0; wet.gain.value = 0.5; airGain.gain.value = 0;
      sky.connect(out); out.connect(musicBus); out.connect(wet); wet.connect(hall); hall.connect(musicBus);
      var fx = ctx.createGain(); fx.gain.value = 0.5; fx.connect(hall);
      bed = { out: out, sky: sky, wet: wet, fx: fx, airGain: airGain, airOn: false, voices: [], deg: 'I', last: '', chord: [0, 7, 16, 24], nextChord: 0, nextNote: 0, nextAir: 0, phrases: [], fxLast: [] };
      return bed;
    }
    /* one water-soft noise, 9 s, joined to itself without a seam */
    var waterBuf = null;
    function water() {
      if (waterBuf) return waterBuf;
      var n = Math.floor(9 * SR), f = Math.floor(1 * SR), b = ctx.createBuffer(2, n, SR), seed = 7331;
      for (var c = 0; c < 2; c++) {
        var raw = new Float32Array(n + f), y = 0, d = b.getChannelData(c), i;
        for (i = 0; i < n + f; i++) { seed = (seed * 16807) % 2147483647; y = 0.985 * y + 0.17 * (seed / 1073741823.5 - 1); raw[i] = y; }
        for (i = 0; i < n; i++) { var u = i < f ? i / f : 1; d[i] = i < f ? raw[i] * Math.sqrt(u) + raw[n + i] * Math.sqrt(1 - u) : raw[i]; }
      }
      return (waterBuf = b);
    }
    var FELT = makeWave([0, 1, 0.22, 0.10, 0.035, 0.015]), STRING = makeWave([0, 1, 0.52, 0.34, 0.20, 0.13, 0.08, 0.05]), PURE = makeWave([0, 1, 0.04]);
    function range(p) { return p[0] + (p[1] - p[0]) * rng(); }
    /* one long voice: rises over atk (never under 0.8 s), stands, and falls away */
    function bedVoice(kind, midi, t, atk, hold, rel, vel, pan, dest) {
      atk = Math.max(0.8, atk);
      var fr = m2f(midi), g = ctx.createGain(), f = ctx.createBiquadFilter(), end = t + atk + hold + rel, k = kind === 'strings' ? 0 : 1, oscs = [], i;
      var det = kind === 'strings' ? [-5.5, 0.8, 6] : kind === 'sky' ? [-2, 2.4] : [-1.2, 1.4];
      f.type = 'lowpass'; f.Q.value = 0.4;
      var hi = kind === 'strings' ? Math.min(1500, 420 + fr * 2.0) : kind === 'sky' ? 2600 : Math.min(1900, 500 + fr * 2.6);
      f.frequency.setValueAtTime(hi * 0.6, t); f.frequency.linearRampToValueAtTime(hi, t + atk);
      if (k) f.frequency.setTargetAtTime(hi * 0.5, t + atk, 2.2); /* the felt darkens after it has bloomed */
      f.frequency.setTargetAtTime(hi * 0.45, t + atk + hold, rel * 0.5);
      /* raised-cosine edges, so that nothing starts or stops with a corner */
      var up = new Float32Array(33), dn = new Float32Array(65), peak = vel / det.length;
      for (i = 0; i < 33; i++) up[i] = peak * (0.5 - 0.5 * Math.cos(Math.PI * i / 32));
      var sus = kind === 'felt' ? 0.55 : 1;
      for (i = 0; i < 65; i++) dn[i] = peak * sus * Math.pow(0.5 + 0.5 * Math.cos(Math.PI * i / 64), 1.4);
      g.gain.setValueAtTime(0, t); g.gain.setValueCurveAtTime(up, t, atk);
      if (sus < 1 && hold > 0.1) g.gain.linearRampToValueAtTime(peak * sus, t + atk + hold);
      g.gain.setValueCurveAtTime(dn, t + atk + hold + 0.01, rel);
      for (i = 0; i < det.length; i++) {
        var o = ctx.createOscillator(); o.setPeriodicWave(kind === 'strings' ? STRING : kind === 'sky' ? PURE : FELT);
        o.frequency.setValueAtTime(fr, t); o.detune.setValueAtTime(det[i], t);
        o.connect(f); o.start(t); o.stop(end + 0.05); oscs.push(o);
      }
      var cut = ctx.createGain(); cut.gain.setValueAtTime(1, t); f.connect(g); g.connect(cut); connectOut(cut, dest || bed.out, pan);
      var voice = { midi: midi, t: t, end: end, cut: cut, kind: kind }; bed.voices.push(voice);
      if (opts.log) opts.log.push({ kind: kind, midi: midi, t: t, atk: atk, on: t + atk * 0.35, off: t + atk + hold + rel * 0.55, end: end, vel: vel });
      return voice;
    }
    function bedHush(t, sec, keep) { /* fade what is sounding, all of it or only what would rub */
      if (!bed) return;
      for (var i = 0; i < bed.voices.length; i++) { var v = bed.voices[i]; if (v.end < t || (keep && keep(v.midi))) continue; v.cut.gain.cancelScheduledValues(t); v.cut.gain.setValueAtTime(v.cut.gain.value, t); v.cut.gain.linearRampToValueAtTime(0, t + sec); v.end = t + sec;
        if (opts.log) for (var q = 0; q < opts.log.length; q++) { var L = opts.log[q]; if (L.midi === v.midi && L.t === v.t) L.off = Math.min(L.off, t + sec * 0.5); } }
    }
    function bedChord(song, t, sec, big) {
      var deg = BED_CHORDS[bed.deg], tries = 0, v, key;
      do { v = deg.v[Math.floor(rng() * deg.v.length)].slice(); if (big) v = [-5, 0, 7, 16, 19, 24]; else if (deg.c.length && rng() < 0.15) v.push(deg.c[Math.floor(rng() * deg.c.length)] + (rng() < 0.3 ? 12 : 0)); key = bed.deg + v.join(); } while (key === bed.last && !big && ++tries < 8);
      bed.last = key; bed.chord = v;
      var strings = song.bed === 'strings', atk = strings ? 4.6 : 3.2, rel = strings ? 7 : 6.5, n = v.length;
      for (var i = 0; i < n; i++) {
        var at = t + (strings ? rng() * 1.4 : i * 0.35 + rng() * 0.9), low = v[i] <= 0 ? 1 : 0.86 - i * 0.07;
        bedVoice(song.bed, song.root + v[i], at, big ? 1.1 : atk * (0.85 + rng() * 0.4), Math.max(1, sec - atk), rel, (strings ? 0.040 : 0.052) * low * song.gain, (i % 2 ? 1 : -1) * (0.12 + 0.12 * i));
      }
      /* the high shimmer: always there, only heard as the sub goes deeper */
      var top = v.filter(function (q) { return q >= 5; });
      for (i = 0; i < 2; i++) bedVoice('sky', song.root + top[(i + Math.floor(rng() * top.length)) % top.length] % 12 + 36 + (i ? 0 : 12) - (song.root > 51 ? 12 : 0), t + 1 + rng() * 2, 4.5, Math.max(1, sec - 4), 6, 0.0065 * song.gain, i ? 0.8 : -0.8, bed.sky);
    }
    function bedAdvance(horizon) {
      var song = currentSong(), i;
      bed.voices = bed.voices.filter(function (v) { return v.end > ctx.currentTime; });
      if (song.bed === 'felt' && bed.nextAir < horizon) {
        if (!bed.airOn) { /* air: far, soft water */
          var a = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), hi = ctx.createBiquadFilter(); a.buffer = water(); a.loop = true;
          bp.type = 'lowpass'; bp.frequency.value = 620; bp.Q.value = 0.3; hi.type = 'highpass'; hi.frequency.value = 190; hi.Q.value = 0.4;
          a.connect(hi); hi.connect(bp); bp.connect(bed.airGain); bed.airGain.connect(bed.out); a.start(bed.nextAir); bed.airOn = true;
        }
        bed.airGain.gain.setTargetAtTime(0.010 + 0.012 * rng(), bed.nextAir, 2.6); bed.nextAir += 5 + rng() * 6;
      }
      while (bed.nextChord < horizon) {
        var sec = range(song.chordSec), t = Math.max(bed.nextChord, ctx.currentTime + 0.02);
        if (bed.fresh) bed.fresh = false;
        else { var to = BED_CHORDS[bed.deg].to; bed.deg = st.found ? 'I' : to[Math.floor(rng() * to.length)]; }
        bedChord(song, t, sec, false); bed.nextChord = t + sec;
        if (bed.nextNote < t + 3 && bed.nextNote > t - 1.5) bed.nextNote = t + 3 + rng() * 2; /* let the new chord arrive first */
      }
      while (bed.nextNote < horizon) {
        var tn = Math.max(bed.nextNote, ctx.currentTime + 0.02), pool = [], key, notes, tries = 0;
        if (bed.nextChord - tn > 2.5) {
          for (i = 0; i < bed.chord.length; i++) { var pc = ((bed.chord[i] % 12) + 12) % 12; for (var o = 12; o <= 24; o += 12) if (pool.indexOf(pc + o) < 0 && pc + o <= 31) pool.push(pc + o); }
          do { notes = [pool[Math.floor(rng() * pool.length)]]; if (rng() < 0.45) { var w = pool[Math.floor(rng() * pool.length)]; if (w !== notes[0]) notes.push(w); } key = notes.join('-'); } while (bed.phrases.indexOf(key) >= 0 && ++tries < 30);
          bed.phrases.push(key); if (bed.phrases.length > 9) bed.phrases.shift();
          var gap = 0, last = 0;
          for (i = 0; i < notes.length; i++) { bedVoice(song.bed === 'strings' ? 'strings' : 'felt', song.root + notes[i], tn + gap, 0.85 + rng() * 0.5, 0.5, 4.2, 0.030 * song.gain * (i ? 0.75 : 1), (rng() - 0.5) * 0.9); if (opts.log) opts.log[opts.log.length - 1].solo = true; last = gap; gap += 1.3 + rng() * 1.9; }
          bed.nextNote = tn + last + range(song.noteSec); /* the silence counts from the last note */
        } else bed.nextNote = bed.nextChord + 2.5 + rng() * 2;
      }
    }
    function bedStart(t0) {
      if (!bed) buildBed(); else bedHush(ctx.currentTime, 0.7);
      bed.deg = 'I'; bed.fresh = true; bed.nextChord = t0; bed.nextNote = t0 + 9 + rng() * 9; bed.nextAir = Math.max(t0, bed.airOn ? 0 : t0); bed.phrases = [];
    }
    /* the deepest point is found: what would rub falls silent, the home chord opens, and the music stays home */
    function bedHome(t) {
      if (bed.homeAt !== undefined && Math.abs(t - bed.homeAt) < 3) return;
      bed.homeAt = t; st.found = true; applyMusicTone(t);
      if (!st.playing) return;
      bedHush(t, 0.6, inHome); bed.deg = 'I'; bed.nextChord = t + 16; bed.nextNote = t + 9 + rng() * 5;
      bedChord(currentSong(), t + 0.05, 16, true);
    }
    /* what may ring over the I chord: its own notes and the two soft colors, no half step from any of them */
    function inHome(m) { var p = ((m - currentSong().root) % 12 + 12) % 12; return p === 0 || p === 2 || p === 4 || p === 7 || p === 9; }

    var st = {
      game: 'pond', ver: 'A', progress: 0.5, depth: 0.3, found: false, version: 1,
      barIdx: 0, nextBarTime: 0, playing: false, musicOn: true, sfxOn: true,
      sortStreak: 0, lastSortT: -10, buyStreak: 0, lastBuyT: -10, arriveIdx: 0, flightGain: null
    };
    function currentSong() { var g = SONGS[st.game] || SONGS.pond; return g[st.ver] || g.A; }
    function currentChord() {
      var song = currentSong();
      if (song.bed) return { n: bed ? bed.deg : 'I', b: 0, t: bed ? bed.chord : [0, 7, 16, 24] };
      var idx = st.barIdx > 0 ? (st.barIdx - 1) % song.chords.length : 0;
      return song.chords[idx];
    }
    function applyMusicTone(t) {
      t = t !== undefined ? t : ctx.currentTime;
      var song = currentSong(), cut = 3800;
      if (song.bed) { /* deeper opens the sound: a little brighter, wider, and the shimmer comes in */
        var deep = st.found ? 1 : clamp((st.depth - 0.25) / 0.55, 0, 1);
        cut = 2600 + 1200 * deep;
        if (!bed) buildBed();
        bed.sky.gain.setTargetAtTime(0.15 + 0.85 * deep, t, 1.6); bed.wet.gain.setTargetAtTime((song.reverb || 0.5) * (0.8 + 0.4 * deep), t, 1.6);
        musicTone.frequency.setTargetAtTime(cut, t, 1.2); wetSend.gain.setTargetAtTime(0, t, 0.25); return;
      }
      else if (st.game === 'modle') cut = 2800 + Math.min(5, st.version - 1) * 180;
      if (musicTone.frequency.setTargetAtTime) {
        musicTone.frequency.setTargetAtTime(clamp(cut, 520, 4000), t, 0.35);
        wetSend.gain.setTargetAtTime(song.reverb || 0.25, t, 0.25);
      } else {
        musicTone.frequency.setValueAtTime(clamp(cut, 520, 4000), t);
        wetSend.gain.setValueAtTime(song.reverb || 0.25, t);
      }
    }
    function scheduleBar(barIdx, barStart) {
      var song = currentSong(), stepSec = 60 / song.bpm / 4, evs = barEvents(song, barIdx, st), sg = song.gain || 0.9;
      for (var i = 0; i < evs.length; i++) {
        var e = evs[i], lg = layerGain(st.game, e.layer, st);
        if (lg <= 0.01) continue;
        var jitter = opts.deterministic ? 0 : (rng() - 0.5) * 0.008;
        var vJit = opts.deterministic ? 1 : (0.96 + rng() * 0.08);
        playVoice(musicBus, e.inst, e.midi, Math.max(barStart, barStart + e.step * stepSec + jitter), e.dur * stepSec, e.vel * lg * sg * vJit, e.pan);
      }
    }
    function advance(horizon) {
      if (!st.playing) return;
      if (currentSong().bed) { bedAdvance(horizon); return; }
      var song = currentSong(), barSec = (60 / song.bpm) * 4;
      while (st.nextBarTime < horizon) { scheduleBar(st.barIdx, st.nextBarTime); st.barIdx++; st.nextBarTime += barSec; }
    }
    function startSong(game, ver, t0, initState) {
      if (bed) { bedHush(ctx.currentTime, 0.7); if (bed.airOn) bed.airGain.gain.setTargetAtTime(0, ctx.currentTime, 0.25); bed.nextAir = 1e9; }
      if (game && SONGS[game]) st.game = game;
      if (ver && SONGS[st.game][ver]) st.ver = ver;
      if (initState) {
        if (initState.progress !== undefined) st.progress = clamp(initState.progress, 0, 1);
        if (initState.depth !== undefined) st.depth = clamp(initState.depth, 0, 1);
        if (initState.found !== undefined) st.found = !!initState.found;
        if (initState.version !== undefined) st.version = Math.max(1, initState.version | 0);
      }
      st.barIdx = 0; st.nextBarTime = t0 !== undefined ? t0 : ctx.currentTime + 0.05; st.playing = true;
      if (currentSong().bed) bedStart(st.nextBarTime);
      applyMusicTone(st.nextBarTime);
    }

    /* ===== DEEPEST POINT EFFECTS: moving water, soft sand, and one or two warm notes from the chord that is sounding ===== */
    function swish(t, sec, vel, f0, f1, f2, pan) { /* water going by: rises, passes, thins out */
      var n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), lp2 = ctx.createBiquadFilter(), hp2 = ctx.createBiquadFilter(), g = ctx.createGain(), w = 0.9 + rng() * 0.2, i, c = new Float32Array(49);
      n.buffer = water(); n.loop = true; f.type = 'bandpass'; f.Q.value = 0.55; lp2.type = 'lowpass'; lp2.frequency.value = 1100; lp2.Q.value = 0.3; hp2.type = 'highpass'; hp2.frequency.value = 95; hp2.Q.value = 0.6;
      f.frequency.setValueAtTime(f0 * w, t); f.frequency.exponentialRampToValueAtTime(f1 * w, t + sec * 0.4); f.frequency.exponentialRampToValueAtTime(f2 * w, t + sec);
      for (i = 0; i < 49; i++) { var u = i / 48; c[i] = vel * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.62)), 1.6); } c[0] = c[48] = 0;
      g.gain.setValueAtTime(0, t); g.gain.setValueCurveAtTime(c, t, sec);
      var cut = ctx.createGain(); cut.gain.setValueAtTime(1, t);
      n.connect(f); f.connect(hp2); hp2.connect(lp2); lp2.connect(g); g.connect(cut); connectOut(cut, sfxBus, pan || 0); cut.connect(bed.fx); n.start(t, rng() * 7); n.stop(t + sec + 0.05);
      return cut;
    }
    function warm(midi, t, atk, sec, vel, pan) { /* a felt note: round, no click, no bright edge */
      var o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(), i, c = new Float32Array(97), a = atk / sec;
      o.setPeriodicWave(FELT); o.frequency.setValueAtTime(m2f(midi), t); f.type = 'lowpass'; f.frequency.value = Math.min(1300, 360 + m2f(midi) * 1.8); f.Q.value = 0.3;
      for (i = 0; i < 97; i++) { var u = i / 96; c[i] = vel * (u < a ? 0.5 - 0.5 * Math.cos(Math.PI * u / a) : Math.exp(-3.6 * (u - a) / (1 - a)) * Math.min(1, (1 - u) * 6)); } c[96] = 0;
      g.gain.setValueAtTime(0, t); g.gain.setValueCurveAtTime(c, t, sec);
      o.connect(f); f.connect(g); connectOut(g, sfxBus, pan || 0); g.connect(bed.fx); o.start(t); o.stop(t + sec + 0.05);
      return midi;
    }
    function fresh(lo, hi) { /* a note of the sounding chord, not one of the last two; barring more would send the few notes round in a circle, which is a tune */
      var root = currentSong().root, pool = [], i, o, m;
      for (i = 0; i < bed.chord.length; i++) for (o = -12; o <= 24; o += 12) { m = root + bed.chord[i] % 12 + o; if (m >= lo && m <= hi && pool.indexOf(m) < 0) pool.push(m); }
      var left = pool.filter(function (q) { return bed.fxLast.indexOf(q) < 0; }); if (!left.length) left = pool;
      m = left[Math.floor(rng() * left.length)]; bed.fxLast.push(m); if (bed.fxLast.length > 2) bed.fxLast.shift();
      return m;
    }
    function bedSfx(name, v, t) {
      if (!bed) buildBed();
      var d = clamp(v, 0, 1), pan = (rng() - 0.5) * 0.3, notes = [];
      if (/^dp_(land|record|found|throw)$/.test(name) && st.flightGain) {
        try { st.flightGain.gain.setTargetAtTime(0, t, 0.06); } catch (e) {}
        st.flightGain = null;
      }
      if (name === 'dp_flight') st.flightGain = swish(t, clamp(v, 0.3, 1.1) + 0.25, 0.085, 230, 520, 260, pan); /* the launch itself is this rush of water */
      else if (name === 'dp_throw') swish(t, clamp(v, 0.3, 0.8) + 0.45, 0.105, 170, 400, 190, pan);
      else if (name === 'dp_land') { swish(t, 0.42, 0.095, 340 - d * 110, 230, 150, pan); if (rng() < 0.6) notes.push(warm(fresh(50, 69), t + 0.03, 0.06, 1.3, 0.042, pan)); }
      else if (name === 'dp_record') {
        swish(t, 0.42, 0.095, 340 - d * 110, 230, 150, pan);
        var lo = fresh(50, 64); notes.push(warm(lo, t + 0.03, 0.07, 1.9, 0.052, -0.15)); notes.push(warm(fresh(lo + 3, lo + 16), t + 0.24, 0.09, 2.1, 0.046, 0.18));
      } else if (name === 'dp_found') {
        /* the one that blooms: the music comes home and opens */
        var song = currentSong(); bedHome(t);
        swish(t, 1.7, 0.12, 200, 620, 240, 0);
        var home = [0, 7, 16, 19, 24];
        for (var i = 0; i < home.length; i++) notes.push(warm(song.root + home[i], t + 0.06 + i * 0.17, 0.16, 3.6, 0.054 - i * 0.005, (i - 2) * 0.2));
      } else if (name === 'dp_finish') { notes.push(warm(fresh(50, 59), t, 0.12, 1.8, 0.048, 0)); }
      else if (name === 'dp_race') swish(t, 1.1, 0.075, 180, 420, 200, 0);
      /* dp_pull, dp_launch and dp_race_step are silent on purpose: ticks while pulling, a second sound on top of the water, and a pip per step */
      return notes;
    }

    /* ===== CHORD-LOCKED PHYSICAL SOUND EFFECTS ===== */
    function playSfx(name, value, at) {
      var t = at !== undefined ? at : ctx.currentTime + 0.006, v = value !== undefined ? +value : 0.5;
      if (isNaN(v)) v = 0.5;
      if (currentSong().bed) return bedSfx(name, v, t);
      var song = currentSong(), ch = currentChord(), root = song.root, sc = song.scale;
      var varV = opts.deterministic ? 1 : (0.93 + rng() * 0.14), panJ = opts.deterministic ? 0 : (rng() - 0.5) * 0.24, notes = [];
      function hit(inst, midi, dt, dur, vel, pan, extra) {
        notes.push(midi);
        playVoice(sfxBus, inst, midi, t + dt, dur, vel * varV, pan !== undefined ? pan : panJ, extra);
      }
      function ct(k) { return root + chordSemi(ch, k); }
      function sd(d) { return root + deg2semi(sc, d); }

      if (name === 'pond_grab') {
        hit('pluck', ct(0), 0, 0.13, 0.44, -0.08, { cutoff: 1450 });
        hit('wood', ct(2), 0.008, 0.07, 0.24, 0.08);
      } else if (name === 'pond_drag') {
        var dIdx = Math.min(5, Math.floor(clamp(v, 0, 1) * 5.2));
        hit('pluck', ct(dIdx), 0, 0.085, 0.24 + clamp(v, 0, 1) * 0.14, panJ * 0.8, { cutoff: 950 + clamp(v, 0, 1) * 850, attack: 0.008 });
      } else if (name === 'pond_release') {
        hit('pluck', ct(2), 0, 0.14, 0.34, 0.06, { cutoff: 1250 });
        hit('marimba', ct(0), 0.032, 0.18, 0.36, -0.06, { cutoff: 1200 });
      } else if (name === 'pond_bend') {
        hit('wood', ct(0), 0, 0.08, 0.36, -0.1);
        hit('marimba', ct(2), 0.018, 0.24, 0.44, 0.1);
      } else if (name === 'pond_sorted') {
        if (t - st.lastSortT > 2.6) st.sortStreak = 0;
        st.lastSortT = t;
        var climb = [0, 1, 2, 4, 5, 7, 8, 9], m = sd(climb[Math.min(climb.length - 1, st.sortStreak++)]) + 12;
        hit('marimba', m, 0, 0.32, 0.56, panJ * 0.6);
        hit('kalimba', m, 0.012, 0.38, 0.32, -panJ * 0.6);
      } else if (name === 'pond_lost') {
        st.sortStreak = 0;
        hit('marimba', ct(1), 0, 0.22, 0.38, -0.08, { cutoff: 980 });
        hit('marimba', ct(0), 0.075, 0.28, 0.34, 0.08, { cutoff: 820 });
      } else if (name === 'pond_all') {
        for (var ai = 0; ai < 4; ai++) hit(ai < 2 ? 'marimba' : 'kalimba', ct(ai) + (ai >= 2 ? 12 : 0), ai * 0.075, 0.55, 0.56 - ai * 0.04, (ai - 1.5) * 0.2);
        hit('epiano', ct(0), 0.04, 0.85, 0.34, 0);
      } else if (name === 'pond_swim') {
        st.arriveIdx = 0;
        hit('pluck', ct(0), 0, 0.28, 0.40, -0.25);
        hit('pluck', ct(1), 0.08, 0.28, 0.42, 0);
        hit('pluck', ct(2), 0.16, 0.34, 0.44, 0.25);
      } else if (name === 'pond_arrive') {
        if (v >= 0.5) hit('kalimba', ct((st.arriveIdx++) % ch.t.length) + 12, 0, 0.24, 0.34, st.arriveIdx % 2 ? 0.26 : -0.26, { cutoff: 1700 });
        else hit('wood', sd(1), 0, 0.10, 0.24, panJ, { cutoff: 860 });
      } else if (name === 'pond_result') {
        var ratio = clamp(v, 0, 1);
        if (ratio >= 0.78) {
          hit('epiano', ct(0), 0, 0.9, 0.44, -0.2); hit('marimba', ct(1), 0.06, 0.6, 0.46, 0);
          hit('kalimba', ct(2) + 12, 0.14, 0.85, 0.46, 0.2); hit('kalimba', ct(0) + 12, 0.24, 0.95, 0.50, 0);
        } else if (ratio >= 0.45) {
          hit('epiano', ct(0), 0, 0.75, 0.40, -0.15); hit('marimba', ct(2), 0.08, 0.55, 0.42, 0.15);
        } else {
          hit('epiano', ct(2), 0, 0.65, 0.36, -0.15, { cutoff: 1100 }); hit('marimba', ct(0), 0.12, 0.65, 0.36, 0.15, { cutoff: 960 });
        }
      } else if (name === 'bm_buy') {
        if (t - st.lastBuyT > 1.55) st.buyStreak = 0;
        st.lastBuyT = t;
        var bm = sd((st.buyStreak++) % 10);
        hit('pluck', bm, 0, 0.19, 0.40, panJ * 0.5, { cutoff: 1750 });
        hit('epiano', bm, 0.008, 0.22, 0.22, -panJ * 0.4);
      } else if (name === 'bm_step') {
        hit('pluck', sd((st.stepN = ((st.stepN || 0) + 1) % 5)), 0, 0.07, 0.13 + 0.1 * clamp(v || 0, 0, 1), panJ * 0.5, { cutoff: 1300 + 900 * clamp(v || 0, 0, 1) });
      } else if (name === 'bm_cant') {
        hit('wood', root - 12, 0, 0.06, 0.38, 0, { cutoff: 560, attack: 0.007 });
      } else if (name === 'bm_unlock') {
        hit('epiano', ct(0), 0, 0.52, 0.38, -0.24);
        hit('epiano', ct(2), 0.075, 0.58, 0.40, 0.24);
        hit('kalimba', ct(3) + 12, 0.16, 0.72, 0.36, 0);
      } else if (name === 'bm_right') {
        var dg = ct((st.dings = (st.dings || 0) + 1) % ch.t.length) + 12;
        hit('kalimba', dg, 0, 0.55, 0.36, 0.15); hit('kalimba', dg + 12, 0.004, 0.40, 0.13, 0.15);
      } else if (name === 'bm_release' || name === 'bm_finish') {
        if (value && value >= 1) { st.version = Math.max(1, Math.round(value)); applyMusicTone(t); }
        hit('bass', root - 24 + ch.b, 0, 2.0, 0.44, 0);
        hit('pad', ct(0), 0.05, 2.1, 0.28, -0.28);
        hit('pad', ct(2), 0.10, 2.1, 0.25, 0.28);
        var relNotes = [ct(0), ct(1), ct(2), ct(3), ct(0) + 12];
        for (var ri = 0; ri < relNotes.length; ri++) hit(ri < 3 ? 'epiano' : 'kalimba', relNotes[ri], 0.04 + ri * 0.18, 1.5 - ri * 0.14, 0.32 + ri * 0.015, (ri - 2) * 0.16);
        if (musicBus.gain.setTargetAtTime && st.musicOn) {
          musicBus.gain.setValueAtTime(musicBus.gain.value, t);
          musicBus.gain.linearRampToValueAtTime(1.22, t + 0.85);
          musicBus.gain.linearRampToValueAtTime(1.0, t + 2.1);
        }
      } else if (name === 'show_in') { /* the hall: a low, sour chord for the rival */
        hit('bass', root - 27, 0, 2.2, 0.6, 0); hit('pad', root - 9, 0.02, 2.0, 0.34, -0.3); hit('pad', root - 6, 0.06, 2.0, 0.32, 0.3); hit('epiano', root - 3, 0.5, 0.9, 0.36, 0); hit('epiano', root - 6, 0.78, 1.3, 0.38, 0);
      } else if (name === 'show_beat') { hit('kick', 40, 0, 0.3, 0.5, 0); hit('bass', root - 24 + [0, 0, 3, -2][(st.beatN = (st.beatN || 0) + 1) % 4], 0, 0.3, 0.4, 0); if (value) hit('wood', 72, 0.25, 0.05, 0.2, 0.2);
      } else if (name === 'show_ask') { hit('marimba', ct(0), 0, 0.25, 0.34, -0.1); hit('marimba', ct(2), 0.09, 0.4, 0.38, 0.1);
      } else if (name === 'show_right') { hit('kalimba', sd(4) + 12, 0, 0.5, 0.42, -0.1); hit('kalimba', sd(6) + 12, 0.07, 0.5, 0.42, 0); hit('kalimba', sd(8) + 12, 0.14, 0.8, 0.46, 0.1); for (var c1 = 0; c1 < 7; c1++) hit('brush', 60, 0.16 + c1 * 0.045 + rng() * 0.02, 0.05, 0.22, (rng() - 0.5));
      } else if (name === 'show_wrong') { hit('epiano', root - 5, 0, 0.35, 0.42, 0); hit('epiano', root - 6, 0.16, 0.7, 0.44, 0); hit('bass', root - 30, 0.16, 0.7, 0.44, 0);
      } else if (name === 'show_trick') { for (var c2 = 0; c2 < 5; c2++) hit('pluck', root + 12 - c2 * 3, c2 * 0.06, 0.16, 0.4, (c2 - 2) * 0.2, { cutoff: 1900 });
      } else if (name === 'show_knock') { hit('wood', 58 + ((st.kn = (st.kn || 0) + 1) % 4) * 3, 0, 0.07, 0.5, panJ); hit('kalimba', sd(st.kn % 5) + 12, 0.02, 0.2, 0.26, panJ);
      } else if (name === 'show_win') { hit('bass', root - 24, 0, 2.4, 0.5, 0); var wn = [0, 2, 4, 7, 9, 11, 14]; for (var c3 = 0; c3 < wn.length; c3++) hit(c3 < 3 ? 'epiano' : 'kalimba', sd(wn[c3]), c3 * 0.1, 1.5 - c3 * 0.1, 0.4, (c3 - 3) * 0.14); hit('pad', root, 0.1, 2.4, 0.3, -0.3); hit('pad', root + 7, 0.1, 2.4, 0.28, 0.3); for (var c4 = 0; c4 < 22; c4++) hit('brush', 60, 0.3 + rng() * 1.5, 0.05, 0.2, rng() * 1.4 - 0.7);
      } else if (name === 'show_lose') { hit('epiano', root + 3, 0, 0.5, 0.36, 0); hit('epiano', root, 0.24, 0.5, 0.34, 0); hit('epiano', root - 4, 0.48, 0.6, 0.34, 0); hit('bass', root - 29, 0.72, 1.8, 0.46, 0); hit('pad', root - 9, 0.72, 1.8, 0.26, 0);
      } else if (name === 'dive_in') { for (var c5 = 0; c5 < 10; c5++) hit('kalimba', root + 19 - c5 * 3, c5 * 0.05, 0.3, 0.3 - c5 * 0.015, (c5 % 2 ? 1 : -1) * 0.25); hit('bass', root - 24, 0.3, 2.4, 0.5, 0); hit('pad', root - 12, 0.3, 3.2, 0.3, 0);
      } else if (name === 'dive_deep') { var dq = [[-12, -5, 3], [-14, -7, 2], [-17, -5, 0], [-12, -2, 5]][(st.dvN = (st.dvN || 0) + 1) % 4]; for (var c6 = 0; c6 < 3; c6++) hit('pad', root + dq[c6], c6 * 0.12, 5.5, 0.26, (c6 - 1) * 0.35); hit('bass', root - 24 + dq[0] + 12, 0, 4.5, 0.36, 0); hit('kalimba', root + dq[2] + 12, 1.4 + rng(), 1.6, 0.2, 0.4);
      } else if (name === 'dive_scan') { hit('kalimba', root + 24, 0, 0.5, 0.26, 0.1); hit('kalimba', root + 24, 0.22, 0.5, 0.12, -0.3);
      } else if (name === 'dive_find') { hit('pad', root, 0, 2.0, 0.3, 0); [0, 4, 7, 11, 14].forEach(function (k, i2) { hit('kalimba', root + k, i2 * 0.09, 1.2, 0.42, (i2 - 2) * 0.18); });
      } else if (name === 'dive_pearl') { hit('kalimba', sd(5 + (st.prl = ((st.prl || 0) + 1) % 5)) + 12, 0, 0.35, 0.36, panJ);
      } else if (name === 'dive_air') { hit('pluck', ct(1) + 12, 0, 0.12, 0.3, -0.1); hit('pluck', ct(3) + 12, 0.06, 0.2, 0.32, 0.1);
      } else if (name === 'dive_low') { hit('epiano', root + 12, 0, 0.16, 0.34, 0); hit('epiano', root + 11, 0.2, 0.3, 0.34, 0);
      } else if (name === 'dive_ouch') { hit('kick', 44, 0, 0.3, 0.55, 0); hit('epiano', root - 1, 0, 0.3, 0.36, 0); hit('epiano', root, 0.01, 0.3, 0.3, 0);
      } else if (name === 'dive_out') { for (var c7 = 0; c7 < 8; c7++) hit('kalimba', root - 2 + c7 * 3, c7 * 0.05, 0.3, 0.28, (c7 % 2 ? 1 : -1) * 0.2);
      } else if (name === 'event_in') { hit('bass', root - 24, 0, 2.6, 0.5, 0); for (var e1 = 0; e1 < 9; e1++) hit('kalimba', sd([0, 2, 4, 7, 9, 11, 14, 16, 18][e1]), e1 * 0.055, 0.9, 0.3 + e1 * 0.015, (e1 - 4) * 0.16); hit('pad', root, 0.35, 3, 0.32, -0.3); hit('pad', root + 7, 0.35, 3, 0.3, 0.3); for (var e2 = 0; e2 < 14; e2++) hit('brush', 60, 0.45 + rng() * 0.9, 0.05, 0.16, rng() * 1.4 - 0.7);
      } else if (name === 'event_out') { for (var e3 = 0; e3 < 6; e3++) hit('kalimba', sd(14 - e3 * 2), e3 * 0.09, 0.7, 0.3 - e3 * 0.03, (e3 - 2) * 0.16); hit('pad', root - 12, 0.1, 2, 0.2, 0);
      } else if (name === 'event_grab') { hit('kalimba', sd(7 + (st.evg = ((st.evg || 0) + 1) % 7)) + 12, 0, 0.45, 0.4, panJ); hit('pluck', ct(2) + 12, 0.03, 0.1, 0.22, panJ);
      } else if (name === 'lab_done') { hit('epiano', ct(0), 0, 0.6, 0.36, -0.2); hit('epiano', ct(1), 0.1, 0.6, 0.36, 0); hit('epiano', ct(2), 0.2, 0.7, 0.38, 0.2); hit('kalimba', ct(0) + 24, 0.34, 1.1, 0.34, 0);
      } else if (name === 'mail') { hit('wood', 70, 0, 0.05, 0.3, 0); hit('kalimba', ct(2) + 12, 0.05, 0.5, 0.34, -0.1); hit('kalimba', ct(1) + 12, 0.15, 0.7, 0.32, 0.1);
      } else if (name === 'medal') { hit('kalimba', root + 12, 0, 0.4, 0.4, -0.1); hit('kalimba', root + 19, 0.08, 0.4, 0.4, 0); hit('kalimba', root + 24, 0.16, 1.2, 0.44, 0.1);
      } else if (name === 'bm_gen') {
        st.version = 1; applyMusicTone(t);
        hit('bass', root - 24, 0, 2.2, 0.46, 0);
        hit('pad', root - 12, 0.04, 2.3, 0.28, -0.25);
        hit('pad', root - 5, 0.10, 2.3, 0.26, 0.25);
        hit('epiano', root + 7, 0.14, 1.4, 0.32, -0.18);
        hit('epiano', root + 4, 0.36, 1.3, 0.30, 0.18);
        hit('kalimba', root + 12, 0.62, 1.4, 0.34, 0);
      }
      return notes;
    }

    return {
      ctx: ctx, masterGain: master, musicBus: musicBus, sfxBus: sfxBus, state: st,
      startSong: startSong, stopSong: function () { st.playing = false; }, advance: advance, playSfx: playSfx,
      currentSong: currentSong, currentChord: currentChord,
      setProgress: function (p) { st.progress = clamp(p, 0, 1); },
      setDepth: function (d) { st.depth = clamp(d, 0, 1); if (d <= 0.31 && st.found) st.found = false; applyMusicTone(); },
      setFound: function (on) { if (on && currentSong().bed) { if (!bed) buildBed(); bedHome(ctx.currentTime + 0.01); } st.found = !!on; applyMusicTone(); },
      setVersion: function (v) { st.version = Math.max(1, Math.round(v || 1)); applyMusicTone(); },
      setMusicEnabled: function (on) {
        st.musicOn = !!on;
        if (musicBus.gain.setTargetAtTime) musicBus.gain.setTargetAtTime(st.musicOn ? 1 : 0, ctx.currentTime, 0.06);
        else musicBus.gain.value = st.musicOn ? 1 : 0;
      },
      setSfxEnabled: function (on) {
        st.sfxOn = !!on;
        if (sfxBus.gain.setTargetAtTime) sfxBus.gain.setTargetAtTime(st.sfxOn ? 1 : 0, ctx.currentTime, 0.03);
        else sfxBus.gain.value = st.sfxOn ? 1 : 0;
      }
    };
  }

  /* ===== PAGE RUNTIME CONTROLLER (lazy init: nothing built until turned on) ===== */
  var doc = root.document, enabled = false, savedOn = readBool(ENABLE_KEY, false);
  var musicOn = readBool(MUSIC_KEY, true), sfxOn = readBool(SFX_KEY, true);
  var engine = null, schedTimer = null, listeners = [], activeGame = 'pond', activeVer = 'A';
  var pendingState = { progress: 0.5, depth: 0.3, found: false, version: 1 };

  var MIN_GAP = {
    pond_grab: 80, pond_drag: 165, pond_release: 90, pond_bend: 120, pond_sorted: 120,
    pond_lost: 180, pond_all: 600, pond_swim: 400, pond_arrive: 80, pond_result: 600,
    dp_pull: 180, dp_launch: 180, dp_flight: 200, dp_throw: 200, dp_land: 120, dp_record: 200,
    dp_found: 800, dp_finish: 500, dp_race: 500, dp_race_step: 115,
    bm_buy: 75, bm_cant: 140, bm_unlock: 350, bm_right: 1300, bm_release: 800, bm_finish: 800, bm_gen: 800,
    show_in: 900, show_ask: 200, show_right: 200, show_wrong: 200, show_trick: 400, show_win: 900, show_lose: 900, show_knock: 65, show_beat: 120, dive_in: 900, dive_out: 600, dive_find: 600, dive_pearl: 65, dive_air: 120, dive_ouch: 300, dive_low: 500, dive_scan: 500, dive_deep: 2000, event_in: 900, event_out: 900, event_grab: 60, lab_done: 800, mail: 800, medal: 500
  };
  var PRIORITY = {
    dp_found: 100, bm_release: 100, bm_finish: 100, bm_gen: 100, pond_all: 95,
    pond_result: 90, dp_record: 85, bm_unlock: 82, dp_finish: 80, pond_swim: 75,
    dp_launch: 70, dp_land: 68, pond_bend: 65, pond_sorted: 60, bm_buy: 58,
    pond_lost: 55, dp_race: 52, pond_grab: 48, pond_release: 46, dp_flight: 44, dp_throw: 72,
    show_in: 99, show_win: 99, show_lose: 99, dive_find: 97, dive_in: 96, show_right: 94, show_wrong: 94, show_trick: 93, show_knock: 92, show_ask: 91, dive_out: 90, dive_ouch: 88, dive_low: 87, dive_pearl: 86, dive_air: 86, medal: 84, event_in: 98, event_out: 87, event_grab: 86, lab_done: 83, mail: 70, dive_scan: 20, show_beat: 15, dive_deep: 12,
    bm_cant: 40, pond_arrive: 35, dp_pull: 30, pond_drag: 25, dp_race_step: 22, bm_right: 10
  };
  var lastPlayed = {}, batch = [], batchTimer = null;

  function detectGame() {
    if (!doc || !doc.body) return 'pond';
    var dg = doc.body.dataset.game;
    if (dg && SONGS[dg]) return dg;
    var p = (root.location && root.location.pathname) ? root.location.pathname.toLowerCase() : '';
    if (p.indexOf('deepest') >= 0) return 'deepest';
    if (p.indexOf('modle') >= 0) return 'modle';
    if (p.indexOf('pond') >= 0) return 'pond';
    if (doc.getElementById('rel-btn')) return 'modle';
    if (doc.getElementById('verDist')) return 'deepest';
    return 'pond';
  }
  function notify() { for (var i = 0; i < listeners.length; i++) try { listeners[i](enabled, musicOn, sfxOn); } catch (e) {} }
  function fadeMaster(to, sec) {
    if (!engine) return;
    var g = engine.masterGain.gain, t = engine.ctx.currentTime;
    g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(to, t + sec);
  }
  function stopSched() { if (schedTimer) { clearInterval(schedTimer); schedTimer = null; } }
  function startSched() {
    stopSched();
    if (!engine || !enabled || (doc && doc.hidden)) return;
    engine.advance(engine.ctx.currentTime + 0.42);
    schedTimer = setInterval(function () { if (engine && enabled && (!doc || !doc.hidden)) engine.advance(engine.ctx.currentTime + 0.42); }, 120);
  }
  function ensureEngine() {
    if (engine) return engine;
    var AC = root.AudioContext || root.webkitAudioContext;
    if (!AC) return null;
    try { engine = createEngine(new AC({ latencyHint: 'interactive' }), { masterGain: 0 }); } catch (e) { return null; }
    engine.setMusicEnabled(musicOn); engine.setSfxEnabled(sfxOn);
    if (doc) {
      doc.addEventListener('visibilitychange', function () {
        if (!engine) return;
        if (doc.hidden) {
          stopSched(); engine.stopSong(); fadeMaster(0, 0.18);
          setTimeout(function () { if (doc.hidden && engine && engine.ctx.state === 'running') engine.ctx.suspend().catch(function () {}); }, 260);
        } else if (enabled) {
          engine.ctx.resume().then(function () {
            if (!enabled || doc.hidden) return;
            engine.startSong(activeGame, activeVer, engine.ctx.currentTime + 0.06, pendingState);
            fadeMaster(1, 0.45); startSched();
          }).catch(function () {});
        }
      });
    }
    return engine;
  }
  function flushBatch() {
    batchTimer = null;
    if (!batch.length || !enabled || !engine || !sfxOn || (doc && doc.hidden)) { batch = []; return; }
    var now = performance.now(), best = null, bestPri = -1;
    for (var i = 0; i < batch.length; i++) {
      var item = batch[i], gap = Math.max(65, MIN_GAP[item.name] || 65);
      if (lastPlayed[item.name] && now - lastPlayed[item.name] < gap) continue;
      var pri = PRIORITY[item.name] || 50;
      if (pri > bestPri) { bestPri = pri; best = item; }
    }
    batch = [];
    if (!best) return;
    lastPlayed[best.name] = now;
    if (engine.ctx.state === 'suspended') engine.ctx.resume().catch(function () {});
    engine.playSfx(best.name, best.value);
  }
  /* Modle: from version 8 on the second song plays, unless a song was picked by hand */
  function lateSong() {
    if (activeGame !== 'modle' || readStr(VER_KEY + ':modle', '')) return;
    var want = pendingState.version >= 8 ? 'B' : 'A'; if (want === activeVer) return; activeVer = want;
    if (engine && enabled && (!doc || !doc.hidden)) engine.startSong(activeGame, activeVer, engine.ctx.currentTime + 1.2, pendingState);
  }
  function handleEvent(name, value) {
    if (name === 'depth') {
      pendingState.depth = clamp(value, 0, 1);
      if (pendingState.depth <= 0.31) pendingState.found = false;
      if (engine) engine.setDepth(pendingState.depth);
      return;
    }
    if (name === 'pond_progress') { pendingState.progress = clamp(value, 0, 1); if (engine) engine.setProgress(pendingState.progress); return; }
    if (name === 'bm_version') { pendingState.version = Math.max(1, Math.round(value || 1)); if (engine) engine.setVersion(pendingState.version); lateSong(); return; }
    if (name === 'dp_found') { pendingState.found = true; if (engine) engine.setFound(true); }
    if ((name === 'bm_release' || name === 'bm_finish') && value && value >= 1) { pendingState.version = Math.max(1, Math.round(value)); if (engine) engine.setVersion(pendingState.version); lateSong(); }
    if (name === 'bm_gen') { pendingState.version = 1; if (engine) engine.setVersion(1); lateSong(); }
    if (!enabled || !engine || !sfxOn || (doc && doc.hidden)) return;
    if (name === 'dp_flight') {
      var nowF = performance.now();
      if (!lastPlayed.dp_flight || nowF - lastPlayed.dp_flight >= 180) { lastPlayed.dp_flight = nowF; engine.playSfx('dp_flight', value); }
      return;
    }
    batch.push({ name: name, value: value });
    if (!batchTimer) batchTimer = setTimeout(flushBatch, 10);
  }

  function buildSwitches() {
    var wrap = doc.createElement('span');
    wrap.className = 'gm-switches';
    wrap.style.cssText = 'display:inline-flex;align-items:center;gap:10px;flex-wrap:wrap';
    var lbl = doc.createElement('span'); lbl.textContent = 'Sound:'; lbl.style.cssText = 'opacity:.85'; wrap.appendChild(lbl);
    function makeSwitch(label, get, set) {
      var btn = doc.createElement('button');
      btn.type = 'button'; btn.className = 'gm-sw';
      btn.style.cssText = 'min-height:36px;padding:0 11px;border-radius:999px;border:1px solid currentColor;font:600 13.5px/1 inherit;cursor:pointer;background:transparent';
      function sync() {
        var on = get();
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        btn.textContent = label + ': ' + (on ? 'On' : 'Off');
        btn.style.opacity = on ? '1' : '0.52';
      }
      btn.onclick = function () { set(!get()); sync(); };
      sync(); listeners.push(sync); return btn;
    }
    wrap.appendChild(makeSwitch('Music', function () { return musicOn; }, function (v) { GameMusic.setMusic(v); }));
    wrap.appendChild(makeSwitch('Effects', function () { return sfxOn; }, function (v) { GameMusic.setEffects(v); }));
    return wrap;
  }

  function mountUI() {
    if (!doc || !doc.body || doc.body.dataset.noSoundUi === '1') return;
    activeGame = detectGame();
    activeVer = readStr(VER_KEY + ':' + activeGame, DEFAULT_VER[activeGame] || 'A');
    if (!SONGS[activeGame][activeVer]) activeVer = DEFAULT_VER[activeGame] || 'A';

    var help = doc.getElementById('helpBtn') || doc.getElementById('btn-about');
    if (help && !doc.getElementById('soundBtn')) {
      var b = doc.createElement('button'); b.type = 'button'; b.className = help.className; b.id = 'soundBtn';
      function draw(on) {
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
        b.setAttribute('aria-label', on ? 'Turn sound off' : 'Turn sound on');
        b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5Z"/>' +
          (on ? '<path d="M15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>' : '<path d="m16 9.5 5 5m0-5-5 5"/>') + '</svg>';
      }
      draw(enabled); help.before(b); listeners.push(draw);
      b.onclick = function () { GameMusic.toggle(); };
      if (savedOn) {
        var arm = function (e) {
          removeEventListener('pointerup', arm, true); removeEventListener('keydown', arm, true);
          if (!enabled && !b.contains(e.target)) GameMusic.on();
        };
        addEventListener('pointerup', arm, true); addEventListener('keydown', arm, true);
      }
    }
    var helpDlg = doc.getElementById('helpDlg');
    if (helpDlg && !helpDlg.querySelector('.gm-switches')) {
      var row = doc.createElement('p'); row.className = 'dlg-alt'; row.appendChild(buildSwitches()); helpDlg.appendChild(row);
    }
    addEventListener('gamesound', function (e) { if (e && e.detail && e.detail.name) handleEvent(e.detail.name, e.detail.value); });
  }

  var GameMusic = {
    isOn: function () { return enabled; },
    isMusicOn: function () { return musicOn; },
    isEffectsOn: function () { return sfxOn; },
    wasEnabled: function () { return savedOn; },
    getGame: function () { return activeGame; },
    getVersion: function () { return activeVer; },
    on: function (game, ver) {
      if (game && SONGS[game]) activeGame = game;
      if (ver && SONGS[activeGame][ver]) activeVer = ver;
      if (!ensureEngine()) return false;
      enabled = savedOn = true; writeBool(ENABLE_KEY, true);
      if (engine.ctx.state !== 'running') engine.ctx.resume().catch(function () {});
      engine.setMusicEnabled(musicOn); engine.setSfxEnabled(sfxOn);
      engine.startSong(activeGame, activeVer, engine.ctx.currentTime + 0.05, pendingState);
      fadeMaster(1, 0.38); startSched(); notify(); return true;
    },
    off: function () {
      enabled = savedOn = false; writeBool(ENABLE_KEY, false); stopSched();
      if (engine) {
        engine.stopSong(); fadeMaster(0, 0.32);
        setTimeout(function () { if (!enabled && engine && engine.ctx.state === 'running') engine.ctx.suspend().catch(function () {}); }, 420);
      }
      notify(); return false;
    },
    toggle: function () { return enabled ? this.off() : this.on(); },
    setMusic: function (on) { musicOn = !!on; writeBool(MUSIC_KEY, musicOn); if (engine) engine.setMusicEnabled(musicOn); notify(); },
    setEffects: function (on) { sfxOn = !!on; writeBool(SFX_KEY, sfxOn); if (engine) engine.setSfxEnabled(sfxOn); notify(); },
    setSong: function (game, ver, initState) {
      if (game && SONGS[game]) activeGame = game;
      if (ver && SONGS[activeGame][ver]) { activeVer = ver; writeStr(VER_KEY + ':' + activeGame, activeVer); }
      if (initState) {
        if (initState.progress !== undefined) pendingState.progress = clamp(initState.progress, 0, 1);
        if (initState.depth !== undefined) pendingState.depth = clamp(initState.depth, 0, 1);
        if (initState.found !== undefined) pendingState.found = !!initState.found;
        if (initState.version !== undefined) pendingState.version = Math.max(1, initState.version | 0);
      }
      if (enabled && engine) {
        stopSched(); engine.stopSong();
        engine.startSong(activeGame, activeVer, engine.ctx.currentTime + 0.05, pendingState);
        startSched();
      }
      notify();
    },
    play: function (name, value) { handleEvent(name, value); },
    mountSwitches: function (el) { if (!doc || !el) return null; var sw = buildSwitches(); el.appendChild(sw); return sw; },
    onChange: function (fn) { if (typeof fn === 'function') listeners.push(fn); },
    _SONGS: SONGS, _DEFAULT_VER: DEFAULT_VER, _barEvents: barEvents, _layerGain: layerGain, _createEngine: createEngine,
    _auditSong: function (game, ver, state) {
      if (SONGS[game][ver].bed) return { game: game, ver: ver, title: SONGS[game][ver].title, bed: true };
      var song = SONGS[game][ver], barSec = (60 / song.bpm) * 4, totalSec = barSec * song.chords.length;
      var scaleSet = {}, totalNotes = 0, outOfScale = 0, strongBeatNonChord = 0, layerBars = {};
      for (var s = 0; s < song.scale.length; s++) scaleSet[((song.root + song.scale[s]) % 12 + 12) % 12] = 1;
      for (var b = 0; b < song.chords.length; b++) {
        var ch = song.chords[b], chSet = {};
        chSet[((song.root + ch.b) % 12 + 12) % 12] = 1;
        for (var k = 0; k < ch.t.length; k++) chSet[((song.root + ch.t[k]) % 12 + 12) % 12] = 1;
        var evs = barEvents(song, b, state || { progress: 1, depth: 0.3, version: 6 }), seenLayer = {};
        for (var i = 0; i < evs.length; i++) {
          var e = evs[i]; seenLayer[e.layer] = 1;
          if (e.inst === 'kick' || e.inst === 'wood' || e.inst === 'brush') continue;
          totalNotes++;
          var pc = ((e.midi % 12) + 12) % 12;
          if (!scaleSet[pc]) outOfScale++;
          if (e.step === 0 && !chSet[pc]) strongBeatNonChord++;
        }
        for (var l in seenLayer) layerBars[l] = (layerBars[l] || 0) + 1;
      }
      var layerFrac = {};
      for (var ll in layerBars) layerFrac[ll] = +(layerBars[ll] / song.chords.length).toFixed(3);
      return { game: game, ver: ver, title: song.title, bars: song.chords.length, durationSec: +totalSec.toFixed(2), totalNotes: totalNotes, outOfScale: outOfScale, strongBeatNonChord: strongBeatNonChord, layerActivity: layerFrac };
    }
  };

  root.GameMusic = GameMusic;
  if (typeof module !== 'undefined' && module.exports) module.exports = GameMusic;
  if (doc) {
    if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', mountUI);
    else mountUI();
  }
})(typeof window !== 'undefined' ? window : globalThis);
