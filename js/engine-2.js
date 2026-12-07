
    "use strict";
    /* ================= state ================= */
    var sessionBestScore = 0;
    var sessionBestFol = 0;
    var skipping = false;
    var S = null;

    function newState() {
      return {
        phase: "birth",
        birthIdx: 0,
        birth: {},
        st: { looks: 0, sing: 0, dance: 0, talk: 30, mental: 55, luck: 0, fans: 0 },
        hid: { money: 20, scandal: 0, hp: 100 },
        age: 0,
        days: 0,
        agency: null,
        agencyName: "",
        schoolStep: 0,
        idolSpins: 0,
        maxIdolSpins: 18,
        industry: 0,
        buzz: { on: false, left: 0 },
        followers: 0,
        groupFollowers: 0,
        peakFans: 0,
        stageTier: 0,
        pendingStage: false,
        disp: { fol: 0, gf: 0, fans: 0 },
        dispStat: {},
        nextHeat: drawNextHeat(),
        bestFans: 0,
        zeroFansStreak: 0,
        sin: null,
        pendingScandal: false,
        ending: null,
        pendingChoice: null,
        busy: false,
        transfers: 0,
        transferOffer: false,
        legs: [],
        legStartDays: 0,
        legPeakFans: 0,
        careerStageTier: 0,
        transferring: false,
        lastAgencyKind: null,
        transferNote: "",
        idolName: "",
        nameChoice: null,
        nameKept: false,
        song: null,
        ota: 0,
        position: "",
        income: { monthly: 0, peak: 0, last: 0, prev: 0, delta: 0, breakdown: [], fresh: false, quiet: false, yen: 0, prevYen: 0, deltaYen: 0, lastYen: 0, peakYen: 0, chekiTotal: 0, chekiRegular: 0, chekiNew: 0, chekiOta: 0, grossYen: 0, baitoYen: 0 },
        churnBoost: 0,
        producerLeakUsed: false,
        producerFallout: 0,
        lastChurn: 0,
        lastChurnReasons: [],
        justTransferred: false,
        transferQueue: [],
        retired: false,
        lastAgencyName: "",
        growthType: null,
        base: null,
        careerPrestige: 0,
        careerStageName: ""
      };
    }

    var BIRTH_DEFS = [
      { key: "looks",  name: "容姿" },
      { key: "singT",  name: "歌の素質" },
      { key: "danceT", name: "ダンスの素質" },
      { key: "wealth", name: "家庭の裕福さ" },
      { key: "parent", name: "親の芸能への理解度" },
      { key: "luck",   name: "運" }
    ];
    function birthNote(key, v) {
      if (key === "looks")  return v >= 85 ? "生まれた瞬間、看護師が二度見した" : v >= 65 ? "普通にかわいい" : v >= 40 ? "愛嬌で勝負するタイプ" : "顔面は素材から要努力";
      if (key === "singT")  return v >= 85 ? "産声がすでにビブラート" : v >= 65 ? "カラオケで一目置かれる素質" : v >= 40 ? "普通の歌声" : "音程は運に任せるタイプ";
      if (key === "danceT") return v >= 85 ? "ハイハイのリズム感が異常" : v >= 65 ? "運動会のダンスで目立つ" : v >= 40 ? "普通の運動神経" : "リズム感は行方不明";
      if (key === "wealth") return v >= 85 ? "実家が太い。かなり太い" : v >= 65 ? "習い事はだいたい行ける" : v >= 40 ? "平均的な家庭" : "お年玉の管理から厳しい家";
      if (key === "parent") return v >= 85 ? "親が元ヲタク。全面協力" : v >= 65 ? "話せば分かってくれる親" : v >= 40 ? "芸能は遠い世界の話" : "「アイドル？勉強しなさい」の家";
      return v >= 85 ? "ガチャ運だけは一流" : v >= 65 ? "ついている方" : v >= 40 ? "運は平均" : "人生ハードモードの気配";
    }

    var STAT_DEFS = [
      { key: "looks", name: "容姿" }, { key: "sing", name: "歌唱" },
      { key: "dance", name: "ダンス" }, { key: "talk", name: "トーク" },
      { key: "mental", name: "メンタル" }, { key: "luck", name: "運" },
      { key: "fans", name: "ファン" }
    ];
    /* プレイ中ずっと数値で見せる可視パラメータ（ファンは知名度ボックス側で数値表示） */
    var FEEL_DEFS = STAT_DEFS.filter(function (d) { return d.key !== "fans"; });
    /* 数値帯に応じた質的ラベル（数値＋バーと併記する「手応え」表記） */
    var ABILITY_BANDS = [
      { min: 85, label: "バケモノ級" },
      { min: 65, label: "かなり手応えあり" },
      { min: 45, label: "普通" },
      { min: 25, label: "薄め" },
      { min: 0,  label: "手応えなし" }
    ];
    function abilityBandInfo(v) {
      for (var i = 0; i < ABILITY_BANDS.length; i++) {
        if (v >= ABILITY_BANDS[i].min) {
          if (i === 0) return { label: ABILITY_BANDS[i].label, max: true, near: false, gap: 0, nextLabel: "" };
          var nb = ABILITY_BANDS[i - 1];
          var gap = nb.min - v;
          return { label: ABILITY_BANDS[i].label, max: false, near: gap <= 10, gap: gap, nextLabel: nb.label };
        }
      }
      return { label: ABILITY_BANDS[ABILITY_BANDS.length - 1].label, max: false, near: false, gap: 0, nextLabel: "" };
    }
    /* ラベル＋「あと○点で『次のラベル』」のニアミス表示（近いほど煽る／最上位は到達表示） */
    function bandHtml(v, labelCls, nextCls) {
      var b = abilityBandInfo(v);
      var h = '<div class="' + labelCls + (b.max ? " top" : "") + '">' + b.label + "</div>";
      if (b.max) h += '<div class="' + nextCls + ' max">最高ラベル到達！</div>';
      else h += '<div class="' + nextCls + (b.near ? " near" : "") + '">あと' + b.gap + "点で『" + b.nextLabel + "』" + (b.near ? "！あと少し！" : "") + "</div>";
      return h;
    }
    /* 到達した舞台の格：フォロワー数が閾値を超えると次のスピンで格上げイベント */
    var STAGE_DEFS = [
      { name: "地下ライブハウス（小箱100〜200人）", need: 0 },
      { name: "アイドル甲子園 出演", need: 1000 },
      { name: "O-nest級ワンマン（250人）", need: 2500 },
      { name: "O-WEST級ワンマン（600人）", need: 5000 },
      { name: "アラモードZepp回／エクストロメ", need: 9000 },
      { name: "O-EAST級ワンマン（1,300人）", need: 15000 },
      { name: "関ケ原唄姫合戦・徳川ステージ", need: 22000 },
      { name: "Zepp級ワンマン（大きな壁）", need: 30000 },
      { name: "超NATSUZOME・超ステージ／ホール級", need: 45000 },
      { name: "TIF 出演（SKY／SMILE GARDEN級）", need: 60000 },
      { name: "@JAM EXPO 出演（フルーツステージ級）", need: 80000 },
      { name: "TIF・HOT STAGE", need: 300000 },
      { name: "@JAM EXPO・ストロベリーステージ", need: 360000 },
      { name: "日本武道館（約14,000人）", need: 420000 },
      { name: "東京ドーム（約55,000人）", need: 500000 }
    ];
    /* ================= 拠点（東京／名古屋／大阪） =================
       舞台ラダーは拠点ごとに実在の箱で差し替える。lvは拠点をまたぐ「格」の物差し
       （0=小箱デビュー … 9〜13=全国区 … 14=ドーム）。地方ラダーの到達閾値は
       地域スケール（名古屋≒東京の0.7倍／大阪≒0.8倍）で低めにし、全国区イベント
       （TIF／@JAM／HOT STAGE／武道館）は全拠点共通の高閾値で残す。
       ドーム公演だけは拠点ごとの凱旋ドーム（東京ドーム／バンテリンドーム／京セラドーム）。 */
    var BASE_DEFS = {
      tokyo: { name: "東京", desc: "箱もフェスも最大規模。競争も一番激しい", scale: 1, stages: null },
      nagoya: { name: "名古屋", desc: "東海の結束は固い。地域の頂点から全国区へ", scale: 0.7, stages: [
        { name: "Dt.BLD（大須・キャパ120人）", need: 0, lv: 0 },
        { name: "伏見ライオンシアター（200人）", need: 700, lv: 1, title: "伏見ライオンシアター出演！", text: "名古屋の登竜門、伏見ライオンシアターに立った。キャパ200人のこの箱を満員にできるかどうかが、東海の地下シーンでの最初の値踏みになる。" },
        { name: "RAD HALL（栄・約350人）", need: 1750, lv: 2, title: "RAD HALLワンマン決定！（約350人）", text: "栄のRAD HALLでワンマンが決定。東海のライブシーンの中心地で、自分たちの名前だけで350人を集める挑戦だ。" },
        { name: "NAGOYA ReNY limited（780人）", need: 3500, lv: 3, title: "NAGOYA ReNY limitedワンマン決定！（780人）", text: "栄の大型箱、NAGOYA ReNY limited（キャパ780人）でワンマン。名古屋の中堅として名前が回り始めた証拠だ。" },
        { name: "DIAMOND HALL（1,000人）", need: 6300, lv: 4, title: "DIAMOND HALLワンマン決定！（1,000人）", text: "新栄のDIAMOND HALL（キャパ1,000人）ワンマン決定。名古屋の老舗大型箱を埋めるのは、東海では一つの勲章だ。" },
        { name: "Zepp Nagoya（1,864人）", need: 10500, lv: 5, title: "Zepp Nagoyaワンマン決定！（1,864人）", text: "Zepp Nagoya（キャパ1,864人）ワンマン決定。東京のZeppより一回り小さいが、名古屋でこの箱を自分の名前で埋める意味は途方もなく大きい。" },
        { name: "RAD JAM 出演（Aichi Sky Expo）", need: 15400, lv: 6, title: "RAD JAM 出演決定！（Aichi Sky Expo）", text: "東海最大級の無料フェス『RAD JAM』（Aichi Sky Expo）への出演が決まった。無料だからこそ初見の観客が多く、東海の外にも名前が届き始める。" },
        { name: "日本ガイシホール（10,000人）", need: 21000, lv: 7, title: "日本ガイシホール決定！（10,000人）", text: "日本ガイシホール（キャパ10,000人）でのステージが決定。名古屋のアイドルが立つアリーナは、まずここだ。東海制覇が見えてきた。" },
        { name: "バンテリンドーム ナゴヤ出演（東海制覇）", need: 31500, lv: 8, title: "バンテリンドーム ナゴヤ出演！東海制覇", text: "バンテリンドーム ナゴヤの大型ステージに出演し、東海の頂点に立った。だが本当の全国区――TIFや武道館は、まだずっと先にある。" },
        { name: "TIF 出演（SKY／SMILE GARDEN級）", need: 60000, lv: 9, title: "TIF 出演決定！（まずSKY／SMILE GARDEN）", text: "『TOKYO IDOL FESTIVAL（TIF）』から招待が届いた。名古屋拠点のまま、全国区の扉が開いた。まずはSMILE GARDEN／SKY STAGE級から。最上位のHOT STAGEはまだ遠い。" },
        { name: "@JAM EXPO 出演（フルーツステージ級）", need: 80000, lv: 10, title: "@JAM EXPO 出演決定！", text: "横浜アリーナ開催『@JAM EXPO』に招待出演。東海の看板を背負っての参戦だ。メインのストロベリーステージは地下トップ帯の特等席で、今回はフルーツステージ級から。" },
        { name: "TIF・HOT STAGE", need: 300000, lv: 11, title: "TIF・HOT STAGE 出演決定！！", text: "TIF最上位の野外メイン HOT STAGE に立った。地方拠点からここまで来たグループは、ほとんどいない。" },
        { name: "@JAM EXPO・ストロベリーステージ", need: 360000, lv: 12, title: "@JAM EXPO・ストロベリーステージ！！", text: "『@JAM EXPO』最上位のストロベリーステージに立った。横浜アリーナのメインを張れるのは、地下トップだけだ。" },
        { name: "日本武道館（約14,000人）", need: 420000, lv: 13, title: "日本武道館ワンマン決定！！", text: "日本武道館（約14,000人）ワンマンが決定した。大須のキャパ120人の箱から始まった物語が、ついにここまで来た。発表の瞬間、古参ファンが泣いた。" },
        { name: "バンテリンドーム ナゴヤ ワンマン（約36,000人）", need: 500000, lv: 14, title: "バンテリンドーム ナゴヤ ワンマン決定！！！", text: "バンテリンドーム ナゴヤ（約36,000人）ワンマンが決定した。凱旋ドーム――名古屋で始めたからこそ、この景色に意味がある。もう「地下」という言葉は、どこにも似合わない。" }
      ] },
      osaka: { name: "大阪", desc: "ノリと熱量の関西ルート。アメ村から京セラドームへ", scale: 0.8, stages: [
        { name: "club MERCURY（アメリカ村・80人）", need: 0, lv: 0 },
        { name: "アメリカ村BEYOND（220人）", need: 800, lv: 1, title: "アメリカ村BEYOND出演！", text: "アメリカ村BEYOND（キャパ220人）に立った。アメ村のど真ん中で名前を売るのが、関西の地下シーンの第一歩だ。" },
        { name: "FANJ twice／心斎橋ANIMA（350人）", need: 2000, lv: 2, title: "FANJ twice／心斎橋ANIMA級ワンマン！（350人）", text: "FANJ twiceや心斎橋ANIMA（キャパ350人）級の箱でワンマンができるようになった。心斎橋の現場で名前が回り始めた。" },
        { name: "心斎橋SUNHALL（500人）", need: 4000, lv: 3, title: "心斎橋SUNHALLワンマン決定！（500人）", text: "心斎橋SUNHALL（キャパ500人）ワンマン決定。関西の中堅の入口に立った。" },
        { name: "BIGCAT（850人）", need: 7200, lv: 4, title: "BIGCATワンマン決定！（850人）", text: "アメリカ村BIGCAT（キャパ850人）ワンマン決定。アメ村の象徴のような箱を自分の名前で埋める日が来た。" },
        { name: "GORILLA HALL OSAKA（1,000人）", need: 12000, lv: 5, title: "GORILLA HALL OSAKAワンマン決定！（1,000人）", text: "GORILLA HALL OSAKA（キャパ1,000人）ワンマン決定。新しい大型箱を任されるのは、関西での信頼の証だ。" },
        { name: "なんばHatch（1,936人）", need: 17600, lv: 6, title: "なんばHatchワンマン決定！（1,936人）", text: "なんばHatch（キャパ1,936人）ワンマン決定。関西の人気組の入口であり、大阪の「大きな壁」と呼ばれる箱だ。" },
        { name: "Zepp Osaka Bayside（2,830人）", need: 24000, lv: 7, title: "Zepp Osaka Baysideワンマン決定！（2,830人）", text: "Zepp Osaka Bayside（キャパ2,830人）ワンマン決定。関西最大級のライブハウスを自分の名前で埋めた。" },
        { name: "MAWA LOOP OSAKA（BIGCATメイン級）", need: 36000, lv: 8, title: "MAWA LOOP OSAKA・BIGCATメインへ！", text: "大阪のサーキットフェス『MAWA LOOP OSAKA』で、メイン格のBIGCATステージへ抜擢。心斎橋・アメ村一帯を巻き込むフェスで、関西の顔になった。" },
        { name: "オリックス劇場（2,400人）", need: 48000, lv: 8, title: "オリックス劇場ワンマン決定！（2,400人）", text: "オリックス劇場（キャパ2,400人）のホールワンマンが決定。関西制覇まであと一歩。だが全国区――TIFや武道館は、まだ高い壁の向こうにある。" },
        { name: "TIF 出演（SKY／SMILE GARDEN級）", need: 60000, lv: 9, title: "TIF 出演決定！（まずSKY／SMILE GARDEN）", text: "『TOKYO IDOL FESTIVAL（TIF）』から招待が届いた。大阪拠点のまま、全国区の扉が開いた。まずはSMILE GARDEN／SKY STAGE級から。最上位のHOT STAGEはまだ遠い。" },
        { name: "@JAM EXPO 出演（フルーツステージ級）", need: 80000, lv: 10, title: "@JAM EXPO 出演決定！", text: "横浜アリーナ開催『@JAM EXPO』に招待出演。関西の看板を背負っての参戦だ。メインのストロベリーステージは地下トップ帯の特等席で、今回はフルーツステージ級から。" },
        { name: "TIF・HOT STAGE", need: 300000, lv: 11, title: "TIF・HOT STAGE 出演決定！！", text: "TIF最上位の野外メイン HOT STAGE に立った。地方拠点からここまで来たグループは、ほとんどいない。" },
        { name: "@JAM EXPO・ストロベリーステージ", need: 360000, lv: 12, title: "@JAM EXPO・ストロベリーステージ！！", text: "『@JAM EXPO』最上位のストロベリーステージに立った。横浜アリーナのメインを張れるのは、地下トップだけだ。" },
        { name: "日本武道館（約14,000人）", need: 420000, lv: 13, title: "日本武道館ワンマン決定！！", text: "日本武道館（約14,000人）ワンマンが決定した。アメ村のキャパ80人の箱から始まった物語が、ついにここまで来た。発表の瞬間、古参ファンが泣いた。" },
        { name: "京セラドーム大阪 ワンマン（約36,000人）", need: 500000, lv: 14, title: "京セラドーム大阪 ワンマン決定！！！", text: "京セラドーム大阪（約36,000人）ワンマンが決定した。凱旋ドーム――大阪で始めたからこそ、この景色に意味がある。もう「地下」という言葉は、どこにも似合わない。" }
      ] }
    };
    function stagesFor(baseId) {
      var b = BASE_DEFS[baseId || "tokyo"] || BASE_DEFS.tokyo;
      if (b.stages) return b.stages;
      return STAGE_DEFS.map(function (d, i) {
        return { name: d.name, need: d.need, lv: i,
          title: (typeof STAGE_TITLES !== "undefined" && STAGE_TITLES[i]) || d.name,
          text: (typeof STAGE_TEXTS !== "undefined" && STAGE_TEXTS[i]) || "",
          gain: (typeof STAGE_GAINS !== "undefined" && STAGE_GAINS[i]) || null };
      });
    }
    function curStages() { return stagesFor(S && S.base ? S.base : "tokyo"); }
    function curStageDef() { var st = curStages(); return st[Math.min(S ? S.stageTier : 0, st.length - 1)] || st[0]; }
    function curLv() { var d = curStageDef(); return d ? d.lv : 0; }
    function curStageName() { var d = curStageDef(); return d ? d.name : ""; }
    function baseNameOf(id) { var b = BASE_DEFS[id || "tokyo"]; return b ? b.name : "東京"; }
    function findStageIdx(keyword) { var st = curStages(); for (var i = 0; i < st.length; i++) { if (st[i].name.indexOf(keyword) >= 0) return i; } return -1; }
    function allStageNames() {
      var out = [], seen = {};
      ["tokyo", "nagoya", "osaka"].forEach(function (bid) {
        stagesFor(bid).forEach(function (d) { if (!seen[d.name]) { seen[d.name] = true; out.push(d.name); } });
      });
      return out;
    }
    /* 人気軸の評価ラベル：日数ではなくフォロワーと舞台で決まる */
    function fameRank(death) {
      if (death) return "アイドルになる前に終了";
      var f = Math.max(S.followers, S.groupFollowers);
      if (f >= 500000) return "メジャー級アイドル（ドーム級）";
      if (f >= 420000) return "地下トップ級（武道館級）";
      if (f >= 300000) return "地下トップ（iLiFE!級）";
      if (f >= 80000) return "人気組の最上位";
      if (f >= 30000) return "人気組";
      if (f >= 15000) return "中堅の人気組";
      if (f >= 5000) return "中堅組";
      if (f >= 1000) return "小箱の人気組";
      if (f >= 300) return "デビューしたて";
      return "地底のアイドル";
    }
    function activityScore() {
      return S.followers + Math.round(S.groupFollowers * 0.7) + S.peakFans * 20 + Math.max(S.careerPrestige || 0, curLv()) * 5000 + (S.industry || 0) * 120 + (S.transfers || 0) * 3000 + (S.income ? ((S.income.peakYen || 0) / 10000) * 30 : 0);
    }

    /* ================= 転生（移籍）システム ================= */
    /* 転生＝0歳からやり直すことではなく、アイドル界隈の用語どおり
       「事務所／グループを変えて再デビューすること」。
       年齢・アイドル生活の日数・能力・業界評価は継続し、個人フォロワーと
       ファン（常連）は人気に応じて一部〜大部分がついてくる。
       グループフォロワーと到達舞台は新しいグループで再スタートするが、
       通算の最高記録（キャリア）は別に保持する。突然死では転生できない。 */
    var CAREER_KEY = "chika_career_v1";
    function loadCareer() {
      try {
        var raw = window.localStorage.getItem(CAREER_KEY);
        if (!raw) return { totalTransfers: 0, endings: {}, stages: {} };
        var d = JSON.parse(raw);
        var stgRaw = (d.stages && typeof d.stages === "object") ? d.stages : {};
        var stgMig = {};
        Object.keys(stgRaw).forEach(function (k) {
          if (/^\d+$/.test(k)) { var sd = STAGE_DEFS[parseInt(k, 10)]; if (sd) stgMig[sd.name] = true; }
          else stgMig[k] = stgRaw[k];
        });
        return {
          totalTransfers: (typeof d.totalTransfers === "number" && d.totalTransfers >= 0) ? Math.floor(d.totalTransfers) : 0,
          endings: (d.endings && typeof d.endings === "object") ? d.endings : {},
          stages: stgMig
        };
      } catch (e) { return { totalTransfers: 0, endings: {}, stages: {} }; }
    }
    function saveCareer() {
      try { window.localStorage.setItem(CAREER_KEY, JSON.stringify(careerData)); } catch (e) {}
    }
    var careerData = loadCareer();
    /* ===== 結末図鑑：到達した結末・舞台のコレクション（端末に保存） ===== */
    var ENDING_CATALOG = [
      "トラックに轢かれて人生終了", "餅を詰まらせて人生終了", "川で流されて人生終了", "自転車事故で人生終了",
      "過労で倒れて、そのまま",
      "繋がりバレで解雇", "メンエスバイトが客にバレて解雇", "裏垢が特定され晒し炎上で解雇",
      "運営が金を持って夜逃げ・解散", "メンバー連帯解散", "事務所倒産で活動終了",
      "病んで活動休止→フェードアウト", "チェキ列ゼロが続きリストラ",
      "ファン1人のまま伝説化", "ソロでバズって武道館へ", "有名グループへ移籍", "水揚げで結婚・卒業",
      "やりたいことが見つかって卒業", "卒業後、プロデューサーとして成功", "卒業を決断"
    ];
    /* 結末の排出率（設計上の固定値・全結末の合計100%）。
       ゲーム内確率をモンテカルロ試行（通常プレイ想定・選択肢ランダム、転生なしの1人生）で
       この分布に近づくよう調整済み。表示はこの固定値を使う（実測の集計ではない） */
    var ENDING_RATES = {
      "トラックに轢かれて人生終了": 0.5, "餅を詰まらせて人生終了": 0.5, "川で流されて人生終了": 1.0, "自転車事故で人生終了": 2.5,
      "過労で倒れて、そのまま": 3.5,
      "繋がりバレで解雇": 8.0, "メンエスバイトが客にバレて解雇": 1.5, "裏垢が特定され晒し炎上で解雇": 3.5,
      "運営が金を持って夜逃げ・解散": 3.5, "メンバー連帯解散": 6.0, "事務所倒産で活動終了": 2.0,
      "病んで活動休止→フェードアウト": 3.5, "チェキ列ゼロが続きリストラ": 2.5,
      "ファン1人のまま伝説化": 0.1, "ソロでバズって武道館へ": 0.2, "有名グループへ移籍": 3.5, "水揚げで結婚・卒業": 4.5,
      "やりたいことが見つかって卒業": 24.5, "卒業後、プロデューサーとして成功": 24.2, "卒業を決断": 4.5
    };
    function endingRate(name) { var r = ENDING_RATES[name]; return (typeof r === "number") ? r : null; }
    function endingRateText(name) {
      var r = endingRate(name);
      if (r === null) return "";
      return "約" + (r % 1 === 0 ? String(r) : r.toFixed(1)) + "%";
    }
    function renderZukan() {
      try { careerData = loadCareer(); } catch (e) {}
      var gotE = 0;
      $("zukan-endings").innerHTML = ENDING_CATALOG.map(function (name) {
        var got = !!careerData.endings[name];
        if (got) gotE++;
        return '<div class="zukan-row' + (got ? "" : " locked") + '"><span class="z-name">' + (got ? name : "？？？？？") + '</span><span class="z-rate">排出率 ' + endingRateText(name) + '</span><span class="z-state">' + (got ? "到達" : "未到達") + "</span></div>";
      }).join("");
      $("zukan-endings-count").textContent = "（" + gotE + " / " + ENDING_CATALOG.length + "）";
      var gotS = 0;
      var allStages = allStageNames();
      $("zukan-stages").innerHTML = allStages.map(function (nm) {
        var got = !!careerData.stages[nm];
        if (got) gotS++;
        return '<div class="zukan-row' + (got ? "" : " locked") + '"><span>' + (got ? nm : "？？？？？") + '</span><span class="z-state">' + (got ? "到達" : "未到達") + "</span></div>";
      }).join("");
      $("zukan-stages-count").textContent = "（" + gotS + " / " + allStages.length + "）";
    }
    function showZukan() {
      renderZukan();
      $("screen-title").classList.add("hidden");
      $("stage").classList.add("hidden");
      $("screen-zukan").classList.remove("hidden");
      window.scrollTo({ top: 0 });
    }
    function hideZukan() {
      $("screen-zukan").classList.add("hidden");
      $("screen-title").classList.remove("hidden");
      $("stage").classList.remove("hidden");
      window.scrollTo({ top: 0 });
    }
    function renderTitleCareer() {
      var el = $("title-reinc");
      if (!el) return;
      el.innerHTML = careerData.totalTransfers > 0 ? "この端末での通算転生（移籍） <b>" + careerData.totalTransfers + " 回</b>" : "";
    }
    /* 移籍時の離脱：全引き継ぎはしない。前の所属と移籍先の「コンセプトの違い」が
       大きいほど、フォローを辞めるファンが増える。似た路線ほど残りやすい。
       ファン（常連）はフォロワーより残りやすい。業界評価と通算の最高到達舞台は
       本人の実績なので減らない */
    function conceptDistance(a, b) {
      if (!a || a === b) return 0;
      var order = { big: 0, mid: 1, start: 2 };
      var x = order[a] != null ? order[a] : 1;
      var y = order[b] != null ? order[b] : 1;
      return Math.abs(x - y);
    }
    function transferKeepRates(dist, nameMod) {
      var pop = Math.max(S.followers, S.groupFollowers);
      var bonus = pop >= 300000 ? 0.10 : pop >= 30000 ? 0.05 : 0;
      var fol = clamp([0.75, 0.55, 0.35][dist] + bonus + (nameMod || 0) + (Math.random() * 0.08 - 0.04), 0.10, 0.92);
      var fans = clamp(fol + 0.15, 0.15, 0.94);
      return { fol: fol, fans: fans };
    }
    function transferFlavor(dist) {
      if (dist <= 0) return "移籍先は前と似た路線。戸惑うファンは少なく、ほとんどのファンが残ってくれた。";
      if (dist === 1) return "路線は少し変わる。「コンセプトが変わって戸惑う」という声もあり、離れるファンもいたが、残ってくれたファンの方が多かった。";
      return "路線は大きく変わる。「前のグループのあの子が好きだった」と、フォローを辞めるファンが目立った。それでも、残ってくれたファンがいる。";
    }
    function careerLineHtml() {
      if (!S || !S.transfers) return "";
      return '<div style="margin-top:10px;text-align:center"><span class="reinc-badge t4">転生 ' + S.transfers + ' 回目</span>' +
        '<div style="font-size:12px;color:var(--ink-dim);margin-top:4px">前所属から一部のフォロワーとファンを引き継いで活動中（アイドル生活 通算 ' + S.days.toLocaleString() + ' 日）</div></div>';
    }
    function renderCareerHud() {
      var el = $("reinc-hud");
      if (!el) return;
      if (S && S.transfers > 0) el.textContent = "転生 " + S.transfers + " 回目｜アイドル生活 通算 " + S.days.toLocaleString() + " 日";
      else el.textContent = "";
    }
    var AGENCY_NAME_POOLS = {
      big: ["大手事務所・スターライト", "大手事務所・ノヴァエンタメ", "大手事務所・ルミナス"],
      mid: ["中堅事務所・ミルキーウェイ", "中堅事務所・ハニービー", "中堅事務所・クローバー"],
      start: ["新グループ結成（セルフプロデュース）", "スタートアップ事務所・つぼみ", "スタートアップ事務所・ゼロワン"]
    };
    function agencyNameFor(kind) {
      var pool = AGENCY_NAME_POOLS[kind] || AGENCY_NAME_POOLS.mid;
      var opts = pool.filter(function (n) { return n !== (S ? S.lastAgencyName : ""); });
      return pick(opts.length ? opts : pool);
    }
    function transferWait(ms) {
      if (RM) ms = Math.min(ms, 80);
      return new Promise(function (resolve) {
        var start = Date.now();
        (function tick() {
          if (fxSkip || Date.now() - start >= ms) { resolve(); return; }
          setTimeout(tick, 40);
        })();
      });
    }
    /* 転生演出：卒業発表→SNSのざわつき→移籍報道→再デビュー発表のカットイン */
    function playTransferCeremony(prevName) {
      FXBUSY = true; fxSkip = false;
      var ov = $("reinc-ov");
      $("reinc-ov-count").textContent = "― 移籍発表 ―";
      var flashBox = $("reinc-ov-flash");
      flashBox.innerHTML = "";
      var nameEl = $("reinc-ov-name"), descEl = $("reinc-ov-desc");
      nameEl.textContent = ""; descEl.textContent = "";
      nameEl.className = "reinc-bonus-name";
      ov.classList.add("on");
      sfx("warn"); vib([30, 40, 30]);
      var skipOnTap = function () { skipFx(); };
      document.addEventListener("click", skipOnTap);
      var items = [
        "速報：『" + prevName + "』からの卒業が発表された",
        "SNSがざわつく…「え、卒業！？」「まだ終わってほしくない」",
        "古参ファン「どこに行っても応援する」",
        "移籍報道：複数の事務所が獲得に動いている――",
        "そして、新天地での再デビューが決まった"
      ];
      var seq = Promise.resolve();
      items.forEach(function (t, i) {
        seq = seq.then(function () {
          if (fxSkip) return null;
          var d = document.createElement("div");
          d.className = "reinc-flash-item";
          d.textContent = t;
          flashBox.appendChild(d);
          sfx(i === 0 ? "warn" : "stop");
          if (i === 1) { var z = $("zawa"); z.classList.add("on"); setTimeout(function () { z.classList.remove("on"); }, 750); }
          return transferWait(470);
        });
      });
      return seq.then(function () {
        nameEl.textContent = "転生（移籍）決定！";
        descEl.textContent = "ついてきてくれるファンもいれば、新しいコンセプトに戸惑って離れてしまうファンもいるだろう。それでも年齢もキャリアも、ここから続いていく。";
        try { flashyBurst(4, "電撃移籍！！"); spawnParticles(60, ["⭐", "💖", "✨", "📸"], "rain"); } catch (e) {}
        sfx("fanfare"); vib([40, 40, 80]);
        return transferWait(1600);
      }).then(function () {
        document.removeEventListener("click", skipOnTap);
        ov.classList.remove("on");
        FXBUSY = false;
      });
    }
    /* 移籍オファーの来やすさ：人気（フォロワー／ファン／業界評価）が高いほど来やすく、
       無名だとほぼ来ない。年齢が上がるとじわじわ落ちる。数値は画面に出さない */
    function transferOfferChance() {
      var pop = Math.max(S.followers, S.groupFollowers);
      var c = 0.03;
      if (pop >= 1000) c += 0.08;
      if (pop >= 5000) c += 0.08;
      if (pop >= 30000) c += 0.09;
      if (pop >= 80000) c += 0.07;
      if (pop >= 300000) c += 0.05;
      c += Math.min(0.10, (S.industry || 0) * 0.002);
      c += Math.min(0.06, (S.peakFans || 0) * 0.0002);
      if (S.age >= 26) c -= (S.age - 25) * 0.02;
      return clamp(c, 0.01, 0.62);
    }
    function doTransfer() {
      if (!S || !S.ending || S.ending.death || !S.transferOffer || FXBUSY) return;
      var prevName = S.agencyName || "前所属";
      S.transfers++;
      S.lastAgencyName = prevName;
      S.lastAgencyKind = S.agency;
      careerData.totalTransfers++;
      saveCareer();
      S.transferring = true;
      playTransferCeremony(prevName).then(function () {
        $("screen-result").classList.remove("on");
        $("result-actions").classList.add("hidden");
        $("stage").classList.remove("hidden");
        $("hud").classList.add("on");
        S.phase = "agency";
        S.ending = null;
        renderHUD();
        showNameChoice(prevName);
        window.scrollTo({ top: 0 });
      });
    }
    /* 転生時の芸名選択：同じ名前は古参が残りやすいが前世バレのリスク、
       改名はバレにくいが古参の離脱が増える */
    function showNameChoice(prevName) {
      showCard("芸名選択", "転生後の芸名はどうする？", "今の芸名『" + (S.idolName || "――") + "』のまま新しいグループで活動するか、改名して心機一転するか。同じ名前は古参ファンが見つけてくれやすいが、前のグループでの活動が知られる「前世バレ」のリスクがある。改名すればバレにくいが、古参の離脱は増える。", "");
      showChoices([
        { label: "同じ名前で転生", hint: "古参ファンが残りやすい。でも前世バレのリスク", fn: function () { S.nameChoice = "same"; showTransferChoices(prevName); } },
        { label: "改名して転生", hint: "バレにくい。でも古参の離脱が増える", fn: function () { S.nameChoice = "rename"; S.idolName = drawIdolName(); showTransferChoices(prevName); } }
      ]);
    }
    function joinTransferred(kind, fans, text) {
      joinAgency(kind, agencyNameFor(kind), fans, text);
    }
    function showTransferChoices(prevName) {
      showBaseChoices(function () { showTransferKindChoices(prevName); }, true);
    }
    function showTransferKindChoices(prevName) {
      showCard("移籍先選択", "どの事務所で再デビューする？（拠点：" + baseNameOf(S.base) + "）", "『" + prevName + "』を離れ、新しい看板で再デビューする。年齢もキャリアも継続したまま、グループだけが生まれ変わる。古巣との対バンも、いつかきっとある。", "");
      showChoices([
        { label: "大手事務所へ移籍（オーディション）", hint: "受かれば大きな箱で再デビュー。落ちたら出遅れる", fn: auditionTransfer },
        { label: "中堅事務所へ移籍", hint: "安定した活動基盤で再スタート", fn: function () { joinTransferred("mid", 15, "中堅事務所への移籍が発表された。「実力派の電撃移籍」とニュースになり、前所属のファンも新しい現場に足を運び始めた。"); } },
        { label: "新グループを結成する", hint: "看板もメンバーもゼロから。でも自由だ", fn: function () { joinTransferred("start", 3, "新グループの結成が発表された。集まったのは、前所属時代を知るスタッフと、ついてきてくれたファンの熱だった。ここからまた積み上げる。"); } }
      ]);
    }
    function auditionTransfer() {
      var pass = Math.random() < 0.6;
      var level = pass ? pick([2, 2, 3]) : pick([1, 2, 3]);
      playReach(level).then(function () {
        if (pass) {
          sfx("fanfare"); vib([40, 40, 80]);
          try { flashyBurst(4, "移籍決定！！"); } catch (e) {}
          joinTransferred("big", 60, "大手事務所への移籍が電撃発表された。有名グループの新メンバーとしての再デビューに、古参ファンは「格が上がった」と沸いた。ただし規律は鉄。繋がりがバレたら、今度こそ終わる。");
        } else {
          sfx("warn");
          S.st.mental = clamp(S.st.mental - 8, 1, 99);
          renderHUD();
          showCard("オーディション結果", "大手は見送り――", "実績は認められたが、今回は縁がなかった。移籍自体は止まらない。残りの選択肢から再デビュー先を決めよう。", deltaChips([{ name: "メンタル", v: -8 }]));
          showChoices([
            { label: "中堅事務所へ移籍", hint: "安定した活動基盤", fn: function () { joinTransferred("mid", 15, "中堅事務所への移籍が発表された。地に足のついた再スタートだ。"); } },
            { label: "新グループを結成する", hint: "ゼロからの挑戦", fn: function () { joinTransferred("start", 3, "新グループの結成が発表された。失うものは何もない。ここから這い上がるだけだ。"); } }
          ]);
        }
      });
    }
    function onRetire() {
      if (!S || !S.ending || FXBUSY) return;
      S.retired = true;
      $("btn-reinc").classList.add("hidden");
      $("btn-retire").classList.add("hidden");
      $("btn-again").classList.remove("hidden");
      var ro = $("r-reinc-origin");
      if (ro) ro.innerHTML = "<b>―― 引退。これが最終結果です ―</b><br>アイドル生活 通算 " + S.days.toLocaleString() + " 日／転生（移籍）" + S.transfers + " 回。お疲れさまでした。";
      try { spawnParticles(40, ["🎉", "✨", "💖"], "rain"); } catch (e) {}
      window.scrollTo({ top: 0, behavior: "smooth" });
    }

    /* ================= rendering ================= */
    function animVal(key, el, to, suffix, canBump) {
      if (!el) return;
      var from = S.disp[key];
      if (from === to) { el.innerHTML = to.toLocaleString() + (suffix || ""); return; }
      if (canBump && to > from) { el.classList.remove("bump"); void el.offsetWidth; el.classList.add("bump"); }
      S.disp[key] = to;
      var start = null, dur = 520;
      function step(ts) {
        if (!start) start = ts;
        var t = Math.min(1, (ts - start) / dur);
        var v = Math.round(from + (to - from) * (1 - Math.pow(1 - t, 3)));
        el.innerHTML = v.toLocaleString() + (suffix || "");
        if (t < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    }
    function renderFame() {
      animVal("fol", $("fol-num"), S.followers, "", true);
      animVal("fans", $("fans-num"), S.st.fans, '<span style="font-size:12px"> 人</span>', true);
      animVal("gf", $("gfol-num"), S.groupFollowers, "", false);
      $("stage-name").textContent = curStageName();
      var il = $("income-line");
      if (il) il.textContent = (S.agency && S.income && (S.income.yen > 0 || S.income.chekiTotal > 0)) ? "月収（チェキバック）約" + (S.income.yen || 0).toLocaleString() + "円" + (S.income.prevYen > 0 && S.income.deltaYen !== 0 ? "（前月比 " + (S.income.deltaYen > 0 ? "+" : "−") + Math.abs(S.income.deltaYen).toLocaleString() + "円）" : S.income.prevYen > 0 ? "（前月比 ±0円）" : "") + "｜チェキ" + (S.income.chekiTotal || 0) + "枚" + (S.idolName ? "｜芸名：" + S.idolName + (S.position ? "（" + S.position + "）" : "") : "") + (S.ota >= 1 ? "｜太オタあり" : "") : "";
      var gt = $("growth-type"); if (gt) gt.textContent = (S.phase === "idol" || S.phase === "debut") ? "｜伸び型：" + (S.growthType === "personal" ? "個人バズ型" : "グループ牽引型") : "";
      var bl = $("base-line"); if (bl) bl.textContent = (S.agency && S.base) ? "拠点：" + baseNameOf(S.base) : "";
    }
    function updateSkipBtn() {
      var b = $("btn-skip");
      if (!b) return;
      var show = !!S && !skipping && ["birth", "school", "entry", "agency"].indexOf(S.phase) >= 0;
      b.classList.toggle("hidden", !show);
    }
    /* パラメータ数値のカウントアップ（上がる快感を出す） */
    function animStatNum(key, from, to) {
      var el = $("snum-" + key);
      if (!el) return;
      if (RM || from === to) { el.textContent = to; return; }
      var start = null, dur = 520;
      function step(ts) {
        if (!start) start = ts;
        var t = Math.min(1, (ts - start) / dur);
        el.textContent = Math.round(from + (to - from) * (1 - Math.pow(1 - t, 3)));
        if (t < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    }
    function renderStats() {
      if (S.st.fans > S.peakFans) S.peakFans = S.st.fans;
      if (S.st.fans > (S.legPeakFans || 0)) S.legPeakFans = S.st.fans;
      /* 出生ガチャを引く前だけは「？」表示（引いた瞬間から初期値を数値で見せる） */
      var birthPending = S.phase === "birth" && Object.keys(S.birth).length === 0;
      var html = "";
      FEEL_DEFS.forEach(function (d) {
        if (birthPending) {
          html += '<div class="stat" id="stat-' + d.key + '"><div class="s-name">' + d.name +
            '</div><div class="s-num">？</div><div class="s-bar"><span style="width:0%"></span></div><div class="s-label">？？？</div></div>';
          return;
        }
        var v = S.st[d.key];
        var prev = (typeof S.dispStat[d.key] === "number") ? S.dispStat[d.key] : v;
        var diff = v - prev;
        var badge = diff !== 0 ? '<span class="s-delta ' + (diff > 0 ? "up" : "down") + '">' + (diff > 0 ? "+" + diff : "−" + Math.abs(diff)) + "</span>" : "";
        html += '<div class="stat" id="stat-' + d.key + '"><div class="s-name">' + d.name +
          '</div><div class="s-num' + (diff > 0 ? " up" : diff < 0 ? " down" : "") + '" id="snum-' + d.key + '">' + prev + "</div>" +
          '<div class="s-bar"><span id="sbar-' + d.key + '" style="width:' + clamp(prev, 0, 100) + '%"></span></div>' + badge + bandHtml(v, "s-label", "s-next") + "</div>";
      });
      $("stats").innerHTML = html;
      if (!birthPending) {
        FEEL_DEFS.forEach(function (d) {
          var v = S.st[d.key];
          var prev = (typeof S.dispStat[d.key] === "number") ? S.dispStat[d.key] : v;
          S.dispStat[d.key] = v;
          if (prev !== v) animStatNum(d.key, prev, v);
          var bar = $("sbar-" + d.key);
          if (bar) requestAnimationFrame(function () { bar.style.width = clamp(v, 0, 100) + "%"; });
        });
      }
      renderFame();
      var w = "";
      if (S.hid.scandal >= 60) w += '<span class="warn">⚠ やらかしが溜まっている…</span>';
      if (S.hid.money >= 70) w += '<span class="warn">⚠ 金欠が深刻</span>';
      if (S.hid.hp <= 30) w += '<span class="warn">⚠ 体力が限界に近い</span>';
      if (S.ota === 2) w += '<span class="warn">⚠ 太オタがガチ恋化（監視・疑惑リスク）</span>';
      if (S.phase === "idol" && S.age >= 27) w += '<span class="warn">⚠ 卒業の空気が漂っている…</span>';
      $("warnings").innerHTML = w;
      var sb = $("st-banner");
      if (S.buzz.on && S.phase === "idol") {
        sb.textContent = "🔥 大バズりラッシュ中！ 残り " + S.buzz.left + " スピン（フォロワー＆ファン爆増）🔥";
        sb.classList.add("on");
        try { startRushBgm(); } catch (e) {}
        /* ラッシュ中は背景レイヤー（#rush-bg＋body::before/::after）に加え、
           粒子のきらめきも厚くする（総数上限90の中で・ボタン領域では消去） */
        if (Math.random() < 0.6) { try { spawnParticles(7, MIX_STAR, "rain"); if (Math.random() < 0.4) spawnParticles(5, MIX_HEART, "spiral"); } catch (e) {} }
      } else {
        sb.classList.remove("on");
        try { stopRushBgm(); } catch (e) {}
      }
      document.body.classList.toggle("st-on", !!(S.buzz.on && S.phase === "idol"));
      renderHold(S.nextHeat, S.nextHeat >= 2 && !FXBUSY);
    }
    function bump(key) {
      var el = $("stat-" + key);
      if (el) { el.classList.remove("bump"); void el.offsetWidth; el.classList.add("bump"); }
    }
    function phaseName() {
      return { birth: "出生ガチャ", school: "学生時代", entry: "アイドルへの入口", agency: "事務所選択", debut: "デビューライブ", idol: S.agencyName + " 所属", end: "結果" }[S.phase] || "";
    }
    function renderHUD() {
      $("phase-name").textContent = phaseName();
      $("spin-count").textContent = S.phase === "idol" ? "活動 " + S.idolSpins + " 回目" : "";
      $("age-line").textContent = S.age + "歳" + (S.phase === "idol" ? "｜" + S.agencyName : "");
      renderStats();
      renderCareerHud();
      updateSkipBtn();
    }
    function countUpDays(from, to, plusText) {
      var el = $("days-num");
      var start = null, dur = 480;
      function step(ts) {
        if (!start) start = ts;
        var t = Math.min(1, (ts - start) / dur);
        el.textContent = Math.round(from + (to - from) * (1 - Math.pow(1 - t, 3))).toLocaleString();
        if (t < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
      $("days-plus").textContent = plusText || "";
    }
    function fmtYen(n) { return Math.round(n).toLocaleString() + "円"; }
    function fmtYenSigned(n) { return (n > 0 ? "+" : n < 0 ? "−" : "±") + Math.abs(Math.round(n)).toLocaleString() + "円"; }
    function incomePanelHtml() {
      if (!S || !S.income || S.income.chekiTotal == null) return "";
      var inc = S.income;
      var deltaHtml;
      if (!inc.prevYen) deltaHtml = '<span class="income-delta flat">初月の月収</span>';
      else if (inc.deltaYen > 0) deltaHtml = '<span class="income-delta up">前月比 +' + inc.deltaYen.toLocaleString() + "円 ↑</span>";
      else if (inc.deltaYen < 0) deltaHtml = '<span class="income-delta down">前月比 −' + Math.abs(inc.deltaYen).toLocaleString() + "円 ↓</span>";
      else deltaHtml = '<span class="income-delta flat">前月比 ±0円</span>';
      var chips = "";
      chips += '<span class="income-chip">常連分 ' + (inc.chekiRegular || 0) + "枚</span>";
      if (inc.chekiNew) chips += '<span class="income-chip">新規客分 ' + inc.chekiNew + "枚</span>";
      if (inc.chekiOta) chips += '<span class="income-chip">太オタのまとめ買い ' + inc.chekiOta + "枚</span>";
      chips += '<span class="income-chip">チェキ売上 ' + fmtYen(inc.grossYen || 0) + "</span>";
      if (inc.baitoYen) chips += '<span class="income-chip">バイト ' + fmtYenSigned(inc.baitoYen) + "（別枠・月収に含めない）</span>";
      var note = "";
      if (inc.deltaYen < 0 && (S.lastChurn || 0) > 0) note = '<div class="income-note">常連が減った分、チェキも減った。離脱した常連 ' + S.lastChurn + '人の穴は、そのまま月収に出る。</div>';
      else if (inc.quiet && inc.deltaYen < 0) note = '<div class="income-note">今月は活動が少なめで来場が落ち、チェキが減った月。常連の足も遠のきやすい時期だ。</div>';
      else if (inc.deltaYen < 0) note = '<div class="income-note">前月より月収ダウン。チェキ枚数が減れば、バックもそのまま減る。</div>';
      else if (inc.deltaYen >= 10000) note = '<div class="income-note">今月はチェキが伸びた月。常連の来場とまとめ買いが噛み合った。</div>';
      return '<div class="income-panel"><div class="income-head"><span class="income-title">今月の月収（チェキバックのみ）</span>' + deltaHtml + '</div>' +
        '<div class="income-note" style="margin-top:6px">チェキ ' + (inc.chekiTotal || 0) + "枚 × 1,500円 ＝ 売上 " + fmtYen(inc.grossYen || 0) + " → 3割バックで</div>" +
        '<div class="income-total-row"><span class="income-total-label">月収</span><span class="income-total' + (inc.deltaYen < 0 ? " down" : "") + '" id="income-total-num">' + (inc.prevYen || 0).toLocaleString() + '</span><span class="income-total-unit">円</span><span style="font-size:12px;font-weight:700;color:var(--ink-dim)">（1枚あたり450円）</span></div>' +
        '<div class="income-chips">' + chips + "</div>" + note + "</div>";
    }
    function animateIncomeTotal() {
      var el = $("income-total-num");
      if (!el || !S || !S.income) return;
      var from = S.income.prevYen || 0, to = S.income.yen || 0;
      if (RM || from === to) { el.textContent = to.toLocaleString(); return; }
      var start = null, dur = 620;
      function step(ts) {
        if (!start) start = ts;
        var t = Math.min(1, (ts - start) / dur);
        var v = Math.round(from + (to - from) * (1 - Math.pow(1 - t, 3)));
        el.textContent = v.toLocaleString();
        if (t < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    }
    function showCard(tag, title, text, deltasHtml) {
      var c = $("card");
      c.classList.remove("pop"); void c.offsetWidth; c.classList.add("pop");
      var incHtml = "";
      if (S && S.income && S.income.fresh) { incHtml = incomePanelHtml(); S.income.fresh = false; }
      c.innerHTML = '<span class="ev-tag">' + tag + "</span><h2>" + title + "</h2><p>" + text + "</p>" +
        (deltasHtml ? '<div class="deltas">' + deltasHtml + "</div>" : "") + incHtml;
      if (incHtml) animateIncomeTotal();
      /* 新しいカードが画面外にある時だけ見える位置へ寄せる。前のカードを読みに
         下へスクロールしたままだと、新しい結果が画面の上に取り残されるため。
         スピンボタン自体は下部の固定バーに常駐するので、押すための移動は不要 */
      try {
        var stg = $("stage");
        if (stg && !stg.classList.contains("hidden") && $("hud").classList.contains("on")) {
          var r = stg.getBoundingClientRect();
          var bar = document.querySelector(".actionbar");
          var barH = bar ? bar.offsetHeight : 96;
          if (r.top < 4 || r.top > window.innerHeight - barH - 48) {
            window.scrollTo({ top: Math.max(0, window.scrollY + r.top - 8), behavior: RM ? "auto" : "smooth" });
          }
        }
      } catch (e) {}
    }
    /* 可視パラメータの増減は数値チップで都度表示。隠しパラメータ（金欠・やらかし・体力）だけは従来どおり方向のみ */
    var HIDDEN_CHIP_NAMES = { "金欠": 1, "やらかし": 1, "体力": 1 };
    function deltaChips(list) {
      return list.map(function (d) {
        var cls = d.v > 0 ? "up" : d.v < 0 ? "down" : "";
        if (HIDDEN_CHIP_NAMES[d.name]) {
          var arrow = d.v > 0 ? " ↑" : d.v < 0 ? " ↓" : "";
          return '<span class="delta ' + cls + '">' + d.name + arrow + "</span>";
        }
        var sign = d.v > 0 ? " +" + d.v : d.v < 0 ? " −" + Math.abs(d.v) : " ±0";
        return '<span class="delta ' + cls + '">' + d.name + sign + "</span>";
      }).join("");
    }
    /* 節目のまとめ表示用：能力パラメータの数値グリッド */
    function revealStatsHtml() {
      var rows = [["容姿", S.st.looks], ["歌唱", S.st.sing], ["ダンス", S.st.dance], ["トーク", S.st.talk], ["メンタル", S.st.mental], ["運", S.st.luck]].map(function (p) {
        return '<div class="reveal-cell"><div class="reveal-name">' + p[0] + '</div><div class="reveal-val">' + p[1] + "</div>" + bandHtml(p[1], "reveal-label", "reveal-next") + "</div>";
      }).join("");
      return '<div class="reveal-grid">' + rows + "</div>" + careerLineHtml();
    }
    function cutin(text, sound) {
      $("cutin-text").textContent = text;
      var c = $("cutin");
      c.classList.remove("on"); void c.offsetWidth; c.classList.add("on");
      if (sound) sfx(sound);
      setTimeout(function () { c.classList.remove("on"); }, 950);
      /* 熱いカットインは画面全体演出に格上げ（ラッシュは多段＋BGMレイヤー） */
      try {
        if (text.indexOf("大バズりラッシュ突入") >= 0) { sfx("rushIn"); try { startRushBgm(); } catch (e) {} megaCutinChain([{ t: "バズり発生！", v: "" }, { t: "大バズり！！", v: "gold" }, { t: "ラッシュ突入！！！", v: "rainbow", sub: "大バズりラッシュ突入" }]); setTimeout(function () { if (!fxSkip) { goldRainbowFlash("gold"); colorWave("rainbow"); spawnParticles(30, MIX_ALL, "burst"); } }, RM ? 50 : 1080); }
        else if (text.indexOf("大バズりラッシュ継続") >= 0) { sfx("evolve"); flashyBurst(5, "ラッシュ継続！！！"); }
        else if (text.indexOf("大バズりラッシュ終了") >= 0) { try { stopRushBgm(); } catch (e) {} }
        else if (text.indexOf("記録更新") >= 0) { flashyBurst(5, "記録更新！！"); multiShower(2); }
        else if (text.indexOf("完売") >= 0) { flashyBurst(4, "チェキ完売！！"); spawnParticles(18, MIX_CHEKI, "cheki"); }
        else if (text.indexOf("危機一髪") >= 0) flashyBurst(3, text);
        else if (text.indexOf("大バズりラッシュで") >= 0) spawnParticles(30, MIX_ALL, "rain");
      } catch (e) {}
    }
    function safePop(text) {
      var el = $("safe-pop");
      el.textContent = text || "セーフ！";
      el.classList.remove("on"); void el.offsetWidth; el.classList.add("on");
      sfx("safe"); vib([20, 30, 40]);
      setTimeout(function () { el.classList.remove("on"); }, 1050);
      try {
        if ((text || "").indexOf("復活") >= 0) { sfx("jackpot"); flashyBurst(5, "復活！！！"); goldRainbowFlash("gold"); }
        else spawnParticles(26, ["💖", "✨", "⭐", "📸"], "fountain");
      } catch (e) {}
    }
    function setMain(label, enabled) {
      var b = $("btn-main");
      b.textContent = label;
      b.disabled = !enabled;
      b.classList.toggle("hidden", !!S.pendingChoice);
    }
    function showChoices(choices) {
      S.pendingChoice = choices;
      var box = $("choices");
      box.innerHTML = "";
      choices.forEach(function (ch) {
        var b = document.createElement("button");
        b.className = "btn-choice";
        b.innerHTML = ch.label + (ch.hint ? "<small>" + ch.hint + "</small>" : "");
        b.addEventListener("click", function () {
          if (FXBUSY) { skipFx(); return; }
          box.classList.remove("on"); box.innerHTML = "";
          S.pendingChoice = null;
          $("btn-main").classList.remove("hidden");
          ch.fn();
        });
        box.appendChild(b);
      });
      box.classList.add("on");
      $("btn-main").classList.add("hidden");
    }

    /* ================= sudden death ================= */
    var DEATHS = [
      { maxAge: 8,  name: "トラックに轢かれて人生終了", text: "外遊びの帰り道、角から来たトラックと鉢合わせ。アイドルになる前に人生が終わった。異世界転生フラグだけが立ったまま回収されることはなかった。" },
      { maxAge: 8,  name: "餅を詰まらせて人生終了", text: "お正月、祖母の家の餅が喉に詰まった。アイドル生活どころか、小学校にもまだ通えていない。" },
      { maxAge: 12, name: "川で流されて人生終了", text: "夏休み、友達と行った川遊びで足を滑らせた。浮き輪は岸に残されたままだった。" },
      { maxAge: 18, name: "自転車事故で人生終了", text: "下校途中、雨でスリップした自転車ごと転倒。ヘルメットは家に置いてきていた。" },
      { maxAge: 99, name: "過労で倒れて、そのまま", text: "ライブ、レッスン、バイト、配信。睡眠3時間が何ヶ月も続いたある朝、体が限界を迎えた。運営は「体調不良のため活動休止」とだけ発表した。" }
    ];
    /* 抽選だけ先に行い、結果オブジェクトを返す（演出は呼び出し側） */
    function rollDeath() {
      var p = 0.004 + (50 - S.st.luck) * 0.00035;
      p = clamp(p, 0.0012, 0.024);
      if (S.phase === "idol") p *= 0.65;
      if (Math.random() >= p) return null;
      var pool = DEATHS.filter(function (d) { return S.age <= d.maxAge; });
      if (S.phase !== "idol") pool = pool.filter(function (d) { return d.maxAge <= 18; });
      if (!pool.length) return null;
      var d = pick(pool);
      return { name: d.name, text: d.text, death: true };
    }

    /* ================= endings ================= */
    /* 評価は人気軸（fameRank）に一本化。日数はもう物差しにしない */
    function rankTitle(days, death) { return fameRank(death); }
    function endGame(ending) {
      S.phase = "end";
      S.ending = ending;
      /* 転生（移籍）オファーは人気が高いほど来やすく、無名だとほぼ来ない（確率は表示しない） */
      S.transferOffer = !ending.death && Math.random() < transferOfferChance();
      if (S.agency) {
        if (curLv() > (S.careerPrestige || 0)) { S.careerPrestige = curLv(); S.careerStageName = curStageName(); }
        if (!S.careerStageName) S.careerStageName = curStageName();
        S.legs.push({
          agency: S.agencyName,
          days: S.days - (S.legStartDays || 0),
          peakFans: S.legPeakFans || S.st.fans,
          stage: curStageName(),
          ending: ending.name
        });
      }
      /* 結末図鑑：到達した結末と舞台を端末に記録（周回をまたいで埋まる） */
      try {
        careerData.endings[ending.name] = true;
        curStages().forEach(function (sd, zi) { if (zi <= S.stageTier) careerData.stages[sd.name] = true; });
        if (S.careerStageName) careerData.stages[S.careerStageName] = true;
        saveCareer();
      } catch (e) {}
      document.body.classList.remove("st-on");
      $("reach-ov").classList.remove("on");
      $("stamp-ov").classList.remove("on");
      $("hud").classList.remove("on");
      $("stage").classList.add("hidden");
      $("btn-main").classList.add("hidden");
      $("btn-skip").classList.add("hidden");
      $("choices").classList.remove("on");
      var rw = $("screen-result");
      rw.classList.add("on");
      $("r-ending").textContent = ending.name;
      var rateEl = $("r-rate");
      if (rateEl) {
        var rr2 = endingRate(ending.name);
        rateEl.textContent = rr2 !== null ? "この結末の排出率 " + endingRateText(ending.name) : "";
        rateEl.classList.toggle("rare", rr2 !== null && rr2 < 1);
        rateEl.style.display = rr2 !== null ? "" : "none";
      }
      $("r-fol").textContent = S.followers.toLocaleString();
      $("r-rank").textContent = (ending.death ? "享年 " + S.age + "歳｜" : "") + fameRank(ending.death);
      var ro = $("r-reinc-origin");
      if (ro) {
        if (ending.death) ro.textContent = "突然死のため、転生（移籍）はできません。";
        else if (S.transferOffer) ro.innerHTML = '<span style="font-size:16px;font-weight:900;color:var(--gold)">✦ 別の事務所から声がかかった！ ✦</span><br>このまま引退するか、「転生する」でその事務所へ移籍して再デビューするか選べます（年齢とキャリアは継続。フォロワーとファンは一部だけついてきます）。';
        else ro.textContent = "声をかけてくれる事務所はなかった。ここで引退となる。「引退する」で最終結果を確認できます。";
      }
      var score = activityScore();
      var best = "";
      if (!ending.death && score > sessionBestScore) {
        sessionBestScore = score; sessionBestFol = S.followers;
        best = "活躍度 自己ベスト更新！（" + score.toLocaleString() + "）";
      } else if (sessionBestScore > 0) {
        best = "自己ベスト：活躍度 " + sessionBestScore.toLocaleString() + "（フォロワー " + sessionBestFol.toLocaleString() + "人）";
      }
      $("r-best").textContent = best;
      $("title-best").textContent = sessionBestScore > 0 ? "自己ベスト：活躍度 " + sessionBestScore.toLocaleString() + "（フォロワー " + sessionBestFol.toLocaleString() + "人）" : "";
      $("r-text").textContent = ending.text;
      /* マネタイズ導線：頼み方を結末（感情のピーク）に寄せる。文言だけを結果ごとに差し替え、リンク先は共通のOFUSE */
      try {
        var rankNow = fameRank(ending.death);
        var pitchEl = $("r-support-pitch"), headEl = $("ofuse-headline"), boxPitchEl = $("ofuse-pitch");
        var pitchMsg, headMsg, boxMsg;
        if (ending.death) {
          pitchMsg = "突然の終わりでした…。この理不尽さが刺さったら、供養に100円から置いていってください。";
          headMsg = "供養のお布施、受付中です";
          boxMsg = "アイドルになる前に終わることもあるのが、このゲームのリアルです。面白かったら供養がてら、100円からお願いします。";
        } else if (Math.max(S.followers, S.groupFollowers) >= 300000) {
          pitchMsg = "「" + rankNow + "」まで育てたあなたへ。この到達感が気持ちよかったら、100円からお布施をお願いします。";
          headMsg = "頂点級の結果、おめでとうございます";
          boxMsg = "ここまで来られる人はひと握りです。その記念に、支援者としてお名前を残していきませんか。100円から、OFUSE側で金額は変更できます。";
        } else if (Math.max(S.followers, S.groupFollowers) >= 30000) {
          pitchMsg = "「" + rankNow + "」——立派な人気組です。楽しめたら、100円からのお布施で次の作品を応援してください。";
          headMsg = "人気組まで育ててくれてありがとう";
          boxMsg = "人気組まで育てるのは簡単じゃありません。遊んでくれたお礼に、ここで支援の仕組みを用意しています。無理のない金額で大丈夫です。";
        } else if (Math.max(S.followers, S.groupFollowers) >= 1000) {
          pitchMsg = "「" + rankNow + "」の人生でした。もう1周したくなったら、その前に100円から置いていってもらえると嬉しいです。";
          headMsg = "遊んでくれてありがとうございました";
          boxMsg = "このゲームは無料です。面白かった分だけお布施で返してもらえると、次のスロットを作り続けられます。";
        } else {
          pitchMsg = "地底からのスタート、お疲れさまでした…。笑えたら、100円から置いていってください。次は伸びますように。";
          headMsg = "厳しい人生でしたね…";
          boxMsg = "伸びない現実も含めて地下アイドルです。クスッと来たら、100円からのお布施が次の作品の制作費になります。";
        }
        if (pitchEl) pitchEl.textContent = pitchMsg;
        if (headEl) headEl.textContent = headMsg;
        if (boxPitchEl) boxPitchEl.textContent = boxMsg;
      } catch (e) {}
      var legDays = S.agency ? (S.days - (S.legStartDays || 0)) : S.days;
      var html = "";
      html += '<div class="stat"><div class="s-name">グループフォロワー</div><div class="s-val">' + S.groupFollowers.toLocaleString() + "</div></div>";
      html += '<div class="stat"><div class="s-name">拠点</div><div class="s-val">' + baseNameOf(S.base) + "</div></div>";
      html += '<div class="stat"><div class="s-name">最大ファン（この所属）</div><div class="s-val">' + (S.legPeakFans || S.st.fans).toLocaleString() + '<span style="font-size:11px"> 人</span></div></div>';
      html += '<div class="stat"><div class="s-name">到達した舞台（この所属）</div><div class="s-val" style="font-size:13px;line-height:1.3">' + curStageName() + "</div></div>";
      html += '<div class="stat"><div class="s-name">この所属の日数</div><div class="s-val">' + legDays.toLocaleString() + '<span style="font-size:11px"> 日</span></div></div>';
      $("r-stats").innerHTML = html;
      var ch = "";
      ch += '<div class="stat"><div class="s-name">個人フォロワー</div><div class="s-val">' + S.followers.toLocaleString() + "</div></div>";
      ch += '<div class="stat"><div class="s-name">最大ファン（通算）</div><div class="s-val">' + S.peakFans.toLocaleString() + '<span style="font-size:11px"> 人</span></div></div>';
      ch += '<div class="stat"><div class="s-name">最高の舞台（通算）</div><div class="s-val" style="font-size:13px;line-height:1.3">' + (S.careerStageName || curStageName()) + "</div></div>";
      ch += '<div class="stat"><div class="s-name">アイドル生活（通算）</div><div class="s-val">' + S.days.toLocaleString() + '<span style="font-size:11px"> 日</span></div></div>';
      ch += '<div class="stat"><div class="s-name">最高月収（チェキバック）</div><div class="s-val">' + (S.income ? (S.income.peakYen || 0) : 0).toLocaleString() + '<span style="font-size:11px"> 円</span></div></div>';
      ch += '<div class="stat"><div class="s-name">最終月収（チェキバック）</div><div class="s-val">' + (S.income ? (S.income.lastYen || 0) : 0).toLocaleString() + '<span style="font-size:11px"> 円</span></div></div>';
      var rc = $("r-career"); if (rc) rc.innerHTML = ch;
      var rl = $("r-legs");
      if (rl) {
        if (S.legs.length > 1) {
          rl.innerHTML = "<b>所属の履歴（通算キャリア）</b><br>" + S.legs.map(function (L, i) {
            return (i + 1) + ". " + L.agency + "：" + L.days.toLocaleString() + "日／最大ファン " + L.peakFans.toLocaleString() + "人／最高の舞台『" + L.stage + "』／結末『" + L.ending + "』";
          }).join("<br>") + "<br>転生（移籍）" + S.transfers + " 回";
        } else rl.innerHTML = "";
      }
      var ah = "";
      STAT_DEFS.forEach(function (d) {
        var v = d.key === "fans" ? S.st.fans : S.st[d.key];
        ah += '<div class="stat"><div class="s-name">' + d.name + '</div><div class="s-val">' + v + "</div>" +
          (d.key === "fans" ? "" : bandHtml(v, "s-label", "s-next")) + "</div>";
      });
      ah += '<div class="stat"><div class="s-name">年齢</div><div class="s-val">' + S.age + "歳</div></div>";
      ah += '<div class="stat"><div class="s-name">業界評価</div><div class="s-val">' + (S.industry || 0) + "</div></div>";
      ah += '<div class="stat"><div class="s-name">活躍度</div><div class="s-val">' + score.toLocaleString() + "</div></div>";
      $("r-ability").innerHTML = ah;
      $("result-actions").classList.remove("hidden");
      /* 転生ボタンはオファーが来た時だけ。引退は突然死以外で選べる */
      $("btn-reinc").classList.toggle("hidden", !S.transferOffer);
      $("btn-retire").classList.toggle("hidden", !!ending.death);
      $("btn-again").classList.toggle("hidden", !ending.death);
      if (S.transferOffer) {
        setTimeout(function () {
          try { flashyBurst(4, "移籍オファー到来！"); } catch (e) {}
        }, 700);
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
      try { stopRushBgm(); } catch (e) {}
      /* 結果画面：到達度で祝福を7段階に（ドーム級は虹フラッシュ＋多重シャワー、短命は静かに） */
      try {
        rw.classList.remove("celebrate", "celebrate-gold", "celebrate-rainbow");
        var f2 = Math.max(S.followers, S.groupFollowers);
        if (!ending.death && f2 >= 600) {
          var tier = f2 >= 500000 ? 6 : f2 >= 420000 ? 5 : f2 >= 300000 ? 4 : f2 >= 80000 ? 3 : f2 >= 30000 ? 2 : f2 >= 5000 ? 1 : 0;
          rw.classList.add(tier >= 5 ? "celebrate-rainbow" : tier >= 3 ? "celebrate-gold" : "celebrate");
          if (tier >= 3) rw.classList.add("celebrate");
          setTimeout(function () {
            if (tier >= 6) { /* 東京ドーム級 */ goldRainbowFlash("rainbow"); flashyBurst(6, "ドーム級！！！"); sfx("jackpot"); multiShower(3); setTimeout(function () { goldRainbowFlash("gold"); colorWave("double"); spawnParticles(20, MIX_CHEKI, "cheki"); }, RM ? 80 : 700); }
            else if (tier === 5) { /* 武道館級 */ goldRainbowFlash("gold"); flashyBurst(6, "武道館級！！"); sfx("jackpot"); multiShower(3); }
            else if (tier === 4) { /* 地下トップ級 */ flashyBurst(5, "伝説！！"); multiShower(2); setTimeout(function () { colorWave(true); }, 450); }
            else if (tier === 3) { flashyBurst(4, "地下トップ級！"); multiShower(2); }
            else if (tier === 2) { flashyBurst(3, "人気組！"); spawnParticles(36, MIX_ALL, "rain"); }
            else if (tier === 1) { spawnParticles(36, MIX_ALL, "rain"); screenShake(false); megaCutin("お疲れさま！", "gold", false); }
            else { spawnParticles(30, ["🎉", "✨", "💖", "⭐"], "rain"); screenShake(false); }
          }, 280);
        } else if (!ending.death && f2 >= 150) {
          setTimeout(function () { spawnParticles(16, ["✨", "⭐", "💖"], "rain"); }, 280);
        }
      } catch (e) {}
    }

    /* ================= BIRTH ================= */
    function rollBirth() {
      BIRTH_DEFS.forEach(function (d) {
        var v = rr(5, 99);
        if (Math.random() < 0.12) v = rr(80, 99);
        if (Math.random() < 0.08) v = rr(5, 25);
        S.birth[d.key] = v;
      });
      /* 伸び型：個人バズ型（個人が公式を超える）か、グループ牽引型（公式主導）か */
      var pPersonal = 0.38 + (S.birth.looks - 50) * 0.003 + (S.birth.parent >= 65 ? 0.04 : 0);
      S.growthType = Math.random() < pPersonal ? "personal" : "official";
      S.st.looks = S.birth.looks;
      S.st.sing = Math.round(S.birth.singT * 0.6) + 10;
      S.st.dance = Math.round(S.birth.danceT * 0.6) + 10;
      S.st.luck = S.birth.luck;
      S.hid.money = S.birth.wealth >= 65 ? 5 : S.birth.wealth >= 40 ? 20 : 45;
    }
    function showBirthCard(revealUpTo) {
      var rows = BIRTH_DEFS.map(function (d, i) {
        if (i < revealUpTo) {
          return '<div class="gacha-row"><span class="gacha-name">' + d.name + '</span><span><span class="gacha-val" id="gv-' + d.key + '">' +
            S.birth[d.key] + '</span><div class="gacha-note">' + birthNote(d.key, S.birth[d.key]) + "</div>" +
            bandHtml(S.birth[d.key], "gacha-band", "gacha-next") + "</span></div>";
        }
        return '<div class="gacha-row"><span class="gacha-name">' + d.name + '</span><span class="gacha-val gacha-hidden">？？</span></div>';
      }).join("");
      var c = $("card");
      c.innerHTML = '<span class="ev-tag">出生ガチャ</span><h2>' +
        (revealUpTo === 0 ? "生まれた。パラメータを1つずつめくろう" : revealUpTo >= 6 ? "出生ガチャ結果" : "パラメータ開示中…") +
        "</h2>" + rows +
        (revealUpTo >= 6 ? "<p style='margin-top:10px'>この体で人生が始まる。歌唱とダンスは素質をもとにした初期値。ここから育てるのは自分だ。</p><p style='margin-top:6px'>この子の伸び型は「" + (S.growthType === "personal" ? "個人バズ型（個人のバズがグループを引っ張る）" : "グループ牽引型（公式の伸びに個人が引っ張られる）") + "」の気配がする。</p>" : "");
    }
    function spinBirth() {
      if (S.birthIdx === 0) rollBirth();
      if (S.birthIdx < 6) {
        var d = BIRTH_DEFS[S.birthIdx];
        S.birthIdx++;
        showBirthCard(S.birthIdx);
        var el = $("gv-" + d.key);
        if (el) {
          var target = S.birth[d.key], n = 0;
          sfx("lever");
          var iv = setInterval(function () {
            el.textContent = rr(5, 99);
            if (++n > 6) {
              clearInterval(iv); el.textContent = target;
              sfx(target >= 85 ? "upgrade" : "stop"); vib(12);
            }
          }, 40);
        }
        renderHUD();
        setMain(S.birthIdx < 6 ? "次のパラメータをめくる" : "幼少期へ進む", true);
        return;
      }
      S.phase = "school";
      S.nextHeat = drawNextHeat();
      renderHUD();
      setMain("スピン", true);
      showCard("幼少期", "ごく普通の子ども時代", "子役でもモデルでもない、ただの子ども。アイドルはまだテレビとスマホの中の存在。ここから人生が少しずつ動き出す。", "");
      yochiyomi();
    }

    /* ================= SCHOOL ================= */
    var SCHOOL_PLAIN = [
      { age: 7, tag: "小学生", title: "学芸会で主役級の役", text: "劇の歌のシーンで声がよく通った。先生に「あなた歌上手いわね」と言われ、人生で初めて「歌」を意識した。", fx: [["sing", 6]] },
      { age: 9, tag: "小学生", title: "カラオケで高得点", text: "家族で行ったカラオケで90点台を連発。親戚のおじさんが「アイドルになれるぞ」と笑った。冗談のつもりだったろうが、本人は少し本気にした。", fx: [["sing", 5], ["talk", 3]] },
      { age: 12, tag: "小学生", title: "運動会のダンスで目立つ", text: "団体ダンスの練習で、振りを一番早く覚えた。友達に教える側に回り、なんとなく「ステージ側の人間」の気分を味わった。", fx: [["dance", 6]] },
      { age: 15, tag: "中学生", title: "垢抜けイベント発生", text: "中学に入り、髪型と眉毛を整えたら「あの子かわいくなった」と噂になった。鏡を見る時間が少し増えた。", fx: [["looks", 7], ["mental", 4]] },
      { age: 16, tag: "高校生", title: "踊ってみたを投稿", text: "制服で踊ってみた動画をSNSに上げた。再生数は3桁止まりだったが、コメント欄の「かわいい」が3件ついた。それだけで1週間頑張れた。", fx: [["dance", 4], ["talk", 4]], fol: function () { return rr(15, 70); } },
      { age: 17, tag: "高校生", title: "文化祭バンドでボーカル", text: "軽音部の助っ人ボーカルとして文化祭のステージに立った。体育館のざわめきが静かになる瞬間を覚えている。あの感覚が忘れられない。", fx: [["sing", 7], ["mental", 5]] }
    ];
    var SCHOOL_CHOICE_1 = {
      age: 10, tag: "小学生", title: "習い事、どうする？",
      text: "友達がダンス教室に通い始めた。親に相談すると「本気なら考えてもいい」とのこと。何を選ぶ？",
      choices: [
        { label: "ダンス教室に通う", hint: "お金はかかるが、基礎が身につく", fn: function () {
          var gain = S.birth.wealth >= 40 ? 12 : 6;
          if (S.birth.wealth < 40) S.hid.money = clamp(S.hid.money + 10, 0, 100);
          S.st.dance += gain; afterSchoolChoice("ダンス教室に通い始めた。週1回、鏡の前で汗をかく日々。基礎体力とリズム感が体に染みついていく。", [["ダンス", gain]]); } },
        { label: "歌のレッスン（ボイトレ）", hint: "声を武器にする道", fn: function () {
          var gain = S.birth.wealth >= 40 ? 12 : 6;
          if (S.birth.wealth < 40) S.hid.money = clamp(S.hid.money + 10, 0, 100);
          S.st.sing += gain; afterSchoolChoice("ボイトレに通い始めた。腹式呼吸から地道に積み上げ、声の伸びが明らかに変わった。", [["歌唱", gain]]); } },
        { label: "習い事はしない", hint: "放課後は友達と全力で遊ぶ", fn: function () {
          S.st.talk += 8; S.st.mental += 6; afterSchoolChoice("習い事はせず、放課後は友達と遊び倒した。コミュ力とメンタルの土台はこの時期にできた気がする。", [["トーク", 8], ["メンタル", 6]]); } }
      ]
    };
    var SCHOOL_CHOICE_2 = {
      age: 14, tag: "中学生", title: "文化祭の出し物、どう出る？",
      text: "クラスと部活、両方から声がかかった。文化祭でどの立ち位置を選ぶ？",
      choices: [
        { label: "ステージで歌う", hint: "度胸と歌唱が試される", fn: function () {
          S.st.sing += 8; S.st.mental += 4; afterSchoolChoice("文化祭のステージでソロパートを歌い切った。拍手の大きさに手が震えた。", [["歌唱", 8], ["メンタル", 4]]); } },
        { label: "ダンスで魅せる", hint: "振り付けも自分たちで考える", fn: function () {
          S.st.dance += 8; S.st.looks += 3; afterSchoolChoice("ダンスチームのセンターで踊った。写真が学年中に回り、少しだけ有名人になった気分。", [["ダンス", 8], ["容姿", 3]]); } },
        { label: "裏方で支える", hint: "音響・照明。目立たないけど確実に力がつく", fn: function () {
          S.st.talk += 7; afterSchoolChoice("裏方として音響を担当。ステージの仕組みを内側から学んだ。将来どこかで効いてくる経験。", [["トーク", 7]]); } }
      ]
    };
    function afterSchoolChoice(text, deltas) {
      renderHUD();
      showCard("選択結果", "決めたのは自分", text, deltaChips(deltas.map(function (d) { return { name: d[0], v: d[1] }; })));
      deltas.forEach(function (d) { bump({ "歌唱": "sing", "ダンス": "dance", "トーク": "talk", "メンタル": "mental", "容姿": "looks" }[d[0]]); });
      setMain("スピン", true);
    }
    function spinSchool() {
      var death = rollDeath();
      var step = S.schoolStep;
      var isChoiceStep = (step === 1 || step === 3);
      var rank = death ? 0 : isChoiceStep ? 2 : 3;
      var heat = drawHeat(rank, S.nextHeat);
      var giji = !death && heat >= 3 && Math.random() < 0.3 ? 1 : 0;
      S.busy = true;
      playSpinFx({ heat: heat, giji: giji, finals: finalsFor(rank, !!death) }).then(function () {
        S.busy = false;
        if (death) { ippatsuFx(true).then(function () { endGame(death); }); return; }
        S.nextHeat = drawNextHeat();
        S.schoolStep++;
        if (step === 1) { S.age = SCHOOL_CHOICE_1.age; renderHUD(); showCard(SCHOOL_CHOICE_1.tag, SCHOOL_CHOICE_1.title, SCHOOL_CHOICE_1.text, ""); showChoices(SCHOOL_CHOICE_1.choices); return; }
        if (step === 3) { S.age = SCHOOL_CHOICE_2.age; renderHUD(); showCard(SCHOOL_CHOICE_2.tag, SCHOOL_CHOICE_2.title, SCHOOL_CHOICE_2.text, ""); showChoices(SCHOOL_CHOICE_2.choices); return; }
        if (step >= 5) { S.phase = "entry"; spinEntry(); return; }
        var poolIdx = step === 0 ? [0] : step === 2 ? [1, 2] : [3, 4, 5];
        var ev = SCHOOL_PLAIN[pick(poolIdx)];
        S.age = ev.age;
        ev.fx.forEach(function (f) { S.st[f[0]] = clamp(S.st[f[0]] + f[1], 1, 99); });
        if (ev.fol) growFollowers(ev.fol(), 0);
        renderHUD();
        ev.fx.forEach(function (f) { bump(f[0]); });
        showCard(ev.tag, ev.title, ev.text, deltaChips(ev.fx.map(function (f) {
          return { name: { sing: "歌唱", dance: "ダンス", talk: "トーク", looks: "容姿", mental: "メンタル" }[f[0]], v: f[1] };
        })));
        setMain("スピン", true);
        yochiyomi();
      });
    }

    /* ================= ENTRY & AGENCY ================= */
    var ENTRIES = [
      { title: "街でスカウトされた", text: "学校帰り、駅前で「アイドルのスカウトなんですけど」と声をかけられた。名刺には聞いたことのない事務所の名前。怪しい。でも、少しだけ心が躍った。" },
      { title: "自分で応募した", text: "深夜、スマホで事務所の応募フォームを開いた。証明写真は自撮りで代用。送信ボタンを押す手が震えた。数日後、面接の案内が届いた。" },
      { title: "友達に誘われた", text: "「うちのグループ、メンバー募集してるんだけど来ない？」アイドル活動をしていた友達からの誘い。軽い気持ちで見学に行ったら、そのままレッスンに参加していた。" }
    ];
    function spinEntry() {
      var e = pick(ENTRIES);
      S.age = Math.max(S.age, 18);
      renderHUD();
      showCard("入口イベント", e.title, e.text + "<br><br>問題は、どの事務所に入るかだ。", "");
      setMain("事務所を選ぶ", true);
      S.phase = "agency";
      renderHUD();
    }
    var BASE_CHOICE_DEFS = [
      { id: "tokyo", label: "東京を拠点にする", hint: "箱もフェスも最大規模。O-nest→O-WEST→Zepp→TIFへ。競争も一番激しい" },
      { id: "nagoya", label: "名古屋を拠点にする", hint: "Dt.BLD→ライオンシアター→ReNY→Zepp Nagoya→RAD JAM。東海の結束は固い" },
      { id: "osaka", label: "大阪を拠点にする", hint: "club MERCURY→BIGCAT→なんばHatch→京セラドーム。ノリと熱量の関西ルート" }
    ];
    function showBaseChoices(nextFn, isTransfer) {
      showCard(isTransfer ? "移籍先の拠点" : "拠点選択", "グループの拠点はどこにする？", "拠点でデビューする箱も、目指すフェスも、会場の規模感も変わる。東京は最大規模だが競争も最大。名古屋・大阪は地域の頂点を取ってから全国区（TIF・武道館）へ挑む物語になる。", "");
      showChoices(BASE_CHOICE_DEFS.map(function (b) {
        return { label: b.label, hint: b.hint, fn: function () { S.base = b.id; nextFn(); } };
      }));
    }
    function ensureBase() { if (!S.base) S.base = pick(["tokyo", "nagoya", "osaka"]); }
    function showAgencyChoices() {
      if (!S.base) { showBaseChoices(function () { showAgencyChoices(); }, false); return; }
      showCard("事務所選択", "どの事務所を受ける？（拠点：" + baseNameOf(S.base) + "）", "選んだ事務所で、箱の大きさも、ルールの厳しさも、終わり方も変わる。人生の分岐点だ。", "");
      showChoices([
        { label: "大手事務所・有名グループのオーディション", hint: "受かれば箱もファンも最大。ただし規律は軍隊並みで、繋がりは即解雇。落ちたら出遅れる", fn: auditionBig },
        { label: "中堅の地下事務所", hint: "安定した地下活動。対バンもチェキ会もコンスタント。給料は安い", fn: function () { joinAgency("mid", "中堅地下事務所", 15, "中堅の地下事務所に所属が決まった。大きな箱ではないが、毎週末ライブがある。ここから地道に積み上げていく。"); } },
        { label: "スタートアップ新規事務所", hint: "メンバーもファンもゼロから。運営も素人同然。解散リスクは高いが、化ければ創設メンバー", fn: function () { joinAgency("start", "スタートアップ事務所", 3, "立ち上げたばかりの事務所に入った。レッスン場はレンタルスタジオ、ファンはまだ片手で数えられる。でも全員が本気だった。"); } }
      ]);
    }
    function auditionBig() {
      /* 合否は先に抽選済み。リーチの発展度も別抽選（SPでも落ちる） */
      var pass = Math.random() < 0.55;
      var level = pass ? pick([1, 2, 2, 3]) : pick([1, 1, 2, 3]);
      playReach(level).then(function () {
        if (pass) {
          sfx("fanfare"); vib([40, 40, 80]);
          try { flashyBurst(4, "合格！！"); } catch (e) {}
          joinAgency("big", "大手事務所", 60, "最終審査、合格。憧れの有名グループの新メンバーとしてお披露目が決まった。大きな箱、最初からいるファン、そして鉄の規律。繋がりがバレたら、その日で終わる。");
          $("card").innerHTML += '<p style="margin-top:12px;font-weight:800">審査結果の発表時点のパラメータ</p>' + revealStatsHtml();
        } else {
          sfx("warn");
          S.st.mental = clamp(S.st.mental - 15, 1, 99);
          S.age += 1;
          renderHUD();
          showCard("オーディション結果", "不合格――出遅れた", "最終審査で落ちた。1年が過ぎ、周りは先にデビューしていく。メンタルは削れたが、まだ諦めていない。残りの選択肢から所属先を決めよう。", deltaChips([{ name: "メンタル", v: -15 }]));
          $("card").innerHTML += '<p style="margin-top:12px;font-weight:800">審査シートに書かれていたパラメータ</p>' + revealStatsHtml();
          showChoices([
            { label: "中堅の地下事務所を受ける", hint: "安定した地下活動", fn: function () { joinAgency("mid", "中堅地下事務所", 15, "1年遅れで中堅事務所に所属。同期より遅いスタートだが、審査で揉まれた分だけ覚悟は決まっている。"); } },
            { label: "スタートアップ事務所を受ける", hint: "ゼロからの挑戦", fn: function () { joinAgency("start", "スタートアップ事務所", 3, "1年遅れでスタートアップ事務所に所属。失うものは何もない。ここから這い上がるだけだ。"); } }
          ]);
        }
      });
    }
    function joinAgency(kind, name, fans, text) {
      ensureBase();
      if (!S.careerStageName) S.careerStageName = curStages()[0].name;
      S.agency = kind;
      S.agencyName = name;
      S.legStartDays = S.days;
      if (S.transferring) {
        /* 転生（移籍）：全引き継ぎはしない。前の所属とのコンセプトの違いが
           大きいほど離脱が増える（似た路線ほど残りやすい）。ファン（常連）は
           フォロワーより残りやすい。グループフォロワーは新グループの初期値から。
           やらかしはリセット、体力は立て直す。年齢・日数・業界評価・通算記録は継続 */
        var dist = conceptDistance(S.lastAgencyKind, kind);
        var nameMod = S.nameChoice === "same" ? 0.12 : S.nameChoice === "rename" ? -0.10 : 0;
        var rates = transferKeepRates(dist, nameMod);
        var beforeFol = S.followers, beforeFans = S.st.fans;
        var keptFol = Math.round(beforeFol * rates.fol);
        var keptFans = Math.round(beforeFans * rates.fans);
        S.followers = keptFol;
        S.groupFollowers = 0;
        S.st.fans = fans + keptFans;
        S.nameKept = (S.nameChoice === "same");
        var nameNote = S.nameChoice === "same" ? "同じ芸名のままの転生。古参ファンはすぐ見つけてくれた。" : S.nameChoice === "rename" ? "改名しての転生。新しい名前を覚えてもらうところからだ。" : "";
        S.nameChoice = null;
        S.transferNote = "<br><br>" + transferFlavor(dist) + nameNote + "移籍で個人フォロワーは " + beforeFol.toLocaleString() + "人 → " + keptFol.toLocaleString() + "人（" + (beforeFol - keptFol).toLocaleString() + "人が離れた）。ファン（常連）は " + keptFans.toLocaleString() + "人が残ってくれた。";
        S.hid.scandal = 0;
        S.sin = null;
        S.pendingScandal = false;
        S.buzz.on = false; S.buzz.left = 0;
        S.hid.hp = Math.max(S.hid.hp, S.age >= 28 ? 55 : S.age >= 25 ? 65 : 75);
        S.zeroFansStreak = 0;
        S.idolSpins = 0;
        S.pendingStage = false;
        S.justTransferred = true;
        S.transferring = false;
      } else {
        S.st.fans = fans;
      }
      S.producerLeakUsed = false;
      S.producerFallout = 0;
      S.bestFans = S.st.fans;
      S.peakFans = Math.max(S.peakFans, S.st.fans);
      S.legPeakFans = S.st.fans;
      var gBase = kind === "big" ? rr(750, 980) : kind === "mid" ? rr(420, 700) : rr(300, 480);
      var pBase = S.growthType === "personal" ? Math.round(gBase * (0.9 + Math.random() * 0.9)) : Math.round(gBase * (0.2 + Math.random() * 0.25));
      pBase = clamp(pBase, 60, 800);
      S.followers += pBase;
      S.groupFollowers += gBase;
      S.stageTier = 0;
      S.phase = "debut";
      S.nextHeat = drawNextHeat();
      renderHUD();
      showCard(S.justTransferred ? "移籍決定" : "所属決定", name.indexOf("結成") >= 0 ? name : name + "に所属", text + (S.transferNote || "") + "<br><br>拠点は" + baseNameOf(S.base) + "。ここから知名度とファンが動き出す。まずはデビューライブだ。", "");
      S.transferNote = "";
      setMain("デビューライブへ", true);
      yochiyomi();
    }
