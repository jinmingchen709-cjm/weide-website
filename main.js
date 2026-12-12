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
    var nItems = 0;
    CRAFTS.forEach(function (c, i) {
      var body = [];
      if (c.desc) body.push(h("p", { class: "craft__desc", text: c.desc }));
      if (c.items.length) {
        var detailed = c.items.some(function (it) { return it.desc; });
        body.push(h("ul", { class: "craft__items" + (detailed ? " craft__items--detail" : "") }, c.items.map(function (it) {
          var kids = [h("b", { text: it.name })];
          if (it.desc) kids.push(h("span", { text: it.desc }));
          return h("li", {}, kids);
        })));
        nItems += c.items.length;
      }
      var row = h("li", { class: "craft reveal" }, [
        h("span", { class: "craft__no", "aria-hidden": "true", text: ("0" + (i + 1)).slice(-2) }),
        h("h2", { class: "craft__name", text: c.name }),
        h("div", { class: "craft__body" }, body)
      ]);
      craftList.appendChild(row);
      reveal(row);
    });
    document.getElementById("craft-count").textContent = "共 " + CRAFTS.length + " 类工艺 · " + nItems + " 种细分做法";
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
