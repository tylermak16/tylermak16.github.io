/* Water, glass, stone, air and wood, built from physical models. No sound files. */
(function (root) {
  'use strict';
  var KEY = 'ocean_sound_enabled';
  var PLACES = { space: 1, surface: 1, deep: 1, underground: 1 };
  /* Default takes switched on for the site (1, 2, or 3; 0 = round 2). Change either number to switch. */
  var TAKES = { space: 1, shrimp: 1 };
  /* Quiet: no water noise underneath, only single sounds with silence between them. Higher spacing = rarer. BED: 1 brings the noise back. */
  var BED = 0, SPACING = { surface: 2.6, deep: 2.2, space: 2.4, underground: 3 };
  function clamp(v, a, b) { v = +v; return isNaN(v) ? a : v < a ? a : v > b ? b : v; }

  /* Everything that makes samples. Self-contained, so the same code runs in a worker (no jank) or on the page. */
  function DSP(SR, rng, takes) {
    takes = takes || { space: 1, shrimp: 1 };
    var PI = Math.PI, exp = Math.exp, pow = Math.pow, sin = Math.sin, min = Math.min, max = Math.max;
    function R(a, b) { return a + rng() * (b - a); }
    function LR(a, b) { return a * pow(b / a, rng()); }
    function G() { return (rng() + rng() + rng() + rng() - 2) * 1.7; }
    function X(m) { return -Math.log(1 - rng() * 0.9999) * m; }
    function PW(a, b, k) { var e = 1 - k, l = pow(a, e); return pow(l + rng() * (pow(b, e) - l), 1 / e); }
    function buf(s) { var n = Math.ceil(s * SR); return { L: new Float32Array(n), R: new Float32Array(n), n: n }; }
    function hump(t, a, d) { return t < a ? 0.5 - 0.5 * Math.cos(PI * t / a) : exp(-(t - a) / d); }

    /* One decaying resonance, placed left-right by level and by arrival time. */
    function ring(o, t, f, d, a, p, sg, at) {
      if (f > 9000 || a < 1e-5) return;
      p = max(-1, min(1, p || 0)); at = at || 0.0008; sg = sg || 0;
      var s = Math.floor(t * SR), n = min(Math.floor((6.2 / d + at) * SR), o.n - s - 24), an = at * SR | 0;
      if (n < 8 || s < 0) return;
      var gl = Math.cos((p + 1) * PI / 4) * a, gr = sin((p + 1) * PI / 4) * a, il = p > 0 ? p * 0.0004 * SR | 0 : 0, ir = p < 0 ? -p * 0.0004 * SR | 0 : 0;
      var k = exp(-d / SR), e = 1, ph = 0, w = 2 * PI * f / SR, dw = w * sg / SR, wm = w * 1.5, v, i, L = o.L, Q = o.R, fo = n * 0.8 | 0;
      for (i = 0; i < n; i++) {
        v = sin(ph) * e; ph += w; if (w < wm) w += dw; e *= k;
        if (i < an) v *= 0.5 - 0.5 * Math.cos(PI * i / an); else if (i > fo) v *= (n - i) / (n - fo);
        L[s + i + il] += v * gl; Q[s + i + ir] += v * gr;
      }
    }
    /* An air bubble of radius r (metres). */
    function bub(o, t, r, a, p, xi) {
      var d = 0.13 / r + 0.0072 * pow(r, -1.5);
      ring(o, t, 3.26 / r, d, a, p, (xi === undefined ? R(0, 0.12) : xi) * d, min(0.005, 0.5 * r));
    }
    /* Moving water or air: noise with a natural -6 dB/octave slope, moving edges and a flutter. */
    function noise(o, t, dur, env, fl, fh, a, corr, pan, turb) {
      var s = Math.floor(t * SR), n = min(Math.floor(dur * SR), o.n - s), B = 32, i, j, q, g = 0, g1, gs, x;
      var c = Math.sqrt(corr === undefined ? 0.3 : corr), u = Math.sqrt(1 - c * c), kl, kh, a1 = 0, a2 = 0, b1 = 0, b2 = 0, a0 = 0, b0 = 0, k0, m, w = 0, tw = 0, tn = 0, gl = 1, gr = 1, p;
      function v(f, t) { return typeof f === 'function' ? f(t) : f; }
      for (i = 0; i < n; i += B) {
        x = i / SR;
        if (--tn < 0) { tn = R(25, 130) * SR / 32000; tw = R(-1, 1); }
        w += (tw - w) * 0.03;
        g1 = v(env, x) * a * (1 + (turb || 0) * w) * min(1, (n - i) / (0.02 * SR)); gs = (g1 - g) / B;
        kl = 1 - exp(-2 * PI * v(fl, x) / SR); m = v(fh, x); kh = 1 - exp(-2 * PI * m / SR); k0 = 1 - exp(-5.5 * PI * m / SR);
        p = max(-1, min(1, v(pan || 0, x))); gl = Math.cos((p + 1) * PI / 4) * 1.414; gr = sin((p + 1) * PI / 4) * 1.414;
        for (j = 0; j < B && i + j < n; j++) {
          m = (rng() * 2 - 1) * c; g += gs;
          a0 += k0 * (m + (rng() * 2 - 1) * u - a0); a1 += kh * (a0 - a1); a2 += kl * (a1 - a2);
          b0 += k0 * (m + (rng() * 2 - 1) * u - b0); b1 += kh * (b0 - b1); b2 += kl * (b1 - b2);
          q = s + i + j; o.L[q] += (a1 - a2) * g * gl; o.R[q] += (b1 - b2) * g * gr;
        }
      }
    }
    /* A resonance that is blown or rubbed, not struck: it wavers like breath. */
    function blown(o, t, dur, f, bw, env, a, gl) {
      var s = Math.floor(t * SR), n = min(Math.floor(dur * SR), o.n - s), r = exp(-PI * bw / SR), r2 = r * r, k = Math.sqrt(1 - r) * 0.5 * a, c = 0, i, g = 0, x, y, e, h, m;
      var l1 = 0, l2 = 0, q1 = 0, q2 = 0;
      for (i = 0; i < n; i++) {
        if (!(i & 63)) { e = i / SR; c = 2 * r * Math.cos(2 * PI * f * (gl ? gl(e) : 1) / SR); h = env(e); }
        g += (h - g) * 0.002; m = rng() - 0.5;
        x = c * l1 - r2 * l2 + (m + rng() - 0.5) * k * (1 - r); l2 = l1; l1 = x;
        y = c * q1 - r2 * q2 + (m + rng() - 0.5) * k * (1 - r); q2 = q1; q1 = y;
        o.L[s + i] += x * g * 40; o.R[s + i] += y * g * 40;
      }
    }
    /* A solid thing touched. Where it's touched changes which of its modes speak. */
    var GLASS = [1, 2.32, 4.25, 6.63], SHELL = [1, 1.71, 2.43, 3.2, 4.4], STONE = [1, 1.47, 2.09, 2.56, 3.39, 4.1], WOOD = [1, 2.57, 4.6, 7.1];
    var COIN = [1, 1.63, 2.34, 3.18], CRYSTAL = [1, 2.32, 4.18], BELL = [1, 2.0, 2.76, 3.88];
    function strike(o, t, f0, rat, d0, df, fc, a, p) {
      var hit = R(0.12, 0.88), k, f, am, sp, q, at = min(0.006, 0.9 / fc);
      for (k = 0; k < rat.length; k++) {
        f = f0 * rat[k] * (k ? R(0.985, 1.015) : 1); if (f > 6500) break;
        am = a * (0.15 + 0.85 * Math.abs(sin(PI * (k + 1) * hit))) / (1 + f * f / (fc * fc)); sp = R(0.0006, 0.0028); q = R(0.3, 0.7);
        ring(o, t, f * (1 - sp), d0 + df * f, am * q, p - 0.12, 0, at); ring(o, t, f * (1 + sp), (d0 + df * f) * R(1, 1.3), am * (1 - q), p + 0.12, 0, at);
      }
      noise(o, t, 0.03, function (x) { return hump(x, at, 0.004); }, 150, fc, a * 0.5, 0.6, p);
    }
    /* A bright, soft-edged glint from a small real object (coin edge, crystal glass, tiny bell) with twin-mode shimmer. */
    function glint(o, t, f0, rat, d0, df, fc, a, p, at, sp0, sp1, kiss) {
      var hit = R(0.2, 0.8), k, f, am, sp, q, d;
      for (k = 0; k < rat.length; k++) {
        f = f0 * rat[k] * (k ? R(0.992, 1.008) : 1); if (f > 6200) break;
        am = a * (0.3 + 0.7 * Math.abs(sin(PI * (k + 1) * hit))) / (1 + (f * f) / (fc * fc));
        sp = R(sp0 || 0.0016, sp1 || 0.0048); q = R(0.35, 0.65); d = d0 + df * f;
        ring(o, t, f * (1 - sp), d, am * q, p - 0.15, 0, at);
        ring(o, t, f * (1 + sp), d * R(0.96, 1.14), am * (1 - q), p + 0.15, 0, at);
      }
      if (kiss) noise(o, t, 0.018, function (x) { return hump(x, at * 0.7, 0.003); }, 1400, min(5000, fc * 1.1), a * kiss, 0.35, p);
    }
    function stone(o, t, f0, dull, a, p) { strike(o, t, f0, STONE, 45 * dull, 0.055 * dull, 1500 / dull, a, p); }
    /* n bubbles let go from one spot: uneven, mostly small, wandering up. */
    function column(o, t, n, dur, r0, r1, a, p) {
      var i, u = 0, x = p; n = n * 2.2 | 0;
      for (i = 0; i < n; i++) {
        u += X(dur / n); x += R(-0.12, 0.12); if (u > dur * 1.5) break;
        var r = PW(r0, r1, 1.8), e = pow(1 - u / (dur * 1.6), 1.2);
        bub(o, t + u, r, a * e * LR(0.05, 1) * r / r1, x, R(0, 0.05)); if (rng() < 0.5) bub(o, t + u + R(0.003, 0.012), r * R(0.55, 0.9), a * e * 0.3 * r / r1, x + 0.05, 0.02);
      }
    }
    /* One bubble as you would really hear it: a partner, a few strays, and the water it moves. */
    function blub(o, t, r, a, p) {
      bub(o, t, r, a, p, R(0.04, 0.12)); bub(o, t + R(0.004, 0.014), r * R(0.6, 0.85), a * R(0.2, 0.5), p + R(-0.2, 0.2));
      for (var i = 0, n = 3 + rng() * 5 | 0, u = t; i < n; i++) { u += min(0.05, X(0.022)) + 0.005; bub(o, u, r * R(0.22, 0.6), a * LR(0.05, 0.28), p + R(-0.4, 0.4)); }
      noise(o, max(0, t - 0.03), 0.3, function (x) { return hump(x, 0.035, 0.05); }, 180, 700, a * R(0.25, 0.5), 0.3, p, 0.6);
    }
    /* Something small falls in water: a faint touch, then the bubble it traps, then the water closing. */
    function plop(o, t, r, a, p) {
      noise(o, t, 0.05, function (x) { return hump(x, 0.004, 0.007); }, 250, 1500, a * 0.5, 0.5, p);
      var d = R(0.018, 0.042); blub(o, t + d, r, a, p); column(o, t + d + 0.03, 5 + rng() * 6 | 0, 0.3, 0.001, r * 0.6, a * 0.35, p);
      noise(o, t + 0.01, 0.6, function (x) { return hump(x, 0.05, 0.11); }, 150, function (x) { return 900 * exp(-x * 4) + 250; }, a * 0.4, 0.2, p, 0.7);
    }
    function lp(o, f) {
      var k = 1 - exp(-2 * PI * f / SR), c = [o.L, o.R], j, i, a, b, d;
      for (j = 0; j < 2; j++) { a = b = 0; d = c[j]; for (i = 0; i < o.n; i++) { a += k * (d[i] - a); b += k * (a - b); d[i] = b; } }
      return o;
    }
    /* Smooth 2-pole non-resonant highpass (Q = 0.5) for thin open air without rumble or wind resonance. */
    function hp(o, f) {
      var k = 1 - exp(-2 * PI * f / SR), c = [o.L, o.R], j, i, a, b, d, x;
      for (j = 0; j < 2; j++) { a = b = 0; d = c[j]; for (i = 0; i < o.n; i++) { x = d[i]; a += k * (x - a); x -= a; b += k * (x - b); d[i] = x - b; } }
      return o;
    }
    /* Loudness of the loudest 50 ms, set in dB. */
    function norm(o, db) {
      var w = SR * 0.05 | 0, e = 0, m = 1e-12, i, g, L = o.L, Q = o.R;
      for (i = 0; i < o.n; i++) { e += L[i] * L[i] + Q[i] * Q[i]; if (i >= w) e -= L[i - w] * L[i - w] + Q[i - w] * Q[i - w]; if (e > m) m = e; }
      g = pow(10, db / 20) / Math.sqrt(m / w / 2); for (i = 0; i < o.n; i++) { L[i] *= g; Q[i] *= g; }
      return o;
    }

    /* A small wave reaching sand: it gathers, folds, runs up, fizzes, drains. */
    function wave(z, far) {
      var rise = R(2.6, 4) + z * 0.4, T = rise + R(7.5, 10), o = buf(T), dir = rng() < 0.5 ? -1 : 1, sp = R(0.35, 0.8), i, n, t, fall = R(3.4, 5) / 8.686, bright = 430 + z * 370;
      function pan(t) { return dir * sp * (2 * max(0, min(1, (t - rise * 0.5) / 4)) - 1); }
      function body(t) { return t < rise ? pow(t / rise, 2.4) : exp(-(t - rise) * fall) * min(1, (T - t) / 2); }
      noise(o, 0, T, body, 110, function (t) { return t < rise ? 260 + (bright - 260) * pow(t / rise, 2) : 240 + (bright - 240) * exp(-(t - rise) / 2.2); }, 1, 0.12, function (t) { return pan(t) * 0.7; }, 0.45);
      if (!far) {
        for (i = 0, n = 260 + 260 * z; i < n; i++) { t = rise + G() * 0.75; bub(o, max(0, t), PW(0.0016, 0.006, 2.2), 0.12 * LR(0.06, 1), pan(t) + G() * 0.35); }
        for (i = 0, n = 420 + 420 * z; i < n; i++) { t = rise + X(1.6) - 0.3; if (t < T - 0.2) { var r = PW(0.0008, 0.004, 2.6); bub(o, t, r, 0.095 * LR(0.05, 1) * exp(-(t - rise) * 0.3), pan(t) + G() * 0.45); } }
        /* fizz: fewer and duller as it dies */
        for (i = 0, n = 380 + 300 * z; i < n; i++) { t = rise + 0.4 + X(1.9); if (t < T - 0.1) bub(o, t, PW(0.00062 + (t - rise) * 0.00012, 0.0019, 2), 0.04 * LR(0.08, 1), pan(t) + G() * 0.6); }
        /* the drain back */
        var dt = rise + R(1.6, 2.4);
        noise(o, dt, T - dt, function (t) { return hump(t, 1.3, 1.1); }, 180, function (t) { return 620 * exp(-t / 3); }, 0.42, 0.15, function (t) { return -pan(dt + t) * 0.5; }, 0.8);
        for (i = 0; i < 45; i++) bub(o, dt + X(1.4), PW(0.0018, 0.005, 2), 0.05 * LR(0.1, 1), -pan(rise + 2) + G() * 0.5);
      } else lp(o, 650);
      return o;
    }
    /* A lap against rock: water pushed in a gap, a few hollow gulps. */
    function lap(z) {
      var o = buf(3.6), p = R(-0.75, 0.75), i, n = 2 + rng() * 4 | 0, u = R(0.55, 0.85);
      noise(o, 0, 3.4, function (t) { return t < 0.8 ? pow(t / 0.8, 2) : exp(-(t - 0.8) / 0.6); }, 130, function (t) { return 260 + 520 * z * exp(-Math.abs(t - 0.6) / 0.6); }, 0.8, 0.2, p, 0.8);
      for (i = 0; i < n; i++) { blub(o, u, LR(0.0035, 0.0105), 0.16 * LR(0.25, 1), p + R(-0.2, 0.2)); u += R(0.09, 0.42); }
      column(o, 0.6, 40 + 40 * z, 1.4, 0.001, 0.004, 0.12, p); return o;
    }

    /* Smooth asymmetric swell for space air currents (zero abrupt edges). */
    function swell(t, r, D) {
      return t < r ? pow(sin(PI / 2 * t / r), 2) : pow(Math.cos(PI / 2 * min(1, (t - r) / (D - r))), 2);
    }

    /* place events: stream s of a place gives { o, wet } */
    function ev(name, v, s, d, q) {
      var o, B = v === 'B', p, i, u, r, f, D, st = takes.space;
      if (name === 'surface') {
        if (s) { o = norm(wave(R(0, 0.6), 1), -43 + R(-3, 1)); return { o: o, wet: 0.5 }; }
        if (B) return { o: norm(lap(rng()), -38 + R(-5, 0)), wet: 0.35 };
        u = rng(); return { o: norm(wave(u), -39 + u * 3 + R(-1.5, 0)), wet: 0.18 };
      }
      if (name === 'deep') {
        if (!s) {
          o = buf(3.4); p = R(-0.8, 0.8); column(o, 0.02, B ? R(3, 7) : R(6, 17), R(0.7, 1.8), 0.0022 + d * 0.001, 0.009 + d * 0.004, 1, p);
          noise(o, 0, 3, function (t) { return hump(t, 0.6, 0.7); }, 90, 330, 0.25, 0.2, p, 0.6);
          return { o: norm(lp(o, 1500 - 800 * d), -37 - 5 * d + R(-5, 0)), wet: 1.5 };
        }
        D = R(3.5, 6.5); o = buf(D); f = R(150, 235) * (1 - 0.25 * d); u = R(-0.16, 0.1); r = D * R(0.35, 0.55);
        var e = function (t) { return pow(sin(PI * min(1, t / D)), 2); }, g = function (t) { return 1 + u * t / D + 0.012 * sin(t * 2.1); };
        blown(o, 0, D, f, 7, e, 1, g); blown(o, 0, D, f * 1.98, 12, e, 0.4, g); blown(o, 0, D, f * 3.05, 22, e, 0.13, g);
        return { o: norm(lp(o, 700), -43 + R(-3, 0)), wet: 2.2 };
      }
      if (name === 'underground') {
        o = buf(1.1); r = q.r * R(0.93, 1.08); p = q.p; u = R(0.012, 0.03);
        noise(o, 0.002, 0.03, function (t) { return hump(t, 0.0015, 0.003); }, 500, q.k ? 1500 : 2400, q.k ? 0.35 : 0.14, 0.5, p);
        if (q.k) { stone(o, 0.002, 520 + 90000 * r + R(-20, 20), 1.7, 0.6, p); for (i = 0; i < 5; i++) bub(o, 0.01 + X(0.03), PW(0.0009, 0.002, 2), 0.1, p + G() * 0.2); }
        else { bub(o, u, r, 1, p, R(0.08, 0.15)); if (rng() < 0.45) bub(o, u + R(0.02, 0.07), r * R(0.5, 0.8), R(0.15, 0.4), p); if (rng() < 0.3) bub(o, u + R(0.08, 0.16), r * R(1.1, 1.5), 0.25, p); }
        noise(o, u, 0.5, function (t) { return hump(t, 0.03, 0.06); }, 200, 700, 0.05, 0.3, p, 0.5);
        return { o: norm(lp(o, 5200 - 3200 * q.d), -38 - 9 * q.d + R(-3, 0)), wet: (B ? 0.9 : 1.9) + q.d * 1.3 };
      }
      /* Space: take 0 = round 2; takes 1, 2, 3 = round 3 airier takes. */
      if (st === 0) {
        D = B ? R(9, 14) : R(7, 12); o = buf(D); f = LR(190, 400); r = R(0.35, 0.5) * D;
        e = function (t) { return swell(t, r, D); };
        for (i = 0; i < 3; i++) { blown(o, 0, D, f * GLASS[i], 3.5 + i * 3, e, [1, 0.42, 0.1][i] * R(0.6, 1)); blown(o, 0, D, f * GLASS[i] * 1.0035, 3.5 + i * 3, e, [0.6, 0.2, 0.05][i]); }
        noise(o, 0, D, e, 200, 700, 0.05, 0.1, 0, 0.5);
        return { o: norm(o, (B ? -46 : -43) + R(-3, 0)), wet: 1.4 };
      }
      var dir = rng() < 0.5 ? -1 : 1;
      if (st === 1) {
        /* Take 1 (Open Breath): pure high thin air, slow wide swells, zero tones. */
        D = B ? R(12, 18) : R(10, 16); o = buf(D); r = R(0.35, 0.5) * D;
        e = function (t) { return swell(t, r, D); };
        var sp1 = R(0.35, 0.55);
        noise(o, 0, D, e, function (t) { return 460 + 170 * e(t); }, function (t) { return 1150 + 950 * e(t); }, 1, 0, function (t) { return dir * sp1 * (2 * t / D - 1); }, 0.22);
        noise(o, 0, D, e, 950, function (t) { return 1850 + 650 * e(t); }, 0.34, 0, function (t) { return -dir * sp1 * 0.7 * (2 * t / D - 1); }, 0.18);
        hp(o, 430); lp(o, 2450);
        return { o: norm(o, (B ? -50.5 : -48.0) + R(-2.5, 0)), wet: 1.75 };
      }
      if (st === 2) {
        /* Take 2 (High Veil): higher, feather-thin air, twin offset breaths wide between ears, zero tones. */
        var d1 = R(9, 13), d2 = R(9, 13), off = R(2.2, 4.2); D = max(d1, off + d2) + 0.5; o = buf(D);
        var r1 = R(0.38, 0.52) * d1, r2 = R(0.38, 0.52) * d2;
        var e1 = function (t) { return swell(t, r1, d1); }, e2 = function (t) { return swell(t, r2, d2); };
        noise(o, 0, d1, e1, function (t) { return 680 + 200 * e1(t); }, function (t) { return 1550 + 950 * e1(t); }, 1, 0, function (t) { return dir * (0.64 - 0.22 * t / d1); }, 0.18);
        noise(o, off, d2, e2, function (t) { return 760 + 220 * e2(t); }, function (t) { return 1650 + 950 * e2(t); }, 0.92, 0, function (t) { return -dir * (0.64 - 0.22 * t / d2); }, 0.18);
        hp(o, 620); lp(o, 2650);
        return { o: norm(o, (B ? -51.0 : -48.5) + R(-2.5, 0)), wet: 1.95 };
      }
      /* Take 3 (Breath & Halo): mostly open breath, plus a rare distant airy breath-halo (no drone). */
      if (!s) {
        D = B ? R(11, 17) : R(10, 15); o = buf(D); r = R(0.35, 0.5) * D;
        e = function (t) { return swell(t, r, D); };
        var sp3 = R(0.32, 0.52);
        noise(o, 0, D, e, function (t) { return 440 + 160 * e(t); }, function (t) { return 1100 + 950 * e(t); }, 1, 0, function (t) { return dir * sp3 * (2 * t / D - 1); }, 0.22);
        noise(o, 0, D, e, 920, function (t) { return 1800 + 620 * e(t); }, 0.30, 0, function (t) { return -dir * sp3 * 0.6 * (2 * t / D - 1); }, 0.18);
        hp(o, 400); lp(o, 2400);
        return { o: norm(o, (B ? -51.0 : -48.5) + R(-2.5, 0)), wet: 1.75 };
      }
      D = B ? R(11, 16) : R(9, 14); o = buf(D); f = LR(540, 860); r = R(0.38, 0.52) * D;
      e = function (t) { return swell(t, r, D); };
      /* Wide-Q airy breath-halo washed in space reverb: faint ethereal shimmer, never a humming drone. */
      blown(o, 0, D, f, 24, e, 0.48); blown(o, 0, D, f * 2.32, 42, e, 0.20);
      noise(o, 0, D, e, 520, function (t) { return 1350 + 800 * e(t); }, 0.58, 0, function (t) { return dir * 0.45 * (2 * t / D - 1); }, 0.2);
      hp(o, 440); lp(o, 2500);
      return { o: norm(o, (B ? -53.5 : -51.0) + R(-2, 0)), wet: 2.35 };
    }

    /* what lies under each place: [seconds, low edge, high edge, left-right likeness, level dB] */
    var BEDS = {
      spaceA: [[13, 180, 420, 0.05, -47], [17, 500, 1100, 0.02, -53]], spaceB: [[13, 140, 300, 0.05, -47], [17, 350, 900, 0.02, -55]],
      surfaceA: [[13, 130, 330, 0.12, -46], [17, 350, 1000, 0.05, -54]], surfaceB: [[13, 130, 280, 0.12, -50], [17, 350, 900, 0.05, -58]],
      deepA: [[13, 110, 260, 0.35, -41], [17, 220, 520, 0.15, -48]], deepB: [[13, 100, 220, 0.35, -42], [17, 200, 420, 0.15, -51]],
      undergroundA: [[13, 100, 170, 0.3, -45], [17, 180, 320, 0.1, -55]], undergroundB: [[13, 120, 210, 0.4, -46], [17, 240, 420, 0.2, -53]]
    };
    /* Round-3 airy space beds: [seconds, fl, fh, corr, level dB, hpHz, lpHz] */
    var SPACE_BEDS = {
      1: { A: [[13, 460, 1350, 0.01, -54.5, 410, 2350], [17, 980, 2250, 0.0, -56.5, 860, 2600]],
           B: [[13, 440, 1250, 0.01, -55.5, 410, 2250], [17, 940, 2150, 0.0, -57.5, 840, 2500]] },
      2: { A: [[13, 680, 1650, 0.0, -55.0, 600, 2550], [17, 1200, 2500, 0.0, -57.0, 1050, 2750]],
           B: [[13, 660, 1550, 0.0, -56.0, 600, 2450], [17, 1150, 2400, 0.0, -58.0, 1020, 2650]] },
      3: { A: [[13, 430, 1300, 0.02, -54.5, 380, 2300], [17, 920, 2150, 0.0, -56.5, 820, 2550]],
           B: [[13, 420, 1200, 0.02, -55.5, 380, 2200], [17, 880, 2050, 0.0, -57.5, 800, 2450]] }
    };
    function bed(id, i) {
      var isSpaceAir = (id === 'spaceA' || id === 'spaceB') && takes.space > 0;
      var b = isSpaceAir ? SPACE_BEDS[takes.space][id === 'spaceB' ? 'B' : 'A'][i] : BEDS[id][i];
      var f = 2, o = buf(b[0] + f), n = o.n - f * SR | 0, c = ['L', 'R'], j, k, out = { n: n }, F = f * SR | 0;
      noise(o, 0, b[0] + f + 1, 1, b[1], b[2], 1, b[3], 0, isSpaceAir ? 0.18 : 0.25);
      if (isSpaceAir) { hp(o, b[5]); lp(o, b[6]); }
      for (j = 0; j < 2; j++) { var x = o[c[j]], y = out[c[j]] = new Float32Array(n); for (k = 0; k < n; k++) y[k] = k < F ? x[k] * Math.sqrt(k / F) + x[n + k] * Math.sqrt(1 - k / F) : x[k]; }
      if (id === 'undergroundB' && i) { /* a thread of water somewhere in the wall */
        o = buf(b[0] + 1); for (k = 0; k < b[0] * 26; k++) bub(o, R(0, b[0]), PW(0.0013, 0.0042, 2), 0.03 * LR(0.1, 1), 0.55 + G() * 0.12);
        for (k = 0; k < n; k++) { out.L[k] += o.L[k] + (k + n < o.n ? o.L[k + n] : 0); out.R[k] += o.R[k] + (k + n < o.n ? o.R[k + n] : 0); }
      }
      return { o: norm(out, b[4] + 1.5), wet: isSpaceAir ? 0.45 : 0.3 };
    }

    /* The room each place gives its sounds: [low, mid, high decay seconds, first echoes, their spread, top Hz, delay] */
    var ROOMS = {
      space: [3.6, 2.8, 1.1, 0, 0, 2600, 0.03],
      spaceAir: [1.4, 3.0, 2.3, 0, 0, 3900, 0.045],
      surface: [0.8, 0.55, 0.25, 5, 0.09, 2600, 0.012],
      deep: [2.6, 1.5, 0.5, 8, 0.06, 1100, 0.006],
      undergroundA: [2.8, 2.1, 0.9, 10, 0.11, 3400, 0.011],
      undergroundB: [0.8, 0.55, 0.3, 9, 0.03, 3600, 0.003],
      pool: [1.1, 0.85, 0.4, 7, 0.05, 2600, 0.007]
    };
    function room(id) {
      var q = ROOMS[id], o = buf(q[0] * 1.05 + (q[1] > q[0] ? (q[1] - q[0]) * 1.05 : 0) + 0.1), c, i, j, k, s, a, b, h, x, y, d, t, on = 0.012, k1 = 1 - exp(-2 * PI * 350 / SR), k2 = 1 - exp(-2 * PI * 1500 / SR), k3 = 0;
      for (j = 0; j < 2; j++) {
        d = j ? o.R : o.L; a = b = h = y = 0; s = q[6] * SR | 0;
        for (i = s; i < o.n; i++) {
          t = (i - s) / SR; x = rng() * 2 - 1; if (!(i & 63)) k3 = 1 - exp(-2 * PI * (250 + (q[5] - 250) * exp(-t / (q[1] * 0.3))) / SR); y += k3 * (x - y); h += k3 * (y - h); b += k2 * (h - b); a += k1 * (b - a);
          d[i] = (a * 1.6 * exp(-6.9 * t / q[0]) + (b - a) * exp(-6.9 * t / q[1]) + (h - b) * exp(-6.9 * t / q[2])) * (1 - exp(-t / on)) * min(1, (o.n - i) / (0.1 * SR));
        }
      }
      for (k = 0; k < q[3]; k++) { t = q[6] + q[4] * pow((k + rng()) / q[3], 1.4); c = R(0.35, 0.9) * exp(-t * 9) * (rng() < 0.5 ? -1 : 1); x = R(-0.9, 0.9); for (i = 0; i < 26; i++) { s = (t * SR | 0) + i; h = c * exp(-i / 6) * (i < 3 ? (i + 1) / 4 : 1) * 0.5; o.L[s] += h * (1 - x) * 0.7; o.R[s + (x * 12 + 12 | 0)] += h * (1 + x) * 0.7; } }
      return { o: o };
    }

    /* the small sounds: loudness of the loudest 50 ms, then how much room */
    var S = {
      splash: function (o) {
        noise(o, 0, 2.6, function (t) { return hump(t, 0.07, 0.3) + 0.12 * hump(t, 0.5, 0.6); }, 110, function (t) { return 260 + 1500 * exp(-t / 0.22); }, 1, 0.1, 0, 0.6);
        bub(o, 0.09, R(0.011, 0.015), 0.3, R(-0.2, 0.2), 0.1); bub(o, 0.17, R(0.008, 0.011), 0.22, R(-0.4, 0.4), 0.1);
        for (var i = 0, t; i < 260; i++) { t = 0.04 + X(0.35); if (t < 2.3) bub(o, t, PW(0.0009 + t * 0.0012, 0.007, 2.1), 0.16 * LR(0.08, 1) * exp(-t), G() * 0.6); }
        column(o, 0.45, 26, 1.5, 0.002, 0.0065, 0.17, R(-0.4, 0.4)); return [3, -29.5, 0.6];
      },
      bubble: function (o) { blub(o, 0.03, LR(0.0032, 0.006), 1, R(-0.25, 0.25)); return [0.6, -34, 0.7]; },
      creature: function (o) {
        var s = rng() < 0.5 ? -1 : 1, f = R(170, 230), e = function (t) { return pow(sin(PI * min(1, t / 1.9)), 2); }, g = function (t) { return 1 + 0.12 * sin(t * 1.5); };
        noise(o, 0, 2.6, function (t) { return hump(t, 0.9, 0.5); }, 100, function (t) { return 240 + 300 * exp(-Math.abs(t - 0.9) * 2); }, 0.7, 0.15, function (t) { return s * (t - 1) * 0.7; }, 0.8);
        blown(o, 0.35, 1.9, f, 8, e, 0.5, g); blown(o, 0.35, 1.9, f * 2.02, 14, e, 0.22, g); blown(o, 0.35, 1.9, f * 3.1, 24, e, 0.08, g);
        column(o, 1, 12, 1, 0.0025, 0.007, 0.3, s * 0.4); return [3, -32, 1.4];
      },
      shrimp: function (o) {
        var gt = takes.shrimp, i, t = 0.01, p;
        if (gt === 0) {
          p = R(-0.4, 0.4);
          for (i = 0; i < 2 + rng() * 2; i++) { noise(o, t, 0.03, function (x) { return hump(x, 0.0012, 0.003); }, 600, 2100, 0.6, 0.6, p); bub(o, t + 0.002, R(0.0012, 0.0017), 0.35, p); t += R(0.05, 0.13); }
          strike(o, t + 0.03, LR(820, 1080), SHELL, 5, 0.005, 3000, 0.3, p); column(o, t + 0.05, 16, 0.9, 0.0008, 0.0028, 0.3, p); return [2.4, -32, 1.2];
        }
        /* Irregular upward-scattering cluster: non-musical timing & microtonal upward drift, zero scale/melody. */
        p = R(-0.35, 0.35);
        var dir = rng() < 0.5 ? -1 : 1, f0, f, u, a, pan, fc, gaps, amps, n;
        if (gt === 1) {
          /* Take 1 (Coin Edge): bright gold coin facets glinting upward in a crisp, soft-edged cluster. */
          gaps = [0.036, 0.068, 0.030, 0.082, 0.068];
          amps = [0.56, 0.88, 0.72, 1.0, 0.74, 0.52];
          f0 = LR(1060, 1240); n = amps.length;
          for (i = 0; i < n; i++) {
            u = i / (n - 1);
            f = f0 * pow(2.45, u) * LR(0.92, 1.10);
            fc = 2600 + 2400 * u;
            pan = max(-0.72, min(0.72, p * 0.35 + dir * (-0.40 + 0.80 * u) + R(-0.24, 0.24)));
            a = amps[i] * R(0.85, 1.12);
            glint(o, t, f, COIN, 2.7, 0.00082, fc, a, pan, R(0.0028, 0.0052), 0.002, 0.0052, 0.05);
            if (i < gaps.length) t += gaps[i] * R(0.8, 1.22);
          }
          for (i = 0; i < 6; i++) bub(o, R(0.04, 0.50), PW(0.00075, 0.0016, 2), R(0.05, 0.11), p + R(-0.5, 0.5), 0.04);
          return [2.4, -31.5, 1.7];
        }
        if (gt === 2) {
          /* Take 2 (Crystal Glints): fine leaded-crystal touches scattering upward into liquid water echo. */
          gaps = [0.050, 0.034, 0.092, 0.056, 0.088];
          amps = [0.52, 0.84, 0.96, 0.78, 0.70, 0.50];
          f0 = LR(940, 1120); n = amps.length;
          for (i = 0; i < n; i++) {
            u = i / (n - 1);
            f = f0 * pow(2.55, u) * LR(0.91, 1.11);
            fc = 2500 + 2600 * u;
            pan = max(-0.75, min(0.75, p * 0.35 + dir * (-0.42 + 0.84 * u) + R(-0.25, 0.25)));
            a = amps[i] * R(0.85, 1.12);
            glint(o, t, f, CRYSTAL, 2.6, 0.00075, fc, a, pan, R(0.0042, 0.0076), 0.0015, 0.0042, 0.032);
            if (i < gaps.length) t += gaps[i] * R(0.8, 1.22);
          }
          for (i = 0; i < 6; i++) bub(o, R(0.05, 0.54), PW(0.0008, 0.0018, 2), R(0.05, 0.11), p + R(-0.55, 0.55), 0.04);
          return [2.4, -31.5, 1.85];
        }
        /* Take 3 (Tiny Bells): miniature gold water-bells scattering upward with a delicate trailing spark. */
        gaps = [0.044, 0.076, 0.032, 0.096, 0.112];
        amps = [0.58, 0.92, 0.78, 0.96, 0.66, 0.46];
        f0 = LR(980, 1160); n = amps.length;
        for (i = 0; i < n; i++) {
          u = i / (n - 1);
          f = f0 * pow(2.50, u) * LR(0.92, 1.10);
          fc = 2500 + 2300 * u;
          pan = max(-0.72, min(0.72, p * 0.35 + dir * (-0.40 + 0.80 * u) + R(-0.26, 0.26)));
          a = amps[i] * R(0.85, 1.12);
          glint(o, t, f, BELL, 2.8, 0.00085, fc, a, pan, R(0.0032, 0.0058), 0.0018, 0.0048, 0.042);
          if (i < gaps.length) t += gaps[i] * R(0.8, 1.22);
        }
        for (i = 0; i < 6; i++) bub(o, R(0.04, 0.52), PW(0.00075, 0.0017, 2), R(0.05, 0.11), p + R(-0.5, 0.5), 0.04);
        return [2.4, -31.5, 1.75];
      },
      dp_pull: function (o, v) {
        var n = 5 + rng() * 4 | 0, i, t = 0.01, f = 240 + v * 130 + R(-12, 12), p = R(-0.15, 0.15);
        for (i = 0; i < n; i++) { strike(o, t, f * R(0.98, 1.02), WOOD, 55, 0.09, 900 + 400 * v, (0.4 + 0.6 * sin(PI * (i + 1) / (n + 1))) * R(0.5, 1), p); t += R(0.8, 1.25) / (34 + 26 * v); }
        return [0.6, -37, 0.4];
      },
      dp_launch: function (o) {
        strike(o, 0.01, R(150, 185), WOOD, 26, 0.1, 700, 1, -0.1); strike(o, 0.028, R(300, 350), WOOD, 45, 0.1, 900, 0.3, 0.1);
        noise(o, 0.01, 0.9, function (t) { return hump(t, 0.11, 0.17); }, 220, function (t) { return 380 + 700 * exp(-Math.abs(t - 0.1) * 6); }, 1.1, 0.15, function (t) { return -0.3 + t; }, 0.7);
        column(o, 0.2, 7, 0.4, 0.001, 0.0035, 0.3, 0.3); return [1.2, -32, 0.7];
      },
      dp_land: function (o, v) {
        var f = 250 * pow(0.52, v) * R(0.95, 1.05), i;
        strike(o, 0.01, f, STONE, 20, 0.12, 420 - 160 * v, 1.6, R(-0.15, 0.15));
        noise(o, 0.012, 1.4, function (t) { return hump(t, 0.03, 0.12) + 0.25 * hump(t, 0.2, 0.3); }, 130, function (t) { return 280 + (1100 - 600 * v) * exp(-t / 0.12); }, 0.9, 0.15, 0, 0.7);
        for (i = 0; i < 26; i++) bub(o, 0.03 + X(0.14), PW(0.0014 + v * 0.0012, 0.006, 2), 0.14 * LR(0.1, 1), G() * 0.5);
        column(o, 0.25, 9, 1, 0.0025, 0.008, 0.28, R(-0.3, 0.3)); lp(o, 4200 * pow(0.24, v)); return [2, -30, 0.5 + 1.1 * v];
      },
      dp_record: function (o) {
        var f = LR(290, 380); column(o, 0.02, 34, 1.7, 0.0016, 0.0075, 0.8, R(-0.2, 0.2)); strike(o, 0.12, f, GLASS, 2, 0.0036, 1500, 0.4, -0.15); strike(o, 0.12 + R(0.5, 0.75), f, GLASS, 2, 0.0036, 1700, 0.22, 0.2);
        noise(o, 0, 2.6, function (t) { return hump(t, 0.7, 0.6); }, 160, 600, 0.35, 0.1, 0, 0.6); return [4.2, -31, 1.2];
      },
      dp_finish: function (o) {
        noise(o, 0, 4, function (t) { return hump(t, 1.1, 0.9); }, 130, function (t) { return 280 + 520 * exp(-Math.abs(t - 1.1)); }, 0.7, 0.1, function (t) { return 0.5 - t * 0.3; }, 0.6);
        for (var i = 0; i < 130; i++) bub(o, 1 + X(0.8), PW(0.001, 0.004, 2.4), 0.1 * LR(0.1, 1), G() * 0.6);
        strike(o, 0.05, R(215, 265), GLASS, 1.8, 0.0035, 1200, 0.5, 0); stone(o, 0.04, R(300, 360), 1.6, 0.5, 0.1); return [4.4, -31, 1];
      },
      bm_buy: function (o) {
        var f = LR(420, 640), p = R(-0.2, 0.2); strike(o, 0.01, R(170, 215), WOOD, 42, 0.09, 800, 0.8, p); stone(o, 0.01, f, 1.2, 0.7, p);
        var t = R(0.07, 0.11); stone(o, 0.01 + t, f, 1.3, 0.28, p); strike(o, 0.01 + t, 190, WOOD, 45, 0.1, 700, 0.25, p); stone(o, 0.01 + t * 1.55, f, 1.4, 0.1, p); return [0.6, -35, 0.55];
      },
      bm_right: function (o) {
        var p = R(-0.3, 0.3); blub(o, 0.02, LR(0.0026, 0.0045), 0.7, p);
        strike(o, 0.02 + R(0.03, 0.08), LR(560, 1000), rng() < 0.6 ? SHELL : GLASS, 13, 0.012, 2300, R(0.12, 0.26), -p); return [1, -37, 0.85];
      },
      bm_wrong: function (o) {
        var f = LR(215, 320), p = R(-0.25, 0.25), t = R(0.06, 0.12); stone(o, 0.01, f, 1.8, 1, p); stone(o, 0.01 + t, f * R(0.97, 1.03), 2, R(0.12, 0.3), p + 0.08);
        noise(o, 0.012, 0.35, function (x) { return hump(x, 0.012, 0.045); }, 200, 750, 0.55, 0.3, p, 0.9); return [0.6, -36, 0.5];
      },
      bm_unlock: function (o) {
        var i, t = 0.01, n = 6 + rng() * 4 | 0; for (i = 0; i < n; i++) { stone(o, t, R(620, 760), 1.6, LR(0.08, 0.3), -0.2 + i * 0.04); t += 0.055 * pow(0.86, i) * R(0.7, 1.3); }
        column(o, t, 14, 0.7, 0.0018, 0.006, 0.7, 0.1); noise(o, t, 1, function (x) { return hump(x, 0.12, 0.2); }, 180, 800, 0.5, 0.15, 0.1, 0.6); strike(o, t + 0.1, LR(430, 600), GLASS, 3.4, 0.005, 1800, 0.28, 0.1); return [2.8, -33, 1];
      },
      bm_drop: function (o) { plop(o, 0.01, LR(0.0045, 0.0075), 1, R(-0.35, 0.35)); return [0.9, -35, 0.7]; },
      bm_finish: function (o) {
        var f = LR(300, 420); strike(o, 0.02, f, GLASS, 1.7, 0.0034, 1500, 0.42, -0.2); strike(o, R(0.4, 0.55), f, GLASS, 1.7, 0.0034, 1700, 0.24, 0.2); strike(o, R(1, 1.25), f, GLASS, 1.7, 0.0034, 1200, 0.16, 0);
        column(o, 0.1, 44, 2.2, 0.0013, 0.007, 0.8, 0); noise(o, 0, 3.6, function (t) { return hump(t, 1, 0.8); }, 160, 700, 0.4, 0.1, 0, 0.6); return [5, -31, 1.2];
      },
      pond_drag: function (o, v) {
        noise(o, 0, 0.42, function (t) { return pow(sin(PI * min(1, t / 0.4)), 2); }, 170, 360 + 850 * v * v, 0.8, 0.12, R(-0.25, 0.25), 0.8);
        for (var i = 0, n = 2 + v * 11 * rng(); i < n; i++) bub(o, R(0.06, 0.3), PW(0.0016, 0.006, 2), 0.22 * LR(0.1, 1), R(-0.5, 0.5)); return [0.44, -44 + 9 * v, 0.4];
      },
      pond_sorted: function (o) {
        var p = R(-0.5, 0.5); blub(o, 0.03, LR(0.003, 0.0046), 1, p); if (rng() < 0.6) bub(o, 0.03 + R(0.05, 0.11), LR(0.0028, 0.004), 0.45, p + 0.15);
        noise(o, 0, 0.35, function (t) { return hump(t, 0.06, 0.07); }, 200, 800, 0.5, 0.15, function (t) { return p + (0.5 - p) * t * 3; }, 0.8); return [0.6, -37, 0.65];
      },
      pond_lost: function (o) { var p = R(-0.3, 0.3); plop(o, 0.01, LR(0.0085, 0.012), 1, p); column(o, 0.2, 6, 0.6, 0.004, 0.01, 0.4, p + 0.2); lp(o, 1100); return [1.2, -34, 0.9]; },
      pond_bend: function (o) {
        var t = 0.01, f = R(330, 420), i; for (i = 0; i < 3; i++) { strike(o, t, f * (1 + i * 0.03), WOOD, 38, 0.08, 1100, 0.4 + 0.2 * i, 0); t += R(0.03, 0.05); } blub(o, t + 0.03, LR(0.003, 0.005), 0.5, 0.2); return [0.7, -36, 0.6];
      },
      pond_swim: function (o) {
        var s = rng() < 0.5 ? -1 : 1, i, t = 0; for (i = 0; i < 4; i++) { noise(o, t, 0.4, function (x) { return hump(x, 0.07, 0.06); }, 170, 850 - i * 120, 0.9 - i * 0.17, 0.15, s * (i / 2 - 0.8), 0.7); t += R(0.12, 0.19); }
        column(o, 0.15, 12, 0.8, 0.0018, 0.005, 0.5, s * 0.3); return [1.6, -34, 0.8];
      }
    };
    var LEN = { splash: 3, creature: 3, shrimp: 2.4, dp_land: 2, dp_record: 4.2, dp_finish: 4.4, bm_unlock: 2.8, bm_finish: 5, pond_swim: 1.6, dp_launch: 1.2, pond_lost: 1.2, pond_drag: 0.44 };
    function sfx(name, v) {
      if (!S[name]) return null;
      var o = buf(LEN[name] || 1), q = S[name](o, v), i, n = o.n, f = 0.04 * SR | 0; norm(o, q[1] + R(-1.5, 1));
      for (i = 0; i < f; i++) { o.L[n - 1 - i] *= i / f; o.R[n - 1 - i] *= i / f; }
      return { o: o, wet: q[2] };
    }
    return { ev: ev, bed: bed, room: room, sfx: sfx, setTakes: function (t) { if (t) { if (t.space !== undefined) takes.space = t.space; if (t.shrimp !== undefined) takes.shrimp = t.shrimp; } } };
  }

  /* gap to the next event of each stream, in seconds: uneven on purpose */
  function streams(name, v, rnd, takes) {
    function R(a, b) { return a + rnd() * (b - a); }
    var B = v === 'B', st = takes ? takes.space : TAKES.space;
    if (name === 'surface') return B ? [{ gap: function () { return R(2.8, 5.5) + (rnd() < 0.3 ? R(2, 6) : 0); } }, { gap: function () { return R(11, 24); } }]
      : [{ gap: function () { return R(9.5, 14) + (rnd() < 0.35 ? R(3, 8) : 0); }, first: 1 }, { gap: function () { return R(8, 19); } }];
    if (name === 'deep') return [{ gap: function (d) { return B ? R(14, 30) + 14 * d : R(6, 15) + 9 * d; } }, { gap: function () { return B ? R(20, 45) : R(30, 70); }, first: 9 }];
    if (name === 'space') {
      if (st === 0) return [{ gap: function () { return B ? R(14, 30) : R(9, 19); }, first: 1.5 }];
      if (st === 1) return [{ gap: function () { return B ? R(13, 25) : R(8, 16); }, first: 1.0 }];
      if (st === 2) return [{ gap: function () { return B ? R(12, 23) : R(7.5, 15); }, first: 0.9 }];
      return [{ gap: function () { return B ? R(12, 22) : R(8, 15); }, first: 1.0 }, { gap: function () { return B ? R(26, 46) : R(18, 34); }, first: 6.5 }];
    }
    var out = [], n = B ? 3 : 4, i;
    function site(i) { /* each drip has its own place, pitch and pace */
      var per = [3.9, 6.7, 9.8, 15][i] * R(0.85, 1.2) * (B ? 1.5 : 1.25), q = { r: [0.0027, 0.0019, 0.0036, 0.0023][i] * R(0.9, 1.12), p: [-0.45, 0.6, 0.15, -0.8][i], d: [0.25, 0.55, 0.45, 0.9][i] * (B ? 0.6 : 1), k: i === 1 ? 1 : 0 };
      return { arg: q, first: R(0.5, per), gap: function () { return per * R(0.9, 1.12) * (rnd() < 0.12 ? 2 : 1); } };
    }
    for (i = 0; i < n; i++) out.push(site(i));
    return out;
  }

  function createEngine(ctx, opts) {
    opts = opts || {};
    var takes = {
      space: opts.takes && opts.takes.space !== undefined ? opts.takes.space : TAKES.space,
      shrimp: opts.takes && opts.takes.shrimp !== undefined ? opts.takes.shrimp : TAKES.shrimp
    };
    var rng = opts.rng || Math.random, SR = ctx.sampleRate, dsp = DSP(SR, rng, takes), vol = opts.volume !== undefined ? clamp(opts.volume, 0, 1) : 0.8;
    var worker = null, jobs = {}, jid = 0, rooms = {}, next = {}, cur = null, dragT = 0, gen = 0;
    function node(k, o) { var n = ctx['create' + k](), i; for (i in o) if (n[i] && n[i].value !== undefined) n[i].value = o[i]; else n[i] = o[i]; return n; }
    function chain() { for (var i = 0; i < arguments.length - 1; i++) arguments[i].connect(arguments[i + 1]); return arguments[0]; }
    var mGain = node('Gain', { gain: vol }), amb = node('Gain'), sfx = node('Gain'), mIn = node('Gain', { gain: 1 });
    chain(mIn, node('BiquadFilter', { type: 'highpass', frequency: 70, Q: 0.6 }), node('BiquadFilter', { type: 'lowpass', frequency: 6500, Q: 0.5 }),
      node('DynamicsCompressor', { threshold: -9, knee: 9, ratio: 6, attack: 0.006, release: 0.25 }), mGain, ctx.destination);
    amb.connect(mIn); sfx.connect(mIn);

    if (!opts.offline && root.Worker && root.Blob && root.URL) try {
      worker = new Worker(URL.createObjectURL(new Blob(['var D=(' + DSP.toString() + ')(' + SR + ',Math.random,' + JSON.stringify(takes) + ');onmessage=function(e){var m=e.data;if(m.k==="setTakes"){D.setTakes(m.a[0]);return;}var r=D[m.k].apply(null,m.a);postMessage({i:m.i,r:r},r?[r.o.L.buffer,r.o.R.buffer]:[])}'], { type: 'text/javascript' })));
      worker.onmessage = function (e) { var f = jobs[e.data.i]; delete jobs[e.data.i]; if (f) f(e.data.r); };
      worker.onerror = function () { var j = jobs, i; worker = null; jobs = {}; for (i in j) j[i](null, 1); };
    } catch (e) { worker = null; }
    function job(k, a, cb) {
      function here() { cb(dsp[k].apply(null, a)); }
      if (!worker) return here();
      jobs[++jid] = function (r, bad) { bad ? here() : cb(r); };
      worker.postMessage({ i: jid, k: k, a: a });
    }
    function toBuf(o) { var b = ctx.createBuffer(2, o.L.length, SR); b.getChannelData(0).set(o.L); b.getChannelData(1).set(o.R); return b; }
    function roomId(name, v) {
      if (!name) return null;
      if (name === 'underground') return name + (v === 'B' ? 'B' : 'A');
      if (name === 'space') return takes.space > 0 ? 'spaceAir' : 'space';
      return name;
    }
    function room(id) {
      if (rooms[id]) return rooms[id];
      var c = ctx.createConvolver(), g = node('Gain', { gain: 0.5 }), inp = node('Gain');
      inp.connect(c); c.connect(g); g.connect(mIn); rooms[id] = inp;
      job('room', [id], function (r) { c.buffer = toBuf(r.o); }); return inp;
    }
    function emit(r, t, dest, rm, loop) {
      var s = ctx.createBufferSource(), w = node('Gain', { gain: r.wet || 0 }); s.buffer = toBuf(r.o); s.loop = !!loop;
      s.connect(dest); s.connect(w); w.connect(rm);
      if (loop) s.start(t, rng() * s.buffer.duration); else { s.start(max0(t)); s.onended = function () { s.disconnect(); w.disconnect(); }; }
      return s;
    }
    function max0(t) { return Math.max(t, ctx.currentTime); }

    /* A place: two long beds that drift against each other, and streams of events, all through its own room and water. */
    function startPlace(name, variant, depth, t0, fade) {
      var live = true, d = clamp(depth, 0, 1), id = name + (variant === 'B' ? 'B' : 'A'), out = node('Gain', { gain: 0 }), nodes = [], drift = [], st = streams(name, variant, rng, takes), i;
      var wat = node('BiquadFilter', { type: 'lowpass', Q: 0.5, frequency: water(d) }), send = node('Gain'), rm = room(roomId(name, variant));
      wat.connect(out); out.connect(amb); send.connect(rm);
      function water(x) { return name === 'deep' ? 1500 * Math.pow(0.3, x) : 9000; }
      out.gain.setValueAtTime(0, t0); out.gain.linearRampToValueAtTime(1, t0 + fade); send.gain.setValueAtTime(0, t0); send.gain.linearRampToValueAtTime(1, t0 + fade);
      function layer(i) {
        job('bed', [id, i], function (r) {
          if (!live) return; var g = node('Gain', { gain: 0 }), t = max0(t0);
          g.connect(wat); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 1.2); nodes.push(emit(r, t, g, send, true)); drift.push({ g: g.gain, t: t + 1.3 });
        });
      }
      if (BED) { layer(0); layer(1); }
      for (i = 0; i < st.length; i++) st[i].next = t0 + (i ? (st[i].first || 4) * (SPACING[name] || 1) + rng() * 8 : 1.2);
      function one(s, i) { var t = s.next; s.next += s.gap(d) * (SPACING[name] || 1); job('ev', [name, variant, i, d, s.arg], function (r) { if (live) emit(r, t, wat, send); }); }
      return {
        advance: function (to, all) { /* one job per tick when live, everything at once when offline */
          for (var i = 0; i < drift.length; i++) while (drift[i].t < to) { drift[i].g.setTargetAtTime(Math.pow(10, (rng() * 6 - 4) / 20), drift[i].t, 1.5 + rng() * 3); drift[i].t += 4 + rng() * 9; }
          for (i = 0; i < st.length; i++) while (st[i].next < to) { one(st[i], i); if (!all) return; }
        },
        skip: function () { var n = ctx.currentTime; for (var i = 0; i < st.length; i++) if (st[i].next < n) st[i].next = n + 0.5 + rng() * 3; },
        setDepth: function (x) { d = clamp(x, 0, 1); wat.frequency.setTargetAtTime(water(d), ctx.currentTime, 0.4); },
        stop: function (fo) {
          live = false; var t = ctx.currentTime, i; fo = fo || 1.2;
          [out.gain, send.gain].forEach(function (g) { var v = g.value; g.cancelScheduledValues(t); g.setValueAtTime(v, t); g.linearRampToValueAtTime(0, t + fo); });
          for (i = 0; i < nodes.length; i++) nodes[i].stop(t + fo + 0.1);
          if (!opts.offline) setTimeout(function () { out.disconnect(); send.disconnect(); }, fo * 1000 + 300);
        }
      };
    }

    function playSfx(name, value, at) {
      var v = value !== undefined ? clamp(value, 0, 1) : 0.5, t = at !== undefined ? at : ctx.currentTime + 0.004, key = name, r, rm = room(cur || 'pool'), g = gen;
      if (name === 'pond_drag') { v = Math.max(0.05, v); if (t < dragT) return; dragT = t + 0.085 + rng() * 0.05; }
      else if (name === 'dp_land' || name === 'dp_pull') key = name + Math.round(v * 5);
      r = next[key]; delete next[key]; if (!r) r = dsp.sfx(name, v); if (!r) return;
      emit(r, t, sfx, rm);
      if (worker && name !== 'pond_drag') job('sfx', [name, v], function (q) { if (g === gen) next[key] = q; }); /* the next one is already different */
    }
    return {
      ctx: ctx, masterGain: mGain, ambientBus: amb, sfxBus: sfx, startPlace: startPlace, playSfx: playSfx,
      warm: function (names) { var g = gen; if (worker) names.forEach(function (n) { if (!next[n]) job('sfx', [n, 0.5], function (q) { if (g === gen) next[n] = q; }); }); },
      setRoom: function (name, v) { cur = roomId(name, v); },
      setTakes: function (t) {
        if (!t) return;
        gen++;
        if (t.space !== undefined) takes.space = t.space;
        if (t.shrimp !== undefined) { takes.shrimp = t.shrimp; delete next.shrimp; }
        dsp.setTakes(takes);
        if (worker) worker.postMessage({ k: 'setTakes', a: [takes] });
      },
      setVolume: function (nv) { vol = clamp(nv, 0, 1); mGain.gain.setTargetAtTime(vol, ctx.currentTime, 0.04); }
    };
  }

  function readPref() { try { return root.localStorage.getItem(KEY) === '1'; } catch (e) { return false; } }
  function writePref(on) { try { root.localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) {} }
  var enabled = false, savedOn = readPref(), engine = null, doc = root.document;
  var place = null, variant = 'A', depth = 0.4, volume = 0.55, bed = null, bedV = '', timer = null, listeners = [];
  function notify() { listeners.forEach(function (f) { try { f(enabled); } catch (e) {} }); }
  function fade(to, s) { var g = engine.masterGain.gain, t = engine.ctx.currentTime, v = g.value; g.cancelScheduledValues(t); g.setValueAtTime(v, t); g.linearRampToValueAtTime(to, t + s); }
  function halt() { clearInterval(timer); timer = null; }
  function tick() { if (bed && enabled && !doc.hidden) bed.advance(engine.ctx.currentTime + 5); }
  function run() { halt(); if (bed) { tick(); timer = setInterval(tick, 450); } }
  function rest(ms, still) { setTimeout(function () { if (still() && engine.ctx.state === 'running') engine.ctx.suspend(); }, ms); }
  function stopBed(s) { halt(); if (bed) { bed.stop(s); bed = null; } }
  function startBed() {
    if (!engine || !enabled || !place) return;
    stopBed(1.8); engine.setRoom(place, variant); bedV = place + variant + ':' + TAKES.space;
    bed = place === 'space' ? spaceBed() : engine.startPlace(place, variant, depth, engine.ctx.currentTime + 0.05, 2.2); run();
  }
  function ensure() {
    var AC = root.AudioContext || root.webkitAudioContext;
    if (engine || !AC) return engine;
    engine = createEngine(new AC({ latencyHint: 'interactive' }), { volume: volume, takes: TAKES }); engine.masterGain.gain.value = 0;
    engine.warm(['bubble', 'splash', 'creature', 'shrimp']);
    doc.addEventListener('visibilitychange', function () {
      if (doc.hidden) { halt(); fade(0, 0.2); rest(300, function () { return doc.hidden; }); }
      else if (enabled) engine.ctx.resume().then(function () { fade(volume, 0.6); if (bed) { bed.skip(); run(); } });
    });
    return engine;
  }

  /* Soft one-off sounds and the music for space. Each visit to space plays the next piece. */
  var SOFT = (function () {
function dive(ctx, dest, when, version, random) {
  const t0 = when != null ? when : ctx.currentTime, rnd = typeof random === 'function' ? random : Math.random, R = (a, b) => a + (b - a) * rnd();
  const big = version === 2 ? 1.18 : version === 3 ? 0.86 : 1;                       // deeper and longer, or lighter and shorter
  const out = ctx.createGain(), top = ctx.createBiquadFilter(); out.gain.value = 0.34; top.type = 'lowpass'; top.frequency.value = 4200; top.Q.value = 0.5; top.connect(out); out.connect(dest);
  const len = 2.6, n = Math.floor(ctx.sampleRate * len), buf = ctx.createBuffer(1, n, ctx.sampleRate), x = buf.getChannelData(0);
  let p = 0; for (let i = 0; i < n; i++) { p = 0.72 * p + 0.28 * (rnd() * 2 - 1); x[i] = p * 1.9; }
  const noise = (t, dur, type, f0, f1, q, pts) => {                                  // filtered water noise with its own shape over time
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = buf; f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(0, t);
    for (const [dt, v] of pts) g.gain.linearRampToValueAtTime(v, t + dt); s.connect(f); f.connect(g); g.connect(top); s.start(t, R(0, len - dur - 0.05)); s.stop(t + dur);
  };
  const tone = (t, f0, f1, atk, dur, a, bend) => {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur * (bend || 1));
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + atk); g.gain.setTargetAtTime(0, t + atk, dur / 4.2); o.connect(g); g.connect(top); o.start(t); o.stop(t + dur * 1.5);
  };
  // 1. The slap, softened: 18 ms to rise, gone in a tenth of a second
  noise(t0, 0.2, 'bandpass', R(1500, 1900), 700, 0.7, [[0.018, 0.62], [0.05, 0.34], [0.2, 0]]);
  // 2. The whoomp: the hollow behind you closes
  const w = t0 + R(0.075, 0.1);
  tone(w, 230 / big, 84 / big, 0.04, 0.40 * big, 0.34); tone(w + 0.02, 98 / big, 52 / big, 0.06, 0.50 * big, 0.17);
  noise(w, 0.55 * big, 'lowpass', 620, 170, 0.8, [[0.05, 0.62], [0.2 * big, 0.30], [0.55 * big, 0]]);
  // 3. Churning water: uneven, getting darker
  const c = t0 + 0.2, L = 1.35 * big, sh = [[0.09, 0.30]]; for (let t = 0.17; t < L - 0.08; t += R(0.05, 0.11)) sh.push([t, 0.40 * Math.pow(1 - t / L, 1.7) * R(0.45, 1.25)]); sh.push([L, 0]);
  noise(c, L, 'bandpass', 1500, 520, 0.55, sh);
  // 4. Bubbles: a dense cloud first, then single round ones that rise and spread out
  const bub = (t, f, a, d) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * R(1.12, 1.6), t + d);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + Math.min(0.012, d * 0.2)); g.gain.setTargetAtTime(0, t + Math.min(0.012, d * 0.2), d / 3.6); o.connect(g); g.connect(top); o.start(t); o.stop(t + d * 1.7); };
  for (let i = 0, m = Math.round(34 * big); i < m; i++) { const u = Math.pow(rnd(), 1.25); bub(t0 + 0.2 + u * 1.15 * big, 330 * Math.pow(4.4, rnd()), R(0.03, 0.085) * (1 - 0.55 * u), R(0.03, 0.085)); }
  let t = t0 + 0.62, f = R(230, 300); for (let i = 0; i < 13; i++) { const u = i / 12; bub(t, f * R(0.88, 1.14), 0.12 * (1 - 0.74 * u), 0.15 - 0.075 * u); if (rnd() < 0.45) bub(t + R(0.045, 0.07), f * R(1.2, 1.5), 0.05 * (1 - 0.7 * u), 0.09); t += R(0.09, 0.17) + 0.07 * u; f *= 1.085; }
  return t - t0 + 0.4;
}
function pop(ctx, dest, when, random) {
  const t0 = (when != null) ? when : ctx.currentTime;
  const rnd = (typeof random === "function") ? random : Math.random;

  const lp = ctx.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.setValueAtTime(2100, t0);
  lp.Q.setValueAtTime(0.7, t0);
  lp.connect(dest);

  // Main round, juicy pop with soft >= 32 ms rise
  const atk = 0.036 + rnd() * 0.008;
  const bodyDur = 0.145 + rnd() * 0.025;
  const body = ctx.createOscillator();
  const bodyGain = ctx.createGain();
  body.type = "sine";
  const fBase = 148 + rnd() * 28;
  const fPeak = 450 + rnd() * 75;
  body.frequency.setValueAtTime(fBase, t0);
  body.frequency.exponentialRampToValueAtTime(fPeak, t0 + atk + 0.018);
  body.frequency.exponentialRampToValueAtTime(260 + rnd() * 40, t0 + bodyDur);

  bodyGain.gain.setValueAtTime(0.0001, t0);
  bodyGain.gain.linearRampToValueAtTime(0.112, t0 + atk);
  bodyGain.gain.exponentialRampToValueAtTime(0.0001, t0 + bodyDur);

  body.connect(bodyGain);
  bodyGain.connect(lp);
  body.start(t0);
  body.stop(t0 + bodyDur + 0.02);

  // Soft juicy overtone
  const juice = ctx.createOscillator();
  const juiceGain = ctx.createGain();
  juice.type = "sine";
  const jDur = 0.115 + rnd() * 0.02;
  juice.frequency.setValueAtTime(fBase * 2.05, t0);
  juice.frequency.exponentialRampToValueAtTime(fPeak * 1.75, t0 + atk + 0.015);
  juice.frequency.exponentialRampToValueAtTime(fPeak * 1.15, t0 + jDur);

  juiceGain.gain.setValueAtTime(0.0001, t0);
  juiceGain.gain.linearRampToValueAtTime(0.032, t0 + atk * 0.95);
  juiceGain.gain.exponentialRampToValueAtTime(0.0001, t0 + jDur);

  juice.connect(juiceGain);
  juiceGain.connect(lp);
  juice.start(t0);
  juice.stop(t0 + jDur + 0.02);

  // Small drops following the pop
  const dropCount = 3 + Math.floor(rnd() * 3);
  let lastEnd = t0 + bodyDur;
  let cursor = t0 + 0.13 + rnd() * 0.03;

  for (let i = 0; i < dropCount; i++) {
    const start = cursor;
    const dur = 0.055 + rnd() * 0.035;
    const dAtk = 0.011 + rnd() * 0.005;
    const f0 = 380 + i * 95 + rnd() * 140;
    const f1 = Math.min(1380, f0 * (1.6 + rnd() * 0.4));
    const amp = (0.04 - i * 0.006) * (0.8 + rnd() * 0.35);

    const drop = ctx.createOscillator();
    const dg = ctx.createGain();
    drop.type = "sine";
    drop.frequency.setValueAtTime(f0, start);
    drop.frequency.exponentialRampToValueAtTime(f1, start + dur);

    dg.gain.setValueAtTime(0.0001, start);
    dg.gain.linearRampToValueAtTime(Math.max(0.012, amp), start + dAtk);
    dg.gain.exponentialRampToValueAtTime(0.0001, start + dur);

    drop.connect(dg);
    dg.connect(lp);
    drop.start(start);
    drop.stop(start + dur + 0.02);

    if (start + dur > lastEnd) lastEnd = start + dur;
    cursor += 0.075 + rnd() * 0.085;
  }

  return (lastEnd - t0) + 0.25;
}
function spacePiece(ctx, dest, name, random) {
  const piece = (name === "neon" || name === "monolith" || name === "drifting") ? name : "wonder";
  const rnd = (typeof random === "function") ? random : Math.random;
  const isOffline = (typeof OfflineAudioContext !== "undefined") && (ctx instanceof OfflineAudioContext);

  let height = 0.5;
  let timerId = null;
  let started = false;
  let stopped = false;

  // Local output chain (no globals)
  const master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, 0);

  const heightFilter = ctx.createBiquadFilter();
  heightFilter.type = "lowpass";
  heightFilter.Q.setValueAtTime(0.65, 0);
  heightFilter.frequency.setValueAtTime(1600, 0);

  const safetyLP = ctx.createBiquadFilter();
  safetyLP.type = "lowpass";
  safetyLP.Q.setValueAtTime(0.7, 0);
  safetyLP.frequency.setValueAtTime(2400, 0);

  master.connect(heightFilter);
  heightFilter.connect(safetyLP);
  safetyLP.connect(dest);

  // Optional local damped echo for neon and drifting
  let echoIn = null;
  let echoFeedback = null;
  if (piece === "neon" || piece === "drifting") {
    const delay = ctx.createDelay(2.0);
    delay.delayTime.setValueAtTime(piece === "neon" ? 0.74 : 0.61, 0);
    const fb = ctx.createGain();
    fb.gain.setValueAtTime(piece === "neon" ? 0.44 : 0.34, 0);
    const damp = ctx.createBiquadFilter();
    damp.type = "lowpass";
    damp.frequency.setValueAtTime(piece === "neon" ? 1150 : 1350, 0);
    const wet = ctx.createGain();
    wet.gain.setValueAtTime(piece === "neon" ? 0.52 : 0.4, 0);

    delay.connect(damp);
    damp.connect(fb);
    fb.connect(delay);
    damp.connect(wet);
    wet.connect(master);

    echoIn = delay;
    echoFeedback = fb;
  }

  const updateFilterForHeight = (atTime) => {
    const baseMin = piece === "monolith" ? 1150 : 950;
    const span = piece === "monolith" ? 750 : 1250;
    const freq = baseMin + height * span;
    if (isOffline) {
      heightFilter.frequency.setValueAtTime(freq, atTime);
    } else {
      heightFilter.frequency.setTargetAtTime(freq, atTime, 0.35);
    }
  };

  // Piece-specific non-repeating state
  let tA = 0;
  let tB = 0;
  let tC = 0;
  let stepA = 0;
  let stepB = 0;
  let stepC = 0;
  let prevIdx = -1;

  const pickIndex = (len) => {
    let idx = Math.floor(rnd() * len);
    if (idx === prevIdx) idx = (idx + 1 + Math.floor(rnd() * (len - 1))) % len;
    prevIdx = idx;
    return idx;
  };

  // --- WONDER: slow pipe organ swell + soft repeating figure high above ---
  const wonderChords = [
    [146.83, 220.00, 329.63], // D3 A3 E4
    [164.81, 246.94, 369.99], // E3 B3 F#4
    [130.81, 196.00, 293.66], // C3 G3 D4
    [110.00, 164.81, 246.94], // A2 E3 B3
    [123.47, 185.00, 293.66], // B2 F#3 D4
    [174.61, 261.63, 392.00], // F3 C4 G4
    [138.59, 207.65, 329.63]  // C#3 G#3 E4
  ];
  const wonderHighSets = [
    [880.00, 1174.66, 1318.51, 987.77],
    [987.77, 1318.51, 1479.98, 1174.66],
    [783.99, 1174.66, 1318.51, 880.00],
    [1046.50, 1318.51, 1567.98, 1174.66],
    [880.00, 1108.73, 1318.51, 1479.98]
  ];

  const scheduleWonderOrgan = (start) => {
    const chord = wonderChords[pickIndex(wonderChords.length)];
    const swellUp = 3.8 + rnd() * 1.8;
    const hold = 1.4 + rnd() * 1.6;
    const swellDown = 4.2 + rnd() * 2.0;
    const dur = swellUp + hold + swellDown;
    const detuneShift = (stepA % 3 === 0 ? 1.0 : (stepA % 3 === 1 ? 1.0012 : 0.9988));
    stepA++;

    const organLP = ctx.createBiquadFilter();
    organLP.type = "lowpass";
    organLP.frequency.setValueAtTime(750 + height * 550, start);
    organLP.Q.setValueAtTime(0.6, start);
    organLP.connect(master);

    const harm = [
      { mult: 1, amp: 0.022 },
      { mult: 2, amp: 0.0075 },
      { mult: 3, amp: 0.0028 }
    ];

    for (let n = 0; n < chord.length; n++) {
      const fBase = chord[n] * detuneShift;
      for (let h = 0; h < harm.length; h++) {
        const freq = fBase * harm[h].mult;
        if (freq > 1800) continue;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, start);

        const peak = harm[h].amp * (0.85 + rnd() * 0.25);
        g.gain.setValueAtTime(0.0001, start);
        g.gain.linearRampToValueAtTime(peak, start + swellUp);
        g.gain.setValueAtTime(peak * 0.94, start + swellUp + hold);
        g.gain.linearRampToValueAtTime(0.0001, start + dur);

        osc.connect(g);
        g.connect(organLP);
        osc.start(start);
        osc.stop(start + dur + 0.05);
      }
    }

    const rest = 5.5 + rnd() * 4.5 + (stepA % 2) * 1.3;
    return start + dur + rest;
  };

  const scheduleWonderFigure = (start) => {
    const set = wonderHighSets[(stepB + Math.floor(rnd() * 2)) % wonderHighSets.length];
    const repeats = 4 + (stepB % 3);
    const spacing = 0.62 + rnd() * 0.24;
    const rot = stepB % set.length;
    stepB++;

    for (let i = 0; i < repeats; i++) {
      const nt = start + i * spacing + (rnd() - 0.5) * 0.03;
      const freq = set[(i + rot) % set.length];
      const noteDur = 1.6 + rnd() * 0.7;
      const amp = (0.009 + height * 0.005) * (0.75 + 0.25 * Math.sin(Math.PI * (i + 0.5) / repeats));

      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, nt);

      g.gain.setValueAtTime(0.0001, nt);
      g.gain.linearRampToValueAtTime(amp, nt + 0.06);
      g.gain.exponentialRampToValueAtTime(0.0001, nt + noteDur);

      osc.connect(g);
      g.connect(master);
      osc.start(nt);
      osc.stop(nt + noteDur + 0.04);
    }

    const phraseLen = repeats * spacing + 1.8;
    return start + phraseLen + 8.5 + rnd() * 7.5;
  };

  // --- NEON: warm detuned analog pads with slow glide and long echo ---
  const neonPairs = [
    [[130.81, 196.00], [146.83, 220.00]],
    [[146.83, 220.00], [174.61, 261.63]],
    [[116.54, 174.61], [130.81, 207.65]],
    [[155.56, 233.08], [130.81, 196.00]],
    [[174.61, 246.94], [146.83, 220.00]],
    [[110.00, 164.81], [123.47, 196.00]]
  ];

  const scheduleNeonPad = (start) => {
    const pair = neonPairs[pickIndex(neonPairs.length)];
    const atk = 3.2 + rnd() * 1.4;
    const glideDur = 2.8 + rnd() * 1.4;
    const rel = 3.5 + rnd() * 1.8;
    const dur = atk + glideDur + rel;
    stepA++;

    const padLP = ctx.createBiquadFilter();
    padLP.type = "lowpass";
    padLP.Q.setValueAtTime(1.4, start);
    padLP.frequency.setValueAtTime(340 + height * 240, start);
    padLP.frequency.exponentialRampToValueAtTime(680 + height * 480, start + atk + glideDur * 0.6);
    padLP.frequency.exponentialRampToValueAtTime(300 + height * 180, start + dur);

    padLP.connect(master);
    if (echoIn) padLP.connect(echoIn);

    for (let v = 0; v < 2; v++) {
      const fA = pair[0][v];
      const fB = pair[1][v];
      const detunes = [-6.5 - rnd() * 2.5, 6.5 + rnd() * 2.5];
      for (let d = 0; d < 2; d++) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = d === 0 ? "triangle" : "sawtooth";
        osc.detune.setValueAtTime(detunes[d], start);
        osc.frequency.setValueAtTime(fA, start);
        osc.frequency.setValueAtTime(fA, start + atk * 0.75);
        osc.frequency.exponentialRampToValueAtTime(fB, start + atk * 0.75 + glideDur);

        const peak = (d === 0 ? 0.017 : 0.0085) * (0.85 + rnd() * 0.25);
        g.gain.setValueAtTime(0.0001, start);
        g.gain.linearRampToValueAtTime(peak, start + atk);
        g.gain.setValueAtTime(peak * 0.85, start + atk + glideDur * 0.8);
        g.gain.linearRampToValueAtTime(0.0001, start + dur);

        osc.connect(g);
        g.connect(padLP);
        osc.start(start);
        osc.stop(start + dur + 0.06);
      }
    }

    const rest = 7.5 + rnd() * 5.0 + (stepA % 3) * 1.1;
    return start + dur + rest;
  };

  // --- MONOLITH: distant wordless voices (formant filters) in close clusters ---
  const monolithClusters = [
    [174.61, 196.00, 233.08], // F3 G3 Bb3
    [164.81, 185.00, 220.00], // E3 F#3 A3
    [146.83, 164.81, 220.00], // D3 E3 A3
    [196.00, 220.00, 261.63], // G3 A3 C4
    [155.56, 174.61, 233.08], // Eb3 F3 Bb3
    [138.59, 164.81, 196.00]  // C#3 E3 G3
  ];
  const vowels = [
    [300, 780],  // oo
    [430, 920],  // oh
    [520, 1140], // uh
    [620, 1100]  // ah
  ];

  const scheduleMonolithChoir = (start) => {
    const cluster = monolithClusters[pickIndex(monolithClusters.length)];
    const vStart = vowels[stepA % vowels.length];
    const vEnd = vowels[(stepA + 1 + Math.floor(rnd() * 2)) % vowels.length];
    const atk = 4.2 + rnd() * 1.8;
    const hold = 1.6 + rnd() * 1.8;
    const rel = 4.4 + rnd() * 2.0;
    const dur = atk + hold + rel;
    stepA++;

    const f1 = ctx.createBiquadFilter();
    f1.type = "bandpass";
    f1.Q.setValueAtTime(5.2, start);
    f1.frequency.setValueAtTime(vStart[0], start);
    f1.frequency.exponentialRampToValueAtTime(vEnd[0], start + dur * 0.85);

    const f2 = ctx.createBiquadFilter();
    f2.type = "bandpass";
    f2.Q.setValueAtTime(6.2, start);
    f2.frequency.setValueAtTime(vStart[1] * (0.92 + height * 0.16), start);
    f2.frequency.exponentialRampToValueAtTime(vEnd[1] * (0.92 + height * 0.16), start + dur * 0.85);

    const g1 = ctx.createGain();
    g1.gain.setValueAtTime(0.9, start);
    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.5, start);

    f1.connect(g1);
    f2.connect(g2);
    g1.connect(master);
    g2.connect(master);

    const voiceCount = (stepA % 4 === 0) ? 2 : 3;
    for (let i = 0; i < voiceCount; i++) {
      const fBase = cluster[i];
      const driftRatio = (i === 1) ? (rnd() > 0.5 ? 1.059 : 0.944) : (0.997 + rnd() * 0.006);

      const osc = ctx.createOscillator();
      const vg = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(fBase, start);
      osc.frequency.setValueAtTime(fBase, start + atk * 0.8);
      osc.frequency.exponentialRampToValueAtTime(fBase * driftRatio, start + atk + hold + rel * 0.5);

      const peak = 0.056 * (0.85 + rnd() * 0.25);
      vg.gain.setValueAtTime(0.0001, start);
      vg.gain.linearRampToValueAtTime(peak, start + atk + i * 0.35);
      vg.gain.setValueAtTime(peak * 0.9, start + atk + hold);
      vg.gain.linearRampToValueAtTime(0.0001, start + dur);

      osc.connect(vg);
      vg.connect(f1);
      vg.connect(f2);
      osc.start(start);
      osc.stop(start + dur + 0.06);
    }

    const rest = 6.5 + rnd() * 5.0 + (stepA % 2) * 1.4;
    return start + dur + rest;
  };

  // --- DRIFTING: lonely glass/EP note, very low hum, faint distant radio chirps ---
  const driftNotes = [293.66, 329.63, 369.99, 440.00, 493.88, 554.37, 659.25, 739.99];
  const humPitches = [55.0, 61.74, 65.41, 73.42];

  const scheduleDriftHum = (start) => {
    const f = humPitches[stepA % humPitches.length] * (0.996 + rnd() * 0.008);
    const atk = 4.5 + rnd() * 2.0;
    const rel = 4.8 + rnd() * 2.2;
    const dur = atk + rel;
    stepA++;

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(f, start);

    const peak = 0.025 * (0.85 + rnd() * 0.25);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(peak, start + atk);
    g.gain.linearRampToValueAtTime(0.0001, start + dur);

    osc.connect(g);
    g.connect(master);
    osc.start(start);
    osc.stop(start + dur + 0.05);

    const rest = 9.0 + rnd() * 6.5;
    return start + dur + rest;
  };

  const scheduleDriftNote = (start) => {
    const f = driftNotes[pickIndex(driftNotes.length)];
    const dur = 3.8 + rnd() * 1.8;
    const peak = (0.024 + height * 0.006) * (0.8 + rnd() * 0.3);
    stepB++;

    // Fundamental (warm electric piano / glass body)
    const osc1 = ctx.createOscillator();
    const g1 = ctx.createGain();
    osc1.type = "sine";
    osc1.frequency.setValueAtTime(f, start);
    g1.gain.setValueAtTime(0.0001, start);
    g1.gain.linearRampToValueAtTime(peak, start + 0.04);
    g1.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc1.connect(g1);
    g1.connect(master);
    if (echoIn) g1.connect(echoIn);
    osc1.start(start);
    osc1.stop(start + dur + 0.05);

    // Tine / glass overtone (decays faster)
    const overtoneFreq = f * (stepB % 3 === 0 ? 3.0 : 2.0);
    if (overtoneFreq < 2100) {
      const osc2 = ctx.createOscillator();
      const g2 = ctx.createGain();
      osc2.type = "sine";
      osc2.frequency.setValueAtTime(overtoneFreq * 1.002, start);
      g2.gain.setValueAtTime(0.0001, start);
      g2.gain.linearRampToValueAtTime(peak * 0.28, start + 0.032);
      g2.gain.exponentialRampToValueAtTime(0.0001, start + 0.75);
      osc2.connect(g2);
      g2.connect(master);
      osc2.start(start);
      osc2.stop(start + 0.8);
    }

    return start + 6.5 + rnd() * 7.5;
  };

  const scheduleDriftChirp = (start) => {
    const pips = 2 + (stepC % 2);
    const baseF = 820 + rnd() * 520;
    stepC++;

    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(baseF * 1.05, start);
    bp.Q.setValueAtTime(2.6, start);
    bp.connect(master);
    if (echoIn) bp.connect(echoIn);

    for (let i = 0; i < pips; i++) {
      const pt = start + i * (0.11 + rnd() * 0.05);
      const pdur = 0.055 + rnd() * 0.03;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      const f0 = baseF * (1 + i * 0.08);
      osc.frequency.setValueAtTime(f0, pt);
      osc.frequency.exponentialRampToValueAtTime(Math.min(1850, f0 * (1.06 + rnd() * 0.14)), pt + pdur);

      const amp = 0.009 + height * 0.004;
      g.gain.setValueAtTime(0.0001, pt);
      g.gain.linearRampToValueAtTime(amp, pt + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, pt + pdur);

      osc.connect(g);
      g.connect(bp);
      osc.start(pt);
      osc.stop(pt + pdur + 0.02);
    }

    return start + 13.0 + rnd() * 11.0;
  };

  const scheduleUntil = (horizon) => {
    if (stopped) return;
    if (piece === "wonder") {
      while (tA < horizon) tA = scheduleWonderOrgan(tA);
      while (tB < horizon) tB = scheduleWonderFigure(tB);
    } else if (piece === "neon") {
      while (tA < horizon) tA = scheduleNeonPad(tA);
    } else if (piece === "monolith") {
      while (tA < horizon) tA = scheduleMonolithChoir(tA);
    } else {
      while (tA < horizon) tA = scheduleDriftHum(tA);
      while (tB < horizon) tB = scheduleDriftNote(tB);
      while (tC < horizon) tC = scheduleDriftChirp(tC);
    }
  };

  return {
    start(when) {
      if (started || stopped) return;
      started = true;
      const t0 = (when != null) ? when : ctx.currentTime;
      updateFilterForHeight(t0);

      // 6-second fade in
      master.gain.cancelScheduledValues(t0);
      master.gain.setValueAtTime(0.0001, t0);
      master.gain.linearRampToValueAtTime(1.0, t0 + 6.0);

      // Stagger voice start times slightly
      tA = t0 + 0.2;
      tB = t0 + (piece === "wonder" ? 4.2 + rnd() * 2.5 : 2.6 + rnd() * 2.0);
      tC = t0 + 8.5 + rnd() * 5.0;

      if (isOffline) {
        const maxDur = Math.min(120, ctx.length / ctx.sampleRate - t0);
        const end = t0 + maxDur;
        scheduleUntil(end - 1.5);
        master.gain.setValueAtTime(1.0, Math.max(t0 + 6.0, end - 2.0));
        master.gain.linearRampToValueAtTime(0.0001, end);
      } else {
        scheduleUntil(t0 + 6.0);
        timerId = setInterval(() => {
          if (stopped) return;
          scheduleUntil(ctx.currentTime + 6.0);
        }, 1000);
      }
    },

    stop(fadeSeconds) {
      if (stopped) return;
      stopped = true;
      if (timerId !== null) {
        clearInterval(timerId);
        timerId = null;
      }
      if (isOffline) return;
      const fade = Math.max(0.03, (fadeSeconds != null) ? fadeSeconds : 1.5);
      const now = ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), now);
      master.gain.linearRampToValueAtTime(0.0001, now + fade);
      if (echoFeedback) {
        echoFeedback.gain.cancelScheduledValues(now);
        echoFeedback.gain.setValueAtTime(echoFeedback.gain.value, now);
        echoFeedback.gain.linearRampToValueAtTime(0.0001, now + fade);
      }
    },

    setHeight(h) {
      height = Math.max(0, Math.min(1, Number(h) || 0));
      if (started && !stopped) {
        updateFilterForHeight(ctx.currentTime);
      }
    }
  };
}
  return { dive: dive, pop: pop, spacePiece: spacePiece };
  })();
  var SPACE_MUSIC = ['wonder', 'drifting', 'neon'], spaceAt = Math.floor(Math.random() * 3);
  function spaceBed() {
    var p = SOFT.spacePiece(engine.ctx, engine.masterGain, SPACE_MUSIC[spaceAt++ % 3], Math.random);
    p.setHeight(depth); p.start(engine.ctx.currentTime + 0.05);
    return { advance: function () {}, skip: function () {}, setDepth: function (d) { p.setHeight(d); }, stop: function (s) { p.stop(Math.max(s, 2.5)); } };
  }

  var OceanSound = {
    isOn: function () { return enabled; },
    wasEnabled: function () { return savedOn; },
    on: function () {
      if (enabled) return true; if (!ensure()) return false;
      enabled = savedOn = true; writePref(true);
      if (engine.ctx.state !== 'running') engine.ctx.resume().catch(function () {});
      fade(volume, 0.4); startBed(); notify(); return true;
    },
    off: function () {
      enabled = savedOn = false; writePref(false); stopBed(0.5);
      if (engine) { fade(0, 0.45); rest(700, function () { return !enabled; }); }
      notify(); return false;
    },
    toggle: function () { return enabled ? this.off() : this.on(); },
    place: function (name, d, v) {
      if (d !== undefined) depth = clamp(d, 0, 1);
      if (v === 'A' || v === 'B') variant = v;
      if (!name || name === 'none' || name === 'off') return this.stop();
      if (!PLACES[name]) return;
      place = name; if (!enabled) return;
      if (!bed || bedV !== place + variant + ':' + TAKES.space) startBed(); else bed.setDepth(depth);
    },
    setDepth: function (d) { depth = clamp(d, 0, 1); if (enabled && bed) bed.setDepth(depth); },
    setVariant: function (v) { if ((v === 'A' || v === 'B') && v !== variant) { variant = v; startBed(); } },
    setVolume: function (v) { volume = clamp(v, 0, 1); if (engine && enabled) engine.setVolume(volume); },
    play: function (name, val) {
      if (!enabled || !engine || doc.hidden) return;
      if (engine.ctx.state === 'suspended') engine.ctx.resume().catch(function () {});
      var now = engine.ctx.currentTime + 0.03;
      if (name === 'splash') SOFT.dive(engine.ctx, engine.masterGain, now, 1 + Math.floor(Math.random() * 3), Math.random);
      else if (name === 'pop') SOFT.pop(engine.ctx, engine.masterGain, now, Math.random);
      else engine.playSfx(name === 'whale_click' ? 'bubble' : name, val);
    },
    stop: function () { place = null; stopBed(1); if (engine) engine.setRoom(null); },
    onChange: function (fn) { if (typeof fn === 'function') listeners.push(fn); },
    mountButton: function (el) {
      if (!doc || !el) return null;
      var b = doc.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', 'Site sound');
      b.style.cssText = 'cursor:pointer;background:rgba(12,28,48,.88);color:#d2e4f7;border:1px solid rgba(130,175,220,.35);border-radius:999px;padding:6px 12px;font:13px/1 system-ui,sans-serif';
      function draw(on) { b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.textContent = on ? '\uD83D\uDD0A Sound on' : '\uD83D\uDD07 Sound off'; }
      function arm(e) {
        doc.removeEventListener('pointerdown', arm, true); doc.removeEventListener('keydown', arm, true);
        if (savedOn && !enabled && !b.contains(e.target)) OceanSound.on();
      }
      draw(enabled); b.addEventListener('click', function () { OceanSound.toggle(); });
      if (savedOn && !enabled) { doc.addEventListener('pointerdown', arm, true); doc.addEventListener('keydown', arm, true); }
      this.onChange(draw); el.appendChild(b); return b;
    },
    _createEngine: createEngine, _DSP: DSP, _takes: TAKES
  };
  root.OceanSound = OceanSound;
  if (typeof module !== 'undefined' && module.exports) module.exports = OceanSound;
})(typeof window !== 'undefined' ? window : globalThis);
