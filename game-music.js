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
  var MIN_D = {
    Dm9:    { n: 'Dm9',    b: 0,  t: [-5, -2, 0, 2, 3] },
    C6D:    { n: 'C6/D',   b: 0,  t: [-5, -2, 2, 5] },
    C6:     { n: 'C6',     b: 10, t: [-5, -2, 2, 5] },
    Bbmaj7: { n: 'Bbmaj7', b: 8,  t: [-9, -5, -4, 0] },
    Gm9:    { n: 'Gm9',    b: 5,  t: [-7, -5, -4, 0] },
    A7sus:  { n: 'A7sus4', b: 7,  t: [-7, -5, 0, 2] },
    Am7:    { n: 'Am7',    b: 7,  t: [-5, -2, 2, 5] },
    Fmaj7:  { n: 'Fmaj7',  b: 3,  t: [-9, -5, -2, 2] }
  };
  var MIN_E = {
    Em9:    { n: 'Em9',    b: 0,  t: [-5, -2, 2, 3] },
    Em9b:   { n: 'Em9',    b: 0,  t: [-5, 0, 2, 3] },
    Cmaj7:  { n: 'Cmaj7',  b: 8,  t: [-9, -5, -2, 0] },
    Bm7:    { n: 'Bm7',    b: 7,  t: [-5, -2, 2, 5] },
    Am9:    { n: 'Am9',    b: 5,  t: [-7, -4, 0, 2] },
    D6:     { n: 'D6',     b: 10, t: [-7, -5, -2, 2] },
    D9sus:  { n: 'D9sus4', b: 10, t: [-7, -2, 0, 2] },
    B7sus:  { n: 'B7sus4', b: 7,  t: [-5, -2, 0, 2] }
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

    deepest: {
      A: {
        title: 'Bathysphere Pulse',
        desc: 'D minor, 64 bpm — slow felt pulse, deep bass, sparse sonar Rhodes',
        key: 'D minor', root: 62, scale: [0, 2, 3, 5, 7, 8, 10],
        resolvedChord: { n: 'Dmaj9#11', b: 0, t: [0, 4, 6, 7, 11, 14] },
        bpm: 64, gain: 0.56, reverb: 0.34, style: 'deepA',
        /* 18 bars @ 64 bpm = 67.50 s */
        chords: expandChords(MIN_D, [
          'Dm9','Dm9','C6D','Bbmaj7','Gm9','A7sus',
          'Bbmaj7','C6','Am7','Dm9','Gm9','A7sus',
          'Dm9','Fmaj7','Bbmaj7','Gm9','C6','Dm9'
        ]),
        melody: [
          [[0,4,6,.65],[10,2,5,.55]],
          [[2,1,6,.58]],
          [[0,4,4,.62],[6,6,6,.6]],
          [[0,2,8,.62],[12,1,4,.52]],
          [[0,3,6,.6],[8,2,6,.56]],
          null,
          [[0,5,6,.64],[10,4,5,.56]],
          [[2,4,6,.6],[10,2,5,.54]],
          [[0,4,8,.62]],
          [[0,2,6,.6],[8,1,6,.55]],
          [[0,3,6,.6],[10,0,5,.54]],
          null,
          [[0,4,6,.66],[10,2,5,.58]],
          [[2,1,6,.58],[10,4,5,.6]],
          [[0,2,8,.6]],
          [[0,3,5,.58],[8,1,6,.54]],
          [[0,4,6,.6],[10,2,5,.54]],
          [[0,0,10,.62]]
        ]
      },
      B: {
        title: 'Trench Drift',
        desc: 'E minor, 60 bpm — wide dark electric piano, muted plucked bass, distant echoes',
        key: 'E minor', root: 64, scale: [0, 2, 3, 5, 7, 8, 10],
        resolvedChord: { n: 'Emaj9', b: 0, t: [-5, 0, 2, 4, 7, 11] },
        bpm: 60, gain: 0.54, reverb: 0.36, style: 'deepB',
        /* 16 bars @ 60 bpm = 64.00 s */
        chords: expandChords(MIN_E, [
          'Em9','Em9b','Cmaj7','Bm7','Am9','Em9','D6','B7sus',
          'Cmaj7','Am9','D9sus','B7sus',
          'Em9','Cmaj7','D9sus','Em9b'
        ]),
        melody: [
          [[0,2,6,.62],[8,4,6,.6]],
          null,
          [[0,4,6,.62],[10,2,5,.56]],
          [[0,1,8,.58]],
          [[0,3,6,.6],[8,2,6,.56]],
          [[2,0,8,.58]],
          [[0,4,5,.6],[8,1,6,.54]],
          null,
          [[0,5,6,.62],[10,4,5,.58]],
          [[0,3,6,.6],[8,0,6,.55]],
          [[2,1,6,.58],[10,2,5,.56]],
          null,
          [[0,2,6,.64],[8,4,6,.62]],
          [[0,5,6,.6],[10,4,5,.55]],
          [[0,1,6,.58],[8,2,6,.56]],
          [[0,0,10,.6]]
        ]
      }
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
    } else if (st === 'deepA' || st === 'deepB') {
      var depth = state ? clamp(state.depth || 0, 0, 1) : 0.3;
      var octDrop = depth > 0.66 ? -12 : 0;
      var resolved = state && state.found;
      var activeCh = resolved ? song.resolvedChord : ch;
      function act(k) { return root + chordSemi(activeCh, k); }
      if (st === 'deepA') {
        evs.push({ step: 0, layer: 0, inst: 'kick', midi: 38 - Math.round(depth * 4), dur: 3, vel: 0.48 + depth * 0.14, pan: 0 });
        if (!resolved) evs.push({ step: 10, layer: 0, inst: 'kick', midi: 36 - Math.round(depth * 4), dur: 2.5, vel: 0.26 + depth * 0.1, pan: 0 });
        evs.push({ step: 0, layer: 0, inst: 'bass', midi: root - 24 + activeCh.b, dur: 14, vel: 0.78 + depth * 0.12, pan: 0 });
        if (barIdx % 2 === 0 || resolved) {
          evs.push({ step: 0, layer: 1, inst: 'pad', midi: act(0) - (depth > 0.55 && !resolved ? 12 : 0), dur: 16, vel: 0.30, pan: -0.26 });
          evs.push({ step: 0, layer: 1, inst: 'pad', midi: act(2), dur: 16, vel: 0.26, pan: 0.26 });
          if (resolved) evs.push({ step: 0, layer: 1, inst: 'pad', midi: act(4), dur: 16, vel: 0.24, pan: 0 });
        }
        if (resolved) {
          evs.push({ step: 0, layer: 2, inst: 'epiano', midi: act(1), dur: 14, vel: 0.34, pan: -0.2 });
          evs.push({ step: 4, layer: 2, inst: 'kalimba', midi: act(3), dur: 8, vel: 0.32, pan: 0.25 });
          evs.push({ step: 10, layer: 2, inst: 'epiano', midi: act(5), dur: 8, vel: 0.28, pan: -0.15 });
        } else if (mel) {
          for (i = 0; i < mel.length; i++) { n = mel[i]; evs.push({ step: n[0], layer: 2, inst: i % 2 === 0 ? 'epiano' : 'kalimba', midi: sd(n[1]) + octDrop, dur: Math.max(4, n[2]), vel: n[3] * 0.60, pan: i % 2 ? 0.30 : -0.30 }); }
        }
        if (!resolved && barIdx % 3 === 1) evs.push({ step: 12, layer: 1, inst: 'pluck', midi: act(3) + octDrop, dur: 5, vel: 0.32, pan: 0.34 });
      } else {
        evs.push({ step: 0, layer: 0, inst: 'bass', midi: root - 24 + activeCh.b, dur: 10, vel: 0.76 + depth * 0.12, pan: 0 });
        evs.push({ step: 8, layer: 0, inst: 'bass', midi: root - 24 + activeCh.b, dur: 7, vel: 0.54, pan: 0 });
        evs.push({ step: 0, layer: 0, inst: 'kick', midi: 40 - Math.round(depth * 4), dur: 2.5, vel: 0.42 + depth * 0.12, pan: 0 });
        evs.push({ step: 0, layer: 1, inst: 'epiano', midi: act(0), dur: 14, vel: 0.32, pan: -0.32 });
        evs.push({ step: 2, layer: 1, inst: 'epiano', midi: act(2), dur: 13, vel: 0.28, pan: 0.32 });
        if (barIdx % 2 === 0 || resolved) {
          evs.push({ step: 0, layer: 1, inst: 'pad', midi: act(1), dur: 16, vel: 0.26, pan: 0 });
          if (resolved) evs.push({ step: 4, layer: 1, inst: 'epiano', midi: act(4), dur: 12, vel: 0.28, pan: 0.18 });
        }
        if (resolved) {
          evs.push({ step: 6, layer: 2, inst: 'kalimba', midi: act(3), dur: 9, vel: 0.30, pan: -0.25 });
          evs.push({ step: 12, layer: 2, inst: 'marimba', midi: act(5), dur: 6, vel: 0.26, pan: 0.25 });
        } else if (mel) {
          for (i = 0; i < mel.length; i++) { n = mel[i]; evs.push({ step: n[0], layer: 2, inst: 'marimba', midi: sd(n[1]) + octDrop, dur: Math.max(4, n[2]), vel: n[3] * 0.58, pan: i % 2 ? -0.28 : 0.28 }); }
        }
      }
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

    var st = {
      game: 'pond', ver: 'A', progress: 0.5, depth: 0.3, found: false, version: 1,
      barIdx: 0, nextBarTime: 0, playing: false, musicOn: true, sfxOn: true,
      sortStreak: 0, lastSortT: -10, buyStreak: 0, lastBuyT: -10, arriveIdx: 0, flightGain: null
    };
    function currentSong() { var g = SONGS[st.game] || SONGS.pond; return g[st.ver] || g.A; }
    function currentChord() {
      var song = currentSong();
      if (st.game === 'deepest' && st.found && song.resolvedChord) return song.resolvedChord;
      var idx = st.barIdx > 0 ? (st.barIdx - 1) % song.chords.length : 0;
      return song.chords[idx];
    }
    function applyMusicTone(t) {
      t = t !== undefined ? t : ctx.currentTime;
      var song = currentSong(), cut = 3800;
      if (st.game === 'deepest') cut = st.found ? 3400 : (2300 * Math.pow(0.28, clamp(st.depth, 0, 1)));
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
      var song = currentSong(), barSec = (60 / song.bpm) * 4;
      while (st.nextBarTime < horizon) { scheduleBar(st.barIdx, st.nextBarTime); st.barIdx++; st.nextBarTime += barSec; }
    }
    function startSong(game, ver, t0, initState) {
      if (game && SONGS[game]) st.game = game;
      if (ver && SONGS[st.game][ver]) st.ver = ver;
      if (initState) {
        if (initState.progress !== undefined) st.progress = clamp(initState.progress, 0, 1);
        if (initState.depth !== undefined) st.depth = clamp(initState.depth, 0, 1);
        if (initState.found !== undefined) st.found = !!initState.found;
        if (initState.version !== undefined) st.version = Math.max(1, initState.version | 0);
      }
      st.barIdx = 0; st.nextBarTime = t0 !== undefined ? t0 : ctx.currentTime + 0.05; st.playing = true;
      applyMusicTone(st.nextBarTime);
    }

    /* ===== CHORD-LOCKED PHYSICAL SOUND EFFECTS ===== */
    function playSfx(name, value, at) {
      var t = at !== undefined ? at : ctx.currentTime + 0.006, v = value !== undefined ? +value : 0.5;
      if (isNaN(v)) v = 0.5;
      var song = currentSong(), ch = currentChord(), root = song.root, sc = song.scale;
      var varV = opts.deterministic ? 1 : (0.93 + rng() * 0.14), panJ = opts.deterministic ? 0 : (rng() - 0.5) * 0.24, notes = [];
      function hit(inst, midi, dt, dur, vel, pan, extra) {
        notes.push(midi);
        playVoice(sfxBus, inst, midi, t + dt, dur, vel * varV, pan !== undefined ? pan : panJ, extra);
      }
      function ct(k) { return root + chordSemi(ch, k); }
      function sd(d) { return root + deg2semi(sc, d); }

      if ((name === 'dp_land' || name === 'dp_record' || name === 'dp_found' || name === 'dp_finish') && st.flightGain) {
        try {
          st.flightGain.gain.cancelScheduledValues(t);
          st.flightGain.gain.setValueAtTime(Math.max(0.0001, st.flightGain.gain.value), t);
          st.flightGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
        } catch (e) {}
        st.flightGain = null;
      }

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
      } else if (name === 'dp_pull') {
        var pIdx = Math.min(4, Math.floor(clamp(v, 0, 1) * 4.2));
        hit('pluck', ct(pIdx), 0, 0.13, 0.30 + clamp(v, 0, 1) * 0.14, panJ * 0.5, { cutoff: 1050 + clamp(v, 0, 1) * 650, attack: 0.008 });
      } else if (name === 'dp_launch') {
        hit('kick', root - 24 + ch.b, 0, 0.22, 0.44, 0);
        hit('epiano', ct(0), 0.01, 0.26, 0.38, 0, { glideTo: ct(2), attack: 0.014, cutoff: 1200 });
      } else if (name === 'dp_flight') {
        var fDur = clamp(v > 0.15 ? v : 0.55, 0.25, 1.25);
        var fo = ctx.createOscillator(), ff = ctx.createBiquadFilter(), fg = ctx.createGain();
        fo.setPeriodicWave(WAVES.pad);
        fo.frequency.setValueAtTime(m2f(ct(2)), t); fo.frequency.exponentialRampToValueAtTime(m2f(ct(0)), t + fDur);
        ff.type = 'lowpass'; ff.frequency.setValueAtTime(1050, t); ff.frequency.exponentialRampToValueAtTime(480, t + fDur);
        fg.gain.setValueAtTime(0.0001, t); fg.gain.linearRampToValueAtTime(0.032, t + Math.min(0.09, fDur * 0.28));
        fg.gain.exponentialRampToValueAtTime(0.0001, t + fDur);
        fo.connect(ff); ff.connect(fg); fg.connect(sfxBus); fo.start(t); fo.stop(t + fDur + 0.04);
        st.flightGain = fg; notes.push(ct(2), ct(0));
      } else if (name === 'dp_land') {
        var d = clamp(v, 0, 1), octOff = d > 0.66 ? -12 : d > 0.33 ? -5 : 0;
        var landMidi = (d > 0.5 ? ct(0) : ct(2)) + octOff, lCut = 1550 - d * 950;
        hit('kick', root - 24 + ch.b, 0, 0.22, 0.42, 0);
        hit('marimba', landMidi, 0.01, 0.42, 0.50, panJ * 0.4, { cutoff: lCut });
        hit('epiano', ct(0) - 12, 0.018, 0.48, 0.30, 0, { cutoff: lCut });
      } else if (name === 'dp_record') {
        var rd = clamp(v, 0, 1), rCut = 1750 - rd * 650;
        hit('kick', root - 24 + ch.b, 0, 0.24, 0.42, 0);
        hit('epiano', ct(0) - (rd > 0.6 ? 12 : 0), 0.01, 0.65, 0.46, -0.14, { cutoff: rCut });
        hit('kalimba', ct(2), 0.085, 0.72, 0.46, 0.16, { cutoff: rCut + 350 });
        hit('kalimba', ct(0) + 12, 0.18, 0.85, 0.42, 0, { cutoff: rCut + 450 });
      } else if (name === 'dp_found') {
        st.found = true; applyMusicTone(t);
        var rch = song.resolvedChord || ch, rtones = rch.t;
        hit('bass', root - 24 + rch.b, 0, 2.2, 0.50, 0);
        for (var fi = 0; fi < Math.min(5, rtones.length); fi++) hit(fi < 3 ? 'epiano' : 'kalimba', root + rtones[fi], 0.04 + fi * 0.11, 2.0 - fi * 0.15, 0.35 - fi * 0.025, (fi - 2) * 0.18, { attack: 0.025 });
        hit('pad', root + rtones[0], 0.08, 2.4, 0.28, -0.25);
        hit('pad', root + rtones[Math.min(3, rtones.length - 1)], 0.12, 2.4, 0.25, 0.25);
      } else if (name === 'dp_finish') {
        hit('epiano', ct(2), 0, 0.65, 0.38, -0.14, { cutoff: 1200 });
        hit('epiano', ct(0), 0.14, 0.85, 0.40, 0.14, { cutoff: 1050 });
      } else if (name === 'dp_race') {
        hit('marimba', ct(0), 0, 0.22, 0.38, -0.18);
        hit('marimba', ct(2), 0.09, 0.28, 0.42, 0.18);
      } else if (name === 'dp_race_step') {
        var isMom = v >= 0.5;
        hit(isMom ? 'kalimba' : 'wood', isMom ? ct(2) : ct(1), 0, 0.12, 0.36, isMom ? 0.28 : -0.28, { cutoff: 1450, attack: 0.007 });
      } else if (name === 'bm_buy') {
        if (t - st.lastBuyT > 1.55) st.buyStreak = 0;
        st.lastBuyT = t;
        var bm = sd((st.buyStreak++) % 10);
        hit('pluck', bm, 0, 0.19, 0.40, panJ * 0.5, { cutoff: 1750 });
        hit('epiano', bm, 0.008, 0.22, 0.22, -panJ * 0.4);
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
      setFound: function (on) { st.found = !!on; applyMusicTone(); },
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
    dp_pull: 180, dp_launch: 180, dp_flight: 200, dp_land: 120, dp_record: 200,
    dp_found: 800, dp_finish: 500, dp_race: 500, dp_race_step: 115,
    bm_buy: 75, bm_cant: 140, bm_unlock: 350, bm_right: 1300, bm_release: 800, bm_finish: 800, bm_gen: 800
  };
  var PRIORITY = {
    dp_found: 100, bm_release: 100, bm_finish: 100, bm_gen: 100, pond_all: 95,
    pond_result: 90, dp_record: 85, bm_unlock: 82, dp_finish: 80, pond_swim: 75,
    dp_launch: 70, dp_land: 68, pond_bend: 65, pond_sorted: 60, bm_buy: 58,
    pond_lost: 55, dp_race: 52, pond_grab: 48, pond_release: 46, dp_flight: 44,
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
    engine = createEngine(new AC({ latencyHint: 'interactive' }), { masterGain: 0 });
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
  function handleEvent(name, value) {
    if (name === 'depth') {
      pendingState.depth = clamp(value, 0, 1);
      if (pendingState.depth <= 0.31) pendingState.found = false;
      if (engine) engine.setDepth(pendingState.depth);
      return;
    }
    if (name === 'pond_progress') { pendingState.progress = clamp(value, 0, 1); if (engine) engine.setProgress(pendingState.progress); return; }
    if (name === 'bm_version') { pendingState.version = Math.max(1, Math.round(value || 1)); if (engine) engine.setVersion(pendingState.version); return; }
    if (name === 'dp_found') { pendingState.found = true; if (engine) engine.setFound(true); }
    if ((name === 'bm_release' || name === 'bm_finish') && value && value >= 1) { pendingState.version = Math.max(1, Math.round(value)); if (engine) engine.setVersion(pendingState.version); }
    if (name === 'bm_gen') { pendingState.version = 1; if (engine) engine.setVersion(1); }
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
