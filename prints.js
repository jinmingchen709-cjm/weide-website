/* 印花图案：凭密码在浏览器里解密后显示。
   prints/ 目录里只有加密文件，密码不在代码和仓库里。 */
(function () {
  var gate = document.getElementById("gate");
  if (!gate) return;

  var BASE = "prints/";
  var KEY_STORE = "ww-prints-key";   // 本次打开期间记住已解锁（关掉页面即失效）
  var PICK_STORE = "ww-prints-picks"; // 已选的编号

  var form = document.getElementById("gate-form");
  var pwInput = document.getElementById("gate-pw");
  var goBtn = document.getElementById("gate-go");
  var msg = document.getElementById("gate-msg");
  var sec = document.getElementById("pr");
  var grid = document.getElementById("pr-grid");
  var empty = document.getElementById("pr-empty");
  var countEl = document.getElementById("pr-count");
  var chipsEl = document.getElementById("pr-chips");
  var qInput = document.getElementById("pr-q");
  var bar = document.getElementById("pr-bar");
  var barN = document.getElementById("pr-bar-n");
  var barTip = document.getElementById("pr-bar-tip");
  var view = document.getElementById("pr-view");
  var pvImg = document.getElementById("pv-img");
  var pvCode = document.getElementById("pv-code");
  var pvPos = document.getElementById("pv-pos");
  var pvPick = document.getElementById("pv-pick");

  var subtle = window.crypto && window.crypto.subtle;
  var key = null;
  var items = [];      // { code, id, w, h, tw, th, li, img, pickBtn }
  var byCode = {};
  var shown = [];      // 当前筛选下可见的图案
  var filter = "all";
  var picks = loadPicks();
  var thumbs = {};     // id -> blob URL
  var fulls = {};      // id -> blob URL
  var current = -1;    // 大图在 shown 里的位置
  var lastFocus = null;

  function el(tag, attrs, children) {
    var n = document.createElement(tag);
    for (var k in attrs || {}) {
      if (k === "text") n.textContent = attrs[k];
      else n.setAttribute(k, attrs[k]);
    }
    (children || []).forEach(function (c) { n.appendChild(c); });
    return n;
  }
  function toB64(buf) {
    var s = "", b = new Uint8Array(buf);
    for (var i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
    return btoa(s);
  }
  function fromB64(s) {
    var bin = atob(s), b = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
    return b;
  }
  function store(kind) { try { return window[kind]; } catch (e) { return null; } }
  function loadPicks() {
    try { return JSON.parse(store("localStorage").getItem(PICK_STORE)) || []; } catch (e) { return []; }
  }
  function savePicks() {
    try { store("localStorage").setItem(PICK_STORE, JSON.stringify(picks)); } catch (e) {}
  }

  /* ---------- 解密 ---------- */
  function getFile(path) {
    return fetch(BASE + path).then(function (r) {
      if (!r.ok) throw new Error("net");
      return r.arrayBuffer();
    }, function () { throw new Error("net"); });
  }
  function openFile(path) {
    return getFile(path).then(function (buf) {
      return subtle.decrypt({ name: "AES-GCM", iv: new Uint8Array(buf, 0, 12) }, key, new Uint8Array(buf, 12))
        .catch(function () { throw new Error("key"); });
    });
  }
  function importKey(raw) {
    return subtle.importKey("raw", raw, { name: "AES-GCM" }, false, ["decrypt"]);
  }
  function deriveRaw(password) {
    return fetch(BASE + "meta.json").then(function (r) {
      if (!r.ok) throw new Error("net");
      return r.json();
    }, function () { throw new Error("net"); }).then(function (meta) {
      return subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"])
        .then(function (base) {
          return subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: fromB64(meta.salt), iterations: meta.iter }, base, 256);
        });
    });
  }
  function loadIndex() {
    return openFile("index.bin").then(function (buf) {
      return JSON.parse(new TextDecoder().decode(buf)).items;
    });
  }
  function blobUrl(kind, it, cache) {
    if (cache[it.id]) return Promise.resolve(cache[it.id]);
    return openFile(kind + "/" + it.id + ".bin").then(function (buf) {
      if (!cache[it.id]) cache[it.id] = URL.createObjectURL(new Blob([buf], { type: "image/webp" }));
      return cache[it.id];
    });
  }

  /* ---------- 密码入口 ---------- */
  function say(text) { msg.textContent = text || ""; }
  function busy(on) {
    goBtn.disabled = on; pwInput.disabled = on;
    goBtn.textContent = on ? "验证中…" : "进入";
  }
  function unlock(raw, remember) {
    return importKey(raw).then(function (k) {
      key = k;
      return loadIndex();
    }).then(function (list) {
      if (remember) { try { store("sessionStorage").setItem(KEY_STORE, toB64(raw)); } catch (e) {} }
      start(list);
    });
  }
  function fail(err) {
    key = null;
    if (err && err.message === "key") say("密码不对，请再核对一下（注意大小写）。");
    else if (err && err.message === "net") say("网络不太顺，没能读取到图案，请稍后再试。");
    else say("这个浏览器打不开加密内容，请换一个浏览器再试。");
  }

  if (!subtle) {
    say("这个浏览器打不开加密内容，请换一个浏览器再试。");
    goBtn.disabled = true;
  } else {
    var saved = null;
    try { saved = store("sessionStorage").getItem(KEY_STORE); } catch (e) {}
    if (saved) {
      gate.classList.add("is-checking");
      unlock(fromB64(saved), false).catch(function () {
        try { store("sessionStorage").removeItem(KEY_STORE); } catch (e) {}
        key = null;
        gate.classList.remove("is-checking");
      });
    }
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var pw = pwInput.value.trim();
      if (!pw) return;
      say(""); busy(true);
      deriveRaw(pw).then(function (raw) { return unlock(raw, true); }).then(function () {
        pwInput.value = ""; busy(false);
      }, function (err) {
        busy(false); fail(err);
        pwInput.focus(); pwInput.select();
      });
    });
  }

  /* ---------- 列表 ---------- */
  var lazy = "IntersectionObserver" in window ? new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      lazy.unobserve(en.target);
      loadThumb(byCode[en.target.getAttribute("data-code")]);
    });
  }, { rootMargin: "500px 0px" }) : null;

  function loadThumb(it) {
    if (!it || it.img.getAttribute("src")) return;
    blobUrl("t", it, thumbs).then(function (url) {
      it.img.src = url;
      it.li.classList.add("is-ready");
    }, function () { it.li.classList.add("is-error"); });
  }

  function start(list) {
    items = list;
    byCode = {};
    grid.textContent = "";
    items.forEach(function (it) {
      byCode[it.code] = it;
      it.img = el("img", { alt: "印花图案 " + it.code, width: it.tw, height: it.th, decoding: "async" });
      var open = el("button", { type: "button", class: "pr-card__open", "aria-label": "看大图 " + it.code },
        [el("span", { class: "pr-card__pic", style: "aspect-ratio:" + it.tw + "/" + it.th }, [it.img])]);
      it.pickBtn = el("button", { type: "button", class: "pr-card__pick", "aria-pressed": "false", "aria-label": "选中 " + it.code },
        [svgCheck()]);
      it.li = el("li", { class: "pr-card", "data-code": it.code }, [
        open,
        el("div", { class: "pr-card__cap" }, [el("b", { text: it.code }), it.pickBtn])
      ]);
      open.addEventListener("click", function () { openView(it); });
      it.pickBtn.addEventListener("click", function () { toggle(it.code); });
      grid.appendChild(it.li);
      if (lazy) lazy.observe(it.li); else loadThumb(it);
    });
    picks = picks.filter(function (c) { return byCode[c]; });
    buildChips();
    gate.hidden = true;
    gate.classList.remove("is-checking");
    sec.hidden = false;
    refreshPicks();
    apply();
  }

  function svgCheck() {
    var s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("width", "15"); s.setAttribute("height", "15");
    s.setAttribute("fill", "none"); s.setAttribute("stroke", "currentColor"); s.setAttribute("stroke-width", "2.4");
    s.setAttribute("stroke-linecap", "round"); s.setAttribute("stroke-linejoin", "round"); s.setAttribute("aria-hidden", "true");
    var p = document.createElementNS("http://www.w3.org/2000/svg", "path");
    p.setAttribute("d", "M5 12.5l4.5 4.5L19 7.5");
    s.appendChild(p);
    return s;
  }

  function buildChips() {
    var groups = {};
    items.forEach(function (it) { var g = it.code.charAt(0).toUpperCase(); groups[g] = (groups[g] || 0) + 1; });
    var defs = [{ id: "all", label: "全部", n: items.length }];
    Object.keys(groups).sort().forEach(function (g) { defs.push({ id: g, label: g + " 字头", n: groups[g] }); });
    defs.push({ id: "picked", label: "已选", n: picks.length });
    chipsEl.textContent = "";
    defs.forEach(function (d) {
      var b = el("button", { type: "button", class: "chip", "data-f": d.id, "aria-pressed": String(d.id === filter) },
        [document.createTextNode(d.label), el("small", { text: String(d.n) })]);
      b.addEventListener("click", function () { filter = d.id; apply(); });
      chipsEl.appendChild(b);
    });
  }

  function apply() {
    var q = qInput.value.trim().toUpperCase();
    shown = items.filter(function (it) {
      var ok = filter === "all" || (filter === "picked" ? picks.indexOf(it.code) > -1 : it.code.charAt(0).toUpperCase() === filter);
      if (ok && q) ok = it.code.toUpperCase().indexOf(q) > -1;
      it.li.hidden = !ok;
      return ok;
    });
    Array.prototype.forEach.call(chipsEl.children, function (b) {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-f") === filter));
    });
    countEl.textContent = shown.length === items.length
      ? "共 " + items.length + " 款图案"
      : "显示 " + shown.length + " 款 · 共 " + items.length + " 款";
    empty.hidden = shown.length > 0;
    if (!shown.length) {
      empty.textContent = filter === "picked" && !q ? "还没有选中的图案。点图案右下角的圆圈就能选中。" : "没有找到这个编号的图案。";
    }
  }
  qInput.addEventListener("input", apply);

  /* ---------- 选样 ---------- */
  function toggle(code) {
    var i = picks.indexOf(code);
    if (i > -1) picks.splice(i, 1); else picks.push(code);
    savePicks();
    refreshPicks();
    if (filter === "picked") apply();
  }
  function refreshPicks() {
    items.forEach(function (it) {
      var on = picks.indexOf(it.code) > -1;
      it.li.classList.toggle("is-picked", on);
      it.pickBtn.setAttribute("aria-pressed", String(on));
      it.pickBtn.setAttribute("aria-label", (on ? "取消选中 " : "选中 ") + it.code);
    });
    var chip = chipsEl.querySelector('[data-f="picked"] small');
    if (chip) chip.textContent = String(picks.length);
    barN.textContent = String(picks.length);
    barTip.textContent = "";
    bar.hidden = picks.length === 0 || sec.hidden;
    document.body.classList.toggle("has-pr-bar", !bar.hidden);
    if (!view.hidden) paintView();
  }
  function sortedPicks() {
    return items.filter(function (it) { return picks.indexOf(it.code) > -1; }).map(function (it) { return it.code; });
  }
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(function () { return legacyCopy(text); });
    }
    return legacyCopy(text);
  }
  function legacyCopy(text) {
    return new Promise(function (resolve, reject) {
      var ta = el("textarea", { readonly: "", style: "position:fixed;left:-9999px;top:0;opacity:0" });
      ta.value = text;
      document.body.appendChild(ta);
      ta.select(); ta.setSelectionRange(0, text.length);
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (e) {}
      document.body.removeChild(ta);
      if (ok) resolve(); else reject();
    });
  }
  document.getElementById("pr-copy").addEventListener("click", function () {
    var codes = sortedPicks();
    var text = "伟德纺织印花选样（" + codes.length + " 款）：\n" + codes.join("、");
    copyText(text).then(function () {
      barTip.textContent = " · 已复制，发给我们就可以了";
    }, function () {
      barTip.textContent = " · 复制没成功，请手动记下：" + codes.join("、");
    });
  });
  document.getElementById("pr-clear").addEventListener("click", function () {
    if (!window.confirm("清空已选的 " + picks.length + " 款图案？")) return;
    picks = [];
    savePicks();
    refreshPicks();
    if (filter === "picked") apply();
  });

  /* ---------- 锁上 ---------- */
  document.getElementById("pr-lock").addEventListener("click", function () {
    try { store("sessionStorage").removeItem(KEY_STORE); } catch (e) {}
    key = null;
    [thumbs, fulls].forEach(function (cache) {
      Object.keys(cache).forEach(function (id) { URL.revokeObjectURL(cache[id]); delete cache[id]; });
    });
    grid.textContent = "";
    items = []; byCode = {}; shown = [];
    filter = "all"; qInput.value = "";
    sec.hidden = true;
    bar.hidden = true;
    document.body.classList.remove("has-pr-bar");
    gate.hidden = false;
    say("");
    window.scrollTo(0, 0);
    pwInput.focus();
  });

  /* ---------- 大图 ---------- */
  function openView(it) {
    current = shown.indexOf(it);
    if (current < 0) return;
    lastFocus = document.activeElement;
    view.hidden = false;
    document.body.classList.add("pr-view-open");
    paintView();
    document.getElementById("pv-close").focus();
  }
  function closeView() {
    view.hidden = true;
    document.body.classList.remove("pr-view-open");
    pvImg.removeAttribute("src");
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function paintView() {
    var it = shown[current];
    if (!it) { closeView(); return; }
    var on = picks.indexOf(it.code) > -1;
    pvCode.textContent = it.code;
    pvPos.textContent = (current + 1) + " / " + shown.length;
    pvPick.textContent = on ? "已选中 · 点击取消" : "选这款";
    pvPick.classList.toggle("is-on", on);
    if (pvImg.getAttribute("data-code") === it.code && pvImg.getAttribute("src")) return;
    pvImg.setAttribute("data-code", it.code);
    pvImg.alt = "印花图案 " + it.code;
    pvImg.width = it.w; pvImg.height = it.h;
    pvImg.removeAttribute("src");
    view.classList.add("is-loading");
    blobUrl("f", it, fulls).then(function (url) {
      if (pvImg.getAttribute("data-code") !== it.code) return;
      pvImg.src = url;
      view.classList.remove("is-loading");
    }, function () {
      if (pvImg.getAttribute("data-code") === it.code) view.classList.remove("is-loading");
    });
    // 预先解密前后两张，翻页更快
    [shown[current + 1], shown[current - 1]].forEach(function (n) { if (n) blobUrl("f", n, fulls).catch(function () {}); });
  }
  function step(d) {
    if (!shown.length) return;
    current = (current + d + shown.length) % shown.length;
    paintView();
  }
  document.getElementById("pv-close").addEventListener("click", closeView);
  document.getElementById("pv-prev").addEventListener("click", function () { step(-1); });
  document.getElementById("pv-next").addEventListener("click", function () { step(1); });
  pvPick.addEventListener("click", function () { var it = shown[current]; if (it) toggle(it.code); });
  view.addEventListener("click", function (e) { if (e.target === view) closeView(); });
  document.addEventListener("keydown", function (e) {
    if (view.hidden) return;
    if (e.key === "Escape") closeView();
    else if (e.key === "ArrowLeft") step(-1);
    else if (e.key === "ArrowRight") step(1);
    else if (e.key === "Tab") {
      var f = view.querySelectorAll("button");
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  var touchX = null;
  view.addEventListener("touchstart", function (e) { touchX = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
  view.addEventListener("touchend", function (e) {
    if (touchX === null) return;
    var dx = e.changedTouches[0].clientX - touchX;
    touchX = null;
    if (Math.abs(dx) > 60) step(dx < 0 ? 1 : -1);
  }, { passive: true });
})();
