/* 客席：地下のライブハウスを、客席のいちばん後ろから見た絵（Canvas 2D・画像ファイルなし）。
   手前のペンライト＝常連ファン（100人までは1人1本）／奥の光の海＝グループフォロワー／
   色＝保留の熱さ／端から消える＝危ない／照明6つ＝子ども時代に決まった能力の数。
   ゲームの抽選に影響しないよう、乱数は自前の物だけを使う（標準の乱数は0回）。 */
(function () {
  "use strict";
  var TAU = Math.PI * 2, doc = document, w = window;
  var SEATS = 280, SEA = 260, WINGS = 320;
  /* 0骨白 1青 2緑 3赤 4金 5ピンク 6〜13虹 */
  var COL = [[255, 214, 178], [58, 156, 255], [44, 224, 132], [255, 44, 74], [255, 186, 40], [255, 62, 146]];
  var MOODS = {          /* 光,   部屋, 客,  演者, 作業灯 */
    title:    [1.0,  1.0,  1,   1, 0],
    youth:    [0.0,  0.82, 0,   0, 1],
    live:     [0.86, 0.95, 1,   1, 0],
    rush:     [1.12, 1.05, 1,   1, 0],
    blackout: [0.0,  0.05, 0.0, 0, 0],
    result:   [0.62, 0.75, 0.7, 1, 0]
  };
  var LAMP_ORDER = [2, 3, 1, 4, 0, 5];

  var cv = null, ctx = null, opts = {}, inited = false;
  var W = 390, H = 664, dpr = 1, F = { x: 0, y: 0, w: 390, h: 664 };
  var level = 0, quality = "auto", view = { horizon: null, floor: 0.93 };
  var yH = 0, yF = 0, yT = 0, cx = 0, sw = 0, unit = 0, perfH = 0, sh = 0;
  var fans = 0, group = 0, venue = 0, lampsOn = 0, heat = 0, oldHeat = 0, mood = "live";
  var heatAt = -9, moodAt = -9, hitAt = -9, hitPow = 0, lastPeak = -9, dark = false, darkAt = -9, houseUntil = -9, houseAt = -9;
  var E = { amb: 0.86, room: 0.95, crowd: 1, perf: 1, work: 0, danger: 0, lit: 1 }, dangerTo = 0;
  var lampV = [0, 0, 0, 0, 0, 0], lampT = [-9, -9, -9, -9, -9, -9];
  var t = 0, dt = 0, last = 0, raf = 0, paused = false, onScreen = true, reduced = false, frames = 0, activeUntil = 1;
  var fpsAvg = 60, msAvg = 0, qSum = 0, qN = 0, qHold = 1.2;
  var seats = [], order = [], nPeople = 0, nLights = 0;
  var spGlow = [], spRod = [], spRodGlow = [], spBeam = [], spBody = [], spFull = [], spFog = [], spHaze, spPerf = [], spShadow, spGrain;
  var bg = null, bgOld = null, bgAt = -9, vig = null;
  var sea = null, seaOld = null, seaAt = -9, seaKey = "", seaDots = [], wingDots = [];
  var confetti = [], dust = [], offsets = [0];

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function smooth(k) { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }
  function num(v, d) { v = Number(v); return isFinite(v) ? v : d; }
  function rng(seed) {
    return function () {
      var x = seed += 0x6D2B79F5;
      x = Math.imul(x ^ x >>> 15, x | 1); x ^= x + Math.imul(x ^ x >>> 7, x | 61);
      return ((x ^ x >>> 14) >>> 0) / 4294967296;
    };
  }
  function rgba(c, a) { return "rgba(" + (c[0] | 0) + "," + (c[1] | 0) + "," + (c[2] | 0) + "," + a + ")"; }
  function mix(a, b, k) { return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)]; }
  function hue(h) {
    function f(n) { var k = (n + h / 30) % 12; return 255 * (0.6 - 0.4 * Math.max(-1, Math.min(k - 3, 9 - k, 1))); }
    return [f(0), f(8), f(4)];
  }
  (function () { for (var i = 0; i < 8; i++) COL.push(hue(i * 45 + 8)); }());
  function surface(x, y) { var c = doc.createElement("canvas"); c.width = Math.max(1, Math.ceil(x)); c.height = Math.max(1, Math.ceil(y)); return c; }
  function tint(src, rgb) {
    var c = surface(src.width, src.height), a = c.getContext("2d");
    a.drawImage(src, 0, 0); a.globalCompositeOperation = "source-in"; a.fillStyle = rgba(rgb, 1); a.fillRect(0, 0, c.width, c.height);
    return c;
  }
  function line(c, x1, y1, x2, y2, style, lw) { c.strokeStyle = style; c.lineWidth = lw; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); }
  function poly(c, p, style) { c.fillStyle = style; c.beginPath(); c.moveTo(p[0], p[1]); for (var i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); c.fill(); }
  function oval(c, x, y, rx, ry) { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill(); }

  /* ---------- 事前に描いておく部品 ---------- */
  function makeLightSprites() {
    var i, k, c, a, g, base = surface(128, 128);
    a = base.getContext("2d"); g = a.createRadialGradient(64, 64, 0, 64, 64, 64);
    [[0, 1], [0.08, 0.86], [0.18, 0.62], [0.3, 0.38], [0.45, 0.18], [0.62, 0.065], [0.8, 0.016], [1, 0]].forEach(function (s) { g.addColorStop(s[0], "rgba(255,255,255," + s[1] + ")"); });
    a.fillStyle = g; a.fillRect(0, 0, 128, 128);
    /* 光の筋：根元が明るく、縁も先もやわらかく消える扇 */
    var beam = surface(192, 420); a = beam.getContext("2d");
    for (k = 0; k < 420; k += 2) {
      var hw = 2.5 + 90 * Math.pow(k / 420, 0.92);
      g = a.createLinearGradient(96 - hw, 0, 96 + hw, 0);
      g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(0.28, "rgba(255,255,255,0.22)"); g.addColorStop(0.5, "rgba(255,255,255,0.85)");
      g.addColorStop(0.72, "rgba(255,255,255,0.22)"); g.addColorStop(1, "rgba(255,255,255,0)");
      a.globalAlpha = Math.pow(1 - k / 420, 1.55); a.fillStyle = g; a.fillRect(96 - hw, k, hw * 2, 2);
    }
    for (i = 0; i < COL.length; i++) {
      spGlow.push(tint(base, COL[i]));
      spBeam.push(tint(beam, COL[i]));
      /* ペンライト：棒に沿ったにじみ → 色の管 → 白い芯。握りの位置は y=292 */
      c = surface(104, 320); a = c.getContext("2d"); a.lineCap = "round"; a.globalCompositeOperation = "lighter";
      a.globalCompositeOperation = "source-over";
      a.lineWidth = 22; a.strokeStyle = rgba(mix(COL[i], [255, 255, 255], i === 0 ? 0.05 : 0.04), 0.9); a.beginPath(); a.moveTo(52, 62); a.lineTo(52, 262); a.stroke();
      a.lineWidth = 13; a.strokeStyle = rgba(mix(COL[i], [255, 255, 255], 0.45), 0.85); a.beginPath(); a.moveTo(52, 63); a.lineTo(52, 258); a.stroke();
      a.lineWidth = 6; a.strokeStyle = "rgba(255,255,255,0.92)"; a.beginPath(); a.moveTo(52, 66); a.lineTo(52, 250); a.stroke();
      spRod.push(c);
      c = surface(104, 320); a = c.getContext("2d"); a.lineCap = "round"; a.globalCompositeOperation = "lighter";
      for (k = 0; k < 18; k++) { a.lineWidth = 100 - k * 4.4; a.strokeStyle = rgba(COL[i], 0.006 + k * 0.0016); a.beginPath(); a.moveTo(52, 62); a.lineTo(52, 262); a.stroke(); }
      spRodGlow.push(c);
    }
    var r = rng(5511);
    for (i = 0; i < 2; i++) {
      c = surface(420, 200); a = c.getContext("2d");
      for (k = 0; k < 22; k++) {
        var x = 60 + r() * 300, y = 50 + r() * 100, rad = 26 + r() * 62;
        g = a.createRadialGradient(x, y, 0, x, y, rad); g.addColorStop(0, "rgba(255,206,224,0.075)"); g.addColorStop(1, "rgba(255,206,224,0)");
        a.fillStyle = g; a.fillRect(x - rad, y - rad, rad * 2, rad * 2);
      }
      spFog.push(c);
    }
    spHaze = surface(8, 128); a = spHaze.getContext("2d"); g = a.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, "rgba(255,120,176,0)"); g.addColorStop(0.35, "rgba(255,126,180,0.55)"); g.addColorStop(0.55, "rgba(255,150,192,0.7)"); g.addColorStop(1, "rgba(255,120,176,0)");
    a.fillStyle = g; a.fillRect(0, 0, 8, 128);
    spShadow = surface(64, 128); a = spShadow.getContext("2d"); a.translate(32, 0); a.scale(1, 4); g = a.createRadialGradient(0, 2, 0, 0, 8, 26);
    g.addColorStop(0, "rgba(0,0,0,0.9)"); g.addColorStop(0.5, "rgba(0,0,0,0.4)"); g.addColorStop(1, "rgba(0,0,0,0)"); a.fillStyle = g; a.fillRect(-32, 0, 64, 32);
    spGrain = surface(160, 160); a = spGrain.getContext("2d"); var im = a.createImageData(160, 160);
    for (i = 0; i < im.data.length; i += 4) { k = r() > 0.5 ? 255 : 0; im.data[i] = im.data[i + 1] = im.data[i + 2] = k; im.data[i + 3] = r() * 13; }
    a.putImageData(im, 0, 0);
  }

  /* 後ろ姿。1 = 頭の幅。原点 = 頭のてっぺん */
  function headPath(c, v) {
    c.beginPath(); c.ellipse(0, 0.63, 0.5, 0.63, 0, 0, TAU); c.fill();
    if (v === 0) { oval(c, -0.51, 0.74, 0.09, 0.15); oval(c, 0.51, 0.74, 0.09, 0.15); oval(c, 0, 0.42, 0.53, 0.45); }
    else if (v === 1) { c.beginPath(); c.moveTo(-0.56, 0.6); c.bezierCurveTo(-0.66, -0.14, 0.66, -0.14, 0.56, 0.6); c.bezierCurveTo(0.6, 0.95, 0.72, 1.12, 0.62, 1.3); c.quadraticCurveTo(0, 1.46, -0.62, 1.3); c.bezierCurveTo(-0.72, 1.12, -0.6, 0.95, -0.56, 0.6); c.fill(); }
    else if (v === 2) { c.beginPath(); c.moveTo(-0.55, 0.6); c.bezierCurveTo(-0.64, -0.14, 0.64, -0.14, 0.55, 0.6); c.bezierCurveTo(0.6, 1.2, 0.72, 1.7, 0.6, 2.5); c.lineTo(-0.58, 2.5); c.bezierCurveTo(-0.74, 1.7, -0.6, 1.2, -0.55, 0.6); c.fill(); }
    else if (v === 3) { oval(c, 0, 0.5, 0.53, 0.54); c.beginPath(); c.moveTo(0.12, 0.1); c.bezierCurveTo(0.5, -0.22, 0.9, 0.06, 0.86, 0.6); c.bezierCurveTo(0.84, 1.1, 1.0, 1.4, 0.78, 1.9); c.bezierCurveTo(0.62, 1.4, 0.56, 0.9, 0.36, 0.5); c.fill(); }
    else if (v === 4) { oval(c, 0, 0.52, 0.53, 0.56); [-1, 1].forEach(function (s) { c.beginPath(); c.moveTo(s * 0.36, 0.18); c.bezierCurveTo(s * 0.82, 0.02, s * 1.08, 0.5, s * 0.94, 1.0); c.bezierCurveTo(s * 0.9, 1.4, s * 1.06, 1.7, s * 0.84, 2.05); c.bezierCurveTo(s * 0.68, 1.5, s * 0.6, 0.9, s * 0.42, 0.62); c.fill(); }); }
    else if (v === 5) { c.beginPath(); c.moveTo(-0.58, 0.66); c.bezierCurveTo(-0.62, -0.2, 0.62, -0.2, 0.58, 0.66); c.quadraticCurveTo(0, 0.82, -0.58, 0.66); c.fill(); }
    else if (v === 6) { oval(c, 0, 0.5, 0.53, 0.54); oval(c, 0.06, -0.1, 0.25, 0.23); }
    else { c.beginPath(); c.moveTo(-0.62, 1.3); c.bezierCurveTo(-0.78, 0.4, -0.42, -0.12, 0, -0.12); c.bezierCurveTo(0.42, -0.12, 0.78, 0.4, 0.62, 1.3); c.quadraticCurveTo(0, 1.62, -0.62, 1.3); c.fill(); }
  }
  function bustPath(c, wide) {
    c.beginPath(); c.moveTo(-0.23, 1.0); c.lineTo(-0.24, 1.3);
    c.bezierCurveTo(-0.36, 1.5, -0.8, 1.5, -1.06 * wide, 1.66); c.bezierCurveTo(-1.28 * wide, 1.8, -1.32 * wide, 2.1, -1.34 * wide, 2.5); c.lineTo(-1.36 * wide, 4.4);
    c.lineTo(1.36 * wide, 4.4); c.lineTo(1.34 * wide, 2.5); c.bezierCurveTo(1.32 * wide, 2.1, 1.28 * wide, 1.8, 1.06 * wide, 1.66);
    c.bezierCurveTo(0.8, 1.5, 0.36, 1.5, 0.24, 1.3); c.lineTo(0.23, 1.0); c.closePath(); c.fill();
  }
  function figurePath(c, v) {  /* 足元まで（人が少ない時だけ） */
    var s = v === 1 ? 0.88 : 1;
    c.beginPath(); c.moveTo(-0.22, 1.0); c.lineTo(-0.23, 1.28);
    c.bezierCurveTo(-0.34, 1.46, -0.7, 1.48, -0.94 * s, 1.6); c.bezierCurveTo(-1.16 * s, 1.72, -1.2 * s, 2.0, -1.12 * s, 2.5);
    c.bezierCurveTo(-1.0 * s, 3.0, -0.92 * s, 3.4, -0.98 * s, 4.0);                         /* 脇〜すそ */
    c.bezierCurveTo(-0.96 * s, 4.7, -0.8 * s, 5.4, -0.72 * s, 6.1); c.bezierCurveTo(-0.7 * s, 6.6, -0.66 * s, 6.9, -0.66 * s, 7.1);
    c.quadraticCurveTo(-0.86 * s, 7.26, -0.82 * s, 7.36); c.lineTo(-0.2 * s, 7.36); c.lineTo(-0.2 * s, 7.0);
    c.bezierCurveTo(-0.2 * s, 6.2, -0.12 * s, 5.3, -0.02, 4.55);
    c.bezierCurveTo(0.16 * s, 5.3, 0.26 * s, 6.1, 0.34 * s, 6.95); c.lineTo(0.34 * s, 7.3); c.lineTo(0.98 * s, 7.3); c.quadraticCurveTo(0.98 * s, 7.16, 0.8 * s, 7.0);
    c.bezierCurveTo(0.84 * s, 6.2, 0.98 * s, 5.2, 0.96 * s, 4.0);
    c.bezierCurveTo(0.9 * s, 3.4, 1.0 * s, 3.0, 1.12 * s, 2.5); c.bezierCurveTo(1.2 * s, 2.0, 1.16 * s, 1.72, 0.94 * s, 1.6);
    c.bezierCurveTo(0.7, 1.48, 0.34, 1.46, 0.23, 1.28); c.lineTo(0.22, 1.0); c.closePath(); c.fill();
    /* 下ろした腕（左） */
    c.lineCap = "round"; c.lineJoin = "round"; c.lineWidth = 0.4; c.beginPath(); c.moveTo(-1.0 * s, 1.92); c.quadraticCurveTo(-1.34 * s, 2.8, -1.16 * s, 3.9); c.stroke();
    if (v === 0) { c.beginPath(); c.moveTo(-0.72, 1.72); c.bezierCurveTo(-0.9, 2.4, -0.88, 3.3, -0.7, 3.5); c.lineTo(0.7, 3.5); c.bezierCurveTo(0.88, 3.3, 0.9, 2.4, 0.72, 1.72); c.fill(); }
    if (v === 1) { c.lineWidth = 0.09; c.beginPath(); c.moveTo(0.7, 1.6); c.lineTo(1.28, 3.3); c.stroke(); c.beginPath(); c.moveTo(0.92, 3.2); c.lineTo(1.72, 3.3); c.lineTo(1.62, 4.5); c.lineTo(0.9, 4.4); c.fill(); }
  }
  var SHADES = [[[46, 19, 40], [255, 186, 214], 0.8], [[21, 9, 20], [255, 160, 198], 0.62], [[7, 4, 8], [226, 120, 160], 0.4]];
  function silhouette(cw, ch, ox, oy, u, draw) {
    var m = surface(cw, ch), a = m.getContext("2d"); a.translate(ox, oy); a.scale(u, u); a.fillStyle = a.strokeStyle = "#fff"; draw(a); return m;
  }
  /* 逆光：同じ形を下へずらして黒で塗り重ね、上を向いた縁にだけ光を残す */
  function backlit(mask, shade, fade0, fade1, step) {
    var S = SHADES[shade], c = surface(mask.width, mask.height), a = c.getContext("2d");
    a.drawImage(tint(mask, mix(S[0], S[1], S[2])), 0, 0); a.globalCompositeOperation = "source-atop";
    a.drawImage(tint(mask, mix(S[0], S[1], S[2] * 0.34)), 0, step); a.drawImage(tint(mask, mix(S[0], S[1], 0.07)), 0, step * 2.6); a.drawImage(tint(mask, S[0]), 0, step * 5);
    var g = a.createLinearGradient(0, fade0 * 0.6, 0, fade0); g.addColorStop(0, rgba(S[0], 0)); g.addColorStop(1, rgba(mix(S[0], [3, 2, 4], 0.5), 1));
    a.fillStyle = g; a.fillRect(0, 0, c.width, c.height);
    if (fade1) {
      a.globalCompositeOperation = "destination-out"; g = a.createLinearGradient(0, fade0, 0, fade1); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,1)");
      a.fillStyle = g; a.fillRect(0, fade0, c.width, c.height);
    }
    return c;
  }
  function makePeople() {
    var v, s;
    for (v = 0; v < 8; v++) {
      spBody[v] = [];
      var m = silhouette(240, 300, 120, 40, 60, function (a) { bustPath(a, [1.08, 0.86, 0.84, 0.9, 0.86, 1.06, 0.88, 1.12][v]); headPath(a, v); });
      for (s = 0; s < 3; s++) spBody[v][s] = backlit(m, s, 190, 290, 1.7);
    }
    for (v = 0; v < 3; v++) {
      m = silhouette(260, 500, 130, 40, 60, function (a) { figurePath(a, v); headPath(a, [0, 1, 5][v]); });
      spFull[v] = backlit(m, 1, 300, 0, 1.7);
    }
    /* 演者（逆光の影）。0＝歌う 1＝片手を突き上げる */
    for (v = 0; v < 2; v++) {
      m = silhouette(240, 360, 20, 26, 1, function (a) {
        a.lineCap = "round"; a.lineJoin = "round";
        oval(a, 100, 54, 24, 26); a.beginPath(); a.ellipse(100, 46, 28, 27, 0, 0, TAU); a.fill();
        a.beginPath(); a.moveTo(80, 28); a.bezierCurveTo(54, 16, 36, 46, 40, 84); a.bezierCurveTo(42, 104, 34, 118, 24, 132); a.bezierCurveTo(50, 126, 58, 104, 58, 84); a.bezierCurveTo(58, 66, 68, 54, 82, 48); a.fill();
        a.beginPath(); a.moveTo(120, 28); a.bezierCurveTo(148, 14, 168, 44, 162, 80); a.bezierCurveTo(160, 100, 172, 112, 184, 122); a.bezierCurveTo(156, 122, 144, 102, 144, 82); a.bezierCurveTo(142, 64, 132, 54, 118, 48); a.fill();
        poly(a, [78, 30, 58, 16, 62, 40], "#fff"); poly(a, [122, 30, 142, 16, 138, 40], "#fff");
        a.beginPath(); a.moveTo(90, 76); a.lineTo(82, 90); a.bezierCurveTo(78, 112, 84, 128, 86, 138); a.lineTo(114, 138); a.bezierCurveTo(116, 128, 122, 112, 118, 90); a.lineTo(110, 76); a.fill();
        oval(a, 77, 97, 12, 12); oval(a, 123, 97, 12, 12);
        a.beginPath(); a.moveTo(86, 134); a.bezierCurveTo(72, 150, 52, 172, 40, 196);
        for (var k = 0; k < 6; k++) a.quadraticCurveTo(50 + k * 20, 214, 60 + k * 20, 196);
        a.bezierCurveTo(148, 172, 128, 150, 114, 134); a.fill();
        a.lineWidth = 15; a.beginPath(); a.moveTo(87, 196); a.lineTo(82, 250); a.stroke(); a.beginPath(); a.moveTo(113, 196); a.quadraticCurveTo(128, 226, 120, 252); a.stroke();
        a.lineWidth = 19; a.beginPath(); a.moveTo(82, 254); a.lineTo(80, 304); a.stroke(); a.beginPath(); a.moveTo(120, 254); a.lineTo(126, 302); a.stroke();
        a.lineWidth = 15; a.beginPath(); a.moveTo(80, 310); a.lineTo(68, 311); a.stroke(); a.beginPath(); a.moveTo(127, 308); a.lineTo(138, 309); a.stroke();
        a.lineWidth = 11; a.beginPath(); a.moveTo(124, 100); a.lineTo(152, 134); a.lineTo(120, 84); a.stroke(); a.lineWidth = 9; a.beginPath(); a.moveTo(119, 82); a.lineTo(109, 70); a.stroke();
        a.lineWidth = 11; a.beginPath(); a.moveTo(76, 100);
        if (v) { a.lineTo(40, 62); a.lineTo(20, -2); a.stroke(); oval(a, 18, -8, 7, 9); } else { a.lineTo(40, 118); a.lineTo(8, 96); a.stroke(); oval(a, 4, 93, 7, 8); }
      });
      var c = surface(240, 360), b = c.getContext("2d"), rim = tint(m, [255, 226, 232]), core = tint(m, [13, 5, 12]), q;
      b.globalAlpha = 0.5; for (q = 0; q < 10; q++) b.drawImage(rim, Math.cos(q / 10 * TAU) * 2.2, Math.sin(q / 10 * TAU) * 2.2);
      b.globalAlpha = 1; b.drawImage(core, 0, 0); spPerf.push(c);
    }
  }

  /* ---------- 席。順番が決まっていて、先頭から人数ぶん埋まる ---------- */
  function yOf(s) { return yH + (yF - yH) * Math.pow(clamp((s - 0.16) / 0.84, 0, 1.1), 0.92); }
  function makeSeats() {
    var r = rng(40917), i, k, hand = [[0.385, 0.43, 0], [0.65, 0.37, 1], [0.2, 0.335, 5]];
    function yn(s) { return Math.pow((s - 0.16) / 0.84, 0.92); }
    for (i = 0; i < SEATS; i++) {
      var R = i < 12 ? [0.29, 0.5, 0.12, 0.88] : i < 60 ? [0.26, 0.58, 0.02, 0.98] : i < 100 ? [0.245, 0.74, -0.04, 1.04] : [0.235, 1.0, -0.06, 1.06];
      var best = null, bestD = -1;
      if (i < 3) best = { x: hand[i][0], s: hand[i][1] };
      else for (k = 0; k < 46; k++) {   /* 一番空いている所を選ぶ＝等間隔にならず、偏りもしない */
        var lo = yn(R[0]), hi = yn(R[1]), y = lo + (hi - lo) * r(), s = 0.16 + 0.84 * Math.pow(y, 1 / 0.92), x = R[2] + (R[3] - R[2]) * r(), d = 9;
        for (var j = 0; j < seats.length; j++) {
          var q = seats[j], hs = (s + q.s) * 0.5 * 52, ddx = (x - q.x) * 390 / hs, ddy = (y - q.yn) * 405 / hs * 1.15;
          d = Math.min(d, Math.sqrt(ddx * ddx + ddy * ddy));
        }
        d *= 0.86 + r() * 0.28; if (d > bestD) { bestD = d; best = { x: x, s: s }; }
      }
      var lift = r();
      seats.push({ i: i, x: best.x, s: best.s, yn: yn(best.s), depth: (best.s - 0.235) / 0.765,
        v: i < 3 ? hand[i][2] : Math.floor(r() * 8), full: i < 3 ? i : Math.floor(r() * 3), flip: r() < 0.5, side: r() < 0.5 ? -1 : 1,
        lift: i === 0 ? 2 : i === 1 ? 1 : i === 2 ? 1 : lift < 0.16 ? 0 : lift < 0.6 ? 1 : 2, ang: (r() - 0.5) * 0.7, size: 0.92 + r() * 0.18,
        ph: best.x * 2.4 + (r() - 0.5) * 1.1, odd: r() < 0.1 ? 0.8 + r() * 0.5 : 1, rnd: r(), hue: Math.floor(r() * 8), lean: (r() - 0.5) * 0.1,
        on: false, at: -9, a: 0, l: 0, px: 0, py: 0, hw: 0, hx: 0, hy: 0, th: 0, c: 0, L: 0, shade: 1 });
    }
    order = seats.slice().sort(function (a, b) { return a.s - b.s; });
    for (i = 0; i < SEA; i++) { var v = 0, f = 0.5, n = i + 1; while (n) { if (n & 1) v += f; n >>= 1; f /= 2; } seaDots.push([((i + 0.5) * 0.618034 + r() * 0.012) % 1, v, 0.6 + r() * 0.7, r() < 0.5 ? 0 : 1]); }
    for (i = 0; i < WINGS; i++) wingDots.push([((i + 0.5) * 0.618034) % 1, r(), 0.6 + r() * 0.7, r() < 0.5 ? 0 : 1, r() < 0.5 ? -1 : 1]);
    for (i = 0; i < 110; i++) confetti.push([r(), r(), r() * TAU, 0.7 + r() * 0.7, Math.floor(r() * 8), r()]);
    for (i = 0; i < 36; i++) dust.push([r(), r(), r() * TAU, 0.5 + r()]);
  }
  function layout() {
    var hz = view.horizon; if (hz === null) hz = lerp(0.315, 0.35, clamp((F.h / F.w - 1.5) / 0.5, 0, 1));
    var v = venue / 14;
    cx = F.x + F.w / 2; yH = F.y + F.h * hz; yF = F.y + F.h * view.floor; yT = F.y + (yH - F.y) * lerp(0.2, 0.1, v);
    sw = F.w * lerp(0.9, 0.48, v); unit = Math.min(F.w, F.h * 0.66) * 0.118; sh = F.h * 0.016; perfH = (yH - F.y) * lerp(0.38, 0.18, v);
    for (var i = 0; i < seats.length; i++) {
      var p = seats[i]; p.px = F.x + F.w * p.x; p.py = yOf(p.s); p.hw = unit * p.s * p.size; p.shade = p.s < 0.34 ? 0 : p.s < 0.56 ? 1 : 2;
    }
  }

  /* ---------- 会場（大きさか広さが変わった時だけ描く） ---------- */
  function bake() {
    var v = venue / 14, r = rng(7719), i, x, y, g, c = surface(W * dpr, H * dpr), a = c.getContext("2d");
    a.scale(dpr, dpr);
    var L = cx - sw / 2, R = cx + sw / 2, hgt = yH - yT;
    g = a.createLinearGradient(0, 0, 0, yH); g.addColorStop(0, "#07040a"); g.addColorStop(0.5, "#110812"); g.addColorStop(1, "#200e1c"); a.fillStyle = g; a.fillRect(0, 0, W, yH + 1);
    /* 奥の幕 */
    g = a.createLinearGradient(0, yT, 0, yH); g.addColorStop(0, "#12080f"); g.addColorStop(0.6, "#331226"); g.addColorStop(1, "#47182f"); a.fillStyle = g; a.fillRect(L, yT, sw, hgt);
    for (x = L; x < R;) {
      var f = sw * (0.012 + r() * 0.026); g = a.createLinearGradient(x, 0, x + f, 0);
      g.addColorStop(0, "rgba(0,0,0,0.5)"); g.addColorStop(0.4, "rgba(255,120,170," + (0.03 + r() * 0.06).toFixed(3) + ")"); g.addColorStop(1, "rgba(0,0,0,0.36)");
      a.fillStyle = g; a.fillRect(x, yT, Math.min(f, R - x), hgt); x += f;
    }
    g = a.createLinearGradient(0, yT, 0, yT + hgt * 0.5); g.addColorStop(0, "rgba(6,3,8,0.95)"); g.addColorStop(1, "rgba(6,3,8,0)"); a.fillStyle = g; a.fillRect(L, yT, sw, hgt * 0.5);
    /* 左右の壁 */
    [-1, 1].forEach(function (s) {
      var e = s < 0 ? L : R, o = s < 0 ? 0 : W;
      g = a.createLinearGradient(e, 0, o, 0); g.addColorStop(0, "#1a0b17"); g.addColorStop(0.3, "#0e070d"); g.addColorStop(1, "#050307");
      a.fillStyle = g; a.beginPath(); a.moveTo(e, yT); a.lineTo(o, 0); a.lineTo(o, yH + F.h * 0.12); a.lineTo(e, yH); a.closePath(); a.fill();
      line(a, e, yT, e, yH, "rgba(255,140,185,0.16)", 1);
      if (v > 0.3) {   /* 2階席・スタンド：段の影 */
        var tiers = v > 0.7 ? 3 : 1, k;
        for (k = 0; k <= tiers; k++) {
          var kk = k / tiers; line(a, e, lerp(yH - F.h * 0.02, yH - F.h * 0.085, kk), o, lerp(yH + F.h * 0.02, yH - F.h * lerp(0.13, 0.27, v), kk), "rgba(255,150,190,0.13)", 1);
        }
      } else for (i = 0; i < 4; i++) line(a, e, yT + hgt * (0.2 + i * 0.24), o, yH * 0.2 + i * yH * 0.28, "rgba(0,0,0,0.4)", 1.4);
    });
    /* 低い天井・梁・配管 */
    poly(a, [0, 0, W, 0, R, yT, L, yT], "#050307");
    for (i = -3; i <= 3; i++) { x = cx + i * F.w * 0.26; line(a, x, F.y - 2, cx + (x - cx) * (sw / F.w) * 0.82, yT, "rgba(255,150,190,0.055)", 1.2); line(a, x + 5, F.y - 2, cx + (x - cx) * (sw / F.w) * 0.82 + 2, yT, "rgba(0,0,0,0.6)", 5); }
    if (v > 0.9) for (i = -6; i <= 6; i++) line(a, cx, yT * 0.5, cx + i * F.w * 0.16, 0, "rgba(255,190,215,0.06)", 1);
    /* 照明の吊り棒 */
    y = yT + hgt * 0.12; line(a, L - 6, y, R + 6, y, "#040205", 3); line(a, L - 6, y + 7, R + 6, y + 7, "#040205", 2);
    for (x = L - 6; x < R; x += 14) { line(a, x, y, x + 7, y + 7, "#060307", 1.2); line(a, x + 7, y + 7, x + 14, y, "#060307", 1.2); }
    line(a, L - 6, y - 1.6, R + 6, y - 1.6, "rgba(255,190,215,0.14)", 0.7);
    for (i = 0; i < 5; i++) { x = L + sw * (0.08 + r() * 0.8); a.strokeStyle = "#030204"; a.lineWidth = 1.3; a.beginPath(); a.moveTo(x, y + 5); a.quadraticCurveTo(x + sw * 0.06, y + 18 + r() * 14, x + sw * 0.12, y + 5); a.stroke(); }
    /* 積んだスピーカー */
    [-1, 1].forEach(function (s) {
      var bw = sw * 0.1, bh = hgt * 0.2, bx = s < 0 ? L + sw * 0.015 : R - sw * 0.015 - bw;
      for (i = 0; i < 3; i++) {
        var by = yH - sh - bh * (i + 1); a.fillStyle = "#050306"; a.fillRect(bx, by, bw, bh - 1.5); line(a, bx, by, bx + bw, by, "rgba(255,170,205,0.2)", 0.8);
        line(a, s < 0 ? bx + bw : bx, by, s < 0 ? bx + bw : bx, by + bh - 1.5, "rgba(255,120,175,0.26)", 0.8);
        a.fillStyle = "#0d070c"; oval(a, bx + bw / 2, by + bh * 0.56, bw * 0.34, bw * 0.34); a.fillStyle = "#040305"; oval(a, bx + bw / 2, by + bh * 0.56, bw * 0.17, bw * 0.17);
      }
    });
    /* 床：ステージ側が明るい、すり減ったコンクリート */
    g = a.createLinearGradient(0, yH, 0, H); g.addColorStop(0, "#3a1a2f"); g.addColorStop(0.12, "#27111f"); g.addColorStop(0.4, "#130a12"); g.addColorStop(1, "#060408");
    a.fillStyle = g; a.fillRect(0, yH, W, H - yH);
    for (i = -7; i <= 7; i++) line(a, cx + i * F.w * 0.09, yH, cx + i * F.w * 0.62, H, "rgba(0,0,0,0.22)", 1);
    for (i = 1; i < 8; i++) { y = yH + (H - yH) * Math.pow(i / 8, 2.1); line(a, 0, y, W, y, "rgba(0,0,0,0.2)", 1); }
    for (i = 0; i < 900; i++) {
      y = yH + (H - yH) * Math.pow(r(), 1.5); var pk = (y - yH) / (H - yH); x = r() * W;
      a.fillStyle = r() < 0.5 ? "rgba(255,190,215," + (0.05 * (1 - pk)).toFixed(3) + ")" : "rgba(0,0,0,0.16)"; a.fillRect(x, y, 1 + r() * 9 * pk + 0.6, 0.7 + pk * 0.6);
    }
    for (i = 0; i < 5; i++) { x = cx + (r() - 0.5) * F.w * 0.7; y = yH + F.h * (0.12 + r() * 0.3); a.save(); a.translate(x, y); a.rotate((r() - 0.5) * 0.5); line(a, -5, 0, 5, 0, "rgba(240,220,215,0.13)", 2); line(a, 0, 0, 0, 5, "rgba(240,220,215,0.1)", 2); a.restore(); }
    /* ステージの段 */
    poly(a, [L + sw * 0.03, yH - sh * 1.5, R - sw * 0.03, yH - sh * 1.5, R + sw * 0.01, yH - sh * 0.7, L - sw * 0.01, yH - sh * 0.7], "#2c1222");
    a.fillStyle = "#070409"; a.fillRect(L - sw * 0.01, yH - sh * 0.7, sw * 1.02, sh * 1.35);
    line(a, L - sw * 0.01, yH - sh * 0.7, R + sw * 0.01, yH - sh * 0.7, "rgba(255,150,195,0.75)", 1.2);
    for (i = -1; i <= 1; i += 2) { x = cx + i * sw * 0.22; poly(a, [x - sw * 0.05, yH - sh * 0.8, x - sw * 0.034, yH - sh * 2.2, x + sw * 0.034, yH - sh * 2.2, x + sw * 0.05, yH - sh * 0.8], "#050306"); line(a, x - sw * 0.034, yH - sh * 2.2, x + sw * 0.034, yH - sh * 2.2, "rgba(255,180,210,0.4)", 0.8); }
    a.fillStyle = a.createPattern(spGrain, "repeat"); a.fillRect(0, 0, W, H);
    bg = c;

    vig = surface(W, H); a = vig.getContext("2d");
    g = a.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "rgba(4,2,6,0.62)"); g.addColorStop(0.16, "rgba(4,2,6,0.05)"); g.addColorStop(0.72, "rgba(4,2,6,0)"); g.addColorStop(1, "rgba(4,2,6,0.7)"); a.fillStyle = g; a.fillRect(0, 0, W, H);
    g = a.createLinearGradient(F.x, 0, F.x + F.w, 0); g.addColorStop(0, "rgba(4,2,6,0.5)"); g.addColorStop(0.16, "rgba(4,2,6,0)"); g.addColorStop(0.84, "rgba(4,2,6,0)"); g.addColorStop(1, "rgba(4,2,6,0.5)"); a.fillStyle = g; a.fillRect(F.x, 0, F.w, H);
    if (W > F.w + 4) {   /* PC の左右は、客席の続きの暗がり */
      [[F.x, 0], [F.x + F.w, W]].forEach(function (e) { g = a.createLinearGradient(e[0], 0, e[1], 0); g.addColorStop(0, "rgba(4,2,6,0.5)"); g.addColorStop(1, "rgba(4,2,6,0.86)"); a.fillStyle = g; a.fillRect(Math.min(e[0], e[1]), 0, Math.abs(e[1] - e[0]), H); });
    }
  }

  /* ---------- 奥の光の海（グループフォロワー） ---------- */
  function seaCount() {
    if (t < houseUntil) return 1;
    var g = mood === "title" ? 16000 : mood === "youth" ? 0 : group, K = [[300, 0], [1000, 14], [5000, 62], [15000, 130], [50000, 230], [300000, 260]];
    if (g <= 300) return 0;
    for (var i = 1; i < K.length; i++) if (g <= K[i][0]) return lerp(K[i - 1][1], K[i][1], Math.log(g / K[i - 1][0]) / Math.log(K[i][0] / K[i - 1][0])) / SEA;
    return 1;
  }
  function makeSea() {
    var k = seaCount(), hh = mood === "title" ? 9 : heat, key = [Math.round(k * 60), hh, W, H, venue, level].join("/");
    if (key === seaKey) return;
    seaKey = key; seaOld = sea; seaAt = t;
    var q = Math.min(dpr, 1.5), y1 = yH + F.h * 0.15, n = Math.round(SEA * k), i, v = venue / 14;
    var S = { k: k, h: y1, heads: null, d: [surface(W * q, y1 * q), surface(W * q, y1 * q)] }, hc = surface(W * q, y1 * q), b = hc.getContext("2d"), a = [S.d[0].getContext("2d"), S.d[1].getContext("2d")];
    b.scale(q, q); a[0].scale(q, q); a[1].scale(q, q);
    var list = seaDots.slice(0, Math.round(n * Math.max(1, W / F.w > 1.3 ? 1 : 1))).sort(function (m, o) { return m[1] - o[1]; }), wide = W / F.w > 1.3 ? 2 : 1;
    function dot(col, x, y, r, big) { var g = spGlow[col]; a[big].globalAlpha = 0.75; a[big].drawImage(g, x - r * 5, y - r * 5, r * 10, r * 10); a[big].globalAlpha = 1; a[big].drawImage(g, x - r * 2.2, y - r * 3.2, r * 4.4, r * 6.4); a[big].fillStyle = rgba(mix(COL[col], [255, 255, 255], 0.6), 1); oval(a[big], x, y, r * 0.75, r * 1.35); }
    function color(j) { return hh === 9 ? 5 : hh === 5 ? 6 + j % 8 : hh; }
    for (i = 0; i < list.length; i++) for (var m = 0; m < wide; m++) {
      var d = list[i], x = wide === 1 ? d[0] * W : (d[0] + m) / wide * W, y = yH + F.h * (0.018 + 0.1 * d[1]), r = (0.75 + d[1] * 0.95) * d[2] * F.w / 390;
      b.fillStyle = rgba(mix([104, 42, 80], [52, 21, 44], d[1]), 0.8); oval(b, x, y + r * 3.4, r * 1.9, r * 2.2); b.beginPath(); b.ellipse(x, y + r * 8.4, r * 4.6, r * 3.4, 0, Math.PI, TAU); b.fill();
      dot(color(i), x, y - r, r, d[3]);
    }
    if (v > 0.3) {   /* スタンド席の光 */
      var tiers = v > 0.7 ? 3 : 1, nw = Math.round(WINGS * k * (v > 0.7 ? 1 : 0.4));
      for (i = 0; i < nw; i++) {
        var p = wingDots[i], e = cx + p[4] * sw / 2, o = p[4] < 0 ? 0 : W, u = p[0], tw = p[1] * tiers, wv = (Math.floor(tw) + 0.16 + (tw % 1) * 0.6) / tiers;
        dot(color(i), lerp(e, o, u), lerp(lerp(yH - F.h * 0.02, yH + F.h * 0.02, u), lerp(yH - F.h * 0.085, yH - F.h * lerp(0.13, 0.27, v), u), wv), (0.45 + u * 0.75) * p[2] * F.w / 390, p[3]);
      }
    }
    if (v > 0.9) for (i = 0; i < 120 * k; i++) { p = wingDots[i]; var an = Math.PI * (1.04 + 0.92 * p[0]), rr = 0.86 + 0.16 * p[1]; dot(color(i), cx + Math.cos(an) * F.w * 0.56 * rr, yH - F.h * 0.06 + Math.sin(an) * (yH - F.y) * 0.8 * rr, 0.5 * p[2] * F.w / 390, p[3]); }
    S.heads = hc; sea = S;
  }

  /* ---------- 人数 ---------- */
  function target() {
    if (t < houseUntil) return SEATS;
    var n = mood === "title" ? 70 : mood === "youth" ? 0 : fans;
    if (n <= 100) return n;
    var k = n <= 200 ? 100 + (n - 100) * 0.6 : n <= 400 ? 160 + (n - 200) * 0.4 : Math.min(SEATS, 240 + (n - 400) * 0.134);
    if (level > 0) k = 100 + (k - 100) * 0.5;
    return Math.round(k);
  }
  function syncSeats(snap) {
    var n = target(), ch = [], i, p;
    for (i = 0; i < SEATS; i++) { p = seats[i]; if (p.on !== (i < n)) ch.push(p); }
    if (t < houseUntil) ch.sort(function (a, b) { return a.s - b.s; });
    var span = Math.min(0.85, ch.length * 0.05), off = houseAt > 0 && !ch.length ? 0 : 0;
    for (i = 0; i < ch.length; i++) { p = ch[i]; p.on = p.i < n; p.at = t + off + (ch.length > 1 ? i / (ch.length - 1) : 0) * (p.on ? span : Math.max(span, 0.5)); if (snap) { p.at = -9; p.a = p.l = p.on ? 1 : 0; } }
    if (ch.length) wake(2.4);
  }

  /* ---------- 1フレーム ---------- */
  function glow(i, x, y, ww, hh, al) { if (al > 0.004) { ctx.globalAlpha = al > 1 ? 1 : al; ctx.drawImage(spGlow[i], x - ww / 2, y - hh / 2, ww, hh); } }
  function beam(i, x, y, ang, len, wid, al) {
    if (al < 0.004) return;
    var k = dpr, co = Math.cos(ang), si = Math.sin(ang), sx = wid / 192, sy = len / 420;
    ctx.globalAlpha = al > 1 ? 1 : al; ctx.setTransform(co * sx * k, si * sx * k, -si * sy * k, co * sy * k, x * k, y * k); ctx.drawImage(spBeam[i], -96, 0); ctx.setTransform(k, 0, 0, k, 0, 0);
  }
  function lampColor(i) { if (heat === 5 && mood !== "youth") return 6 + (i * 3 + Math.floor(t * 1.2)) % 8; if (heat >= 3 && mood !== "youth" && mood !== "title") return i % 2 ? heat : 0; return i % 2 ? 5 : 0; }
  function flashEnv() { var e = t - hitAt; return e < 0 || e > 0.9 ? 0 : e < 0.08 ? e / 0.08 : 1 - smooth((e - 0.08) / 0.8); }
  function ease(cur, to, rate) { return cur + (to - cur) * (1 - Math.exp(-dt * rate)); }

  function draw() {
    var i, j, p, M = MOODS[mood], fl = flashEnv(), k = dpr, T = reduced ? 0 : t, soft = reduced ? 0.08 : 1;
    var rate = 5.2;
    E.amb = ease(E.amb, M[0], rate); E.room = ease(E.room, M[1], rate); E.crowd = ease(E.crowd, M[2], rate); E.perf = ease(E.perf, M[3], rate); E.work = ease(E.work, M[4], rate);
    E.danger = ease(E.danger, dangerTo, 4.2); E.lit = dark ? 0 : ease(E.lit, 1, 3.2);
    var de = dark ? t - darkAt : 0;
    var beamLit = dark ? (reduced ? 1 - smooth(de / 0.3) : de < 0.45 ? 1 : Math.exp(-(de - 0.45) / 0.07)) : E.lit;
    var roomLit = dark ? 0.1 + 0.9 * (reduced ? 1 - smooth(de / 0.3) : de < 0.45 ? 1 : 1 - smooth((de - 0.45) / 0.5)) : 0.1 + 0.9 * E.lit;
    for (i = 0; i < 6; i++) {
      var want = mood === "youth" ? (LAMP_ORDER.indexOf(i) < lampsOn ? 1 : 0) : mood === "blackout" ? 0 : 1;
      if (want && lampV[i] < 0.02 && mood === "youth" && lampT[i] < 0) lampT[i] = t;
      lampV[i] = ease(lampV[i], want, want ? 7 : 5);
    }
    var bpm = mood === "rush" ? 140 : 128, beatPh = T * bpm / 60, pulse = mood === "rush" && !reduced ? 0.9 + 0.1 * Math.cos(beatPh * Math.PI) : 1;
    var boost = 1 + fl * soft * (hitPow >= 6 ? 0.55 : hitPow * 0.075), amb = E.amb * beamLit * pulse * boost;
    var youthLamp = 0; for (i = 0; i < 6; i++) youthLamp += lampV[i]; youthLamp = E.work * youthLamp / 6 * beamLit;

    ctx.setTransform(k, 0, 0, k, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
    ctx.drawImage(bg, 0, 0, W, H);
    if (bgOld) { var bf = 1 - smooth((t - bgAt) / 0.8); if (bf > 0.01) { ctx.globalAlpha = bf; ctx.drawImage(bgOld, 0, 0, W, H); } else bgOld = null; }
    ctx.globalAlpha = clamp(1 - E.room * roomLit, 0, 0.97); ctx.fillStyle = "#040206"; ctx.fillRect(0, 0, W, H);

    /* --- ステージの光 --- */
    ctx.globalCompositeOperation = "lighter";
    var hgt = yH - yT, lampY = yT + hgt * 0.17, main = heat >= 3 && mood !== "title" && mood !== "youth" ? (heat === 5 ? 6 + Math.floor(T * 1.2) % 8 : heat) : 5;
    glow(5, cx, yH - hgt * 0.3, sw * 1.5, hgt * 2.3, 0.34 * amb);
    if (main !== 5) glow(main, cx, yH - hgt * 0.2, sw * 1.4, hgt * 1.8, 0.4 * amb);
    glow(0, cx, yH - perfH * 0.62, perfH * 2.5, perfH * 2.5, 0.6 * amb);
    glow(5, cx, yH + F.h * 0.035, F.w * 2.0, F.h * 0.36, 0.4 * amb); glow(0, cx, yH + F.h * 0.012, sw * 0.9, F.h * 0.1, 0.3 * amb);
    for (i = 0; i < 4; i++) {   /* 床からの逆光 */
      var ux = cx + (i - 1.5) * sw * 0.21, ua = Math.PI + (i - 1.5) * -0.26 + Math.sin(T * 0.5 + i * 1.7) * 0.12;
      beam(i % 2 ? main : 5, ux, yH - sh, ua, hgt * 1.7, sw * 0.34, 0.2 * amb);
    }
    var fast = heat >= 4 || mood === "rush" ? 1.5 : 0.5;
    for (i = 0; i < 6; i++) {
      var lx = cx + (i - 2.5) / 2.5 * sw * 0.43, pop = reduced ? 0 : Math.exp(-Math.max(0, t - lampT[i]) / 0.28) * (lampT[i] > 0 ? 1 : 0), lv = lampV[i] * beamLit * (1 + pop * 0.9), c = lampColor(i);
      var inward = (i - 2.5) * 0.15, sweep = (i - 2.5) * -0.1 + Math.sin(T * fast + i * 1.3) * 0.2;
      var ang = lerp(sweep, inward, E.work); if (hitPow >= 6) ang -= (i - 2.5) * 0.12 * fl;
      var la = lv * lerp(E.amb * pulse * boost, 0.9, E.work);
      beam(c, lx, lampY, ang, hgt * lerp(2.15, 1.75, E.work), sw * lerp(0.36, 0.3, E.work), la * 0.5);
      glow(c, lx, lampY, unit * 1.3, unit * 1.1, la * 0.8); glow(0, lx, lampY, unit * 0.36, unit * 0.3, la);
      glow(c, lx + (lx - cx) * 0.5, yH + F.h * 0.12, unit * 1.5, F.h * 0.34, la * 0.17);
      if (dark && !reduced && de > 0.45 && de < 1.3) { ctx.globalAlpha = (1 - (de - 0.45) / 0.85) * 0.7; ctx.fillStyle = "#b0552e"; oval(ctx, lx, lampY, 2.4, 1.5); }
    }
    if (E.work > 0.01) {   /* 開店前：作業灯1本と、照明の数だけ明るくなる床 */
      var wk = E.work * (dark ? beamLit : E.lit);
      glow(0, cx, yH - hgt * 0.3, sw * 0.8, hgt * 1.9, wk * 0.2); beam(0, cx, lampY, 0, hgt * 1.5, sw * 0.3, wk * 0.34); glow(0, cx, lampY, unit * 0.5, unit * 0.4, wk * 0.7);
      glow(0, cx, yH + F.h * 0.02, F.w * 1.1, F.h * 0.16, wk * 0.2); glow(0, cx, yH + F.h * 0.14, unit * 2.6, F.h * 0.5, wk * 0.12);
      glow(5, cx, yH - hgt * 0.2, sw * 1.3, hgt * 1.7, youthLamp * 0.42); glow(0, cx, yH - sh, sw * 0.7, F.h * 0.07, youthLamp * 0.42); glow(5, cx, yH + F.h * 0.08, F.w * 1.6, F.h * 0.4, youthLamp * 0.26);
    }
    if (level < 2) for (i = 0; i < 2; i++) { ctx.globalAlpha = clamp((amb + youthLamp * 0.7 + E.work * 0.25) * (i ? 0.5 : 0.65), 0, 1); ctx.drawImage(spFog[i], cx - F.w * 0.85 + Math.sin(T * 0.07 + i * 2.4) * F.w * 0.14, yH - F.h * (0.2 - i * 0.12), F.w * 1.7, F.h * 0.3); }
    ctx.globalCompositeOperation = "source-over";

    /* --- マイクスタンド・演者 --- */
    var fy = yH - sh * 0.95;
    if (E.work > 0.01) {
      var mh = (yH - yT) * 0.44, ma = E.work * clamp(roomLit, 0.15, 1); ctx.globalAlpha = ma; ctx.lineCap = "round";
      line(ctx, cx, fy, cx, fy - mh * 0.78, "rgba(255,240,230,0.85)", 1.5); line(ctx, cx, fy - mh * 0.78, cx - mh * 0.14, fy - mh * 0.92, "rgba(255,240,230,0.85)", 1.5); line(ctx, cx - mh * 0.14, fy - mh * 0.92, cx - mh * 0.19, fy - mh * 0.97, "#fff6ee", 4);
      line(ctx, cx - mh * 0.15, fy + 1, cx + mh * 0.15, fy + 1, "rgba(255,240,230,0.6)", 2);
    }
    if (E.perf * roomLit > 0.02) {
      var pa = E.perf * (dark ? beamLit : E.lit), pose = reduced ? 0 : (Math.sin(T * 0.8) > 0.35 || fl > 0.3 || mood === "rush" ? 1 : 0), bob = reduced ? 0 : Math.abs(Math.sin(beatPh * Math.PI * 0.5)) * perfH * 0.03, ps = perfH / 316;
      ctx.globalAlpha = clamp(pa, 0, 1); ctx.drawImage(spPerf[pose], cx - 120 * ps, fy - 344 * ps - bob, 240 * ps, 360 * ps);
    }

    /* --- 奥の光の海 --- */
    var crowd = E.crowd, ext = dark ? (reduced ? 1 - smooth(de / 0.3) : de < 0.4 ? 1 : Math.exp(-(de - 0.4) / 0.06)) : E.lit, seaA = crowd * ext * (mood === "blackout" ? 0 : 1) * (1 + fl * soft * 0.3), fade = smooth((t - seaAt) / 0.7);
    for (j = 0; j < 2; j++) {
      var S = j ? sea : seaOld, sa = j ? fade : 1 - fade; if (!S || sa < 0.01 || S.k <= 0) continue;
      ctx.globalAlpha = sa * crowd * clamp(roomLit, 0.06, 1); ctx.drawImage(S.heads, 0, 0, W, S.h);
      ctx.globalCompositeOperation = "lighter"; var tw = Math.sin(T * 1.9) * 0.2;
      ctx.globalAlpha = clamp(sa * seaA * (0.8 + tw), 0, 1); ctx.drawImage(S.d[0], Math.sin(T * 0.9) * 1.4, 0, W, S.h);
      ctx.globalAlpha = clamp(sa * seaA * (0.8 - tw), 0, 1); ctx.drawImage(S.d[1], Math.sin(T * 0.9 + 2) * 1.4, 0, W, S.h);
      ctx.globalCompositeOperation = "source-over";
    }
    if (fade >= 1) seaOld = null;
    if (sea && sea.k > 0.3) { ctx.globalCompositeOperation = "lighter"; glow(heat === 0 ? 5 : main, cx, yH + F.h * 0.07, F.w * 1.8, F.h * 0.22, sea.k * seaA * 0.16); ctx.globalCompositeOperation = "source-over"; }

    drawCrowd(fl, soft, amb, crowd, de, T, beatPh, roomLit);

    /* --- 当たりの光・紙吹雪・ほこり --- */
    ctx.globalCompositeOperation = "lighter"; var he = t - hitAt;
    if (!reduced && !dark && hitPow >= 2 && he < 1.1) {
      var hu = he / 0.75, hc = heat >= 3 ? main : 5;
      if (hu < 1) { ctx.globalAlpha = (1 - hu) * (0.16 + hitPow * 0.05); ctx.drawImage(spHaze, 0, lerp(yH - F.h * 0.1, yF, hu * hu), W, F.h * 0.22); }
      if (hitPow >= 4) { hu = he / 0.95; if (hu < 1) { var se = Math.sin(hu * Math.PI) * 0.5; beam(hc, cx, yH - hgt * 0.4, lerp(1.05, -1.05, smooth(hu)), F.h * 0.85, F.w * 0.5, se); beam(0, cx, yH - hgt * 0.4, lerp(-1.05, 1.05, smooth(hu)), F.h * 0.85, F.w * 0.4, se * 0.6); } }
    }
    ctx.globalCompositeOperation = "source-over";
    if (!reduced && !dark && hitPow >= 4 && he < 4.6) {
      var nC = hitPow >= 6 ? 110 : 70;
      for (i = 0; i < nC; i++) {
        var q = confetti[i], ag = he - q[1] * 0.5; if (ag < 0) continue;
        var fx = F.x + F.w * (q[0] * 1.1 - 0.05) + Math.sin(ag * 2 + q[2]) * 14, fyy = yT + ag * F.h * 0.12 * q[3] + ag * ag * F.h * 0.026; if (fyy > H + 20) continue;
        var ci = heat === 5 ? 6 + q[4] : heat === 4 ? (i % 3 ? 4 : 0) : i % 3 ? 0 : 5, ca = q[2] + ag * 3 * q[3], cw = (1.2 + 1.6 * q[5]) * Math.cos(ag * 6 + q[2]);
        ctx.globalAlpha = 0.85 * (1 - smooth((he - 3.4) / 1.2)); ctx.fillStyle = rgba(COL[ci], 1); ctx.setTransform(k * Math.cos(ca), k * Math.sin(ca), -k * Math.sin(ca), k * Math.cos(ca), fx * k, fyy * k); ctx.fillRect(-cw, -4.5, cw * 2, i % 4 ? 8 : 15);
      }
      ctx.setTransform(k, 0, 0, k, 0, 0);
    }
    var du = (E.work * 0.5 + E.amb * 0.16 + (heat >= 4 ? 0.3 : 0)) * roomLit * (dark ? 0.2 : 1);
    if (level < 2 && du > 0.02) for (i = 0; i < dust.length; i++) {
      q = dust[i]; ctx.globalAlpha = du * (0.35 + 0.3 * Math.sin(T * 0.8 + q[2])); ctx.fillStyle = heat >= 4 && mood !== "youth" && i % 2 ? rgba(COL[heat === 5 ? 6 + i % 8 : 4], 1) : "#ffeede";
      ctx.fillRect(F.x + F.w * ((q[0] + Math.sin(T * 0.13 + q[2]) * 0.03 + 1) % 1), yT + (F.h * 0.6) * (((q[1] - T * 0.012 * q[3]) % 1 + 1) % 1), q[3] * 1.5, q[3] * 1.5);
    }
    /* --- 危険：端から暗くなる／周辺 --- */
    if (E.danger > 0.01) {
      var dg = E.danger, gr = ctx.createRadialGradient(cx, yH + F.h * 0.12, 0, cx, yH + F.h * 0.12, Math.max(F.w, F.h * 0.75));
      gr.addColorStop(0, "rgba(3,1,4,0)"); gr.addColorStop(clamp(0.62 - 0.5 * dg, 0.05, 1), "rgba(3,1,4,0)"); gr.addColorStop(clamp(0.98 - 0.55 * dg, 0.1, 1), "rgba(3,1,4," + (0.94 * dg).toFixed(3) + ")"); gr.addColorStop(1, "rgba(3,1,4," + (0.96 * dg).toFixed(3) + ")");
      ctx.globalAlpha = 1; ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    }
    ctx.globalAlpha = 1; ctx.drawImage(vig, 0, 0, W, H);
  }

  var HAZE = [0.27, 0.32, 0.38, 0.46, 0.56, 0.68];
  function drawCrowd(fl, soft, amb, crowd, de, T, beatPh, roomLit) {
    var i, j, p, k = dpr, hz = 0, legs = 1 - smooth((target() - 12) / 14), nP = 0, nL = 0, title = mood === "title", rush = mood === "rush" && !reduced;
    var he = t - hitAt, dim = mood === "result" ? 0.75 : 1, strong = [0.92, 0.94, 0.96, 1, 1, 1][heat], bloomK = [0.07, 0.17, 0.17, 0.2, 0.2, 0.2][heat];
    if (title) bloomK = 0.2;
    ctx.lineCap = "round";
    for (i = 0; i < order.length; i++) {
      p = order[i];
      while (hz < HAZE.length && p.s > HAZE[hz]) {   /* 列の間の霞。奥ほど明るい＝奥行き */
        var hy = yOf(HAZE[hz]), ha = amb * [0.2, 0.17, 0.13, 0.09, 0.055, 0.03][hz]; hz++;
        if (ha > 0.004) { ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = ha > 1 ? 1 : ha; ctx.drawImage(spHaze, 0, hy - F.h * 0.06, W, F.h * 0.17); ctx.globalCompositeOperation = "source-over"; }
      }
      if (t >= p.at) {
        if (p.on) { p.a = ease(p.a, 1, 8); p.l = ease(p.l, 1, p.a > 0.5 ? 12 : 1); } else { p.l = ease(p.l, 0, 5); if (p.l < 0.3) p.a = ease(p.a, 0, 5); }
      }
      if (p.a < 0.012 || crowd < 0.012) { p.L = 0; continue; }
      nP++;
      var h = p.hw, sway = reduced ? 0 : Math.sin(beatPh * Math.PI * p.odd + p.ph), jump = 0, raise = rush ? 0.6 : 0;
      if (!reduced) {
        if (rush) { var bt = (T * 140 / 60 + p.rnd * 0.12) % 1; jump = Math.sin(Math.min(1, bt / 0.75) * Math.PI) * h * 0.3; }
        if (hitPow >= 1 && he < 1.3) {
          var e2 = he - (hitPow < 4 ? p.depth * 0.34 : 0) - p.rnd * 0.09, amp = [0, 0.08, 0.22, 0.34, 0.5, 0.6, 0.75][hitPow];
          if (e2 > 0 && e2 < 0.8) { var u = e2 / 0.5; jump += (u < 1 ? Math.sin(u * Math.PI) : -0.14 * Math.sin((u - 1) / 0.6 * Math.PI)) * h * amp; if (hitPow > 1) raise = Math.max(raise, Math.sin(Math.min(1, e2 / 0.8) * Math.PI)); }
        }
      }
      var y = p.py - jump + (reduced ? 0 : Math.abs(sway) * h * 0.05), x0 = p.px + sway * h * 0.07, lift = p.lift, side = p.side;
      /* ライトの強さ：点く瞬間の輝き・消灯・危険（端から） */
      var lum = p.l * crowd * dim * strong * (1 + fl * soft * 0.25), white = false;
      if (p.on && !reduced && t - p.at < 0.9 && p.at > 0) lum *= 1 + 0.6 * Math.exp(-(t - p.at) / 0.2);
      if (dark) { var dk = reduced ? 0 : (1 - p.depth) * 0.4 + p.rnd * 0.05; if (de > dk) { lum *= reduced ? 1 - smooth(de / 0.3) : Math.exp(-(de - dk) / 0.04); white = de - dk < 0.05; } } else lum *= E.lit;
      if (E.danger > 0.01) { var ed = Math.abs(p.x - 0.5) * 2; lum *= 1 - E.danger * smooth((ed - (0.75 - 0.6 * E.danger)) / 0.3); }
      var hh = t - heatAt > p.depth * 0.42 + p.rnd * 0.06 || reduced ? heat : oldHeat, wave = t - heatAt - p.depth * 0.42; if (!reduced && wave > 0 && wave < 0.35) lum *= 1 + 0.5 * (1 - wave / 0.35);
      p.c = white ? 0 : title ? 5 : hh === 5 ? 6 + (p.hue + Math.floor(T * 1.6)) % 8 : hh; p.L = lum; if (lum > 0.03) nL++;
      var A = 0.26 + heat * 0.035, hdx = side * [1.2, 0.98, 0.72][lift] + sway * 0.24, hdy = [0.5, -0.36, -0.95][lift] - raise * [0.9, 0.75, 0.4][lift];
      p.th = p.ang * 0.7 + sway * A; var alpha = p.a * crowd * clamp(roomLit + 0.02, 0.06, 1);
      var rk = h * 1.12 / 200, bodyCol = SHADES[p.shade][0];
      for (j = 0; j < offsets.length; j++) {
        var x = x0 + offsets[j]; if (x < -h * 3 || x > W + h * 3) continue;
        var hx = x + hdx * h, hy2 = y + hdy * h;
        if (j === 0) { p.hx = hx; p.hy = hy2; }
        if (legs > 0.02 && p.i < 12) {   /* 人が少ない時だけ、足元と影まで */
          ctx.globalAlpha = alpha * legs * 0.6; ctx.drawImage(spShadow, x - h * 1.5 + (x - cx) * 0.06, y + h * 6.9, h * 3, h * 6);
          ctx.globalAlpha = alpha * legs; ctx.drawImage(spFull[p.full], x - h * 2.167, y - h * 0.667, h * 4.333, h * 8.333);
        }
        /* 腕 → ペンライト → 体（体が腕の根元を隠す） */
        ctx.globalAlpha = alpha; ctx.strokeStyle = rgbCache[p.shade]; ctx.fillStyle = rgbCache[p.shade]; ctx.lineWidth = h * 0.27;
        ctx.beginPath(); ctx.moveTo(x + side * h * 0.86, y + h * 2.0); ctx.quadraticCurveTo(x + side * h * 1.2, y + h * lerp(1.7, hdy, 0.4), hx, hy2 + h * 0.1); ctx.stroke();
        oval(ctx, hx, hy2, h * 0.21, h * 0.23);
        if (lum > 0.01) {
          var co = Math.cos(p.th) * rk * k, si = Math.sin(p.th) * rk * k;
          var al = lum > 1 ? 1 : lum;
          ctx.setTransform(co, si, -si, co, hx * k, hy2 * k); ctx.globalAlpha = al; ctx.drawImage(spRod[p.c], -52, -286);
          ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = al * (heat === 0 && !title ? 0.55 : 0.85); ctx.drawImage(spRodGlow[p.c], -52, -286);
          ctx.setTransform(k, 0, 0, k, 0, 0); ctx.globalCompositeOperation = "source-over";
        }
        ctx.globalAlpha = alpha;
        if (p.flip) { ctx.setTransform(-k, 0, 0, k, x * k, y * k); ctx.drawImage(spBody[p.v][p.shade], -h * 2, -h * 0.667, h * 4, h * 5); ctx.setTransform(k, 0, 0, k, 0, 0); }
        else ctx.drawImage(spBody[p.v][p.shade], x - h * 2, y - h * 0.667, h * 4, h * 5);
      }
    }
    nPeople = nP; nLights = nL;
    if (level < 2 || nL < 60) {   /* にじみ：光が隣の肩や髪、空気を染める */
      ctx.globalCompositeOperation = "lighter";
      for (i = 0; i < order.length; i++) {
        p = order[i]; if (p.L < 0.03) continue;
        var r = p.hw * (1.9 + heat * 0.12), gx = p.hx + Math.sin(p.th) * p.hw * 0.8, gy = p.hy - Math.cos(p.th) * p.hw * 0.8;
        ctx.globalAlpha = Math.min(0.4, p.L * bloomK * (nL > 120 ? 0.7 : 1) * (1 + fl * soft * 0.5));
        for (j = 0; j < offsets.length; j++) ctx.drawImage(spGlow[p.c], gx + offsets[j] - r, gy - r, r * 2, r * 2);
      }
      ctx.globalCompositeOperation = "source-over";
    }
  }
  var rgbCache = SHADES.map(function (s) { return rgba(s[0], 1); });

  /* ---------- 回す・止める ---------- */
  function visible() { return inited && !paused && onScreen && !doc.hidden; }
  function wake(sec) { activeUntil = Math.max(activeUntil, t + (sec || 0.8)); if (visible() && !raf) { last = 0; raf = w.requestAnimationFrame(frame); } }
  function stop() { if (raf) w.cancelAnimationFrame(raf); raf = 0; last = 0; }
  function still() { return reduced || mood === "result" || mood === "blackout" || (dark && t - darkAt > 1.6); }
  function frame(now) {
    raf = 0; if (!visible()) { last = 0; return; }
    var gap = last ? now - last : 16.7; last = now; dt = Math.min(0.1, gap / 1000); t += dt;
    if (houseAt > 0 && t >= houseUntil) { houseAt = -9; syncSeats(); makeSea(); }
    var s0 = w.performance.now(); draw(); frames++;
    msAvg += (w.performance.now() - s0 - msAvg) * 0.08; if (gap < 400) fpsAvg += (1000 / Math.max(1, gap) - fpsAvg) * 0.06;
    if (quality === "auto" && level < 2) {
      qHold -= dt;
      if (qHold <= 0 && gap < 400) { qSum += gap; if (++qN >= 40) { if (qSum / qN > 21) { level++; qHold = 4; rebuild(false); } qSum = qN = 0; } }
    }
    if (still() && t > activeUntil) { last = 0; return; }
    if (!raf) raf = w.requestAnimationFrame(frame);
  }
  function measure() {
    var r = cv.getBoundingClientRect(); W = Math.max(1, Math.round(r.width || cv.clientWidth || 390)); H = Math.max(1, Math.round(r.height || cv.clientHeight || 664));
    dpr = Math.min(num(w.devicePixelRatio, 1), [2, 1.5, 1][level]);
    F = { x: 0, y: 0, w: W, h: H };
    var f = opts.frame && opts.frame.getBoundingClientRect ? opts.frame.getBoundingClientRect() : null;
    if (f && f.width > 10 && f.height > 10) F = { x: f.left - r.left, y: f.top - r.top, w: f.width, h: f.height };
    else if (W > H * 0.8) { var fw = Math.min(480, H * 0.62); F = { x: (W - fw) / 2, y: 0, w: fw, h: H }; }
    offsets = W > F.w + 40 ? [0, -F.w, F.w] : [0];
    var bw = Math.round(W * dpr), bh = Math.round(H * dpr); if (cv.width !== bw || cv.height !== bh) { cv.width = bw; cv.height = bh; }
  }
  function rebuild(fadeBg) {
    if (!inited) return;
    var old = bg; measure(); layout(); bake(); if (fadeBg && old) { bgOld = old; bgAt = t; } else bgOld = null;
    seaKey = ""; makeSea(); if (!fadeBg) seaOld = null; syncSeats(); wake(1);
  }
  function resize() { rebuild(false); }
  function init(el, o) {
    if (!el || !el.getContext) return; var c2 = el.getContext("2d"); if (!c2) return;
    stop(); cv = el; ctx = c2; opts = o || {}; quality = opts.quality === "high" || opts.quality === "low" ? opts.quality : "auto"; level = quality === "low" ? 2 : 0; qHold = 1.2; qSum = qN = 0;
    if (opts.horizon !== undefined) view.horizon = clamp(num(opts.horizon, 0.33), 0.12, 0.7); if (opts.floor !== undefined) view.floor = clamp(num(opts.floor, 0.93), 0.3, 1.2);
    if (!seats.length) { makeLightSprites(); makePeople(); makeSeats(); }
    if (!inited) {
      inited = true;
      var mq = w.matchMedia ? w.matchMedia("(prefers-reduced-motion: reduce)") : null;
      if (mq) { reduced = mq.matches; var on = function () { reduced = mq.matches; wake(1); }; if (mq.addEventListener) mq.addEventListener("change", on); else if (mq.addListener) mq.addListener(on); }
      w.addEventListener("resize", onResize); w.addEventListener("orientationchange", onResize);
      doc.addEventListener("visibilitychange", function () { if (doc.hidden) stop(); else wake(0.6); });
      w.addEventListener("pageshow", function () { wake(0.6); });
    }
    if (init.io) init.io.disconnect(); onScreen = true;
    if (w.IntersectionObserver) { init.io = new w.IntersectionObserver(function (es) { onScreen = es[es.length - 1].isIntersecting; if (onScreen) wake(0.6); else stop(); }); init.io.observe(cv); }
    if (init.ro) init.ro.disconnect();
    if (w.ResizeObserver) { init.ro = new w.ResizeObserver(onResize); init.ro.observe(cv); if (opts.frame && opts.frame.nodeType) init.ro.observe(opts.frame); }
    rebuild(false); settle();
  }
  var rsz = 0;
  function onResize() {   /* 住所の欄の出入りで何度も来るので、まとめて1回。8px 未満の差では描き直さない */
    if (rsz) return; rsz = w.setTimeout(function () {
      rsz = 0; if (!cv) return; var r = cv.getBoundingClientRect(), f = opts.frame && opts.frame.getBoundingClientRect ? opts.frame.getBoundingClientRect() : r;
      if (Math.abs(r.width - W) >= 1 || Math.abs(r.height - H) >= 8 || (opts.frame && (Math.abs(f.width - F.w) >= 1 || Math.abs(f.left - r.left - F.x) >= 1 || Math.abs(f.height - F.h) >= 8))) resize();
    }, 120);
  }
  function settle() { /* 出現の途中を飛ばす（最初の表示・点検用） */
    var M = MOODS[mood]; E.amb = M[0]; E.room = M[1]; E.crowd = M[2]; E.perf = M[3]; E.work = M[4]; E.danger = dangerTo; E.lit = 1;
    for (var i = 0; i < SEATS; i++) { var p = seats[i]; p.on = i < target(); p.at = -9; p.a = p.l = p.on ? 1 : 0; }
    for (i = 0; i < 6; i++) { lampV[i] = mood === "youth" ? (LAMP_ORDER.indexOf(i) < lampsOn ? 1 : 0) : 1; lampT[i] = -9; }
    heatAt = -9; seaOld = bgOld = null; if (inited) makeSea(); seaOld = null; wake(0.6);
  }

  /* ---------- 外から呼ぶ物 ---------- */
  w.Stage = {
    init: init, resize: resize,
    setFans: function (n) { fans = Math.max(0, Math.floor(num(n, 0))); if (inited) syncSeats(); },
    setGroup: function (n) { group = Math.max(0, num(n, 0)); if (inited) { makeSea(); wake(1.2); } },
    setVenue: function (n) { n = clamp(Math.round(num(n, 0)), 0, 14); if (n === venue) return; venue = n; if (inited) rebuild(true); },
    setLights: function (n) { n = clamp(Math.round(num(n, 0)), 0, 6); for (var i = 0; i < 6; i++) { var on = LAMP_ORDER.indexOf(i) < n, was = LAMP_ORDER.indexOf(i) < lampsOn; if (on && !was) lampT[i] = t; if (!on) lampT[i] = -9; } lampsOn = n; wake(1.5); },
    setDanger: function (x) { dangerTo = clamp(num(x, 0), 0, 1); wake(1.6); },
    setHeat: function (h) { h = clamp(Math.round(num(h, 0)), 0, 5); if (h === heat) return; oldHeat = heat; heat = h; heatAt = t; if (inited) { makeSea(); } wake(1.2); },
    setMood: function (m) {
      if (!MOODS[m]) return; var was = mood; mood = m; moodAt = t;
      if (m !== "blackout" && dark) { dark = false; E.lit = 0; }
      if (inited && was !== m) { syncSeats(); makeSea(); }
      wake(m === "result" || m === "blackout" ? 2.6 : 1.6);
    },
    hit: function (n) {
      n = clamp(Math.round(num(n, 0)), 0, 6); if (!n || dark || mood === "blackout") return;
      if (t - lastPeak < 0.34) { hitPow = Math.max(hitPow, n); return; }   /* 明るさの山は1秒に3回まで */
      hitPow = n; hitAt = lastPeak = t; wake(n >= 4 ? 4.8 : 1.4);
    },
    fillHouse: function (ms) { houseAt = t; houseUntil = t + Math.max(400, num(ms, 2600)) / 1000; if (inited) { syncSeats(); makeSea(); } wake(num(ms, 2600) / 1000 + 2.5); },
    extinguish: function () { if (dark) return; dark = true; darkAt = t; houseAt = houseUntil = -9; wake(2.2); },
    setPaused: function (b) { paused = !!b; if (paused) stop(); else wake(0.6); },
    setView: function (o) { o = o || {}; if (o.horizon !== undefined) view.horizon = o.horizon === null ? null : clamp(num(o.horizon, 0.33), 0.12, 0.7); if (o.floor !== undefined) view.floor = clamp(num(o.floor, 0.93), 0.3, 1.2); if (inited) rebuild(false); },
    seek: function (ms) { t += Math.max(0, num(ms, 0)) / 1000; if (inited) settle(); },
    stats: function () {
      return { fps: Math.round(fpsAvg), avgMs: Math.round(msAvg * 10) / 10, running: !!raf, people: nPeople, lights: nLights, lamps: lampsOn, dpr: dpr, quality: quality, level: level, cap: SEATS, frames: frames,
        mood: mood, heat: heat, fans: fans, group: group, venue: venue, danger: dangerTo, extinguished: dark, reducedMotion: reduced, time: Math.round(t * 1000), horizon: F.h ? (yH - F.y) / F.h : 0, floor: view.floor };
    }
  };
}());
