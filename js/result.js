/* 地下アイドルスロット｜人生最後のチェキ（縦 1080×1620・横 1200×675）
   画面のカードと保存される画像は、ここで描いた同じ1枚。
   寸法を変える時は、下の「寸法の表」だけを直す。 */
(function () {
  "use strict";
  var PIT = "#0B080C", BONE = "#F3ECE2", DIM = "#A79FA3", LINE = "#3A2F3B", PINK = "#FF4D97", PEDGE = "#A8215F", GOLD = "#FFC940";
  var SIX = ["#FF4A3D", "#FFC940", "#3DDC84", "#4DA3FF", "#B47CFF", "#FF4D97"];
  var SHOUT = '"Dela Gothic One","Noto Sans JP",sans-serif';
  var READ = '"Noto Sans JP","Hiragino Sans",sans-serif';
  var NUM = '"Anton","Noto Sans JP",sans-serif';
  var HAND0 = '"Yusei Magic","Noto Sans JP",sans-serif', HAND = HAND0, handWt = 400;
  var TAU = Math.PI * 2;

  /* ================= 寸法の表 ================= */
  var TALL = {
    W: 1080, H: 1620, edge: 14,
    photo: { x: 80, y: 64, w: 920, h: 920 },
    tape: { right: 1024, cy: 912, h: 84, deg: -3, max: 54, room: 720, pad: 28 },
    name: { x: 80, two: [1104, 1204], one: 1162, max: 100, maxOne: 120, room: 920, deg: -1.5 },
    left: { x: 80, label: 1258, num: 1362 }, right: { x: 620, label: 1258, num: 1362, room: 380 },
    labelPx: 42, numPx: 104, unitPx: 42, pctPx: 60, leftRoom: 500,
    rule: { x: 80, y: 1388, w: 920, h: 3 },
    abil: { x: [80, 396, 712], r: [348, 664, 1000], y: [1444, 1502], name: 42, num: 54 },
    sign: { x: 112, y: 944, up: 846, deg: -6, max: 88, room: 640 },
    title: { x: 80, y: 1566, px: 42 }, by: { r: 1000, y: 1566, px: 40 }
  };
  var WIDE = {
    W: 1200, H: 675,
    glow: 420, card: { cx: 300, cy: 338, w: 480, h: 568, deg: -5, edge: 8 }, photo: { x: 24, y: 24, w: 432, h: 432 }, rank: { max: 44, room: 420, y: 526 }, sign: { x: 40, y: 434, up: 434, deg: -6, max: 48, room: 330 },
    lead: { x: 612, y: 96, px: 26 }, name: { x: 612, step: 86, first: [276, 233, 190], max: 76, room: 530 },
    rate: { x: 612, y: 424, px: 28, num: 44 }, fol: { x: 612, label: 480, px: 28, numX: 609, num: 612, numPx: 124, unit: 44, room: 500 },
    by: { r: 1150, y: 652, px: 22 }
  };
  /* 紙の色：[紙のグラデーション, 外周のグラデーション] */
  var PAPER = {
    white: [["#F3ECE2", "#F3ECE2"], ["#F3ECE2", "#F3ECE2"]],
    silver: [["#D3D8DF", "#FFFFFF", "#C9CED6"], ["#8E949E", "#F2F4F7", "#B5BBC4", "#8E949E"]],
    gold: [["#F7CF6A", "#FFF4CF", "#F0C65A"], ["#8A5A14", "#FFE9A0", "#FFC940", "#8A5A14"]],
    rainbow: [["#FFB3D3", "#FFE7A6", "#C4F5D3", "#BFE3FF", "#C9B4FF"], SIX]
  };
  /* 横の画像で、3行に折る名前 */
  var WIDE_LINES = { "卒業後、プロデューサーとして成功": ["卒業後、", "プロデューサー", "として成功"] };

  /* ================= 道具 ================= */
  function seedOf(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rngOf(seed) { return function () { var t = seed += 0x6D2B79F5; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function surface(W, H) { var c = document.createElement("canvas"); c.width = Math.max(1, Math.round(W)); c.height = Math.max(1, Math.round(H)); return c; }
  function rgba(hex, a) { var n = parseInt(hex.slice(1), 16); return "rgba(" + (n >> 16) + "," + (n >> 8 & 255) + "," + (n & 255) + "," + a + ")"; }
  function font(px, fam, wt) { return (wt || 400) + " " + px + "px " + fam; }
  function rr(c, x, y, W, H, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + W, y, x + W, y + H, r); c.arcTo(x + W, y + H, x, y + H, r); c.arcTo(x, y + H, x, y, r); c.arcTo(x, y, x + W, y, r); c.closePath(); }
  function rad(deg) { return deg * Math.PI / 180; }
  /* 幅に収まる大きさまで縮める */
  function fit(c, text, px, fam, wt, max) {
    c.font = font(px, fam, wt);
    var m = c.measureText(text).width;
    if (m > max) { px = Math.floor(px * max / m); c.font = font(px, fam, wt); }
    return px;
  }
  function put(c, text, x, y, color, align) { c.textAlign = align || "left"; c.textBaseline = "alphabetic"; c.fillStyle = color; c.fillText(text, x, y); }
  function comma(n) { return Math.round(n || 0).toLocaleString("en-US"); }
  function rateNum(r) { return r == null ? "" : r % 1 === 0 ? String(r) : r.toFixed(1); }
  function sweep(c, cols, W, H) { var g = c.createLinearGradient(0, 0, W, H); cols.forEach(function (h, i) { g.addColorStop(i / (cols.length - 1), h); }); return g; }
  function longest(L) { return L.reduce(function (a, b) { return Math.max(a, Array.from(b).length); }, 1); }
  function isHit(R) { return /^人気組|地下トップ|メジャー級/.test(R.rank); }

  /* ---- 光の部品（先に焼いて使い回す） ---- */
  var glowCache = {};
  function glow(hex) {
    if (glowCache[hex]) return glowCache[hex];
    var s = surface(128, 128), g = s.getContext("2d"), q = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    q.addColorStop(0, rgba(hex, 0.95)); q.addColorStop(0.22, rgba(hex, 0.48)); q.addColorStop(0.55, rgba(hex, 0.13)); q.addColorStop(1, rgba(hex, 0));
    g.fillStyle = q; g.fillRect(0, 0, 128, 128);
    return (glowCache[hex] = s);
  }
  function beam(c, x0, y0, x1, y1, wTop, wEnd, hex, a) {
    // 縁をやわらかくするため、細い三角を少しずつ広げて重ねる
    var dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L, n = 9;
    c.save(); c.globalCompositeOperation = "lighter";
    for (var i = 1; i <= n; i++) {
      var k = i / n, g = c.createLinearGradient(x0, y0, x1, y1), al = a / n * (1.55 - k);
      g.addColorStop(0, rgba(hex, al * 1.5)); g.addColorStop(0.35, rgba(hex, al * 0.8)); g.addColorStop(0.85, rgba(hex, al * 0.28)); g.addColorStop(1, rgba(hex, 0));
      c.fillStyle = g; c.beginPath();
      c.moveTo(x0 - nx * wTop * k, y0 - ny * wTop * k); c.lineTo(x0 + nx * wTop * k, y0 + ny * wTop * k);
      c.lineTo(x1 + nx * wEnd * k, y1 + ny * wEnd * k); c.lineTo(x1 - nx * wEnd * k, y1 - ny * wEnd * k);
      c.closePath(); c.fill();
    }
    c.restore();
  }
  function pool(c, x, y, rx, ry, hex, a) {
    c.save(); c.globalCompositeOperation = "lighter"; c.globalAlpha = a;
    c.drawImage(glow(hex), x - rx, y - ry, rx * 2, ry * 2); c.restore();
  }
  function capsule(c, x, y, W, H) { var r = Math.min(W, H) / 2; rr(c, x, y, W, H, r); }
  /* ペンライト1本。(x,y)＝手の位置、上へ伸びる */
  function penlight(c, x, y, len, wid, ang, hex, power, big) {
    var top = -len, tubeH = len * 0.72;
    c.save(); c.translate(x, y); c.rotate(ang);
    c.globalCompositeOperation = "lighter"; c.globalAlpha = 0.85 * power;
    var gw = wid * (big || 4.6), gh = len * (big ? 2.6 : 1.7);
    c.drawImage(glow(hex), -gw / 2, top + tubeH / 2 - gh / 2, gw, gh);
    c.globalCompositeOperation = "source-over"; c.globalAlpha = 1;
    capsule(c, -wid * 0.36, -len * 0.34, wid * 0.72, len * 0.36); c.fillStyle = "#2B232E"; c.fill();
    var g = c.createLinearGradient(-wid / 2, 0, wid / 2, 0);
    g.addColorStop(0, hex); g.addColorStop(0.3, "#FFF8F2"); g.addColorStop(0.66, "#FFF8F2"); g.addColorStop(1, hex);
    c.globalAlpha = 0.55 + 0.45 * power;
    capsule(c, -wid / 2, top, wid, tubeH); c.fillStyle = g; c.fill();
    c.restore();
  }
  /* 客席の1人（背中）。u＝ライトの長さ */
  function person(c, x, y, u, side, rim, a, rng) {
    var hx = x - side * u * 0.62, hy = y + u * 0.42, r = u * 0.40, type = rng();
    c.save(); c.globalAlpha = a; c.fillStyle = "#060407";
    c.lineCap = "round"; c.lineWidth = u * 0.30; c.strokeStyle = "#060407";
    c.beginPath(); c.moveTo(hx + side * u * 0.5, hy + u * 1.0); c.quadraticCurveTo(hx + side * u * 0.95, hy + u * 0.45, x, y - u * 0.05); c.stroke();
    c.beginPath(); c.moveTo(hx - u * 0.98, hy + u * 2.6); c.bezierCurveTo(hx - u * 0.98, hy + u * 0.75, hx - u * 0.5, hy + u * 0.62, hx, hy + u * 0.46);
    c.bezierCurveTo(hx + u * 0.5, hy + u * 0.62, hx + u * 0.98, hy + u * 0.75, hx + u * 0.98, hy + u * 2.6); c.closePath(); c.fill();
    c.beginPath(); c.ellipse(hx, hy, r * 0.92, r * 1.06, 0, 0, TAU); c.fill();
    if (type < 0.22) { c.beginPath(); c.ellipse(hx - r * 1.0, hy + r * 0.5, r * 0.34, r * 0.9, 0.25, 0, TAU); c.ellipse(hx + r * 1.0, hy + r * 0.5, r * 0.34, r * 0.9, -0.25, 0, TAU); c.fill(); }
    else if (type < 0.34) { c.beginPath(); c.ellipse(hx, hy - r * 1.0, r * 0.4, r * 0.4, 0, 0, TAU); c.fill(); }
    // 逆光の縁
    c.globalAlpha = a * 0.5; c.strokeStyle = rim; c.lineWidth = Math.max(1, u * 0.035);
    c.beginPath(); c.ellipse(hx, hy, r * 0.92, r * 1.06, 0, Math.PI * 1.12, Math.PI * 1.88); c.stroke();
    c.globalAlpha = a * 0.26;
    c.beginPath(); c.moveTo(hx - u * 0.9, hy + u * 1.1); c.quadraticCurveTo(hx - u * 0.62, hy + u * 0.7, hx - u * 0.3, hy + u * 0.6); c.stroke();
    c.beginPath(); c.moveTo(hx + u * 0.9, hy + u * 1.1); c.quadraticCurveTo(hx + u * 0.62, hy + u * 0.7, hx + u * 0.3, hy + u * 0.6); c.stroke();
    c.restore();
  }
  function micStand(c, x, y, h, rim) {
    c.save();
    pool(c, x, y + h * 0.02, h * 0.55, h * 0.12, rim, 0.35);
    c.fillStyle = "#08060A"; c.beginPath(); c.ellipse(x, y, h * 0.17, h * 0.04, 0, 0, TAU); c.fill();
    c.strokeStyle = rgba(rim, 0.75); c.lineWidth = h * 0.011; c.beginPath(); c.ellipse(x, y - h * 0.008, h * 0.17, h * 0.038, 0, Math.PI * 1.02, Math.PI * 1.98); c.stroke();
    c.strokeStyle = "#0A080C"; c.lineWidth = h * 0.036; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - h * 0.82); c.stroke();
    c.strokeStyle = rgba(rim, 0.85); c.lineWidth = h * 0.010; c.beginPath(); c.moveTo(x - h * 0.013, y - h * 0.03); c.lineTo(x - h * 0.013, y - h * 0.82); c.stroke();
    c.fillStyle = "#0A080C"; c.fillRect(x - h * 0.03, y - h * 0.5, h * 0.06, h * 0.07);
    c.translate(x, y - h * 0.82); c.rotate(-0.42);
    c.fillStyle = "#0D0A10"; rr(c, -h * 0.034, -h * 0.17, h * 0.068, h * 0.2, h * 0.02); c.fill();
    c.strokeStyle = rgba(rim, 0.8); c.lineWidth = h * 0.009; c.beginPath(); c.moveTo(-h * 0.034, 0); c.lineTo(-h * 0.034, -h * 0.16); c.stroke();
    var g = c.createRadialGradient(-h * 0.02, -h * 0.225, h * 0.005, 0, -h * 0.2, h * 0.072);
    g.addColorStop(0, "#FFF8F0"); g.addColorStop(0.35, "#9C929A"); g.addColorStop(1, "#1A151C");
    c.fillStyle = g; c.beginPath(); c.arc(0, -h * 0.2, h * 0.066, 0, TAU); c.fill();
    c.restore();
  }

  /* ---- 会場の絵 ---- */
  function seatsFor(W, k, rng, cx) {
    var rows = [[318, 27, 7, 34], [348, 35, 9, 28], [386, 46, 12, 22], [434, 62, 16, 16], [496, 84, 21, 11]];
    var out = [];
    [0, 0.5].forEach(function (shift, pass) {
      rows.forEach(function (q, ri) {
        var n = Math.max(6, Math.round(q[3] * W / (1032 * k) * 1.06)), gap = W / n, list = [];
        for (var i = 0; i < n; i++) {
          var x = (i + 0.5 + shift) * gap + (rng() - 0.5) * gap * 0.7;
          list.push({ x: x, y: (q[0] + (rng() - 0.5) * q[1] * 0.46 + (pass ? q[1] * 0.3 : 0)) * k, len: q[1] * k * (0.9 + rng() * 0.2), w: q[2] * k, ang: (rng() - 0.5) * 0.5, row: ri, side: rng() < 0.5 ? -1 : 1, hue: rng() });
        }
        list.sort(function (a, b) { return Math.abs(a.x - cx) - Math.abs(b.x - cx); });
        out = out.concat(list);
      });
    });
    return out;
  }
  function lightCount(n) { n = Math.max(0, n || 0); var v = n <= 100 ? n : 100 + (Math.min(n, 400) - 100) / 300 * 80; return Math.max(1, Math.min(190, Math.round(v))); }
  function lightColor(tier, hue) {
    if (tier === "rainbow") return SIX[Math.floor(hue * 6) % 6];
    if (tier === "gold" && hue < 0.34) return GOLD;
    return hue > 0.82 ? "#FFEFE6" : PINK;
  }
  function scene(W, H, R, opt) {
    opt = opt || {};
    var s = surface(W, H), c = s.getContext("2d"), k = H / 470, cx = W * (opt.cx || 0.5), fy = 272 * k;
    var rng = rngOf(seedOf(R.name + "|" + R.followers)), i, g, x;
    var bright = R.kind === "bright", quiet = R.kind === "quiet", fired = R.kind === "fired";
    var legend = R.name === "ファン1人のまま伝説化";
    var warm = R.tier === "gold" || R.tier === "rainbow";
    var air = bright ? PINK : quiet ? "#4D7BFF" : "#B9B3C0";
    c.fillStyle = PIT; c.fillRect(0, 0, W, H);
    g = c.createRadialGradient(cx, fy * 0.7, 10, cx, fy * 0.7, W * 0.62);
    g.addColorStop(0, rgba(air, bright ? 0.34 : 0.10)); g.addColorStop(0.5, rgba(air, bright ? 0.10 : 0.03)); g.addColorStop(1, rgba(air, 0));
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    // 奥の幕のひだ
    for (x = -10; x < W; x += 13 * k + rng() * 12 * k) {
      var d = 1 - Math.min(1, Math.abs(x - cx) / (W * 0.56)), al = (bright ? 0.34 : 0.10) * d;
      g = c.createLinearGradient(x, 0, x + 20 * k, 0);
      g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(0.5, rgba(bright ? "#A02A66" : "#4A4452", al)); g.addColorStop(1, "rgba(0,0,0," + (0.3 * d) + ")");
      c.fillStyle = g; c.fillRect(x, 34 * k, 20 * k, fy - 34 * k);
    }
    // 上の照明の骨組み
    c.strokeStyle = "#1B141D"; c.lineWidth = 3 * k;
    [26, 46].forEach(function (yy) { c.beginPath(); c.moveTo(0, yy * k); c.lineTo(W, yy * k); c.stroke(); });
    c.lineWidth = 1.6 * k;
    for (x = 0; x < W; x += 40 * k) { c.beginPath(); c.moveTo(x, 26 * k); c.lineTo(x + 20 * k, 46 * k); c.lineTo(x + 40 * k, 26 * k); c.stroke(); }
    // 照明
    var lampsX = [0.06, 0.2, 0.35, 0.5, 0.65, 0.8, 0.94];
    lampsX.forEach(function (px, li) {
      var lx = W * px + (cx - W / 2) * 0.6;
      c.fillStyle = "#151017"; rr(c, lx - 10 * k, 44 * k, 20 * k, 20 * k, 3 * k); c.fill();
      if (!bright) return;
      var mid = li === 3, hex = mid ? "#FFE3EE" : (warm && li % 2 ? GOLD : R.tier === "rainbow" ? SIX[li % 6] : PINK);
      var tx = mid ? cx : lx + (lx - cx) * (li % 2 ? -0.55 : 0.5), ty = mid ? fy + 26 * k : fy + (li % 2 ? 40 : 150) * k;
      beam(c, lx, 62 * k, tx, ty, 5 * k, (mid ? 92 : 62) * k, hex, mid ? 0.95 : 0.62);
      c.save(); c.globalCompositeOperation = "lighter"; c.drawImage(glow(hex), lx - 34 * k, 30 * k, 68 * k, 68 * k); c.restore();
    });
    if (!bright) {
      var hex2 = quiet ? "#86A6FF" : "#EDE6F2";
      beam(c, cx, 58 * k, cx, fy + 20 * k, 3 * k, (fired ? 74 : 48) * k, hex2, fired ? 0.55 : 0.5);
      c.save(); c.globalCompositeOperation = "lighter"; c.globalAlpha = 0.7; c.drawImage(glow(hex2), cx - 20 * k, 42 * k, 40 * k, 40 * k); c.restore();
    }
    // ステージの床と前の縁
    g = c.createLinearGradient(0, fy - 30 * k, 0, fy + 8 * k);
    g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, rgba(air, bright ? 0.20 : 0.05));
    c.fillStyle = g; c.fillRect(0, fy - 30 * k, W, 38 * k);
    pool(c, cx, fy, 250 * k, 42 * k, bright ? "#FFD3E4" : quiet ? "#86A6FF" : "#EDE6F2", bright ? 0.85 : 0.34);
    g = c.createLinearGradient(0, fy + 8 * k, 0, fy + 46 * k);
    g.addColorStop(0, "#171019"); g.addColorStop(1, "#060406");
    c.fillStyle = g; c.fillRect(0, fy + 8 * k, W, 40 * k);
    g = c.createLinearGradient(0, 0, W, 0);
    g.addColorStop(0, rgba(air, 0)); g.addColorStop(cx / W, rgba(bright ? "#FFC6DC" : air, bright ? 0.85 : 0.35)); g.addColorStop(1, rgba(air, 0));
    c.fillStyle = g; c.fillRect(0, fy + 7 * k, W, 2 * k);
    // 客席の床
    g = c.createLinearGradient(0, fy + 46 * k, 0, H);
    g.addColorStop(0, "#070508"); g.addColorStop(1, "#040304");
    c.fillStyle = g; c.fillRect(0, fy + 46 * k, W, H);
    pool(c, cx, fy + 70 * k, 330 * k, 60 * k, air, bright ? 0.30 : 0.08);
    micStand(c, cx, fy + 2 * k, 156 * k, bright ? "#FFF0E6" : quiet ? "#C9D6FF" : "#E9E2EC");
    // 霧
    c.save(); c.globalCompositeOperation = "lighter";
    for (i = 0; i < 6; i++) { c.globalAlpha = bright ? 0.10 : 0.035; var hw = (240 + rng() * 360) * k; c.drawImage(glow(air), rng() * W - hw, (130 + rng() * 170) * k, hw * 2, 90 * k); }
    // ほこり
    for (i = 0; i < (bright ? 70 : 34); i++) {
      var q = rng(), px2 = cx + (rng() - 0.5) * (bright ? W * 0.9 : 120 * k), py = 70 * k + rng() * (fy - 70 * k), rad = (0.8 + q * q * 3.2) * k;
      c.globalAlpha = 0.12 + rng() * 0.4; c.fillStyle = "#FFF4EA"; c.beginPath(); c.arc(px2, py, rad, 0, TAU); c.fill();
    }
    c.restore();
    // 奥の小さな光＝グループの人気
    if (bright && !legend) {
      var far = Math.max(0, Math.min(150, Math.round(65 * (Math.log10(Math.max(1, R.groupFollowers || R.followers || 1)) - 2.2))));
      c.save(); c.globalCompositeOperation = "lighter";
      for (i = 0; i < far; i++) { c.globalAlpha = 0.22 + rng() * 0.24; var fz = (7 + rng() * 6) * k; c.drawImage(glow(lightColor(R.tier, rng())), rng() * W - fz, fy + (34 + rng() * 22) * k - fz, fz * 2, fz * 2); }
      c.restore();
    }
    // 客席
    var all = seatsFor(W, k, rng, cx), list = [];
    if (bright && !legend) list = all.slice(0, lightCount(R.peakFans));
    else if (legend) list = [{ x: cx - 8 * k, y: 424 * k, len: 76 * k, w: 19 * k, ang: -0.08, row: 4, side: 1, hue: 0, gold: true }];
    else if (fired || quiet) list = [{ x: cx - (fired ? 120 : 0) * k, y: 416 * k, len: 60 * k, w: 15 * k, ang: -0.12, row: 3, side: 1, hue: 0.5, lone: true }];
    if (fired) {
      // 床に落ちたフライヤーと、消えたペンライト
      for (i = 0; i < 9; i++) {
        c.save(); c.translate(W * (0.06 + rng() * 0.88), (368 + rng() * 74) * k); c.rotate(rng() * 3); c.transform(1, 0, -0.5, 0.42, 0, 0);
        c.fillStyle = "rgba(190,178,190," + (0.07 + rng() * 0.10) + ")"; c.fillRect(-20 * k, -27 * k, 40 * k, 54 * k);
        c.fillStyle = "rgba(0,0,0,.4)"; c.fillRect(-14 * k, -20 * k, 28 * k, 16 * k); c.fillRect(-14 * k, 2 * k, 22 * k, 4 * k); c.restore();
      }
      for (i = 0; i < 4; i++) {
        c.save(); c.translate(W * (0.12 + rng() * 0.76), (380 + rng() * 60) * k); c.rotate(1.2 + rng() * 0.8);
        capsule(c, -5 * k, -26 * k, 10 * k, 40 * k); c.fillStyle = "rgba(150,140,150,.16)"; c.fill(); c.restore();
      }
    }
    list.sort(function (a, b) { return a.row - b.row || a.y - b.y; });
    list.forEach(function (p) {
      var hex = p.gold ? GOLD : p.lone ? PINK : lightColor(R.tier, p.hue), pw = [0.62, 0.72, 0.84, 0.94, 1][p.row];
      if (!p.lone && !p.gold) person(c, p.x, p.y, p.len * (p.row > 2 ? 0.86 : 0.8), p.side, hex, p.row < 2 ? 0.82 : 0.96, rng);
      penlight(c, p.x, p.y, p.len, p.w, p.ang, hex, pw, p.gold ? 15 : p.lone ? 11 : 0);
    });
    // 紙吹雪（上半分だけ）
    if (bright) {
      var cols = R.tier === "rainbow" ? SIX : warm ? [BONE, GOLD, PINK, GOLD] : [BONE, PINK, BONE, "#FF9CC6"];
      for (i = 0; i < 46; i++) {
        var z = 0.5 + rng() * 1.1;
        c.save(); c.translate(rng() * W, rng() * fy * 1.02); c.rotate(rng() * TAU); c.transform(1, 0, (rng() - 0.5) * 0.9, 0.35 + rng() * 0.65, 0, 0);
        c.globalAlpha = 0.45 + rng() * 0.5; c.fillStyle = cols[Math.floor(rng() * cols.length)];
        c.fillRect(-4 * k * z, -8 * k * z, 8 * k * z, 16 * k * z); c.restore();
      }
    }
    // 四辺を闇へ溶かす
    function melt(x0, y0, x1, y1, rx, ry, rw, rh) { var m = c.createLinearGradient(x0, y0, x1, y1); m.addColorStop(0, "rgba(0,0,0,1)"); m.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = m; c.fillRect(rx, ry, rw, rh); }
    c.globalCompositeOperation = "destination-out";
    if (opt.top) melt(0, 0, 0, opt.top, 0, 0, W, opt.top);
    if (opt.bottom) melt(0, H, 0, H - opt.bottom, 0, H - opt.bottom, W, opt.bottom);
    c.globalCompositeOperation = "source-over";
    return s;
  }

  /* ================= チェキ ================= */
  function paper(c, W, H, edge, tier) {
    var p = PAPER[tier] || PAPER.white, rng = rngOf(91), i;
    c.fillStyle = sweep(c, p[1], W, H); c.fillRect(0, 0, W, H);
    c.fillStyle = sweep(c, p[0], W, H); c.fillRect(edge, edge, W - edge * 2, H - edge * 2);
    // 紙の目と、縁の段差
    c.save(); c.beginPath(); c.rect(edge, edge, W - edge * 2, H - edge * 2); c.clip();
    for (i = 0; i < W * H / 2600; i++) { c.fillStyle = rng() < 0.5 ? "rgba(255,255,255,.10)" : "rgba(60,40,50,.035)"; c.fillRect(rng() * W, rng() * H, 1 + rng() * 2, 1 + rng() * 2); }
    c.restore();
    c.lineWidth = Math.max(1, edge / 10); c.strokeStyle = tier === "white" ? "rgba(58,47,59,.2)" : "rgba(58,47,59,.3)"; c.strokeRect(edge, edge, W - edge * 2, H - edge * 2);
    if (tier !== "white") { c.strokeStyle = "rgba(255,255,255,.65)"; c.strokeRect(edge - 2, edge - 2, W - edge * 2 + 4, H - edge * 2 + 4); }
  }
  /* 現像に失敗したチェキ：黒い写真の真ん中に、ピンクの光1本 */
  function blank(S) {
    var s = surface(S, S), c = s.getContext("2d"), g = c.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S * 0.7);
    g.addColorStop(0, "#1A1418"); g.addColorStop(1, PIT); c.fillStyle = g; c.fillRect(0, 0, S, S);
    penlight(c, S * 0.46, S * 0.66, S * 0.34, S * 0.085, 0.31, PINK, 1, 11);
    return s;
  }
  var lastPhoto = null;   // 同じ結果で縦と横を描く時、客席の絵を2度描かない
  function photoOf(R, art) {
    if (art) return art;
    if (lastPhoto && lastPhoto.R === R) return lastPhoto.cv;
    var cv;
    try { cv = scene(920, 920, R, { top: 0, bottom: 0 }); } catch (e) { cv = blank(920); }
    lastPhoto = { R: R, cv: cv };
    return cv;
  }
  function photo(c, box, pic) {
    var iw = pic.naturalWidth || pic.width, ih = pic.naturalHeight || pic.height, s = Math.min(iw / box.w, ih / box.h), sw = box.w * s, sh = box.h * s;
    c.fillStyle = "#1A1418"; c.fillRect(box.x, box.y, box.w, box.h);
    c.imageSmoothingQuality = "high";
    c.drawImage(pic, (iw - sw) / 2, (ih - sh) / 2, sw, sh, box.x, box.y, box.w, box.h);
    // 写真の面のつや
    var g = c.createLinearGradient(box.x, box.y, box.x + box.w, box.y + box.h);
    g.addColorStop(0, "rgba(255,255,255,.10)"); g.addColorStop(0.28, "rgba(255,255,255,.03)"); g.addColorStop(0.5, "rgba(255,255,255,0)");
    c.fillStyle = g; c.fillRect(box.x, box.y, box.w, box.h);
    // 紙との境目：写真は紙より少し沈んでいる（内側の影＋細い線＋下の明るい縁）
    var e = box.w / 46, k;
    c.save(); c.beginPath(); c.rect(box.x, box.y, box.w, box.h); c.clip();
    c.shadowColor = "rgba(20,8,16,.55)"; c.shadowBlur = e; c.shadowOffsetY = e / 4; c.strokeStyle = "rgba(20,8,16,.9)"; c.lineWidth = 4; c.strokeRect(box.x - 2, box.y - 2, box.w + 4, box.h + 4);
    c.restore();
    k = Math.max(1.5, box.w / 306); c.lineWidth = k; c.strokeStyle = "rgba(58,47,59,.8)"; c.strokeRect(box.x - k / 2, box.y - k / 2, box.w + k, box.h + k);
    c.strokeStyle = "rgba(255,255,255,.7)"; c.lineWidth = k * 0.7; c.beginPath(); c.moveTo(box.x - k, box.y + box.h + k * 1.6); c.lineTo(box.x + box.w + k, box.y + box.h + k * 1.6); c.stroke();
  }
  /* 芸名のサイン（写真の左下に、ピンクのペンで）。デビュー前に終わった人生には無い */
  function signName(R) { return R.pre ? "" : Array.from(String(R.idolName || "").replace(/\s+/g, " ").trim()).slice(0, 12).join(""); }
  function sign(c, T, R, tapeLeft) {
    var t = signName(R), px, W, all; if (!t) return;
    px = Math.min(T.max, Math.floor(T.room / (Array.from(t).length + 1.2)));
    px = fit(c, t, px, HAND, handWt, T.room - px * 1.2);
    c.font = font(px, HAND, handWt); W = c.measureText(t).width; all = W + px * 1.1;
    c.save(); c.translate(T.x, T.x + all + 24 > tapeLeft ? T.up : T.y); c.rotate(rad(T.deg));
    c.lineJoin = "round"; c.textAlign = "left"; c.textBaseline = "alphabetic";
    function heart() {   // ハートは字でなく線で描く（書体に無いため）
      var h = px * 0.34, x = W + px * 0.66, y = -px * 0.4; c.beginPath(); c.moveTo(x, y + h * 0.9);
      c.bezierCurveTo(x - h * 1.5, y - h * 0.1, x - h * 0.9, y - h * 1.1, x, y - h * 0.3); c.bezierCurveTo(x + h * 0.9, y - h * 1.15, x + h * 1.5, y - h * 0.15, x + h * 0.1, y + h * 0.95);
    }
    c.shadowColor = "rgba(20,8,16,.45)"; c.shadowBlur = px * 0.14; c.shadowOffsetY = px * 0.04;
    c.strokeStyle = "#FFFFFF"; c.lineWidth = px * 0.2; c.strokeText(t, 0, 0); heart(); c.lineCap = "round"; c.lineWidth = px * 0.26; c.stroke();
    c.shadowColor = "transparent";
    c.fillStyle = PINK; c.strokeStyle = PINK; c.lineWidth = px * 0.035; c.fillText(t, 0, 0); c.strokeText(t, 0, 0); heart(); c.lineWidth = px * 0.1; c.stroke();
    c.restore();
  }
  /* 養生テープ。右端と中心の高さで置く。戻り値＝左端の x */
  function tape(c, T, R) {
    var n = Array.from(R.rank).length, px = Math.min(T.max, Math.floor(T.room / n)), rng = rngOf(seedOf(R.rank)), i, k;
    c.font = font(px, HAND, handWt);
    var W = c.measureText(R.rank).width + T.pad * 2, H = T.h, gold = isHit(R);
    c.save(); c.translate(T.right, T.cy); c.rotate(rad(T.deg)); c.translate(-W, -H / 2);
    c.beginPath(); c.moveTo(0, 0); c.lineTo(W, 0);
    for (i = 1, k = 9; i <= k; i++) c.lineTo(W - (i % 2 ? 3 + rng() * 6 : rng() * 2), H * i / k);
    c.lineTo(0, H);
    for (i = k - 1; i >= 0; i--) c.lineTo(i % 2 ? 3 + rng() * 6 : rng() * 2, H * i / k);
    c.closePath();
    c.save(); c.shadowColor = "rgba(0,0,0,.45)"; c.shadowBlur = 14; c.shadowOffsetY = 5;
    var g = c.createLinearGradient(0, 0, 0, H);
    if (gold) { g.addColorStop(0, "#FFE08A"); g.addColorStop(0.5, "#FFC940"); g.addColorStop(1, "#EDB52E"); } else { g.addColorStop(0, "#FBF6EE"); g.addColorStop(0.5, BONE); g.addColorStop(1, "#E2D9CC"); }
    c.fillStyle = g; c.fill(); c.restore();
    c.save(); c.clip();   // 布の目
    c.globalAlpha = 0.07; c.fillStyle = "#3A2F3B"; for (i = 0; i < W; i += 5) c.fillRect(i + rng() * 2, 0, 1.2, H); for (i = 0; i < H; i += 7) c.fillRect(0, i + rng() * 2, W, 1);
    c.restore();
    c.font = font(px, HAND, handWt); c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = PIT; c.fillText(R.rank, W / 2, H / 2 + px * 0.04);
    c.restore();
    return T.right - W;
  }
  /* 1桁ずつ同じ幅で置く数字。戻り値＝右端の x */
  function digits(c, str, x, y, px, color, maxW) {
    var dw, cw;
    function measure() { c.font = font(px, NUM); dw = 0; for (var i = 0; i < 10; i++) dw = Math.max(dw, c.measureText(String(i)).width); cw = c.measureText(",").width; }
    function total() { var t = 0; for (var i = 0; i < str.length; i++) t += /\d/.test(str[i]) ? dw : cw; return t; }
    measure(); while (total() > maxW && px > 20) { px -= 4; measure(); }
    c.textBaseline = "alphabetic"; c.textAlign = "center"; c.fillStyle = color;
    for (var i = 0; i < str.length; i++) { var wd = /\d/.test(str[i]) ? dw : cw; c.fillText(str[i], x + wd / 2, y); x += wd; }
    return x;
  }
  function cardLines(R) { return R.name.length <= 8 ? [R.name] : R.lines && R.lines.length ? R.lines : [R.name]; }

  function tall(cv, R, art) {
    var L = TALL, c, lines = cardLines(R), x;
    cv.width = L.W; cv.height = L.H; c = cv.getContext("2d");
    paper(c, L.W, L.H, L.edge, R.tier);
    photo(c, L.photo, photoOf(R, art));
    sign(c, L.sign, R, tape(c, L.tape, R));
    // 結末の名前（手書き）
    var one = lines.length === 1, px = Math.min(one ? L.name.maxOne : L.name.max, Math.floor(L.name.room / longest(lines)));
    lines.forEach(function (t) { px = fit(c, t, px, HAND, handWt, L.name.room); });
    c.font = font(px, HAND, handWt);
    (one ? [L.name.one] : L.name.two).forEach(function (y, i) { c.save(); c.translate(L.name.x, y); c.rotate(rad(L.name.deg)); put(c, lines[i] || "", 0, 0, PIT); c.restore(); });
    // 数字2つ
    c.font = font(L.labelPx, READ, 900); put(c, R.pre ? "享年" : "個人フォロワー", L.left.x, L.left.label, LINE);
    x = digits(c, R.pre ? String(R.age) : comma(R.followers), L.left.x - 2, L.left.num, L.numPx, PIT, L.leftRoom - 60);
    c.font = font(L.unitPx, READ, 900); put(c, R.pre ? "歳" : "人", x + 10, L.left.num, PIT);
    if (R.rate != null) {
      fit(c, "この結末になる確率", L.labelPx, READ, 900, L.right.room); put(c, "この結末になる確率", L.right.x, L.right.label, LINE);
      x = digits(c, rateNum(R.rate), L.right.x - 2, L.right.num, L.numPx, PIT, 300);
      c.font = font(L.pctPx, NUM); put(c, "%", x + 8, L.right.num, PIT);
    }
    c.fillStyle = LINE; c.fillRect(L.rule.x, L.rule.y, L.rule.w, L.rule.h);
    (R.abilities || []).slice(0, 6).forEach(function (a, n) {
      var i = n % 3, y = L.abil.y[n / 3 | 0];
      fit(c, a[0], L.abil.name, READ, 700, 178); put(c, a[0], L.abil.x[i], y, LINE);
      c.font = font(L.abil.num, NUM); put(c, String(a[1]), L.abil.r[i], y, a[1] >= 85 ? PEDGE : PIT, "right");
    });
    c.font = font(L.title.px, SHOUT); put(c, "地下アイドルスロット", L.title.x, L.title.y, PIT);
    c.font = font(L.by.px, READ, 700); put(c, "@fukusosu_world", L.by.r, L.by.y, LINE, "right");
  }
  function wide(cv, R, art) {
    var L = WIDE, c, x, C = L.card, lines = WIDE_LINES[R.name] || cardLines(R), hot = R.tier === "gold" || R.tier === "rainbow";
    cv.width = L.W; cv.height = L.H; c = cv.getContext("2d");
    c.fillStyle = PIT; c.fillRect(0, 0, L.W, L.H);
    var g = c.createRadialGradient(C.cx, C.cy, 0, C.cx, C.cy, L.glow); g.addColorStop(0, rgba(PINK, 0.3)); g.addColorStop(0.6, rgba(PINK, 0.12)); g.addColorStop(1, rgba(PINK, 0));
    c.fillStyle = g; c.fillRect(0, 0, L.W, L.H);
    var s = surface(C.w * 2, C.h * 2), q = s.getContext("2d"); q.scale(2, 2);
    paper(q, C.w, C.h, C.edge, R.tier); photo(q, L.photo, photoOf(R, art)); sign(q, L.sign, R, 9999 + L.sign.x);
    fit(q, R.rank, Math.min(L.rank.max, Math.floor(L.rank.room / Array.from(R.rank).length)), HAND, handWt, L.rank.room);
    put(q, R.rank, C.w / 2, L.rank.y, PIT, "center");
    c.save(); c.translate(C.cx, C.cy); c.rotate(rad(C.deg)); c.shadowColor = "rgba(0,0,0,.7)"; c.shadowBlur = 40; c.shadowOffsetY = 14; c.imageSmoothingQuality = "high"; c.drawImage(s, -C.w / 2, -C.h / 2, C.w, C.h); c.restore();
    c.font = font(L.lead.px, READ, 700); put(c, "地下アイドルスロットを回した結果", L.lead.x, L.lead.y, DIM);
    var px = Math.min(L.name.max, Math.floor(L.name.room / longest(lines)));
    c.font = font(px, HAND, handWt); lines.forEach(function (t, i) { put(c, t, L.name.x, L.name.first[lines.length - 1] + i * L.name.step, BONE); });
    if (R.rate != null) { c.font = font(L.rate.px, READ, 700); put(c, "この結末になる確率", L.rate.x, L.rate.y, DIM); x = L.rate.x + c.measureText("この結末になる確率").width + 16; c.font = font(L.rate.num, NUM); put(c, rateNum(R.rate) + "%", x, L.rate.y + 2, hot ? GOLD : BONE); }
    c.font = font(L.fol.px, READ, 700); put(c, R.pre ? "享年" : "個人フォロワー", L.fol.x, L.fol.label, DIM);
    x = digits(c, R.pre ? String(R.age) : comma(R.followers), L.fol.numX, L.fol.num, L.fol.numPx, BONE, L.fol.room - 60);
    c.font = font(L.fol.unit, READ, 900); put(c, R.pre ? "歳" : "人", x + 12, L.fol.num, BONE);
    c.font = font(L.by.px, READ, 700); put(c, "@fukusosu_world", L.by.r, L.by.y, DIM, "right");
  }

  /* ================= 手書きの書体 ================= */
  /* 使う字（結末20・称号11）だけを読む。3秒で来なければ、普通の太い字で描く */
  var HAND_TEXT = "トラックに轢かれて人生終了餅を詰まらせ川で流さ自転車事故過労倒、そのまま病んで活動休止→フェードアウ繋がりバレ解雇メンエスイ客裏垢特定晒し炎上運営金持夜逃げ・散連帯所産チキ列ゼロ続リ伝説化ソズっ武道館へ有名グループ移籍水揚結婚卒業やたいことが見つかて後プデューサとして成功決断ジャ級アドル（ーム）地下トップiLiFE!人気組の最位中堅小箱デビューしたて地底になる前に終了1務きァ";
  var handJob = null;
  function loadHand() {
    if (handJob) return handJob;
    var f = document.fonts;
    if (!f || !f.load) { HAND = READ; handWt = 900; return (handJob = Promise.resolve(false)); }
    var text = Array.from(new Set(Array.from(HAND_TEXT))).join("");
    handJob = new Promise(function (ok) {
      var l = document.createElement("link"); l.rel = "stylesheet";
      l.onload = function () { f.load('400 60px "Yusei Magic"', text).then(function (a) { ok(a && a.length > 0); }, function () { ok(false); }); };
      l.onerror = function () { ok(false); };
      setTimeout(function () { ok(false); }, 3000);
      l.href = "https://fonts.googleapis.com/css2?family=Yusei+Magic&display=block&text=" + encodeURIComponent(text);
      document.head.appendChild(l);
    }).then(function (got) { HAND = got ? HAND0 : READ; handWt = got ? 400 : 900; if (!got) handJob = null; return got; });
    return handJob;
  }
  /* 芸名は好きな字で付けられるので、上の字に無い字がある時だけ、書体の残りから要る分を読む */
  function loadSign(R) {
    var f = document.fonts, t = signName(R), more = Array.from(t).filter(function (ch) { return HAND_TEXT.indexOf(ch) < 0; }).join("");
    if (!more || !f || !f.load) return Promise.resolve();
    return new Promise(function (ok) {
      var l = document.getElementById("hand-all");
      function go() { f.load('400 60px "Yusei Magic"', more).then(ok, ok); }
      setTimeout(ok, 3000);
      if (l) { go(); return; }
      l = document.createElement("link"); l.id = "hand-all"; l.rel = "stylesheet"; l.onload = go; l.onerror = function () { document.head.removeChild(l); ok(); };
      l.href = "https://fonts.googleapis.com/css2?family=Yusei+Magic&display=block";
      document.head.insertBefore(l, document.head.firstChild);   // 先に置く＝結末の字は、軽い方が優先される
    });
  }
  window.ResultCard = {
    size: function (kind) { var L = kind === "wide" ? WIDE : TALL; return [L.W, L.H]; },
    fonts: function (R) {
      var f = document.fonts; if (!f || !f.load) return loadHand();
      var txt = "地下アイドルスロットを回した結果この結末になる確率個人フォロワー人享年歳" + R.abilities.map(function (a) { return a[0]; }).join("");
      var jobs = [f.load('400 42px "Dela Gothic One"', "地下アイドルスロット"), f.load('400 60px "Anton"', "0123456789,.%"), f.load('700 40px "Noto Sans JP"', txt + "@fukusosu_world"), f.load('900 40px "Noto Sans JP"', txt)];
      return Promise.race([Promise.all(jobs.concat(loadHand(), loadSign(R))).catch(function () {}), new Promise(function (r) { setTimeout(r, 3200); })]);
    },
    draw: function (cv, R, kind, art) { if (kind === "wide") wide(cv, R, art); else tall(cv, R, art); return cv; },
    scene: function (W, H, R) { return scene(W, H, R, { top: 0, bottom: 0 }); },
    /* 暗い客席に、ピンクのペンライトが1本だけ残っている絵（地は透明） */
    lone: function (W, H, k) {
      var s = surface(W, H), c = s.getContext("2d"), cx = W / 2, len = Math.min(H * 0.5, 96 * k), by = H * 0.5 + len * 0.5, rng = rngOf(5), i, n = Math.round(W / (30 * k)), g;
      g = c.createRadialGradient(cx, by - len * 0.6, 0, cx, by - len * 0.6, Math.max(H * 0.75, 150 * k)); g.addColorStop(0, "rgba(255,77,151,.26)"); g.addColorStop(0.45, "rgba(255,77,151,.09)"); g.addColorStop(1, "rgba(255,77,151,0)");
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      penlight(c, cx - len * 0.05, by, len, len * 0.2, 0.12, PINK, 1, 11);
      // 床の照り返しと、倒れた明かりの消えたペンライト
      c.save(); c.translate(cx, by + 10 * k); c.scale(1, 0.16); g = c.createRadialGradient(0, 0, 0, 0, 0, 110 * k); g.addColorStop(0, "rgba(255,77,151,.34)"); g.addColorStop(1, "rgba(255,77,151,0)"); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 110 * k, 0, TAU); c.fill(); c.restore();
      c.lineCap = "round";
      for (i = 0; i < n; i++) {
        var x = (i + 0.2 + rng() * 0.6) * W / n, d = Math.abs(x - cx) / (W / 2); if (d < 0.2) { rng(); rng(); continue; }
        var y = by + (4 + rng() * 14) * k, a = (rng() - 0.5) * 0.5, l = (11 + rng() * 8) * k; c.strokeStyle = "rgba(243,236,226," + (0.16 * (1 - d * 0.75)).toFixed(3) + ")"; c.lineWidth = 3 * k;
        c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke();
      }
      return s;
    },
    blank: blank
  };
}());
/* ============================================================
   結末の発表・結果の画面・シェア・画像の保存
   ============================================================ */
