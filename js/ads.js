/* 地下アイドルスロット｜広告と、企業様募集の看板
   ------------------------------------------------------------
   【広告を出す時】
   1. 下の ADS.items の url に、広告のリンクを入れる
   2. ADS.enabled を true にする
   見え方の確認（リンクなしの見本）：
     ?ads=preview          オーディション
     ?ads=preview-agency   地下アイドルのメンバー募集
     ?ads=preview-company  会社のHP
   ------------------------------------------------------------ */
(function () {
  "use strict";
  var w = window, d = document;

  /* ================= 設定 ================= */
  w.ADS = {
    enabled: false,
    items: [
      {
        id: "audition",
        type: "audition",                       // audition＝オーディション／agency＝事務所のメンバー募集／company＝会社のHP
        endings: ["bright", "fired"],           // 出す結末。bright＝明るい7つ、fired＝クビ・解散の7つ。結末の名前を書いてもよい
        url: "https://af.moshimo.com/af/c/click?a_id=5963648&p_id=7713&pc_id=22336&pl_id=96139",
        image: "assets/pr-audition.webp",       // 読めない時は、自前の絵（マイク1本）に替わる
        head: "今日から、{本物の}\nアイドルになってみない？",   // \n＝改行、{ }＝ピンクの字
        body: "",
        button: "オーディションを見てみる"
      }
      /* 事務所のメンバー募集を足す時の見本（前の } の後ろに , を付けてから貼る）
      {
        id: "agency-1", type: "agency", url: "https://…",
        group: "グループ名", place: "活動する場所", age: "年齢", image: ""
      }
         会社のHPを足す時の見本
      {
        id: "company-1", type: "company", url: "https://…",
        head: "1行目\n2行目", body: "", button: "ホームページを見る", image: ""
      }
      */
    ]
  };

  /* 企業様募集の看板（結果画面と、タイトルの足元から出る）。文と連絡先を変える時は、ここだけ直す */
  w.BIZ = {
    to: "企業様・アイドル事務所様へ",
    head: "広告主になる企業様、募集中！",
    body: "会社のHPも、地下アイドルのメンバー募集も載せられます。",
    guide: "詳しくは、DMか下のメールまで。",
    dm: "XのDMで連絡する",
    mail: "メールで連絡する",
    contactUrl: "https://x.com/fukusosu_world",
    mailTo: ["aurea.ai.tokyo", "gmail", "com"],      // 迷惑メールの自動収集を減らすため、分けて置く
    subject: "地下アイドルスロットの広告掲載について"
  };

  /* 病み・過労の結末で出す、相談先の案内1行（text と url の両方が入るまで出ない） */
  w.CARE = { text: "", url: "" };

  /* ================= 種類ごとの決まり ================= */
  var TYPES = {
    audition: { endings: ["bright", "fired"], head: "今日から、{本物の}\nアイドルになってみない？", button: "オーディションを見てみる" },
    agency: { endings: ["bright"], head: "今日から、{本物の}\nアイドルになってみない？", button: "メンバー募集を見てみる" },
    company: { endings: ["bright"], head: "", button: "ホームページを見る" }
  };
  var KICKER = { bright: "スロットの人生は、ここまで。", fired: "スロットでは散々でした。" };
  var SAMPLES = {
    audition: { image: "assets/pr-audition.webp" },
    agency: { group: "（グループ名が入ります）", place: "（場所が入ります）", age: "（年齢が入ります）", image: "assets/pr-audition.webp" },
    company: { head: "（会社の見出しが\nここに2行入ります）" }
  };

  function previewType() {
    var m = /[?&]ads=preview(?:-(audition|agency|company))?(?:&|$)/.exec(location.search);
    return m ? (m[1] || "audition") : "";
  }
  function dress(item, R) {
    var t = TYPES[item.type] || TYPES.company, o = {}, k;
    for (k in item) o[k] = item[k];
    o.type = TYPES[item.type] ? item.type : "company";
    o.head = item.head || t.head;
    o.button = item.button || t.button;
    o.kicker = item.kicker || KICKER[R.kind] || "";
    return o;
  }
  function live(item) { return !!(item && /^https:\/\//.test(item.url || "")); }
  function fits(item, R) {
    var e = item.endings || (TYPES[item.type] || TYPES.company).endings;
    if (e === "*") return true;
    if (typeof e === "string") e = [e];
    return e.indexOf(R.kind) >= 0 || e.indexOf(R.name) >= 0;
  }

  /* この結末で何を出すか。{ad, preview, board}  board＝企業様募集の看板を出すか
     つらい結末（過労・病み・突然死の6つ）では、広告も看板も出さない */
  w.AdsPick = function (R) {
    if (R.kind !== "bright" && R.kind !== "fired") return { ad: null, preview: false, board: false };
    var pv = previewType(), list, i;
    if (pv && (pv === "audition" || R.kind === "bright")) { var s = SAMPLES[pv], o = { type: pv }, k; for (k in s) o[k] = s[k]; return { ad: dress(o, R), preview: true, board: true }; }
    list = w.ADS && w.ADS.enabled && w.ADS.items ? w.ADS.items.filter(live) : [];
    for (i = 0; i < list.length; i++) if (fits(list[i], R)) return { ad: dress(list[i], R), preview: false, board: true };
    return { ad: null, preview: false, board: true };
  };

  /* ================= 下から出る1枚（案内・記録・順位で共用） ================= */
  function el(tag, cls, text) { var n = d.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  var open = null, byKey = false;
  d.addEventListener("keydown", function () { byKey = true; }, true);
  d.addEventListener("pointerdown", function () { byKey = false; }, true);
  function closeSheet() {
    if (!open) return;
    var o = open; open = null;
    o.root.classList.remove("on");
    d.removeEventListener("keydown", onKey, true);
    setTimeout(function () { if (o.onClose) o.onClose(); if (o.root.parentNode) o.root.parentNode.removeChild(o.root); }, 240);
    try { if (byKey && o.back && o.back.focus) o.back.focus({ preventScroll: true }); } catch (e) {}
  }
  function onKey(e) {
    if (!open) return;
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); closeSheet(); return; }
    if (e.key !== "Tab") return;
    var f = open.box.querySelectorAll("button,a[href],input,textarea,[tabindex='0']"), a = f[0], z = f[f.length - 1];
    if (!f.length) return;
    if (e.shiftKey && (d.activeElement === a || !open.box.contains(d.activeElement))) { e.preventDefault(); z.focus(); }
    else if (!e.shiftKey && (d.activeElement === z || !open.box.contains(d.activeElement))) { e.preventDefault(); a.focus(); }
  }
  function openSheet(title, body, o) {
    o = o || {};
    if (open) { var old = open; open = null; if (old.onClose) old.onClose(); if (old.root.parentNode) old.root.parentNode.removeChild(old.root); d.removeEventListener("keydown", onKey, true); }
    var root = el("div", "ms" + (o.cls ? " " + o.cls : "")), dim = el("div", "ms-dim"), box = el("section", "ms-box"), head = el("header", "ms-head"), x = el("button", "ms-x"), inner = el("div", "ms-in");
    box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-label", title);
    x.type = "button"; x.setAttribute("aria-label", "閉じる");
    head.appendChild(el("h2", "", title)); head.appendChild(x);
    inner.appendChild(body); box.appendChild(head); box.appendChild(inner);
    root.appendChild(dim); root.appendChild(box);
    (d.getElementById("phone") || d.body).appendChild(root);
    var me = open = { root: root, box: box, onClose: o.onClose, back: d.activeElement };
    var bornAt = Date.now();
    function shut(e) { if (e) e.stopPropagation(); if (Date.now() - bornAt > 250 && open === me) closeSheet(); }
    x.addEventListener("click", shut); dim.addEventListener("click", shut);
    // 見出しを下へ払うと閉じる
    var y0 = null, dy = 0;
    head.addEventListener("touchstart", function (e) { y0 = e.touches[0].clientY; dy = 0; box.style.transition = "none"; }, { passive: true });
    head.addEventListener("touchmove", function (e) { if (y0 == null) return; dy = Math.max(0, e.touches[0].clientY - y0); box.style.transform = "translateY(" + dy + "px)"; }, { passive: true });
    function end() { if (y0 == null) return; y0 = null; box.style.transition = ""; box.style.transform = ""; if (dy > 70) closeSheet(); }
    head.addEventListener("touchend", end); head.addEventListener("touchcancel", end);
    void box.offsetWidth; root.classList.add("on");
    d.addEventListener("keydown", onKey, true);
    box.tabIndex = -1; try { (byKey ? x : box).focus({ preventScroll: true }); } catch (e) {}
    return me;
  }
  w.MiniSheet = { open: openSheet, close: closeSheet, isOpen: function () { return !!open; } };

  /* ================= 企業様募集の看板 ================= */
  var ICON = {
    dm: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 3.500h14a1.500 1.500 0 0 1 1.500 1.500v8a1.500 1.500 0 0 1-1.500 1.500H9l-4.500 3.500v-3.500H3A1.500 1.500 0 0 1 1.500 13V5A1.500 1.500 0 0 1 3 3.500z" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linejoin="round"/></svg>',
    mail: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M2 4h16v12H2zM2 4.500l8 6.500 8-6.500" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linejoin="round"/></svg>'
  };
  function address() { var m = w.BIZ.mailTo; return m[0] + String.fromCharCode(64) + m.slice(1).join("."); }
  function contact(cls, icon, text, href) {
    var a = el("a", "bb-btn " + cls); a.innerHTML = ICON[icon]; a.appendChild(el("span", "", text));
    a.href = href; a.rel = "noopener"; a.setAttribute("data-calm", ""); return a;
  }
  function copyAddress(box, b) {
    var keep = b.textContent;
    function say(t) { b.textContent = t; clearTimeout(b._t); b._t = setTimeout(function () { b.textContent = keep; }, 2200); }
    function choose() { try { var r = d.createRange(), g = w.getSelection(); r.selectNodeContents(box); g.removeAllRanges(); g.addRange(r); return true; } catch (e) { return false; } }
    function old() { choose(); try { if (d.execCommand("copy")) { say("コピー済み"); return; } } catch (e) {} say("長押しで"); }
    if (b._busy) return; b._busy = true; setTimeout(function () { b._busy = false; }, 2300);
    try { if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(address()).then(function () { say("コピー済み"); }, old); return; } } catch (e) {}
    old();
  }
  function board(inSheet) {
    var B = w.BIZ, b = el("section", "bb" + (inSheet ? " is-sheet" : "")), f = el("div", "bb-face");
    b.setAttribute("aria-label", B.to); b.setAttribute("data-seen", "");
    if (!inSheet) b.appendChild(el("p", "bb-to", B.to));
    f.appendChild(el("strong", "bb-head", B.head)); f.appendChild(el("p", "bb-body", B.body)); f.appendChild(el("p", "bb-guide", B.guide));
    var row = el("div", "bb-btns"), dm = contact("is-dm", "dm", B.dm, B.contactUrl); dm.target = "_blank";
    row.appendChild(dm); row.appendChild(contact("is-mail", "mail", B.mail, "mailto:" + address() + "?subject=" + encodeURIComponent(B.subject)));
    f.appendChild(row);
    var ad = el("p", "bb-addr"), tx = el("span", "", address()), cp = el("button", "bb-copy", "コピー"); cp.type = "button"; cp.setAttribute("aria-label", "メールアドレスをコピー"); cp.setAttribute("aria-live", "polite");
    cp.addEventListener("click", function () { copyAddress(tx, cp); });
    ad.appendChild(tx); ad.appendChild(cp); f.appendChild(ad);
    b.appendChild(f); return b;
  }
  w.Biz = {
    board: function () { return board(false); },
    open: function () { openSheet(w.BIZ.to, board(true), { cls: "ms-biz" }); },
    close: closeSheet
  };
}());
