/* 地下アイドルスロット：遊ぶ画面・タイトル・選択肢・シート・図鑑。
   ゲームの中身（文・確率・結末）は engine-*.js のまま。ここは見せ方だけを差し替える。
   決まり：抽選に関わる関数（rollBirth など）は元の物を1回だけ呼ぶ。遅らせて呼ぶ時は必ず wait(ms).then(…)。 */
(function () {
  "use strict";
  var W = window, D = document, B = D.body, O = {};
  var $id = function (id) { return D.getElementById(id); };
  var phone = $id("phone"), evbox = $id("evbox"), stageEl = $id("stage"), card = $id("card"), fkq = $id("fk-q");
  var choicesEl = $id("choices"), btnMain = $id("btn-main"), cab = $id("cab"), win = $id("win"), shoutEl = $id("shout"), mega = $id("mega-cutin");
  var now = function () { return performance.now(); };
  var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  var has = function (o, f) { return !!(o && typeof o[f] === "function"); };
  var fmt = function (n) { return Math.round(n).toLocaleString(); };
  var sign = function (n) { return (n > 0 ? "+" : "−") + fmt(Math.abs(n)); };
  function setText(id, t) { var e = $id(id); if (e && e.textContent !== t) e.textContent = t; }
  function st(fn) { var a = [].slice.call(arguments, 1); if (has(W.Stage, fn)) { try { W.Stage[fn].apply(W.Stage, a); } catch (e) {} } }
  /* ちびキャラのカットイン（extras.js・無くても動く） */
  var cutAt = 0;
  function cutIn(kind) { if (cur !== "play" || now() - cutAt < 1200) return false; try { if (has(W.Cutin, "play") && W.Cutin.play(kind)) { cutAt = now(); return true; } } catch (e) {} return false; }
  function beep(n) { try { sfx(n); } catch (e) {} }
  function buzz(v) { try { vib(v); } catch (e) {} }
  function wrap(name, make) { if (typeof W[name] !== "function") return; O[name] = W[name]; W[name] = make(O[name]); }
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };
  var LIVES_KEY = "chika_lives_v1";
  var lives = parseInt(store.get(LIVES_KEY) || "0", 10) || 0;

  /* ---------- 言葉（COPY_v1 §5・§9） ---------- */
  var SHOUTS = [
    ["しーん", "消灯", "音が消えた"], ["パラパラ…", "フロア地蔵", "咳だけ響く"], ["後方腕組み", "手拍子きた", "ペンラ点灯"],
    ["ハイ！ハイ！", "コール入った", "推しジャンプ"], ["フロア沸騰", "タイガー！", "ウリャオイ！"],
    ["うおおおお！", "ケチャの嵐", "古参が号泣"], ["箱が揺れた！", "地上まで響く", "全員古参づら"]
  ];
  var SHOUTS_YOUTH = ["コトン", "カタッ", "ピタッ"], SHOUTS_FEW = ["全員が最前", "1人で大合唱", "声だけ満員"];
  function pickShout(power, debuted, fans) {
    var p = Math.max(0, Math.min(6, power | 0)), list = SHOUTS[p];
    if (p > 0 && !debuted) list = SHOUTS_YOUTH;
    else if (p >= 4 && fans >= 1 && fans <= 9) list = SHOUTS_FEW;
    return list[Math.floor(Math.random() * list.length)];
  }
  var CROWD_LINES = [
    [30000, "もう地下に入りきらない"], [5000, "一番後ろは光しか見えない"], [1000, "柱の裏までファンがいる"], [200, "後ろの人が背伸びしてる"],
    [50, "小箱がちょうど埋まる"], [10, "最前だけは埋まってる"], [1, "全員の顔と名前がわかる"], [0, "スタッフだけが見てる"]
  ];
  function crowdLine(fans, debuted) {
    if (!debuted) return "客席はまだ真っ暗";
    for (var i = 0; i < CROWD_LINES.length; i++) if (fans >= CROWD_LINES[i][0]) return CROWD_LINES[i][1];
    return "";
  }
  var NOTIFS = ["新しいフォロワーがいます", "切り抜きが回り始めました", "トレンドに名前が出ています", "通知が止まりません"];

  /* ---------- 画面の切り替え ---------- */
  var cur = "title", back = "title", lastS = null, starting = false;
  function young() { return !!S && ["birth", "school", "entry", "agency", "debut"].indexOf(S.phase) >= 0; }
  function idol() { return !!S && S.phase === "idol"; }
  function ended() { return !!S && S.phase === "end"; }
  function rush() { return idol() && !!S.buzz && !!S.buzz.on; }

  function show(scr) {
    if (!scr) return;
    cur = scr; B.dataset.scr = scr;
    var home = scr === "fork" ? fkq : evbox;
    if (stageEl.parentNode !== home) { home.insertBefore(stageEl, home.firstChild); stageEl.scrollTop = 0; }
    if (scr !== "play") { B.classList.remove("is-hush"); hideShout(true); }
    if (scr === "fork") forkArt();
    stageView(); mood(); fit();
    if (scr === "title") { fillTitle(); idleTitle(); }
  }
  function mood() {
    if (cur === "title") st("setMood", "title");
    else if (cur === "play" || cur === "fork") st("setMood", rush() ? "rush" : young() ? "youth" : "live");
  }
  function stageView() {
    var H = phone.clientHeight || 1, top = phone.getBoundingClientRect().top;
    if (cur === "play") {
      var r = $id("reel1").getBoundingClientRect(), w = win.getBoundingClientRect();
      st("setView", { horizon: (r.bottom - top - 2) / H, floor: (w.bottom - top + 14) / H });
    } else if (cur === "fork") {
      var a = $id("fk-art").getBoundingClientRect(), t = a.top - top, b = a.bottom - top;
      if (a.height > 90) st("setView", { horizon: (t + (b - t) * 0.4) / H, floor: (b - 6) / H }); else st("setView", { horizon: (H - 116) / H, floor: 1 });
    } else if (cur === "title") { var lg = D.querySelector(".tt-logo").getBoundingClientRect(); st("setView", { horizon: (lg.top - top - 30) / H, floor: 0.9 }); }
  }
  /* 選択肢の画面の上の絵。読めた時だけ出し、無ければ客席が見える */
  var scenes = {}, SCENE_NEXT = { birth: "school", school: "agency", entry: "agency", idol: "agency" };
  function scene(name) {
    if (!name || scenes[name]) return scenes[name];
    var im = new Image(), o = scenes[name] = { ok: false, src: "assets/scene/" + name + ".webp" };
    im.onload = function () { o.ok = true; if (cur === "fork" && S && S.phase === name) forkArt(); };
    im.src = o.src;
    return o;
  }
  function forkArt() {
    var main = $id("fk-main"), art = $id("fk-art"), img = $id("fk-img");
    main.classList.remove("no-art");
    tryReveal();
    var o = S && young() ? scene(S.phase) : null, ok = !!(o && o.ok), room = art.clientHeight;
    if (ok && img.getAttribute("src") !== o.src) img.src = o.src;
    img.hidden = !ok; art.classList.toggle("has-img", ok);
    main.classList.toggle("no-art", room < (ok ? 84 : 120));
    stageView(); fit();
  }
  /* 審査シートなどの能力6つ（エンジンの revealStatsHtml）：見出しに印を付け、縦に入らない時は見出しごと隠す */
  wrap("revealStatsHtml", function (org) { return function () { Promise.resolve().then(reveal); return org(); }; });
  function tryReveal() {
    if (!card.querySelector(".reveal-grid")) return;
    card.classList.remove("no-reveal"); card.classList.toggle("no-reveal", stageEl.scrollHeight > stageEl.clientHeight + 1);
  }
  function reveal() {
    var g = card.querySelector(".reveal-grid");
    card.classList.remove("no-reveal");
    if (!g) return;
    var h = g.previousElementSibling, t = g.nextElementSibling;
    if (h && h.tagName === "P" && h.style.fontWeight) h.className = "reveal-head";
    if (t && t.querySelector(".reinc-badge")) t.className = "career-line";
    [].forEach.call(g.querySelectorAll(".reveal-label.top"), function (x) { x.className = "reveal-label is-max"; }); /* .top は上の帯の名前とぶつかる */
    [].forEach.call(g.children, function (c) { c.classList.toggle("is-85", +c.querySelector(".reveal-val").textContent >= 85); });
    fitSeq = ""; if (cur === "fork") forkArt(); else fit();
  }
  /* 文がはみ出しているか */
  var fitSeq = "";
  function fit() {
    var p = stageEl.parentNode;
    if (!p) return;
    if (p === evbox && fitSeq !== cardSeq + "/" + stageEl.clientHeight) { /* 入るなら1段大きい字で */
      fitSeq = cardSeq + "/" + stageEl.clientHeight;
      var hh = card.querySelector("h2");
      evbox.classList.toggle("is-big", !card.querySelector(".birth-row"));
      if (hh) { hh.classList.remove("is-long"); if (hh.offsetHeight > 34) hh.classList.add("is-long"); }
      if (stageEl.scrollHeight > stageEl.clientHeight) evbox.classList.remove("is-big");
      tryReveal();
    }
    var over = stageEl.scrollHeight - stageEl.clientHeight > 4;
    p.classList.toggle("is-over", over);
    p.classList.toggle("is-end", over && stageEl.scrollTop + stageEl.clientHeight >= stageEl.scrollHeight - 6);
  }
  stageEl.addEventListener("scroll", fit, { passive: true });
  W.addEventListener("resize", function () { if (cur === "fork") forkArt(); stageView(); fit(); R.forEach(draw); });
  if (D.fonts && D.fonts.ready) D.fonts.ready.then(fit);

  /* ---------- リール ---------- */
  var SYM = ["⭐", "🎤", "📸", "🔥", "💖", "🚚", "💀", "🎂", "🎵", "👑"];
  var SYM_NAME = ["星", "マイク", "チェキ", "炎上", "推し", "トラック", "ドクロ", "生誕祭", "新曲", "センター"];
  var mod = function (a, n) { return ((a % n) + n) % n; };
  var R = [0, 1, 2].map(function (i) {
    var el = $id("reel" + i), strip = D.createElement("div"), cells = [], cap = D.createElement("b");
    strip.className = "strip"; cap.className = "reel-cap"; el.textContent = "";
    for (var j = 0; j < 4; j++) { var c = D.createElement("i"); c.className = "sy"; strip.appendChild(c); cells.push({ el: c, n: null, v: null }); }
    el.appendChild(strip); el.appendChild(cap);
    return { i: i, el: el, cells: cells, cap: cap, pos: 100 + i * 3, over: {}, num: false };
  });
  function valAt(r, n) {
    if (r.over[n] !== undefined) return r.over[n];
    if (r.num) return 5 + mod(n * 37 + r.i * 29, 95);
    return mod(n * 7 + r.i * 3, 10);
  }
  function draw(r) {
    var H = r.el.clientHeight || 76, p = H * 0.84, base = Math.floor(r.pos), y0 = (H - p) / 2 - (r.num && r.cap.textContent ? 9 : 0);
    if (r.p !== p) { r.p = p; r.el.style.setProperty("--p", p + "px"); }
    for (var j = -1; j <= 2; j++) {
      var n = base + j, c = r.cells[mod(n, 4)], v = valAt(r, n), key = (r.num ? "n" : "s") + v;
      if (c.v !== key) { c.v = key; if (r.num) c.el.textContent = v; else { c.el.textContent = ""; c.el.style.setProperty("--k", v); } }
      c.el.style.transform = "translate3d(0," + (y0 + (r.pos - n) * p).toFixed(2) + "px,0)";
    }
  }
  function setNumMode(on) {
    R.forEach(function (r) {
      if (r.num === on) return;
      r.num = on; r.over = {}; r.el.classList.toggle("is-num", on); if (!on) r.cap.textContent = "";
      r.cells.forEach(function (c) { c.v = null; }); draw(r);
    });
  }
  function clearReels() { R.forEach(function (r) { r.el.classList.remove("is-pair", "is-gold", "is-dim", "is-stop"); }); B.classList.remove("is-hush"); }
  function knock(cls) { cab.classList.remove("is-knock", "is-shake"); void cab.offsetWidth; cab.classList.add(cls || "is-knock"); }
  function label(r, v) { r.el.setAttribute("aria-label", r.num ? String(v) : SYM_NAME[v]); }
  function easeOut(t) { return 1 - (1 - t) * (1 - t); }
  /* vals＝止める値3つ。o.last＝擬似連の最後か。o.onStop(i) */
  var rollNo = 0;
  function roll(vals, T, o) {
    o = o || {};
    var no = ++rollNo;
    R.forEach(function (r) { r.over = {}; r.state = "run"; r.el.classList.remove("is-stop", "is-pair", "is-gold", "is-dim"); });
    if (RM || (reduced && reduced.matches)) {
      return wait(200).then(function () {
        R.forEach(function (r, i) { r.over[Math.floor(r.pos)] = vals[i]; r.pos = Math.floor(r.pos); r.cells.forEach(function (c) { c.v = null; }); draw(r); label(r, vals[i]); if (o.onStop) o.onStop(i); });
        beep("stop");
      });
    }
    B.classList.add("is-spin");
    var stops = [T * 0.42, T * 0.70, T], t0 = now(), prev = t0, slow = 1, done = 0, skipAt = 0;
    var start = R.map(function (r) { return r.pos; });
    return new Promise(function (resolve) {
      function stopReel(i) {
        var r = R[i];
        done++;
        r.el.classList.add("is-stop"); setTimeout(function () { r.el.classList.remove("is-stop"); }, 120);
        knock(); beep("stop"); if (i === 2) beep("ring"); buzz(i === 2 ? 22 : 12); label(r, vals[i]);
        if (o.onStop) o.onStop(i);
        if (i === 1 && o.last && !skipAt) {
          if (vals[0] === vals[1]) {
            R[0].el.classList.add("is-pair"); R[1].el.classList.add("is-pair");
            if (vals[0] === 0) { stops[2] += 1050; B.classList.add("is-hush"); beep("reach"); } else stops[2] += 420;
            slow = 0.5;
          } else if (vals[0] === 6) { stops[2] += 420; slow = 0.5; }
        }
        if (i === 2) {
          B.classList.remove("is-hush", "is-spin");
          if (vals[0] === vals[1] && vals[1] === vals[2]) R.forEach(function (x) { x.el.classList.remove("is-pair"); x.el.classList.add("is-gold"); });
          resolve();
        }
      }
      function frame() {
        if (no !== rollNo) return; /* 次の回転が始まった */
        var t = now(), e = t - t0, dt = Math.min(50, t - prev), alive = false;
        prev = t;
        if (fxSkip && !skipAt) { skipAt = e; for (var k = 0; k < 3; k++) if (R[k].state === "run") stops[k] = e + 120; }
        R.forEach(function (r, i) {
          if (r.state === "run") {
            alive = true;
            var e2 = e - i * 40;
            if (e2 < 60 && !skipAt) { if (e2 > 0) r.pos = start[i] - (10 / (r.p || 64)) * easeOut(e2 / 60); }
            else {
              var sp = 0.021 * (i === 2 ? slow : 1);
              r.pos += dt * sp;
              r.el.classList.toggle("is-fast", sp > 0.012);
            }
            var bt = skipAt ? 120 : 160;
            if (e >= stops[i] - bt && (i === 0 || R[i - 1].state !== "run" || skipAt)) {
              r.state = "brake"; r.from = r.pos; r.target = Math.ceil(r.pos) + (slow < 1 && i === 2 ? 1 : 2); r.b0 = e; r.bt = bt; r.over[r.target] = vals[i];
              r.el.classList.remove("is-fast");
            }
          } else if (r.state === "brake") {
            alive = true;
            var a = Math.min(1, (e - r.b0) / r.bt), end = r.target + 14 / (r.p || 64);
            r.pos = r.from + (end - r.from) * easeOut(a);
            if (a >= 1) { r.state = "settle"; r.b0 = e; stopReel(i); }
          } else if (r.state === "settle") {
            var s = Math.min(1, (e - r.b0) / 220), px = s < 0.5 ? 14 - 19 * easeOut(s * 2) : -5 + 5 * easeOut((s - 0.5) * 2);
            r.pos = r.target + px / (r.p || 64);
            if (s >= 1) { r.pos = r.target; r.state = "rest"; } else alive = true;
          }
          draw(r);
        });
        if (alive || done < 3) requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    });
  }
  var reduced = W.matchMedia ? W.matchMedia("(prefers-reduced-motion: reduce)") : null;
  R.forEach(function (r) { r.over[r.pos] = r.i; draw(r); });

  /* ---------- 熱さ ---------- */
  var spinHeat = -1;
  function holdOn() { return !!S && (S.phase === "school" || (idol() && !S.pendingStage && (!S.song || S.song.revealed))); }
  function paintHeat() {
    var h = spinHeat >= 0 ? spinHeat : (S && holdOn() ? S.nextHeat || 0 : 0);
    if (B.dataset.heat !== String(h)) { B.dataset.heat = h; st("setHeat", h); }
    $id("mq-hold").classList.toggle("off", h === 0);
  }
  wrap("renderHold", function (org) { return function (heat, blink) { org(heat, blink); if (spinHeat >= 0 && heat > spinHeat) spinHeat = heat; paintHeat(); }; });
  wrap("yochiyomi", function () { return function () { W.renderHold(S.nextHeat, S.nextHeat >= 2); if (holdOn() && S.nextHeat >= 3) { beep("warn"); whisper("ざわ…ざわ…"); } }; });

  /* ---------- 回す ---------- */
  var BUSY_LABEL = "演出中…（タップでスキップ）";
  /* 保留の色ごとの言葉（出来事の文が出る前に、必ず消す） */
  var HEAT_CALL = ["", "チャンス", "チャンス！", "熱い！！", "激アツ！！！", "虹保留！！！"], rainT = 0;
  function heatCall(h, ms) {
    if (!h || cur !== "play") return;
    ms = Math.max(300, ms);
    if (h >= 5) {
      hideShout(true); clearTimeout(rainT);
      var cut = cutIn("rainbow"), t = $id("mega-text");
      mega.className = "mega-cutin on rain" + (cut ? " has-cut" : ""); mega.dataset.lv = "h";
      t.innerHTML = cut ? "<span>虹保留！！！</span>" : "<span>虹保留</span><span>！！！</span>"; t.style.fontSize = Math.floor((phone.clientWidth - 36) / (cut ? 6.2 : 3.2)) + "px";
      rainT = setTimeout(endRain, ms);
      beep("ippatsu"); buzz([40, 30, 40, 30, 80]); knock("is-shake");
      return;
    }
    if (h < 4 || !overCut("hot", HEAT_CALL[h], ms)) shout("h" + h, HEAT_CALL[h], { ms: ms });
    if (h >= 3) { beep("warn"); buzz(h >= 4 ? [30, 30, 60] : [30, 30]); if (!isRm()) { knock("is-shake"); flashOv(h >= 4 ? "gold" : "soft"); } }
  }
  /* カットインが出る時は、言葉をカットインの手前（下）に重ねる */
  function overCut(kind, text, ms) {
    if (!cutIn(kind)) return false;
    hideShout(true); clearTimeout(rainT);
    mega.className = "mega-cutin on over-cut"; mega.dataset.lv = "h"; putText($id("mega-text"), text, 66, 30);
    rainT = setTimeout(endRain, ms);
    return true;
  }
  function endRain() { clearTimeout(rainT); if (mega.classList.contains("rain") || mega.classList.contains("over-cut")) mega.className = "mega-cutin"; }
  W.playSpinFx = function (opts) {
    FXBUSY = true; fxSkip = false;
    var prev = btnMain.textContent, giji = opts.giji || 0, seq = Promise.resolve(), upgraded = false;
    btnMain.disabled = false; btnMain.textContent = BUSY_LABEL;
    setNumMode(false); clearReels(); spinHeat = holdOn() ? S.nextHeat || 0 : 0;
    beep("lever"); buzz(20); sync(); tick();
    var up = setTimeout(function () {
      if (opts.heat > S.nextHeat) { upgraded = true; W.renderHold(opts.heat, opts.heat >= 2); beep("upgrade"); buzz([20, 40, 20]); }
      if (!fxSkip) heatCall(opts.heat, giji > 0 ? 1100 : T - 260);
    }, isRm() ? 30 : 180);
    var T = RM ? 220 : giji > 0 ? 620 : opts.heat >= 5 ? 1500 : opts.heat >= 4 ? 1250 : opts.heat >= 3 ? 1050 : 900;
    for (var g = 0; g <= giji; g++) (function (gi) {
      seq = seq.then(function () {
        var last = gi === giji, go = function () { return roll((last ? opts.finals : finalsFor(2, false)).map(function (x) { return SYM.indexOf(x); }), T, { last: last }); };
        if (gi === 0) return go();
        $id("giji-label").textContent = "まだ続く ×" + (gi + 1);
        beep("giji"); buzz([15, 30, 15]);
        return fxWait(180).then(go);
      });
    })(g);
    return seq.then(function () {
      clearTimeout(up);
      if (!upgraded && opts.heat > S.nextHeat) W.renderHold(opts.heat, false);
      $id("giji-label").textContent = "";
      spinHeat = -1; hideShout(true); endRain(); FXBUSY = false; btnMain.textContent = prev;
      var f = opts.finals; lastFinals = f;
      lampClass = f[0] === f[1] && f[1] === f[2] ? "r3" : f[0] === f[1] ? "r2" : "r1";
      if (f.filter(function (x) { return x === "💀"; }).length > 1) cutIn("shock");
      spun = true; paintHeat(); tick();
    });
  };
  /* 図柄を決めて回してから、元の処理を呼ぶ（格上げ・曲の反響） */
  function spinThen(name, finals) {
    wrap(name, function (org) {
      return function () {
        if (skipping || !S) return org();
        var s = S;
        s.busy = true;
        return W.playSpinFx({ heat: 0, giji: 0, finals: finals() }).then(function () { if (S !== s) return; s.busy = false; return org(); });
      };
    });
  }
  var upLv = 0;
  wrap("doStageUp", function (org) { return function () { var d = curStages()[S.stageTier + 1]; upLv = d ? Math.max(1, d.lv) : 1; try { org(); } finally { upLv = 0; } }; });
  spinThen("doStageUp", function () { return ["👑", "👑", "👑"]; });
  spinThen("doSongReveal", function () { return [["🎵", "🚚", "🎤"], ["🎤", "🎵", "📸"], ["🎵", "🎵", "💖"], ["🎵", "🎵", "🎵"]][S.song ? S.song.tier : 1] || ["🎤", "🎵", "📸"]; });

  /* ---------- 出生：1回で3つ ---------- */
  var birthShown = 0;
  W.showBirthCard = function (upTo) {
    if (upTo === 0) birthShown = 0;
    if (skipping) birthShown = 6;
    birthCard(upTo);
  };
  function birthCard(upTo) {
    var all = upTo >= 6, page = upTo > 3 || (upTo === 3 && birthShown > 3) ? 3 : 0;
    if (skipping && upTo >= 6) page = 0;
    var rows = BIRTH_DEFS.slice(page, page + 3).map(function (d, i) {
      var on = page + i < birthShown, v = S.birth[d.key];
      return '<div class="birth-row' + (on ? "" : " is-off") + '"><b>' + d.name + '</b><em class="' + (on && v >= 85 ? "is-85" : "") + '">' + (on ? v : "？") + "</em><span>" + (on ? birthNote(d.key, v) : "") + "</span></div>";
    }).join("");
    var end = "";
    if (all && birthShown >= 6) end = '<p class="birth-end"><span class="note">この体で人生が始まる。歌唱とダンスは素質をもとにした初期値。ここから育てるのは自分だ。この子の伸び型は「' + (S.growthType === "personal" ? "個人バズ型（個人のバズがグループを引っ張る）" : "グループ牽引型（公式の伸びに個人が引っ張られる）") + "」の気配がする。</span></p>";
    fitSeq = ""; card.className = "card" + (end ? " is-birthend" : "");
    card.innerHTML = '<span class="ev-tag">出生ガチャ</span><h2>' + (birthShown === 0 ? "生まれた。パラメータを1つずつめくろう" : birthShown >= 6 ? "出生ガチャ結果" : "パラメータ開示中…") + "</h2>" + rows + end;
    setText("u-tag", "出生ガチャ"); fit();
  }
  wrap("spinBirth", function (org) {
    return function () {
      if (S.birthIdx >= 6) { setNumMode(false); clearReels(); R.forEach(draw); return org(); }
      var s = S, from = S.birthIdx;
      if (from === 0) rollBirth();
      var defs = BIRTH_DEFS.slice(from, from + 3), prev = btnMain.textContent;
      s.birthIdx = from + defs.length;
      FXBUSY = true; fxSkip = false; s.busy = true; btnMain.textContent = BUSY_LABEL;
      setNumMode(true); clearReels();
      birthCard(from + 1 > 3 ? 4 : from);
      R.forEach(function (r, i) { r.cap.textContent = defs[i].name.replace("親の芸能への理解度", "親の理解度"); draw(r); });
      beep("lever"); buzz(20); tick();
      return roll(defs.map(function (d) { return s.birth[d.key]; }), 1000, {
        onStop: function (i) {
          birthShown = from + i + 1;
          if (s.birth[defs[i].key] >= 85) { beep("upgrade"); R[i].el.classList.add("is-gold"); }
          birthCard(from > 0 ? 4 + i : i + 1);
          st("setLights", birthShown); renderStats();
        }
      }).then(function () {
        R.forEach(function (r, i) { r.el.classList.toggle("is-gold", s.birth[defs[i].key] >= 85); });
        FXBUSY = false; s.busy = false; btnMain.textContent = prev;
        birthCard(s.birthIdx); renderHUD();
        setMain(s.birthIdx < 6 ? "次のパラメータをめくる" : "幼少期へ進む", true); guard(); tick();
      });
    };
  });

  /* ---------- 文 ---------- */
  var cardSeq = 0, readSeq = 0, pickedLabel = "", spun = false, lampClass = "r1", lamps = [], snap = null;
  function unread() { return cardSeq !== readSeq; }
  function takeSnap() { fxTop = 0; if (S) snap = { s: S, fol: S.followers, fans: S.st.fans, st: Object.assign({}, S.st) }; }
  /* 文が出た直後の0.3秒は、勢いの連打で次へ進まない */
  function guard() { var s = S; if (!s || s.busy || ended()) return; s.busy = true; wait(300).then(function () { if (!holding) s.busy = false; else s.busyLater = true; }); }
  var holding = false;

  wrap("showCard", function (org) {
    return function (tag, title, text, deltasHtml) {
      org(tag, title, text, deltasHtml);
      cardSeq++;
      var h2 = card.querySelector("h2"), p = card.querySelector("p");
      if (p) {
        var m = p.innerHTML.search(/<br\s*\/?>\s*<br\s*\/?>/i);
        if (m > 0) p.innerHTML = p.innerHTML.slice(0, m) + '<span class="note">' + p.innerHTML.slice(m).replace(/(<br\s*\/?>\s*){2,}/gi, function (x, y, at) { return at ? "<br>" : x; }) + "</span>";
      }
      card.classList.remove("is-birthend");
      card.classList.toggle("has-picked", !!pickedLabel);
      if (pickedLabel && h2) { var d = D.createElement("div"); d.className = "picked"; d.textContent = "「" + pickedLabel + "」を選んだ"; card.insertBefore(d, h2); }
      pickedLabel = ""; fitSeq = "";
      setText("u-tag", tag);
      stageEl.scrollTop = 0;
      if (!ended()) {
        if (cur === "end" || cur === "result" || cur === "title") { if (!starting) show("play"); }
        guard();
        if (spun) { spun = false; pushLamp(); }
        if (idol() && /炎上|流出|バレ|晒|騒動|事件/.test(title) && !/回避|セーフ|免れ|収束/.test(title)) cutIn("shock");
        sync(); Promise.resolve().then(readMood);
      }
      fit(); requestAnimationFrame(fit);
    };
  });
  wrap("deltaChips", function () {
    return function (list) {
      return list.map(function (d) {
        var rev = /金欠|やらかし|借金/.test(d.name), g = !d.v ? "" : (d.v > 0) !== rev ? "good" : "bad";
        var v = typeof HIDDEN_CHIP_NAMES !== "undefined" && HIDDEN_CHIP_NAMES[d.name] ? (d.v > 0 ? " ↑" : d.v < 0 ? " ↓" : "") : d.v > 0 ? " +" + d.v : d.v < 0 ? " −" + Math.abs(d.v) : " ±0";
        return '<span class="delta ' + g + '">' + d.name + v + "</span>";
      }).join("");
    };
  });
  /* 今回の増減：選ぶ前・回す前との差で書き直す（元の版は、選択の効果の一部を数えていない） */
  function fixFame() {
    if (!S || !snap || snap.s !== S || !O.famePlus || ended()) return;
    var el = $id("fame-plus"), m = el.textContent.match(/業界評価 \+\d+/);
    O.famePlus(snap.fol, snap.fans);
    if (m) el.textContent += (el.textContent ? " ／ " : "") + m[0];
  }
  wrap("famePlus", function (org) { return function (bf, bn) { org(bf, bn); Promise.resolve().then(fixFame); }; });
  function pushLamp() {
    var c = lampClass;
    if (rush()) c = "r4";
    else if (snap && snap.s === S && c === "r1" && idol() && S.followers < snap.fol) c = "r0";
    if (idol() && danger().length && c !== "r3" && c !== "r4") c = "r5";
    lamps.push(c); if (lamps.length > 9) lamps.shift();
    paintRail();
  }
  function paintRail() {
    var h = "";
    for (var i = 0; i < 9; i++) h += '<i class="' + (lamps[i - (9 - lamps.length)] || "re") + '"></i>';
    $id("rail").innerHTML = h + '<i class="now"></i>';
  }

  /* ---------- 上の帯・能力・3つ組 ---------- */
  function danger() {
    var a = [];
    if (!idol()) return a;
    if (S.hid.hp <= 30) a.push([S.hid.hp <= 12 ? 9 : 6, "体力が限界に近い"]);
    if (S.st.mental <= 18) a.push([S.st.mental <= 10 ? 8 : 5, "メンタルが限界に近い"]);
    if (S.st.fans <= 2 && S.agency !== "big") a.push([7, "常連がほとんどいない"]);
    if (S.hid.scandal >= 60) a.push([S.hid.scandal >= 80 ? 8 : 5, "やらかしが溜まっている…"]);
    if (S.ota === 2) a.push([3, "太オタがガチ恋化（監視・疑惑リスク）"]);
    return a.sort(function (x, y) { return y[0] - x[0]; }).map(function (x) { return x[1]; });
  }
  /* 左上の丸：主人公の顔。絵が無ければ、図柄の印 */
  var faces = {}, faceNow = "", mood0 = "normal", fxTop = 0, lastFinals = [];
  function face(name) {
    if (!faces[name]) {
      var o = faces[name] = { ok: false, src: "assets/face/" + name + ".webp" }, im = new Image();
      im.onload = function () { o.ok = true; faceNow = ""; paintFace(); };
      im.src = o.src;
    }
    return faces[name];
  }
  function faceName() { return !S ? "" : S.phase === "birth" ? "baby" : young() ? "child" : mood0; }
  function paintFace() {
    var n = faceName(), o = n ? face(n) : null, key = o && o.ok ? n : "";
    if (key === faceNow) return;
    var was = faceNow; faceNow = key;
    ["u-me", "fk-me"].forEach(function (id) {
      var e = $id(id); e.classList.toggle("has-face", !!key); e.style.backgroundImage = key ? "url(" + o.src + ")" : "";
      if (was) { e.classList.remove("is-pop"); void e.offsetWidth; e.classList.add("is-pop"); }
    });
  }
  function readMood() { /* うれしい＞事件＞減った＞ふつう */
    if (!idol()) return;
    var sn = snap && snap.s === S ? snap : null, df = sn ? S.followers - sn.fol : 0;
    var down = !!sn && (df < 0 || FEEL_DEFS.some(function (d) { return S.st[d.key] < sn.st[d.key]; }));
    mood0 = fxTop >= 3 ? "happy" : lastFinals.indexOf("💀") >= 0 ? "shock" : down ? "cry" : fxTop >= 2 || lampClass === "r3" || lampClass === "r2" ? "happy" : "normal";
    paintFace();
  }
  /* 舞台の名前を、意味の切れ目でだけ折る */
  function bunsetsu(t) { return t.split(" ").map(function (w) { return w.replace(/([・／])/g, "$1\u0001").replace(/(ワンマン|ステージ$)/g, "\u0001$1").split("\u0001").filter(Boolean).map(function (x) { return "<i>" + x + "</i>"; }).join(""); }).join(" "); }
  function placeText() {
    if (idol()) return (S.base ? baseNameOf(S.base) + "｜" : "") + curStageName().replace(/（.*$/, "");
    return { birth: "生まれたばかり", school: "学生時代", entry: "アイドルへの入口", agency: "事務所選び", debut: "デビュー目前" }[S.phase] || "";
  }
  var lastPhase = "", rushBase = 0, starT = {};
  function sync() {
    if (!S) return;
    if (S !== lastS) newLife();
    var y = young(), rs = rush();
    B.dataset.phase = S.phase;
    B.classList.toggle("is-young", y || (!idol() && !ended())); B.classList.toggle("is-rush", rs);
    var k = rs ? 9 : idol() ? 1 : S.phase === "birth" ? 0 : 8;
    ["u-", "fk-"].forEach(function (pre) {
      $id(pre + "me").style.setProperty("--k", k);
      setText(pre + "age", String(S.age));
      var nm = idol() ? S.idolName || "" : ""; setText(pre + "name", nm); $id(pre + "name").classList.toggle("is-long", nm.length > 7);
      setText(pre + "days", idol() ? fmt(S.days) + "日目" : "");
      setText(pre + "place", placeText());
      var w = danger(), t = $id(pre + "warn"), h = w.length ? w[0] + (w.length > 1 ? "<em>ほか" + (w.length - 1) + "</em>" : "") : "";
      if (t.innerHTML !== h) t.innerHTML = h;
      t.parentNode.parentNode.classList.toggle("has-warn", !!w.length);
    });
    /* 左：増減と数字 */
    var df = snap && snap.s === S ? S.followers - snap.fol : 0, dn = snap && snap.s === S ? S.st.fans - snap.fans : 0;
    var fd = $id("u-fold"), ft = idol() && df ? sign(df) : "";
    if (fd.textContent !== ft) { fd.textContent = ft; fd.classList.remove("in"); void fd.offsetWidth; fd.classList.add("in"); }
    fd.classList.toggle("minus", df < 0);
    var nd = $id("u-fansd"); setText("u-fansd", idol() && dn ? sign(dn) : ""); nd.classList.toggle("minus", dn < 0);
    $id("fol-num").classList.toggle("is-long", S.followers >= 1000000);
    if (y) {
      var best = null;
      FEEL_DEFS.forEach(function (d) { if (statShown(d.key) && (!best || S.st[d.key] > S.st[best.key])) best = d; });
      setText("u-top", best ? String(S.st[best.key]) : "–");
      setText("u-flab", best ? best.name + "がいちばん" : "まだ何もない");
    } else setText("u-flab", "個人フォロワー");
    setText("u-crowd", y ? "" : crowdLine(S.st.fans, true));
    /* 右：次の舞台 */
    if (idol()) {
      var a = curStages(), nx = a[S.stageTier + 1], html = "<em>もう上がありません</em>";
      if (nx) {
        var p0 = (a[S.stageTier] && a[S.stageTier].need) || 0, left = Math.max(0, nx.need - S.groupFollowers);
        html = "<em>" + bunsetsu(nx.name.replace(/（.*$/, "")) + "</em>" + (S.pendingStage || !left ? "<span><i>まわすと、</i><i>そこに立つ</i></span>" : "<span>までグループ</span><b" + (left >= 100000 ? ' class="is-long"' : "") + "><small>あと</small>" + fmt(left) + "<small>人</small></b>") + '<i><u style="width:' + Math.max(2, Math.min(100, (S.groupFollowers - p0) / Math.max(1, nx.need - p0) * 100)).toFixed(0) + '%"></u></i>';
      }
      if ($id("u-next").innerHTML !== html) $id("u-next").innerHTML = html;
    }
    /* ラッシュ */
    if (rs) {
      [].forEach.call(D.querySelectorAll(".mq-bars i"), function (e, i) { e.classList.toggle("on", i < S.buzz.left); });
      setText("u-rushsum", "+" + fmt(Math.max(0, S.followers - rushBase)) + "人"); setText("u-rushleft", "残り " + S.buzz.left);
    }
    if (S.phase !== lastPhase) { lastPhase = S.phase; if (!idol()) scene(SCENE_NEXT[S.phase]); if (S.phase === "birth") face("child"); if (S.phase === "agency") { face("normal"); face("happy"); } if (idol()) { face("cry"); face("shock"); } }
    paintFace();
    paintHeat(); mood();
    st("setGroup", idol() ? S.groupFollowers : 0); st("setVenue", idol() ? curLv() : 0); st("setFans", y ? 0 : S.st.fans);
    st("setLights", y ? (S.phase === "birth" ? birthShown : 6) : 6);
    st("setDanger", Math.min(1, danger().length * 0.45));
    if (has(W.GameAudio, "setCrowd")) W.GameAudio.setCrowd(y ? 0 : S.st.fans);
  }
  function statShown(key) {
    if (!S || S.phase !== "birth") return true;
    return { looks: 1, sing: 2, dance: 3, luck: 6, talk: 6, mental: 6 }[key] <= birthShown;
  }
  wrap("renderStats", function (org) {
    return function () {
      if (S !== lastS) newLife();
      org();
      var w = $id("warnings"); if (w.innerHTML.indexOf("⚠") >= 0) w.innerHTML = w.innerHTML.replace(/⚠\s*/g, "");
      FEEL_DEFS.forEach(function (d) {
        var e = $id("stat-" + d.key); if (!e) return;
        var v = S.st[d.key], n = e.querySelector(".s-num"), bd = e.querySelector(".s-delta"), on = statShown(d.key);
        if (bd) bd.remove();
        e.classList.toggle("is-off", !on);
        if (!on) { n.id = ""; n.textContent = "–"; return; }
        e.classList.toggle("is-85", v >= 85);
        var diff = snap && snap.s === S ? v - snap.st[d.key] : 0;
        if (diff && now() < (starT.until || 0)) {
          e.classList.add(diff > 0 ? "chg-up" : "chg-dn");
          var x = D.createElement("span"); x.className = "s-delta"; x.textContent = sign(diff); e.appendChild(x);
        }
      });
      sync();
    };
  });
  wrap("renderHUD", function (org) { return function () { org(); sync(); }; });

  function newLife() {
    lastS = S; mood0 = "normal"; lastFinals = []; lamps = []; snap = null; birthShown = 0; spun = false; pickedLabel = ""; cardSeq = readSeq = 0; spinHeat = -1; tapRes = null; fxq = [];
    lives++; store.set(LIVES_KEY, String(lives));
    paintRail(); clearReels(); setNumMode(false); hideShout(true); closeSheet(true);
    choicesEl.innerHTML = ""; choicesEl.classList.remove("on", "is-lock", "is-done");
    $id("btn-skip").classList.toggle("is-line", lives > 1); resetSkip();
    evbox.classList.remove("is-hide"); B.classList.remove("is-tap", "is-busy", "is-spin");
    if (cur === "title") startShow();
    else show("play");
  }
  function hint() {
    if (lives > 1 || D.querySelector(".hint")) return;
    var h = D.createElement("div"); h.className = "hint"; h.textContent = "ここを押すと、人生が進みます"; $id("console").appendChild(h);
  }

  /* ---------- 演出：1つの出来事で1回だけ、一番強い物を出す ---------- */
  var fxq = [], fxPlan = false, fxNow = Promise.resolve();
  function push(lv, text, o) {
    if (!S || ended()) return;
    fxTop = Math.max(fxTop, lv);
    fxq.push(Object.assign({ lv: lv, text: text || "" }, o || {}));
    if (!fxPlan) { fxPlan = true; Promise.resolve().then(function () { fxPlan = false; flush(); }); }
  }
  function flush() {
    if (!fxq.length) return fxNow;
    var top = fxq.reduce(function (a, b) { return b.lv > a.lv ? b : a; });
    fxq = [];
    if (!ended()) fxNow = runFx(top);
    return fxNow;
  }
  function settle() { return Promise.resolve().then(function () { return flush(); }); }
  /* 演出の字：長さに合わせて2行に折り、枠の幅いっぱいの大きさにする */
  function wide(t) { var n = 0; for (var i = 0; i < t.length; i++) n += /[ -~]/.test(t[i]) ? 0.62 : 1; return n; }
  function splitText(t) {
    t = t.replace(/（[^）]*）/g, "").trim();
    if (wide(t) <= 8) return [t];
    var m = t.match(/^(.{2,}?)(ワンマン.*|出演.*|決定.*)$/) || t.match(/^(.{2,}?)[ 　・](.+)$/);
    if (m && (m[1].length > 1)) return [m[1].trim(), m[2].trim()];
    if (wide(t) <= 11) return [t];
    var h = Math.ceil(t.length / 2); return [t.slice(0, h), t.slice(h)];
  }
  function putText(el, t, cap, min) {
    var a = splitText(t), w = Math.max.apply(null, a.map(wide)), room = phone.clientWidth - 44;
    el.innerHTML = a.map(function () { return "<span></span>"; }).join(""); a.forEach(function (x, i) { el.children[i].textContent = x; });
    el.style.fontSize = Math.max(min, Math.min(cap, Math.floor(room / w))) + "px";
  }
  var shoutT = 0;
  function shout(lv, text, o) {
    o = o || {};
    clearTimeout(shoutT);
    shoutEl.className = "shout on" + (o.gold ? " gold" : ""); shoutEl.dataset.lv = lv;
    var b = D.createElement("b"); shoutEl.innerHTML = ""; shoutEl.appendChild(b);
    if (lv === 1) b.textContent = text; else putText(b, text, { 2: 28, 3: 38, 4: 48, r: 32, h1: 24, h2: 34, h3: 58, h4: 66 }[lv] || 30, 20);
    if (o.ms) shoutT = setTimeout(function () { hideShout(); }, o.ms);
  }
  function whisper(t) { if (!shoutEl.classList.contains("on")) shout(1, t, { ms: 900 }); }
  function hideShout(hard) {
    clearTimeout(shoutT);
    if (!shoutEl.classList.contains("on")) return;
    if (hard) { shoutEl.className = "shout"; return; }
    shoutEl.classList.add("out"); shoutT = setTimeout(function () { shoutEl.className = "shout"; }, 120);
  }
  function flashOv(kind) { var f = $id("flash-ov"); f.className = "flash-ov " + kind; void f.offsetWidth; f.classList.add("on"); if (kind !== "dark") setTimeout(function () { f.classList.remove("on"); }, 500); }
  function isRm() { return RM || (reduced && reduced.matches); }

  function runFx(e) {
    var s = S, lv = e.lv, text = typeof e.text === "function" ? e.text() : e.text;
    if (cur === "title" || cur === "album") return Promise.resolve();
    if (lv <= 2) {
      st("hit", 2);
      if (text) shout(2, text, { gold: e.gold, ms: 1000 });
      confetti(e.cheki ? { cheki: 6 } : { dot: 8 });
      return Promise.resolve();
    }
    FXBUSY = true; fxSkip = false; B.classList.add("is-busy");
    evbox.classList.add("is-hide"); tick();
    var seq = Promise.resolve();
    if (e.kind === "debut" && !isRm()) {
      st("setMood", "blackout"); if (has(W.GameAudio, "duck")) W.GameAudio.duck(700);
      seq = wait(700).then(function () { st("setMood", "live"); st("setFans", S.st.fans); });
    }
    if (e.kind === "rush" && !isRm()) {
      var ns = [];
      NOTIFS.forEach(function (t, i) {
        seq = seq.then(function () {
          if (fxSkip) return null;
          var n = D.createElement("div"); n.className = "notif"; n.textContent = t; n.style.top = (8 + i * 34) + "px"; win.appendChild(n); ns.push(n); beep("stop");
          return fxWait(260);
        });
      });
      seq = seq.then(function () { return fxWait(260); }).then(function () { ns.forEach(function (n) { n.remove(); }); });
    }
    return seq.then(function () {
      if (S !== s || ended()) return null;
      st("hit", lv); if (e.kind === "stage") st("fillHouse", 2400);
      if (e.kind === "debut") cutIn("debut"); else if (e.kind === "stage" && lv >= 6) cutIn("rainbow");
      if (!isRm()) {
        if (lv === 3) knock(); else knock("is-shake");
        flashOv(lv >= 6 ? "rainbow" : lv >= 4 && e.gold ? "gold" : "soft");
        confetti(lv === 3 ? { paper: 12 } : lv === 4 ? { paper: 24 } : lv === 5 ? { paper: 40, tape: 6 } : { paper: 60, tape: 16 });
      }
      if (lv >= 5) {
        mega.className = "mega-cutin on" + (e.gold ? " gold" : ""); mega.dataset.lv = lv;
        putText($id("mega-text"), text, lv >= 6 ? 64 : 56, 26);
        var sub = $id("mega-sub"); sub.className = "mega-sub"; sub.textContent = pickShout(lv, true, S.st.fans);
        noSkip = true;
        return wait(isRm() ? 300 : 1000).then(function () { noSkip = false; return fxWait(lv === 6 ? 1500 : 900); });
      }
      shout(lv, text, { gold: e.gold });
      return fxWait(lv === 4 ? 1300 : 900);
    }).then(function () {
      if (lv >= 5) { mega.classList.add("out"); return wait(120).then(function () { mega.className = "mega-cutin"; }); }
      hideShout(); return wait(120);
    }).then(function () {
      evbox.classList.remove("is-hide"); B.classList.remove("is-busy"); noSkip = false;
      if (S === s) FXBUSY = false;
      card.classList.remove("pop"); void card.offsetWidth; card.classList.add("pop");
      fit(); tick(); sync();
    });
  }
  var noSkip = false;

  /* エンジンの合図 → 段 */
  function grade(text, level) {
    if (upLv) return push(upLv >= 13 ? 6 : 4, text, { kind: "stage", gold: upLv >= 11 });
    if (/デビュー/.test(text)) return push(5, "デビュー！", { kind: "debut" });
    if (/神曲/.test(text)) return push(5, text, { gold: true });
    if (/移籍決定|合格/.test(text)) return push(3, text);
    if (/電撃移籍/.test(text)) return null;
    if (/ラッシュ継続|記録更新/.test(text)) return push(3, text);
    if (/復活/.test(text)) return push(4, text, { gold: true });
    if (/完売/.test(text)) return push(2, text, { cheki: true });
    if (text) push(Math.min(2, level || 2), text);
    return null;
  }
  W.flashyBurst = function (level, text) { if (level >= 2) grade(text || "", level); };
  W.megaCutin = function (text) { grade(text || "", 2); };
  W.megaCutinChain = function () {};
  W.cutin = function (text, sound) {
    if (sound) beep(sound);
    if (/ラッシュ突入/.test(text)) { rushBase = snap && snap.s === S ? snap.fol : S.followers; beep("rushIn"); push(4, "ラッシュ突入！", { kind: "rush", gold: true }); }
    else if (/ラッシュ継続/.test(text)) push(3, "ラッシュ継続！！", { gold: true });
    else if (/ラッシュ終了/.test(text)) { var b = rushBase; push(3, function () { return "ラッシュ合計 +" + fmt(Math.max(0, S.followers - b)) + "人"; }); try { stopRushBgm(); } catch (e) {} }
    else if (/記録更新/.test(text)) push(3, text);
    else if (/完売/.test(text)) push(2, text, { cheki: true });
    else if (text) push(2, text);
  };
  W.safePop = function (text) { beep("safe"); buzz([20, 30, 40]); if (/復活/.test(text || "")) { push(4, "復活！", { gold: true }); } else push(3, text || "セーフ！"); };
  ["spawnParticles", "multiShower", "colorWave", "goldRainbowFlash", "screenShake", "shockRingAt"].forEach(function (n) { if (typeof W[n] === "function") W[n] = function () {}; });

  /* リーチと一発告知：まだ読んでいない文があれば、1回押すまで待つ */
  var tapRes = null, tapFrom = 0;
  function waitTap() { return new Promise(function (r) { tapRes = r; tapFrom = now() + 500; B.classList.add("is-tap"); tick(); }); }
  function beforeBig() {
    var s = S;
    return settle().then(function () { return unread() && cur === "play" && S === s ? waitTap() : null; });
  }
  W.playReach = function (level) {
    var s = S;
    return beforeBig().then(function () {
      if (S !== s) return new Promise(function () {});
      var prev = btnMain.textContent;
      FXBUSY = true; fxSkip = false; btnMain.textContent = BUSY_LABEL; B.classList.add("is-busy", "is-hush"); tick();
      var step = function (t, snd, ms, gold) { return function () { if (!fxSkip) { shout("r", t, { gold: gold }); beep(snd); buzz([30, 40, 30]); } return fxWait(ms); }; };
      var seq = step("リーチ！", "reach", 620)();
      if (level >= 2) seq = seq.then(step("スーパーリーチ！", "reach", 480));
      if (level >= 3) seq = seq.then(function () {
        if (fxSkip || !overCut("hot", "SPリーチ！！", 900)) return step("SPリーチ！！", "evolve", 540, true)();
        beep("evolve"); buzz([30, 40, 30]); return fxWait(860).then(endRain);
      });
      return seq.then(function () { if (!fxSkip) shout("r", "……！"); return fxWait(520); }).then(function () {
        hideShout(true); B.classList.remove("is-busy", "is-hush"); FXBUSY = false; btnMain.textContent = prev; tick();
      });
    });
  };
  W.ippatsuFx = function (dark) {
    var s = S;
    if (dark) {
      FXBUSY = true; fxSkip = false; st("extinguish"); beep("death"); buzz([80, 50, 120]); hideShout(true); flashOv("dark"); tick();
      return wait(560).then(function () { $id("flash-ov").classList.remove("on"); FXBUSY = false; });
    }
    return beforeBig().then(function () {
      if (S !== s) return new Promise(function () {});
      cutIn("rainbow"); beep("ippatsu"); buzz([50, 40, 50, 40, 90]);
      return runFx({ lv: 5, text: "一発告知！！！", gold: true });
    });
  };

  /* 粒：紙吹雪・銀テープ・チェキ・光の粒 */
  var cv = $id("fx-canvas"), cx = cv.getContext("2d"), ps = [], fxRaf = 0, fxPrev = 0;
  function confetti(n) {
    if (isRm()) return;
    var w = phone.clientWidth, h = phone.clientHeight, dpr = Math.min(1.5, W.devicePixelRatio || 1), rnd = Math.random;
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var i;
    for (i = 0; i < (n.paper || 0); i++) ps.push({ k: 0, x: w * rnd(), y: -20 - rnd() * h * 0.35, vx: (rnd() - 0.5) * 60, vy: 170 + rnd() * 170, r: rnd() * 6, vr: (rnd() - 0.5) * 9, c: rnd() < 0.5 ? "#F3ECE2" : "#FF4D97", t: 0, life: 3 });
    for (i = 0; i < (n.tape || 0); i++) { var L = i % 2; ps.push({ k: 1, x: L ? w + 10 : -10, y: h * (0.55 + rnd() * 0.2), vx: (L ? -1 : 1) * (170 + rnd() * 190), vy: -430 - rnd() * 160, l: 120 + rnd() * 60, ph: rnd() * 6, t: 0, life: 2.6 }); }
    for (i = 0; i < (n.cheki || 0); i++) ps.push({ k: 2, x: w * (0.1 + rnd() * 0.8), y: -30 - rnd() * 60, vx: (rnd() - 0.5) * 40, vy: 130 + rnd() * 90, r: (rnd() - 0.5) * 0.8, vr: (rnd() - 0.5) * 1.6, t: 0, life: 3 });
    for (i = 0; i < (n.dot || 0); i++) ps.push({ k: 3, x: w * (0.1 + rnd() * 0.8), y: h * 0.4, vx: (rnd() - 0.5) * 40, vy: -70 - rnd() * 90, t: 0, life: 1 + rnd() * 0.5 });
    if (!fxRaf) { fxPrev = now(); fxRaf = requestAnimationFrame(fxFrame); }
  }
  function fxFrame(t0) {
    var t = now(), dt = Math.min(0.05, (t - fxPrev) / 1000), w = phone.clientWidth, h = phone.clientHeight;
    fxPrev = t; cx.clearRect(0, 0, w, h);
    ps = ps.filter(function (p) { p.t += dt; return p.t < p.life && p.y < h + 40; });
    ps.forEach(function (p) {
      p.x += p.vx * dt; p.y += p.vy * dt;
      cx.globalAlpha = Math.min(1, (p.life - p.t) * 2.5);
      if (p.k === 0) { p.r += p.vr * dt; cx.save(); cx.translate(p.x + Math.sin(p.t * 4 + p.vr) * 8, p.y); cx.rotate(p.r); cx.scale(1, Math.cos(p.t * 7 + p.vr)); cx.fillStyle = p.c; cx.fillRect(-3, -5, 6, 10); cx.restore(); }
      else if (p.k === 1) {
        p.vy += 520 * dt; cx.lineWidth = 3.5; cx.lineCap = "butt";
        var n = 26, X = [], Y = [];
        for (var q = 0; q <= n; q++) { var f = q / n; X.push(p.x - p.vx * 0.0026 * p.l * f); Y.push(p.y + p.l * f * 0.7 + Math.sin(p.ph + f * 9 + p.t * 6) * (3 + 7 * f)); }
        for (q = 0; q < n; q++) { var sh = Math.cos(p.ph + q * 0.8 + p.t * 9); cx.strokeStyle = sh > 0.55 ? "#ffffff" : sh > -0.2 ? "#c6ccd6" : "#7d8490"; cx.beginPath(); cx.moveTo(X[q], Y[q]); cx.lineTo(X[q + 1], Y[q + 1]); cx.stroke(); }
      } else if (p.k === 2) { p.r += p.vr * dt; cx.save(); cx.translate(p.x, p.y); cx.rotate(p.r); cx.fillStyle = "#F3ECE2"; cx.fillRect(-11, -14, 22, 28); cx.fillStyle = "#3A2F3B"; cx.fillRect(-8.5, -11, 17, 17); cx.restore(); }
      else { cx.fillStyle = "#FFE3D0"; cx.fillRect(p.x - 1.5, p.y - 1.5, 3, 3); }
    });
    cx.globalAlpha = 1;
    /* 文・数字・ボタンの上には降らせない（客席の窓の中と、枠の外だけ） */
    (cur === "play" ? [$id("hud"), $id("marquee"), evbox, $id("stats"), $id("console")] : cur === "fork" ? [D.querySelector(".fk-top"), D.querySelector(".fk-panel")] : []).forEach(function (e) { var r = e.getBoundingClientRect(), o = phone.getBoundingClientRect(); cx.clearRect(r.left - o.left, r.top - o.top, r.width, r.height); });
    fxRaf = ps.length ? requestAnimationFrame(fxFrame) : 0;
  }

  /* ---------- 選択肢 ---------- */
  var lockUntil = 0, picking = false, passBtn = null, forkSeq = 0;
  wrap("showChoices", function (org) {
    return function (list) {
      org(list);
      var s = S, id = ++forkSeq, fresh = cur !== "fork";
      choicesEl.dataset.n = list.length; choicesEl.classList.remove("is-done"); choicesEl.classList.add("is-lock");
      s.busy = true; holding = true;
      settle().then(function () { return fresh && cur === "play" ? wait(isRm() ? 60 : 420) : null; }).then(function () {
        if (S !== s || id !== forkSeq) return null;
        closeSheet(true); show("fork"); stageEl.scrollTop = 0; readSeq = cardSeq; fit(); forkArt();
        return wait(600);
      }).then(function () {
        if (S !== s || id !== forkSeq) return;
        choicesEl.classList.remove("is-lock"); holding = false; s.busy = false; FXBUSY = false;
      });
    };
  });
  function pickChoice(b) {
    var s = S, id = forkSeq, lab = (b.firstChild && b.firstChild.nodeType === 3 ? b.firstChild.nodeValue : b.textContent).trim();
    if (/^卒業を決める/.test(lab) && !b.classList.contains("is-ask")) {
      var keep = b.innerHTML;
      b.classList.add("is-ask"); b.innerHTML = "もう一度押すと、卒業します";
      b._lab = lab; b._keep = keep; beep("warn");
      setTimeout(function () { if (b.isConnected && !picking) { b.classList.remove("is-ask"); b.innerHTML = keep; } }, 2500);
      return;
    }
    if (b._lab) lab = b._lab;
    picking = true; s.busy = true; b.classList.add("is-pick"); choicesEl.classList.add("is-done"); beep("lever"); buzz(15);
    wait(isRm() ? 60 : 350).then(function () {
      picking = false;
      if (S !== s || id !== forkSeq || !b.isConnected) return;
      s.busy = false; FXBUSY = false; pickedLabel = lab; takeSnap(); readSeq = cardSeq;
      starT.until = now() + 1800 + 300;
      passBtn = b; b.click(); passBtn = null;
      choicesEl.classList.remove("is-done"); Promise.resolve().then(fixFame);
      if (S === s && !ended() && !S.pendingChoice && cur === "fork") show("play");
    });
  }

  /* ---------- 押す ---------- */
  function idleNow() { return !FXBUSY && !(S && S.busy) && !skipping; }
  var lastTouch = now();
  W.UI = { lastTapAt: 0 };
  ["pointerup", "touchend", "click", "keyup"].forEach(function (n) {
    D.addEventListener(n, function () { W.UI.lastTapAt = now(); lastTouch = now(); B.classList.remove("is-idle"); }, { capture: true, passive: true });
  });
  var spinEl = $id("spin");
  btnMain.addEventListener("pointerdown", function () { spinEl.classList.add("is-press"); });
  ["pointerup", "pointercancel", "pointerleave"].forEach(function (n) { btnMain.addEventListener(n, function () { spinEl.classList.remove("is-press"); }); });

  function eat(e) { e.stopImmediatePropagation(); e.preventDefault(); }
  D.addEventListener("click", function (e) {
    var t = e.target; if (!t || !t.closest) return;
    if (starting) { if (S === lastS && e.isTrusted) { eat(e); if (lives > 1) startDone(); } return; }
    var c = t.closest("#choices .btn-choice");
    if (c) {
      if (passBtn === c) return;
      eat(e);
      if (!picking && !choicesEl.classList.contains("is-lock")) pickChoice(c);
      return;
    }
    if (t.closest("#btn-main")) {
      if (!S || ended()) return;
      if (starting || cur === "fork" || $id("stamp-ov").classList.contains("on")) { eat(e); return; }
      if (tapRes) {
        eat(e);
        if (now() < tapFrom) return;
        var r = tapRes; tapRes = null; B.classList.remove("is-tap"); readSeq = cardSeq; tick(); r(); return;
      }
      if (FXBUSY) { if (noSkip || skipping) eat(e); return; }
      if (skipping) { eat(e); return; } /* スキップの途中に押すと、スキップの旗が戻らなくなる */
      if (S.busy || S.pendingChoice) return;
      var hn = D.querySelector(".hint"); if (hn) hn.remove();
      takeSnap(); readSeq = cardSeq; pickedLabel = ""; starT.until = now() + 4500; hideShout(true); resetSkip();
      return;
    }
    if (t.closest("#btn-skip")) {
      var sk = $id("btn-skip");
      if (!S || S.busy || FXBUSY || skipping) return;
      if (!sk.classList.contains("is-ask")) {
        eat(e); sk.classList.add("is-ask"); sk.innerHTML = "もう一度で飛ばす<br>事務所も<br>流れで決まります"; beep("stop");
        clearTimeout(sk._t); sk._t = setTimeout(resetSkip, 2500);
      } else { resetSkip(); takeSnap(); setNumMode(false); }
      return;
    }
  }, true);
  function resetSkip() { var sk = $id("btn-skip"); clearTimeout(sk._t); sk.classList.remove("is-ask"); sk.innerHTML = "デビューまで<br>スキップ"; }

  D.addEventListener("click", function (e) {
    var t = e.target; if (!t || !t.closest) return;
    var b;
    if (t.closest("[data-close]")) { closeSheet(); return; }
    if (t.closest("[data-album]")) { closeSheet(true); W.showZukan(); return; }
    if ((b = t.closest("[data-sheet]"))) { openSheet(b.dataset.sheet); return; }
    if (t.closest("#btn-last")) { if (W.ResultShow && W.ResultShow.openLast()) show("result"); return; }
    if (t.closest("#btn-biz")) { if (W.Biz && W.Biz.open) W.Biz.open(); return; }
    if (t.closest("#btn-start")) { if (!starting) startGame(); return; }
    if (t.closest("#btn-quit")) { quit(); }
  });
  function quit() {
    closeSheet(); tapRes = null; B.classList.remove("is-tap");
    var t0 = now();
    (function go() {
      if (!S || ended() || cur === "fork" || idleNow() || now() - t0 > 6000) {
        forkSeq++; picking = false; holding = false; FXBUSY = false; choicesEl.innerHTML = ""; choicesEl.classList.remove("on"); btnMain.classList.remove("hidden");
        startGame(); show("play");
      } else wait(80).then(go);
    })();
  }

  /* 「まわす」の字・休み・結末への保険 */
  var endSeen = 0;
  function tick() {
    var t = tapRes ? "つぎへ" : FXBUSY || skipping || B.classList.contains("is-spin") ? "飛ばす" : "まわす";
    setText("u-spin", t);
    B.classList.toggle("is-busy", (FXBUSY || skipping) && !tapRes);
    var al = btnMain.textContent; if (btnMain.getAttribute("aria-label") !== al) btnMain.setAttribute("aria-label", al);
    if (cur === "play" && !FXBUSY && now() - lastTouch > 3000) B.classList.add("is-idle");
    if (ended()) {
      if (!endSeen) endSeen = now();
      if (now() - endSeen > 900 && (cur === "play" || cur === "fork")) { /* result.js が無い時 */
        $id("scr-result").appendChild($id("screen-result")); $id("scr-result").appendChild($id("result-actions")); show("result");
      }
    } else endSeen = 0;
    var mt = $id("btn-mute"), off = has(W.GameAudio, "isMuted") ? W.GameAudio.isMuted() : /OFF|オフ/.test(mt.textContent);
    mt.classList.toggle("is-off", off); if (mt.dataset.off !== String(off)) { mt.dataset.off = off; mt.setAttribute("aria-label", off ? "音を出す" : "音を消す"); }
    var bz = $id("btn-biz"); if (bz.hidden === !!(W.Biz && W.Biz.open)) bz.hidden = !(W.Biz && W.Biz.open);
  }
  setInterval(tick, 120);

  /* ---------- シート ---------- */
  var sheets = $id("sheets"), sheetId = "", sheetT = 0;
  function openSheet(id) {
    var el = $id("sheet-" + id); if (!el) return;
    clearTimeout(sheetT);
    [].forEach.call(sheets.querySelectorAll(".sheet"), function (x) { x.hidden = x !== el; });
    sheetId = id; fillSheet(id);
    var was = !sheets.hidden && sheets.classList.contains("on");
    sheets.hidden = false; sheetId = id; B.classList.add("is-sheet"); st("setPaused", true);
    var bd = el.querySelector(".sheet-b"); if (bd) bd.scrollTop = 0;
    if (was) return;
    void el.offsetWidth; sheets.classList.add("on");
    var x = el.querySelector(".btn-x"); if (x) try { x.focus({ preventScroll: true }); } catch (e) {}
  }
  function closeSheet(hard) {
    if (sheets.hidden) return;
    sheets.classList.remove("on"); B.classList.remove("is-sheet"); sheetId = ""; st("setPaused", false);
    clearTimeout(sheetT);
    if (hard) sheets.hidden = true; else sheetT = setTimeout(function () { sheets.hidden = true; }, 230);
  }
  D.addEventListener("keydown", function (e) { if (e.key === "Escape") { if (!sheets.hidden) closeSheet(); else if (cur === "album") W.hideZukan(); } });
  (function swipe() {
    var y0 = null, el = null;
    sheets.addEventListener("pointerdown", function (e) { var h = e.target.closest(".sheet > header"); if (h && !e.target.closest("button")) { y0 = e.clientY; el = h.parentNode; } });
    D.addEventListener("pointermove", function (e) { if (y0 !== null) el.style.transform = "translateY(" + Math.max(0, e.clientY - y0) + "px)"; });
    D.addEventListener("pointerup", function (e) { if (y0 === null) return; var d = e.clientY - y0; el.style.transform = ""; y0 = null; if (d > 70) closeSheet(); });
  })();
  function fact(dt, dd) { return "<div><dt>" + dt + "</dt><dd>" + dd + "</dd></div>"; }
  function fillSheet(id) {
    var play = !!S && !ended() && (cur === "play" || cur === "fork");
    if (id === "menu") [].forEach.call(sheets.querySelectorAll("[data-need]"), function (x) { x.hidden = x.dataset.need === "idol" ? !(play && idol()) : !play; });
    if (id === "status" && S) {
      var box = $id("u-facts");
      if (!box) { box = D.createElement("dl"); box.id = "u-facts"; box.className = "facts"; $id("warnings").after(box); }
      box.innerHTML = (idol() ? "" : fact("いまの場所", placeText())) + (idol() && S.idolName ? fact("芸名", S.idolName) : "") + (idol() ? fact("称号", fameRank(false)) + fact("活動回数", S.idolSpins + "回") + (S.transfers ? fact("転生（移籍）", S.transfers + "回") : "") : "");
      D.querySelector(".st-idol").hidden = !idol();
      [].forEach.call(D.querySelectorAll(".st-idol .facts > div"), function (x) { x.hidden = !x.lastElementChild.textContent.trim(); });
    }
    if (id === "abil" && S) $id("u-abil").innerHTML = FEEL_DEFS.map(function (d) {
      var v = S.st[d.key], on = statShown(d.key), b = abilityBandInfo(v);
      return '<div class="ab' + (on && v >= 85 ? " is-85" : "") + '"><b>' + d.name + '</b><div><div class="ab-bar"><u style="width:' + (on ? v : 0) + '%"></u></div><p>' + (on ? b.label + (b.max ? "" : "　あと" + b.gap + "点で" + b.nextLabel) : "まだ引いていない") + "</p></div><em>" + (on ? v : "–") + "</em></div>";
    }).join("");
    if (id === "income" && S && S.income && typeof incomePanelHtml === "function" && (S.income.yen > 0 || S.income.chekiTotal > 0)) {
      $id("u-income").innerHTML = incomePanelHtml();
      var n = $id("u-income").querySelector(".income-total"); if (n) { n.removeAttribute("id"); n.textContent = fmt(S.income.yen || 0); }
    }
    if (id === "rank") loadRank();
  }
  function loadRank() {
    var w = $id("title-ranking-wrap"), msg = $id("rank-msg"), t0 = now();
    w.classList.add("hidden"); msg.hidden = false; msg.textContent = "順位を集計中…";
    if (typeof fetchRanking !== "function") { msg.textContent = "ランキングを読み込めませんでした。ゲームはこのまま遊べます。"; return; }
    fetchRanking("title-ranking-wrap", "title-ranking-list", "title-ranking-week");
    (function poll() {
      if (sheetId !== "rank") return;
      if (!w.classList.contains("hidden")) { msg.hidden = true; return; }
      if (now() - t0 > 7000) { msg.textContent = "ランキングを読み込めませんでした。ゲームはこのまま遊べます。"; return; }
      wait(250).then(poll);
    })();
  }
  var toastT = 0;
  function toast(text) { var t = $id("toast"); t.textContent = text; t.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove("on"); }, 2600); }

  /* ---------- 図鑑 ---------- */
  var GROUPS = [
    ["life", "人生終了", ["トラックに轢かれて人生終了", "餅を詰まらせて人生終了", "川で流されて人生終了", "自転車事故で人生終了", "過労で倒れて、そのまま"]],
    ["fire", "クビ", ["繋がりバレで解雇", "メンエスバイトが客にバレて解雇", "裏垢が特定され晒し炎上で解雇", "チェキ列ゼロが続きリストラ"]],
    ["end", "解散・休止", ["運営が金を持って夜逃げ・解散", "メンバー連帯解散", "事務所倒産で活動終了", "病んで活動休止→フェードアウト"]],
    ["grad", "卒業", ["卒業を決断", "やりたいことが見つかって卒業", "卒業後、プロデューサーとして成功", "水揚げで結婚・卒業"]],
    ["legend", "伝説", ["ファン1人のまま伝説化", "有名グループへ移籍", "ソロでバズって武道館へ"]]
  ];
  function gotCount() { return ENDING_CATALOG.filter(function (n) { return careerData && careerData.endings && careerData.endings[n]; }).length; }
  W.showZukan = function () {
    renderZukan();
    var n = gotCount(), all = ENDING_CATALOG.length, done = {};
    $id("al-sum").innerHTML = "<b>" + n + "</b><small>／" + all + "</small><p>" + (n === 0 ? "まだ0個。とりあえず1回、生きてみましょう。" : n >= all ? "全20種を制覇。もう怖いものはない。" : "あと" + (all - n) + "個") + "</p>";
    $id("al-groups").innerHTML = GROUPS.map(function (g) {
      var got = g[2].filter(function (x) { return careerData.endings[x]; }).length;
      return '<div class="al-g" data-g="' + g[0] + '"><h3>' + g[1] + "<span>" + got + "／" + g[2].length + '</span></h3><div class="al-list">' + g[2].map(function (x) {
        var ok = !!careerData.endings[x];
        return '<div class="al-i' + (ok ? " is-got" : "") + '"><b>' + (ok ? x : "？？？？？") + "</b><span>排出率 " + endingRateText(x) + "</span></div>";
      }).join("") + "</div></div>";
    }).join("");
    if (cur !== "album") back = cur;
    D.querySelector(".al-body").scrollTop = 0; show("album");
  };
  W.hideZukan = function () { show(back && back !== "album" ? back : "title"); };

  /* ---------- タイトル ---------- */
  function fillTitle() {
    var b = 0; try { b = loadBestFol(); } catch (e) {}
    var last = !!(W.ResultShow && W.ResultShow.hasLast && W.ResultShow.hasLast());
    $id("tt-best").innerHTML = (b > 0 ? "<span>自己ベスト <b>" + fmt(b) + "</b>人</span>" : "") + (last ? '<button class="lnk" id="btn-last" type="button">前回の結果を見る</button>' : "");
    setText("tt-life", (lives + 1) + "回目の人生"); setText("tt-zukan", gotCount() + "／" + ENDING_CATALOG.length);
  }
  /* 3つの窓：武道館（冠）／解雇（ドクロ）／夜逃げ（トラック）。絵が届いた窓から、次に回る時に絵へ変わる */
  var TW = [].slice.call(D.querySelectorAll(".tw")), TWK = [9, 6, 5], TWI = ["budokan", "fired", "yonige"].map(function (n) {
    var o = { ok: false, src: "assets/title/" + n + ".webp" }, im = new Image(); im.onload = function () { o.ok = true; }; im.src = o.src; return o;
  });
  TW.forEach(function (w, i) {
    var strip = w.querySelector(".tw-strip");
    [0, 1, 2, 0].forEach(function (d) { var f = D.createElement("div"), k = (i + d) % 3; f.className = "tw-face"; f.dataset.i = k; f.style.setProperty("--k", TWK[k]); strip.appendChild(f); });
  });
  function dress() {
    [].forEach.call(D.querySelectorAll(".tw-face:not(.has-img)"), function (f) {
      var o = TWI[+f.dataset.i]; if (o.ok) { f.classList.add("has-img"); f.style.backgroundImage = "url(" + o.src + ")"; }
    });
  }
  function twStop(i) {
    var w = TW[i], r = w.querySelector(".tw-reel");
    dress(); r.classList.remove("is-spin", "is-pass"); r.classList.add("is-stop"); w.classList.remove("is-wait");
    setTimeout(function () { r.classList.remove("is-stop"); }, 360);
  }
  function rollTitle() {
    if (isRm()) { dress(); setTimeout(dress, 1500); return; }
    TW.forEach(function (w) { w.classList.add("is-wait"); w.querySelector(".tw-reel").classList.add("is-spin"); });
    var go = function (ms, fn) { setTimeout(function () { if (cur === "title" && !starting) fn(); }, ms); };
    go(700, function () { twStop(0); TW[0].classList.add("is-hit"); setTimeout(function () { TW[0].classList.remove("is-hit"); }, 300); });
    go(1100, function () { twStop(1); TW[1].classList.add("is-white"); $id("tt-win").classList.add("is-knock"); setTimeout(function () { TW[1].classList.remove("is-white"); $id("tt-win").classList.remove("is-knock"); }, 120); });
    go(1700, function () { twStop(2); TW[2].classList.add("is-dark"); setTimeout(function () { TW[2].classList.remove("is-dark"); TW[2].classList.add("is-dusk"); }, 300); });
  }
  var idleN = 0, idleT = 0;
  function idleTitle() {
    clearTimeout(idleT);
    if (isRm()) return;
    idleT = setTimeout(function () {
      if (cur !== "title" || starting) return;
      if (!D.hidden && sheets.hidden) {
        var r = TW[idleN++ % 3].querySelector(".tw-reel");
        if (!r.classList.contains("is-spin")) { dress(); r.classList.add("is-pass"); setTimeout(function () { r.classList.remove("is-pass"); }, 920); }
      }
      idleTitle();
    }, 4500);
  }
  /* 人生スタート：窓が回る → 骨白の面 → 縮んで、遊ぶ画面のリールの位置へ。2回目からは、押せばすぐ次へ */
  var startNo = 0;
  function startShow() {
    var no = ++startNo;
    starting = true; B.classList.add("is-start"); st("setMood", "youth"); st("setLights", 0);
    var rs = TW.map(function (w) { w.classList.remove("is-wait", "is-dusk", "is-dark"); return w.querySelector(".tw-reel"); });
    if (isRm()) { wait(200).then(function () { if (no === startNo) startDone(); }); return; }
    rs.forEach(function (r) { r.classList.remove("is-pass", "is-stop"); r.classList.add("is-spin"); });
    wait(450).then(function () {
      if (no !== startNo || !starting) return null;
      B.classList.add("is-morph"); setNumMode(false);
      rs.forEach(function (r, i) {
        var a = r.getBoundingClientRect(), b = R[i].el.getBoundingClientRect();
        r.style.transform = "translate(" + (b.left - a.left).toFixed(1) + "px," + (b.top - a.top).toFixed(1) + "px) scale(" + (b.width / a.width).toFixed(4) + "," + (b.height / a.height).toFixed(4) + ")";
      });
      return wait(310);
    }).then(function () { if (no === startNo && starting) startDone(); });
  }
  function startDone() {
    startNo++; starting = false; show("play"); hint();
    wait(220).then(function () {
      B.classList.remove("is-start", "is-morph");
      TW.forEach(function (w) { var r = w.querySelector(".tw-reel"); r.classList.remove("is-spin"); r.style.transform = ""; });
    });
  }

  /* ---------- 芸名（空ならエンジンのおまかせ） ---------- */
  var NAME_KEY = "chika_idol_name_v1", nameEl = $id("in-name"), myName = cleanName(store.get(NAME_KEY));
  /* エンジンは芸名を innerHTML に入れるので、記号・改行・見えない字を落とす */
  function cleanName(v) { return Array.from(String(v || "").replace(/[<>&"'`\\\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, "").trim()).slice(0, 10).join("").trim(); }
  function keepName() { myName = cleanName(nameEl.value); store.set(NAME_KEY, myName); }
  wrap("startGame", function (org) { return function () { var r; if (cur === "title") keepName(); nameEl.blur(); endTyping(); r = org.apply(this, arguments); if (S && myName && !S.idolName) S.idolName = myName; return r; }; });
  nameEl.value = myName;
  nameEl.addEventListener("input", function (e) { if (!e.isComposing) { var v = cleanName(nameEl.value); if (nameEl.value.trim() !== v) nameEl.value = v; } keepName(); });
  nameEl.addEventListener("compositionend", function () { var v = cleanName(nameEl.value); if (nameEl.value.trim() !== v) nameEl.value = v; keepName(); });
  nameEl.addEventListener("keydown", function (e) { if (e.key === "Enter" && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); if (!starting && cur === "title") startGame(); } });
  var vv = W.visualViewport, typeT = 0;
  function keyboard() { if (B.classList.contains("is-typing")) B.style.setProperty("--kb", (vv ? Math.max(0, Math.round(phone.getBoundingClientRect().bottom - vv.height - vv.offsetTop)) : 0) + "px"); }
  function endTyping() { clearTimeout(typeT); B.classList.remove("is-typing"); W.scrollTo(0, 0); }
  if (vv) { vv.addEventListener("resize", keyboard); vv.addEventListener("scroll", keyboard); }
  nameEl.addEventListener("focus", function () { clearTimeout(typeT); B.classList.add("is-typing"); keyboard(); });
  nameEl.addEventListener("blur", function () { nameEl.value = myName; clearTimeout(typeT); typeT = setTimeout(endTyping, 250); }); /* すぐ戻すと、押した「人生スタート」が逃げる */

  /* ---------- 外に出す物 ---------- */
  Object.assign(W.UI, { show: show, current: function () { return cur; }, openSheet: openSheet, closeSheet: closeSheet, toast: toast, settle: settle, unread: unread });

  var moreQ = D.createElement("span"); moreQ.className = "ev-more"; moreQ.textContent = "▼"; moreQ.setAttribute("aria-hidden", "true"); fkq.appendChild(moreQ);
  st("init", $id("crowd"), { frame: phone });
  W.addEventListener("load", function () { if (cur === "title") fillTitle(); });
  resetSkip(); paintRail(); fillTitle(); rollTitle(); show("title"); tick();
})();