(function () {
  "use strict";
  var w = window, d = document;
  var ASSETS = w.RESULT_ASSETS || "assets/";
  var rm = w.matchMedia ? w.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
  function calmMotion() { return rm.matches || d.body.classList.contains("rm"); }

  /* ================= 結末の表 ================= */
  /* [2行に分けた名前, 種類, 絵] 種類：bright 明るい／fired クビ・解散／quiet 病み・過労／death 突然死 */
  var END = {
    "トラックに轢かれて人生終了": ["トラックに轢かれて|人生終了", "death", "gone"],
    "餅を詰まらせて人生終了": ["餅を詰まらせて|人生終了", "death", "gone"],
    "川で流されて人生終了": ["川で流されて|人生終了", "death", "gone"],
    "自転車事故で人生終了": ["自転車事故で|人生終了", "death", "gone"],
    "過労で倒れて、そのまま": ["過労で倒れて、|そのまま", "quiet", "rest"],
    "病んで活動休止→フェードアウト": ["病んで活動休止→|フェードアウト", "quiet", "rest"],
    "繋がりバレで解雇": ["繋がりバレで|解雇", "fired", "fired"],
    "メンエスバイトが客にバレて解雇": ["メンエスバイトが|客にバレて解雇", "fired", "fired"],
    "裏垢が特定され晒し炎上で解雇": ["裏垢が特定され|晒し炎上で解雇", "fired", "fired"],
    "運営が金を持って夜逃げ・解散": ["運営が金を持って|夜逃げ・解散", "fired", "breakup"],
    "メンバー連帯解散": ["メンバー|連帯解散", "fired", "breakup"],
    "事務所倒産で活動終了": ["事務所倒産で|活動終了", "fired", "breakup"],
    "チェキ列ゼロが続きリストラ": ["チェキ列ゼロが続き|リストラ", "fired", "breakup"],
    "ファン1人のまま伝説化": ["ファン1人のまま|伝説化", "bright", "legend"],
    "ソロでバズって武道館へ": ["ソロでバズって|武道館へ", "bright", "budokan"],
    "有名グループへ移籍": ["有名グループへ|移籍", "bright", "budokan"],
    "水揚げで結婚・卒業": ["水揚げで|結婚・卒業", "bright", "wedding"],
    "やりたいことが見つかって卒業": ["やりたいことが|見つかって卒業", "bright", "graduate"],
    "卒業後、プロデューサーとして成功": ["卒業後、|プロデューサーとして成功", "bright", "producer"],
    "卒業を決断": ["卒業を決断", "bright", "graduate"]
  };
  var TITLE_LINES = {
    "メジャー級アイドル（ドーム級）": "もう誰も、地下と呼んでくれない。",
    "地下トップ級（武道館級）": "地下から来ました。天井が高いです。",
    "地下トップ（iLiFE!級）": "地下なのに、見晴らしがいい。",
    "人気組の最上位": "古参が、昔の話しかしなくなった。",
    "人気組": "親が、近所に言いふらし始めた。",
    "中堅の人気組": "楽屋の弁当に、肉が2種類入った。",
    "中堅組": "「名前は知ってる」と、よく言われる。",
    "小箱の人気組": "毎回満員。箱が小さいとも言う。",
    "デビューしたて": "フォロワーの1割、たぶん親戚。",
    "地底のアイドル": "地下のさらに下に、まだ階段があった。",
    "アイドルになる前に終了": "次の人生、整理番号1番でどうぞ。"
  };
  var ENDING_LINES = {
    "トラックに轢かれて人生終了": "異世界の方で、先にデビューしました。",
    "餅を詰まらせて人生終了": "みんな、お餅は小さく切ってね。",
    "川で流されて人生終了": "川ではライフジャケットを。推しからのお願い。",
    "自転車事故で人生終了": "ヘルメット、大事。一日署長より。",
    "過労で倒れて、そのまま": "寝るのも、ファンサのうちです。",
    "繋がりバレで解雇": "スクショは、推しより長生きする。",
    "メンエスバイトが客にバレて解雇": "チェキ列に、一番会いたくない人がいた。",
    "裏垢が特定され晒し炎上で解雇": "裏垢の方が、フォロワーが伸びた。",
    "運営が金を持って夜逃げ・解散": "物販の売上が、先に卒業しました。",
    "メンバー連帯解散": "解散したのに、グループLINEは誰も抜けない。",
    "事務所倒産で活動終了": "公式サイト、まだメンテナンス中。",
    "病んで活動休止→フェードアウト": "ゆっくりでいい。ペンライトは充電しとく。",
    "チェキ列ゼロが続きリストラ": "チェキ列の整理係が、一番ひまだった。",
    "ファン1人のまま伝説化": "最前列も最後尾も、同じ人だった。",
    "ソロでバズって武道館へ": "地下から上がったら、武道館だった。",
    "有名グループへ移籍": "推し色が変わります。全部買い直しです。",
    "水揚げで結婚・卒業": "最前列の人が、今は家にいる。",
    "やりたいことが見つかって卒業": "なお、何が見つかったかは非公開です。",
    "卒業後、プロデューサーとして成功": "後輩への第一声は「裏垢、消して」。",
    "卒業を決断": "卒業ライブに、いちばん客が来た。"
  };
  function kindOf(name) { return END[name] ? END[name][1] : "bright"; }
  function linesOf(name) { return END[name] ? END[name][0].split("|") : [name]; }
  function artOf(name) { return END[name] ? END[name][2] : ""; }
  function tierOf(rate) { return rate == null ? "white" : rate < 1 ? "rainbow" : rate < 4 ? "gold" : rate < 9 ? "silver" : "white"; }
  function rateText(r) { return r == null ? "" : (r % 1 === 0 ? String(r) : r.toFixed(1)) + "%"; }
  function resultLine(name, rank) { return kindOf(name) === "quiet" ? ENDING_LINES[name] || "" : TITLE_LINES[rank] || ENDING_LINES[name] || ""; }
  function inkOf(R) { return R.pre || R.kind === "death" || /地底|デビューしたて/.test(R.rank) ? "bone" : /地下トップ|メジャー級/.test(R.rank) ? "rainbow" : /^人気組/.test(R.rank) ? "gold" : "pink"; }

  /* ================= 小道具 ================= */
  function $(id) { return d.getElementById(id); }
  function el(tag, cls, text) { var n = d.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function add(p) { for (var i = 1; i < arguments.length; i++) if (arguments[i]) p.appendChild(arguments[i]); return p; }
  function btn(cls, text, fn) { var b = el("button", cls, text); b.type = "button"; if (fn) b.addEventListener("click", fn); return b; }
  function comma(n) { return Math.round(n || 0).toLocaleString("en-US"); }
  function load(k) { try { return w.localStorage.getItem(k); } catch (e) { return null; } }
  function save(k, v) { try { w.localStorage.setItem(k, v); } catch (e) {} }
  function safe(fn) { try { return fn(); } catch (e) { return undefined; } }
  function stage(name, arg) { safe(function () { if (w.Stage && w.Stage[name]) w.Stage[name](arg); }); }
  function state() { return w.S || null; }
  var scr = function (name) {
    safe(function () { if (w.UI && typeof w.UI.show === "function") w.UI.show(name); });
    if (d.body.dataset.scr !== name) d.body.dataset.scr = name;
  };
  var LIFE_KEY = "chika_lives_v1", LAST_KEY = "chika_last_result_v1";   // 回数は ui.js が数えている
  function lifeCount() { return Math.max(0, parseInt(load(LIFE_KEY) || "0", 10) || 0); }

  /* 連打の間は、大事なボタンを効かせない（前のタップから0.6秒あいた時だけ押せる） */
  var tapNow = -9e9, tapPrev = -9e9, CALM = 600;
  w.addEventListener("pointerdown", function (e) { if (!e.isTrusted) return; tapPrev = tapNow; tapNow = performance.now(); }, true);
  var byKey = false;   // キーボードで動かしている人にだけ、次のボタンへ焦点を移す
  d.addEventListener("keydown", function (e) { if (e.key === "Tab" || e.key === "Enter" || e.key === " ") byKey = true; }, true);
  d.addEventListener("pointerdown", function () { byKey = false; }, true);
  function calmTap(e) { return !e.isTrusted || e.detail === 0 || tapNow - tapPrev >= CALM; }
  function seenRatio(n) {
    var r = n.getBoundingClientRect(), box = n.closest("#scr-result"), v = box ? box.getBoundingClientRect() : { top: 0, bottom: w.innerHeight };
    var top = Math.max(r.top, v.top, 0), bot = Math.min(r.bottom, v.bottom, w.innerHeight);
    return r.height > 0 ? Math.max(0, bot - top) / r.height : 0;
  }
  d.addEventListener("click", function (e) {
    var t = e.target && e.target.closest ? e.target.closest("[data-calm]") : null;
    if (!t) return;
    var s = t.closest("[data-seen]"), hidden = s && e.isTrusted && seenRatio(s) < 0.6;
    if (calmTap(e) && !hidden) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (hidden) s.scrollIntoView({ block: "center", behavior: calmMotion() ? "auto" : "smooth" });
  }, true);

  /* ================= 音 ================= */
  var quietUntil = 0;   // エンジンの派手な演出を止めておく時刻
  var rawSfx = w.sfx, rawTone = w.tone;
  function play(name) { safe(function () { if (rawSfx) rawSfx(name); }); }
  function drum(on) {
    if (drum.id) { clearInterval(drum.id); drum.id = 0; }
    if (!on || !rawTone) return;
    var n = 0;
    drum.id = setInterval(function () {
      if (++n > 44) { drum(false); return; }
      var v = 0.03 + Math.min(1, n / 34) * 0.1;
      safe(function () { rawTone(96, 0.05, "triangle", v, 0, 62); rawTone(90, 0.05, "triangle", v * 0.8, 0.027, 60); });
    }, 55);
  }
  ["flashyBurst", "multiShower", "spawnParticles", "goldRainbowFlash", "megaCutin", "screenShake", "colorWave", "sfx", "vib"].forEach(function (name) {
    var f = w[name];
    if (typeof f !== "function") return;
    w[name] = function () { if (Date.now() < quietUntil) return undefined; return f.apply(this, arguments); };
  });

  /* ================= 結果のまとめ（R） ================= */
  function statPairs(id) {
    var out = [], box = $(id);
    if (!box) return out;
    box.querySelectorAll(".stat").forEach(function (s) {
      var k = s.querySelector(".s-name"), v = s.querySelector(".s-val"), l = s.querySelector(".s-label");
      if (k && v) out.push([k.textContent.trim(), v.textContent.replace(/\s+/g, " ").trim(), l ? l.textContent.trim() : ""]);
    });
    return out;
  }
  function buildR(ending, snap) {
    var s = state(), pre = !snap.debuted, name = ending.name;
    var rate = safe(function () { return w.endingRate(name); }); if (rate === undefined) rate = null;
    var rank = pre ? "アイドルになる前に終了" : (safe(function () { return w.fameRank(false); }) || "");
    var defs = (w.STAT_DEFS || []).filter(function (x) { return x.key !== "fans"; });
    var seen = safe(function () { return Object.keys(w.careerData.endings).filter(function (k) { return END[k] && w.careerData.endings[k]; }).length; }) || 1;
    var fol = Number(s.followers) || 0;
    var R = {
      name: name, text: ending.text || "", lines: linesOf(name), kind: kindOf(name), art: artOf(name), pre: pre,
      rate: rate, tier: tierOf(rate), age: s.age || 0, life: Math.max(1, lifeCount()),
      followers: fol, groupFollowers: Number(s.groupFollowers) || 0, rank: rank, line: resultLine(name, rank), shareLine: ENDING_LINES[name] || "",
      stage: pre ? "" : s.careerStageName || safe(function () { return w.curStageName(); }) || "",
      peakFans: Math.max(Number(s.peakFans) || 0, (s.st && s.st.fans) || 0), days: s.days || 0, transfers: s.transfers || 0,
      idolName: s.idolName || "",
      abilities: defs.map(function (x) { return [x.name, Math.round((s.st && s.st[x.key]) || 0)]; }),
      isNew: !snap.seenBefore, seen: seen, total: 20,
      bestPrev: snap.bestPrev, best: Math.max(snap.bestPrev, fol), isBest: fol > snap.bestPrev && fol > 0 && snap.bestPrev > 0,
      transferOffer: !!s.transferOffer && !ending.death, retired: false, at: Date.now(),
      record: { best: ($("r-best") || {}).textContent || "", leg: statPairs("r-stats"), career: statPairs("r-career"), ability: statPairs("r-ability"),
        legs: (s.legs || []).map(function (L) { return { agency: L.agency, days: L.days, peakFans: L.peakFans, stage: L.stage, ending: L.ending }; }) }
    };
    return R;
  }
  var R0 = null;   // いま出している結果

  /* ================= 結末の絵とカード ================= */
  var arts = {};
  function loadArt(R) {
    if (!R.art) return Promise.resolve(null);
    if (arts[R.art]) return arts[R.art];
    var p = arts[R.art] = new Promise(function (ok) {
      var im = new Image(), t = setTimeout(function () { ok(null); }, 7000);
      im.onload = function () { clearTimeout(t); ok(im); };
      im.onerror = function () { clearTimeout(t); ok(null); };
      im.src = ASSETS + "ending/" + R.art + ".webp";
    });
    p.then(function (im) { if (!im) delete arts[R.art]; });
    return p;
  }
  /* カード用の絵。結果の画面に来てから2秒までは待ち、来なければ null（客席の絵になる） */
  function artFor(R) {
    if (R.artJob) return R.artJob;
    R.artJob = new Promise(function (ok) { R.artLate = function () { ok(null); }; loadArt(R).then(ok); });
    return R.artJob;
  }
  function toBlob(cv) { return new Promise(function (ok, ng) { try { cv.toBlob(function (b) { if (b) ok(b); else ng(new Error("blob")); }, "image/jpeg", 0.92); } catch (e) { ng(e); } }); }
  function makeCard(R, kind) {
    R.cards = R.cards || {};
    if (R.cards[kind]) return R.cards[kind];
    var p = R.cards[kind] = Promise.all([artFor(R), w.ResultCard.fonts(R)]).then(function (a) {
      var cv = d.createElement("canvas");
      w.ResultCard.draw(cv, R, kind, a[0]);
      return toBlob(cv).catch(function () { cv = d.createElement("canvas"); w.ResultCard.draw(cv, R, kind, null); return toBlob(cv); }).then(function (b) {
        return { blob: b, url: URL.createObjectURL(b), w: cv.width, h: cv.height };
      });
    });
    p.catch(function () { if (R.cards) R.cards[kind] = null; });
    return p;
  }
  function dropCards(R) {
    if (!R || !R.cards) return;
    ["tall", "wide"].forEach(function (k) { if (R.cards[k]) R.cards[k].then(function (c) { URL.revokeObjectURL(c.url); }, function () {}); });
    R.cards = null;
  }
  function altOf(R) {
    return "結果のチェキ。" + (!R.pre && R.idolName ? "芸名「" + R.idolName + "」。" : "") + "結末「" + R.name + "」" + (R.rate != null ? "（この結末になる確率" + rateText(R.rate) + "）" : "") + "。" +
      (R.pre ? "享年" + R.age + "歳。" : "個人フォロワー" + comma(R.followers) + "人、最大の常連" + comma(R.peakFans) + "人。称号「" + R.rank + "」。到達した舞台「" + R.stage + "」。アイドル生活" + comma(R.days) + "日。") +
      "能力は" + R.abilities.map(function (a) { return a[0] + a[1]; }).join("、") + "。";
  }

  /* ================= 結末の発表 ================= */
  var cur = null;
  function fmtNum(box, str) {
    while (box.childNodes.length < str.length) box.appendChild(el("i"));
    while (box.childNodes.length > str.length) box.removeChild(box.lastChild);
    for (var i = 0; i < str.length; i++) { var n = box.childNodes[i]; if (n.textContent !== str[i]) n.textContent = str[i]; n.className = str[i] === "," ? "c" : ""; }
  }
  function playEnd(R, onNext) {
    if (cur) cur.stop();
    var root = $("scr-end"); if (!root) { onNext(); return; }
    var RMo = calmMotion(), bright = R.kind === "bright", fired = R.kind === "fired", quiet = R.kind === "quiet";
    root.textContent = "";
    var box = el("div", "end"); box.dataset.kind = R.kind; box.dataset.tier = R.tier; if (R.pre) box.dataset.pre = "1";
    var veil = el("div", "end-veil"), flash = el("div", "end-flash"), win = el("div", "end-win");
    var wait = el("p", "end-wait"); add(wait, el("b", "", String(R.age)), d.createTextNode("歳のあなたは…"));
    var inn = el("div", "end-in"), tag = el("p", "end-tag"); add(tag, el("b", "", "結末"));
    if (R.rate != null) { var rt = el("span", "", "この結末になる確率 "); add(rt, el("em", "", rateText(R.rate))); add(tag, rt); }
    var name = el("h2", "end-name"), longest = 1;
    R.lines.forEach(function (t) { longest = Math.max(longest, t.length); add(name, el("span", "", t)); });
    name.style.setProperty("--len", longest);
    var top = el("div", "end-top"); add(top, tag, name);
    var lab = el("p", "end-lab", R.pre ? "享年" : "個人フォロワー"), num = el("p", "end-num"), dg = el("b"), target = R.pre ? R.age : R.followers;
    num.setAttribute("aria-label", comma(target) + (R.pre ? "歳" : "人")); fmtNum(dg, comma(R.pre ? target : 0)); dg.style.setProperty("--n", comma(target).length);
    add(num, dg, el("small", "", R.pre ? "歳" : "人"));
    var stampBox = null, line = null;
    if (!R.pre) {
      stampBox = el("p", "end-stamp"); var st = el("span", "", R.rank); st.dataset.ink = inkOf(R); if (R.rank.length > 9) st.classList.add("is-long"); add(stampBox, st);
      line = el("p", "end-line", R.line);
    } else line = el("p", "end-line", R.shareLine);
    var text = el("div", "end-text"), tp = el("p", "", R.text); text.tabIndex = -1; add(text, tp);
    var foot = el("div", "end-foot"), next, again;
    if (R.pre) {
      again = btn("end-go", "もう1回、生きる", function () { finish(function () { restart(); }); }); again.id = "end-again"; again.setAttribute("data-calm", "");
      next = btn("end-sub", "結果カードを見る", go); next.id = "end-next"; next.setAttribute("data-calm", "");
      add(foot, again, next);
    } else {
      next = btn("end-go", "つづき", go); next.id = "end-next"; next.setAttribute("data-calm", ""); add(foot, next);
    }
    add(inn, win, top, lab, num, stampBox, line, text, foot);
    add(box, veil, flash, wait, inn); add(root, box);

    var me = cur = { stop: stop }, dead = false, done = false, idx = -1, timer = 0, namedAt = 0, bornAt = Date.now(), raf = 0;
    w.FXBUSY = true;
    scr("end");
    box.style.setProperty("--win", win.offsetHeight + "px");
    if (!bright) safe(function () { darkScene(win, R); });
    stage("setPaused", false);
    safe(function () { var H = (d.getElementById("phone") || d.body).clientHeight || w.innerHeight, y = win.offsetHeight; w.Stage.setView({ horizon: Math.max(0.12, y * 0.6 / H), floor: Math.max(0.3, (y + 24) / H) }); });
    safe(function () { w.GameAudio.setCrowd(bright ? R.peakFans : 0); });

    loadArt(R); safe(function () { w.ResultCard.fonts(R); });   // 発表の間に、カードの絵と手書きの書体を読んでおく
    function named() { return namedAt > 0; }

    var STEPS = [];
    function at(ms, cls, fn) { STEPS.push({ gap: ms, cls: cls, fn: fn }); }
    var waitMs = R.pre ? 700 : RMo ? 800 : quiet ? 2000 : R.kind === "death" ? 1100 : fired ? 1800 : 2000;
    at(0, R.pre ? "at-dark" : "at-wait", function () {
      if (bright) { stage("setMood", "title"); stage("setHeat", R.tier === "rainbow" ? 5 : R.tier === "gold" ? 4 : 0); stage("setFans", R.peakFans); if (R.name !== "ファン1人のまま伝説化") stage("fillHouse", 6000); if (!RMo) drum(true); }
      else { stage("extinguish"); safe(function () { w.GameAudio.duck(6000); }); }
      if (fired && !RMo) drum(true);
    });
    at(waitMs, "at-name", function () {
      drum(false); namedAt = Date.now();
      if (bright) { play(R.tier === "rainbow" ? "jackpot" : R.tier === "gold" ? "evolve" : "fanfare"); safe(function () { if (navigator.vibrate) navigator.vibrate([40, 30, 60]); }); stage("hit", 6); if (!RMo) endFx(box, R); }
      else if (fired) play("stop");
    });
    at(RMo ? 500 : R.pre ? 800 : quiet ? 1500 : bright || fired ? 1100 : 900, "at-num", function (fast) {
      if (R.pre) return;
      if (fast || RMo || target <= 0) { fmtNum(dg, comma(target)); return; }
      var t0 = Date.now(), ms = quiet ? 900 : target < 100 ? 700 : 1500, lastTick = 0;
      (function tick() {
        if (dead) return;
        var k = Math.min(1, (Date.now() - t0) / ms), v = Math.round(target * (1 - Math.pow(1 - k, 3)));
        fmtNum(dg, comma(k >= 1 || done ? target : v));
        if (bright && Date.now() - lastTick > 80 && k < 0.9) { lastTick = Date.now(); safe(function () { rawTone(880 + k * 660, 0.03, "square", 0.02); }); }
        if (k < 1 && !done) raf = requestAnimationFrame(tick);
      }());
    });
    if (!R.pre) at(RMo ? 300 : target <= 0 ? 400 : quiet ? 1100 : 1650, "at-stamp", function () { if (bright || fired) play("stop"); });
    at(RMo ? 200 : R.pre ? 500 : 420, "at-text", function () {});
    at(RMo ? 200 : 450, "at-next", function () {
      done = true; fmtNum(dg, comma(target)); w.FXBUSY = false;
      text.tabIndex = text.scrollHeight > text.clientHeight + 2 ? 0 : -1;
      text.classList.toggle("is-over", text.scrollHeight > text.clientHeight + 2);
      if (byKey) safe(function () { (again || next).focus({ preventScroll: true }); });
    });
    function step(fast) { idx++; var s = STEPS[idx]; if (!s || dead) return; box.classList.add(s.cls); safe(function () { s.fn(fast); }); }
    function arm() { clearTimeout(timer); if (dead || idx + 1 >= STEPS.length) return; timer = setTimeout(function () { step(false); arm(); }, STEPS[idx + 1].gap); }
    function hop(e) {
      if (dead || done || (e.target.closest && e.target.closest("button,a"))) return;
      if (!named()) { if (Date.now() - bornAt < 700) return; clearTimeout(timer); while (!named() && idx < STEPS.length - 1) step(true); arm(); return; }
      if (Date.now() - namedAt < 800) return;
      clearTimeout(timer); box.classList.add("is-fast"); while (idx < STEPS.length - 1) step(true);
    }
    box.addEventListener("click", hop);
    function key(e) { if (!done && (e.key === "Enter" || e.key === " ") && e.target === d.body) { e.preventDefault(); hop({ target: box }); } }
    d.addEventListener("keydown", key);
    text.addEventListener("scroll", function () { text.classList.toggle("is-end", text.scrollTop + text.clientHeight >= text.scrollHeight - 4); }, { passive: true });
    function stop() { dead = true; clearTimeout(timer); cancelAnimationFrame(raf); drum(false); d.removeEventListener("keydown", key); if (cur === me) cur = null; if (w.FXBUSY && !done) w.FXBUSY = false; }
    function finish(fn) { if (dead || !done) return; stop(); fn(); }
    function go() { finish(onNext); }
    void box.offsetWidth;
    step(false); arm();
    return me;
  }
  /* 暗い結末：上の空きに、客席に残った1本のペンライト */
  function darkScene(win, R) {
    var W = win.offsetWidth, H = win.offsetHeight, k = Math.min(2, w.devicePixelRatio || 1);
    if (W < 40 || H < 60) return;
    var cv = w.ResultCard.lone(W * k, H * k, k); cv.className = "end-lone"; cv.setAttribute("aria-hidden", "true"); win.appendChild(cv);
  }
  /* 光の粒：明るい結末の名前が出た時だけ。銀テープは武道館と移籍だけ */
  function endFx(box, R) {
    var cv = el("canvas", "end-fx"), r = box.getBoundingClientRect(), k = Math.min(2, w.devicePixelRatio || 1), W = r.width, H = r.height, c, P = [], i;
    if (!W || !H) return;
    cv.width = W * k; cv.height = H * k; box.appendChild(cv); c = cv.getContext("2d"); c.scale(k, k);
    var hot = R.tier === "rainbow" ? ["#FF4A3D", "#FFC940", "#3DDC84", "#4DA3FF", "#B47CFF", "#FF4D97"] : R.tier === "gold" ? ["#FFC940", "#FFF6CF", "#FF4D97"] : ["#FF4D97", "#F3ECE2", "#FF9CC6"];
    var tape = R.art === "budokan", oy = H * 0.56;
    for (i = 0; i < 64; i++) { var a = -Math.PI / 2 + (Math.random() - 0.5) * 2.7, v = 260 + Math.random() * 520; P.push({ x: W / 2 + (Math.random() - 0.5) * W * 0.5, y: oy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 7 + Math.random() * 11, h: hot[i % hot.length], life: 0.7 + Math.random() * 0.9 }); }
    if (tape) for (i = 0; i < 26; i++) P.push({ tape: true, x: Math.random() * W, y: -30 - Math.random() * 220, vx: (Math.random() - 0.5) * 30, vy: 190 + Math.random() * 150, l: 60 + Math.random() * 90, p: Math.random() * 6, h: i % 4 ? "#D8DCE4" : hot[i % hot.length], life: 4.2 });
    var t0 = performance.now(), last = t0;
    requestAnimationFrame(function draw(now) {
      var dt = Math.min(0.04, (now - last) / 1000), t = (now - t0) / 1000, alive = 0; last = now;
      c.clearRect(0, 0, W, H); c.lineCap = "round";
      P.forEach(function (p) {
        if (t > p.life) return; alive++;
        if (p.tape) {
          p.y += p.vy * dt; p.x += p.vx * dt; c.strokeStyle = p.h; c.lineWidth = 3; c.globalAlpha = 0.85 * Math.min(1, p.life - t); c.beginPath();
          for (var q = 0; q <= 10; q++) { var yy = p.y - q / 10 * p.l, xx = p.x + Math.sin(yy * 0.05 + p.p + t * 3) * 9; if (q) c.lineTo(xx, yy); else c.moveTo(xx, yy); } c.stroke();
        } else {
          p.vy += 620 * dt; p.vx *= 1 - 1.4 * dt; p.x += p.vx * dt; p.y += p.vy * dt; var s = Math.hypot(p.vx, p.vy) || 1;
          c.globalAlpha = Math.min(1, (p.life - t) * 2); c.strokeStyle = p.h; c.lineWidth = 3.4; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx / s * p.l, p.y - p.vy / s * p.l); c.stroke();
        }
      });
      if (alive && cv.isConnected) requestAnimationFrame(draw); else if (cv.parentNode) cv.parentNode.removeChild(cv);
    });
  }

  /* ================= 広告・看板 ================= */
  function prArt() {
    var dust = "", pen = "", i, seed = 7;
    function rn() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    for (i = 0; i < 26; i++) dust += '<circle cx="' + (150 + rn() * 340).toFixed(0) + '" cy="' + (30 + rn() * 230).toFixed(0) + '" r="' + (0.6 + rn() * 1.8).toFixed(1) + '" opacity="' + (0.15 + rn() * 0.5).toFixed(2) + '"/>';
    [[38, 330, -14], [112, 346, 8], [180, 332, -5], [246, 350, 12], [330, 340, -9], [402, 352, 6], [470, 334, -12], [540, 346, 9], [606, 330, 14]].forEach(function (p, n) {
      pen += '<g transform="translate(' + p[0] + " " + p[1] + ") rotate(" + p[2] + ')" opacity="' + (n % 2 ? 1 : 0.8) + '"><ellipse cx="0" cy="-34" rx="34" ry="52" fill="url(#prg)"/><rect x="-6" y="-62" width="12" height="54" rx="6" fill="#FF4D97"/><rect x="-2.6" y="-58" width="5.2" height="46" rx="2.6" fill="#FFF1F6"/></g>';
    });
    var fold = ""; for (i = 0; i < 17; i++) fold += '<rect x="' + i * 40 + '" y="0" width="20" height="262" fill="#FF4D97" opacity="' + (0.015 + 0.06 * (1 - Math.abs(i - 8) / 9)).toFixed(3) + '"/>';
    return '<svg viewBox="0 0 640 360" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false"><defs>' +
      '<linearGradient id="prb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF1E6" stop-opacity=".62"/><stop offset=".5" stop-color="#FFB3D2" stop-opacity=".26"/><stop offset="1" stop-color="#FF4D97" stop-opacity=".05"/></linearGradient>' +
      '<radialGradient id="prp"><stop offset="0" stop-color="#FFE9DA" stop-opacity=".85"/><stop offset=".5" stop-color="#FF9CC6" stop-opacity=".3"/><stop offset="1" stop-color="#FF4D97" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="prg"><stop offset="0" stop-color="#FF4D97" stop-opacity=".6"/><stop offset="1" stop-color="#FF4D97" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="prf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1C1220"/><stop offset="1" stop-color="#070508"/></linearGradient>' +
      '<filter id="prs" x="-20%" y="-5%" width="140%" height="110%"><feGaussianBlur stdDeviation="7"/></filter></defs>' +
      '<rect width="640" height="360" fill="#0B080C"/>' + fold + '<rect y="258" width="640" height="102" fill="url(#prf)"/><rect y="257" width="640" height="1.5" fill="#FF9CC6" opacity=".4"/>' +
      '<path d="M312 -10 L328 -10 L444 292 L196 292 Z" fill="url(#prb)" filter="url(#prs)"/><path d="M316 -10 L324 -10 L392 288 L248 288 Z" fill="url(#prb)" opacity=".7" filter="url(#prs)"/>' +
      '<ellipse cx="320" cy="290" rx="150" ry="24" fill="url(#prp)"/><g fill="#FFF4EA">' + dust + "</g>" +
      '<g stroke-linecap="round"><ellipse cx="320" cy="291" rx="34" ry="7" fill="#070508" stroke="#F3ECE2" stroke-width="1.6"/><path d="M320 290 V150" stroke="#070508" stroke-width="7"/><path d="M317.200 288 V150" stroke="#F3ECE2" stroke-width="1.6"/><path d="M320 152 L303 128" stroke="#070508" stroke-width="9"/>' +
      '<g transform="translate(303 128) rotate(-35)"><rect x="-6" y="-10" width="12" height="36" rx="4" fill="#0D0A10" stroke="#F3ECE2" stroke-width="1.2"/><circle r="13" cy="-18" fill="#231B27" stroke="#F3ECE2" stroke-width="1.6"/><path d="M-9 -24 A13 13 0 0 1 4 -30" fill="none" stroke="#FFF8F0" stroke-width="3"/></g></g>' + pen + "</svg>";
  }
  function pinkText(box, s) {
    s.split("\n").forEach(function (ln, i) {
      var row = el("span", "ln");
      ln.split(/(\{[^}]*\})/).forEach(function (p) { if (!p) return; if (p[0] === "{") add(row, el("em", "", p.slice(1, -1))); else row.appendChild(d.createTextNode(p)); });
      add(box, row);
    });
  }
  function prCard(R, ad, preview, filled) {
    var a = el(preview ? "div" : "a", "pr" + (filled ? " is-fill" : "") + (R.kind === "bright" && !R.transferOffer ? " is-live" : ""));
    if (!preview) { a.href = ad.url; a.target = "_blank"; a.rel = "noopener nofollow sponsored"; a.setAttribute("data-calm", ""); }
    a.setAttribute("data-seen", ""); a.dataset.type = ad.type;
    add(a, el("span", "pr-tag", "PR"));
    if (ad.kicker) add(a, el("span", "pr-kick", ad.kicker));
    var h = el("strong", "pr-head"); pinkText(h, ad.head || ""); add(a, h);
    var pic = el("span", "pr-pic"); pic.innerHTML = prArt();
    if (ad.image) {
      var im = new Image(); im.alt = ""; im.decoding = "async";
      im.onload = function () { pic.textContent = ""; pic.appendChild(im); };
      im.src = /^(https:)?\/\//.test(ad.image) ? ad.image : ad.image.replace(/^assets\//, ASSETS);
    }
    add(a, pic);
    if (ad.type === "agency") {
      var f = el("span", "pr-facts"); add(f, el("b", "pr-group", ad.group || ""));
      [["活動する場所", ad.place], ["年齢", ad.age]].forEach(function (x) { if (!x[1]) return; var c = el("span", "pr-fact"); add(c, el("small", "", x[0]), el("b", "", x[1])); add(f, c); });
      add(a, f);
    }
    if (ad.body) add(a, el("span", "pr-body", ad.body));
    add(a, el("span", "pr-btn", ad.button), el("span", "pr-note", "広告主のページが開きます"));
    if (w.IntersectionObserver && a.classList.contains("is-live")) {
      var io = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) { a.classList.add("is-seen"); io.disconnect(); } }, { threshold: 0.6 });
      io.observe(a);
    }
    return a;
  }
  /* ================= シェア ================= */
  function siteUrl() {
    if (!/^https?:$/.test(location.protocol)) return "";
    return location.origin + location.pathname.replace(/index\.html$/, "");
  }
  function xWeight(s) {
    var n = 0; s = s.replace(/https?:\/\/\S+/g, function () { n += 23; return ""; });
    Array.from(s).forEach(function (c) { var p = c.codePointAt(0); n += p <= 0x10FF || (p >= 0x2000 && p <= 0x200D) || (p >= 0x2010 && p <= 0x201F) || (p >= 0x2032 && p <= 0x2037) ? 1 : 2; });
    return n;
  }
  function shareText(R) {
    var fol = R.pre ? "享年 " + R.age + "歳／" + R.rank : "フォロワー " + comma(R.followers) + "人／" + R.rank, url = siteUrl();
    // 芸名は自由に付けられるので、ほかの人へのメンションやリンクにならないようにする
    var me = R.pre ? "" : Array.from(String(R.idolName || "").replace(/[@＠]/g, "").replace(/\./g, "・").replace(/\s+/g, " ").trim()).slice(0, 12).join("");
    /* 長すぎる時に落とす順：誘いの一言 → 結末の一言 → 芸名。結末名・ハッシュタグ・メンション・URL は必ず残す */
    function make(drop) {
      var L = ["地下アイドルスロットを回した結果"];
      if (me && drop < 3) L.push("『" + me + "』の結末は…");
      L.push("『" + R.name + "』");
      if (R.shareLine && drop < 2) L.push(R.shareLine);
      L.push("", fol); if (drop < 1) L.push("お前はどこまで伸ばせる？");
      L.push("#地下アイドルスロット", "制作 @fukusosu_world");
      if (url) L.push(url);
      return L.join("\n");
    }
    for (var i = 0; i < 4; i++) { var t = make(i); if (xWeight(t) <= 280) return t; }
    return t;
  }
  function shareHref(R) { return "https://x.com/intent/post?text=" + encodeURIComponent(shareText(R)); }
  var UA = navigator.userAgent || "";
  var INAPP = /Twitter|Instagram|Line\/|FBAN|FBAV|FB_IAB/i.test(UA);
  var TOUCH = w.matchMedia && w.matchMedia("(pointer: coarse)").matches;

  /* ================= 画像の保存 ================= */
  function buildSave() {
    var old = $("save-ov"); if (old && old.parentNode) old.parentNode.removeChild(old);
    var o = el("div", "sv hidden"); o.id = "save-ov"; o.setAttribute("role", "dialog"); o.setAttribute("aria-modal", "true"); o.setAttribute("aria-label", "結果の画像");
    var bx = el("div", "sv-box"), hd = el("header", "sv-head"), x = btn("ms-x", "", close); x.id = "btn-save-close"; x.setAttribute("aria-label", "閉じる");
    var h = el("h2", "", "チェキを現像中…");
    add(hd, h, x);
    var tabs = el("div", "sv-tabs"), t1 = btn("", "縦のカード", function () { pickKind("tall"); }), t2 = btn("", "横の画像", function () { pickKind("wide"); }); add(tabs, t1, t2);
    var pic = el("div", "sv-pic"), img = el("img"); img.id = "save-img"; add(pic, img);
    var note = el("p", "sv-note", TOUCH ? "画像を長押しすると保存できます" : "画像を右クリックすると保存できます");
    var bs = el("div", "sv-btns"), sh = btn("sv-btn", "画像を共有", share), dl = btn("sv-btn", "画像を保存", down); sh.id = "btn-save-share"; dl.id = "btn-save-dl"; add(bs, dl, sh);
    var msg = el("p", "sv-msg"); msg.id = "save-msg"; msg.setAttribute("role", "status");
    add(bx, hd, tabs, pic, note, bs, msg); add(o, bx); d.body.appendChild(o);
    o.addEventListener("click", function (e) { if (e.target === o) close(); });
    d.addEventListener("keydown", function (e) { if (e.key === "Escape" && !o.classList.contains("hidden")) close(); });
    var card = null, kind = "tall", back = null, R = null;
    function file() { return new File([card.blob], "chika-idol-" + kind + ".jpg", { type: "image/jpeg" }); }
    function canShare() { return !!safe(function () { return card && navigator.share && navigator.canShare && navigator.canShare({ files: [file()] }); }); }
    function pickKind(k) {
      kind = k; card = null; t1.setAttribute("aria-pressed", k === "tall"); t2.setAttribute("aria-pressed", k === "wide");
      pic.dataset.k = k; pic.classList.remove("is-on"); h.textContent = "チェキを現像中…"; msg.textContent = ""; dl.hidden = sh.hidden = true;
      var my = R; img.removeAttribute("src");
      makeCard(R, k).then(function (c) {
        if (my !== R || kind !== k) return;
        card = c; img.src = c.url; img.alt = altOf(R); img.width = c.w; img.height = c.h; pic.classList.add("is-on"); h.textContent = "結果の画像ができました";
        dl.hidden = INAPP; sh.hidden = !canShare();
      }, function () { if (my === R && kind === k) { h.textContent = "画像の保存"; msg.textContent = "画像を作れませんでした。もう一度押してください。"; } });
    }
    function share() { if (!canShare()) { msg.textContent = "ここでは共有を使えません。画像を長押しして保存してください。"; return; } 
      // 画像と一緒に、X と同じ文（メンション・ハッシュタグ・URL）も渡す。文を断る端末では画像だけ
      var f = [file()], both = { files: f, text: shareText(R) }, ok = !!safe(function () { return navigator.canShare(both); });
      navigator.share(ok ? both : { files: f }).catch(function (e) { if (ok && e && e.name !== "AbortError") return navigator.share({ files: f }); }).catch(function () {});
    }
    function down() { if (!card) return; var a = el("a"); a.href = card.url; a.download = "chika-idol-" + kind + ".jpg"; d.body.appendChild(a); a.click(); d.body.removeChild(a); msg.textContent = "保存を始めました。出ない時は、画像を長押ししてください。"; }
    function close() { o.classList.add("hidden"); if (byKey) safe(function () { back.focus({ preventScroll: true }); }); }
    return { open: function (r) { R = r; back = d.activeElement; o.classList.remove("hidden"); bx.scrollTop = 0; pickKind("tall"); bx.tabIndex = -1; safe(function () { (byKey ? x : bx).focus({ preventScroll: true }); }); }, close: close };
  }
  var saver = null;

  /* ================= 足元から開く物 ================= */
  function facts(title, rows) {
    var f = d.createDocumentFragment(); rows = rows.filter(function (r) { return r && r[1] !== "" && r[1] != null; });
    if (!rows.length) return f;
    if (title) f.appendChild(el("h3", "", title));
    var dlx = el("dl", "ms-facts");
    rows.forEach(function (r) { var x = el("div"), dd = el("dd", "", r[1]); if (r[2]) add(dd, el("small", "", r[2])); add(x, el("dt", "", r[0]), dd); add(dlx, x); });
    f.appendChild(dlx); return f;
  }
  function openRecord() {
    var R = R0; if (!R) return; var b = el("div", "ms-rec"), rec = R.record || {};
    add(b, el("h3", "is-name", R.name), el("p", "ms-text", R.text));
    if (rec.best) add(b, el("p", "ms-sub", rec.best));
    if (R.pre) { add(b, facts("この人生", [["享年", R.age + "歳"]])); }
    else {
      add(b, facts("通算", rec.career && rec.career.length ? rec.career : [["個人フォロワー", comma(R.followers) + "人"], ["最大の常連", comma(R.peakFans) + "人"], ["到達した舞台", R.stage], ["アイドル生活", comma(R.days) + "日"]]));
      add(b, facts("最後の所属", rec.leg || []));
    }
    add(b, facts("能力", rec.ability && rec.ability.length ? rec.ability : R.abilities));
    if (rec.legs && rec.legs.length > 1) {
      add(b, el("h3", "", "所属の履歴（転生" + R.transfers + "回）"));
      var ol = el("ol", "ms-legs");
      rec.legs.forEach(function (L) { var li = el("li"); add(li, el("b", "", L.agency), el("span", "", comma(L.days) + "日／最大ファン" + comma(L.peakFans) + "人／" + L.stage), el("span", "", "結末『" + L.ending + "』")); add(ol, li); });
      add(b, ol);
    }
    w.MiniSheet.open("この人生の記録", b);
  }
  function openRank() {
    var b = el("div", "ms-rank"), top = el("p", "rk-me"), st = $("rank-submit-status"), m = /今週\s*([\d,]+)\s*位/.exec(st ? st.textContent : "");
    if (m) { add(top, el("span", "", "あなたの順位"), el("b", "", m[1]), el("span", "", "位")); add(b, top); }
    if (R0 && R0.best) add(b, el("p", "ms-sub", "自己ベスト " + comma(R0.best) + "人" + (R0.isBest ? "（新記録！）" : "")));
    var msg = el("p", "ms-sub", "順位を集計中…"); msg.setAttribute("role", "status"); add(b, msg);
    var wrap = $("result-ranking-wrap"), list = $("result-ranking-list"), home = wrap ? wrap.parentNode : null, inp = $("rank-name"), inpHome = inp ? inp.parentNode : null;
    if (wrap) { wrap.classList.add("hidden"); add(b, wrap); }
    if (inp) {
      var f = el("label", "rk-name"); add(f, el("span", "", "ランキングに出す名前（次の人生から）"), inp);
      inp.placeholder = "12文字まで。空なら「匿名」"; add(b, f);
    }
    add(b, el("p", "ms-sub", "結果は、週間ランキングに自動で載ります。"));
    w.MiniSheet.open("今週のランキング", b, { onClose: function () { if (wrap && home) home.appendChild(wrap); if (inp && inpHome) inpHome.appendChild(inp); } });
    if (!w.RANK_API || !w.renderRanking || !wrap) { msg.textContent = "ランキングを読み込めませんでした。ゲームはこのまま遊べます。"; return; }
    w.fetch(w.RANK_API + "/ranking?game=idol").then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (data) {
      if (!data || !data.top || !data.top.length) { msg.textContent = "今週はまだ誰もいません。今なら1位です。"; return; }
      msg.textContent = ""; w.renderRanking("result-ranking-wrap", "result-ranking-list", "result-ranking-week", data);
    }).catch(function () { msg.textContent = "ランキングを読み込めませんでした。ゲームはこのまま遊べます。"; });
  }
  function openCredit() {
    var b = el("div"), a = el("a", "", "@fukusosu_world"); a.href = "https://x.com/fukusosu_world"; a.target = "_blank"; a.rel = "noopener";
    var dlx = el("dl", "ms-facts"), x = el("div"), dd = el("dd"); add(dd, a); add(x, el("dt", "", "制作"), dd); add(dlx, x);
    var y = el("div"); add(y, el("dt", "", "支援してくれた方"), el("dd", "", "もちまさん、かぜさん")); add(dlx, y);
    add(b, dlx, el("p", "ms-sub", "ありがとうございます！"), el("p", "ms-sub", "「PR」と書かれた所は広告です。押すと広告主のページが開きます。"));
    w.MiniSheet.open("クレジット", b);
  }

  /* ================= 結果の画面 ================= */
  var N = {};   // 部品
  function take(id, cls, html) {
    var b = $(id); if (!b) { b = btn(""); b.id = id; }
    b.className = cls; b.innerHTML = html; b.setAttribute("data-calm", ""); return b;
  }
  function fresh(id, node) { var o = $(id); if (o && o.parentNode) o.parentNode.removeChild(o); node.id = id; return node; }
  function buildResult() {
    var root = $("scr-result"); if (!root || N.rs) return;
    saver = buildSave();
    var rs = N.rs = el("div", "rs");
    var card = N.card = el("figure", "rs-card"), img = N.img = el("img"), dev = N.dev = el("div", "rs-dev"), shine = el("div", "rs-shine"), txt = N.txt = el("div", "rs-txt");
    add(dev, el("span", "", "チェキを現像中…")); img.draggable = false; txt.hidden = true; add(card, img, dev, shine, txt);
    N.zk = btn("rs-zk", "", openAlbum);
    N.offer = el("div", "rs-offer"); N.reinc = take("btn-reinc", "rs-reinc", "<b>転生する（移籍）</b>");
    add(N.offer, N.reinc, el("p", "", "別の事務所から声がかかった！ 年齢とキャリアは続きます。"));
    var sh = el("div", "rs-share"); N.share = fresh("btn-share", el("a", "rs-sh", "この結末をXで見せる")); N.share.rel = "noopener"; if (!INAPP) N.share.target = "_blank"; N.share.setAttribute("data-calm", "");
    N.save = fresh("btn-save", btn("rs-sv", "画像を保存", function () { if (R0) saver.open(R0); }));
    add(sh, N.share, N.save);
    N.ad = el("div", "rs-ad");
    N.foot = el("div", "rs-again"); N.retire = take("btn-retire", "rs-go is-line", "引退する（最終結果）"); N.again = take("btn-again", "rs-go", "もう1回、生きる");
    N.small = el("p", "rs-life"); N.care = el("p", "rs-care");
    add(N.foot, N.care, N.retire, N.again, N.small);
    var nav = el("nav", "rs-nav"); nav.setAttribute("aria-label", "くわしく見る");
    N.rank = btn("", "ランキング", openRank);
    add(nav, btn("", "この人生の記録", openRecord), N.rank, btn("", "チェキ帳", openAlbum), btn("", "クレジット", openCredit));
    N.nav = nav;
    add(rs, card, N.zk, sh, N.offer, N.ad, N.foot, nav); root.textContent = ""; add(root, rs);
    var st = $("rank-submit-status");
    if (st && w.MutationObserver) new MutationObserver(rankLabel).observe(st, { childList: true, characterData: true, subtree: true });
  }
  function rankLabel() {
    var st = $("rank-submit-status"), t = st ? st.textContent : "", m = /今週\s*([\d,]+)\s*位/.exec(t);
    if (!N.rank) return; N.rank.textContent = m ? "今週" + m[1] + "位" : "ランキング"; N.rank.hidden = !!st && t === "" && !!state() && !!state().ending;
  }
  function openAlbum() { safe(function () { w.showZukan(); }); }
  function textCard(R) {
    var t = N.txt; t.textContent = "";
    add(t, el("p", "tx-t", "地下アイドルスロット"), el("h2", "", R.name), el("p", "tx-l", R.line));
    add(t, facts("", [[R.pre ? "享年" : "個人フォロワー", R.pre ? R.age + "歳" : comma(R.followers) + "人"], ["称号", R.rank], R.pre ? null : ["最大の常連", comma(R.peakFans) + "人"], R.pre ? null : ["到達", R.stage]].concat(R.abilities)));
    t.hidden = false;
  }
  var lockT = 0;
  function showResult(R, o) {
    o = o || {};
    buildResult();
    if (!N.rs) return;
    var s = state(), rs = N.rs;
    if (R0 && R0 !== R) dropCards(R0);
    R0 = R;
    rs.dataset.kind = R.kind; rs.dataset.tier = R.tier;
    safe(function () { var z = w.ResultCard.size("tall"); N.card.style.setProperty("--ar", z[0] / z[1]); });
    // カード：先に紙が落ちてきて、写真だけが黒茶から浮かび上がる
    N.card.className = "rs-card"; N.card.dataset.tier = R.tier; N.card.dataset.kind = R.kind; N.txt.hidden = true; N.img.removeAttribute("src"); N.img.alt = altOf(R);
    void N.card.offsetWidth; N.card.classList.add("is-drop");
    if (R.kind === "bright" || R.kind === "fired") setTimeout(function () { if (R0 === R && d.body.dataset.scr === "result") play("stop"); }, 300);
    setTimeout(function () { if (R.artLate) R.artLate(); }, 2000);
    makeCard(R, "tall").then(function (c) {
      if (R0 !== R) return;
      N.img.onload = function () { if (R0 === R) N.card.classList.add("is-on"); };
      N.img.width = c.w; N.img.height = c.h; N.img.src = c.url;
    }, function () { if (R0 === R) { N.card.classList.add("is-ng"); textCard(R); } });
    // 図鑑の1行
    N.zk.textContent = (R.isNew ? "チェキ帳に追加 " : "チェキ帳 ") + R.seen + "／" + R.total; N.zk.classList.toggle("is-new", !!R.isNew);
    N.share.href = shareHref(R);
    rankLabel();
    foot(R);
    $("scr-result").scrollTop = 0;
    rs.classList.add("is-lock"); clearTimeout(lockT); lockT = setTimeout(function () { rs.classList.remove("is-lock"); }, 700);
    scr("result");
    stage("setPaused", true);
    safe(function () { w.GameAudio.setCrowd(0); });
  }
  /* 場面ごとのボタン（塗りは1画面に1つだけ） */
  function foot(R) {
    var offer = !!R.transferOffer && !R.retired, pick = safe(function () { return w.AdsPick(R); }) || { ad: null, board: false };
    N.rs.classList.toggle("has-offer", offer);
    N.offer.hidden = !offer; N.reinc.classList.toggle("hidden", !offer); N.retire.classList.toggle("hidden", !offer); N.again.classList.toggle("hidden", offer);
    var fillAd = !!pick.ad && R.kind === "bright" && !offer;
    N.again.classList.toggle("is-line", fillAd);
    N.ad.textContent = ""; N.ad.dataset.mode = pick.ad ? "ad" : pick.board ? "board" : "none";
    if (pick.ad) add(N.ad, prCard(R, pick.ad, pick.preview, fillAd));
    if (pick.board && w.Biz) add(N.ad, w.Biz.board());
    N.small.hidden = offer; N.small.textContent = (R.life + 1) + "回目の人生へ" + (R.best > 0 ? "　自己ベスト " + comma(R.best) + "人" : "");
    N.care.textContent = ""; N.care.hidden = true;
    if (R.kind === "quiet" && w.CARE && w.CARE.text && /^(https:|tel:)/.test(w.CARE.url || "")) { var a = el("a", "", w.CARE.text); a.href = w.CARE.url; a.rel = "noopener"; a.target = "_blank"; a.setAttribute("data-calm", ""); add(N.care, a); N.care.hidden = false; }
  }
  function restart() { safe(function () { if (typeof w.startGame === "function") w.startGame(); }); }

  /* ================= エンジンとのつなぎ ================= */
  var token = 0, ending0 = null, gateOpen = null, unreadAt = 0;
  /* 最後の出来事を読んでから進む：まだ読んでいない文（ui.js が数えている）があれば、「つぎへ」を1回待つ。
     待つ間も S.phase は end なので、ui.js の「結末が出ない時の保険」が働かないよう、画面は end と伝えておく */
  if (!w.UI && typeof w.showCard === "function") { var card0 = w.showCard; w.showCard = function () { unreadAt = Date.now(); return card0.apply(this, arguments); }; }
  function unread() { return w.UI && w.UI.unread ? !!safe(function () { return w.UI.unread(); }) : unreadAt > 0; }
  function gate(fn) {
    var s = state();
    if (!s || !unread() || /title|end|result/.test(d.body.dataset.scr || "")) { unreadAt = 0; fn(); return; }
    var b = $("btn-main"), sp = $("u-spin"), label = b ? b.textContent : "", over = false, mo = null, timer = 0, from = Date.now() + 700;
    if (d.body.dataset.scr !== "play") scr("play");
    safe(function () { if (w.UI && w.UI.show) w.UI.show("end"); }); d.body.dataset.scr = "play";
    d.body.classList.add("is-tap");
    if (b) { b.textContent = "つぎへ"; b.disabled = false; b.classList.remove("hidden"); }
    if (sp && w.MutationObserver) { sp.textContent = "つぎへ"; mo = new MutationObserver(function () { if (sp.textContent !== "つぎへ") sp.textContent = "つぎへ"; }); mo.observe(sp, { childList: true, characterData: true, subtree: true }); }
    function open() {
      if (over) return; over = true; clearTimeout(timer); d.removeEventListener("click", tap, true); if (mo) mo.disconnect(); gateOpen = null; unreadAt = 0;
      d.body.classList.remove("is-tap");
      if (state() !== s) return;
      if (b && b.textContent === "つぎへ") b.textContent = label;
      Promise.resolve().then(fn);
    }
    function tap(e) {
      var t = e.target;
      if (t.closest && t.closest("#corner,.sheets,.ms,#stats")) return;
      e.preventDefault(); e.stopImmediatePropagation();   // この間の「まわす」は、エンジンに渡さない
      if (Date.now() >= from) open();
    }
    d.addEventListener("click", tap, true);
    timer = setTimeout(open, 12000);
    gateOpen = open;
  }

  if (typeof w.endGame === "function") {
    var baseEnd = w.endGame;
    w.endGame = function (ending) {
      var s = state();
      if (!s || ending0 === s || (s.phase === "end" && s.ending)) return;
      ending0 = s; var my = ++token;
      var snap = {
        debuted: !!s.agency,
        seenBefore: !!safe(function () { return w.careerData.endings[ending.name]; }),
        bestPrev: safe(function () { return w.loadBestFol(); }) || 0
      };
      s.phase = "end"; s.busy = true;
      safe(function () { w.stopRushBgm(); });
      loadArt({ art: artOf(ending.name) });
      gate(function () { if (my === token && state() === s) commit(ending, snap, s, my); });
    };
  }
  function commit(ending, snap, s, my) {
    quietUntil = Date.now() + 1800;
    try { baseEnd.call(w, ending); } catch (e) { if (w.console) console.error(e); s.phase = "end"; s.ending = ending; }
    s.busy = false;
    var R;
    try { R = buildR(ending, snap); } catch (e) { if (w.console) console.error(e); R = null; }
    if (!R) { return; }
    if ($("r-rank")) safe(function () { $("r-rank").textContent = (R.pre ? "享年 " + R.age + "歳｜" : "") + R.rank; });
    if (!R.transferOffer) s.retired = true;
    save(LAST_KEY, JSON.stringify(R, function (k, v) { return k === "cards" || k === "artJob" || k === "artLate" ? undefined : v; }));
    makeCard(R, "tall").catch(function () {});
    try { playEnd(R, function () { if (my === token) showResult(R); }); }
    catch (e) { if (w.console) console.error(e); w.FXBUSY = false; showResult(R); }
  }
  w.addEventListener("pagehide", function () { if (gateOpen && ending0 && ending0 === state() && !ending0.ending) gateOpen(); });

  function leave() { if (cur) cur.stop(); stage("setPaused", false); if (w.MiniSheet && w.MiniSheet.isOpen()) w.MiniSheet.close(); if (saver) saver.close(); quietUntil = 0; }
  if (typeof w.startGame === "function") {
    var start0 = w.startGame;
    w.startGame = function () {
      token++; ending0 = null; unreadAt = 0; if (gateOpen) gateOpen();
      leave();
      var from = d.body.dataset.scr, r = start0.apply(this, arguments);
      if (from === "end" || from === "result") scr("play");
      unreadAt = 0;
      return r;
    };
  }
  /* 移籍：押した時のタップがそのまま演出を飛ばしてしまうので、1拍おく */
  if (typeof w.doTransfer === "function") {
    var move0 = w.doTransfer, moving = false;
    w.doTransfer = function () {
      if (moving) return; moving = true;
      setTimeout(function () { moving = false; var s = state(); if (!s || w.FXBUSY || !s.transferOffer) return; quietUntil = 0; move0(); }, 0);
    };
  }
  if (typeof w.showNameChoice === "function") {
    var name0 = w.showNameChoice;
    w.showNameChoice = function () { token++; ending0 = null; leave(); scr("play"); var r = name0.apply(this, arguments); return r; };
  }
  if (typeof w.onRetire === "function") {
    var ret0 = w.onRetire;
    w.onRetire = function () {
      quietUntil = Date.now() + 400; var r = ret0.apply(this, arguments);
      if (R0 && state() && state().retired) { R0.retired = true; foot(R0); if (byKey) safe(function () { N.again.focus({ preventScroll: true }); }); }
      return r;
    };
  }
  /* 順位は押した時だけ読む（サーバーの無料枠のため） */
  if (typeof w.fetchRanking === "function") {
    var fr0 = w.fetchRanking;
    w.fetchRanking = function (id) { if (id === "result-ranking-wrap") return; return fr0.apply(this, arguments); };
  }

  function readLast() { return safe(function () { var R = JSON.parse(load(LAST_KEY) || "null"); return R && END[R.name] && R.abilities ? R : null; }) || null; }
  w.ResultShow = {
    play: function (R) { playEnd(R, function () { showResult(R); }); },
    demo: function (R, mode) { if (mode === "result") showResult(R); else this.play(R); },
    buildCard: function (kind) { return R0 ? makeCard(R0, kind || "tall") : Promise.reject(new Error("no result")); },
    openZukan: openAlbum, openRecord: openRecord, openSave: function () { if (R0) saver.open(R0); },
    openLast: function () { var R = readLast(); if (!R) return false; R.transferOffer = false; R.isNew = false; showResult(R); return true; },
    hasLast: function () { return !!readLast(); },
    lifeCount: lifeCount,
    info: function (name) { return { kind: kindOf(name), lines: linesOf(name), art: artOf(name), shareLine: ENDING_LINES[name] || "" }; },
    tierOf: tierOf, lineOf: resultLine, shareText: shareText, weight: xWeight
  };
  if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", buildResult); else buildResult();
}());
