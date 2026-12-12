(function () {
  document.documentElement.classList.add("js");

  function h(tag, attrs, children) {
    var el = document.createElement(tag);
    for (var k in attrs || {}) {
      if (k === "text") el.textContent = attrs[k];
      else el.setAttribute(k, attrs[k]);
    }
    (children || []).forEach(function (c) { el.appendChild(c); });
    return el;
  }
  var catName = {};
  CATS.forEach(function (c) { catName[c.id] = c.name + " · " + c.sub; });

  /* 页头 */
  var header = document.getElementById("header");
  var burger = document.querySelector(".burger");
  if (header.classList.contains("header--overlay")) {
    var onScroll = function () { header.classList.toggle("is-stuck", window.scrollY > 40); };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }
  function setMenu(open) {
    document.body.classList.toggle("menu-open", open);
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? "关闭菜单" : "打开菜单");
  }
  burger.addEventListener("click", function () { setMenu(!document.body.classList.contains("menu-open")); });
  document.getElementById("nav").addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") setMenu(false); });

  /* 滚动显现 */
  var io = "IntersectionObserver" in window ? new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); }
    });
  }, { threshold: 0.08 }) : null;
  function reveal(el) { if (io) io.observe(el); else el.classList.add("is-in"); }
  document.querySelectorAll(".reveal").forEach(reveal);

  function price(v, unit) { return v ? "¥" + v + "元/" + (unit || "米") : null; }
  function productCard(p, withPrice) {
    var title = (p.code + " " + p.name).trim();
    var pic = p.noImg
      ? h("span", { class: "p-card__ph" }, [h("img", { src: "assets/logo.svg", alt: "", loading: "lazy" })])
      : h("img", { src: "images/products/" + p.id + ".jpg", alt: title, loading: "lazy", width: "282", height: "252" });
    var name = [h("b", { text: p.code })];
    if (p.mark) name.push(h("i", { text: p.mark }));
    name.push(document.createTextNode(p.name));
    var body = [h("p", { class: "p-card__name" }, name)];
    if (withPrice && p.cat) {
      body.push(h("p", { class: "p-card__price" }, [h("span", { text: "板布：" }), document.createTextNode(price(p.sample, p.unit) || "--")]));
      body.push(h("p", { class: "p-card__price" }, [h("span", { text: "大货：" }), document.createTextNode(price(p.bulk, p.unit) || "面议")]));
    }
    return h("article", { class: "p-card" }, [
      h("figure", {}, [pic, h("figcaption", {}, [h("img", { src: "assets/logo-h.svg", alt: "伟德", loading: "lazy", width: "428", height: "107" })])]),
      h("div", { class: "p-card__body" }, body)
    ]);
  }
  /* 工艺大全 */
  var craftList = document.getElementById("craft-list");
  if (craftList) {
    var svg = function (cls, w, ht, inner) {
      return '<svg class="' + cls + '" viewBox="0 0 ' + w + " " + ht + '" aria-hidden="true" focusable="false">' + inner + "</svg>";
    };
    /* 织物截面：一排纱线（圆）和一根上下穿过的纱线（波浪线） */
    var weave = function (x0, y, r, gap, n, flip) {
      var dots = "", d = "M" + (x0 - gap / 2) + " " + y;
      for (var i = 0; i < n; i++) {
        var cx = x0 + i * gap;
        var up = (i % 2 === 0) !== !!flip;
        dots += '<circle class="yarn" cx="' + cx + '" cy="' + y + '" r="' + r + '"/>';
        d += " Q" + cx + " " + (y + (up ? -3 : 3) * r) + " " + (cx + gap / 2) + " " + y;
      }
      return '<path class="weft" d="' + d + '"/>' + dots;
    };
    var bead = function (cx, cy, rx, ry, kind) {
      return '<ellipse class="bead bead--' + kind + '" cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '"/>' +
        '<ellipse class="bead__hl" cx="' + (cx - rx * 0.35) + '" cy="' + (cy - ry * 0.35) + '" rx="' + rx * 0.22 + '" ry="' + ry * 0.2 + '"/>';
    };
    var parse = function (spec) {
      var o = {};
      spec.split(" ").slice(1).forEach(function (t) { var kv = t.split(":"); o[kv[0]] = kv[1] || true; });
      return o;
    };
    var xsec = function (o) {
      var y = 32, r = 6, s = "";
      if (o.beads) {
        var kinds = o.beads.split(","), at = { 1: [6], 2: [4, 8], 3: [2, 6, 10] }[kinds.length];
        kinds.forEach(function (k, i) { s += bead(12 + 18 * at[i], y - r - 4.6, 7, 5.2, k); });
      }
      s += '<g class="xs-face">' + weave(12, y, r, 18, 13, true) + "</g>";
      if (o.coat) s += '<rect class="xs-coat" x="3" y="' + (y + 11.5) + '" width="234" height="5.5" rx="2.75"/>';
      if (o.film) {
        s += '<rect class="xs-film xs-film--' + o.film + '" x="3" y="' + (y + 12) + '" width="234" height="4.5" rx="1"/>';
        if (o.film === "skin") for (var i = 0; i < 39; i++) s += '<circle class="xs-skin" cx="' + (6 + i * 6) + '" cy="' + (y + 19.6) + '" r="1"/>';
      }
      if (o.backer === "sheer") {
        s += '<g class="xs-backer">';
        for (var j = 0; j < 46; j++) s += '<circle class="yarn" cx="' + (7.5 + j * 5) + '" cy="' + (y + 19.5) + '" r="1.5"/>';
        s += "</g>";
      }
      if (o.backer === "tricot") s += '<g class="xs-backer">' + weave(9.6, y + 21.5, 2.8, 8.4, 27) + "</g>";
      if (o.backer === "knit") s += '<g class="xs-backer">' + weave(14.4, y + 24.5, 4.4, 13.2, 17) + "</g>";
      return svg("xs", 240, 70, s);
    };
    var spray = function () {
      var s = "", wet = [
        '<circle cx="0" cy="0" r="21"/>',
        '<path d="M-21 0a21 21 0 0 1 42 0q-9 9-21 3t-21-3z"/><circle cx="-6" cy="11" r="4"/><circle cx="9" cy="13" r="3"/>',
        '<circle cx="-8" cy="-7" r="4.5"/><circle cx="7" cy="-9" r="3.5"/><circle cx="10" cy="5" r="4"/><circle cx="-4" cy="8" r="3.5"/><circle cx="-13" cy="3" r="2.5"/>',
        '<circle cx="-7" cy="-5" r="1.8"/><circle cx="8" cy="3" r="1.6"/><circle cx="-2" cy="10" r="1.5"/>',
        ""
      ];
      wet.forEach(function (w, i) {
        s += '<g class="spray__lv' + (i === 3 ? " is-on" : "") + '" transform="translate(' + (30 + i * 60) + ' 28)">' +
          '<circle class="spray__disc" cx="0" cy="0" r="22"/><g class="spray__wet">' + w + "</g>" +
          '<text x="0" y="48" text-anchor="middle">' + (i + 1) + " 级</text></g>";
      });
      return svg("spray", 300, 86, s);
    };
    var swatch = function (kind) {
      var s = {
        clear: '<path class="sw-under" d="M22 62c18-34 46-46 76-48-8 26-30 46-62 50l14-14-18 10z"/><rect class="sw-cloth" x="0" y="0" width="120" height="76" opacity=".62"/>',
        white: '<path class="sw-under" d="M22 62c18-34 46-46 76-48-8 26-30 46-62 50l14-14-18 10z"/><rect class="sw-cloth" x="0" y="0" width="120" height="76" opacity=".97"/>',
        pu: '<defs><linearGradient id="sw-pu" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3a2a1c"/><stop offset=".38" stop-color="#6b4a2c"/><stop offset=".5" stop-color="#d8b48c"/><stop offset=".62" stop-color="#6b4a2c"/><stop offset="1" stop-color="#2c1f14"/></linearGradient></defs><rect width="120" height="76" fill="url(#sw-pu)"/>',
        print: '<defs><pattern id="sw-pr" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="6" cy="6" r="4.5" fill="#a47343"/><circle cx="18" cy="18" r="4.5" fill="#14110d"/><circle cx="18" cy="6" r="2" fill="#c39366"/><circle cx="6" cy="18" r="2" fill="#c39366"/></pattern></defs><rect width="120" height="76" fill="#efe6d8"/><rect width="120" height="76" fill="url(#sw-pr)"/>',
        digital: '<defs><linearGradient id="sw-dg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e9c9a4"/><stop offset=".35" stop-color="#c98f7a"/><stop offset=".65" stop-color="#7f8fb0"/><stop offset="1" stop-color="#2f3e57"/></linearGradient><radialGradient id="sw-dg2"><stop offset="0" stop-color="#fff3d6" stop-opacity=".9"/><stop offset="1" stop-color="#fff3d6" stop-opacity="0"/></radialGradient></defs><rect width="120" height="76" fill="url(#sw-dg)"/><circle cx="34" cy="24" r="30" fill="url(#sw-dg2)"/><circle cx="92" cy="60" r="22" fill="url(#sw-dg2)" opacity=".5"/>',
        burn: '<defs><pattern id="sw-bg" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="#fbf9f5"/><rect width="4" height="4" fill="#d9d0c2"/><rect x="4" y="4" width="4" height="4" fill="#d9d0c2"/></pattern><pattern id="sw-bn" width="40" height="38" patternUnits="userSpaceOnUse"><rect width="40" height="38" fill="#fff"/><path d="M20 4c9 6 9 20 0 30-9-10-9-24 0-30z" fill="#555"/></pattern><mask id="sw-bm"><rect width="120" height="76" fill="url(#sw-bn)"/></mask></defs><rect width="120" height="76" fill="url(#sw-bg)"/><rect width="120" height="76" fill="#a47343" mask="url(#sw-bm)"/>',
        emboss: '<defs><pattern id="sw-em" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M12 3l9 9-9 9-9-9z" fill="none" stroke="#7d5630" stroke-width="1.6" transform="translate(.9 .9)"/><path d="M12 3l9 9-9 9-9-9z" fill="none" stroke="#d2a67c" stroke-width="1.6" transform="translate(-.9 -.9)"/></pattern></defs><rect width="120" height="76" fill="#a47343"/><rect width="120" height="76" fill="url(#sw-em)"/>'
      }[kind];
      return svg("sw", 120, 76, s);
    };
    var figure = function (spec) {
      var kind = spec.split(" ")[0];
      return kind === "x" ? xsec(parse(spec)) : kind === "spray" ? spray() : swatch(spec.split(" ")[1]);
    };
    var fig = function (spec, cls) {
      var box = h("div", { class: cls });
      box.innerHTML = figure(spec);
      return box;
    };
    document.querySelectorAll("[data-fig]").forEach(function (el) { el.innerHTML = figure(el.getAttribute("data-fig")); });

    /* 工艺清单 */
    var nItems = 0;
    CRAFTS.forEach(function (c, i) {
      var head = [
        h("span", { class: "craft__no", "aria-hidden": "true", text: ("0" + (i + 1)).slice(-2) }),
        h("h3", { class: "craft__name", text: c.name })
      ];
      if (c.why) head.push(h("p", { class: "craft__why", text: c.why }));
      var body = [];
      if (c.desc) body.push(h("p", { class: "craft__desc", text: c.desc }));
      if (c.items.length) {
        var detailed = c.items.some(function (it) { return it.desc || it.fig; });
        body.push(h("ul", { class: "craft__items" + (detailed ? " craft__items--detail" : "") }, c.items.map(function (it) {
          var txt = [h("b", { text: it.name })];
          if (it.desc) txt.push(h("span", { text: it.desc }));
          var kids = it.fig ? [fig(it.fig, "craft__thumb")] : [];
          kids.push(h("div", {}, txt));
          return h("li", it.fig ? { class: "has-thumb" } : {}, kids);
        })));
        nItems += c.items.length;
      }
      var row = h("li", { class: "craft reveal" + (c.fig ? "" : " craft--nofig") }, [
        h("div", { class: "craft__head" }, head)
      ].concat(c.fig ? [fig(c.fig, "craft__fig")] : [], [h("div", { class: "craft__body" }, body)]));
      craftList.appendChild(row);
      reveal(row);
    });
    document.getElementById("craft-count").textContent = "共 " + CRAFTS.length + " 类工艺 · " + nItems + " 种细分做法";

    /* 下雨演示 */
    var stage = document.getElementById("rain-stage");
    var tabsBox = document.getElementById("rain-tabs");
    var panel = document.getElementById("rain-panel");
    var Y = 170, st = "";
    [70, 170, 270, 370, 470, 570].forEach(function (x, i) {
      st += '<path class="st-vapor" style="--d:' + (i * 0.55).toFixed(2) + 's" d="M' + x + ' 334q7-9 0-18t0-18t0-18"/>';
    });
    st += '<g class="st-backer">' + weave(14, Y + 29, 4.5, 13.5, 46) + "</g>";
    st += '<rect class="st-film" x="4" y="' + (Y + 17) + '" width="632" height="6" rx="1.5"/>';
    st += '<rect class="st-coat" x="4" y="' + (Y + 16) + '" width="632" height="7" rx="3.5"/>';
    st += '<g class="st-face">' + weave(20, Y, 10, 30, 21, true) + "</g>";
    [95, 215, 335, 455, 575].forEach(function (x, i) {
      st += '<circle class="st-dew" style="--d:' + (i * 0.4).toFixed(1) + 's" cx="' + x + '" cy="' + (Y + 29) + '" r="3"/>';
    });
    [40, 85, 130, 185, 230, 275, 330, 375, 420, 470, 515, 560, 610].forEach(function (x, i) {
      st += '<line class="st-rain" style="--d:' + ((i * 0.53) % 1.4).toFixed(2) + 's" x1="' + x + '" y1="-16" x2="' + (x - 5) + '" y2="0"/>';
    });
    [2, 6, 10, 14, 18].forEach(function (n, i) {
      st += '<g class="st-bead" style="--d:' + (i * 0.7).toFixed(1) + 's">' + bead(20 + n * 30, Y - 16.5, 9, 6.5, "water") + "</g>";
    });
    stage.innerHTML = svg("st", 640, 340, st);

    var legend = document.querySelectorAll("#rain-legend [data-layer]");
    var mark = { ok: "做得到", warn: "要注意", no: "做不到" };
    var sceneIndex = 0;
    function showScene(n) {
      sceneIndex = (n + CRAFT_SCENES.length) % CRAFT_SCENES.length;
      var sc = CRAFT_SCENES[sceneIndex];
      stage.setAttribute("data-scene", sc.id);
      tabsBox.querySelectorAll("button").forEach(function (b, i) { b.setAttribute("aria-pressed", String(i === sceneIndex)); });
      legend.forEach(function (li) { li.classList.toggle("is-on", sc.layers.indexOf(li.getAttribute("data-layer")) !== -1); });
      panel.textContent = "";
      panel.appendChild(h("p", { class: "rain__step", text: ("0" + (sceneIndex + 1)).slice(-2) + " / " + ("0" + CRAFT_SCENES.length).slice(-2) + " · " + sc.tab }));
      panel.appendChild(h("h3", { class: "rain__title", text: sc.title }));
      panel.appendChild(h("p", { class: "rain__text", text: sc.text }));
      panel.appendChild(h("ul", { class: "rain__points" }, sc.points.map(function (p) {
        return h("li", { class: "is-" + p.k }, [h("i", { text: mark[p.k] }), h("span", { text: p.t })]);
      })));
    }
    CRAFT_SCENES.forEach(function (sc, i) {
      var b = h("button", { class: "chip chip--dark", type: "button", "aria-pressed": "false" }, [h("small", { text: ("0" + (i + 1)).slice(-2) }), document.createTextNode(sc.tab)]);
      b.addEventListener("click", function () { showScene(i); });
      tabsBox.appendChild(b);
    });
    document.getElementById("rain-next").addEventListener("click", function () { showScene(sceneIndex + 1); });
    showScene(0);
  }

  var NEW = PRODUCTS.filter(function (p) { return p.isNew; }).sort(function (x, y) { return x.isNew - y.isNew; });

  /* 首页：面料系列 */
  var sGrid = document.getElementById("series-grid");
  if (sGrid) {
    var chips = document.getElementById("series-chips");
    var cards = SERIES.map(function (s) {
      var card = h("a", { class: "s-card reveal", href: "products.html#" + s.cat, "data-cat": s.cat }, [
        h("img", { src: "images/series/" + s.img + ".jpg", alt: s.name + "面料成衣效果", loading: "lazy", style: "object-position:" + s.pos + "% 50%" }),
        h("span", { class: "s-card__brand" }, [h("i"), h("b", {}, [h("img", { src: "assets/logo-h.svg", alt: "伟德纺织", width: "428", height: "107" })])]),
        h("span", { class: "s-card__info" }, [
          h("strong", { text: s.name }),
          h("span", { text: s.desc }),
          h("em", { text: "了解更多" })
        ])
      ]);
      sGrid.appendChild(card);
      reveal(card);
      return card;
    });
    var filters = [{ id: "all", label: "全部", n: SERIES.length }].concat(CATS.map(function (c) {
      return { id: c.id, label: catName[c.id], n: SERIES.filter(function (s) { return s.cat === c.id; }).length };
    }));
    filters.forEach(function (f, i) {
      var b = h("button", { class: "chip", type: "button", "aria-pressed": String(i === 0), "data-cat": f.id }, [
        document.createTextNode(f.label), h("small", { text: String(f.n) })
      ]);
      b.addEventListener("click", function () {
        chips.querySelectorAll(".chip").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
        cards.forEach(function (c) { c.hidden = f.id !== "all" && c.getAttribute("data-cat") !== f.id; });
      });
      chips.appendChild(b);
    });
  }

  /* 首页：新品预览 */
  var teaser = document.getElementById("teaser-grid");
  if (teaser) NEW.slice(0, 8).forEach(function (p) { teaser.appendChild(productCard(p, false)); });

  /* 产品大全 */
  var catalog = document.getElementById("catalog-grid");
  if (catalog) {
    var side = document.getElementById("catalog-side");
    var search = document.getElementById("catalog-search");
    var count = document.getElementById("catalog-count");
    var empty = h("p", { class: "cat-empty" });
    empty.hidden = true;
    var rank = {};
    var items = PRODUCTS.map(function (p, i) {
      var el = productCard(p, true);
      rank[p.id] = i;
      catalog.appendChild(el);
      return { p: p, el: el };
    });
    catalog.appendChild(empty);
    var tabs = [
      { id: "all", name: "全部产品", sub: "", n: PRODUCTS.length },
      { id: "new", name: "新品", sub: "", n: NEW.length }
    ].concat(CATS.map(function (c) {
      return { id: c.id, name: c.name, sub: c.sub, n: PRODUCTS.filter(function (p) { return p.cat === c.id; }).length };
    }));
    var label = { all: "", "new": "新品" };
    var total = {};
    tabs.forEach(function (t) { total[t.id] = t.n; if (catName[t.id]) label[t.id] = catName[t.id]; });
    var current = "all";
    function apply() {
      var q = search.value.trim().toLowerCase();
      var shown = 0;
      items.forEach(function (it) {
        var p = it.p;
        var ok = (current === "all" || (current === "new" ? !!p.isNew : p.cat === current)) &&
          (!q || (p.code + " " + p.name).toLowerCase().indexOf(q) !== -1);
        it.el.hidden = !ok;
        it.el.style.order = current === "new" ? p.isNew : rank[p.id];
        if (ok) shown++;
      });
      empty.hidden = shown !== 0;
      empty.textContent = total[current] === 0 ? "该系列产品整理中，敬请期待。" : "没有找到相关产品，换个关键词试试。";
      count.textContent = total[current] === 0 ? label[current] + " · 整理中" : "共 " + shown + " 款" + (label[current] ? " · " + label[current] : "");
      side.querySelectorAll(".cat-tab").forEach(function (b) {
        b.setAttribute("aria-pressed", String(b.getAttribute("data-cat") === current));
      });
    }
    function select(id, updateHash) {
      current = id in total ? id : "all";
      if (updateHash) history.replaceState(null, "", current === "all" ? location.pathname : "#" + current);
      apply();
    }
    tabs.forEach(function (t) {
      var kids = [h("b", { text: t.name })];
      if (t.sub) kids.push(h("span", { text: t.sub }));
      kids.push(h("small", { text: t.n ? String(t.n) : "整理中" }));
      var b = h("button", { class: "cat-tab", type: "button", "data-cat": t.id }, kids);
      b.addEventListener("click", function () { select(t.id, true); window.scrollTo({ top: 0 }); });
      side.appendChild(b);
    });
    search.addEventListener("input", apply);
    window.addEventListener("hashchange", function () { select(location.hash.slice(1), false); });
    select(location.hash.slice(1), false);
  }
})();
