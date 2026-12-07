
  "use strict";
  /* ================= オンライン週間ランキング＋プレイ計測 =================
     API: https://chika-idol-rank-api.ia7062343.workers.dev
     計測・登録・取得のどれが失敗してもゲームは止めない（fire-and-forget）。 */
  var RANK_API = window.RANK_API_OVERRIDE || "https://chika-idol-rank-api.ia7062343.workers.dev";
  var BEST_FOL_KEY = "chika_idol_best_fol_v1";
  var RANK_NAME_KEY = "chika_idol_rank_name_v1";
  var rankSubmitted = false;
  var rankPlaySeq = 0;
  var rankLastKey = "";

  function rankPost(path, obj) {
    try {
      return fetch(RANK_API + path, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=UTF-8" },
        body: JSON.stringify(obj),
        keepalive: true
      });
    } catch (e) { return Promise.reject(e); }
  }
  function trackEvent(obj) {
    try { rankPost("/event", obj).then(function () {}, function () {}); } catch (e) {}
  }
  function loadBestFol() {
    try {
      var v = parseInt(window.localStorage.getItem(BEST_FOL_KEY) || "0", 10);
      return isFinite(v) && v > 0 ? v : 0;
    } catch (e) { return 0; }
  }
  function saveBestFol(v) {
    try { window.localStorage.setItem(BEST_FOL_KEY, String(v)); } catch (e) {}
  }
  function loadRankName() {
    try {
      var v = window.localStorage.getItem(RANK_NAME_KEY);
      return v ? String(v).trim().slice(0, 12) : "";
    } catch (e) { return ""; }
  }
  function saveRankName(v) {
    try {
      var n = String(v || "").trim().slice(0, 12);
      if (n) window.localStorage.setItem(RANK_NAME_KEY, n);
      else window.localStorage.removeItem(RANK_NAME_KEY);
    } catch (e) {}
  }
  /* 結末到達時に1回だけ自動登録する。名前はこの瞬間の保存名で固定し、
     送信失敗時は静かに諦める（再送・リトライボタンなし）。 */
  function autoSubmitRanking(ending) {
    if (!S || !S.ending) return;
    var dupKey = rankPlaySeq + "|" + (S.legs ? S.legs.length : 0) + "|" + ((ending && ending.name) || S.ending.name || "") + "|" + (typeof S.followers === "number" ? S.followers : 0) + "|" + (S.days || 0);
    if (rankSubmitted && rankLastKey === dupKey) return;
    if (rankLastKey === dupKey) return;
    rankSubmitted = true;
    rankLastKey = dupKey;
    var st = $("rank-submit-status");
    if (st) st.textContent = "ランキングに自動登録中…";
    var savedName = loadRankName();
    var payload = {
      game: "idol",
      name: savedName ? savedName : "匿名",
      score: (typeof S.followers === "number") ? S.followers : 0,
      sub: (S.income && typeof S.income.peakYen === "number") ? S.income.peakYen : 0,
      ending: (ending && ending.name) || S.ending.name || ""
    };
    rankPost("/score", payload).then(function (res) {
      if (!res.ok) throw new Error("bad status");
      return res.json();
    }).then(function (data) {
      if (st) {
        if (data && typeof data.rank === "number") st.textContent = "今週 " + data.rank.toLocaleString() + " 位！（自動登録済み）";
        else st.textContent = "ランキングに自動登録しました！";
      }
      fetchRanking("result-ranking-wrap", "result-ranking-list", "result-ranking-week");
    }).catch(function () {
      /* 失敗時は静かに諦める：エラー表示もリトライもしない */
      if (st) st.textContent = "";
      fetchRanking("result-ranking-wrap", "result-ranking-list", "result-ranking-week");
    });
  }
  /* ランキング行はDOM API＋textContentで組み立てる（名前のXSS対策） */
  function buildRankRow(item, idx) {
    var row = document.createElement("div");
    row.className = "rank-row" + (idx < 3 ? " top" + (idx + 1) : "");
    var no = document.createElement("span");
    no.className = "rank-no";
    no.textContent = (idx + 1) + "位";
    var main = document.createElement("span");
    main.className = "rank-main";
    var nm = document.createElement("span");
    nm.className = "rank-name";
    nm.textContent = item && item.name ? String(item.name) : "匿名";
    main.appendChild(nm);
    if (item && item.ending) {
      var en = document.createElement("span");
      en.className = "rank-ending";
      en.textContent = "結末『" + String(item.ending) + "』";
      main.appendChild(en);
    }
    var sc = document.createElement("span");
    sc.className = "rank-score";
    var scNum = document.createElement("span");
    scNum.textContent = (item && typeof item.score === "number" ? item.score : 0).toLocaleString();
    var scUnit = document.createElement("small");
    scUnit.textContent = "フォロワー";
    sc.appendChild(scNum);
    sc.appendChild(scUnit);
    row.appendChild(no);
    row.appendChild(main);
    row.appendChild(sc);
    return row;
  }
  function renderRanking(wrapId, listId, weekId, data) {
    var wrap = $(wrapId), list = $(listId);
    if (!wrap || !list || !data || !data.top || !data.top.length) {
      if (wrap) wrap.classList.add("hidden");
      return;
    }
    list.innerHTML = "";
    data.top.slice(0, 10).forEach(function (item, i) { list.appendChild(buildRankRow(item, i)); });
    var wk = $(weekId);
    if (wk) wk.textContent = data.week ? "（" + data.week + "）" : "";
    wrap.classList.remove("hidden");
  }
  function fetchRanking(wrapId, listId, weekId) {
    try {
      fetch(RANK_API + "/ranking?game=idol").then(function (res) {
        if (!res.ok) throw new Error("bad status");
        return res.json();
      }).then(function (data) {
        renderRanking(wrapId, listId, weekId, data);
      }).catch(function () {
        var wrap = $(wrapId);
        if (wrap) wrap.classList.add("hidden"); /* 取得失敗時は静かに非表示 */
      });
    } catch (e) {
      var w2 = $(wrapId);
      if (w2) w2.classList.add("hidden");
    }
  }

  /* ゲーム開始フック：計測 start */
  var origStartGame = startGame;
  startGame = function () {
    origStartGame();
    trackEvent({ game: "idol", t: "start" });
    rankSubmitted = false;
    rankPlaySeq++;
  };

  /* 結果画面の広告：結末レベルに応じて写真集リンクを1点だけ差し替える（もしもアフィリエイト経由・楽天市場） */
  var AD_PRODUCTS = {
    low: { name: "【POD】美感ーmikan- 岬あずさ【グラビア写真集】", price: "1,650円", url: "https://af.moshimo.com/af/c/click?a_id=5963593&p_id=54&pc_id=54&pl_id=616&url=https%3A%2F%2Fitem.rakuten.co.jp%2Fbook%2F16796309%2F&m=http%3A%2F%2Fm.rakuten.co.jp%2Fbook%2Fi%2F20403541%2F" },
    popular: { name: "乃木坂46 筒井あやめ1st写真集 感情の隙間", price: "2,600円", url: "https://af.moshimo.com/af/c/click?a_id=5963593&p_id=54&pc_id=54&pl_id=616&url=https%3A%2F%2Fitem.rakuten.co.jp%2Fbook%2F18192226%2F&m=http%3A%2F%2Fm.rakuten.co.jp%2Fbook%2Fi%2F21581385%2F" },
    top: { name: "白間美瑠写真集 MERCI", price: "3,740円", url: "https://af.moshimo.com/af/c/click?a_id=5963593&p_id=54&pc_id=54&pl_id=616&url=https%3A%2F%2Fitem.rakuten.co.jp%2Fbook%2F18361641%2F&m=http%3A%2F%2Fm.rakuten.co.jp%2Fbook%2Fi%2F21732361%2F" }
  };
  function updateResultAd(ending) {
    var link = $("ad-link"), prod = $("ad-product"), copy = $("ad-copy"), priceEl = $("ad-price");
    if (!link || !prod || !copy || !S) return;
    var f = Math.max(S.followers || 0, S.groupFollowers || 0);
    var name = ending && ending.name ? String(ending.name) : "";
    var dark = !!(ending && ending.death) || /解雇|解散|夜逃げ|倒産|フェードアウト|リストラ|活動休止/.test(name);
    var p, msg;
    if (dark) {
      p = AD_PRODUCTS.low;
      msg = "いろいろありましたね…。供養に、写真集でも眺めてひと息どうぞ。";
    } else if (f >= 300000) {
      p = AD_PRODUCTS.top;
      msg = "アイドルとしてこのレベル！ トップクラスまで上り詰めた記念にどうぞ。";
    } else if (f >= 30000) {
      p = AD_PRODUCTS.popular;
      msg = "アイドルとしてこのレベル！ 人気クラスの写真集をどうぞ。";
    } else {
      p = AD_PRODUCTS.low;
      msg = "アイドルとしてこのレベル！ 気になる写真集をどうぞ。";
    }
    link.href = p.url;
    prod.textContent = p.name;
    if (priceEl) priceEl.textContent = p.price;
    copy.textContent = msg;
  }

  /* 結末到達フック：計測 finish＋自己ベスト（最高フォロワー）保存＋登録エリア初期化＋ランキング表示 */
  var origEndGame = endGame;
  endGame = function (ending) {
    origEndGame(ending);
    try { updateResultAd(ending); } catch (e) {}
    try {
      trackEvent({ game: "idol", t: "finish", ending: ending && ending.name ? ending.name : "" });
      /* 自己ベスト（フォロワー）：端末に保存し、結果画面に表示。新記録時は演出 */
      var fol = (S && typeof S.followers === "number") ? S.followers : 0;
      var prevBest = loadBestFol();
      var isNew = fol > prevBest;
      if (isNew) saveBestFol(fol);
      var bestNow = Math.max(prevBest, fol);
      var pb = $("r-pbest");
      if (pb) {
        pb.innerHTML = "";
        pb.appendChild(document.createTextNode("自己ベスト " + bestNow.toLocaleString() + "人"));
        if (isNew && fol > 0) {
          var badge = document.createElement("span");
          badge.className = "pbest-new";
          badge.textContent = "新記録！";
          pb.appendChild(badge);
        }
      }
      /* 強制参加：結末到達で自動登録（1プレイ1回だけ）。
         入力欄には保存済みの名前を入れ、変更は次回プレイから反映する。 */
      rankSubmitted = false;
      var inp = $("rank-name"), st = $("rank-submit-status");
      if (inp) { inp.disabled = false; inp.value = loadRankName(); }
      if (st) st.textContent = "ランキングに自動登録中…";
      autoSubmitRanking(ending);
    } catch (e) {}
  };

  /* 表示名の保存：結果画面で変えた名前は次回プレイの自動登録から反映する
     （今回分の登録名は変更しない）。登録ボタンは廃止し、送信は結末到達時のみ。 */
  (function () {
    var inp = $("rank-name");
    if (!inp) return;
    try { inp.value = loadRankName(); } catch (e) {}
    var save = function () { saveRankName(inp.value); };
    inp.addEventListener("input", save);
    inp.addEventListener("change", save);
  })();

  /* タイトル画面のランキング（取得失敗時は静かに非表示のまま） */
  fetchRanking("title-ranking-wrap", "title-ranking-list", "title-ranking-week");
  