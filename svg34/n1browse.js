(() => {
  const WISP_ROUTES = {
    vps: "/wisp-vps/",
    "mullvad-us": "/wisp-mullvad-us/",
    "mullvad-eu": "/wisp-mullvad-eu/",
    "mullvad-se": "/wisp-mullvad-se/",
    mullvad: "/wisp-mullvad/"
  };
  let __sj = null, __sjReady = false, __sjController = null, __sjFrame = null;
  let __stomp = null;
  // Local pages (the games page) use this to send a game through the v2 proxy.
  window.__nicheProxyUrlV2 = function () { return null; };
  var MV_BUILD = 'r5';
  function mvLog(m) {
    try { fetch('/api/mullvad/log', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ m: String(m).slice(0, 200) }) }); } catch (e) {}
  }
  mvLog('boot ' + MV_BUILD);
  try {
    window.addEventListener('error', function (ev) {
      try { mvLog('onerror: ' + String((ev && ev.message) || (ev && ev.error) || ev).slice(0, 200)); } catch (e9) {}
    });
  } catch (ea) {}
  const framesWrap = document.getElementById('frames-wrap');
  const LOCK_CLOSED = '<svg xmlns="http://www.w3.org/2000/svg" width="3.5" height="3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>';
  const LOCK_OPEN = '<svg xmlns="http://www.w3.org/2000/svg" width="3.5" height="3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/></svg>';
  function setLock(secure) {
    const el = document.getElementById('lock-icon');
    if (!el) return;
    el.innerHTML = secure ? LOCK_CLOSED : LOCK_OPEN;
    el.style.color = secure ? '#15803d' : '#dc2626';
  }
  function lockFor(url) {
    let proxied = false;
    try { proxied = typeof url === 'string' && url !== HOME && /^https?:\/\//i.test(url); } catch {}
    setLock(proxied);
  }
  var NICHE_HOME_URL = 'niche://browser';
  function displayUrl(u) {
    if (!u || u === HOME) return NICHE_HOME_URL;
    try {
      var uu = new URL(u, location.href);
      if (uu.origin === location.origin && uu.pathname.replace(/\/+$/, '').endsWith('/n1chtesting1.html')) {
        return NICHE_HOME_URL;
      }
      var sm = uu.pathname.match(/^\/~\/sj\/[^/]+\/[^/]+\/(.+)$/);
      if (sm) {
        try { return decodeURIComponent(sm[1]); } catch (eD) {}
      }
    } catch (e) {}
    if (/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(u)) return u;
    return 'https://' + u;
  }
  let __transport = null;
  function transportChoice() {
    try { return localStorage.getItem("niche-transport") === "baremux" ? "baremux" : "epoxy"; }
    catch (e) { return "epoxy"; }
  }
  function transportModule() {
    return transportChoice() === "baremux" ? "/scram2/transport-libcurl.mjs" : "/scram2/transport-epoxy.mjs";
  }
  // Proxy engine. Scramjet is the default; STOMP (powerMouse) is served from
  // /stomp/ with its own service worker and codec. Read once per page load,
  // so switching it in Settings takes a reload of this shell.
  var STOMP_DIR = "/stomp/";
  function engineChoice() {
    try { return localStorage.getItem("niche-engine") === "stomp" ? "stomp" : "scramjet"; }
    catch (e) { return "scramjet"; }
  }
  function stompMode() { return engineChoice() === "stomp"; }
  // Proxied connections occasionally die mid-request (the Wisp upstream drops
  // an idle keep-alive socket, hyper reports "broken pipe / stream closed").
  // Those are transient: rebuild the client and retry instead of surfacing an
  // "Internal Service Worker Error" page to the user.
  function isTransientNetErr(e) {
    var m = "";
    try { m = String((e && (e.stack || e.message)) || e); } catch (x) {}
    if (!m) return false;
    return /broken pipe|stream closed|hyper|sendrequest|failed to fetch|network ?error|connection (closed|reset|refused|error)|econnreset|econnrefused|unexpected eof|websocket|wisp|timed? ?out/i.test(m);
  }
  function retryableBody(body) {
    if (body == null) return true;
    return typeof body === "string" ||
      body instanceof ArrayBuffer ||
      body instanceof Uint8Array ||
      (typeof URLSearchParams !== "undefined" && body instanceof URLSearchParams) ||
      (typeof FormData !== "undefined" && body instanceof FormData) ||
      (typeof Blob !== "undefined" && body instanceof Blob);
  }
  function delayMs(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  // Epoxy keeps its Wisp websocket in a multiplexing task. When that socket
  // drops (machine sleep, an idle browser, a wisp restart) the task ends and
  // every later request fails with "Wisp(MuxTaskEnded)", which Scramjet renders
  // as "Internal Service Worker Error". t.init() does not bring the mux back,
  // so build a brand-new transport and hand it to the live controller instead.
  var __sjHealPromise = null;
  var __sjHealedAt = 0;
  function healProxyTransport() {
    if (__sjHealPromise) return __sjHealPromise;
    if (Date.now() - __sjHealedAt < 2000) return Promise.resolve(__transport);
    __sjHealPromise = (async function () {
      try {
        var ok = await applyTransport();
        __sjHealedAt = Date.now();
        return ok ? __transport : null;
      } catch (e) {
        return null;
      } finally {
        __sjHealPromise = null;
      }
    })();
    return __sjHealPromise;
  }
  function hardenTransport(t) {
    if (!t || t.__nicheHardened) return t;
    t.__nicheHardened = true;
    var origRequest = typeof t.request === "function" ? t.request.bind(t) : null;
    var origConnect = typeof t.connect === "function" ? t.connect.bind(t) : null;
    if (origRequest) {
      t.request = async function (remote, method, body, headers, signal) {
        var idempotent = method === "GET" || method === "HEAD" || method === "OPTIONS";
        var max = idempotent && retryableBody(body) ? 3 : 1;
        var lastErr = null;
        for (var i = 0; i < max; i++) {
          try {
            return await origRequest(remote, method, body, headers, signal);
          } catch (e) {
            lastErr = e;
            if (signal && signal.aborted) throw e;
            if (!isTransientNetErr(e) || i + 1 >= max) break;
            await delayMs(150 + i * 350);
            var fresh = await healProxyTransport();
            if (fresh && fresh !== t && typeof fresh.request === "function") {
              return await fresh.request(remote, method, body, headers, signal);
            }
          }
        }
        throw lastErr;
      };
    }
    if (origConnect) {
      t.connect = function (url, protocols, requestHeaders, onopen, onmessage, onclose, onerror) {
        var retried = false;
        function attempt() {
          return origConnect(url, protocols, requestHeaders, onopen, onmessage, onclose, onerror);
        }
        try {
          return attempt();
        } catch (e) {
          if (!isTransientNetErr(e) || retried) throw e;
          retried = true;
          healProxyTransport();
          return attempt();
        }
      };
    }
    return t;
  }
  async function makeTransport(wisp) {
    var mod = await import(transportModule());
    var Ctor = mod.default;
    var t = new Ctor({ wisp: wisp });
    await t.init();
    return hardenTransport(t);
  }
  async function applyTransport() {
    if (!__sjController) return false;
    var hosts = ["wss://" + location.host + wispRoute(), "wss://t9os.space" + wispRoute()];
    for (var i = 0; i < hosts.length; i++) {
      try {
        var t = await makeTransport(hosts[i]);
        __transport = t;
        __sjController.setTransport(t);
        return true;
      } catch (e) {}
    }
    return false;
  }
  const input = document.getElementById('browser-input');
  const tabStrip = document.getElementById('tab-strip');
  const HOME = 'n1chtesting1.html';
  // niche:// routes live *inside* the browser: each one is a local page shown
  // in the active tab instead of being proxied through Scramjet.
  var NICHE_ROUTES = {
    'niche://browser':  { url: HOME,                label: 'Home' },
    'niche://home':     { url: HOME,                label: 'Home' },
    'niche://classes':  { url: 'n1chetesting2.html', label: 'Games' },
    'niche://games':    { url: 'n1chetesting2.html', label: 'Games' },
    'niche://movies':   { url: 'nm.html',            label: 'Movies' },
    'niche://music':    { url: 'music.html',         label: 'Music' },
    'niche://ai':       { url: 'nai.html',           label: 'AI' },
    'niche://cheats':   { url: '/join',              label: 'Cheats' },
    'niche://cloud':    { url: 'launcher.html',      label: 'Cloud' },
    'niche://settings': { url: 'settings.html',      label: 'Settings' },
    'niche://blox':     { url: '/blox/',            label: 'Blox' }
  };
  // Blox is not a local page any more: it goes straight to Roblox's own
  // sign-in, which is the only place the session /blox/ can read comes from.
  // Pinned to Scramjet even when Settings selects STOMP.
  var BLOX_LOGIN_URL = 'https://www.roblox.com/login';
  function nicheRouteKey(raw) {
    var k = String(raw || '').trim().toLowerCase().replace(/\/+$/, '');
    return Object.prototype.hasOwnProperty.call(NICHE_ROUTES, k) ? k : null;
  }
  // Map a same-origin local page URL back to its route (used for back/forward).
  function routeForUrl(u) {
    try {
      var uu = new URL(String(u || ''), location.href);
      if (uu.origin !== location.origin) return null;
      var path = uu.pathname.replace(/^\/+/, '');
      for (var k in NICHE_ROUTES) {
        if (!Object.prototype.hasOwnProperty.call(NICHE_ROUTES, k)) continue;
        var t = NICHE_ROUTES[k].url;
        if (t.charAt(0) === '/') {
          if (uu.pathname === t) return k;
        } else if (path === t) {
          return k;
        }
      }
    } catch (e) {}
    return null;
  }
  const SANDBOX = 'allow-scripts allow-same-origin allow-forms allow-popups allow-pointer-lock allow-modals';
  function loadFrame(f, url) {
    var target = url || HOME;
    var src = target === HOME ? HOME + '?v=9' : target;
    try {
      if (target === HOME && window.__NICHE_HOME_SRCDOC__) {
        try { f.removeAttribute('src'); } catch (e0) {}
        f.srcdoc = window.__NICHE_HOME_SRCDOC__;
      } else {
        try { f.removeAttribute('srcdoc'); } catch (e1) {}
        f.src = src;
      }
    } catch (e2) { try { f.src = src; } catch (e3) {} }
    return target;
  }

  var RESI_ALIAS = { paloalto: 'mullvad-us', boston: 'mullvad-us', milan: 'mullvad-eu' };
  var MV_LOCS = ['mullvad-us', 'mullvad-eu', 'mullvad-se'];
  var RELAY_RE = /^[a-z]{2}-[a-z]{2,4}-wg-[0-9]+\.conf$/;
  var MV_STATUS = null;
  function mvEnabled() {
    try { return localStorage.getItem('niche-mullvad') === '1'; } catch (er) { return false; }
  }
  function setMvEnabled(on) {
    try { localStorage.setItem('niche-mullvad', on ? '1' : '0'); } catch (er) {}
  }
  function mvExitText() {
    try {
      if (MV_STATUS && (MV_STATUS.city || MV_STATUS.country)) {
        return (MV_STATUS.city ? MV_STATUS.city + ', ' : '') + (MV_STATUS.country || 'Mullvad');
      }
    } catch (e) {}
    return 'Mullvad';
  }
  function syncMvUI() {
    var btn = document.getElementById('mullvad-toggle');
    if (!btn) return;
    var on = mvEnabled();
    btn.textContent = on ? 'MV ON' : 'MV OFF';
    btn.style.opacity = on ? '1' : '0.55';
    var pt0 = document.getElementById('mv-panel-toggle');
    if (pt0) { pt0.checked = on; }
    mvSyncPanelLine();
    var eff = 'vps';
    try { eff = localStorage.getItem('niche-loc') || 'vps'; } catch (e2) {}
    if (!on || !WISP_ROUTES[eff]) { eff = 'vps'; }
    if (on && MV_STATUS && (MV_STATUS.city || MV_STATUS.country)) {
      btn.title = 'Mullvad ON - ' + mvExitText() + ' - shared exit';
    } else {
      btn.title = on ? 'Mullvad routing ON' : 'Mullvad routing OFF - direct via VPS';
    }
    var ex = document.getElementById('mv-exit');
    if (ex) {
      var route = '';
      try { route = wispRoute(); } catch (e9) {}
      if (route === WISP_ROUTES.vps) {
        ex.textContent = 'VPS direct';
        ex.title = 'Traffic exits via VPS (server IP) - pick a Mullvad exit or press MV ON';
      } else if (on && MV_STATUS && (MV_STATUS.city || MV_STATUS.country || MV_STATUS.relay)) {
        ex.textContent = mvExitText();
        ex.title = 'Live proxy exit via Mullvad';
      } else if (!on) {
        ex.textContent = 'VPS direct';
        ex.title = 'Mullvad is OFF - traffic exits via VPS (server IP)';
      } else {
        ex.textContent = '...';
        ex.title = 'Live proxy exit';
      }
    }
  }
  function wispRoute() {
    let loc = 'vps';
    try { loc = localStorage.getItem('niche-loc') || 'vps'; } catch {}
    if (RESI_ALIAS[loc]) { loc = RESI_ALIAS[loc]; try { localStorage.setItem('niche-loc', loc); } catch (e) {} }
    if (!mvEnabled()) { return WISP_ROUTES.vps; }
    if (loc === 'vps') { return WISP_ROUTES.vps; }
    if (RELAY_RE.test(loc)) { return WISP_ROUTES.mullvad; }
    if (WISP_ROUTES[loc]) { return WISP_ROUTES[loc]; }
    return WISP_ROUTES.vps;
  }

  // The worker keeps the controller registry in memory, so it loses it whenever
  // the browser shuts the worker down. Re-post our registration whenever the
  // worker asks for it (or a fresh worker takes over); without this every
  // proxied request after an idle shutdown answered with a blank white page.
  function healServiceWorker() {
    try {
      if (!__sjController) return;
      // The controller keeps the worker handle it was built with; after an
      // update that handle points at a worker that no longer receives
      // messages, so re-post through whatever worker controls us right now.
      var live = navigator.serviceWorker.controller;
      if (live) __sjController.serviceWorkerController = live;
      if (typeof __sjController.setupMessagePort === "function") {
        __sjController.setupMessagePort();
      }
    } catch (e) {}
  }
  try {
    navigator.serviceWorker.addEventListener("message", function (ev) {
      var d = ev && ev.data;
      if (!d || typeof d !== "object") return;
      if (d.$niche$sjheal) healServiceWorker();
      if (d.$niche$sjmux) healProxyTransport();
    });
    navigator.serviceWorker.addEventListener("controllerchange", function () {
      setTimeout(healServiceWorker, 250);
    });
    // Any message resets the worker's idle timer, so while the shell is visible
    // it keeps the controller registry instead of dropping it after ~30s.
    setInterval(function () {
      if (document.visibilityState !== "visible" || !__sjController) return;
      var live = navigator.serviceWorker.controller;
      if (live) { try { live.postMessage({ type: "niche-keepalive" }); } catch (e) {} }
    }, 20000);
  } catch (e) {}

  async function initScramjet() {
    try {
      // Start the transport (a ~1.7 MB module plus its Wisp websocket) before
      // waiting on the service worker, so the two run in parallel instead of
      // one after the other. First render waits for the slower of the two.
      var transportPromise = makeTransport("wss://" + location.host + wispRoute());
      transportPromise.catch(function () {});

      const swReg = await navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" });
      // Don't block the proxy boot on an update check; the worker still picks
      // up new versions on the next navigation.
      try { swReg.update().catch(function () {}); } catch (e) {}
      if (swReg.waiting) { try { swReg.waiting.postMessage({ type: "SKIP_WAITING" }); } catch (e) {} }
      try { await navigator.serviceWorker.ready; } catch (e) {}
      if (!navigator.serviceWorker.controller) {
        await new Promise((resolve) => {
          const done = () => { try { navigator.serviceWorker.removeEventListener("controllerchange", done); } catch (e) {} resolve(); };
          try { navigator.serviceWorker.addEventListener("controllerchange", done); } catch (e) {}
          setTimeout(done, 4000);
        });
      }
      var sw = navigator.serviceWorker.controller || swReg.active;
      if (!sw) throw new Error("no service worker");

      var ControllerCtor = $scramjetController.Controller;
      // Construct the controller before the transport resolves: the constructor
      // immediately starts fetching and compiling scramjet.wasm (~580 KB), the
      // single longest step of boot, so that overlaps the transport handshake.
      var controller = new ControllerCtor({
        serviceworker: sw,
        transport: null,
        config: {
          prefix: "/~/sj/",
          scramjetPath: "/scram2/scramjet.js",
          injectPath: "/scram2/controller.inject.js",
          wasmPath: "/scram2/scramjet.wasm"
        }
      });
      var transport = await transportPromise;
      __transport = transport;
      controller.setTransport(transport);
      // Registering posts a message to whichever worker holds this page. If the
      // browser swaps workers between the post and the reply, the wait below
      // never finishes and the proxy stays unusable, so keep re-registering.
      __sjController = controller;
      var heals = 0;
      var readyTimer = setInterval(function () {
        if (__sjReady || heals > 8) { clearInterval(readyTimer); return; }
        heals++;
        healServiceWorker();
      }, 1200);
      try {
        await controller.wait();
      } finally {
        clearInterval(readyTimer);
      }

      var host = document.createElement("iframe");
      host.setAttribute("aria-hidden", "true");
      host.style.cssText = "position:fixed;left:-9999px;top:0;width:1px;height:1px;border:0;visibility:hidden;";
      host.src = "about:blank";
      document.body.appendChild(host);
      var frame = controller.createFrame(host);

      __sjFrame = frame;
      __sj = {
        prefix: frame.prefix,
        encodeUrl: function (u) { return frame.prefix + encodeURIComponent(String(u)); },
        decodeUrl: function (u) {
          try {
            var url = new URL(u, location.href);
            if (url.origin !== location.origin) return null;
            var m = url.pathname.match(/^\/~\/sj\/[^/]+\/[^/]+\/(.+)$/);
            if (!m) return null;
            return decodeURIComponent(m[1]);
          } catch (e) { return null; }
        }
      };
      window.__nicheProxyUrlV2 = function (u) {
        try { return __sj && __sj.encodeUrl ? __sj.encodeUrl(String(u)) : null; } catch (e) { return null; }
      };
      __sjReady = true;
      if (pendingNav) {
        const next = pendingNav;
        pendingNav = null;
        navigate(next);
      }
    } catch (e) { console.error("scramjet init failed", e); }
  }

  // STOMP (github.com/Fracital/powerMouse). It registers its own service worker
  // for /stomp/ and seals the real URL into each route with its codec, so a
  // navigation asks the controller for a route instead of building one. Tabs,
  // the address bar and the history buttons keep working off tab.frame.src.
  async function initStomp() {
    try {
      // The Scramjet worker owns this whole origin; it must not stay registered
      // while another engine is serving pages here.
      try {
        var regs = await navigator.serviceWorker.getRegistrations();
        for (var i = 0; i < regs.length; i++) {
          try {
            if (new URL(regs[i].scope).pathname === "/") await regs[i].unregister();
          } catch (e0) {}
        }
      } catch (e1) {}

      var mod = await import(STOMP_DIR + "controller.mjs?v=1");
      var StompController = mod && mod.default;
      if (typeof StompController !== "function") throw new Error("stomp controller missing");
      var registration = await StompController.register(STOMP_DIR);
      var transport = await makeTransport("wss://" + location.host + wispRoute());
      __transport = transport;
      var controller = new StompController({
        serviceworker: registration,
        transport: transport,
        directory: STOMP_DIR,
        codec: "xor",
        frameAncestors: [location.origin]
      });
      await controller.wait();
      __stomp = controller;
      __sj = {
        engine: "stomp",
        encodeUrl: function () { return null; },
        decodeUrl: function () { return null; }
      };
      __sjReady = true;
      window.__nicheProxyUrlV2 = function () { return null; };
      if (pendingNav) {
        var next = pendingNav;
        pendingNav = null;
        navigate(next);
      }
    } catch (e) { console.error("stomp init failed", e); }
  }

  function buildUrl(raw) {
    raw = String(raw || '').trim();
    if (!raw) return raw;
    // Already an explicit web URL - keep it exactly as typed.
    if (/^https?:\/\//i.test(raw)) return raw;
    // Any other scheme (ftp:, mailto:, file:, ...) is not proxied - search it.
    if (/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(raw)) {
      return "https://duckduckgo.com/?q=" + encodeURIComponent(raw);
    }
    var noSpace = !/\s/.test(raw);
    var hostLike = noSpace && (
      /^[\w-]+(\.[\w-]+)+(:\d{1,5})?([\/?#].*)?$/i.test(raw) ||   // example.com/path?x=1
      /^localhost(:\d{1,5})?([\/?#].*)?$/i.test(raw) ||             // localhost:3000
      /^\d{1,3}(\.\d{1,3}){3}(:\d{1,5})?([\/?#].*)?$/.test(raw)   // 1.2.3.4:8080
    );
    // Bare hostnames / IPs get https:// prefixed automatically.
    if (hostLike) return "https://" + raw;
    return "https://duckduckgo.com/?q=" + encodeURIComponent(raw);
  }

  let tabs = [];
  let activeId = null;
  const uid = () => 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  function activeTab() {
    return tabs.find(t => t.id === activeId) || null;
  }

  function tabLabel(tab) {
    if (tab && tab.route && NICHE_ROUTES[tab.route]) return NICHE_ROUTES[tab.route].label;
    const docTitle = String((tab && tab.title) || '').trim();
    const pretty = docTitle ? (docTitle.length > 60 ? docTitle.slice(0, 60) + '\u2026' : docTitle) : '';
    try {
      const u = new URL(tab.lastUrl || HOME, location.href);
      if (u.pathname.endsWith('n1chtesting1.html') || tab.lastUrl === HOME) return 'Home';
      // Prefer the proxied page's own <title>; fall back to the hostname.
      return pretty || u.hostname.replace(/^www\./, '') || 'New tab';
    } catch { return pretty || 'New tab'; }
  }

  // Mirror the active tab's page title into the browser document title.
  function applyPageTitle() {
    const tab = activeTab();
    let title = 'niche chan';
    if (tab) {
      const route = tab.route && NICHE_ROUTES[tab.route];
      if (route) {
        title = route.url === HOME ? 'niche chan' : route.label;
      } else {
        let isHome = tab.lastUrl === HOME;
        try {
          isHome = isHome || new URL(tab.lastUrl || HOME, location.href).pathname.endsWith('n1chtesting1.html');
        } catch (e) {}
        const dt = String(tab.title || '').trim();
        if (!isHome && dt) title = dt;
      }
    }
    document.title = title;
  }

  var tabBtns = Object.create(null);

  function buildTabButton(tab) {
    const b = document.createElement('button');
    b.dataset.tabId = tab.id;
    b.className = 'font-sans max-w-[160px] shrink-0 h-8 px-2 mb-1 rounded-xl text-xs truncate flex items-center gap-1.5 cursor-pointer whitespace-nowrap';
    const icon = document.createElement('span');
    icon.className = 'tab-ic shrink-0 rounded';
    icon.style.cssText = 'width:16px;height:16px;';
    const label = document.createElement('span');
    label.className = 'truncate';
    const x = document.createElement('span');
    x.className = 'tab-x shrink-0 opacity-70 hover:opacity-100 font-bold';
    x.textContent = '×';
    x.addEventListener('click', (e) => { e.stopPropagation(); closeTab(tab.id); });
    b.appendChild(icon);
    b.appendChild(label);
    b.appendChild(x);
    b._icon = icon;
    b._label = label;
    b.addEventListener('click', () => activate(tab.id));
    return b;
  }

  function paintTabButton(b, tab) {
    const on = tab.id === activeId;
    const lbl = tabLabel(tab);
    // Active tab keeps an inline theme colour (it changes per theme); inactive
    // tabs fall back to the Tailwind blue classes. Reusing the same node means
    // the background/colour change below animates instead of snapping.
    if (on) {
      b.classList.remove('bg-blue-400', 'text-blue-50', 'hover:bg-blue-500');
      b.setAttribute('aria-selected', 'true');
      try {
        const hi = NTAB_HI[ntabTheme()] || NTAB_HI.dark;
        b.style.background = hi.bg;
        b.style.color = hi.fg;
        b.style.fontWeight = '700';
      } catch (e) {}
    } else {
      b.classList.add('bg-blue-400', 'text-blue-50', 'hover:bg-blue-500');
      b.setAttribute('aria-selected', 'false');
      b.style.background = '';
      b.style.color = '';
      b.style.fontWeight = '';
    }

    // Icon: favicon <img> when the page has one, otherwise its initial.
    let icon = b._icon;
    if (tab.favicon) {
      if (icon.tagName !== 'IMG') {
        const im = document.createElement('img');
        im.className = 'tab-ic shrink-0 rounded';
        im.style.cssText = 'width:16px;height:16px;';
        im.onerror = () => { tab.favicon = null; renderTabs(); };
        b.replaceChild(im, icon);
        b._icon = icon = im;
      }
      if (icon.getAttribute('src') !== tab.favicon) icon.src = tab.favicon;
    } else {
      if (icon.tagName === 'IMG') {
        const sp = document.createElement('span');
        b.replaceChild(sp, icon);
        b._icon = icon = sp;
      }
      icon.className = 'tab-ic shrink-0 rounded flex items-center justify-center font-bold';
      icon.style.cssText = 'width:16px;height:16px;font-size:10px;background:rgba(10,79,152,.25);';
      const initial = (lbl[0] || '\u2022').toUpperCase();
      if (icon.textContent !== initial) icon.textContent = initial;
    }

    if (b._label.textContent !== lbl) b._label.textContent = lbl;
    b.title = lbl;
  }

  function renderTabs() {
    // Snapshot where each existing tab button sits, so survivors can slide
    // smoothly (FLIP) into their new positions after the DOM update.
    const prevLeft = new Map();
    Array.prototype.forEach.call(tabStrip.children, (el) => {
      const id = el.dataset && el.dataset.tabId;
      if (id) prevLeft.set(id, el.getBoundingClientRect().left);
    });

    const seen = Object.create(null);
    tabs.forEach((tab, i) => {
      seen[tab.id] = true;
      let b = tabBtns[tab.id];
      const isNewTabButton = !b;
      if (!b) {
        b = buildTabButton(tab);
        tabBtns[tab.id] = b;
      }
      paintTabButton(b, tab);
      const want = tabStrip.children[i] || null;
      if (want !== b) tabStrip.insertBefore(b, want);
      if (isNewTabButton && b.animate) {
        b.animate(
          [{ opacity: 0, transform: 'translateY(10px) scale(.92)' }, { opacity: 1, transform: 'none' }],
          { duration: 260, easing: 'cubic-bezier(.22,.61,.36,1)' }
        );
      }
    });

    Object.keys(tabBtns).forEach((id) => {
      if (seen[id]) return;
      const b = tabBtns[id];
      if (b && b.parentNode) b.remove();
      delete tabBtns[id];
    });

    Array.prototype.forEach.call(tabStrip.children, (el) => {
      const from = prevLeft.get(el.dataset.tabId);
      if (from == null) return;
      const dx = from - el.getBoundingClientRect().left;
      if (Math.abs(dx) > 0.5 && el.animate) {
        el.animate(
          [{ transform: 'translateX(' + dx + 'px)' }, { transform: 'translateX(0)' }],
          { duration: 240, easing: 'cubic-bezier(.22,.61,.36,1)' }
        );
      }
    });
  }

  function newTab(url) {
    const id = uid();
    const f = document.createElement('iframe');
    f.className = 'absolute inset-0 w-full h-full border-0';
    /* no sandbox: Chromium does not route sandboxed iframe subresources through the SW */
    const startUrl = loadFrame(f, url);
    f.style.display = 'none';
    framesWrap.appendChild(f);
    const tab = { id, frame: f, lastUrl: startUrl, title: '', favicon: null, route: null };
    tabs.push(tab);
    f.addEventListener('load', () => onFrameLoad(tab));
    activate(id);
    return tab;
  }

  function activate(id) {
    const prev = activeTab();
    const prevId = prev ? prev.id : null;
    activeId = id;
    tabs.forEach(t => {
      const f = t.frame;
      if (t.id === id) {
        try { clearTimeout(f._leaveT); } catch (e) {}
        f.classList.remove('tab-leave');
        f.style.display = 'block';
        f.classList.remove('tab-enter');
        void f.offsetWidth;
        f.classList.add('tab-enter');
      } else if (t.id === prevId) {
        f.classList.remove('tab-enter');
        f.classList.add('tab-leave');
        try { clearTimeout(f._leaveT); } catch (e2) {}
        f._leaveT = setTimeout(() => { if (t.id !== activeId) f.style.display = 'none'; }, 170);
      } else {
        f.style.display = 'none';
      }
    });
    renderTabs();
    syncAddress();
    applyPageTitle();
  }

  async function closeTab(id) {
    let i = tabs.findIndex(t => t.id === id);
    if (i < 0) return;
    try {
      const fr = tabs[i].frame;
      fr.classList.remove('tab-enter');
      fr.classList.remove('tab-leave');
      void fr.offsetWidth;
      fr.classList.add('tab-close');
    } catch (e0) {}
    try {
      const btn = tabBtns[id];
      if (btn && btn.animate) {
        const a = btn.animate(
          [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(6px) scale(.92)' }],
          { duration: 160, easing: 'ease-in', fill: 'forwards' }
        );
        const done = (a.finished && a.finished.catch) ? a.finished.catch(() => {}) : Promise.resolve();
        await Promise.race([done, new Promise(r => setTimeout(r, 220))]);
      }
    } catch (e) {}
    i = tabs.findIndex(t => t.id === id);
    if (i < 0) return;
    const [gone] = tabs.splice(i, 1);
    try { clearTimeout(gone.frame._leaveT); } catch (e8) {}
    try { gone.frame.remove(); } catch {}
    if (!tabs.length) { newTab(HOME); return; }
    if (id === activeId) activate(tabs[Math.min(i, tabs.length - 1)].id);
    else renderTabs();
  }

  let pendingNav = null;

  function scheduleBlankRetry(tab, url, engine) {
    if (!tab || !tab.frame) return;
    clearTimeout(tab._blankTimer);
    tab._navToken = (tab._navToken || 0) + 1;
    const token = tab._navToken;
    tab._blankTries = 0;
    tab._blankWaits = 0;
    function check() {
      if (!tab || !tab.frame || tab._navToken !== token) return;
      let blank = false, status = 0;
      try {
        const doc = tab.frame.contentDocument;
        if (!doc) return;
        try {
          const nav = tab.frame.contentWindow.performance.getEntriesByType("navigation")[0];
          if (nav && typeof nav.responseStatus === "number") status = nav.responseStatus;
        } catch (e1) {}
        if (doc.readyState && doc.readyState !== "complete" && status === 0) {
          tab._blankWaits++;
          if (tab._blankWaits < 4) tab._blankTimer = setTimeout(check, 1200);
          return;
        }
        const text = doc.body ? String(doc.body.innerText || "").trim() : "";
        const visual = doc.querySelector("img, video, canvas, iframe, svg, input, textarea");
        blank = (!text && !visual) || status === 403 || status === 404 || status === 500 || status === 502;
      } catch (e2) { blank = true; }
      if (!blank || tab._blankTries >= 2) return;
      tab._blankTries++;
      try {
        tab.frame.removeAttribute("srcdoc");
        if ((engine ? engine === "stomp" : stompMode()) && __stomp) openProxied(tab, url, engine);
        else tab.frame.src = __sj.encodeUrl(url);
      } catch (e3) { return; }
      tab._blankTimer = setTimeout(check, 3000);
    }
    tab._blankTimer = setTimeout(check, 3200);
  }

  var __routeLoader = null;
  function routeLoader() {
    if (__routeLoader && __routeLoader.parentNode) return __routeLoader;
    var d = document.createElement('div');
    d.id = 'niche-route-loader';
    var t = document.createElement('h1');
    t.className = 'niche-route-title';
    t.textContent = 'N.';
    d.appendChild(t);
    framesWrap.appendChild(d);
    __routeLoader = d;
    return d;
  }

  // Swipe the loader out over the tab area (same look as the lapis page loader),
  // then fade the new page in - entirely inside the browser iframe.
  function routeSwap(tab, target) {
    var overlay = routeLoader();
    var title = overlay.querySelector('.niche-route-title');
    if (title) {
      title.style.animation = 'none';
      void title.offsetWidth;
      title.style.animation = '';
    }
    // Follow the active theme (dark / halloween / red / green / light / ocean):
    // take the browser toolbar's own background + the body text colour.
    var lbg = 'rgba(147,197,253,.8)', lfg = '#1e40af';
    try {
      var bar = document.querySelector('.fixed.top-0.bg-blue-300') || document.body;
      var m = /^rgba?\(([^)]+)\)$/.exec(getComputedStyle(bar).backgroundColor || '');
      if (m) {
        var p = m[1].split(',');
        lbg = 'rgba(' + p[0].trim() + ',' + p[1].trim() + ',' + p[2].trim() + ',0.8)';
      }
      var bc = getComputedStyle(document.body).color;
      if (bc) lfg = bc;
    } catch (e1) {}
    overlay.style.background = lbg;
    if (title) title.style.color = lfg;
    overlay.classList.remove('swipe-out');
    overlay.style.display = 'flex';

    clearTimeout(tab._routeT);
    clearTimeout(tab._routeLoadT);
    clearTimeout(tab._routeHideT);
    tab._routeSeq = (tab._routeSeq || 0) + 1;
    var seq = tab._routeSeq;

    tab.frame.classList.remove('route-enter');
    tab.frame.classList.add('route-exit');

    function done() {
      try { tab.frame.removeEventListener('load', done); } catch (e0) {}
      if (tab._routeSeq !== seq) return; // a newer route took over
      clearTimeout(tab._routeT);
      tab.frame.classList.remove('route-exit');
      void tab.frame.offsetWidth;
      tab.frame.classList.add('route-enter');
      overlay.classList.add('swipe-out');
      tab._routeHideT = setTimeout(function () {
        if (tab._routeSeq !== seq) return;
        overlay.style.display = 'none';
        overlay.classList.remove('swipe-out');
      }, 600);
    }

    tab._routeT = setTimeout(done, 12000); // safety: never leave the loader stuck
    tab._routeLoadT = setTimeout(function () {
      tab.frame.addEventListener('load', done);
      loadFrame(tab.frame, target);
    }, 180);
  }

  function navigateRoute(tab, key) {
    var route = NICHE_ROUTES[key];
    if (!tab || !route) return;
    // Blox opens roblox.com/login through Scramjet (with the sign-in help card)
    // instead of a local page.
    if (key === 'niche://blox') {
      if (tab.id !== activeId) { try { activate(tab.id); } catch (eA) {} }
      withScramjet(BLOX_LOGIN_URL);
      return;
    }
    if (tab.route === key && tab.lastUrl === key) {
      try { syncAddress(true); } catch (e0) {}
      return;
    }
    // Already showing home with no route recorded: just adopt the route.
    if (!tab.route && route.url === HOME && tab.lastUrl === HOME) {
      tab.route = key;
      tab.title = route.label;
      renderTabs();
      syncAddress(true);
      applyPageTitle();
      return;
    }
    tab.route = key;
    tab.lastUrl = key;
    tab.title = route.label;
    tab.favicon = null;
    tab.navDoc = tab.lastDoc || null;
    renderTabs();
    syncAddress(true);
    applyPageTitle();
    routeSwap(tab, route.url);
  }

  // Put a real web page into a tab through whichever engine is active. STOMP
  // hands back its route asynchronously; a newer navigation wins over a stale
  // answer, which is why each call carries a sequence number.
  // STOMP only serves a page that lives in a frame it made itself: its inject
  // needs the controller's per-frame channel, so one Frame is created on the
  // tab's iframe and every later navigation goes through go().
  function stompFrame(tab) {
    if (!tab || !tab.frame) return null;
    if (tab.sFrame) return tab.sFrame;
    try { tab.sFrame = __stomp.createFrame(tab.frame); } catch (e) { return null; }
    return tab.sFrame;
  }

  // `engine` pins one navigation to a chosen proxy whatever Settings selects:
  // Niche Blox signs in only through Scramjet, because the session it reads
  // back lives in Scramjet's cookie jar.
  function openProxied(tab, url, engine) {
    if (!tab || !tab.frame) return;
    try { tab.frame.removeAttribute("srcdoc"); } catch (e) {}
    if ((engine ? engine === "stomp" : stompMode()) && __stomp) {
      var sf = stompFrame(tab);
      if (!sf) return;
      sf.go(url).catch(function () {});
      return;
    }
    try { tab.frame.src = __sj.encodeUrl(url); } catch (e) {}
  }

  function navigate(raw, engine) {
    const tab = activeTab();
    if (!tab || !raw || !String(raw).trim()) return;
    // niche:// routes are local pages inside the browser, not proxied URLs.
    const routeKey = nicheRouteKey(raw);
    if (routeKey) { navigateRoute(tab, routeKey); return; }
    if (!__sjReady) {
      pendingNav = raw;
      try {
        tab.route = null;
        tab.lastUrl = buildUrl(raw);
        tab.title = '';
        tab.navDoc = tab.lastDoc || null;
        renderTabs();
        syncAddress(true);
      } catch {}
      return;
    }
    try {
      const url = buildUrl(raw);
      lockFor(url);
      tab.route = null;
      tab.lastUrl = url;
      tab.title = '';
      // The outgoing document stays mounted until the new one commits; remember it
      // so its <title> does not leak onto the new tab.
      tab.navDoc = tab.lastDoc || null;
      try { recordHistory(tabLabel(tab), url); } catch (e2) {}
      renderTabs();
      // Normalise the address bar right away: "example.com" -> "https://example.com".
      syncAddress(true);
      openProxied(tab, url, engine);
      // A sign-in page asked for explicitly always shows the Roblox help card,
      // even if it was dismissed earlier in this tab.
      if (engine && robloxLoginUrl(url)) tab.rbxHelpDone = false;
      scheduleBlankRetry(tab, url, engine);
    } catch (e) {}
  }
  window.nicheBrowserNavigate = function (raw, engine) {
    if (engine === "scramjet") return withScramjet(raw);
    navigate(raw);
  };
  // Scramjet is the only engine whose cookie jar /blox/ can read, so a page
  // that has to sign in on roblox.com asks for it by name. STOMP owns this
  // origin's worker when it is selected: stop it, start Scramjet and load the
  // page through that, so the login works the same on either setting.
  var __sjSwitch = null;
  function withScramjet(raw) {
    if (__sjReady && __sj && __sj.prefix) { navigate(raw, "scramjet"); return; }
    try { __stomp = null; } catch (e0) {}
    if (!__sjSwitch) {
      __sjSwitch = Promise.resolve(initScramjet()).catch(function () {}).then(function () { __sjSwitch = null; });
    }
    __sjSwitch.then(function () {
      if (__sjReady && __sj && __sj.prefix) navigate(raw, "scramjet");
    });
  }
  window.nicheBrowserRoute = function (raw) {
    var key = nicheRouteKey(raw);
    if (!key) return false;
    var tab = activeTab();
    if (!tab) return false;
    navigateRoute(tab, key);
    return true;
  };
  // Open a niche:// route (or a plain URL) in a brand-new browser tab, then
  // load the requested page inside that tab. Used by pages living inside a
  // tab, such as the Games / AI / Movies buttons on the home page.
  function openInNewTab(raw, engine) {
    var s = String(raw == null ? '' : raw).trim();
    if (!s) return null;
    // Step 1: open a fresh tab (it lands on Home).
    var tab = newTab(HOME);
    var key = nicheRouteKey(s);
    // Step 2: then open the thing inside it.
    var go = function () {
      if (!tab || !tab.frame) return;
      if (key) {
        if (key === 'niche://blox') { withScramjet(BLOX_LOGIN_URL); return; }
        var route = NICHE_ROUTES[key];
        tab.route = key;
        tab.lastUrl = key;
        tab.title = route.label;
        tab.favicon = null;
        tab.navDoc = null;
        renderTabs();
        if (activeTab() === tab) { syncAddress(true); applyPageTitle(); }
        try { tab.frame.removeAttribute('srcdoc'); } catch (e0) {}
        loadFrame(tab.frame, route.url);
        return;
      }
      if (activeTab() === tab) { if (engine === "scramjet") withScramjet(s); else navigate(s); }
    };
    setTimeout(go, 60);
    return tab;
  }
  window.nicheBrowserOpen = function (raw) { return openInNewTab(raw); };
  // Focus the tab whose document matches `selector` instead of opening a
  // duplicate. Returns that tab's frame so the caller can message it.
  window.nicheActivateDoc = function (selector) {
    for (var i = 0; i < tabs.length; i++) {
      try {
        var doc = tabs[i].frame.contentDocument;
        if (doc && doc.querySelector(selector)) {
          activate(tabs[i].id);
          return tabs[i].frame;
        }
      } catch (e) {}
    }
    return null;
  };
  // The lapis shell reads this to know which page is really on screen,
  // including navigations that never pass through nichePage().
  window.nicheActiveRoute = function () {
    var tab = activeTab();
    if (!tab) return '';
    return tab.route || tab.lastUrl || '';
  };
  // The lapis shell switches pages by postMessaging a niche:// route in here.
  // Pages inside a tab can pass {__newTab:true} to get a fresh tab instead.
  window.addEventListener('message', function (e) {
    var d = e && e.data;
    var raw = null;
    var asNewTab = false;
    var engine = null;
    if (typeof d === 'string') raw = d;
    else if (d && typeof d.__nicheNavigate === 'string') {
      raw = d.__nicheNavigate;
      asNewTab = !!d.__newTab;
      // {__nicheEngine:"scramjet"} pins this navigation to Scramjet even when
      // Settings selects STOMP.
      if (d.__nicheEngine === "scramjet") engine = "scramjet";
    }
    if (!raw) return;
    if (asNewTab) { openInNewTab(raw, engine); return; }
    if (!window.nicheBrowserRoute(raw)) window.nicheBrowserNavigate(raw, engine);
  });

  function syncAddress(force) {
    const tab = activeTab();
    if (!tab) return;
    if (!force && document.activeElement === input) return;
    try {
      const u = tab.lastUrl || '';
      input.value = displayUrl(u);
      lockFor(u || HOME);
    } catch {}
  }

  // Play on a proxied roblox.com page: the site would hand the launch to the
  // Roblox client (roblox-player:), which cannot work through the proxy, so the
  // place goes to Niche Blox instead. The engine needs cross-origin isolation
  // and a frame in this browser cannot give it that, so the game opens
  // top-level, exactly like the Niche Blox launcher's own Play button.
  var BLOX_PLAY_SELECTOR = [
    '[data-testid="play-button"]',
    '#game-details-play-button-container',
    '.game-play-button',
    '.btn-common-play-game-lg',
    '.btn-common-play-game',
    '[aria-label="Play"]'
  ].join(',');

  // Scramjet serves pages from this origin with the real URL encoded into the
  // path, so every href read out of a proxied page is decoded first.
  function bloxDecode(value) {
    var s = String(value || '');
    try {
      if (__sj && typeof __sj.decodeUrl === 'function') {
        var decoded = __sj.decodeUrl(s);
        if (decoded) return String(decoded);
      }
    } catch (e) {}
    return s;
  }

  function bloxPlaceId(href) {
    var s = bloxDecode(href);
    var m = /placeId[:=](\d{1,19})/i.exec(s);
    if (m) return m[1];
    try {
      var u = new URL(s, 'https://www.roblox.com/');
      var id = u.searchParams.get('placeId') || u.searchParams.get('placeid');
      if (id && /^[1-9]\d{0,18}$/.test(id)) return id;
      var p = /\/games\/(\d{1,19})/i.exec(u.pathname || '');
      if (p) return p[1];
    } catch (e) {}
    return null;
  }

  function launchBlox(placeId) {
    if (!placeId) return;
    var url = '/blox/?placeId=' + encodeURIComponent(placeId);
    var win = null;
    try {
      win = window.open(url, 'niche-blox-' + placeId, 'popup=yes,width=1280,height=800');
    } catch (e0) {}
    if (win) return;
    try { window.top.location.assign(url); } catch (e1) {
      try { location.assign(url); } catch (e2) {}
    }
  }

  function watchRobloxPlay(tab) {
    var doc = null, win = null;
    try { win = tab.frame.contentWindow; doc = win.document; } catch (e0) { return; }
    if (!doc || doc._nicheBloxPlay) return;
    var here = String(tab.lastUrl || '');
    if (!/roblox\.com/i.test(here)) {
      try { here = bloxDecode(String(win.location.href || '')); } catch (e1) { return; }
    }
    if (!/roblox\.com/i.test(here)) return;
    doc._nicheBloxPlay = true;
    doc.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      var link = t.closest('a[href]');
      var href = link ? (link.href || link.getAttribute('href') || '') : '';
      var launches = /roblox-player:|\/games\/start/i.test(bloxDecode(href));
      var hit = launches ? link : t.closest(BLOX_PLAY_SELECTOR);
      if (!hit) {
        // Button or link that only says Play, on a game page.
        var named = t.closest('button, a');
        if (named && /^Play$/i.test(String(named.textContent || '').trim())) hit = named;
      }
      if (!hit) return;
      var id = bloxPlaceId(href);
      if (!id) {
        try { id = bloxPlaceId(win.location.href); } catch (e1) {}
      }
      if (!id) {
        try { id = bloxPlaceId(tab.lastUrl); } catch (e2) {}
      }
      if (!id) return;
      e.preventDefault();
      e.stopPropagation();
      launchBlox(id);
    }, true);
  }

  setInterval(function () {
    for (var i = 0; i < tabs.length; i++) {
      var tab = tabs[i];
      if (!tab || !tab.frame) continue;
      var real = stompMode() ? String(tab.lastUrl || "") : "";
      if (!real) {
        var href = "";
        try { href = String(tab.frame.contentWindow.location.href || ""); } catch (e0) { continue; }
        real = bloxDecode(href);
      }
      if (!/roblox\.com/i.test(real)) continue;
      watchRobloxPlay(tab);
    }
    var rbxTab = activeTab();
    if (rbxTab) syncRobloxHelp(rbxTab);
  }, 1200);

  // Roblox sign-in help: password + captcha sign-in cannot work through the
  // proxy, so the login page gets the same card the first-run theme panel uses.
  // Shown once per visit to a login page; dismissing it sticks until the tab
  // leaves and comes back.
  var rbxHelpEl = document.getElementById('rbx-help');
  function robloxLoginUrl(url) {
    try {
      var u = new URL(String(url || ''), location.href);
      if (!/(^|\.)roblox\.com$/i.test(u.hostname)) return false;
      return /(^|\/)login\/?$/i.test(u.pathname);
    } catch (e) { return false; }
  }
  function rbxHelpOpen() {
    return !!(rbxHelpEl && !rbxHelpEl.hidden);
  }
  function closeRobloxHelp(dismiss) {
    if (!rbxHelpEl) return;
    rbxHelpEl.hidden = true;
    if (dismiss) {
      var tab = activeTab();
      if (tab) tab.rbxHelpDone = true;
    }
  }
  // Keep the card matched to the active tab: it opens on a login page, closes
  // when the tab leaves one, and stays closed after the user dismisses it.
  function syncRobloxHelp(tab) {
    if (!rbxHelpEl) return;
    var onLogin = !!tab && tab.id === activeId && robloxLoginUrl(tab.lastUrl);
    if (!onLogin) {
      if (tab) tab.rbxHelpDone = false;
      if (rbxHelpOpen()) rbxHelpEl.hidden = true;
      return;
    }
    rbxHelpEl.hidden = !!tab.rbxHelpDone;
  }
  if (rbxHelpEl) {
    rbxHelpEl.addEventListener('click', function (e) {
      if (e.target === rbxHelpEl) closeRobloxHelp(true);
    });
    ['rbx-help-close', 'rbx-help-ok'].forEach(function (id) {
      var btn = document.getElementById(id);
      if (btn) btn.addEventListener('click', function () { closeRobloxHelp(true); });
    });
    document.addEventListener('keydown', function (e) {
      if (rbxHelpOpen() && (e.key === 'Escape' || e.keyCode === 27)) closeRobloxHelp(true);
    });
  }

  async function onFrameLoad(tab) {
    var localRoute = null;
    try { localRoute = routeForUrl(tab.frame.contentWindow.location.href); } catch (eR) {}
    if (localRoute) {
      var r = NICHE_ROUTES[localRoute];
      tab.route = localRoute;
      tab.lastUrl = localRoute;
      tab.title = r.label;
      tab.favicon = null;
      tab.navDoc = null;
      try { tab.lastDoc = tab.frame.contentWindow.document; } catch (e0) {}
      syncRobloxHelp(tab);
      if (tab.id === activeId) { syncAddress(true); applyPageTitle(); }
      renderTabs();
      return;
    }
    if (tab.route) {
      // The tab left its niche:// page for a real web page.
      var cur = '';
      try { cur = String(tab.frame.contentWindow.location.href || ''); } catch (e9) {}
      if (/^https?:/i.test(cur)) tab.route = null;
    }
    try {
      if (!__sj || !__sjReady || typeof __sj.decodeUrl !== "function") return;
      let href = "";
      try { href = tab.frame.contentWindow.location.href; } catch {}
      if (!href || href === "about:blank") href = tab.frame.getAttribute("src") || tab.frame.src;
      if (!href || href === "about:blank") return;
      let decoded = null;
      try { decoded = __sj.decodeUrl(href); } catch (e) { decoded = null; }
      // A STOMP route is sealed by its codec, so only the controller can read
      // the real URL back out of the frame's address.
      if (!decoded && stompMode() && __stomp) {
        try { decoded = await __stomp.unroute(href); } catch (eU) { decoded = null; }
      }
      if (!decoded || !/^https?:\/\//i.test(decoded)) {
        try {
          const abs = new URL(href, location.href).href;
          if (/^https?:\/\//i.test(abs)) decoded = abs;
          else return;
        } catch (e2) { return; }
      }
      tab.lastUrl = decoded;
      lockFor(decoded);
      syncRobloxHelp(tab);
      try {
        if (/(^|\.)roblox\.com$/i.test(new URL(decoded).hostname)) watchRobloxPlay(tab);
      } catch (e4) {}
      try {
        const doc = tab.frame.contentWindow.document;
        const link = doc && doc.querySelector('link[rel*="icon"]');
        const iconHref = link && (link.href || link.getAttribute('href'));
        tab.favicon = iconHref || null;
      } catch { tab.favicon = null; }
      try {
        const doc = tab.frame.contentWindow.document;
        tab.lastDoc = doc;
        tab.navDoc = null;
        const dt = String(doc.title || '').trim();
        if (dt) tab.title = dt;
      } catch (e3) {}
      if (tab.id === activeId) { syncAddress(); applyPageTitle(); }
      renderTabs();
    } catch {}
  }

  function frameOp(fn) {
    const tab = activeTab();
    if (!tab) return;
    try {
      const w = tab.frame.contentWindow;
      if (w) fn(w);
    } catch (e) {}
  }

  document.getElementById('nav-back').addEventListener('click', () => frameOp(w => { try { w.history.back(); } catch {} }));
  document.getElementById('nav-fwd').addEventListener('click', () => frameOp(w => { try { w.history.forward(); } catch {} }));
  document.getElementById('nav-reload').addEventListener('click', () => {
    const tab = activeTab();
    if (!tab) return;
    try {
      tab.frame.contentWindow.location.reload();
    } catch {
      try { tab.frame.src = tab.frame.src; } catch {}
    }
  });
  document.getElementById('nav-home').addEventListener('click', () => {
    const tab = activeTab();
    if (tab) navigateRoute(tab, 'niche://browser');
  });
  const NTAB_HI = {
    dark:      { bg: '#4a4a4a', fg: '#ffffff' },
    halloween: { bg: '#7a3a0e', fg: '#ffe0c2' },
    red:       { bg: '#6e1414', fg: '#ffd7d7' },
    green:     { bg: '#0f3d22', fg: '#d3f9e0' },
    light:     { bg: '#0a4f98', fg: '#ffffff' },
    ocean:     { bg: '#174a6b', fg: '#e8f4fa' }
  };
  function ntabTheme() {
    try {
      if (typeof window.nicheGetTheme === 'function') {
        const g = window.nicheGetTheme();
        if (NTAB_HI[g]) return g;
      }
      const s = localStorage.getItem('niche-theme');
      if (NTAB_HI[s]) return s;
    } catch (e) {}
    return 'dark';
  }
  if (!window._ntabThemeHook) {
    window._ntabThemeHook = true;
    try {
      window.addEventListener('storage', function (e) {
        if (e && (e.key === 'niche-theme' || e.key === 'niche-dark')) {
          try { renderTabs(); } catch (err) {}
          try { syncMvTheme(); } catch (err2) {}
        }
      });
      window.addEventListener('message', function (e) {
        if (e && e.data && (e.data.nicheTheme || e.data.nicheThemeName)) {
          try { syncMvTheme(); } catch (err3) {}
          try { renderTabs(); } catch (err4) {}
        }
      });
    } catch (e) {}
  }
  const MV_THEME = {
    dark:      { bg: '#141110', border: '#241f1a', text: '#ece2d4', muted: '#8f8478', hover: '#1e1a15', input: '#0d0b09', accent: '#d8c9b8', soft: 'rgba(216,201,184,.22)' },
    halloween: { bg: '#120c07', border: '#2e2114', text: '#f2dfc2', muted: '#b39370', hover: '#1c130b', input: '#0a0705', accent: '#d99a5f', soft: 'rgba(217,154,95,.22)' },
    red:       { bg: '#150c0a', border: '#332019', text: '#f3e2d8', muted: '#b08d82', hover: '#211210', input: '#0d0807', accent: '#d67f6d', soft: 'rgba(214,127,109,.22)' },
    green:     { bg: '#0c110b', border: '#232b20', text: '#e3e8d8', muted: '#8b957f', hover: '#151a13', input: '#070a07', accent: '#a3b18a', soft: 'rgba(163,177,138,.22)' },
    light:     { bg: '#ffffff', border: '#93c5fd', text: '#0a4f98', muted: '#5b7a99', hover: '#dbeafe', input: '#eff6ff', accent: '#0a4f98', soft: 'rgba(10,79,152,.12)' },
    white:     { bg: '#ffffff', border: '#e3ddd0', text: '#211d16', muted: '#8a8177', hover: '#f4f1ea', input: '#f4f1ea', accent: '#2f5d8a', soft: 'rgba(47,93,138,.12)' },
    ocean:     { bg: '#0a1218', border: '#1e3a4d', text: '#d8ecf5', muted: '#7d95a8', hover: '#10202c', input: '#060b10', accent: '#5aa9e6', soft: 'rgba(90,169,230,.22)' }
  };
  function syncMvTheme() {
    let t = 'dark';
    try { t = ntabTheme(); } catch (e) {}
    const p = MV_THEME[t] || MV_THEME.dark;
    const r = document.documentElement.style;
    r.setProperty('--mv-bg', p.bg);
    r.setProperty('--mv-border', p.border);
    r.setProperty('--mv-text', p.text);
    r.setProperty('--mv-muted', p.muted);
    r.setProperty('--mv-hover', p.hover);
    r.setProperty('--mv-input', p.input);
    r.setProperty('--mv-accent', p.accent);
    r.setProperty('--mv-accent-soft', p.soft);
  }
  try { syncMvTheme(); } catch (e) {}
  const locSel = document.getElementById('browser-loc');
  function syncLocSel() {
    let cur = 'vps';
    try { cur = localStorage.getItem('niche-loc') || 'vps'; } catch {}
    if (typeof RESI_ALIAS !== 'undefined' && RESI_ALIAS[cur]) { cur = RESI_ALIAS[cur]; try { localStorage.setItem('niche-loc', cur); } catch (e) {} }
    if (!WISP_ROUTES[cur] && !RELAY_RE.test(cur)) { cur = 'vps'; }
    locSel.value = cur;
  }
  function mvFirstRelay() {
    for (var i = 0; i < locSel.options.length; i++) {
      if (RELAY_RE.test(locSel.options[i].value)) return locSel.options[i].value;
    }
    return 'mullvad-eu';
  }
  async function mvLoadRelays() {
    var data = null;
    try {
      var rr = await fetch('/api/mullvad/relays');
      data = await rr.json();
    } catch (e) { mvLog('relays fetch fail'); return false; }
    if (!data || !data.relays || !data.relays.length) return false;
    if (data.active) { MV_STATUS = { relay: data.active, exit_ip: data.exit_ip || null, country: '', city: '' }; }
    try {
      var sr = await fetch('/api/mullvad/status');
      var st = await sr.json();
      if (st && st.relay) MV_STATUS = st;
    } catch (e2) {}
    var keep = null;
    try { keep = localStorage.getItem('niche-loc'); } catch (e3) {}
    locSel.innerHTML = '';
    var vps = document.createElement('option');
    vps.value = 'vps';
    vps.textContent = 'VPS (direct)';
    locSel.appendChild(vps);
    var groups = {};
    data.relays.forEach(function (rel) {
      var g = groups[rel.country];
      if (!g) { g = document.createElement('optgroup'); g.label = rel.country; groups[rel.country] = g; locSel.appendChild(g); }
      var o = document.createElement('option');
      o.value = rel.id;
      o.textContent = rel.label;
      g.appendChild(o);
    });
    var want = keep;
    var okw = false;
    if (want) {
      for (var k = 0; k < locSel.options.length; k++) { if (locSel.options[k].value === want) { okw = true; break; } }
    }
    if (!okw) {
      want = (data.active && RELAY_RE.test(data.active)) ? data.active : mvFirstRelay();
      try { localStorage.setItem('niche-loc', want); } catch (e4) {}
    }
    locSel.value = want;
    locSel.title = 'Mullvad exit (shared by all users)';
    try { if (RELAY_RE.test(locSel.value)) localStorage.setItem('niche-mvloc', locSel.value); } catch (e5) {}
    syncLocSel();
    syncMvUI();
    return true;
  }
  function mvSleep(ms) {
    return new Promise(function (rs) { setTimeout(rs, ms); });
  }
  async function mvSwitchTo(id) {
    var cur = null;
    try { cur = MV_STATUS && MV_STATUS.relay; } catch (e) {}
    if (cur === id) return true;
    var btn = document.getElementById('mullvad-toggle');
    var cyc = document.getElementById('mullvad-cycle');
    try { locSel.disabled = true; } catch (e2) {}
    try { if (cyc) cyc.disabled = true; } catch (e12) {}
    try { if (btn) btn.disabled = true; } catch (e13) {}
    var ok = false;
    var attempt = 0;
    while (!ok && attempt < 3) {
      attempt++;
      if (btn) { btn.textContent = 'SW ' + attempt + '/3'; }
      try {
        var r = await fetch('/api/mullvad/switch', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: id }) });
        var d = await r.json();
        if (d && d.ok) { MV_STATUS = d; ok = true; }
        else if (d && d.error === 'switch in progress') { await mvSleep(5000); }
        else { await mvSleep(2000); }
      } catch (e3) {
        await mvSleep(2000);
      }
    }
    var verified = false;
    if (ok) {
      if (btn) { btn.textContent = '...'; }
      for (var vi = 0; vi < 10; vi++) {
        try {
          var vsr = await fetch('/api/mullvad/status');
          var vst = await vsr.json();
          if (vst && vst.relay === id) { MV_STATUS = vst; verified = true; break; }
          if (vst && vst.relay) { MV_STATUS = vst; }
        } catch (e8) {}
        await mvSleep(2000);
      }
    }
    try { locSel.disabled = false; } catch (e4) {}
    try { if (cyc) cyc.disabled = false; } catch (e14) {}
    try { if (btn) btn.disabled = false; } catch (e15) {}
    syncMvUI();
    mvLog('switch ' + id + ' ok=' + ok + ' verified=' + verified + ' attempts=' + attempt);
    return verified;
  }
  function mvShowErr(msg) {
    var b2 = document.getElementById('mullvad-toggle');
    if (b2) { b2.textContent = 'ERR'; b2.title = msg || 'Switch failed - try another exit'; }
  }
  function mvRevertSelect() {
    var back = null;
    try { back = MV_STATUS && MV_STATUS.relay; } catch (e10) {}
    var hasBack = false;
    if (back) {
      for (var bi = 0; bi < locSel.options.length; bi++) {
        if (locSel.options[bi].value === back) { hasBack = true; break; }
      }
    }
    if (!hasBack) { back = mvFirstRelay(); }
    locSel.value = back;
    try { localStorage.setItem('niche-loc', back); } catch (e11) {}
    syncLocSel();
    syncMvUI();
  }
  async function mvCheckExit() {
    var ex = document.getElementById('mv-exit');
    try {
      if (!__sj || !__sjReady || typeof __sj.encodeUrl !== 'function') return;
      if (ex) { ex.title = 'Checking live exit through Scramjet...'; }
      var url = __sj.encodeUrl('https://api.ipify.org/?t=' + Date.now());
      if (!url) return;
      var ctl = null;
      try { ctl = new AbortController(); } catch (e) { ctl = null; }
      var to = setTimeout(function () { try { ctl.abort(); } catch (e2) {} }, 15000);
      var r = await fetch(url, { signal: ctl ? ctl.signal : undefined, cache: 'no-store' });
      clearTimeout(to);
      var ip = ((await r.text()) || '').trim().split(/\s+/)[0] || '';
      if (!ip) return;
      var exp = null;
      try { exp = MV_STATUS && MV_STATUS.exit_ip; } catch (e3) {}
      if (!exp || ip !== exp) {
        try {
          var sr = await fetch('/api/mullvad/status');
          var st = await sr.json();
          if (st && st.relay) { MV_STATUS = st; }
        } catch (e5) {}
      }
      syncMvUI();
      if (ex) { ex.textContent = mvExitText(); }
    } catch (e4) {}
  }
  function reloadActiveTab() {
    try {
      const t = activeTab();
      if (!t || !t.frame) return;
      try { t.frame.contentWindow.location.reload(); }
      catch (e) { try { t.frame.src = t.frame.src; } catch (e2) {} }
    } catch (e3) {}
  }
  async function mvReapply() {
    try { await applyTransport(); } catch (e5) {}
    try { syncMvUI(); } catch (e6) {}
    try { await mvCheckExit(); } catch (e7) {}
  }
  async function mvHandleSelect() {
    var v = locSel.value;
    mvLog('select ' + v);
    try { localStorage.setItem('niche-loc', v); } catch (e7) {}
    if (RELAY_RE.test(v)) {
      setMvEnabled(true);
      try { localStorage.setItem('niche-mvloc', v); } catch (e8) {}
      syncMvUI();
      var ok = await mvSwitchTo(v);
      syncMvUI();
      if (!ok) {
        mvRevertSelect();
        mvShowErr('Switch to ' + v + ' failed - reverted, try again');
        return;
      }
      await mvReapply();
      reloadActiveTab();
      return;
    }
    if (MV_LOCS.indexOf(v) !== -1) {
      setMvEnabled(true);
      try { localStorage.setItem('niche-mvloc', v); } catch (e9) {}
      syncMvUI();
      await mvReapply();
      reloadActiveTab();
      return;
    }
    setMvEnabled(false);
    syncMvUI();
    await mvReapply();
    reloadActiveTab();
  }
  locSel.addEventListener('change', async () => {
    await mvHandleSelect();
  });
  document.getElementById('mullvad-cycle').addEventListener('click', async () => {
    var opts = [];
    for (var i = 0; i < locSel.options.length; i++) {
      if (locSel.options[i].value !== 'vps') opts.push(locSel.options[i].value);
    }
    if (!opts.length) return;
    locSel.value = opts[(opts.indexOf(locSel.value) + 1) % opts.length];
    await mvHandleSelect();
  });
  document.getElementById('mullvad-toggle').addEventListener('click', async () => {
    var turnOn = !mvEnabled();
    setMvEnabled(turnOn);
    if (turnOn && locSel.value === 'vps') {
      var last = null;
      try { last = localStorage.getItem('niche-mvloc'); } catch (e4) {}
      var has = false;
      if (last && last !== 'vps') {
        for (var q = 0; q < locSel.options.length; q++) { if (locSel.options[q].value === last) { has = true; break; } }
      }
      var pick = has ? last : mvFirstRelay();
      locSel.value = pick;
      try { localStorage.setItem('niche-loc', pick); } catch (e3) {}
      syncLocSel();
    }
    syncMvUI();
    if (turnOn && RELAY_RE.test(locSel.value)) {
      var ok2 = await mvSwitchTo(locSel.value);
      syncMvUI();
      if (!ok2) {
        mvRevertSelect();
        mvShowErr('Switch failed - reverted, try again');
        return;
      }
    }
    await mvReapply();
    reloadActiveTab();
  });
  syncLocSel();
  syncMvUI();
  function mvFlag(cc) {
    try {
      var s = String(cc || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 2);
      if (s.length !== 2) return '';
      return String.fromCodePoint(s.charCodeAt(0) + 127397, s.charCodeAt(1) + 127397);
    } catch (e) { return ''; }
  }
  function mvSyncPanelLine() {
    var mc = document.getElementById('mv-current');
    if (!mc) return;
    var on2 = false;
    try { on2 = mvEnabled(); } catch (e) {}
    var loc2 = '';
    try { loc2 = localStorage.getItem('niche-loc') || ''; } catch (e2) {}
    if (on2 && MV_STATUS && MV_STATUS.relay) {
      var parts = String(MV_STATUS.relay).split('-');
      mc.textContent = 'vpn: ' + mvFlag(parts[0] || '') + ' ' + (parts[1] || '') + ' - ' + MV_STATUS.relay.replace(/\.conf$/, '');
    } else if (!on2 || loc2 === 'vps') {
      mc.textContent = 'vpn: direct (VPS)';
    } else {
      mc.textContent = 'vpn: ...';
    }
  }
  async function mvBuildPanel() {
    var list = document.getElementById('mv-list');
    if (!list) return;
    var data = null;
    try {
      var rr = await fetch('/api/mullvad/relays');
      data = await rr.json();
    } catch (e) { data = null; }
    list.innerHTML = '';
    if (!data || !data.relays || !data.relays.length) {
      var em = document.createElement('div');
      em.style.cssText = 'padding:16px 8px;color:#8e8e93;font-size:12px;';
      em.textContent = 'could not load exits - check connection';
      list.appendChild(em);
      return;
    }
    var activeId = null;
    try { activeId = locSel.value; } catch (e2) {}
    var groups = {};
    var order = [];
    data.relays.forEach(function (rel) {
      var g = groups[rel.country];
      if (!g) { g = { country: rel.country, cc: rel.cc, items: [] }; groups[rel.country] = g; order.push(g); }
      g.items.push(rel);
    });
    order.forEach(function (g) {
      var det = document.createElement('details');
      var sum = document.createElement('summary');
      sum.textContent = mvFlag(g.cc) + ' ' + g.country + ' - ' + g.items.length;
      det.appendChild(sum);
      var hasActive = false;
      g.items.forEach(function (rel) {
        var row = document.createElement('div');
        row.className = 'mv-relay' + (rel.id === activeId ? ' mv-active' : '');
        row.textContent = mvFlag(rel.cc) + ' ' + rel.city + ' - ' + rel.id.replace(/\.conf$/, '');
        row.addEventListener('click', async () => {
          try {
            var hasOpt = false;
            for (var oi = 0; oi < locSel.options.length; oi++) { if (locSel.options[oi].value === rel.id) { hasOpt = true; break; } }
            if (!hasOpt) {
              var no = document.createElement('option');
              no.value = rel.id;
              no.textContent = rel.label || rel.id;
              locSel.appendChild(no);
            }
            locSel.value = rel.id;
          } catch (e0) {}
          try { localStorage.setItem('niche-loc', rel.id); } catch (e01) {}
          try { localStorage.setItem('niche-mvloc', rel.id); } catch (e02) {}
          var cur = document.getElementById('mv-current');
          if (cur) { cur.textContent = 'switching to ' + rel.id.replace(/\.conf$/, '') + '...'; }
          await mvHandleSelect();
        });
        if (rel.id === activeId) { hasActive = true; }
        det.appendChild(row);
      });
      if (hasActive) { det.open = true; }
      list.appendChild(det);
    });
  }
  function mvInitPanel() {
    var logo = document.getElementById('mv-logo-btn');
    if (logo && !logo.dataset.wired) {
      logo.dataset.wired = '1';
      logo.addEventListener('click', async () => {
        var panel = document.getElementById('mv-panel');
        if (!panel) return;
        if (panel.hidden) { await mvBuildPanel(); panel.hidden = false; }
        else { panel.hidden = true; }
      });
    }
    if (!window._mvPanelOut) {
      window._mvPanelOut = true;
      document.addEventListener('click', function (ev) {
        var panel = document.getElementById('mv-panel');
        var lg = document.getElementById('mv-logo-btn');
        if (!panel || panel.hidden) return;
        var tg = ev.target;
        if (panel.contains(tg) || (lg && lg.contains(tg))) return;
        panel.hidden = true;
      });
      document.addEventListener('keydown', function (ev) {
        if (ev && ev.key === 'Escape') { var pl = document.getElementById('mv-panel'); if (pl) pl.hidden = true; }
      });
    }
    var filt = document.getElementById('mv-filter');
    if (filt && !filt.dataset.wired) {
      filt.dataset.wired = '1';
      filt.addEventListener('input', function () {
        var q = (filt.value || '').toLowerCase();
        var list = document.getElementById('mv-list');
        if (!list) return;
        var dets = list.querySelectorAll('details');
        dets.forEach(function (det) {
          var any = false;
          det.querySelectorAll('.mv-relay').forEach(function (row) {
            var show = !q || row.textContent.toLowerCase().indexOf(q) !== -1;
            row.style.display = show ? '' : 'none';
            if (show) { any = true; }
          });
          det.style.display = any ? '' : 'none';
          if (q && any) { det.open = true; }
        });
      });
    }
    var ptg = document.getElementById('mv-panel-toggle');
    if (ptg && !ptg.dataset.wired) {
      ptg.dataset.wired = '1';
      ptg.addEventListener('change', function () {
        var hidden = document.getElementById('mullvad-toggle');
        if (!hidden) return;
        var wantOn = ptg.checked;
        var isOn = false;
        try { isOn = mvEnabled(); } catch (e) {}
        if (wantOn !== isOn) { hidden.click(); }
      });
    }
    mvSyncPanelLine();
  }
  mvLoadRelays();
  try {
    var exb = document.getElementById('mv-exit');
    if (exb) { exb.style.cursor = 'pointer'; exb.title = 'Click to re-check live exit'; exb.addEventListener('click', mvCheckExit); }
  } catch (e) {}
  setTimeout(mvCheckExit, 5000);
  mvInitPanel();
  document.getElementById('new-tab').addEventListener('click', () => newTab(HOME));

  const suggestBox = document.getElementById('suggest');
  let suggestItems = [];
  let suggestHi = -1;
  let suggestTimer = null;
  const GLOBE_SVG = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14 0 18M12 3c-3 3.5-3 14 0 18"/></svg>';
  const FIND_SVG = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><line x1="16" y1="16" x2="21" y2="21"/></svg>';
  function readHistory() {
    try {
      const h = JSON.parse(localStorage.getItem('niche-history') || '[]');
      return Array.isArray(h) ? h : [];
    } catch (e) { return []; }
  }
  function recordHistory(title, url) {
    try {
      if (!url || !/^https?:\/\//i.test(url)) return;
      let h = readHistory().filter((x) => x && x.u !== url);
      h.unshift({ t: String(title || url).slice(0, 80), u: url });
      localStorage.setItem('niche-history', JSON.stringify(h.slice(0, 50)));
    } catch (e) {}
  }
  function closeSuggest() {
    suggestItems = [];
    suggestHi = -1;
    if (suggestBox) {
      suggestBox.innerHTML = '';
      suggestBox.style.display = 'none';
    }
  }
  function localMatches(q) {
    const out = [];
    const low = q.toLowerCase();
    try {
      tabs.forEach((t) => {
        if (t.id === activeId) return;
        const label = tabLabel(t);
        const url = t.lastUrl || '';
        if ((label + ' ' + url).toLowerCase().includes(low)) {
          out.push({ kind: 'tab', title: label, sub: displayUrl(url), tabId: t.id, fav: t.favicon || null });
        }
      });
    } catch (e) {}
    try {
      readHistory().forEach((h) => {
        if (!h || !h.u) return;
        if ((h.t + ' ' + h.u).toLowerCase().includes(low)) {
          if (!out.some((o) => o.sub === h.u)) out.push({ kind: 'hist', title: h.t, sub: h.u, fav: null });
        }
      });
    } catch (e) {}
    return out.slice(0, 4);
  }
  function renderSuggest() {
    if (!suggestBox) return;
    suggestBox.innerHTML = '';
    if (!suggestItems.length) {
      suggestBox.style.display = 'none';
      return;
    }
    suggestItems.slice(0, 8).forEach((it, i) => {
      const row = document.createElement('div');
      row.className = 'suggest-row' + (i === suggestHi ? ' hi' : '');
      if (it.fav) {
        const im = document.createElement('img');
        im.src = it.fav;
        im.onerror = () => { im.outerHTML = GLOBE_SVG; };
        row.appendChild(im);
      } else {
        const sp = document.createElement('span');
        sp.className = 'suggest-ic';
        sp.innerHTML = it.kind === 'search' ? FIND_SVG : GLOBE_SVG;
        row.appendChild(sp);
      }
      const t = document.createElement('span');
      t.className = 'suggest-t';
      t.textContent = it.title;
      row.appendChild(t);
      if (it.sub && it.sub !== it.title) {
        const u = document.createElement('span');
        u.className = 'suggest-u';
        u.textContent = it.sub;
        row.appendChild(u);
      }
      row.addEventListener('mousedown', (e) => {
        e.preventDefault();
        pickSuggest(it);
      });
      suggestBox.appendChild(row);
    });
    suggestBox.style.display = 'block';
  }
  function pickSuggest(it) {
    if (!it) return;
    if (it.kind === 'tab') {
      closeSuggest();
      activate(it.tabId);
      return;
    }
    input.value = it.kind === 'search' ? it.title : it.sub;
    closeSuggest();
    navigate(input.value);
  }
  input.addEventListener('input', () => {
    try { clearTimeout(suggestTimer); } catch (e) {}
    const q = input.value.trim();
    if (!q) { closeSuggest(); return; }
    suggestItems = localMatches(q);
    suggestHi = -1;
    renderSuggest();
    if (/\.[a-z]{2,}/i.test(q) && !/\s/.test(q)) return;
    suggestTimer = setTimeout(async () => {
      if (input.value.trim() !== q) return;
      try {
        let list = [];
        try {
          const r0 = await fetch('/suggest?q=' + encodeURIComponent(q));
          const d0 = await r0.json();
          if (Array.isArray(d0.list)) list = d0.list.filter((x) => typeof x === 'string');
        } catch (e0) {}
        const suggestRoute = (__sjReady && typeof __sj.encodeUrl === 'function')
          ? __sj.encodeUrl('https://ac.duckduckgo.com/ac/?q=' + encodeURIComponent(q) + '&type=list')
          : null;
        if (!list.length && suggestRoute) {
          const r = await fetch(suggestRoute);
          const d = await r.json();
          if (Array.isArray(d) && Array.isArray(d[1])) list = d[1].filter((x) => typeof x === 'string');
        }
        if (input.value.trim() !== q) return;
        list.forEach((text) => {
          if (suggestItems.length >= 8) return;
          if (!suggestItems.some((o) => o.title === text)) {
            suggestItems.push({ kind: 'search', title: text, sub: '', fav: null });
          }
        });
        renderSuggest();
      } catch (e) {}
    }, 180);
  });
  input.addEventListener('keydown', (e) => {
    if (suggestBox && suggestBox.style.display === 'block' && suggestItems.length) {
      const n = Math.min(suggestItems.length, 8);
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        suggestHi = e.key === 'ArrowDown' ? (suggestHi + 1) % n : (suggestHi - 1 + n) % n;
        renderSuggest();
        return;
      }
      if (e.key === 'Enter' && suggestHi >= 0 && suggestItems[suggestHi]) {
        e.preventDefault();
        pickSuggest(suggestItems[suggestHi]);
        return;
      }
      if (e.key === 'Escape') { closeSuggest(); return; }
    }
    if (e.key === 'Enter' && input.value.trim()) { closeSuggest(); navigate(input.value); }
  });
  input.addEventListener('blur', () => { setTimeout(closeSuggest, 120); });

  input.addEventListener('mousedown', (e) => {
    if (document.activeElement === input) return;
    e.preventDefault();
    input.focus();
    input.select();
  });
  input.addEventListener('focus', () => {
    if (input.selectionStart === input.selectionEnd) input.select();
  });


  // Keep document.title + the tab strip in sync with the proxied page's <title>,
  // including titles that change later via JS (SPA route changes, etc).
  setInterval(function () {
    const tab = activeTab();
    if (!tab || !tab.frame) return;
    if (tab.route && NICHE_ROUTES[tab.route]) return;
    let doc = null;
    try { doc = tab.frame.contentWindow.document; } catch (e) { return; }
    if (!doc) return;
    if (tab.navDoc && doc === tab.navDoc) return; // old page still on screen
    tab.navDoc = null;
    tab.lastDoc = doc;
    const dt = String(doc.title || '').trim();
    if (!dt || dt === tab.title) return;
    tab.title = dt;
    renderTabs();
    if (tab.id === activeId) applyPageTitle();
  }, 1000);

  var bootRoute = null;
  try { bootRoute = nicheRouteKey(String(location.hash || '').replace(/^#\/?/, '')); } catch (eB) {}
  var bootUrl = null;
  try { bootUrl = new URLSearchParams(location.search).get("u"); } catch (eU) {}
  if (bootUrl) {
    newTab(HOME);
    navigate(bootUrl);
    try { history.replaceState(null, "", location.pathname); } catch (eH) {}
  } else if (bootRoute) openInNewTab(bootRoute);
  else newTab(HOME);
  if (stompMode()) initStomp(); else initScramjet();
})();
