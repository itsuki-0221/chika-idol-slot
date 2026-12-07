
    "use strict";
    /* ================= helpers ================= */
    var $ = function (id) { return document.getElementById(id); };
    function rnd(n) { return Math.floor(Math.random() * n); }
    function rr(a, b) { return a + rnd(b - a + 1); }
    function pick(arr) { return arr[rnd(arr.length)]; }
    function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
    var RM = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    /* ================= sound (Web Audio synth) ================= */
    var AC = null;
    var muted = false;
    function ac() {
      if (!AC) {
        try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; }
      }
      if (AC && AC.state === "suspended") { AC.resume(); }
      return AC;
    }
    function tone(freq, dur, type, vol, delay, slideTo) {
      var c = ac(); if (!c) return;
      var t0 = c.currentTime + (delay || 0);
      var o = c.createOscillator(), g = c.createGain();
      o.type = type || "square";
      o.frequency.setValueAtTime(freq, t0);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
      g.gain.setValueAtTime(vol || 0.12, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      o.connect(g); g.connect(c.destination);
      o.start(t0); o.stop(t0 + dur + 0.02);
    }
    /* ラッシュ中BGMレイヤー：短いアルペジオを繰り返す（ミュート連動・同時発火は1つだけ） */
    var rushBgmTimer = null, rushBgmStep = 0;
    var RUSH_NOTES = [523, 659, 784, 1046, 784, 659, 880, 1174];
    function startRushBgm() {
      if (rushBgmTimer || RM) return;
      rushBgmStep = 0;
      rushBgmTimer = setInterval(function () {
        if (muted || !document.body.classList.contains("st-on")) return;
        var f = RUSH_NOTES[rushBgmStep % RUSH_NOTES.length];
        tone(f, 0.14, "triangle", 0.055, 0);
        if (rushBgmStep % 4 === 0) tone(f / 2, 0.22, "sine", 0.05, 0);
        rushBgmStep++;
      }, 210);
    }
    function stopRushBgm() { if (rushBgmTimer) { clearInterval(rushBgmTimer); rushBgmTimer = null; } }
    function sfx(name) {
      if (muted) return;
      if (!ac()) return;
      switch (name) {
        case "lever":   tone(160, 0.09, "square", 0.14, 0, 60); tone(90, 0.07, "square", 0.1, 0.05); break;
        case "stop":    tone(210, 0.06, "square", 0.16); tone(120, 0.05, "square", 0.1, 0.01); tone(840, 0.05, "sine", 0.07, 0.02); break;
        case "upgrade": tone(660, 0.09, "sine", 0.16); tone(880, 0.09, "sine", 0.16, 0.08); tone(1320, 0.14, "sine", 0.18, 0.16); break;
        case "evolve":  tone(440, 0.1, "square", 0.14); tone(587, 0.1, "square", 0.15, 0.09); tone(880, 0.12, "square", 0.16, 0.18); tone(1174, 0.2, "sine", 0.18, 0.27); tone(1568, 0.24, "sine", 0.14, 0.27); break;
        case "jackpot": tone(523, 0.11, "triangle", 0.2); tone(659, 0.11, "triangle", 0.2, 0.09); tone(784, 0.11, "triangle", 0.2, 0.18); tone(1046, 0.14, "triangle", 0.22, 0.27); tone(1318, 0.14, "sine", 0.18, 0.36); tone(1568, 0.32, "sine", 0.2, 0.45); tone(784, 0.3, "triangle", 0.1, 0.45); break;
        case "rushIn":  tone(196, 0.3, "sawtooth", 0.16, 0, 784); tone(523, 0.12, "triangle", 0.18, 0.28); tone(659, 0.12, "triangle", 0.18, 0.38); tone(784, 0.12, "triangle", 0.18, 0.48); tone(1046, 0.34, "triangle", 0.2, 0.58); break;
        case "fanfare": tone(523, 0.13, "triangle", 0.2); tone(659, 0.13, "triangle", 0.2, 0.11); tone(784, 0.13, "triangle", 0.2, 0.22); tone(1046, 0.3, "triangle", 0.22, 0.33); tone(1318, 0.22, "sine", 0.12, 0.33); break;
        case "warn":    tone(140, 0.16, "sawtooth", 0.16); tone(140, 0.16, "sawtooth", 0.16, 0.2); break;
        case "reach":   tone(98, 0.12, "square", 0.2); tone(98, 0.12, "square", 0.2, 0.16); tone(147, 0.14, "square", 0.2, 0.32); break;
        case "safe":    tone(880, 0.1, "sine", 0.18); tone(1174, 0.18, "sine", 0.18, 0.09); break;
        case "ippatsu": tone(200, 0.45, "sawtooth", 0.2, 0, 1600); tone(523, 0.4, "triangle", 0.18, 0.3); tone(784, 0.4, "triangle", 0.18, 0.3); tone(1046, 0.5, "triangle", 0.2, 0.3); tone(1568, 0.42, "sine", 0.14, 0.32); break;
        case "death":   tone(392, 0.7, "sawtooth", 0.18, 0, 49); tone(196, 0.8, "triangle", 0.16, 0.1, 40); break;
        case "giji":    tone(440, 0.08, "square", 0.14); tone(440, 0.08, "square", 0.14, 0.12); tone(587, 0.12, "square", 0.16, 0.24); break;
        case "ring":    tone(1568, 0.09, "sine", 0.1); tone(2093, 0.12, "sine", 0.08, 0.05); break;
      }
    }
    function vib(p) {
      if (muted) return;
      if (navigator.vibrate) { try { navigator.vibrate(p); } catch (e) {} }
    }
    $("btn-mute").addEventListener("click", function () {
      muted = !muted;
      $("btn-mute").textContent = muted ? "音 OFF" : "音 ON";
      if (!muted) sfx("safe");
    });

    /* ================= FX engine (skippable) ================= */
    var FXBUSY = false;
    var fxSkip = false;
    function fxWait(ms) {
      if (RM) ms = Math.min(ms, 60);
      return new Promise(function (resolve) {
        var start = Date.now();
        (function tick() {
          if (fxSkip || Date.now() - start >= ms) { resolve(); return; }
          setTimeout(tick, 40);
        })();
      });
    }
    function skipFx() { fxSkip = true; try { var m = $("mega-cutin"); if (m) m.classList.remove("on"); var w = $("wave-ov"); if (w) w.classList.remove("on"); var f = $("flash-ov"); if (f) f.classList.remove("on"); document.querySelectorAll(".shock-ring").forEach(function (r) { r.remove(); }); } catch (e) {} }

    var SYMBOLS = ["⭐", "🎤", "📸", "🔥", "💖", "🚚", "💀", "🎂", "🎵", "👑"];
    var HEAT_NAMES = ["通常", "青", "緑", "赤", "金", "虹"];
    function renderHold(heat, blink) {
      var b = $("hold-ball");
      b.className = "hold-ball h" + heat + (blink ? " blink" : "");
      $("hold-name").textContent = HEAT_NAMES[heat] + (heat >= 5 ? "（確定級）" : heat >= 3 ? "（熱い）" : "");
    }
    function drawNextHeat() {
      var r = Math.random();
      if (r < 0.30) return 0;
      if (r < 0.54) return 1;
      if (r < 0.72) return 2;
      if (r < 0.86) return 3;
      if (r < 0.95) return 4;
      return 5;
    }
    /* 熱さ抽選：結果が良いほど熱くなりやすいが、裏切りも混ぜる */
    function drawHeat(rank, yokokuHeat) {
      if (Math.random() < 0.12) return rr(0, 5); // 完全な裏切り枠
      var base = Math.round((rank + yokokuHeat) / 2);
      return clamp(base + pick([-1, 0, 0, 1]), 0, 5);
    }
    function finalsFor(rank, death) {
      if (death) return ["🚚", "💀", "🚚"];
      if (rank <= 0) return ["💀", "🔥", "💀"];
      if (rank === 1) return [pick(["💀", "🔥"]), "🎤", "📸"];
      if (rank === 2) return [pick(["🎤", "📸", "🎂"]), pick(["🎵", "💖", "📸"]), pick(["🎤", "🎂", "🔥"])];
      if (rank === 3) { var s = pick(["🎤", "📸", "⭐"]); return [s, s, pick(["🎂", "🎵", "💖"])]; }
      return ["⭐", "⭐", "⭐"];
    }
    function spinReelsOnce(finals, totalMs) {
      return new Promise(function (resolve) {
        var reels = [$("reel0"), $("reel1"), $("reel2")];
        var stopAt = [totalMs * 0.38, totalMs * 0.68, totalMs];
        var stopped = [false, false, false];
        var start = Date.now();
        reels.forEach(function (el) { el.classList.add("spinning"); el.classList.remove("hot"); });
        (function tick() {
          var el = fxSkip ? totalMs + 1 : Date.now() - start;
          var all = true;
          for (var i = 0; i < 3; i++) {
            if (!stopped[i]) {
              if (el >= stopAt[i]) {
                stopped[i] = true;
                reels[i].textContent = finals[i];
                reels[i].classList.remove("spinning");
                reels[i].classList.add("stop");
                reels[i].classList.add("impact");
                (function (elx, idx) { setTimeout(function () { elx.classList.remove("stop"); elx.classList.remove("impact"); }, 300); try { var isTriple = finals[0] === finals[1] && finals[1] === finals[2]; var v = isTriple ? "rainbow" : (idx === 2 ? "gold" : ""); shockRingAt(elx, v); } catch (e) {} })(reels[i], i);
                sfx("stop"); if (i === 2) sfx("ring"); vib(i === 2 ? 22 : 12);
              } else {
                reels[i].textContent = pick(SYMBOLS);
                all = false;
              }
            }
          }
          if (stopped[0] && stopped[1] && stopped[2]) {
            if (finals[0] === finals[1] && finals[1] === finals[2]) {
              reels.forEach(function (elx) { elx.classList.add("hot"); });
            }
            resolve(); return;
          }
          if (!all || !stopped[2]) setTimeout(tick, 50);
          else resolve();
        })();
      });
    }
    /* 1スピン分の演出：レバー→保留昇格→リール（擬似連つき）。合計2秒以内 */
    function playSpinFx(opts) {
      FXBUSY = true; fxSkip = false;
      var btn = $("btn-main");
      var prevLabel = btn.textContent;
      btn.disabled = false;
      btn.textContent = "演出中…（タップでスキップ）";
      sfx("lever"); vib(20);
      /* 赤保留以上だけ画面全体で煽る（弱いスピンは控えめのまま）。
         熱いほど多段発展：激アツ！→超激アツ！！→虹保留！！！ */
      if (opts.heat >= 3) {
        setTimeout(function () {
          if (fxSkip) return;
          if (opts.heat >= 5) { megaCutinChain([{ t: "激アツ！", v: "" }, { t: "超激アツ！！", v: "gold" }, { t: "虹保留！！！", v: "rainbow", sub: "確定級の熱さ" }]); setTimeout(function () { if (!fxSkip) flashyBurst(5, "虹保留！！！"); }, RM ? 40 : 1050); }
          else if (opts.heat === 4) { megaCutinChain([{ t: "激アツ！", v: "" }, { t: "超激アツ！！", v: "gold" }, { t: "金保留！！！", v: "gold", sub: "金保留に発展！" }]); setTimeout(function () { if (!fxSkip) { colorWave(true); goldRainbowFlash("gold"); spawnParticles(30, ["⭐", "💖", "✨", "📸", "🎊"], "burst"); } }, RM ? 40 : 1080); sfx("evolve"); }
          else { /* heat===3 も単発で終わらせず2段発展させる：激アツ→超激アツ */
            megaCutinChain([{ t: "激アツ！", v: "" }, { t: "超激アツ！！", v: "gold", sub: "さらに熱くなった！" }]);
            setTimeout(function () { if (!fxSkip) { colorWave(false); screenShake(false); spawnParticles(26, ["⭐", "💖", "✨", "📸", "🎊"], "burst"); } }, RM ? 40 : 620);
          }
        }, RM ? 20 : 300);
      }
      var finals = opts.finals;
      var upgraded = false;
      var upgradeTimer = setTimeout(function () {
        if (opts.heat > S.nextHeat) {
          upgraded = true;
          renderHold(opts.heat, opts.heat >= 2);
          var b = $("hold-ball");
          b.classList.add("upgraded");
          sfx("upgrade"); vib([20, 40, 20]);
        }
      }, RM ? 30 : 260);
      var seq = Promise.resolve();
      var giji = opts.giji || 0;
      var perSpin = RM ? 220 : giji > 0 ? 520 : 800;
      for (var g = 0; g <= giji; g++) {
        (function (gi) {
          seq = seq.then(function () {
            if (gi > 0) {
              $("giji-label").textContent = "まだ続く…！ 擬似連 ×" + (gi + 1);
              sfx("giji"); vib([15, 30, 15]);
              if (gi + 1 >= 3) { sfx("evolve"); flashyBurst(5, "擬似連 ×3！！"); }
              else if (gi + 1 === 2) { spawnParticles(28, ["✨", "⭐", "💖", "📸"], "fountain"); megaCutin("擬似連 ×2！", "gold", false); }
              return fxWait(180).then(function () {
                return spinReelsOnce(gi === giji ? finals : finalsFor(2, false), perSpin);
              });
            }
            return spinReelsOnce(gi === giji ? finals : finalsFor(2, false), perSpin);
          });
        })(g);
      }
      return seq.then(function () {
        clearTimeout(upgradeTimer);
        if (!upgraded && opts.heat > S.nextHeat) renderHold(opts.heat, false);
        $("giji-label").textContent = "";
        FXBUSY = false;
        btn.textContent = prevLabel;
      });
    }
    /* リーチ演出：ノーマル→スーパー→SP。最後にタメ */
    function playReach(level) {
      FXBUSY = true; fxSkip = false;
      var ov = $("reach-ov"), tx = $("reach-text");
      var btn = $("btn-main");
      var prevLabel = btn.textContent;
      btn.textContent = "演出中…（タップでスキップ）";
      ov.classList.add("on");
      tx.className = "reach-text";
      tx.textContent = "リーチ！";
      sfx("reach"); vib([30, 40, 30]);
      var seq = fxWait(400);
      if (level >= 2) {
        seq = seq.then(function () {
          tx.className = "reach-text lv2";
          tx.textContent = "スーパーリーチ！";
          sfx("reach"); vib([30, 40, 30, 40, 30]);
          return fxWait(420);
        });
      }
      if (level >= 3) {
        seq = seq.then(function () {
          tx.className = "reach-text lv3";
          tx.textContent = "SPリーチ！！";
          sfx("evolve"); vib([40, 40, 40, 40, 60]);
          goldRainbowFlash("rainbow");
          flashyBurst(6, "SPリーチ！！！");
          return fxWait(520);
        });
      } else if (level === 2) {
        seq = seq.then(function () { spawnParticles(26, ["✨", "⭐", "💖", "📸"], "fountain"); megaCutin("スーパーリーチ！", "gold", false); });
      }
      return seq.then(function () {
        tx.className = "reach-text tame";
        tx.textContent = "……！";
        return fxWait(520); // タメ（最大でも約0.5秒）
      }).then(function () {
        ov.classList.remove("on");
        FXBUSY = false;
        btn.textContent = prevLabel;
      });
    }
    /* 一発告知：説明なしのフラッシュ＋強い音（通常は金→虹の二段フラッシュ） */
    function ippatsuFx(dark) {
      FXBUSY = true; fxSkip = false;
      var f = $("flash-ov");
      if (dark) {
        f.className = "flash-ov dark";
        void f.offsetWidth;
        f.classList.add("on");
        screenShake(true); spawnParticles(36, ["💥", "✨"], "burst");
        sfx("death");
        vib([80, 50, 120]);
        return fxWait(560).then(function () { f.classList.remove("on"); FXBUSY = false; });
      }
      f.className = "flash-ov gold";
      void f.offsetWidth;
      f.classList.add("on");
      sfx("ippatsu");
      vib([50, 40, 50, 40, 90]);
      setTimeout(function () {
        if (fxSkip) return;
        f.classList.remove("on"); f.className = "flash-ov rainbow"; void f.offsetWidth; f.classList.add("on");
        flashyBurst(6, "一発告知！！！");
        sfx("jackpot");
      }, RM ? 60 : 340);
      return fxWait(760).then(function () {
        f.classList.remove("on");
        FXBUSY = false;
      });
    }
    /* 先読み：次の熱さを匂わせる */
    function yochiyomi() {
      renderHold(S.nextHeat, S.nextHeat >= 2);
      if (S.nextHeat >= 3 && Math.random() < 0.7) {
        var z = $("zawa"), e = $("edge-flash");
        z.classList.add("on"); e.classList.remove("on"); void e.offsetWidth; e.classList.add("on");
        sfx("warn"); vib(15);
        setTimeout(function () { z.classList.remove("on"); e.classList.remove("on"); }, 950);
      }
    }

    /* ===== 画面全体パーティクル＆派手演出（装飾のみ・pointer-events:none） ===== */
    var fxParticles = [], fxRaf = null, fxCtx = null;
    function fxCanvasInit() {
      var cv = $("fx-canvas"); if (!cv) return null;
      /* iOS Safari対策：レイアウト寸法（clientWidth/Height）で実寸を固定し、
         CSS引き伸ばしや二重スケールで絵文字が巨大化・タイリングしないようにする */
      var W = document.documentElement.clientWidth || window.innerWidth;
      var H = document.documentElement.clientHeight || window.innerHeight;
      var dpr = Math.min(1.5, window.devicePixelRatio || 1);
      cv.style.width = W + "px"; cv.style.height = H + "px";
      cv.width = Math.floor(W * dpr); cv.height = Math.floor(H * dpr);
      fxCtx = cv.getContext("2d");
      fxCtx.setTransform(1, 0, 0, 1, 0, 0);
      fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return fxCtx;
    }
    function fxSafeBottom() {
      var H = document.documentElement.clientHeight || window.innerHeight;
      var bar = document.querySelector(".actionbar");
      var barH = bar ? bar.offsetHeight : 96;
      return H - barH - 18; /* 固定アクションバー領域には描かない */
    }
    window.addEventListener("resize", function () { if (fxParticles.length) fxCanvasInit(); });
    function fxLoop() {
      if (!fxCtx) fxCanvasInit(); if (!fxCtx) { fxRaf = null; return; }
      fxCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      fxParticles = fxParticles.filter(function (p) { return p.life > 0; });
      var safeB = fxSafeBottom();
      fxParticles.forEach(function (p) {
        p.life -= 16; p.x += p.vx; p.y += p.vy; p.vy += p.grav; p.vx *= 0.992; p.rot += p.vr;
        if (p.y > safeB) p.life = 0; /* ボタン領域に入った粒子は即消す */
        var a = Math.max(0, Math.min(1, p.life / 420));
        fxCtx.save(); fxCtx.globalAlpha = a; fxCtx.translate(p.x, p.y); fxCtx.rotate(p.rot);
        fxCtx.font = p.size + "px serif"; fxCtx.textAlign = "center"; fxCtx.textBaseline = "middle";
        fxCtx.fillText(p.ch, 0, 0); fxCtx.restore();
      });
      if (fxParticles.length) { fxRaf = requestAnimationFrame(fxLoop); }
      else { fxCtx.clearRect(0, 0, window.innerWidth, window.innerHeight); fxRaf = null; }
    }
    /* 粒子の共通プール：星・ハート・チェキ・紙吹雪のミックス */
    var MIX_STAR = ["⭐", "🌟", "✨", "💫"];
    var MIX_HEART = ["💖", "💗", "🩷"];
    var MIX_CHEKI = ["📸", "🎞️", "💌"];
    var MIX_FETE = ["🎉", "🎊", "🎈"];
    var MIX_ALL = ["⭐", "💖", "✨", "🎉", "📸", "💫", "🎊", "🌟", "💗", "🎞️"];
    function spawnParticles(count, chars, mode) {
      if (RM) count = Math.min(count, 8);
      if (window.innerWidth < 520) count = Math.ceil(count * 0.55); /* モバイルでは粒子数を絞る */
      /* 同時発火の上限管理：既に多い時は新規を間引く（暴走防止） */
      if (fxParticles.length > 70) count = Math.ceil(count * 0.4);
      if (!fxCtx) fxCanvasInit(); if (!fxCtx) return;
      var W = document.documentElement.clientWidth || window.innerWidth;
      var H = document.documentElement.clientHeight || window.innerHeight;
      var safeB = fxSafeBottom();
      for (var i = 0; i < count; i++) {
        var ch = chars[rnd(chars.length)];
        /* サイズ上限を厳しく（最大30px）。巨大化の余地を残さない */
        var p = { ch: ch, life: 900 + rnd(900), size: 14 + rnd(16), rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.18, grav: 0.02, x: 0, y: 0, vx: 0, vy: 0 };
        if (mode === "rain") { p.x = rnd(W); p.y = -30 - rnd(Math.floor(H * 0.3)); p.vx = (Math.random() - 0.5) * 1.6; p.vy = 2.2 + Math.random() * 3.4; p.grav = 0.015; p.life = 1300 + rnd(700); }
        else if (mode === "fountain") { p.x = W / 2 + (Math.random() - 0.5) * 90; p.y = Math.min(H * 0.55, safeB - 60); p.vx = (Math.random() - 0.5) * 11; p.vy = -(5 + Math.random() * 8); p.grav = 0.22; }
        else if (mode === "cheki") { /* チェキフラッシュ風：左右から斜めに飛ぶ */ p.x = Math.random() < 0.5 ? -10 : W + 10; p.y = H * 0.25 + rnd(Math.floor(H * 0.35)); p.vx = (p.x < 0 ? 1 : -1) * (2 + Math.random() * 3.5); p.vy = (Math.random() - 0.5) * 2.2 - 0.4; p.grav = 0.01; p.life = 1100 + rnd(600); }
        else if (mode === "spiral") { var a0 = Math.random() * 6.28; p.x = W / 2 + Math.cos(a0) * 30; p.y = Math.min(H * 0.42, safeB - 80) + Math.sin(a0) * 20; var sp2 = 2.5 + Math.random() * 5; p.vx = Math.cos(a0) * sp2; p.vy = Math.sin(a0) * sp2 - 1.6; p.grav = 0.05; }
        else { /* burst from center */ p.x = W / 2; p.y = Math.min(H * 0.4, safeB - 80); var ang = Math.random() * 6.28, sp = 1.5 + Math.random() * 6.5; p.vx = Math.cos(ang) * sp; p.vy = Math.sin(ang) * sp - 1.2; p.grav = 0.06; }
        fxParticles.push(p);
      }
      /* 総数上限は厳守（90）。古いものから間引く */
      if (fxParticles.length > 90) fxParticles.splice(0, fxParticles.length - 90);
      if (!fxRaf) fxRaf = requestAnimationFrame(fxLoop);
    }
    /* 多重シャワー：時間差で3波まで（総数上限の中でやりくりする） */
    function multiShower(waves) {
      waves = Math.min(waves || 2, 3);
      for (var wv = 0; wv < waves; wv++) {
        (function (k) {
          setTimeout(function () {
            if (fxSkip) return;
            spawnParticles(30, MIX_ALL, "rain");
            if (k > 0) spawnParticles(14, MIX_CHEKI, "cheki");
          }, k * (RM ? 60 : 420));
        })(wv);
      }
    }
    function shockRingAt(el, variant) {
      if (RM || !el || fxSkip) return;
      try {
        var r = el.getBoundingClientRect();
        var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        /* アクションバー領域には出さない */
        if (cy > fxSafeBottom() + 10) return;
        var mk = function (delayed) {
          var ring = document.createElement("div");
          ring.className = "shock-ring" + (variant ? " " + variant : "") + (delayed ? " delayed" : "");
          ring.style.left = cx + "px";
          ring.style.top = cy + "px";
          document.body.appendChild(ring);
          setTimeout(function () { ring.remove(); }, delayed ? 820 : 740);
        };
        mk(false);
        /* 金／虹は二重リングで衝撃波を強調（上限内・装飾のみ） */
        if (variant === "gold" || variant === "rainbow") setTimeout(function () { if (!fxSkip) mk(true); }, 90);
      } catch (e) {}
    }
    function screenShake(level) {
      if (RM) return;
      /* level: true/2=hard, 3=mega, それ以外=通常。文字列でも可 */
      var mega = level === 3 || level === "mega";
      var hard = mega || level === true || level === 2;
      document.body.classList.remove("fx-shake", "fx-shake-hard", "fx-shake-mega", "fx-zoom", "fx-zoom-hard"); void document.body.offsetWidth;
      if (mega) { document.body.classList.add("fx-shake-mega", "fx-zoom-hard"); }
      else if (hard) { document.body.classList.add("fx-shake-hard", "fx-zoom"); }
      else document.body.classList.add("fx-shake");
      setTimeout(function () { document.body.classList.remove("fx-shake", "fx-shake-hard", "fx-shake-mega", "fx-zoom", "fx-zoom-hard"); }, mega ? 820 : hard ? 680 : 480);
    }
    function colorWave(kind) {
      var w = $("wave-ov"); if (!w) return;
      /* kind: true/"gold"=金, "rainbow"=虹, "double"=往復 */
      var cls = "wave-ov";
      if (kind === "rainbow") cls += " rainbow";
      else if (kind === "double") cls += " rainbow double";
      else if (kind) cls += " gold";
      w.className = cls; void w.offsetWidth; w.classList.add("on");
      setTimeout(function () { w.classList.remove("on"); }, kind === "double" ? 980 : 720);
    }
    function goldRainbowFlash(kind) {
      var f = $("flash-ov"); if (!f) return;
      f.className = "flash-ov " + (kind === "rainbow" ? "rainbow" : "gold");
      void f.offsetWidth; f.classList.add("on");
      setTimeout(function () { f.classList.remove("on"); }, kind === "rainbow" ? 980 : 760);
    }
    function megaCutin(text, variant, slide, opts) {
      var ov = $("mega-cutin"), tx = $("mega-text"), sub = $("mega-sub"); if (!ov || !tx) return;
      opts = opts || {};
      tx.textContent = text;
      tx.className = "mega-text" + (variant ? " " + variant : "") + (slide ? " slide" : "") + (opts.ultra ? " ultra" : "") + (opts.evolve ? " evolve" : "") + (text.length >= 8 ? " long" : "");
      if (sub) {
        if (opts.sub) { sub.textContent = opts.sub; sub.className = "mega-sub" + (variant === "gold" || variant === "rainbow" ? " gold" : ""); }
        else sub.className = "mega-sub hidden";
      }
      ov.classList.remove("on"); void ov.offsetWidth; ov.classList.add("on");
      setTimeout(function () { ov.classList.remove("on"); }, opts.evolve ? 1180 : 980);
    }
    /* 多段カットイン：「激アツ！」→「超激アツ！！」のように発展させる */
    function megaCutinChain(steps) {
      if (!steps || !steps.length) return;
      var i = 0;
      (function next() {
        if (fxSkip || i >= steps.length) return;
        var s = steps[i];
        var isLast = i === steps.length - 1;
        megaCutin(s.t, s.v || "", false, { ultra: isLast && steps.length >= 2, evolve: steps.length >= 2, sub: s.sub || "" });
        if (isLast) sfx(steps.length >= 3 ? "jackpot" : "evolve");
        else sfx("upgrade");
        i++;
        if (i < steps.length) setTimeout(next, RM ? 90 : 560);
      })();
    }
    /* 熱さレベル別の複合演出。弱い時は呼ばない＝落差を作る。
       6=虹・特大（SP/一発告知/ドーム級）, 5=虹, 4=金, 3=激アツ, 2=小 */
    function flashyBurst(level, text) {
      if (level >= 6) { megaCutin(text || "虹！！！", "rainbow", false, { ultra: true, evolve: true, sub: "画面が割れる熱さ" }); colorWave("double"); goldRainbowFlash("rainbow"); screenShake(3); sfx("jackpot"); spawnParticles(40, MIX_ALL, "burst"); spawnParticles(26, MIX_ALL, "rain"); setTimeout(function () { if (!fxSkip) { spawnParticles(18, MIX_CHEKI, "cheki"); spawnParticles(16, MIX_STAR, "spiral"); } }, RM ? 50 : 260); }
      else if (level >= 5) { megaCutin(text || "虹！！", "rainbow", false, { ultra: true, sub: "虹色に光る！" }); colorWave("rainbow"); screenShake(true); sfx("evolve"); spawnParticles(42, MIX_ALL, "burst"); spawnParticles(26, MIX_ALL, "rain"); setTimeout(function () { if (!fxSkip) spawnParticles(14, MIX_CHEKI, "cheki"); }, RM ? 50 : 240); }
      else if (level === 4) { megaCutin(text || "超激アツ！", "gold", true, { sub: "金色に光る！" }); colorWave(true); goldRainbowFlash("gold"); screenShake(true); spawnParticles(38, ["⭐", "✨", "💖", "🎉", "💫", "📸", "🎊"], "burst"); spawnParticles(18, ["✨", "⭐", "🎊", "💖"], "rain"); }
      else if (level === 3) { megaCutin(text || "激アツ！", "", false); colorWave(false); screenShake(false); spawnParticles(26, ["⭐", "💖", "✨", "📸", "🎊"], "burst"); }
      else if (level === 2) { screenShake(false); spawnParticles(16, ["✨", "⭐", "💖"], "fountain"); }
    }
