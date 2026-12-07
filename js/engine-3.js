
    "use strict";
    /* ================= IDOL PHASE ================= */
    function stMult() { return S.buzz.on ? 2 : 1; }
    function idolDaysGain() {
      return Math.round((60 + rnd(141)) * (S.buzz.on ? 1.3 : 1));
    }
    /* ===== 芸名・楽曲ガチャ・月収 ===== */
    var IDOL_NAMES = ["ゆあ", "みおん", "りりか", "あいり", "ここな", "ゆめ", "ひまり", "さくら", "ももか", "れな", "あかり", "ゆうな", "ましろ", "ことね", "うた", "らら", "のあ", "えま", "つむぎ", "ほのか"];
    function drawIdolName() {
      var pool = IDOL_NAMES.filter(function (n) { return !S || n !== S.idolName; });
      return pick(pool.length ? pool : IDOL_NAMES);
    }
    var SONG_POOLS = {
      3: ["星屑シグナル", "真夜中のヒロイン", "君色シンデレラ", "永遠スクールデイズ"],
      2: ["放課後ダッシュ", "恋するチェキ", "サクラサクステージ", "ドキドキ☆シグナル"],
      1: ["いつもの放課後", "まいにちスマイル", "ふつうのラブソング", "がんばれ私"],
      0: ["ねむい月曜日", "宿題まだ終わってない", "微妙な距離感", "タイトル未定"]
    };
    /* 楽曲ガチャ：質は手応えだけ先に分かり、本当の反響はリリース後に判明する */
    function drawSong() {
      var r = Math.random();
      var tier = r < 0.06 ? 3 : r < 0.36 ? 2 : r < 0.80 ? 1 : 0;
      return { tier: tier, name: pick(SONG_POOLS[tier]), revealed: false };
    }
    function songFeel(tier) {
      return ["手応えが薄い…正直、不安が残る", "手応えは普通。可もなく不可もなく", "かなり手応えがある", "鳥肌が立つような手応え。これは来るかもしれない"][tier];
    }
    function songMult() {
      if (!S || !S.song) return 1;
      return [0.6, 1.0, 1.45, 2.3][S.song.tier];
    }
    /* 月収＝チェキ売上のバックのみ（確定仕様）。
       ライブ収入・物販・配信は事務所の売上であり、本人の月収には入らない。
       チェキ1枚1,500円、本人のバックは全事務所共通で3割（1枚あたり450円）。
       月収（円）＝ その月のチェキ枚数 × 1,500 × 0.3。
       チェキ枚数は常連（ファン）数が土台：常連の来場分（常連数×来場率×1人あたり購入枚数）
       ＋新規客分＋太オタのまとめ買い。常連が離脱して減ると、翌月以降のチェキ→月収も下がる。
       バイト収入はアイドルの月収とは別枠（生活費の足し）で、月収には含めない */
    function updateIncome() {
      if (!S || !S.agency) return;
      var prevYen = S.income.yen || 0;
      var quiet = Math.random() < 0.16;
      var busy = !!(S.buzz && S.buzz.on);
      var fans = S.st.fans || 0;
      /* 来場率：活動が少ない月は落ち、バズり中は上がる */
      var attend = quiet ? (0.30 + Math.random() * 0.15) : busy ? (0.70 + Math.random() * 0.20) : (0.50 + Math.random() * 0.22);
      /* 1人あたり購入枚数：センターと良曲で少し増える */
      var per = 1.6 + Math.random() * 1.0 + (S.position === "センター" ? 0.5 : 0) + (S.song && S.song.tier >= 2 ? 0.3 : 0);
      var chekiRegular = Math.round(fans * attend * per);
      var newBase = Math.round((S.followers * 0.004 + S.groupFollowers * 0.0015) * (0.6 + Math.random() * 0.8)) + rr(0, 3 + curLv() * 2);
      if (quiet) newBase = Math.round(newBase * 0.5);
      var chekiNew = clamp(newBase, (fans > 0 || S.followers > 0) ? 2 : 0, 90);
      var chekiOta = S.ota === 1 ? rr(15, 30) : S.ota === 2 ? rr(30, 60) : 0;
      var total = chekiRegular + chekiNew + chekiOta;
      var gross = total * 1500;
      var back = total * 450;
      /* バイトは別枠：月収には含めない。必要な月だけ発生する生活費の足し */
      var baitoYen = 0;
      if (S.hid.money >= 45 || fans < 15) baitoYen = rr(18, 42) * 1000;
      else if (Math.random() < 0.25) baitoYen = rr(8, 20) * 1000;
      S.income.prevYen = prevYen;
      S.income.deltaYen = prevYen ? back - prevYen : 0;
      S.income.yen = back;
      S.income.lastYen = back;
      if (back > (S.income.peakYen || 0)) S.income.peakYen = back;
      S.income.chekiTotal = total;
      S.income.chekiRegular = chekiRegular;
      S.income.chekiNew = chekiNew;
      S.income.chekiOta = chekiOta;
      S.income.grossYen = gross;
      S.income.baitoYen = baitoYen;
      S.income.quiet = quiet;
      S.income.fresh = true;
      /* 互換フィールド（万円・小数） */
      S.income.prev = prevYen / 10000;
      S.income.monthly = back / 10000;
      S.income.last = back / 10000;
      S.income.delta = S.income.monthly - S.income.prev;
      S.income.peak = (S.income.peakYen || 0) / 10000;
      S.income.breakdown = [];
    }
    /* 常連（ファン）の自然減：毎月（スピンごと）に少しずつ離脱する。
       推し変・生活の変化・現場から足が遠のく等。条件で加速する：
       活動が少ない月／炎上・やらかしの余波／年齢が上がる／人気の陰り。
       離脱した分は翌月以降のチェキ枚数→月収も押し下げる（地続き） */
    function applyFanChurn(opts) {
      opts = opts || {};
      S.lastChurn = 0;
      S.lastChurnReasons = [];
      var fans = S.st.fans || 0;
      if (fans <= 2 || S.phase !== "idol") return 0;
      var rate = 0.04 + Math.random() * 0.03;
      var reasons = ["推し変・生活の変化で足が遠のいた"];
      if (opts.quiet || (S.income && S.income.quiet)) { rate += 0.05; reasons.push("活動が少ない月が続いた"); }
      if ((S.churnBoost || 0) > 0) { rate += 0.09; reasons.push("炎上・やらかしの余波で離れた"); }
      if (S.age >= 30) { rate += 0.05; reasons.push("時の流れでライフステージが変わった"); }
      else if (S.age >= 28) { rate += 0.035; reasons.push("時の流れでライフステージが変わった"); }
      else if (S.age >= 25) { rate += 0.02; }
      if (opts.slump) { rate += 0.05; reasons.push("人気の陰りを見て離れた"); }
      if (S.buzz && S.buzz.on) rate -= 0.02;
      rate = clamp(rate, 0.02, 0.30);
      var churn;
      if (fans <= 12) churn = Math.random() < rate * 6 ? 1 : 0;
      else churn = Math.max(1, Math.round(fans * rate));
      churn = Math.min(churn, Math.max(0, fans - 1));
      if (churn > 0) {
        S.st.fans = fans - churn;
        S.lastChurn = churn;
        S.lastChurnReasons = reasons;
      }
      if ((S.churnBoost || 0) > 0) S.churnBoost--;
      return churn;
    }
    function churnNoteHtml() {
      if (!S || !(S.lastChurn > 0)) return "";
      var r = (S.lastChurnReasons && S.lastChurnReasons.length) ? S.lastChurnReasons.join("／") : "推し変・生活の変化";
      return "<br><br>常連 −" + S.lastChurn + "人：" + r + "。常連が減った分、来月以降のチェキも減っていく。";
    }
    function growFans(delta) {
      var before = S.st.fans;
      /* 常連の獲得は全体的に絞る：増えるほど新規の定着率は下がり、
         人気組でも数百人規模が天井感になるよう逓減させる */
      if (delta > 0) {
        var capMult = before < 150 ? 1 : before < 300 ? 0.65 : before < 600 ? 0.45 : 0.3;
        delta = delta * capMult;
      }
      S.st.fans = Math.max(0, Math.round(S.st.fans + delta * stMult()));
      if (S.st.fans > S.peakFans) S.peakFans = S.st.fans;
      if (S.st.fans > S.bestFans) {
        if (S.st.fans - S.bestFans >= 10 && before > 0) cutin("ファン記録更新！ " + S.st.fans + "人", "upgrade");
        S.bestFans = S.st.fans;
      }
    }
    function growFollowers(p, g) {
      p = Math.round(p); g = Math.round(g);
      if ((p > 0 || g > 0) && S.growthType === "personal" && S.agency) {
        /* 個人バズ型：個人が大きく伸び、そのバズがグループ公式も引っ張る */
        var np = Math.round(p * 1.6 + g * 0.9);
        var ng = Math.round(g * 0.55 + p * 0.35);
        p = np; g = ng;
      }
      /* 楽曲の質とセンター効果：伸びそのものが段違いになる */
      if (S.song && S.phase === "idol") {
        var sm = songMult();
        if (p > 0) p = Math.round(p * sm);
        if (g > 0) g = Math.round(g * sm);
      }
      if (S.position === "センター" && p > 0) p = Math.round(p * 1.15);
      S.followers = Math.max(0, S.followers + p);
      S.groupFollowers = Math.max(0, S.groupFollowers + g);
    }
    /* 大バズりラッシュの伸び：舞台の格が高いほど指数的に跳ねる（序盤は小さい） */
    function rushGain() {
      var base = 120 * Math.pow(1.75, curLv()) * (0.7 + Math.random() * 0.6);
      var p = Math.round(base);
      var g = Math.round(base * (1.5 + Math.random() * 1.5));
      return [p, g];
    }
    function famePlus(bf, bn) {
      var parts = [];
      var df = S.followers - bf, dn = S.st.fans - bn;
      if (df !== 0) parts.push("フォロワー " + (df > 0 ? "+" : "−") + Math.abs(df).toLocaleString());
      if (dn !== 0) parts.push("ファン " + (dn > 0 ? "+" : "−") + Math.abs(dn).toLocaleString());
      if ((S.lastChurn || 0) > 0) parts.push("常連離脱 −" + S.lastChurn);
      var el = $("fame-plus");
      el.textContent = parts.join(" ／ ");
      el.style.color = (dn < 0 && df <= 0) ? "var(--danger)" : "";
    }

    /* ===== 舞台の格上げイベント（フェス参戦など） ===== */
    var STAGE_TITLES = { 1: "アイドル甲子園 出演決定！", 2: "O-nest級ワンマン決定！（250人）", 3: "O-WEST級ワンマン決定！（600人）", 4: "アラモードZepp回／エクストロメ出演！", 5: "O-EAST級ワンマン決定！（1,300人）", 6: "関ケ原唄姫合戦・徳川ステージへ！", 7: "Zepp級ワンマン決定！最初の大きな壁", 8: "超NATSUZOME・超ステージ＆ホール級へ！", 9: "TIF 出演決定！（まずSKY／SMILE GARDEN）", 10: "@JAM EXPO 出演決定！", 11: "TIF・HOT STAGE 出演決定！！", 12: "@JAM EXPO・ストロベリーステージ！！", 13: "日本武道館ワンマン決定！！", 14: "東京ドーム決定！！！" };
    var STAGE_TEXTS = {
      1: "サーキット型フェス『アイドル甲子園』への出演が決まった。グループ公式フォロワーが1,000を超え、小箱の人気組として名前が回り始めた証拠だ。",
      2: "渋谷O-nest級（キャパ約250人）でワンマンが決定。公式フォロワー2,500人規模――小箱（100〜200人）から一段上がった壁。チケットは即完した。",
      3: "O-WEST級（キャパ約600人）ワンマン。公式5,000人を超え、中堅の入口に立った。フロアの熱気が今までと違う。",
      4: "『アイドルアラモード』Zepp回と、楽曲派の聖地『エクストロメ』への出演が決まった。規模は大きくないが出演自体が実力の証明。フォロワーの伸びは控えめでも業界評価が一気に上がった。",
      5: "O-EAST級（キャパ約1,300人）ワンマン決定。公式1.5万人規模の中堅として、渋谷の大型箱を自分たちの名前で埋める日が来た。",
      6: "『関ケ原唄姫合戦』で、下剋上ステージ→豊臣ステージを勝ち上がり、メインの徳川ステージへ。予選会から入れるフェスで、地方の強豪相手に爪痕を残した。",
      7: "Zepp級（1,500〜2,900人）ワンマン決定。公式3万人――人気組の入口であり、地下アイドルの「最初の大きな壁」と呼ばれる箱だ。",
      8: "野外フェス『超NATSUZOME』で、SOMARIステージからメインの超ステージへ抜擢。さらにホール級（2,000〜3,800人）ワンマンも決定。公式4.5万人、人気組としての夏が来た。",
      9: "『TOKYO IDOL FESTIVAL（TIF）』から招待が届いた。TIFは基本招待制――公式6万人を超える人気組上位にだけ届く。まずはSMILE GARDEN／SKY STAGE級からのスタートだ。最上位のHOT STAGEは、まだずっと先にある。",
      10: "横浜アリーナ開催『@JAM EXPO』に招待出演。公式8万人規模。ただしメインのストロベリーステージは地下トップ帯の特等席で、今回はフルーツステージ級からの出演だ。",
      11: "TIF最上位の野外メイン HOT STAGE に立った。公式30万人超――地下トップの景色だ。iLiFE!が君臨する領域に、ついに足を踏み入れた。",
      12: "『@JAM EXPO』最上位のストロベリーステージに立った。横浜アリーナのメインを張れるのは、地下トップだけだ。",
      13: "日本武道館（約14,000人）ワンマンが決定した。公式42万人規模。地下の小さな箱から始まった物語が、ついにここまで来た。発表の瞬間、古参ファンが泣いた。",
      14: "東京ドーム（約55,000人）が決定した。公式50万人超は地下の天井を突き抜けたメジャー級の数字。もう「地下」という言葉は、どこにも似合わない。"
    };
    /* [フォロワー増の素, ファン増, 業界評価増] 名声枠（4番）はフォロワー控えめ・業界評価特大 */
    var STAGE_GAINS = { 1: [120, 7, 6], 2: [180, 9, 5], 3: [260, 12, 6], 4: [220, 8, 34], 5: [500, 18, 10], 6: [800, 24, 14], 7: [1300, 32, 12], 8: [2200, 40, 14], 9: [3500, 55, 18], 10: [5200, 68, 18], 11: [14000, 90, 24], 12: [18000, 105, 24], 13: [24000, 120, 28], 14: [40000, 150, 32] };
    function doStageUp() {
      S.stageTier++;
      var t = S.stageTier;
      var def = curStages()[t];
      if (!def) { S.stageTier--; return; }
      if (def.lv > (S.careerPrestige || 0)) { S.careerPrestige = def.lv; S.careerStageName = def.name; }
      try { careerData.stages[def.name] = true; saveCareer(); } catch (e) {}
      var gainArr = def.gain || STAGE_GAINS[def.lv] || STAGE_GAINS[t] || [0, 0, 0];
      S.idolSpins++;
      var from = S.days, gain = idolDaysGain();
      S.days += gain;
      S.age = 18 + Math.floor(S.days / 365);
      countUpDays(from, S.days, "+" + gain.toLocaleString() + "日");
      var bf = S.followers, bn = S.st.fans;
      growFollowers(gainArr[0], gainArr[0] * 3);
      growFans(gainArr[1]);
      S.industry = (S.industry || 0) + (gainArr[2] || 0);
      updateIncome();
      applyFanChurn({});
      renderHUD();
      famePlus(bf, bn);
      if (gainArr[2]) $("fame-plus").textContent += ($("fame-plus").textContent ? " ／ " : "") + "業界評価 +" + gainArr[2];
      sfx(def.lv >= 13 ? "jackpot" : "fanfare"); vib(def.lv >= 11 ? [50, 40, 50, 40, 90] : [40, 40, 80]);
      try {
        if (def.lv >= 14) { goldRainbowFlash("rainbow"); flashyBurst(6, def.title); multiShower(3); }
        else if (def.lv >= 13) { goldRainbowFlash("gold"); flashyBurst(6, def.title); multiShower(2); }
        else if (def.lv >= 11) flashyBurst(5, def.title);
        else flashyBurst(Math.min(4, Math.max(2, Math.floor(def.lv / 3) + 2)), def.title);
      } catch (e) {}
      showCard("舞台の格が上がった！", def.title, def.text, "");
      setMain("スピン", true);
      postSpinChecks();
      if (S.phase === "idol") yochiyomi();
    }

    /* ===== デビューライブ：プロフィール公開で現在のパラメータをまとめ表示 ===== */
    function debutLive() {
      S.phase = "idol";
      S.lastChurn = 0; S.lastChurnReasons = [];
      var bf = S.followers, bn = S.st.fans;
      var folGain = S.agency === "big" ? rr(60, 160) : S.agency === "mid" ? rr(20, 70) : rr(3, 15);
      growFollowers(folGain, folGain * 2);
      growFans(S.agency === "big" ? rr(4, 10) : S.agency === "mid" ? rr(2, 5) : rr(0, 1));
      /* 転生（移籍）直後のデビュー：ついてきたファンが客席にいる */
      var reincNote = "";
      var wasTransfer = !!S.justTransferred;
      if (wasTransfer) {
        S.justTransferred = false;
        S.transferQueue = buildTransferQueue();
        reincNote = "<br><br>客席には、前所属の頃から応援してくれている顔が並んでいた。転生しても、ついてきてくれたファンがいる。それがこの再デビューの土台だ。";
      }
      /* 芸名とデビュー曲（楽曲ガチャ）：質は手応えだけ、本当の反響はリリース後に判明 */
      if (!S.idolName) S.idolName = drawIdolName();
      S.song = drawSong();
      updateIncome();
      renderHUD();
      famePlus(bf, bn);
      sfx("fanfare"); vib([30, 40, 60]);
      try { flashyBurst(3, "デビュー！"); } catch (e) {}
      var songNote = "<br><br>芸名は『" + S.idolName + "』に決まった。デビュー曲は『" + S.song.name + "』――" + songFeel(S.song.tier) + "。この曲の本当の反響は、リリース後に判明する。";
      showCard("デビューライブ", wasTransfer ? "再デビュー！" : "ついにデビュー！", (wasTransfer ? "新しいグループでの初ステージが終わった。" : "初めてのステージが終わった。客席のサイリウム、自分の名前が載ったフライヤー、全部が現実になった。") + reincNote + "<br><br>デビューに合わせて公式プロフィールが公開された。現在のパラメータは下の通り。伸び型は「" + (S.growthType === "personal" ? "個人バズ型" : "グループ牽引型") + "」。" + songNote + revealStatsHtml(), "");
      setMain("スピン", true);
      yochiyomi();
    }

    /* 晒し判定の素の抽選。silent=true のとき見せ方は呼び出し側が担当 */
    function scandalCheck(silent) {
      if (S.hid.scandal < 50) return false;
      var strict = S.agency === "big" ? 0.20 : S.agency === "mid" ? 0.11 : 0.06;
      var p = strict + (S.hid.scandal - 50) / 100 * 0.6;
      if (Math.random() < p) {
        var e = {
          tsunagari: { name: "繋がりバレで解雇", text: "ファンとの個人的な繋がりが、スクショ付きで晒しアカウントに投稿された。運営の判断は即日解雇。「アイドルとしての自覚が足りない」の一文とともに、公式アカウントから名前が消えた。" },
          menesu: { name: "メンエスバイトが客にバレて解雇", text: "生活費のために始めたメンエスの客が、ライブに来た。チェキの列で目が合った瞬間、相手がニヤリと笑った。その夜、店の在籍ページのスクショとともに身バレ投稿が拡散。事務所は解雇を発表した。" },
          uraaka: { name: "裏垢が特定され晒し炎上で解雇", text: "愚痴と病みツイを吐いていた裏垢が、過去の投稿の言い回しから特定された。晒し→炎上→運営が謝罪文と解雇を同時発表。ネットの海にログだけが残った。" }
        }[S.sin || "tsunagari"];
        endGame(e);
        return true;
      }
      if (S.hid.scandal >= 65) {
        S.hid.scandal -= 12;
        S.churnBoost = Math.max(S.churnBoost || 0, 2); /* 炎上寸前の余波で常連離脱が加速する */
        if (!silent) safePop("セーフ！");
        return "nearmiss";
      }
      return false;
    }
    /* 晒し判定リーチ：発展→タメ→（低確率で解雇スタンプからの復活）→結果 */
    function scandalReach() {
      S.pendingScandal = false;
      var before = S.hid.scandal;
      var level = before >= 80 ? pick([2, 3, 3]) : before >= 65 ? pick([1, 2, 2]) : pick([1, 1, 2]);
      playReach(level).then(function () {
        var revival = before >= 65 && Math.random() < 0.3;
        if (revival) {
          /* 一度「解雇」が決まったように見せる */
          var st = $("stamp-ov");
          st.classList.add("on");
          sfx("warn"); vib([60, 40, 60]);
          fxWait(520).then(function () {
            st.classList.remove("on");
            var r = scandalCheck(true);
            if (r === "nearmiss") { safePop("復活！"); cutin("危機一髪…！", null); }
            renderHUD();
            if (S.phase === "idol") postSpinTail();
          });
          return;
        }
        var r2 = scandalCheck(true);
        if (r2 === "nearmiss") safePop("セーフ！");
        renderHUD();
        if (S.phase === "idol") postSpinTail();
      });
    }

    function agencyCalamity() {
      var r = Math.random();
      if (S.agency === "start" && S.idolSpins >= 3) {
        if (r < 0.012) return { name: "運営が金を持って夜逃げ・解散", text: "ある朝、事務所のグループLINEが既読のまま止まった。運営は物販代とメンバーの給料を持って消えた。レッスン場の家賃も未払い。グループはそのまま空中分解した。" };
        if (r < 0.022) return { name: "メンバー連帯解散", text: "メンバーの半数がファンと繋がっていたことが一斉にバレた。残ったメンバーだけでは活動が成り立たず、グループは連帯解散。最後のライブは、なぜか全員笑っていた。" };
      }
      if (S.agency === "mid" && S.idolSpins >= 4 && r < 0.006) {
        return { name: "事務所倒産で活動終了", text: "事務所の経営悪化が発表された。給料の遅配が続き、ある日公式サイトが「メンテナンス中」のまま戻ってこなかった。所属タレント全員が路頭に迷った。" };
      }
      if (S.agency === "big" && r < 0.008) {
        return { name: "メンバー連帯解散", text: "人気メンバーの大きなスキャンダルにグループ全体が巻き込まれ、活動休止からそのまま解散へ。巻き込まれた側にも、居場所は残らなかった。" };
      }
      return null;
    }

    var IDOL_PLAIN = [
      { rank: 3, title: "対バンライブ", text: "週末の対バン。持ち時間20分で全てを出し切る。フロアの温度は上々で、物販にも列ができた。", fx: function () {
          var g = rr(1, 6) + Math.round(S.st.sing / 25);
          growFans(g); S.hid.hp -= 6;
          return [["ファン", S.st.fans]]; } },
      { rank: 3, title: "チェキ会", text: "チェキの列が途切れない。1枚ずつ、目を見て「ありがとう」を言う。指名チェキが積み上がっていく。", fx: function () {
          S.hid.money = clamp(S.hid.money - rr(8, 18), 0, 100);
          if (Math.random() < 0.25) { cutin("チェキ完売！", "fanfare"); growFans(rr(2, 6)); growFollowers(rr(15, 60), rr(30, 150)); }
          return []; } },
      { rank: 3, title: "レッスン漬けの日々", text: "新曲の振り入れと歌割り練習。鏡の前で何百回も繰り返す。地味だが、確実に体に染み込んでいく。", fx: function () {
          var m = stMult(); S.st.sing = clamp(S.st.sing + 4 * m, 1, 99); S.st.dance = clamp(S.st.dance + 5 * m, 1, 99); S.hid.hp -= 8;
          return [["歌唱", 4 * m], ["ダンス", 5 * m]]; } },
      { rank: 3, title: "生誕祭", text: "自分の生誕祭。フロアが担当カラーで埋まった。赤字覚悟で盛大にやったが、この景色はお金に代えられない。", fx: function () {
          growFans(rr(3, 10)); S.hid.money = clamp(S.hid.money + 12, 0, 100); S.st.mental = clamp(S.st.mental + 6, 1, 99);
          return [["メンタル", 6]]; } },
      { rank: 3, title: "ラジオ出演", text: "深夜ラジオにゲスト出演。滑らかな受け答えが評判になり、「あの子トーク面白い」と切り抜きが回った。", fx: function () {
          S.st.talk = clamp(S.st.talk + 6 * stMult(), 1, 99); growFans(rr(1, 5));
          return [["トーク", 6 * stMult()]]; } },
      { rank: 2, title: "定期公演", text: "ホームの劇場での定期公演。常連の顔が増えてきた。MCで先週の失敗談を笑いに変えたら、拍手が起きた。", fx: function () {
          growFans(rr(2, 6)); S.st.talk = clamp(S.st.talk + 3, 1, 99);
          return [["トーク", 3]]; } },
      { rank: 3, title: "新曲リリース", text: "新曲のMVが公開された。衣装も曲も今までで一番良い出来。コメント欄が温かい言葉で埋まっていく。", fx: function () {
          var m = stMult(); S.st.sing = clamp(S.st.sing + 3 * m, 1, 99); growFans(rr(2, 8));
          S.song = drawSong();
          cutin("新曲『" + S.song.name + "』" + ["（手応え薄め…）", "（手応え普通）", "（手応えあり！）", "（鳥肌の手応え！！）"][S.song.tier], null);
          if (m > 1) cutin("大バズりラッシュで新曲が伸びている！", "upgrade");
          return [["歌唱", 3 * m]]; } },
      { rank: 1, title: "メンバー脱退", text: "同期のメンバーが「やりたいことが見つかった」と卒業していった。楽屋が少し静かになった。自分の終わり方を、初めて真剣に考えた。", fx: function () {
          S.st.mental = clamp(S.st.mental - 7, 1, 99); S.hid.hp -= 4;
          return [["メンタル", -7]]; } },
      { rank: 1, title: "オフのはずがオフじゃない", text: "衣装の直し、SNSの投稿予約、配信の準備。アイドルの「オフ」はだいたい仕込みの日。体力だけが静かに削れていく。", fx: function () {
          S.hid.hp -= 12; S.st.talk = clamp(S.st.talk + 2, 1, 99);
          return []; } },
      { rank: 2, title: "地方遠征", text: "ワゴン車で地方のライブハウスへ遠征。来てくれた人は少なかったが、初めて来てくれた地方のファンの熱量がすごかった。", fx: function () {
          growFans(rr(1, 4)); S.hid.hp -= 10; S.hid.money = clamp(S.hid.money + 6, 0, 100);
          return []; } },
      { rank: 3, title: "雑誌グラビア掲載", text: "音楽雑誌の新人特集でグラビアページを獲得。書店に自分の顔が並んでいるのを見て、思わず2冊買った。SNSでも「この子誰？」の声が増えた。", fx: function () {
          S.st.mental = clamp(S.st.mental + 4, 1, 99); growFans(rr(1, 4));
          return [["メンタル", 4]]; } },
      { rank: 3, title: "人気配信番組にゲスト出演", text: "登録者数の多い人気配信番組にゲスト出演。コメント欄が「この子誰？かわいい」で埋まり、放送のあとフォロワーが目に見えて増えた。", fx: function () {
          S.st.talk = clamp(S.st.talk + 4 * stMult(), 1, 99); growFans(rr(1, 3));
          return [["トーク", 4 * stMult()]]; } },
      { rank: 2, title: "RAD JAMに出演（東海）", text: "東海最大級・入場無料のフェス『RAD JAM』に出演。無料だからこそ初見の観客が多く、青空の下のサイリウムに感動した。地元メディアにも少しだけ取り上げられた。", fx: function () {
          growFans(rr(1, 5)); S.hid.hp -= 8; S.industry = (S.industry || 0) + 3;
          return []; } },
      { rank: 3, title: "エクストロメで爪痕", text: "楽曲派の聖地『エクストロメ』に出演。小規模な箱だが集まるのは目利きばかりで、ライブ後の業界関係者の名刺が何枚も増えた。フォロワーの伸びは控えめでも、業界評価は確実に上がった。", fx: function () {
          growFans(rr(1, 3)); S.industry = (S.industry || 0) + 12;
          return []; } },
      { rank: 2, title: "人気同期メンバーがバズる", text: "同期の人気メンバーの切り抜きがバズり、グループ全体に注目が集まった。恩恵は大きい。だが「あの子のグループの子」という紹介のされ方に、少しだけ複雑な気持ちになる。", fx: function () {
          growFollowers(rr(10, 40), rr(60, 200)); S.industry = (S.industry || 0) + 3; S.st.mental = clamp(S.st.mental - 3, 1, 99);
          return [["メンタル", -3]]; } },
      { rank: 1, title: "メンバーのやらかしに巻き込まれる", text: "メンバーの一人の繋がり疑惑が浮上し、グループ全体が疑いの目で見られた。自分は何もしていない。でも「あのグループは…」という空気は、個人の活動にも影を落とす。", fx: function () {
          S.hid.scandal += 8; if (!S.sin) S.sin = "tsunagari";
          growFollowers(-rr(20, 90), -rr(60, 240)); S.st.mental = clamp(S.st.mental - 6, 1, 99);
          return [["メンタル", -6]]; } },
      { rank: 2, cond: function () { return S.ota >= 1; }, title: "太オタの差し入れ", text: "太オタから高級な差し入れと、大量のチェキ購入。おかげで今月の動員と売上は安定している。ありがたい。ありがたいが、この安定が何と引き換えなのかは、考えないようにしている。", fx: function () {
          S.hid.money = clamp(S.hid.money - 12, 0, 100); growFans(rr(1, 3));
          return []; } },
      { rank: 1, cond: function () { return S.age >= 27; }, title: "若手の台頭", text: "新しく入った若手メンバーが一気に人気を集めている。レッスン場の空気が少し変わった。焦りと、認めたくない気持ちと、まだ負けたくない気持ちが混ざる。", fx: function () {
          S.st.mental = clamp(S.st.mental - 5, 1, 99); S.st.talk = clamp(S.st.talk + 3, 1, 99);
          return [["メンタル", -5], ["トーク", 3]]; } }
    ];

    /* ===== 拠点別フェス予選：東京=関ケ原予選／名古屋=Road to RAD JAM／大阪=MAWA LOOP争奪戦 ===== */
    function regionalFesKey() { return S.base === "nagoya" ? "RAD JAM 出演" : S.base === "osaka" ? "MAWA LOOP" : "関ケ原"; }
    function regionalQualifierEvent() {
      var base = S.base || "tokyo";
      var idx = findStageIdx(regionalFesKey());
      var need = idx >= 0 ? curStages()[idx].need : 0;
      var conf = {
        tokyo: { title: "関ケ原唄姫合戦の予選会", text: "『関ケ原唄姫合戦』は予選会から入れる。下剋上ステージ→豊臣ステージ→徳川ステージ（メイン）への勝ち上がり戦。予選に出る？", goLabel: "予選会に出る", goHint: "勝ち抜けば徳川ステージが見える。体力は削れる", winText: "予選を勝ち抜いた！この勢いなら、次のステージは関ケ原のメイン・徳川ステージだ。業界の注目も集まっている。", loseText: "予選で敗退。豊臣ステージの壁は厚かった。でも審査員のメモには名前が残ったはずだ。", skipText: "今年は見送り、レッスンに集中した。来年の予選では、絶対に勝ち上がる。" },
        nagoya: { title: "Road to RAD JAM", text: "東海最大級フェス『RAD JAM』への出演権を懸けた争奪戦『Road to RAD JAM』が始まった。配信ポイントとライブ審査で勝ち抜けば、Aichi Sky Expoのステージが見える。出る？", goLabel: "Road to RAD JAMに挑む", goHint: "勝ち抜けばRAD JAM出演が見える。体力は削れる", winText: "Road to RAD JAMを勝ち抜いた！この勢いなら、次のステージはRAD JAM（Aichi Sky Expo）だ。東海の注目が一気に集まっている。", loseText: "最終審査で敗れた。RAD JAMの壁は厚かった。でも東海の審査員のメモには名前が残ったはずだ。", skipText: "今年は見送り、レッスンに集中した。来年のRoad to RAD JAMでは、絶対に勝ち上がる。" },
        osaka: { title: "MAWA LOOP OSAKA 出演争奪戦", text: "大阪のサーキットフェス『MAWA LOOP OSAKA』のメイン格（BIGCAT）への出演争奪戦。関西の強豪が揃う予選を勝ち抜けば、アメ村の頂点が見える。出る？", goLabel: "争奪戦に出る", goHint: "勝ち抜けばMAWA LOOPメイン格が見える。体力は削れる", winText: "争奪戦を勝ち抜いた！この勢いなら、次のステージはMAWA LOOP OSAKAのメイン格だ。関西の注目も集まっている。", loseText: "予選で敗退。関西の壁は厚かった。でも審査員のメモには名前が残ったはずだ。", skipText: "今年は見送り、レッスンに集中した。来年の争奪戦では、絶対に勝ち上がる。" }
      }[base];
      return { rank: 3, tag: "フェス予選イベント", title: conf.title, text: conf.text, choices: [
        { label: conf.goLabel, hint: conf.goHint, fn: function () {
          S.hid.hp -= 10;
          var win = Math.random() < 0.45 + (S.industry || 0) * 0.004 + S.st.luck * 0.002;
          if (win) {
            S.industry = (S.industry || 0) + 10;
            if (need && S.groupFollowers < need) { S.groupFollowers = need; S.followers += 800; }
            afterIdolChoice(conf.winText, []);
          } else {
            S.st.mental = clamp(S.st.mental - 6, 1, 99);
            afterIdolChoice(conf.loseText, [["メンタル", -6]]);
          } } },
        { label: "見送って地力をつける", hint: "安全。レッスンで実力を底上げ", fn: function () {
          S.st.sing = clamp(S.st.sing + 4, 1, 99); S.st.dance = clamp(S.st.dance + 4, 1, 99);
          afterIdolChoice(conf.skipText, [["歌唱", 4], ["ダンス", 4]]); } }
      ] };
    }
    /* ===== 拠点別の日常イベント（地元の箱・メディア） ===== */
    var BASE_PLAIN_EVENTS = {
      tokyo: [
        { rank: 2, title: "下北沢の小箱で対バン", text: "下北沢のライブハウスで対バン。若いバンドマンとアイドルが入り混じるフロアで、名前を覚えてもらった。", fx: function () {
            growFans(rr(1, 4)); S.hid.hp -= 6;
            return []; } },
        { rank: 2, title: "秋葉原の劇場で定期公演", text: "秋葉原の劇場系ライブハウスで定期公演。常連の顔ぶれが固定されてきて、コールも揃い始めた。", fx: function () {
            growFans(rr(2, 5)); S.st.talk = clamp(S.st.talk + 3, 1, 99);
            return [["トーク", 3]]; } }
      ],
      nagoya: [
        { rank: 3, title: "Dt.BLDで対バン", text: "大須のDt.BLD。キャパ120の小箱は満員で酸素が薄い。東海の猛者が集まるこの箱で、確かな爪痕を残した。", fx: function () {
            growFans(rr(2, 6)); S.industry = (S.industry || 0) + 2; S.hid.hp -= 6;
            return []; } },
        { rank: 2, title: "栄・久屋大通でフリーライブ", text: "栄の久屋大通公園で入場無料のフリーライブ。買い物帰りの家族連れまで足を止め、地元メディアにも写真が載った。", fx: function () {
            growFans(rr(1, 4)); growFollowers(rr(15, 50), rr(20, 80));
            return []; } },
        { rank: 2, title: "RAD HALLで定期公演", text: "栄のRAD HALLで定期公演。常連の顔が増え、東海の現場の空気にもすっかり慣れてきた。", fx: function () {
            growFans(rr(2, 5)); S.st.talk = clamp(S.st.talk + 3, 1, 99);
            return [["トーク", 3]]; } },
        { rank: 3, title: "地元FMラジオ出演", text: "名古屋の地元FMの深夜番組にゲスト出演。地元トークで盛り上がり、「あの子、名古屋の子なんだ」と地元ファンが増えた。", fx: function () {
            S.st.talk = clamp(S.st.talk + 5 * stMult(), 1, 99); growFans(rr(1, 4));
            return [["トーク", 5 * stMult()]]; } }
      ],
      osaka: [
        { rank: 3, title: "club MERCURYで対バン", text: "アメリカ村のclub MERCURY。キャパ80の超小箱、客との距離は1メートル。関西の現場の熱は近い。", fx: function () {
            growFans(rr(2, 6)); S.industry = (S.industry || 0) + 2; S.hid.hp -= 6;
            return []; } },
        { rank: 2, title: "心斎橋で定期公演", text: "心斎橋のライブハウスで定期公演。終わったあとのたこ焼きが沁みる。常連も少しずつ増えてきた。", fx: function () {
            growFans(rr(2, 5)); S.st.talk = clamp(S.st.talk + 3, 1, 99);
            return [["トーク", 3]]; } },
        { rank: 2, title: "アメ村でゲリラフリーライブ", text: "アメリカ村の三角公園前でゲリラフリーライブ。通りすがりの若者がスマホを向け、その場でフォローしてくれた。", fx: function () {
            growFans(rr(1, 4)); growFollowers(rr(15, 50), rr(20, 80));
            return []; } },
        { rank: 3, title: "関西の深夜バラエティ出演", text: "関西ローカルの深夜バラエティにゲスト出演。ツッコミに食らいつく姿勢がウケて、切り抜きが回った。", fx: function () {
            S.st.talk = clamp(S.st.talk + 5 * stMult(), 1, 99); growFans(rr(1, 4));
            return [["トーク", 5 * stMult()]]; } }
      ]
    };

    var IDOL_CHOICES = [
      { rank: 1, cond: function () { return true; }, title: "太客からのDM", tag: "誘惑イベント",
        text: "毎回最前列にいて、チェキも大量に買ってくれる太客からDM。「今度、個人的にご飯でもどう？運営には内緒で」",
        choices: [
          { label: "きっぱり断る", hint: "安全。でも少しメンタルに来る", fn: function () {
            S.st.mental = clamp(S.st.mental - 4, 1, 99);
            afterIdolChoice("丁寧に、でもはっきり断った。太客はそれ以来、最前列から姿を消した。少し寂しいが、これが正解のはず。", [["メンタル", -4]]); } },
          { label: "運営に相談する", hint: "正攻法。信頼が上がる", fn: function () {
            S.st.talk = clamp(S.st.talk + 4, 1, 99);
            afterIdolChoice("運営に相談したら「よく言ってくれた」と対応してくれた。プロとして扱ってもらえた気がして、少し誇らしい。", [["トーク", 4]]); } },
          { label: "こっそり会いに行く", hint: "お金と楽しさは得られる。バレたら終わり", fn: function () {
            S.hid.money = clamp(S.hid.money - 30, 0, 100); S.hid.scandal += 20; S.sin = "tsunagari"; S.pendingScandal = true; S.ota = Math.max(S.ota || 0, 1);
            afterIdolChoice("高級焼肉をごちそうになった。楽しかった。楽しかった分だけ、帰り道の足取りが重い。この秘密、墓まで持っていけるか？", [["金欠", -30]]); } }
        ] },
      { rank: 1, cond: function () { return S.hid.money >= 45; }, title: "生活費が足りない", tag: "金欠イベント",
        text: "給料日まであと2週間、口座残高は3桁。家賃と交通費で消える。バイトを増やすしかない。何で稼ぐ？",
        choices: [
          { label: "コンビニバイト", hint: "安全で堅実。稼ぎは少ない", fn: function () {
            S.hid.money = clamp(S.hid.money - 20, 0, 100); S.hid.hp -= 10;
            afterIdolChoice("深夜のコンビニバイトを開始。安全だが体はキツい。レジに立つたび「アイドルって大変だな」と思う。", []); } },
          { label: "メンエスで働く", hint: "時給は破格。客にバレたら即解雇", fn: function () {
            S.hid.money = clamp(S.hid.money - 55, 0, 100); S.hid.scandal += 28; S.sin = "menesu"; S.pendingScandal = true;
            afterIdolChoice("源氏名でメンエスに在籍した。稼ぎは段違いだ。ただし、客の顔を見るたび「ライブで見た顔じゃないか」と血の気が引く日々が始まった。", []); } },
          { label: "太客に頼る", hint: "早い。でも対価は重い", fn: function () {
            S.hid.money = clamp(S.hid.money - 40, 0, 100); S.hid.scandal += 18; S.sin = "tsunagari"; S.pendingScandal = true; S.ota = Math.max(S.ota || 0, 1);
            afterIdolChoice("太客に「困っている」と伝えたら、その場で封筒が渡された。中身は十分すぎる額。受け取った瞬間、もう後戻りできない関係が始まった気がした。太オタがついた――収入は安定するが、両刃の剣だ。", []); } }
        ] },
      { rank: 2, cond: function () { return true; }, title: "裏垢の誘惑", tag: "メンタルイベント",
        text: "深夜、レッスンの愚痴と運営への不満が頭の中で回り続ける。裏垢の投稿画面を開いてしまった。吐き出す？",
        choices: [
          { label: "思い切り吐き出す", hint: "スッキリする。特定リスクあり", fn: function () {
            S.st.mental = clamp(S.st.mental + 12, 1, 99); S.hid.scandal += 18; S.sin = "uraaka"; S.pendingScandal = true;
            afterIdolChoice("裏垢に全部吐いた。少しだけ息ができるようになった。……この言い回し、ファンが見たら気づくかな。まあ、気づかないだろう。多分。", [["メンタル", 12]]); } },
          { label: "我慢して寝る", hint: "安全。メンタルは削れる", fn: function () {
            S.st.mental = clamp(S.st.mental - 12, 1, 99);
            afterIdolChoice("投稿を下書きに保存して、スマホを伏せた。偉い。偉いけど、眠れるまで1時間かかった。", [["メンタル", -12]]); } }
        ] },
      { rank: 1, cond: function () { return true; }, title: "ファンからの繋がりDM", tag: "誘惑イベント",
        text: "同担っぽいアカウントからDM。「いつも応援してます。よかったら個人的に話しませんか？」文面の奥に、ファンの顔が浮かぶ。",
        choices: [
          { label: "無視する", hint: "アイドルの鑑", fn: function () {
            S.st.mental = clamp(S.st.mental + 3, 1, 99);
            afterIdolChoice("既読もつけずに流した。少しだけ胸が痛いが、ルールはルールだ。", [["メンタル", 3]]); } },
          { label: "つい返信してしまう", hint: "会話が弾む。でも一線を越えた", fn: function () {
            S.hid.scandal += 17; S.sin = "tsunagari"; S.st.mental = clamp(S.st.mental + 6, 1, 99); S.pendingScandal = true;
            afterIdolChoice("返信したら、会話が弾んでしまった。楽しい。楽しすぎて、スクショ1枚で全てが終わる事実を忘れそうになる。", [["メンタル", 6]]); } }
        ] },
      { rank: 2, cond: function () { return S.hid.hp <= 55; }, title: "体力が限界に近い", tag: "休息イベント",
        text: "立ちくらみが増えた。運営に「少し休みたい」と言うべきか、このまま突っ走るか。",
        choices: [
          { label: "正直に休みをもらう", hint: "動員は少し落ちるが体は回復", fn: function () {
            S.hid.hp = clamp(S.hid.hp + 35, 0, 100); S.st.fans = Math.max(0, S.st.fans - rr(2, 8));
            afterIdolChoice("1週間休んだ。SNSでは心配の声と「サボり」の声が半々。でも体は正直で、声の伸びが戻ってきた。", []); } },
          { label: "気合いで乗り切る", hint: "倒れたら終わり。でも今は止まれない", fn: function () {
            S.hid.hp -= 15; growFans(rr(1, 5));
            afterIdolChoice("気合いで乗り切った。ファンは「最近輝いてる」と言う。内側が削れていることには、誰も気づいていない。", []); } }
        ] },
      { rank: 3, regional: true, cond: function () { var idx = findStageIdx(regionalFesKey()); var minFol = S.base === "osaka" ? 20000 : 4000; return idx >= 0 && S.groupFollowers >= minFol && S.stageTier < idx; }, title: "フェス予選", tag: "フェス予選イベント", text: "", choices: [] },
      { rank: 3, cond: function () { var hi = findStageIdx("HOT STAGE"); return hi >= 0 && S.groupFollowers >= 45000 && S.stageTier < hi; }, title: "Road to TIF 出演争奪戦", tag: "フェス争奪戦イベント",
        text: "TIFは基本招待制。だが例外ルートがある――配信ポイントで争う『Road to TIF』式の出演争奪戦。勝ち抜けば一気にHOT STAGE級への扉が開く。全力で配信する？",
        choices: [
          { label: "配信で全力勝負する", hint: "体力と時間を溶かす。勝てばTIFへの道が開く", fn: function () {
            S.hid.hp -= 14;
            var win = Math.random() < 0.40 + (S.industry || 0) * 0.004 + S.st.talk * 0.002;
            if (win) {
              S.industry = (S.industry || 0) + 14;
              var hotDef = curStages()[findStageIdx("HOT STAGE")];
              if (hotDef && S.groupFollowers < hotDef.need) { S.groupFollowers = hotDef.need; S.followers += 6000; }
              afterIdolChoice("争奪戦を勝ち抜いた！！ポイント最終日に大逆転。TIF・HOT STAGEへの出演が決まった。", []);
            } else {
              S.st.mental = clamp(S.st.mental - 8, 1, 99);
              afterIdolChoice("最終日、わずかの差で敗れた。配信画面の向こうで泣いた。招待が届く側になるしかない――そう誓った。", [["メンタル", -8]]);
            } } },
          { label: "招待される側を目指す", hint: "地道に知名度と業界評価を積む", fn: function () {
            S.industry = (S.industry || 0) + 6;
            afterIdolChoice("争奪戦には出ず、ライブとメディア露出で実績を積んだ。TIFの招待は、こういう積み重ねの先にある。", []); } }
        ] },
      { rank: 2, cond: function () { return true; }, title: "センター争い", tag: "ポジションイベント",
        text: "新体制のフォーメーションが決まる。センターの座は一つ。同期の人気メンバーも狙っている。どうする？",
        choices: [
          { label: "センターを狙う", hint: "勝てば個人の伸びが跳ねる。負ければ悔しさが残る", fn: function () {
            var win = (S.st.sing + S.st.dance) / 2 >= 55 || Math.random() < 0.35;
            if (win) { S.position = "センター"; afterIdolChoice("センターに抜擢された！フォーメーションの真ん中で歌う自分の姿に、フロアの視線が集まる。個人の伸びが段違いになる予感がする。", []); }
            else { S.st.mental = clamp(S.st.mental - 6, 1, 99); afterIdolChoice("センターは同期に決まった。悔しいが、これが今の実力の差。次で取り返す。", [["メンタル", -6]]); } } },
          { label: "脇で支える", hint: "安定。運営からの信頼＝業界評価が上がる", fn: function () {
            S.position = "サイド"; S.industry = (S.industry || 0) + 5;
            afterIdolChoice("脇を固める役に回った。目立ちはしないが、運営の信頼は確実に上がった。", []); } }
        ] },
      { rank: 1, cond: function () { return S.ota === 2; }, title: "太オタのガチ恋", tag: "太オタイベント",
        text: "太オタの熱が上がりすぎている。最前列から一挙手一投足を見つめ、SNSの更新は全部チェック済み。「他のファンと話すな」と言わんばかりの空気が漂い始めた。どうする？",
        choices: [
          { label: "距離を取る", hint: "貢ぎは減るが、健全な関係に戻る", fn: function () {
            S.ota = 1; S.hid.money = clamp(S.hid.money + 10, 0, 100);
            afterIdolChoice("はっきり距離を取った。太オタはしばらく来なかったが、やがて「普通のファン」として戻ってきた。月収は少し下がったが、安心して眠れる。", []); } },
          { label: "今の関係を続ける", hint: "収入は安定。監視と繋がり疑惑は続く", fn: function () {
            S.hid.scandal += 10; S.sin = "tsunagari"; S.pendingScandal = true;
            afterIdolChoice("見て見ぬふりをした。貢ぎは安定している。だが、視線の圧と「あの二人、できてるらしい」という噂は、少しずつ広がっている。", []); } },
          { label: "運営に相談する", hint: "出禁になるかも。でも一番健全", fn: function () {
            S.ota = 0; S.st.fans = Math.max(0, S.st.fans - rr(2, 6));
            afterIdolChoice("運営に相談し、太オタは注意を受けた。最前列が一つ空いた。寂しいが、これが正しい距離感のはずだ。", []); } }
        ] },
      { rank: 2, cond: function () { return !!S.nameKept; }, title: "前世バレの危機", tag: "移籍イベント",
        text: "古参ファンの間で「この子、前のグループのあの子じゃない？」という噂が広がり始めた。同じ芸名で活動している以上、いつかはバレる話だった。どうする？",
        choices: [
          { label: "正直に認める", hint: "古参が沸く。炎上リスクは低い", fn: function () {
            S.nameKept = false; growFollowers(rr(60, 220), rr(20, 80)); S.industry = (S.industry || 0) + 4;
            afterIdolChoice("「そうです、前は別のグループにいました」。正直に話したら、古参ファンが一斉に沸いた。噂は「転生組」として好意的に広がっていく。", []); } },
          { label: "別人だと押し通す", hint: "バレなければ済む。特定班が動く", fn: function () {
            S.hid.scandal += 20; S.sin = "uraaka"; S.pendingScandal = true;
            afterIdolChoice("「別人です」と押し通した。信じたファンもいる。だが特定班の検証スレは、今夜も静かに伸び続けている。", []); } }
        ] },
      { rank: 1, cond: function () {
          /* 事務所の格で起きやすさが変わる：大手は管理が固く起きにくい、新興は緩く起きやすい。所属ごとに1回まで */
          if (S.producerLeakUsed || S.idolSpins < 2) return false;
          var p = S.agency === "big" ? 0.10 : S.agency === "start" ? 0.34 : 0.20;
          return Math.random() < p;
        }, title: "メンバーの告発ポスト", tag: "炎上イベント",
        text: "同じグループのメンバーが深夜、裏垢で告発した。「プロデューサーに『色管理』されてる。好きだって言われて、断れなかった。もう限界」――スクショと一緒に拡散され、まとめサイトにも載った。本人は翌朝から連絡がつかず、ライブにも現れない。グループを飛んだとみられている。運営の発表は「事実関係を確認中」のみ。動員は落ち、常連の足も遠のき始めている。自分はどうする？",
        choices: [
          { label: "距離を置く", hint: "「私は関与していません」と線引き。炎上の直撃は避けられるが…", fn: function () {
            S.producerLeakUsed = true;
            growFollowers(-rr(30, 90), -rr(60, 180)); growFans(-rr(2, 5));
            S.churnBoost = Math.max(S.churnBoost || 0, 1);
            S.hid.scandal += 4; if (!S.sin) S.sin = "tsunagari";
            S.st.mental = clamp(S.st.mental - 4, 1, 99);
            S.industry = Math.max(0, (S.industry || 0) - 3);
            S.producerFallout = S.agency === "start" ? 0.08 : 0.04;
            afterIdolChoice("「私は一切関与していません」。早めに線を引いたおかげで、炎上の直撃は避けられた。だが「仲間を見捨てた」という声もちらほら。飛んだメンバーとは、もう連絡がつかない。", [["メンタル", -4]]); } },
          { label: "メンバーを擁護する", hint: "「彼女の言うことは本当」と味方する。常連は一部離れるが、結束と業界評価は上がる", fn: function () {
            S.producerLeakUsed = true;
            growFollowers(rr(20, 70), -rr(40, 120)); growFans(-rr(3, 7));
            S.churnBoost = Math.max(S.churnBoost || 0, 1);
            S.hid.scandal += 6; if (!S.sin) S.sin = "tsunagari"; S.pendingScandal = true;
            S.st.mental = clamp(S.st.mental + 5, 1, 99);
            S.industry = (S.industry || 0) + 8;
            S.producerFallout = 0.08;
            afterIdolChoice("「彼女が嘘をつく理由がない」。メンバーをかばう投稿をした。運営寄りに見えた一部の常連は離れたが、残ったメンバーとの結束は固くなり、業界内では「筋を通した」と評価された。ただし炎上の火種は、まだ消えていない。", [["メンタル", 5]]); } },
          { label: "何も言わない", hint: "運営の対応に委ねる。事務所の格で結末が変わる", fn: function () {
            S.producerLeakUsed = true;
            S.churnBoost = Math.max(S.churnBoost || 0, 1);
            if (S.agency === "big") {
              growFollowers(-rr(10, 40), -rr(30, 80)); growFans(-rr(1, 3));
              S.industry = (S.industry || 0) + 2;
              S.producerFallout = 0.03;
              afterIdolChoice("何も言わず、運営の対応を待った。大手の運営は即座に謝罪文を出し、プロデューサーの異動まで発表した。火消しは見事で、被害は最小限に収まった。飛んだメンバーの席だけが、ぽっかり空いている。", []);
            } else if (S.agency === "start") {
              growFollowers(-rr(80, 200), -rr(150, 380)); growFans(-rr(5, 10));
              S.hid.scandal += 10; if (!S.sin) S.sin = "tsunagari";
              S.industry = Math.max(0, (S.industry || 0) - 8);
              S.producerFallout = 0.22;
              afterIdolChoice("何も言わなかった。だが運営も何も言わなかった。「確認中」のまま1週間。言い訳めいた投稿が火に油を注ぎ、炎上は拡大。別のメンバーの告発まで飛び出し始めている――このままだと、グループごと持っていかれる。", []);
            } else {
              growFollowers(-rr(40, 110), -rr(80, 220)); growFans(-rr(3, 6));
              S.hid.scandal += 6; if (!S.sin) S.sin = "tsunagari";
              S.industry = Math.max(0, (S.industry || 0) - 2);
              S.producerFallout = 0.11;
              afterIdolChoice("何も言わず、運営の対応を待った。謝罪文は出たが遅く、内容も曖昧。炎上はしばらくくすぶり続け、動員の戻りは鈍い。飛んだメンバーの穴は、思ったより大きい。", []);
            } } }
        ] },
      { rank: 1, cond: function () { return S.age >= 24; }, title: "卒業の空気", tag: "年齢イベント",
        text: "運営との面談で「今後の進路」の話が出た。同期は次々と卒業していく。明確に言われたわけではない。でも、年齢の区切りを静かに促されている気がする。",
        choices: [
          { label: "まだ辞めない", hint: "現役続行。メンタルの消耗は大きい", fn: function () {
            S.st.mental = clamp(S.st.mental - 8, 1, 99);
            afterIdolChoice("「まだ辞めません」と言い切った。運営は頷いたが、その目には少しだけ驚きがあった。ここから先は、年齢と戦う活動になる。", [["メンタル", -8]]); } },
          { label: "卒業を決める", hint: "自分の意思で区切りをつける", fn: function () {
            endGame({ name: "卒業を決断", text: "促される前に、自分で決めた。卒業ライブでは「アイドルでいられて幸せでした」と笑って言えた。年齢の壁は、最後は自分で越えるものだったのかもしれない。" }); } }
        ] }
    ];

    function afterIdolChoice(text, deltas) {
      var bf = S.followers, bn = S.st.fans;
      updateIncome();
      growFollowers(rr(8, 40), rr(15, 90));
      if (S.buzz.on) { var rg2 = rushGain(); growFollowers(rg2[0], rg2[1]); }
      if (S.pendingScandal && S.hid.scandal >= 40) S.churnBoost = Math.max(S.churnBoost || 0, 1);
      applyFanChurn({});
      renderHUD();
      famePlus(bf, bn);
      showCard("選択結果", "選んだのは自分", text + churnNoteHtml(), deltaChips(deltas.map(function (d) { return { name: d[0], v: d[1] }; })));
      setMain("スピン", true);
      postSpinChecks();
    }

    function survivalEnding() {
      var f = S.st.fans, s = S.st.sing;
      if (f <= 3) return { name: "ファン1人のまま伝説化", text: "最後までファンはほぼ1人だった。だがその1人は全てのライブに来た。卒業ライブの日、フロアのその人が泣いた。数字じゃない何かを、確かに手に入れた人生だった。" };
      if (f >= 380 && s >= 70 && Math.random() < 0.35) return { name: "ソロでバズって武道館へ", text: "切り抜き動画がバズり、ソロでの活動が一気に拡大。気づけば武道館ワンマンのステージに立っていた。地下の小さな箱で過ごした日々が、全ての土台になっている。" };
      if (f >= 320) return { name: "有名グループへ移籍", text: "実力が認められ、有名グループへの移籍が発表された。地下時代のファンへの感謝を語ったブログが、静かにバズった。アイドル生活は、次のステージで続いていく。" };
      if (f >= 130 && Math.random() < 0.3) return { name: "水揚げで結婚・卒業", text: "長年の太客……いや、今では大切な人と結婚することになった。卒業ライブは祝福ムード一色。「アイドルを卒業して、幸せになります」という言葉に嘘はなかった。" };
      if (Math.random() < 0.5) return { name: "やりたいことが見つかって卒業", text: "活動の中で「本当にやりたいこと」が見つかった。卒業ライブでは笑顔で手を振った。地下アイドルだった日々は、人生の無駄な寄り道ではなかったと胸を張って言える。" };
      return { name: "卒業後、プロデューサーとして成功", text: "卒業後は古巣の運営側に回り、後輩グループをプロデュース。現場を知る人間が作るグループは強い、と評判になった。アイドルとしての日々が、今度は作る側の武器になった。" };
    }
    /* 完走時の結末開示：大成功は一発告知、それ以外（水揚げ判断含む）はリーチ */
    function finalizeEnding() {
      var e = survivalEnding();
      var isBig = e.name.indexOf("移籍") >= 0 || e.name.indexOf("武道館") >= 0;
      if (isBig) {
        ippatsuFx(false).then(function () { sfx("fanfare"); endGame(e); });
      } else {
        playReach(pick([1, 2, 2, 3])).then(function () { endGame(e); });
      }
    }

    /* ===== 転生（移籍）直後の専用イベント：古巣や前グループのファンが絡む ===== */
    var TRANSFER_EVENTS = [
      { rank: 3, title: "古巣グループと対バン", text: "移籍後、初の大きな対バン。相手は古巣のグループだった。楽屋前で元メンバーと目が合う。「お互い、頑張ろう」――ステージでは一切手加減なし。古巣のファンも、新しい看板の自分を見に来ていた。", fx: function () {
          growFans(rr(3, 7)); S.industry = (S.industry || 0) + 8; growFollowers(rr(30, 120), rr(10, 40));
          return []; } },
      { rank: 3, title: "前グループのファンが来てくれた", text: "チェキ会の列に、前所属の頃からの常連の顔。「グループが変わっても、推しは変わらないんで」。その一言で、新しい場所でもやっていける気がした。", fx: function () {
          growFans(rr(3, 8)); S.st.mental = clamp(S.st.mental + 6, 1, 99);
          return [["メンタル", 6]]; } },
      { rank: 2, title: "移籍ニュースの反響", text: "移籍を報じたニュース記事がSNSで回り、「転生組」として紹介された。古巣時代を知らない層にも名前が届き、フォロワーが静かに増えていく。", fx: function () {
          S.st.talk = clamp(S.st.talk + 3, 1, 99); S.industry = (S.industry || 0) + 5; growFollowers(rr(40, 160), rr(15, 60));
          return [["トーク", 3]]; } },
      { rank: 2, title: "古巣の卒業ライブに呼ばれた", text: "古巣の現メンバーの卒業ライブに、サプライズゲストとして呼ばれた。古巣の曲を一緒に歌うと、フロアから大きな歓声。転生しても、古巣との縁は切れていなかった。", fx: function () {
          growFans(rr(2, 6)); S.st.mental = clamp(S.st.mental + 5, 1, 99);
          return [["メンタル", 5]]; } }
    ];
    function buildTransferQueue() {
      var pool = TRANSFER_EVENTS.slice();
      var q = [];
      while (pool.length && q.length < 3) q.push(pool.splice(rnd(pool.length), 1)[0]);
      return q;
    }

    /* ===== 楽曲の反響：リリース後に初めて質が判明する ===== */
    function doSongReveal() {
      var sg = S.song;
      if (!sg) return;
      sg.revealed = true;
      S.idolSpins++;
      var from = S.days, gain = idolDaysGain();
      S.days += gain;
      S.age = 18 + Math.floor(S.days / 365);
      countUpDays(from, S.days, "+" + gain.toLocaleString() + "日");
      S.nextHeat = drawNextHeat();
      var bf = S.followers, bn = S.st.fans;
      var titles = ["正直、厳しい反響", "まずまずの反響", "これは良い曲！", "神曲だった！！"];
      var texts = [
        "新曲『" + sg.name + "』は、現場でもSNSでも静かだった。楽曲の力不足は否めない。次の曲に懸けるしかない。",
        "新曲『" + sg.name + "』は無難な反響。刺さる人には刺さるが、広がりは限定的だった。",
        "新曲『" + sg.name + "』が評判だ。ライブで盛り上がり、切り抜きも回り始めた。良い曲は、ちゃんと届く。",
        "新曲『" + sg.name + "』がバズった！！ 切り抜きが止まらず、初見のフォロワーが雪崩のように増えていく。神曲は人生を変える。"
      ];
      if (sg.tier === 3) { var g3 = Math.round(rr(900, 2600) * (1 + curLv() * 0.3)); growFollowers(g3, Math.round(g3 * 1.6)); growFans(rr(8, 22)); S.industry = (S.industry || 0) + 6; }
      else if (sg.tier === 2) { growFollowers(rr(150, 450), rr(250, 700)); growFans(rr(2, 6)); }
      else if (sg.tier === 1) { growFollowers(rr(20, 80), rr(30, 120)); growFans(rr(0, 2)); }
      else { growFollowers(rr(-30, 10), rr(-40, 20)); }
      updateIncome();
      applyFanChurn({ slump: sg.tier === 0 });
      renderHUD();
      famePlus(bf, bn);
      if (sg.tier === 3) { sfx("fanfare"); try { flashyBurst(5, "神曲バズ！！"); } catch (e) {} }
      else if (sg.tier === 2) { sfx("upgrade"); try { flashyBurst(2, "良曲！"); } catch (e) {} }
      else if (sg.tier === 0) { sfx("warn"); }
      showCard("楽曲ガチャ結果", titles[sg.tier], texts[sg.tier], "");
      setMain("スピン", true);
      postSpinChecks();
      if (S.phase === "idol") yochiyomi();
    }

    function spinIdol() {
      /* 舞台の格上げが控えていたら、このスピンは格上げイベントに使う */
      if (S.pendingStage) { S.pendingStage = false; doStageUp(); return; }
      /* 未開示の楽曲があれば、このスピンはリリース反響の開示に使う */
      if (S.song && !S.song.revealed) { doSongReveal(); return; }
      /* === 抽選はすべて先に確定させる === */
      var death = rollDeath();
      var calamity = death ? null : agencyCalamity();
      var willStartST = false;
      if (!death && !calamity && !S.buzz.on) {
        willStartST = Math.random() < 0.10 || (S.nextHeat >= 4 && Math.random() < 0.5);
      }
      var evChoice = null, evPlain = null;
      if (!death && !calamity) {
        if (S.transferQueue && S.transferQueue.length && Math.random() < 0.85) {
          evPlain = S.transferQueue.shift();
        } else if (Math.random() < 0.38) {
          var avail = IDOL_CHOICES.filter(function (c) { return c.cond(); });
          if (avail.length) evChoice = pick(avail);
        }
        if (!evChoice && !evPlain) {
          var pool = IDOL_PLAIN.concat(BASE_PLAIN_EVENTS[S.base || "tokyo"] || []).filter(function (e) { return !e.cond || e.cond(); });
          if (!pool.length) pool = IDOL_PLAIN;
          if (S.nextHeat >= 3 && Math.random() < 0.5) {
            var good = pool.filter(function (e) { return e.rank >= 3; });
            if (good.length) pool = good;
          }
          evPlain = pick(pool);
        }
      }
      if (evChoice && evChoice.regional) evChoice = regionalQualifierEvent();
      var rank = death || calamity ? 0 : willStartST ? 4 : evChoice ? evChoice.rank : evPlain.rank;
      var heat = drawHeat(rank, S.nextHeat);
      var giji = 0;
      if (!death && !calamity) {
        if (heat >= 4) giji = Math.random() < 0.45 ? (Math.random() < 0.35 ? 2 : 1) : 0;
        else if (heat >= 3) giji = Math.random() < 0.3 ? 1 : 0;
        else if (Math.random() < 0.07) giji = 1;
      }

      S.busy = true;
      playSpinFx({ heat: heat, giji: giji, finals: finalsFor(rank, !!death) }).then(function () {
        S.busy = false;
        if (death) { ippatsuFx(true).then(function () { endGame(death); }); return; }
        if (calamity) { sfx("warn"); vib([60, 40, 60]); endGame(calamity); return; }

        /* === ここから結果を適用 === */
        S.idolSpins++;
        var stMsg = null;
        if (willStartST) {
          S.buzz.on = true; S.buzz.left = 4;
          stMsg = "start";
        } else if (S.buzz.on) {
          S.buzz.left--;
          if (S.buzz.left <= 0) {
            if (Math.random() < 0.6) { S.buzz.left = 4; stMsg = "continue"; }
            else { S.buzz.on = false; stMsg = "end"; }
          }
        }
        S.age = 18 + Math.floor(S.days / 365);
        var from = S.days;
        var gain = idolDaysGain();
        S.days += gain;
        /* 年齢の壁：明確な上限はないが、年齢とともに体力がじわじわ落ちる */
        S.age = 18 + Math.floor(S.days / 365);
        if (S.age >= 30) S.hid.hp -= 7; else if (S.age >= 27) S.hid.hp -= 4;
        S.hid.hp -= rr(3, 4); /* 活動の蓄積疲労 */
        /* 太オタ：ガチ恋化と、それに伴う疑惑リスク */
        if (S.ota === 1 && Math.random() < 0.16) { S.ota = 2; cutin("太オタがガチ恋化…！", "warn"); }
        if (S.ota === 2) { S.hid.scandal = clamp(S.hid.scandal + 4, 0, 100); if (!S.sin) S.sin = "tsunagari"; }
        /* 月収の更新と、金欠・メンタルへの影響 */
        updateIncome();
        if (S.income.yen >= 90000) S.hid.money = clamp(S.hid.money - 7, 0, 100);
        else if (S.income.yen <= 20000) S.hid.money = clamp(S.hid.money + 6, 0, 100);
        if (S.income.yen >= 120000 && Math.random() < 0.4) S.st.mental = clamp(S.st.mental + 2, 1, 99);
        S.nextHeat = drawNextHeat();
        countUpDays(from, S.days, "+" + gain.toLocaleString() + "日");
        if (stMsg === "start") cutin("大バズりラッシュ突入！", "fanfare");
        else if (stMsg === "continue") cutin("大バズりラッシュ継続！！", "fanfare");
        else if (stMsg === "end") cutin("大バズりラッシュ終了", null);

        if (evChoice) {
          if (S.income) S.income.fresh = false; /* 選択肢の提示カードでは月収パネルを出さない（結果カードで都度表示する） */
          renderHUD();
          showCard(evChoice.tag, evChoice.title, evChoice.text, "");
          showChoices(evChoice.choices.map(function (c) {
            return { label: c.label, hint: c.hint, fn: c.fn };
          }));
          return;
        }
        var bf2 = S.followers, bn2 = S.st.fans;
        var chips = evPlain.fx() || [];
        var baseGain = Math.round((evPlain.rank >= 3 ? rr(25, 90) : evPlain.rank === 2 ? rr(12, 55) : rr(0, 18)) * (1 + curLv() * 0.28 + (S.industry || 0) * 0.006));
        growFollowers(baseGain, Math.round(baseGain * (1.5 + Math.random() * 2)));
        if (S.buzz.on) { var rg1 = rushGain(); growFollowers(rg1[0], rg1[1]); }
        S.hid.money = clamp(S.hid.money + rr(2, 8), 0, 100);
        /* 常連の自然減：この月の終わりに一部が離脱する（人気の陰りがあれば加速） */
        applyFanChurn({ slump: S.followers < bf2 });
        renderHUD();
        famePlus(bf2, bn2);
        var chipHtml = chips.filter(function (c) { return c[0] !== "ファン"; }).map(function (c) { return { name: c[0], v: c[1] }; });
        showCard("アイドル活動", evPlain.title, evPlain.text + churnNoteHtml(), deltaChips(chipHtml));
        setMain("スピン", true);
        postSpinChecks();
        if (S.phase === "idol") yochiyomi();
      });
    }

    function postSpinChecks() {
      if (S.phase !== "idol") return;
      if (S.hid.hp <= 0) {
        endGame({ name: "病んで活動休止→フェードアウト", text: "体と心が限界を迎え、活動休止が発表された。「復帰を目指して療養中」という告知が出たまま、公式の更新は止まった。気づけばプロフィールから名前が消えていた。" });
        return;
      }
      if (S.st.mental <= 5) {
        endGame({ name: "病んで活動休止→フェードアウト", text: "ある朝、レッスン場に行く足が動かなくなった。活動休止の発表後、復帰の告知は二度と出なかった。アイドル生活は静かに幕を閉じた。" });
        return;
      }
      /* リスキーな選択をした直後は晒し判定をリーチ演出で（続きの判定はリーチ側で再開） */
      if (S.pendingScandal && S.hid.scandal >= 50) {
        scandalReach();
        return;
      }
      S.pendingScandal = false;
      var sc = scandalCheck(false);
      if (sc === true) return;
      if (sc === "nearmiss") renderHUD();
      postSpinTail();
    }

    function postSpinTail() {
      if (S.phase !== "idol") return;
      /* 告発事件の余波：告発が連鎖すると、グループごと解散に至る */
      if ((S.producerFallout || 0) > 0) {
        var fr2 = S.producerFallout; S.producerFallout = 0;
        if (Math.random() < fr2) {
          endGame({ name: "メンバー連帯解散", text: "告発は一人では終わらなかった。第二、第三のメンバーが「私も同じ目にあった」と声を上げ、プロデューサーの問題はグループ全体のスキャンダルに発展した。運営は活動休止を発表し、そのまま解散へ。飛んだ最初のメンバーの投稿が、全ての始まりだった。" });
          return;
        }
      }
      if (S.st.fans <= 2) { S.zeroFansStreak++; } else { S.zeroFansStreak = 0; }
      if (S.zeroFansStreak >= 3 && S.agency !== "big") {
        endGame({ name: "チェキ列ゼロが続きリストラ", text: "チェキ会で自分の列だけが空いている日が続いた。ある日運営に呼ばれ、「来月で契約終了で」と告げられた。最後のライブに来てくれたファンは、数えるのが辛い人数だった。" });
        return;
      }
      var cst = curStages();
      if (!S.pendingStage && S.stageTier + 1 < cst.length && S.groupFollowers >= cst[S.stageTier + 1].need) {
        S.pendingStage = true;
      }
      if (S.idolSpins >= S.maxIdolSpins) {
        finalizeEnding();
        return;
      }
      renderHUD();
    }

    /* ================= デビューまでスキップ ================= */
    function waitMs(ms) {
      return new Promise(function (res) { setTimeout(res, RM ? Math.min(ms, 80) : ms); });
    }
    function skipSchool() {
      for (var step = S.schoolStep; step <= 5; step++) {
        var death = rollDeath();
        if (death) return death;
        if (step === 1) {
          var c = rnd(3);
          if (c === 0) { var g1 = S.birth.wealth >= 40 ? 12 : 6; if (S.birth.wealth < 40) S.hid.money = clamp(S.hid.money + 10, 0, 100); S.st.dance += g1; }
          else if (c === 1) { var g2 = S.birth.wealth >= 40 ? 12 : 6; if (S.birth.wealth < 40) S.hid.money = clamp(S.hid.money + 10, 0, 100); S.st.sing += g2; }
          else { S.st.talk += 8; S.st.mental += 6; }
          S.age = 10;
        } else if (step === 3) {
          var c2 = rnd(3);
          if (c2 === 0) { S.st.sing += 8; S.st.mental += 4; }
          else if (c2 === 1) { S.st.dance += 8; S.st.looks += 3; }
          else { S.st.talk += 7; }
          S.age = 14;
        } else {
          var poolIdx = step === 0 ? [0] : step === 2 ? [1, 2] : [3, 4, 5];
          var ev = SCHOOL_PLAIN[pick(poolIdx)];
          S.age = ev.age;
          ev.fx.forEach(function (f) { S.st[f[0]] = clamp(S.st[f[0]] + f[1], 1, 99); });
          if (ev.fol) growFollowers(ev.fol(), 0);
        }
        S.schoolStep++;
      }
      return null;
    }
    function autoJoinAgency() {
      ensureBase();
      var r = Math.random();
      var eye = 0;
      var kind = r < 0.34 ? "big" : r < 0.72 ? "mid" : "start";
      if (kind === "big") {
        if (Math.random() < 0.55) {
          joinAgency("big", "大手事務所", 60, "オーディションを駆け足で受けたら、まさかの合格。有名グループの新メンバーに決まった。大きな箱、最初からいるファン、そして鉄の規律。繋がりがバレたら、その日で終わる。");
          return;
        }
        S.st.mental = clamp(S.st.mental - 15, 1, 99);
        S.age += 1;
        kind = Math.random() < 0.5 ? "mid" : "start";
      }
      if (kind === "mid") joinAgency("mid", "中堅地下事務所", 15, "中堅の地下事務所に所属が決まった。大きな箱ではないが、毎週末ライブがある。ここから地道に積み上げていく。");
      else joinAgency("start", "スタートアップ事務所", 3, "立ち上げたばかりの事務所に入った。レッスン場はレンタルスタジオ、ファンはまだ片手で数えられる。でも全員が本気だった。");
    }
    function runSkip() {
      if (!S || skipping || S.busy || FXBUSY) return;
      if (["birth", "school", "entry", "agency"].indexOf(S.phase) < 0) return;
      skipping = true;
      var box = $("choices");
      box.classList.remove("on"); box.innerHTML = "";
      S.pendingChoice = null;
      $("btn-main").classList.remove("hidden");
      setMain("スキップ中…", false);
      updateSkipBtn();
      var seq = Promise.resolve();
      if (S.phase === "birth") {
        if (S.birthIdx === 0) rollBirth();
        S.birthIdx = 6;
        showBirthCard(6);
        renderHUD();
        seq = seq.then(function () { return waitMs(1200); });
      }
      seq = seq.then(function () {
        if (!S || S.phase === "end") return null;
        if (S.phase === "birth") S.phase = "school";
        if (S.phase === "school") {
          var death = skipSchool();
          if (death) {
            skipping = false;
            ippatsuFx(true).then(function () { endGame(death); });
            return null;
          }
          S.phase = "entry";
          S.age = Math.max(S.age, 18);
          renderHUD();
          showCard("入口イベント", pick(ENTRIES).title, "駆け足でここまで来た。あとは事務所だけ――それも流れで決めてしまう。", "");
          return waitMs(750);
        }
        return null;
      }).then(function () {
        if (!S || (S.phase !== "entry" && S.phase !== "agency")) return;
        S.phase = "agency";
        autoJoinAgency();
        return waitMs(600);
      }).then(function () {
        if (!S || S.phase !== "debut") return;
        debutLive();
        skipping = false;
        updateSkipBtn();
      });
    }

    /* ================= main loop ================= */
    function spin() {
      if (!S || S.busy || S.pendingChoice) return;
      $("fame-plus").textContent = "";
      if (S.phase === "birth") spinBirth();
      else if (S.phase === "school") spinSchool();
      else if (S.phase === "entry") { /* entryは自動でagency表示へ */ }
      else if (S.phase === "agency") showAgencyChoices();
      else if (S.phase === "debut") debutLive();
      else if (S.phase === "idol") spinIdol();
    }

    function startGame() {
      ac(); // ユーザージェスチャ内でAudioContextを解放
      S = newState();
      /* 新しい人生は0歳から。転生（移籍）のキャリアは前の人生の中で完結している */
      try { careerData = loadCareer(); } catch (e) {}
      document.body.classList.remove("st-on");
      $("screen-title").classList.add("hidden");
      $("screen-zukan").classList.add("hidden");
      $("screen-result").classList.remove("on");
      $("result-actions").classList.add("hidden");
      $("stage").classList.remove("hidden");
      $("hud").classList.add("on");
      $("days-num").textContent = "0";
      $("days-plus").textContent = "";
      $("fame-plus").textContent = "";
      renderHUD();
      showBirthCard(0);
      setMain("パラメータをめくる", true);
      window.scrollTo({ top: 0 });
    }

    $("btn-main").addEventListener("click", function () {
      if (FXBUSY) { skipFx(); return; }
      if (!S) { startGame(); return; }
      spin();
    });
    $("stage").addEventListener("click", function () {
      if (FXBUSY) skipFx();
    });
    $("btn-skip").addEventListener("click", function () { runSkip(); });
    $("btn-again").addEventListener("click", function () {
      if (FXBUSY) { skipFx(); return; }
      startGame();
    });
    $("btn-reinc").addEventListener("click", function () {
      if (FXBUSY) { skipFx(); return; }
      doTransfer();
    });
    $("btn-retire").addEventListener("click", function () {
      if (FXBUSY) { skipFx(); return; }
      onRetire();
    });
    $("btn-zukan").addEventListener("click", function () { showZukan(); });
    $("btn-zukan-close").addEventListener("click", function () { hideZukan(); });
    $("btn-share").addEventListener("click", function () {
      if (!S || !S.ending) return;
      var reincShare = S.transfers > 0 ? "\n転生（移籍）" + S.transfers + " 回" : "";
      var text = "地下アイドルスロット結果\n結末は『" + S.ending.name + "』（拠点：" + baseNameOf(S.base) + "）\n個人フォロワー " + S.followers.toLocaleString() + "人／最大ファン（通算） " + S.peakFans.toLocaleString() + "人／通算最高の舞台『" + (S.careerStageName || curStageName()) + "』" + reincShare + "\n（アイドル生活 通算" + S.days.toLocaleString() + "日）お前はどこまで伸ばせる？\n#地下アイドルスロット\n制作 @fukusosu_world";
      window.open("https://twitter.com/intent/tweet?text=" + encodeURIComponent(text), "_blank", "noopener");
    });
    $("btn-save").addEventListener("click", function () {
      if (!S || !S.ending) return;
      var cv = $("card-canvas"), ctx = cv.getContext("2d");
      var dark = window.matchMedia("(prefers-color-scheme: dark)").matches;
      ctx.fillStyle = dark ? "#241222" : "#ffffff";
      ctx.fillRect(0, 0, 1200, 630);
      ctx.strokeStyle = "#e0245e"; ctx.lineWidth = 10;
      ctx.strokeRect(14, 14, 1172, 602);
      ctx.fillStyle = dark ? "#fbeef5" : "#33182a";
      ctx.textAlign = "center";
      ctx.font = "800 34px 'M PLUS Rounded 1c', sans-serif";
      ctx.fillText("地下アイドルスロット", 600, 92);
      ctx.font = "800 30px 'M PLUS Rounded 1c', sans-serif";
      ctx.fillStyle = "#e0245e";
      ctx.fillText("『" + S.ending.name + "』", 600, 168);
      ctx.font = "700 30px 'M PLUS Rounded 1c', sans-serif";
      ctx.fillStyle = dark ? "#c79bb4" : "#7a5570";
      ctx.fillText("個人フォロワー", 600, 250);
      ctx.font = "800 110px 'M PLUS Rounded 1c', sans-serif";
      ctx.fillStyle = "#e0245e";
      ctx.fillText(S.followers.toLocaleString() + "人", 600, 385);
      ctx.font = "800 32px 'M PLUS Rounded 1c', sans-serif";
      ctx.fillStyle = dark ? "#fbeef5" : "#33182a";
      ctx.fillText(fameRank(S.ending.death) + (S.ending.death ? "｜享年" + S.age + "歳" : "｜通算最高の舞台『" + (S.careerStageName || curStageName()) + "』"), 600, 465);
      ctx.font = "700 25px 'M PLUS Rounded 1c', sans-serif";
      ctx.fillStyle = dark ? "#c79bb4" : "#7a5570";
      ctx.fillText("最大ファン" + S.peakFans.toLocaleString() + "人 / グループフォロワー" + S.groupFollowers.toLocaleString() + "人 / アイドル生活" + S.days.toLocaleString() + "日", 600, 522);
      ctx.fillText("容姿" + S.st.looks + " / 歌唱" + S.st.sing + " / ダンス" + S.st.dance + " / トーク" + S.st.talk + " / ファン" + S.st.fans + "人", 600, 556);
      ctx.font = "700 24px 'M PLUS Rounded 1c', sans-serif";
      ctx.fillText((S.transfers > 0 ? "転生（移籍）" + S.transfers + "回／アイドル生活通算" + S.days.toLocaleString() + "日　" : "") + "制作 @fukusosu_world", 600, 580);
      /* ダウンロード属性つきリンクの自動クリックは、スマホのアプリ内ブラウザや
         サンドボックス内では無反応になることが多い。生成した画像をその場で
         プレビュー表示し、長押し保存／共有シート／ダウンロードの3通りから
         保存できるようにする。 */
      lastCardUrl = cv.toDataURL("image/png");
      $("save-img").src = lastCardUrl;
      $("save-msg").classList.add("hidden");
      $("save-ov").classList.remove("hidden");
    });
    var lastCardUrl = "";
    function saveMsg(text) {
      var m = $("save-msg");
      m.textContent = text;
      m.classList.remove("hidden");
    }
    function cardFile() {
      /* dataURL→File は同期変換できるので、共有ボタンのタップ直後に
         そのまま navigator.share へ渡せる（ユーザー操作の有効期限切れを防ぐ） */
      var parts = lastCardUrl.split(",");
      var mime = ((parts[0].match(/:(.*?);/) || [])[1]) || "image/png";
      var bin = atob(parts[1] || "");
      var arr = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      return new File([arr], "chika-idol-result.png", { type: mime });
    }
    $("btn-save-share").addEventListener("click", function () {
      if (!lastCardUrl) return;
      if (!navigator.share) {
        saveMsg("この環境では共有が使えません。画像を長押しして保存してください。");
        return;
      }
      var data = null;
      try {
        var f = cardFile();
        data = { files: [f] };
        if (navigator.canShare && !navigator.canShare(data)) data = null;
      } catch (e) { data = null; }
      if (!data) {
        saveMsg("この環境では画像の共有が使えません。画像を長押しして保存してください。");
        return;
      }
      navigator.share(data).catch(function () { /* キャンセル時は何もしない */ });
    });
    $("btn-save-dl").addEventListener("click", function () {
      if (!lastCardUrl) return;
      var a = document.createElement("a");
      a.download = "chika-idol-result.png";
      a.href = lastCardUrl;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      saveMsg("ダウンロードが始まらない場合は、画像を長押しして保存してください。");
    });
    $("btn-save-close").addEventListener("click", function () {
      $("save-ov").classList.add("hidden");
    });
    $("save-ov").addEventListener("click", function (ev) {
      if (ev.target === $("save-ov")) $("save-ov").classList.add("hidden");
    });

    // 初期表示
    try { renderTitleCareer(); } catch (e) {}
    showCard("遊び方", "タップで人生が進む", "下のボタンでスピン。出生ガチャ→学生時代→事務所選択→デビューの順に人生が圧縮されて進みます。能力パラメータ（容姿・歌唱・ダンス・トーク・メンタル・運）はプレイ中ずっと数字で表示され、スピンごとの増減も「+5」「−3」のチップで都度出ます。金欠度・やらかし度・体力のような裏パラメータだけは数字で見えず、危険域に入ると警告が出ます。勝負は知名度（個人・グループのフォロワー数）とファン人数。舞台の格は拠点ごとに実在ベース：東京は小箱→O-nest→O-WEST→O-EAST→Zepp、名古屋はDt.BLD→伏見ライオンシアター→RAD HALL→ReNY→DIAMOND HALL→Zepp Nagoya、大阪はclub MERCURY→BEYOND→SUNHALL→BIGCAT→GORILLA HALL→なんばHatch→Zepp Osaka Baysideの順に動員の壁があり、地方拠点は到達に必要なフォロワー数が東京より低め（名古屋≒0.7倍／大阪≒0.8倍目安）になっている。ただしTIFや武道館のような全国区の舞台は全拠点共通の高難度目標で、地方から全国区へ駆け上がる物語も作れる。ドーム公演は拠点ごとの凱旋ドーム（東京ドーム／バンテリンドーム ナゴヤ／京セラドーム大阪）だ。フェスはアイドル甲子園（登竜門）→関ケ原・超NATSUZOME（中堅大型）→TIF／@JAM EXPO（最高峰・基本招待制）。TIFにはRoad to TIF式の争奪戦、関ケ原には予選会という例外ルートもある。エクストロメやアラモードのような小規模でも名声の高い枠は、フォロワーより業界評価が伸びる。到達した舞台（例：TIF HOT STAGE）は結果画面に残ります。デビュー前は「デビューまでスキップ」で一気に進められます。活動中は月収がスピンのたびに結果カードへ都度表示されます。地下アイドルの月収はチェキ売上のバックだけ――チェキ1枚1,500円、本人の取り分は3割（1枚450円）で、ライブ収入や物販は事務所の売上なので月収には入りません。チェキ枚数は常連（ファン）数が土台です（常連の来場分＋新規客分＋太オタのまとめ買い）。そして常連は増えるだけでなく、推し変や生活の変化で毎月少しずつ離脱します。活動が少ない月・炎上の直後・年齢が上がる時期・人気が落ち込む時期は離脱が加速し、常連が減れば翌月以降のチェキと月収も連動して下がります。ファンの増減はマイナスの月も含めて都度表示され、結果画面にはピーク時の「最大ファン数」が記録として残ります。バイト収入は月収とは別枠（生活費の足し）です。知名度ボックスにも月収は常時表示され、金欠やメンタルにも影響します。デビュー曲などの楽曲はガチャで決まり、質は手応えだけ先に分かり、本当の反響はリリース後に判明します（神曲は段違いにバズります）。太オタがつくと収入と動員は安定しますが、ガチ恋化すると監視や繋がり疑惑のリスクが上がる両刃の存在です。メンバーがプロデューサーの「色管理」をSNSで告発してグループを飛ぶような事件も起こります。距離を取るか、メンバーを擁護するか、黙って運営に委ねるかで炎上の広がり方が変わり、告発が連鎖すれば連帯解散に至ることもあります（事務所の格によって起きやすさも後処理も違います）。到達した結末と舞台は、タイトル画面の「結末図鑑」に記録されていきます。結果画面では、運が良ければ別の事務所から移籍の声がかかることがあります。その時だけ「転生する」で、0歳に戻るのではなく事務所／グループを変えて再デビューできます。年齢とアイドル生活の日数は継続し、個人フォロワーとファン（常連）は一部だけ引き継がれます。全員はついてきません――移籍先のコンセプトが前の所属と違うほど、「前のあの子が好きだった」と離れるファンが増え、似た路線ほど残りやすくなります。業界評価と能力、通算の最高到達舞台は本人の実績として減りません。グループフォロワーと到達舞台は新しいグループで再スタートですが、通算の最高記録はキャリアとして残り、結果画面には所属ごとの記録と通算キャリアの両方が出ます。移籍先では古巣との対バンなど、転生ならではのイベントも起こります。声がかからなければ引退が最終結果です。突然死のときは転生できず、即終了です。", "");
  