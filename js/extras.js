/* 地下アイドルスロット：作り込み2つ（ui.js・result.js の後に読む）
   1. チェキ帳 … 結末図鑑の画面を、チェキが並ぶアルバムにする（描けない時は元の一覧のまま）
   2. Cutin    … 山場のカットイン。window.Cutin.play("hot"|"rainbow"|"debut"|"shock") */

/* ================= 1. チェキ帳 ================= */
(function (W, D) {
  "use strict";
  var SEEN_KEY = "chika_album_seen_v1", COUNT_KEY = "chika_ending_count_v1";
  var TIER_NAME = { white: "ふつう", silver: "シルバー", gold: "ゴールド", rainbow: "虹" };
  var TILT = [-1.8, 1.1, -0.6, 1.6, -1.2, 2, -2, 0.7, 1.4];
  /* 結末名（| は改行してよい所）＝絵＝判子の字 */
  var INFO = {}, used = {};
  ["トラックに|轢かれて|人生終了=gone=車", "餅を|詰まらせて|人生終了=gone=餅", "川で|流されて|人生終了=gone=川", "自転車事故で|人生終了=gone=輪",
    "過労で倒れて、|そのまま=rest=労", "繋がりバレで|解雇=fired=繋", "メンエスバイトが|客にバレて解雇=fired=客", "裏垢が特定され|晒し炎上で解雇=fired=裏",
    "運営が金を持って|夜逃げ・解散=breakup=逃", "メンバー|連帯解散=breakup=散", "事務所倒産で|活動終了=breakup=倒", "病んで活動休止|→フェードアウト=rest=病",
    "チェキ列ゼロが|続きリストラ=breakup=零", "ファン1人のまま|伝説化=legend=神", "ソロでバズって|武道館へ=budokan=武", "有名グループへ|移籍=budokan=移",
    "水揚げで|結婚・卒業=wedding=婚", "やりたいことが|見つかって卒業=graduate=夢", "卒業後、|プロデューサー|として成功=producer=Ｐ", "卒業を決断=graduate=卒"
  ].forEach(function (s) {
    var a = s.split("="), v = used[a[1]] = (used[a[1]] === undefined ? 0 : used[a[1]] + 1);
    INFO[a[0].split("|").join("")] = { parts: a[0].split("|"), art: a[1], seal: a[2], v: v };
  });

  function el(tag, cls, text) { var e = D.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
  function load(key, def) { try { var v = JSON.parse(W.localStorage.getItem(key)); return v && typeof v === "object" && Array.isArray(v) === Array.isArray(def) ? v : def; } catch (e) { return def; } }
  function store(key, v) { try { W.localStorage.setItem(key, JSON.stringify(v)); } catch (e) {} }
  function tierOf(r) { return r === null || r >= 9 ? "white" : r >= 4 ? "silver" : r >= 1 ? "gold" : "rainbow"; }
  function item(name) {
    var i = INFO[name] || { parts: [name], art: "", seal: name.charAt(0), v: 0 }, r = W.endingRate(name);
    return { name: name, parts: i.parts, art: i.art, seal: i.seal, v: i.v, rate: r, tier: tierOf(r), text: W.endingRateText(name) };
  }
  function nameNode(it) {
    var b = el("b", "xa-nm");
    it.parts.forEach(function (p, i) { if (i) b.appendChild(D.createElement("wbr")); b.appendChild(D.createTextNode(p)); });
    return b;
  }
  function photo(it, eager, onFail) {
    var ph = el("span", "xa-ph"), im = el("img");
    ph.dataset.v = it.v; ph.dataset.art = it.art;
    function fail() { if (im.parentNode) im.parentNode.removeChild(im); ph.classList.add("is-noart"); if (onFail) onFail(); }
    if (it.art) {
      im.alt = ""; im.decoding = "async"; im.draggable = false; if (!eager) im.loading = "lazy";
      im.onerror = fail; ph.appendChild(im); im.src = "assets/ending/" + it.art + ".webp";
    } else fail();
    ph.appendChild(el("i", "xa-seal", it.seal));
    return ph;
  }
  function backFace(it, text) {
    var c = el("span", "xa-c is-back"), ph = el("span", "xa-ph");
    c.dataset.tier = it.tier; ph.appendChild(el("i", "xa-q", "？")); c.appendChild(ph); c.appendChild(el("b", "xa-nm", text));
    return c;
  }

  /* ---------- 並び ---------- */
  function render() {
    var scr = D.getElementById("screen-zukan"), body = scr.querySelector(".al-body"), box = D.getElementById("xa");
    var E = (W.careerData && W.careerData.endings) || {}, seen = load(SEEN_KEY, []), fails = 0;
    var list = W.ENDING_CATALOG.map(item);
    list.sort(function (a, b) { return (b.rate || 0) - (a.rate || 0); });   /* よく出る → 虹 */
    var got = list.filter(function (it) { return E[it.name]; }), n = got.length, all = list.length;
    if (!box) { box = el("div"); box.id = "xa"; body.insertBefore(box, body.firstChild); }
    box.textContent = "";

    var head = el("div", "xa-head"), num = el("p", "xa-num");
    num.appendChild(el("b", "", String(n))); num.appendChild(el("small", "", "／" + all + "枚"));
    head.appendChild(num);
    head.appendChild(el("p", "xa-left", n === 0 ? "とりあえず1回、生きてみましょう。" : n >= all ? "全" + all + "枚、コンプリート。" : "あと" + (all - n) + "枚"));
    var bar = el("div", "xa-bar"); bar.setAttribute("aria-hidden", "true");
    for (var i = 0; i < all; i++) bar.appendChild(el("i", i < n ? "on" : ""));
    box.appendChild(head); box.appendChild(bar);

    var ul = el("ul", "xa-grid"); ul.classList.toggle("is-tail2", all % 3 === 2);
    list.forEach(function (it, k) {
      var li = el("li", "xa-li");
      li.style.setProperty("--r", TILT[k % TILT.length] + "deg");
      if (E[it.name]) {
        li.classList.add("is-got"); li.dataset.tape = k % 3;
        var b = el("button", "xa-c is-got"); b.type = "button"; b.dataset.tier = it.tier;
        b.setAttribute("aria-label", it.name + " " + it.text + " 大きく見る");
        b.appendChild(photo(it, k < 9, function () { if (++fails >= n) scr.classList.remove("xa-on"); }));
        b.appendChild(nameNode(it));
        if (seen.indexOf(it.name) < 0) b.appendChild(el("em", "xa-new", "NEW"));
        b.addEventListener("click", function () { openBig(it, b); });
        li.appendChild(b);
      } else {
        var c = backFace(it, it.text); c.setAttribute("role", "img"); c.setAttribute("aria-label", "まだの結末 " + it.text);
        li.appendChild(c);
      }
      ul.appendChild(li);
    });
    box.appendChild(ul);

    var key = el("p", "xa-key");
    [["white", "ふつう"], ["silver", "9%未満"], ["gold", "4%未満"], ["rainbow", "1%未満"]].forEach(function (a) { var s = el("span", "", a[1]); s.dataset.tier = a[0]; key.appendChild(s); });
    box.appendChild(key);
    scr.classList.toggle("xa-on", !(n > 0 && fails >= n));
    store(SEEN_KEY, got.map(function (it) { return it.name; }));
  }

  /* ---------- 大きく見る ---------- */
  var big = null, tilt, card, cap, from = null, p0 = null, moved = false;
  function buildBig() {
    big = el("div"); big.id = "xa-big"; big.hidden = true; big.setAttribute("role", "dialog"); big.setAttribute("aria-modal", "true");
    var x = el("button", "btn-x xa-x"); x.type = "button"; x.setAttribute("aria-label", "閉じる");
    var stage = el("div", "xa-3d"); tilt = el("div", "xa-tilt"); card = el("div", "xa-card"); cap = el("p", "xa-cap");
    tilt.appendChild(card); stage.appendChild(tilt); big.appendChild(x); big.appendChild(stage); big.appendChild(cap);
    D.getElementById("screen-zukan").appendChild(big);
    function lean(rx, ry, gx) { tilt.style.setProperty("--rx", rx + "deg"); tilt.style.setProperty("--ry", ry + "deg"); tilt.style.setProperty("--gx", gx + "%"); }
    big.addEventListener("pointerdown", function (e) { p0 = [e.clientX, e.clientY]; moved = false; });
    big.addEventListener("pointermove", function (e) {
      if (!p0) return;
      var dx = e.clientX - p0[0], dy = e.clientY - p0[1];
      if (Math.abs(dx) + Math.abs(dy) > 8) moved = true;
      function lim(v) { return Math.max(-12, Math.min(12, v)); }
      if (moved) lean(-lim(dy / 8), lim(dx / 8), 50 + dx / 2);
    });
    function up() { p0 = null; lean(0, 0, 50); }
    big.addEventListener("pointerup", up); big.addEventListener("pointercancel", up); big.addEventListener("pointerleave", up);
    big.addEventListener("click", function (e) { if (moved && !e.target.closest(".xa-x")) { moved = false; return; } closeBig(); });
  }
  function openBig(it, btn) {
    if (!big) buildBig();
    var front = el("div", "xa-c is-got xa-front"), rear = backFace(it, "？"), count = load(COUNT_KEY, {})[it.name];
    from = btn; rear.classList.add("xa-rear"); front.dataset.tier = it.tier;
    front.appendChild(photo(it, true)); front.appendChild(nameNode(it));
    card.textContent = ""; card.appendChild(front); card.appendChild(rear);
    cap.textContent = "";
    var t = el("span", "xa-tier", TIER_NAME[it.tier]); t.dataset.tier = it.tier; cap.appendChild(t);
    cap.appendChild(el("span", "", "排出率 " + it.text));
    if (typeof count === "number" && count > 0) cap.appendChild(el("span", "", "これまで" + count + "回"));
    big.setAttribute("aria-label", it.name);
    big.hidden = false; card.classList.remove("is-flip"); void card.offsetWidth; card.classList.add("is-flip");
    big.querySelector(".xa-x").focus({ preventScroll: true });
    try { if (typeof W.sfx === "function") W.sfx(it.tier === "rainbow" ? "evolve" : it.tier === "gold" ? "upgrade" : "stop"); } catch (e) {}
  }
  function closeBig() {
    if (!big || big.hidden) return false;
    big.hidden = true; p0 = null; moved = false;
    if (from && from.isConnected) from.focus({ preventScroll: true });
    from = null; return true;
  }
  W.addEventListener("keydown", function (e) {   /* ui.js の Escape（画面を閉じる）より先に受ける */
    if (!big || big.hidden) return;
    if (e.key === "Escape") { e.stopImmediatePropagation(); e.preventDefault(); closeBig(); }
    else if (e.key === "Tab") { e.preventDefault(); big.querySelector(".xa-x").focus(); }
  }, true);

  /* ---------- つなぎ ---------- */
  var baseShow = W.showZukan, baseHide = W.hideZukan, baseSave = W.saveCareer, counted = null;
  if (typeof baseShow !== "function") return;
  W.showZukan = function () {
    baseShow.apply(this, arguments);
    try { closeBig(); render(); } catch (e) { var s = D.getElementById("screen-zukan"); if (s) s.classList.remove("xa-on"); if (W.console) console.warn("チェキ帳", e); }
  };
  if (typeof baseHide === "function") W.hideZukan = function () { closeBig(); return baseHide.apply(this, arguments); };
  /* 何回出たか：元の保存には無いので、別の鍵で数える（元の保存の形は変えない） */
  if (typeof baseSave === "function") W.saveCareer = function () {
    try {
      var s = W.S;
      if (s && s.phase === "end" && s.ending && s.ending !== counted && INFO[s.ending.name]) {
        counted = s.ending;
        var c = load(COUNT_KEY, {}); c[s.ending.name] = (typeof c[s.ending.name] === "number" ? c[s.ending.name] : 0) + 1; store(COUNT_KEY, c);
      }
    } catch (e) {}
    return baseSave.apply(this, arguments);
  };
  try {   /* 名前を「チェキ帳」にそろえる */
    var sec = D.getElementById("screen-zukan"), open = D.getElementById("btn-zukan");
    sec.setAttribute("aria-label", "チェキ帳"); sec.querySelector(".al-head h2").textContent = "チェキ帳";
    if (open && open.firstChild && open.firstChild.nodeType === 3) open.firstChild.nodeValue = "チェキ帳 ";
    [].forEach.call(D.querySelectorAll("[data-album]"), function (b) { if (b.textContent.trim() === "結末図鑑") b.textContent = "チェキ帳"; });
  } catch (e) {}
})(window, document);

/* ================= 2. カットイン ================= */
(function (W, D) {
  "use strict";
  var KINDS = ["hot", "rainbow", "debut", "shock"], MS = 900, IN = "cubic-bezier(.1,.9,.2,1)", OUT = "cubic-bezier(.6,0,.9,.3)";
  var pics = {}, asked = false, root = null, P = {}, anims = [], on = false;
  var quiet = W.matchMedia ? W.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };

  function preload() {
    if (asked || quiet.matches) return; asked = true;
    KINDS.forEach(function (k) {
      var im = new Image(); pics[k] = { ok: false, src: "assets/cutin/" + k + ".webp", im: im };
      im.onload = function () { var ok = function () { pics[k].ok = im.naturalWidth > 0; }; if (im.decode) im.decode().then(ok, ok); else ok(); };
      im.src = pics[k].src;
    });
  }
  function first() { D.removeEventListener("pointerdown", first, true); D.removeEventListener("keydown", first, true); setTimeout(preload, 1500); }
  D.addEventListener("pointerdown", first, true); D.addEventListener("keydown", first, true);

  function node(cls, parent, tag) { var e = D.createElement(tag || "div"); e.className = cls; parent.appendChild(e); return e; }
  function build() {
    root = node("xcut", D.querySelector(".app") || D.body); root.id = "xcut"; root.hidden = true; root.setAttribute("aria-hidden", "true");
    P.inn = node("xc-in", root); P.rot = node("xc-rot", P.inn);
    P.rim = node("xc-rim", P.rot); P.edge = node("xc-edge", P.rot); P.band = node("xc-band", P.rot);
    P.fill = node("xc-fill", P.band); P.dots = node("xc-dots", P.band); P.lines = node("xc-lines", P.band);
    P.burst = node("xc-burst", P.band);
    P.g2 = node("xc-pic xc-g2", P.inn, "img"); P.g1 = node("xc-pic xc-g1", P.inn, "img"); P.pic = node("xc-pic", P.inn, "img");
    P.flash = node("xc-flash", root);
    [P.g2, P.g1, P.pic].forEach(function (i) { i.alt = ""; i.draggable = false; });
  }
  /* ギザギザの帯（大事件） */
  function zig(teeth, depth, off) {
    var a = [], i;
    for (i = 0; i <= teeth; i++) a.push((i / teeth * 100).toFixed(2) + "% " + ((i + off) % 2 ? depth : 0) + "%");
    for (i = teeth; i >= 0; i--) a.push((i / teeth * 100).toFixed(2) + "% " + ((i + off) % 2 ? 100 : 100 - depth) + "%");
    return "polygon(" + a.join(",") + ")";
  }
  function move(e, frames, delay) { var a = e.animate(frames, { duration: MS, delay: delay || 0, fill: "both" }); anims.push(a); return a; }
  function wipe(e, a, b, c) {   /* 左から走り込み、右へ走り抜ける */
    var L = "translateX(-112%)", O = "translateX(0)", R = "translateX(112%)";
    move(e, [{ transform: L, offset: 0 }, { transform: L, offset: a, easing: IN }, { transform: O, offset: b }, { transform: O, offset: c, easing: OUT }, { transform: R, offset: 1 }]);
  }
  function stop() {
    if (!on) return; on = false;
    D.removeEventListener("pointerdown", stop, true); D.removeEventListener("keydown", stop, true); D.removeEventListener("visibilitychange", stop);
    anims.forEach(function (a) { a.onfinish = null; try { a.cancel(); } catch (e) {} }); anims = [];
    root.hidden = true;
  }
  function play(kind) {
    try {
      if (!ready(kind) || quiet.matches || D.hidden || !Element.prototype.animate) return false;
      if (!root) build();
      stop();
      root.dataset.kind = kind;
      [P.g2, P.g1, P.pic].forEach(function (i) { if (i.getAttribute("src") !== pics[kind].src) i.src = pics[kind].src; });
      var sh = kind === "shock";
      P.edge.style.clipPath = sh ? zig(28, 7, 0) : ""; P.band.style.clipPath = sh ? zig(24, 6, 1) : "";
      root.hidden = false; on = true;

      var end = root.animate([{ opacity: 1 }, { opacity: 1 }], { duration: MS }); anims.push(end); end.onfinish = stop;
      wipe(P.rim, 0, 0.15, 0.8); wipe(P.edge, 0.03, 0.18, 0.78); wipe(P.band, 0.06, 0.22, 0.76);
      move(P.fill, [{ transform: "translateX(0)" }, { transform: "translateX(-40%)" }]);
      move(P.lines, [{ transform: "translateX(0)" }, { transform: "translateX(-50%)" }]);
      move(P.dots, [{ transform: "translateX(0)" }, { transform: "translateX(-6%)" }]);
      if (sh) move(P.burst, [{ transform: "scale(1.25)" }, { transform: "scale(1)" }]);
      function at(x, s, o, ease) { var f = { transform: "translateX(" + x + "%) rotate(-4deg) scale(" + s + ")", offset: o }; if (ease) f.easing = ease; return f; }
      [[P.pic, 0], [P.g1, 35], [P.g2, 70]].forEach(function (g) {
        move(g[0], [at(-135, 1.1, 0), at(-135, 1.1, 0.07, IN), at(-5, 1.14, 0.27, "ease-out"), at(-3, 1, 0.37), at(4, 1.02, 0.72, OUT), at(145, 1.02, 1)], g[1]);
      });
      if (sh) move(P.inn, [0, 0, -7, 6, -4, 3, -1, 0, 0].map(function (x, i) { return { transform: "translateX(" + x + "px)", offset: [0, 0.2, 0.24, 0.28, 0.32, 0.36, 0.4, 0.44, 1][i] }; }));
      else move(P.flash, [{ opacity: 0, offset: 0 }, { opacity: 0, offset: 0.13 }, { opacity: 0.22, offset: 0.18 }, { opacity: 0, offset: 0.3 }, { opacity: 0, offset: 1 }]);

      D.addEventListener("pointerdown", stop, { capture: true, passive: true }); D.addEventListener("keydown", stop, true); D.addEventListener("visibilitychange", stop);
      return true;
    } catch (e) { try { stop(); } catch (e2) {} return false; }
  }
  function ready(kind) { return !!(Object.prototype.hasOwnProperty.call(pics, kind) && pics[kind].ok); }
  W.Cutin = { play: play, stop: stop, ready: ready, preload: preload };
})(window, document);
