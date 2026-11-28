(function () {
  var SDK = window.__nicheLumi || null;
  var FALLBACK = "https://s3.envato.com/files/fed15e2f-5abf-4758-a1a2-3e3d68013f0d/inline_image_preview.jpg";
  var LUMIN_LIMIT = 2000;

  var ICON_BACK = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 19-7-7 7-7"/><path d="M19 12H5"/></svg>';
  var ICON_FULLSCREEN = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M21 8V5a2 2 0 0 0-2-2h-3"/><path d="M3 16v3a2 2 0 0 0 2 2h3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/></svg>';

  var gridEl = document.getElementById("grid");
  var pillsEl = document.getElementById("pills");
  var statusEl = document.getElementById("status");
  var inputEl = document.getElementById("q");
  var randEl = document.getElementById("rand");

  var PAGE = 84;
  var SOURCE_ORDER = ["Lumin", "Truffled", "Nebula", "CKV"];
  var HIDDEN_SOURCES = { GNMath: 1, Daknux: 1 };
  var DISPLAY_NAMES = { Nebula: "UGS" };

  var all = [];
  var source = "All";
  var query = "";
  var rendered = new Set();
  var settled = false;
  var ckvTried = false;
  var luminTried = false;

  function realCover(g) {
    return g && g.cover && g.cover !== FALLBACK ? g.cover : "";
  }

  function sourceRank(name) {
    var i = SOURCE_ORDER.indexOf(name);
    return i === -1 ? SOURCE_ORDER.length : i;
  }

  function orderKey(g) {
    if (g._rnd === undefined) g._rnd = Math.random();
    return g._rnd;
  }

  function bySourceThenTitle(a, b) {
    var sa = String(a.source || "");
    var sb = String(b.source || "");
    var ra = sourceRank(sa);
    var rb = sourceRank(sb);
    if (ra !== rb) return ra - rb;
    if (sa !== sb) return sa.localeCompare(sb);
    if (sa === "Lumin") return orderKey(a) - orderKey(b);
    return String(a.title || "").localeCompare(String(b.title || ""));
  }

  function keep(g) {
    return !!g && !HIDDEN_SOURCES[g.source || ""];
  }

  function filtered() {
    var q = query.trim().toLowerCase();
    return all.filter(function (g) {
      if (source !== "All" && g.source !== source) return false;
      if (q && String(g.title || "").toLowerCase().indexOf(q) === -1) return false;
      return true;
    });
  }

  function counts() {
    var map = {};
    all.forEach(function (g) {
      var s = g.source || "Other";
      map[s] = (map[s] || 0) + 1;
    });
    return map;
  }

  function pill(label, count, active, key) {
    var b = document.createElement("div");
    b.className = "gpill" + (active ? " on" : "");
    b.appendChild(document.createTextNode(label));
    var c = document.createElement("span");
    c.className = "gcount";
    c.textContent = String(count);
    b.appendChild(c);
    b.addEventListener("click", function () {
      if (source === key) return;
      source = key;
      render();
    });
    return b;
  }

  function renderPills() {
    var map = counts();
    var names = Object.keys(map).sort(function (a, b) {
      var ra = sourceRank(a);
      var rb = sourceRank(b);
      if (ra !== rb) return ra - rb;
      return a.localeCompare(b);
    });
    pillsEl.textContent = "";
    pillsEl.appendChild(pill("All", all.length, source === "All", "All"));
    names.forEach(function (n) {
      pillsEl.appendChild(pill(DISPLAY_NAMES[n] || n, map[n], source === n, n));
    });
    if (!query) inputEl.placeholder = "search " + all.length + " games";
  }

  function hydrateLuminCover(g) {
    if (!g || g._coverTried) return;
    g._coverTried = true;
    var ext = window.Lumin;
    if (!g.image_token || !ext || typeof ext.getImageUrl !== "function") return;
    Promise.resolve(ext.getImageUrl(g.image_token)).then(function (u) {
      if (!u) return;
      g.cover = u;
      refreshCovers();
    }).catch(function () {});
  }

  function placeholder(g) {
    var d = document.createElement("div");
    d.className = "gph";
    d.textContent = g.title || "Untitled";
    return d;
  }

  function card(g) {
    var el = document.createElement("div");
    el.className = "gcard";

    var thumb = document.createElement("div");
    thumb.className = "gthumb";

    var cover = realCover(g);
    if (cover) {
      var img = document.createElement("img");
      img.loading = "lazy";
      img.alt = g.title || "";
      img.src = cover;
      img.addEventListener("error", function () {
        if (img.parentNode) img.parentNode.removeChild(img);
        if (!thumb.querySelector(".gph")) thumb.appendChild(placeholder(g));
      });
      thumb.appendChild(img);
    } else {
      thumb.appendChild(placeholder(g));
      if (g.source === "Lumin") hydrateLuminCover(g);
    }

    var meta = document.createElement("div");
    meta.className = "gmeta";

    var name = document.createElement("div");
    name.className = "gname";
    name.textContent = g.title || "Untitled";

    var src = document.createElement("div");
    src.className = "gsrc";
    src.textContent = DISPLAY_NAMES[g.source] || g.source || "";

    meta.appendChild(name);
    meta.appendChild(src);
    el.appendChild(thumb);
    el.appendChild(meta);
    el._game = g;
    el.addEventListener("click", function () {
      play(g);
    });
    return el;
  }

  function refreshCovers() {
    var cards = gridEl.children;
    for (var i = 0; i < cards.length; i++) {
      var el = cards[i];
      var g = el._game;
      if (!g) continue;
      var cover = realCover(g);
      if (!cover) continue;
      var img = el.querySelector(".gthumb img");
      if (img) {
        if (img.getAttribute("src") !== cover) img.src = cover;
        continue;
      }
      var thumb = el.querySelector(".gthumb");
      if (!thumb) continue;
      var ph = thumb.querySelector(".gph");
      var next = document.createElement("img");
      next.loading = "lazy";
      next.alt = g.title || "";
      next.src = cover;
      if (ph) thumb.removeChild(ph);
      thumb.appendChild(next);
    }
  }

  function pump() {
    var list = filtered();
    var frag = document.createDocumentFragment();
    var added = 0;
    for (var i = 0; i < list.length && added < PAGE; i++) {
      var g = list[i];
      if (rendered.has(g)) continue;
      frag.appendChild(card(g));
      rendered.add(g);
      added++;
    }
    if (added) gridEl.appendChild(frag);
    if (list.length) {
      if (statusEl.textContent) statusEl.textContent = "";
    } else {
      statusEl.textContent = all.length ? "no games match that search." : "loading games...";
    }
  }

  function rebuild() {
    gridEl.textContent = "";
    rendered.clear();
    pump();
  }

  function render() {
    renderPills();
    rebuild();
  }

  function prepareProxy(g) {
    delete g._proxiedUrl;
    return Promise.resolve();
  }

  function attempt(g) {
    var idx = SDK && SDK.games ? SDK.games.indexOf(g) : -1;
    if (!SDK || idx < 0 || typeof SDK.loadGame !== "function") return Promise.resolve(false);
    var p;
    try {
      p = SDK.loadGame(SDK._gameId(g, idx));
    } catch (e) {
      return Promise.resolve(false);
    }
    return Promise.resolve(p).then(function (res) {
      return !!res;
    }, function () {
      return false;
    });
  }

  function paintButton(el) {
    if (!el) return;
    el.style.setProperty("background-color", "var(--niche-card, #111111)", "important");
    el.style.setProperty("border-color", "var(--niche-border, #2b2b2b)", "important");
    el.style.setProperty("color", "var(--niche-accent, #ffffff)", "important");
    el.style.setProperty("background-image", "none", "important");
    var svg = el.querySelector("svg");
    if (svg) {
      svg.style.setProperty("stroke", "currentColor", "important");
      svg.style.setProperty("fill", "none", "important");
    }
  }

  function stylePlayer() {
    var pl = document.querySelector(".lumin-player");
    if (!pl) return;
    var close = pl.querySelector(".lumin-player-close");
    var back = pl.querySelector(".lumin-player-back");
    var fs = pl.querySelector(".lumin-player-fullscreen");
    if (close) {
      close.removeAttribute("style");
      close.classList.add("gbtn", "gbtn-back");
      close.innerHTML = ICON_BACK;
      close.setAttribute("aria-label", "Back");
      close.setAttribute("title", "Back");
      paintButton(close);
    }
    if (back) {
      back.removeAttribute("style");
      back.classList.add("gbtn-hidden");
      paintButton(back);
    }
    if (fs) {
      fs.removeAttribute("style");
      fs.classList.add("gbtn", "gbtn-fs");
      fs.innerHTML = ICON_FULLSCREEN;
      fs.setAttribute("aria-label", "Fullscreen");
      fs.setAttribute("title", "Fullscreen");
      paintButton(fs);
    }
  }

  function play(g, triesLeft) {
    if (!g || !g.url) return;
    if (triesLeft === undefined) triesLeft = g.source === "Lumin" ? 4 : 0;
    statusEl.textContent = "";
    prepareProxy(g).then(function () {
      return attempt(g);
    }).then(function (ok) {
      if (ok) {
        stylePlayer();
        return;
      }
      if (triesLeft > 0) {
        setTimeout(function () {
          play(g, triesLeft - 1);
        }, 1500);
        return;
      }
      statusEl.textContent = "that game could not be opened - try another.";
    });
  }

  function loadMoreLumin() {
    if (luminTried) return;
    luminTried = true;
    var ext = window.Lumin;
    if (!ext || typeof ext.getGames !== "function") return;
    Promise.resolve(ext.getGames({ limit: LUMIN_LIMIT })).then(function (r) {
      var list = (r && r.games) || r || [];
      if (!list || !list.length) return;
      var have = {};
      (SDK.games || []).forEach(function (g) {
        if (g && g.source === "Lumin") have[g.url] = 1;
      });
      var added = 0;
      list.forEach(function (g) {
        var id = g && (g.id || g.url);
        if (!id || have[id]) return;
        have[id] = 1;
        SDK.games.push({
          title: g.name || g.title || "Unknown Game",
          cover: FALLBACK,
          url: id,
          source: "Lumin",
          image_token: g.image_token || ""
        });
        added++;
      });
      if (!added) return;
      all = (SDK.games || []).filter(keep).sort(bySourceThenTitle);
      renderPills();
      rebuild();
    }).catch(function () {});
  }

  function loadCkv() {
    if (ckvTried) return;
    ckvTried = true;
    fetch("/ckv-games.json?t=" + Date.now())
      .then(function (r) {
        return r.ok ? r.json() : null;
      })
      .then(function (list) {
        if (!Array.isArray(list) || !list.length) return;
        var have = {};
        (SDK.games || []).forEach(function (g) {
          if (g && g.source === "CKV") have[String(g.title).toLowerCase()] = 1;
        });
        var added = 0;
        list.forEach(function (g) {
          if (!g || !g.url || !g.title) return;
          var key = String(g.title).toLowerCase();
          if (have[key]) return;
          have[key] = 1;
          SDK.games.push({
            title: g.title,
            cover: g.cover || FALLBACK,
            url: g.url,
            source: "CKV"
          });
          added++;
        });
        if (!added) return;
        all = (SDK.games || []).filter(keep).sort(bySourceThenTitle);
        renderPills();
        rebuild();
      })
      .catch(function () {});
  }

  function sync() {
    var games = ((SDK && SDK.games) || []).filter(keep);

    if (games.length !== all.length) {
      all = games.slice().sort(bySourceThenTitle);
      renderPills();
      pump();
    } else {
      refreshCovers();
    }

    if (!settled && SDK && SDK.loaded) {
      settled = true;
      all = all.slice().sort(bySourceThenTitle);
      rebuild();
      loadMoreLumin();
      loadCkv();
    }
  }

  function boot() {
    if (!SDK) {
      statusEl.textContent = "the game library could not load.";
      return;
    }
    try {
      var p = SDK.init({ headless: true });
      if (p && typeof p.catch === "function") p.catch(function () {});
    } catch (e) {}

    var ticks = 0;
    var timer = setInterval(function () {
      ticks++;
      sync();
      if (ticks > 200) clearInterval(timer);
    }, 400);

    var coverTimer = setInterval(refreshCovers, 2000);
    setTimeout(function () {
      clearInterval(coverTimer);
    }, 60000);
  }

  inputEl.addEventListener("input", function () {
    query = inputEl.value;
    render();
  });

  randEl.addEventListener("click", function () {
    var list = filtered();
    if (!list.length) return;
    play(list[Math.floor(Math.random() * list.length)]);
  });

  window.addEventListener("scroll", function () {
    if (rendered.size >= filtered().length) return;
    var doc = document.documentElement;
    if (doc.scrollHeight - window.scrollY - window.innerHeight < 900) pump();
  }, { passive: true });

  if (SDK && SDK.games && SDK.games.length) {
    all = SDK.games.filter(keep).sort(bySourceThenTitle);
    render();
  }
  boot();
})();
