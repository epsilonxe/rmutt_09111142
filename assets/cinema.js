/* Cinematic hero backdrop: six calculus scenes drawn on one canvas behind the hero text.
   - Each scene runs DUR ms (fade in, animate, fade out); the caption card under the graphics shows the unit,
     an application, and the formula typeset by KaTeX (plain text if KaTeX did not load).
   - Pauses while the hero is off-screen or the tab is hidden. prefers-reduced-motion draws one still frame.
   - Test hook: #still=<scene>,<ms> draws that single frame and stops (headless screenshots).            */
(function () {
  "use strict";
  var hero = document.querySelector(".hero"), cv = document.getElementById("cine"), card = document.getElementById("cine-card");
  if (!hero || !cv || !cv.getContext) return;
  var ctx = cv.getContext("2d");
  var TAU = Math.PI * 2, PI = Math.PI, DUR = 10500, FADE = 900;
  var CY = "94,231,255", MG = "255,95,210", AM = "255,180,84", WH = "232,246,255";
  var rgba = function (c, a) { return "rgba(" + c + "," + a + ")"; };
  var cl = function (x) { return x < 0 ? 0 : x > 1 ? 1 : x; };
  var ease = function (x) { x = cl(x); return x * x * (3 - 2 * x); };
  var mix = function (a, b, t) { return a + (b - a) * t; };
  var rngSeed = 7;
  var rnd = function () { rngSeed = (rngSeed * 1664525 + 1013904223) >>> 0; return rngSeed / 4294967296; };

  var E = { W: 0, H: 0, dpr: 1, cx: 0, cy: 0, R: 0, cy0: 0, R0: 0, narrow: false };
  function layout() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2), w = hero.clientWidth, h = hero.clientHeight;
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    E.dpr = dpr; E.W = cv.width; E.H = cv.height; E.narrow = w < 1080;
    if (E.narrow) { E.cx = E.W * .5; E.cy = E.H * .55; E.R = Math.min(E.W * .42, E.H * .3); }
    else { E.cx = E.W * .72; E.cy = E.H * .32; E.R = Math.min(E.H * .235, E.W * .18); }
    E.cy0 = E.cy; E.R0 = E.R;
  }

  /* ---------- drawing helpers (device pixels) ---------- */
  function line(pts, col, a, w, blur) {   /* pts: flat [x0,y0,x1,y1,...] */
    if (pts.length < 4) return;
    ctx.beginPath(); ctx.moveTo(pts[0], pts[1]);
    for (var i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
    ctx.strokeStyle = rgba(col, a); ctx.lineWidth = w * E.dpr;
    ctx.shadowColor = rgba(col, 1); ctx.shadowBlur = blur * E.dpr; ctx.stroke(); ctx.shadowBlur = 0;
  }
  function dot(x, y, r, col, a, blur) {
    ctx.beginPath(); ctx.arc(x, y, r * E.dpr, 0, TAU); ctx.fillStyle = rgba(col, a);
    ctx.shadowColor = rgba(col, 1); ctx.shadowBlur = blur * E.dpr; ctx.fill(); ctx.shadowBlur = 0;
  }
  function glow(x, y, r, col, a) {
    var g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rgba(col, a)); g.addColorStop(.4, rgba(col, a * .35)); g.addColorStop(1, rgba(col, 0));
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function text(str, x, y, col, a, size) {   /* glowing italic math text, like the formula card */
    ctx.font = "italic " + (size || 10) * 1.3 * E.dpr + "px KaTeX_Main, 'Times New Roman', Georgia, serif";
    ctx.fillStyle = rgba(WH, a); ctx.shadowColor = rgba(col, 1); ctx.shadowBlur = 9 * E.dpr; ctx.fillText(str, x, y); ctx.shadowBlur = 0;
  }
  function arrow(x0, y0, x1, y1, col, a, w) {
    line([x0, y0, x1, y1], col, a, w, 8);
    var ang = Math.atan2(y1 - y0, x1 - x0), h = 6 * E.dpr;
    line([x1 - h * Math.cos(ang - .45), y1 - h * Math.sin(ang - .45), x1, y1, x1 - h * Math.cos(ang + .45), y1 - h * Math.sin(ang + .45)], col, a, w, 8);
  }

  /* ---------- shared star field ---------- */
  var STARS = [], i0;
  for (i0 = 0; i0 < 190; i0++) STARS.push({ x: rnd(), y: rnd(), z: .2 + rnd() * .8, p: rnd() * TAU });
  function stars(g) {
    var n = E.narrow ? 100 : STARS.length;
    ctx.shadowBlur = 0;
    for (var i = 0; i < n; i++) {
      var s = STARS[i], x = (((s.x - g * 0.0000085 * s.z) % 1) + 1) % 1, a = (.18 + .5 * s.z) * (.65 + .35 * Math.sin(g * .0016 * s.z + s.p));
      ctx.fillStyle = rgba(WH, a); var z = Math.max(1, s.z * 1.7 * E.dpr); ctx.fillRect(x * E.W, s.y * E.H, z, z);
    }
  }

  /* ---------- 1. polar: spiral galaxy, r = a e^{b theta} ---------- */
  var GAL = [];
  for (i0 = 0; i0 < 340; i0++) GAL.push({ t: rnd() * 5 * PI, k: i0 & 1, dr: (rnd() + rnd() + rnd() - 1.5) * .45, dp: (rnd() + rnd() - 1) * .3, sz: .5 + rnd() * 1.4, c: rnd() < .22 ? MG : rnd() < .55 ? CY : WH });
  function sGalaxy(s) {
    var R = E.R, tilt = .6, rot = s * .09, b = .2, a = R / Math.exp(b * 5 * PI), th = 5 * PI * ease(s / 6.4), i, k, p;
    var P = function (r, ang) { ang += rot; return [E.cx + r * Math.cos(ang), E.cy - r * Math.sin(ang) * tilt]; };
    for (k = 1; k <= 3; k++) { var ring = []; for (i = 0; i <= 72; i++) { p = P(R * k / 3, TAU * i / 72); ring.push(p[0], p[1]); } line(ring, CY, .12, .8, 0); }
    for (i = 0; i < 12; i++) { p = P(R, TAU * i / 12); line([E.cx, E.cy, p[0], p[1]], CY, .07, .8, 0); }
    for (k = 0; k < 2; k++) {
      var arm = []; for (i = 0; i <= 140; i++) { var t = th * i / 140; p = P(a * Math.exp(b * t), t + k * PI); arm.push(p[0], p[1]); }
      line(arm, CY, .85, 2, 16); line(arm, WH, .55, .8, 0);
    }
    for (i = 0; i < GAL.length; i++) {
      var g = GAL[i]; if (g.t > th) continue;
      var r = a * Math.exp(b * g.t); p = P(r * (1 + g.dr), g.t + g.k * PI + g.dp);
      dot(p[0], p[1], g.sz, g.c, cl((th - g.t) / .9) * .9, 6);
    }
    p = P(0, 0); glow(p[0], p[1], R * .3, AM, .7); dot(p[0], p[1], 3, WH, .95, 18);
    var tip = P(a * Math.exp(b * th), th); line([p[0], p[1], tip[0], tip[1]], AM, .85, 1.2, 10); dot(tip[0], tip[1], 3, AM, 1, 14);
    text("θ = " + (th / PI).toFixed(2) + "π", E.cx + R * .7, E.cy + R * .62, CY, .8, 11);
  }

  /* ---------- 2. parametric: slingshot, x = a cosh t, y = b sinh t ---------- */
  function sSling(s) {
    var a = 1, b = 1.3, c = Math.sqrt(a * a + b * b), sc = E.R / 3.2, i;
    var P = function (x, y) { return [E.cx + (x - 1.6) * sc * .95, E.cy - y * sc]; };
    var full = []; for (i = 0; i <= 80; i++) { var q = -2 + 4 * i / 80, p = P(a * Math.cosh(q), b * Math.sinh(q)); full.push(p[0], p[1]); }
    ctx.setLineDash([4 * E.dpr, 7 * E.dpr]); line(full, CY, .22, 1, 0); ctx.setLineDash([]);
    var pl = P(c, 0);
    for (i = 1; i <= 3; i++) { ctx.beginPath(); ctx.arc(pl[0], pl[1], E.R * .11 * i * 1.5, 0, TAU); ctx.strokeStyle = rgba(CY, .12 / i + .03); ctx.lineWidth = E.dpr; ctx.stroke(); }
    glow(pl[0], pl[1], E.R * .5, CY, .55); dot(pl[0], pl[1], E.R * .075 / E.dpr, WH, .95, 26);
    var sp = -1.9 + 3.8 * ease(s / 8.6), trail = [], j;
    for (j = 0; j <= 40; j++) { var qq = Math.max(-1.9, sp - 1.6 * (1 - j / 40)), pp = P(a * Math.cosh(qq), b * Math.sinh(qq)); trail.push(pp[0], pp[1]); }
    for (j = 0; j < 4; j++) line(trail.slice(j * 20, j * 20 + 22), AM, .25 + j * .22, 2.4, 14);
    var pr = P(a * Math.cosh(sp), b * Math.sinh(sp)), vx = a * Math.sinh(sp), vy = b * Math.cosh(sp), vl = Math.sqrt(vx * vx + vy * vy);
    arrow(pr[0], pr[1], pr[0] + vx / vl * E.R * .42, pr[1] - vy / vl * E.R * .42, CY, .95, 1.6);
    dot(pr[0], pr[1], 3.4, WH, 1, 18);
    text("|v| = " + (vl * 6.2).toFixed(1) + " km/s", pr[0] + 10 * E.dpr, pr[1] + 18 * E.dpr, AM, .85, 11);
  }

  /* ---------- 3. vector-valued: double-helix tunnel with the Frenet frame ---------- */
  function sHelix(s) {
    var R = E.R, cz = s * 1.1, roll = s * .12, cr = Math.cos(roll), sr = Math.sin(roll), i;
    var Q = function (x, y, z) { var d = z - cz + 1.7; if (d < .5) return null; var f = R * .85 / d; return [E.cx + (x * cr - y * sr) * f, E.cy + (x * sr + y * cr) * f * .8, d]; };
    for (i = 0; i < 56; i++) {   /* warp streaks */
      var ph = i * 2.399, rr = 1.5 + (i % 7) * .35, dd = 12.3 - ((i * .83 + s * 2.6) % 12), p0 = Q(rr * Math.cos(ph), rr * Math.sin(ph), cz - 1.7 + dd), p1 = Q(rr * Math.cos(ph), rr * Math.sin(ph), cz - 1.7 + dd + .7);
      if (p0 && p1 && Math.abs(p0[0] - E.cx) < R * 1.5 && Math.abs(p0[1] - E.cy) < R * 1.2) line([p0[0], p0[1], p1[0], p1[1]], i % 5 ? CY : MG, .5 * (1 - dd / 12.5), 1, 0);
    }
    var t0 = cz - .5, n = 220, strand, k, chunk;
    for (strand = 0; strand < 2; strand++) {
      var sg = strand ? -1 : 1, pts = [];
      for (k = 0; k <= n; k++) { var t = t0 + 13.5 * k / n, q = Q(sg * Math.cos(t), sg * Math.sin(t), t); pts.push(q); }
      for (chunk = 0; chunk < 22; chunk++) {
        var seg = []; for (k = chunk * 10; k <= chunk * 10 + 10 && k <= n; k++) if (pts[k]) seg.push(pts[k][0], pts[k][1]);
        var dm = pts[Math.min(n, chunk * 10 + 5)]; if (!dm) continue;
        line(seg, strand ? MG : CY, cl(1.1 - dm[2] / 14), 2.2, 12);
      }
    }
    var tr = Math.ceil(t0 / .45) * .45;
    for (; tr < t0 + 13.5; tr += .45) {
      var qa = Q(Math.cos(tr), Math.sin(tr), tr), qb = Q(-Math.cos(tr), -Math.sin(tr), tr);
      if (qa && qb) line([qa[0], qa[1], qb[0], qb[1]], WH, .32 * cl(1 - qa[2] / 12), .8, 0);
    }
    var tc = cz + .5, c = Math.cos(tc), sn = Math.sin(tc), o = Q(c, sn, tc), q2 = Math.SQRT1_2;
    if (o) {
      var fr = [[-sn * q2, c * q2, q2, CY, "T"], [-c, -sn, 0, MG, "N"], [sn * q2, -c * q2, q2, AM, "B"]];
      for (k = 0; k < 3; k++) {
        var v = fr[k], e = Q(c + v[0] * .62, sn + v[1] * .62, tc + v[2] * .62);
        if (e) { arrow(o[0], o[1], e[0], e[1], v[3], .95, 1.8); text(v[4], e[0] + 5 * E.dpr, e[1] - 4 * E.dpr, v[3], .95, 11); }
      }
      dot(o[0], o[1], 4, WH, 1, 20);
    }
  }

  /* ---------- 4. 3D surface: gravity well z = -k / sqrt(x^2 + y^2) ---------- */
  function sWell(s) {
    var yaw = s * .18 + .4, EL = .62, ce = Math.cos(EL), se = Math.sin(EL), sc = E.R * .3, cy0 = E.cy - .3 * sc, i, k;
    var zf = function (r) { return -.9 / Math.sqrt(r * r + .05); };
    var W = function (x, y, z) { var X = x * Math.cos(yaw) - y * Math.sin(yaw), Y = x * Math.sin(yaw) + y * Math.cos(yaw); return [E.cx + X * sc, cy0 - (Y * se + z * ce) * sc]; };
    var heat = function (r) { return r < 1 ? MG : r < 1.8 ? AM : CY; };
    var radii = [.3, .45, .65, .9, 1.2, 1.55, 1.95, 2.4, 2.9];
    for (k = 0; k < 24; k++) {
      var m = [], a = TAU * k / 24; for (i = 0; i <= 36; i++) { var r = .3 + 2.7 * i / 36, p = W(r * Math.cos(a), r * Math.sin(a), zf(r)); m.push(p[0], p[1]); }
      line(m, CY, .38, 1, 6);
    }
    for (k = 0; k < radii.length; k++) {
      var rr = radii[k], ring = []; for (i = 0; i <= 72; i++) { var p2 = W(rr * Math.cos(TAU * i / 72), rr * Math.sin(TAU * i / 72), zf(rr)); ring.push(p2[0], p2[1]); }
      line(ring, heat(rr), .75, 1.4, 10);
    }
    var bot = W(0, 0, zf(.3)); glow(bot[0], bot[1], E.R * .5, AM, .55); dot(bot[0], bot[1], 3, WH, 1, 22);
    var rOf = function (t) { return 2.8 - 2.3 * ease(t / 9.2); }, thOf = function (t) { return 1.4 * t + .12 * t * t; }, trail = [];
    for (i = 0; i <= 60; i++) { var tt = s - i * .06; if (tt < 0) break; var r3 = rOf(tt), q = W(r3 * Math.cos(thOf(tt)), r3 * Math.sin(thOf(tt)), zf(r3) + .05); trail.unshift(q[1]); trail.unshift(q[0]); }
    for (i = 0; i < 5; i++) line(trail.slice(Math.floor(trail.length / 5 * i / 2) * 2, Math.floor(trail.length / 5 * (i + 1) / 2) * 2 + 2), WH, .15 + i * .18, 2, 10);
    var r0 = rOf(s), pb = W(r0 * Math.cos(thOf(s)), r0 * Math.sin(thOf(s)), zf(r0) + .05); dot(pb[0], pb[1], 4, WH, 1, 20);
  }

  /* ---------- 5. gradient: terrain scan, drone climbs along grad f ---------- */
  var T5 = null;
  function f5(x, y) {
    return Math.exp(-((x - .6) * (x - .6) + (y + .2) * (y + .2)) / .38) + .72 * Math.exp(-((x + 1.0) * (x + 1.0) + (y - .5) * (y - .5)) / .5) + .35 * Math.exp(-((x - .1) * (x - .1) + (y - 1.15) * (y - 1.15)) / .22);
  }
  function msq(f, X0, X1, Y0, Y1, nx, ny, lv) {
    var segs = [], dx = (X1 - X0) / nx, dy = (Y1 - Y0) / ny, v = [], i, j;
    for (j = 0; j <= ny; j++) { v[j] = []; for (i = 0; i <= nx; i++) v[j][i] = f(X0 + i * dx, Y0 + j * dy); }
    var itp = function (a, b) { return (lv - a) / (b - a); }, sg = function (p, q) { segs.push(p[0], p[1], q[0], q[1]); };
    for (j = 0; j < ny; j++) for (i = 0; i < nx; i++) {
      var a = v[j][i], b = v[j][i + 1], c = v[j + 1][i + 1], d = v[j + 1][i], x = X0 + i * dx, y = Y0 + j * dy, id = (a > lv ? 1 : 0) | (b > lv ? 2 : 0) | (c > lv ? 4 : 0) | (d > lv ? 8 : 0);
      if (id === 0 || id === 15) continue;
      var pb = [x + itp(a, b) * dx, y], pr = [x + dx, y + itp(b, c) * dy], pt = [x + itp(d, c) * dx, y + dy], pl = [x, y + itp(a, d) * dy];
      switch (id) {
        case 1: case 14: sg(pl, pb); break; case 2: case 13: sg(pb, pr); break; case 3: case 12: sg(pl, pr); break;
        case 4: case 11: sg(pr, pt); break; case 5: sg(pl, pb); sg(pr, pt); break; case 6: case 9: sg(pb, pt); break;
        case 7: case 8: sg(pl, pt); break; case 10: sg(pb, pr); sg(pl, pt); break;
      }
    }
    return segs;
  }
  function init5() {
    T5 = { levels: [], path: [] };
    for (var k = 1; k <= 9; k++) T5.levels.push({ v: k * .1, s: msq(f5, -2.2, 2.2, -1.5, 1.5, 88, 60, k * .1) });
    var x = 1.65, y = -.95, h = 1e-3;
    for (var i = 0; i < 400; i++) {
      var gx = (f5(x + h, y) - f5(x - h, y)) / (2 * h), gy = (f5(x, y + h) - f5(x, y - h)) / (2 * h), gl = Math.sqrt(gx * gx + gy * gy);
      T5.path.push([x, y, gx, gy]); if (gl < .02) break; x += gx / gl * .018; y += gy / gl * .018;
    }
  }
  function sTerrain(s) {
    if (!T5) init5();
    var sc = E.R / 1.5, i, k, S = function (x, y) { return [E.cx + x * sc, E.cy - y * sc]; };
    var scan = -2.2 + 4.4 * ease(s / 2.4), x0 = E.cx - 2.2 * sc, x1 = E.cx + 2.2 * sc;
    ctx.save(); ctx.beginPath(); ctx.rect(x0 - 4, E.cy - E.R * 1.05, (E.cx + scan * sc) - x0 + 4, E.R * 2.1); ctx.clip();
    for (k = 0; k < T5.levels.length; k++) {
      var lv = T5.levels[k], hot = lv.v >= .6; ctx.beginPath();
      for (i = 0; i < lv.s.length; i += 4) { var p = S(lv.s[i], lv.s[i + 1]), q = S(lv.s[i + 2], lv.s[i + 3]); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); }
      ctx.strokeStyle = rgba(hot ? AM : CY, .35 + lv.v * .6); ctx.lineWidth = 1.3 * E.dpr; ctx.shadowColor = rgba(hot ? AM : CY, 1); ctx.shadowBlur = 8 * E.dpr; ctx.stroke(); ctx.shadowBlur = 0;
    }
    ctx.restore();
    if (s < 2.7) { line([E.cx + scan * sc, E.cy - E.R * 1.05, E.cx + scan * sc, E.cy + E.R * 1.05], CY, .8, 1.4, 12); }
    var pu = ease((s - 1.8) / 6.4), n = T5.path.length, ci = Math.floor(pu * (n - 1)), tr = [];
    for (i = 0; i <= ci; i++) { var pp = S(T5.path[i][0], T5.path[i][1]); tr.push(pp[0], pp[1]); }
    if (s > 1.8) {
      line(tr, AM, .9, 2, 12);
      var d = T5.path[ci], pd = S(d[0], d[1]), gl = Math.sqrt(d[2] * d[2] + d[3] * d[3]) + 1e-6;
      arrow(pd[0], pd[1], pd[0] + d[2] / gl * E.R * .3 * (.3 + .7 * Math.min(1, gl)), pd[1] - d[3] / gl * E.R * .3 * (.3 + .7 * Math.min(1, gl)), CY, .95, 1.8);
      dot(pd[0], pd[1], 4, WH, 1, 18);
      text("|∇f| = " + gl.toFixed(2), pd[0] - 78 * E.dpr, pd[1] + 24 * E.dpr, CY, .85, 11);
      if (pu > .92) {
        var pk = (s * 1.6) % 1; ctx.beginPath(); ctx.arc(pd[0], pd[1], (10 + pk * 34) * E.dpr, 0, TAU); ctx.strokeStyle = rgba(AM, (1 - pk) * .9); ctx.lineWidth = 1.5 * E.dpr; ctx.stroke();
        text("∇f = 0", pd[0] - 22 * E.dpr, pd[1] - 24 * E.dpr, AM, .95, 11);
      }
    }
  }

  /* ---------- 6. double integral: isometric Riemann skyline ---------- */
  var f6 = function (x, y) { return 1.05 + .8 * Math.sin(1.7 * x + .4) * Math.cos(1.5 * y) + .15 * x; };
  function sSkyline(s) {
    var stage = s < 2.8 ? 0 : s < 5.6 ? 1 : 2, N = [4, 8, 12][stage], ls = s - [0, 2.8, 5.6][stage], k = E.R * .48, kh = E.R * .3, i, j, V = 0, D = 2, dxy = D / N;
    var P = function (x, y, h) { return [E.cx + (x - y) * k, E.cy - k + (x + y) * k * .5 - h * kh]; };
    var floor = []; for (i = 0; i <= N; i++) { var a = P(i * dxy, 0, 0), b = P(i * dxy, D, 0), c = P(0, i * dxy, 0), d = P(D, i * dxy, 0); line([a[0], a[1], b[0], b[1]], CY, .22, .8, 0); line([c[0], c[1], d[0], d[1]], CY, .22, .8, 0); }
    var order = [], idx;
    for (i = 0; i < N; i++) for (j = 0; j < N; j++) order.push([i, j]);
    order.sort(function (p, q) { return (p[0] + p[1]) - (q[0] + q[1]); });
    for (idx = 0; idx < order.length; idx++) {
      i = order[idx][0]; j = order[idx][1];
      var x0 = i * dxy, y0 = j * dxy, x1 = x0 + dxy, y1 = y0 + dxy, hh = f6(x0, y0) * ease((ls * 1000 - (i + j) * 55) / 900); V += f6(x0, y0) * dxy * dxy;
      if (hh < .01) continue;
      var t = [P(x0, y0, hh), P(x1, y0, hh), P(x1, y1, hh), P(x0, y1, hh)], lf = [P(x0, y1, hh), P(x1, y1, hh), P(x1, y1, 0), P(x0, y1, 0)], rt = [P(x1, y0, hh), P(x1, y1, hh), P(x1, y1, 0), P(x1, y0, 0)];
      var face = function (pts, col, a2, edge) { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (var q = 1; q < 4; q++) ctx.lineTo(pts[q][0], pts[q][1]); ctx.closePath(); ctx.fillStyle = rgba(col, a2); ctx.fill(); ctx.strokeStyle = rgba(edge, .75); ctx.lineWidth = .9 * E.dpr; ctx.stroke(); };
      ctx.shadowBlur = 0;
      face(lf, "20,70,110", .55, CY); face(rt, "90,30,110", .55, MG);
      ctx.shadowColor = rgba(CY, 1); ctx.shadowBlur = 8 * E.dpr; face(t, "40,150,190", .45 + hh * .1, WH); ctx.shadowBlur = 0;
    }
    text("n = " + N + "   V ≈ " + V.toFixed(3), E.cx - E.R * 1.15, E.cy - E.R * 1.0, AM, .9, 12);
  }

  var SCENES = [
    { tag: "POLAR · SPIRAL GALAXY", col: "94,231,255", sz: 1.25, ext: [.6, .5], tex: "r=a\\,e^{b\\theta},\\qquad A=\\tfrac12\\!\\int r^{2}\\,d\\theta", draw: sGalaxy },
    { tag: "PARAMETRIC · SLINGSHOT", col: "255,180,84", sz: 1.0, ext: [1.15, 1.15], tex: "x(t)=a\\cosh t,\\qquad y(t)=b\\sinh t", draw: sSling },
    { tag: "VECTOR FUNCTION · HYPERSPACE", col: "255,95,210", sz: 1.05, ext: [.95, .95], tex: "\\mathbf r(t)=\\langle\\cos t,\\ \\sin t,\\ t\\rangle", draw: sHelix },
    { tag: "SURFACE · GRAVITY WELL", col: "255,180,84", sz: 1.45, ext: [.45, .56], tex: "z=-\\dfrac{k}{\\sqrt{x^{2}+y^{2}}}", draw: sWell },
    { tag: "GRADIENT · TERRAIN SCAN", col: "94,231,255", sz: .95, ext: [.9, .8], tex: "\\nabla f=\\langle f_x,\\ f_y\\rangle,\\qquad \\frac{\\partial f}{\\partial \\mathbf u}=\\nabla f\\cdot\\mathbf u", draw: sTerrain },
    { tag: "DOUBLE INTEGRAL · SKYLINE", col: "255,95,210", sz: .95, ext: [1.05, .5], tex: "V=\\iint_D f(x,y)\\,dA=\\lim_{n\\to\\infty}\\sum f(x_i,y_j)\\,\\Delta A", draw: sSkyline }
  ];

  var tagEl = card && card.querySelector(".cine-tag"), texEl = card && card.querySelector(".cine-tex");
  var shown = -1, GAP = 24;
  /* Graphic + formula are placed as one block: the formula sits GAP px under the lowest part of the drawing,
     and the block is centred in the free area above the facts strip. Scenes size themselves (sz) to balance. */
  function placeScene(k) {
    var sc = SCENES[k]; sc.pl = null;
    if (E.narrow || !card || !card.offsetHeight) return;
    var d = E.dpr, hr = hero.getBoundingClientRect(), fa = hero.querySelector(".facts");
    var availTop = 14 * d, availBot = ((fa ? fa.getBoundingClientRect().top - hr.top : hr.height * .78) - 14) * d, free = availBot - availTop;
    var cardH = card.offsetHeight * d, gap = GAP * d, span = sc.ext[0] + sc.ext[1], R = E.R0 * sc.sz;
    var fit = (free - gap - cardH) / (span * R); if (fit < 1) R *= Math.max(.4, fit);
    var blockH = span * R + gap + cardH, top0 = availTop + Math.max(0, free - blockH) / 2;
    sc.pl = { R: R, cy: top0 + sc.ext[0] * R, cardTop: top0 + span * R + gap, cardH: cardH };
    card.style.right = "auto"; card.style.bottom = "auto"; card.style.left = (E.cx / d).toFixed(1) + "px"; card.style.top = (sc.pl.cardTop / d).toFixed(1) + "px";
  }
  function setCard(k) {
    if (!card || shown === k) return; shown = k;
    var sc = SCENES[k]; tagEl.textContent = sc.tag; card.style.setProperty("--c", sc.col);
    if (window.katex) { try { window.katex.render(sc.tex, texEl, { displayMode: true, throwOnError: false }); } catch (e) { texEl.textContent = sc.tex; } }
    else texEl.textContent = sc.tex.replace(/\\[a-z]+|[{}]/gi, " ");
    placeScene(k);
  }

  function render(k, tms, g) {
    var a = Math.min(1, tms / FADE, (DUR - tms) / FADE); a = a < 0 ? 0 : a;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = "source-over"; ctx.clearRect(0, 0, E.W, E.H);
    ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = E.narrow ? .55 : 1; stars(g);
    var sc = SCENES[k], pl = sc.pl;
    if (pl) { E.cy = pl.cy; E.R = pl.R; } else { E.cy = E.cy0; E.R = E.R0; }
    ctx.globalAlpha = (E.narrow ? .7 : 1) * a;
    if (pl) {   /* soft pool of the scene colour joining the drawing to its formula */
      var pool = function (y, rx, ry, al) {
        ctx.save(); ctx.translate(E.cx, y); ctx.scale(1, ry / rx);
        var gr = ctx.createRadialGradient(0, 0, 0, 0, 0, rx); gr.addColorStop(0, rgba(sc.col, al)); gr.addColorStop(.5, rgba(sc.col, al * .4)); gr.addColorStop(1, rgba(sc.col, 0));
        ctx.fillStyle = gr; ctx.fillRect(-rx, -rx, rx * 2, rx * 2); ctx.restore();
      };
      pool(pl.cardTop + pl.cardH * .4, Math.min(pl.R * 1.6, 280 * E.dpr), Math.min(pl.R * 1.6, 280 * E.dpr) * .3, .17);
      pool(pl.cy + sc.ext[1] * pl.R, pl.R * 1.3, pl.R * .5, .1);
    }
    sc.draw(tms / 1000);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
    if (card) {   /* formula writes on left to right, sharpening as it appears, then fades with the scene */
      var w = ease((tms - 700) / 2600);
      card.style.opacity = a.toFixed(2);
      card.style.setProperty("--wipe", (w * 115).toFixed(1)); card.style.setProperty("--blur", ((1 - w) * 6).toFixed(1)); card.style.setProperty("--w", w.toFixed(2));
      card.style.transform = "translateX(calc(-50% + " + (Math.sin(g / 3200) * 5).toFixed(1) + "px))";
    }
  }

  /* ---------- run loop ---------- */
  var m = /#still=(\d+),(\d+)/.exec(location.hash), still = !!m, reduced = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var clock = 0, last = 0, running = false, onScreen = true, cur = 0;
  function frame(now) {
    if (!running) return;
    clock += Math.min(now - last, 100); last = now;
    var k = Math.floor(clock / DUR) % SCENES.length; setCard(k); cur = k; render(k, clock % DUR, clock);
    requestAnimationFrame(frame);
  }
  function setRunning(on) {
    var vis = onScreen && !document.hidden; hero.classList.toggle("paused", !vis);
    on = on && vis && !still && !reduced; if (on === running) return; running = on;
    if (on) { last = performance.now(); requestAnimationFrame(frame); }
  }
  function drawStill() {
    var k = still ? Math.min(+m[1], SCENES.length - 1) : 0, ms = still ? +m[2] : 7000;
    setCard(k); render(k, ms, ms);
  }
  layout();
  if (still || reduced) drawStill(); else { setCard(0); }
  var rt = 0;
  window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(function () { layout(); shown = -1; setCard(still ? Math.min(+m[1], SCENES.length - 1) : cur); if (!running) drawStill(); }, 120); });
  if ("IntersectionObserver" in window) new IntersectionObserver(function (e) { onScreen = e[0].isIntersecting; setRunning(true); }).observe(hero);
  document.addEventListener("visibilitychange", function () { setRunning(true); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { var k = still ? Math.min(+m[1], SCENES.length - 1) : cur; shown = -1; setCard(k); if (!running) drawStill(); });
  setRunning(true);
})();
