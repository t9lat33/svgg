(function () {

  const STORAGE_KEY = 'niche-dark';
  const THEME_KEY = 'niche-theme';
  const AUTH_KEY = 'niche-theme-2';
  const WALL_KEY = 'niche-wallpaper';
  function getWallpaper() {
    try {
      const v = localStorage.getItem(WALL_KEY);
      if (typeof v === 'string' && v.indexOf('data:image/') === 0) return v;
    } catch (e) {}
    return null;
  }
  function applyWallpaper() {
    try {
      const w = getWallpaper();
      const root = document.documentElement;
      try {
        if (w) root.classList.add('has-wallpaper');
        else root.classList.remove('has-wallpaper');
      } catch (e2) {}
      if (!root) return;
      if (w) {
        root.style.backgroundImage = 'url("' + w + '")';
        root.style.backgroundSize = 'cover';
        root.style.backgroundPosition = 'center';
        root.style.backgroundAttachment = 'fixed';
        root.style.backgroundRepeat = 'no-repeat';
      } else {
        root.style.backgroundImage = '';
        root.style.backgroundSize = '';
        root.style.backgroundPosition = '';
        root.style.backgroundAttachment = '';
        root.style.backgroundRepeat = '';
      }
    } catch (e) {}
  }
  function setWallpaper(dataUrl) {
    try {
      if (dataUrl) localStorage.setItem(WALL_KEY, dataUrl);
      else localStorage.removeItem(WALL_KEY);
    } catch (e) {}
    applyWallpaper();
  }
  const THEMES = {
    dark:      { ACCENT: '#ffffff', CARD_BG: '#111111', BORDER: '#2b2b2b', BG: '#000000', TEXT: '#ffffff', NAV_BTN: '#161616', STAR: '255,255,255', ICON: '#ffffff', ONACC: '#000000', HOV: '#1f1f1f' },
    halloween: { ACCENT: '#d99a5f', CARD_BG: '#120c07', BORDER: '#2e2114', BG: '#0a0705', TEXT: '#f2dfc2', NAV_BTN: '#1c130b', STAR: '217,154,95', ICON: '#ffffff', ONACC: '#0a0a0a', HOV: '#2a2a2a' },
    red:       { ACCENT: '#d67f6d', CARD_BG: '#150c0a', BORDER: '#332019', BG: '#0d0807', TEXT: '#f3e2d8', NAV_BTN: '#211210', STAR: '214,127,109', ICON: '#ffffff', ONACC: '#0a0a0a', HOV: '#2a2a2a' },
    green:     { ACCENT: '#a3b18a', CARD_BG: '#0c110b', BORDER: '#232b20', BG: '#070a07', TEXT: '#e3e8d8', NAV_BTN: '#151a13', STAR: '163,177,138', ICON: '#ffffff', ONACC: '#0a0a0a', HOV: '#2a2a2a' },
    white:     { ACCENT: '#2f5d8a', CARD_BG: '#ffffff', BORDER: '#e3ddd0', BG: '#f4f1ea', TEXT: '#211d16', NAV_BTN: '#ebe6da', STAR: '120,110,95', ICON: '#211d16', ONACC: '#ffffff', HOV: '#e7e1d3' },
    ocean:     { ACCENT: '#5aa9e6', CARD_BG: '#0a1218', BORDER: '#1e3a4d', BG: '#060b10', TEXT: '#d8ecf5', NAV_BTN: '#10202c', STAR: '140,190,220', ICON: '#ffffff', ONACC: '#06121a', HOV: '#1a2f3d' },
    sunset:    { ACCENT: '#d99a72', CARD_BG: '#271a19', BORDER: '#7f5a4a', BG: '#17100e', TEXT: '#f5e6d8', NAV_BTN: '#332220', STAR: '217,154,114', ICON: '#d99a72', ONACC: '#1a0e09', HOV: '#432c27' },
    aero:      { ACCENT: '#22b8ea', CARD_BG: '#f2fbff', BORDER: '#a9dcf0', BG: '#d9f2fb', TEXT: '#0b3a4a', NAV_BTN: '#d3eefb', STAR: '80,180,220', ICON: '#0b6d8c', ONACC: '#01212b', HOV: '#bfe6f7' },
    christmas: { ACCENT: '#e63946', CARD_BG: '#101a14', BORDER: '#26492f', BG: '#060d09', TEXT: '#eef5ee', NAV_BTN: '#16241b', STAR: '230,57,70', ICON: '#ffffff', ONACC: '#ffffff', HOV: '#1e3326' },
  };
  let ACCENT  = '#ffffff';
  let CARD_BG = '#111111';
  let BORDER  = '#2b2b2b';
  let BG      = '#000000';
  let TEXT    = '#ffffff';
  let NAV_BTN = '#161616';
  let STAR = '255,255,255';
  let ICON = '#ffffff';
  let ONACC = '#0a0a0a';
  let HOV = '#2a2a2a';

  let canvas, ctx, stars = [], raf;

  function buildCanvas() {
    var __ex = document.getElementById('niche-stars');
    if (__ex) { canvas = __ex; ctx = canvas.getContext('2d'); resizeCanvas(); return; }
    canvas = document.createElement('canvas');
    canvas.id = 'niche-stars';
    canvas.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:0;';
    document.body.prepend(canvas);
    ctx = canvas.getContext('2d');
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
  }

  function resizeCanvas() {
    if (!canvas) return;
    canvas.width  = window.innerWidth;
    canvas.height = window.innerHeight;
  }

  function initStars() {
    if (!canvas) return;
    stars = Array.from({ length: 70 }, () => ({
      x:  Math.random() * canvas.width,
      y:  Math.random() * canvas.height,
      r:  Math.random() * 1.4 + 0.3,
      a:  Math.random(),
      da: (Math.random() * 0.007 + 0.002) * (Math.random() > .5 ? 1 : -1)
    }));
  }

  function tickStars() {
    if (!ctx) return;
    if (document.hidden) {
      raf = requestAnimationFrame(tickStars);
      return;
    }
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    stars.forEach(s => {
      s.a += s.da;
      if (s.a >= 1 || s.a <= 0.05) s.da *= -1;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${STAR},${s.a})`;
      ctx.fill();
    });
    raf = requestAnimationFrame(tickStars);
  }

  function startStars() {
    if (document.documentElement.hasAttribute('data-dotgrid')) { stopStars(); return; }
    buildCanvas();
    resizeCanvas();
    initStars();
    cancelAnimationFrame(raf);
    tickStars();
  }

  function stopStars() {
    cancelAnimationFrame(raf);
    if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
    const el = document.getElementById('niche-stars');
    if (el) el.remove();
    canvas = null; ctx = null;
  }

  function injectCSS() {
    if (document.getElementById('niche-dark-style')) return;
    const s = document.createElement('style');
    s.id = 'niche-dark-style';
    s.textContent = `
      html, body {
        background-color: ${BG} !important;
      }
      html {
        height: 100%;
      }
      body {
        min-height: 100vh;
      }
      html.has-wallpaper #settings-shell {
        background: transparent !important;
        background-color: transparent !important;
      }
      html.has-wallpaper body {
        background-color: transparent !important;
      }
      html.has-wallpaper [class*="rounded-2xl"] {
        background-color: color-mix(in srgb, ${CARD_BG} 62%, transparent) !important;
      }
      html.has-wallpaper p, html.has-wallpaper span, html.has-wallpaper h1,
      html.has-wallpaper h2, html.has-wallpaper h3, html.has-wallpaper div {
        text-shadow: 0 1px 4px rgba(0,0,0,.55);
      }
      html.has-wallpaper input, html.has-wallpaper textarea,
      html.has-wallpaper button {
        text-shadow: none;
      }
      html[data-niche-theme="ocean"] .sidebar-title,
      html[data-niche-theme="ocean"] h1.hop {
        color: #2b6cb0 !important;
      }
      :root {
        --niche-accent: ${ACCENT};
        --niche-onacc: ${ONACC};
        --niche-text: ${TEXT};
        --niche-card: ${CARD_BG};
        --niche-border: ${BORDER};
        --niche-bg: ${BG};
      }

      [style*="background-color: rgb(132"],
      [style*="background-color:#84"],
      [style*="background-color: #84"],
      [style*="menuBackground"],
      [style*="gameBackground"] {
        background-color: ${BG} !important;
      }

      #niche, #niche > * {
        background-color: ${CARD_BG} !important;
      }

      [class*="bg-blue"]     { background-color: ${CARD_BG} !important; }
      [class*="border-blue"] { border-color: ${BORDER} !important; }
      [class*="text-blue"]   { color: ${ACCENT} !important; }

      h1, h2, h3, h4, h5, h6 { color: ${TEXT} !important; }
      p:not(.niche-sys)       { color: ${TEXT} !important; }
      span:not(.niche-sys)    { color: ${TEXT} !important; }
      label, a                { color: ${TEXT} !important; }

      button[class*="bg-blue"]              { background-color: ${NAV_BTN} !important; }
      button[class*="hover:bg-blue"]:hover  { background-color: ${HOV} !important; }

      svg { color: ${ICON} !important; stroke: ${ICON} !important; }
      svg[stroke]:not([stroke="none"]), svg [stroke]:not([stroke="none"]),
      svg path:not([stroke="none"]), svg line:not([stroke="none"]),
      svg rect:not([stroke="none"]), svg circle:not([stroke="none"]) { stroke: ${ICON} !important; }
      svg[fill]:not([fill="none"]), svg [fill]:not([fill="none"]) { fill: ${ICON} !important; }

      .nav-btn::after {
        background:    ${CARD_BG} !important;
        border-color:  ${BORDER}  !important;
        color:         ${TEXT}    !important;
      }

      input {
        background-color: ${CARD_BG} !important;
        border-color:     ${BORDER}  !important;
        color:            ${TEXT}    !important;
      }
      input::placeholder { color: #737373 !important; }
      input:focus {
        border-color: ${ACCENT} !important;
        box-shadow: 0 0 0 2px rgba(255,255,255,.15) !important;
        outline: none !important;
      }

      div[onclick] {
        background-color: ${CARD_BG} !important;
        border-color:     ${BORDER}  !important;
      }

      [class*="rounded-2xl"] {
        background-color: ${CARD_BG} !important;
        border-color:     ${BORDER}  !important;
      }

      iframe {
        background:   ${BG} !important;
        color-scheme: dark;
      }

      #theme-btn, div.fixed.bottom-3.left-3 {
        background-color: ${CARD_BG} !important;
        border-color:     ${BORDER}  !important;
      }

      #niche-overlay { background: rgba(0,0,0,.85) !important; }

      #niche-modal {
        background:   ${CARD_BG} !important;
        border-color: ${BORDER}  !important;
      }

      #niche-modal-title    { color: ${TEXT}   !important; }
      #niche-modal-meta     { color: ${ACCENT} !important; }
      #niche-modal-overview { color: ${TEXT}   !important; }
      #niche-modal-poster   { border-color: ${BORDER} !important; }

      #niche-modal-close {
        background:   rgba(255,255,255,.08) !important;
        border-color: rgba(255,255,255,.15) !important;
        color:        ${ACCENT} !important;
      }
      #niche-modal-close:hover { background: rgba(255,255,255,.18) !important; }

      .niche-sel {
        background:   ${CARD_BG} !important;
        border-color: ${BORDER}  !important;
        color:        ${TEXT}    !important;
      }
      .niche-sel option { background: ${CARD_BG} !important; color: ${TEXT} !important; }

      #niche-watch-btn {
        background: ${ACCENT} !important;
        color: ${ONACC} !important;
      }
      #niche-watch-btn:hover { filter: brightness(1.12); }

      #niche-season-loading { color: ${ACCENT} !important; }

      /* player bar */
      #niche-player-bar { background: linear-gradient(180deg,rgba(0,0,0,.95) 0%,transparent 100%) !important; }
      #niche-player-back {
        background:   rgba(255,255,255,.1) !important;
        border-color: rgba(255,255,255,.2) !important;
        color: #fff !important;
      }
      #niche-player-title { color: #fff !important; }
      #niche-player-sub   { color: rgba(255,255,255,.6) !important; }

      /* niche card rows */
      .niche-card {
        background:   ${CARD_BG} !important;
        border-color: ${BORDER}  !important;
      }
      .niche-card:hover { background: ${NAV_BTN} !important; }
      .niche-card p     { color: ${TEXT} !important; }

      /* lumin game browser (n1chtesting2) — kill the blue */
      .lumi-wrapper { background: ${BG} !important; color: ${TEXT} !important; }
      .lumi-search, .lumi-source-select {
        background: ${CARD_BG} !important;
        border-color: ${BORDER} !important;
        color: ${TEXT} !important;
      }
      .lumi-btn, .lumi-random-btn {
        background: ${NAV_BTN} !important;
        color: ${TEXT} !important;
      }
      .lumi-btn:hover, .lumi-random-btn:hover { background: ${BORDER} !important; }
      .lumi-game-card { background: ${CARD_BG} !important; border-color: ${BORDER} !important; }
      .lumi-page-btn {
        background: ${NAV_BTN} !important;
        color: ${TEXT} !important;
        border-color: ${BORDER} !important;
      }
      .lumi-page-btn.active {
        background: ${ACCENT} !important;
        color: ${ONACC} !important;
        border-color: ${ACCENT} !important;
      }
      .lumi-game-view { background: ${BG} !important; border-color: ${BORDER} !important; }
      .lumi-back-btn, .lumi-download-btn, .lumi-aboutblank-btn, .lumi-fullscreen-btn {
        background: ${NAV_BTN} !important;
        color: ${TEXT} !important;
      }
      .lumi-back-btn:hover, .lumi-download-btn:hover, .lumi-aboutblank-btn:hover, .lumi-fullscreen-btn:hover {
        background: ${BORDER} !important;
      }
    `;
    document.head.appendChild(s);
  }

  function removeCSS() {
    const el = document.getElementById('niche-dark-style');
    if (el) el.remove();
  }

  function patchLumi() {
    if (!document.getElementById('niche')) return;
    const observer = new MutationObserver(() => {
      document.querySelectorAll('#niche, #niche *').forEach(el => {
        const bg = el.style.backgroundColor;
        if (bg && (bg.includes('132') || bg.includes('84BF') || bg.includes('4A9B'))) {
          el.style.backgroundColor = CARD_BG;
        }
        const bc = el.style.borderColor;
        if (bc && (bc.includes('4A9B') || bc.includes('84BF'))) {
          el.style.borderColor = BORDER;
        }
        const col = el.style.color;
        if (col && col.includes('216,201,178')) {
          el.style.color = TEXT;
        }
      });
    });
    observer.observe(document.getElementById('niche'), { childList: true, subtree: true, attributes: true, attributeFilter: ['style'] });
  }

  function markSysElements() {
    document.querySelectorAll('p.fixed').forEach(el => el.classList.add('niche-sys'));
  }

  function postToFrame(f, dark, name) {
    try { f.contentWindow.postMessage({ nicheTheme: dark ? 'dark' : 'ocean', nicheThemeName: name || (dark ? 'dark' : 'ocean') }, '*'); }
    catch (_) {}
  }

  function notifyIframes(dark, name) {
    document.querySelectorAll('iframe').forEach(f => postToFrame(f, dark, name));
  }

  function watchIframes() {
    document.querySelectorAll('iframe').forEach(f => {
      f.removeEventListener('load', f._nicheLoad);
      f._nicheLoad = () => {
        const nm = getTheme();
        postToFrame(f, nm !== 'light', nm);
      };
      f.addEventListener('load', f._nicheLoad);
    });
  }

  function hookChangePage() {
    const orig = window.changePage;
    window.changePage = function (page) {
      if (orig) orig(page);
      setTimeout(watchIframes, 50);
    };
  }

  function getTheme() {
    try {
      const v2 = localStorage.getItem(AUTH_KEY);
      if (v2 === 'light') return 'ocean';
      if (v2 && THEMES[v2]) return v2;
      const v = localStorage.getItem(THEME_KEY);
      if (v === 'light') return 'ocean';
      if (THEMES[v]) return v;
      if (localStorage.getItem(STORAGE_KEY) === '0') return 'ocean';
    } catch (e) {}
    return 'dark';
  }
  function setTheme(name) {
    if (!THEMES[name]) name = 'dark';
    try {
      localStorage.setItem(AUTH_KEY, name);
      localStorage.setItem(THEME_KEY, name);
      localStorage.setItem(STORAGE_KEY, '1');
    } catch (e) {}
    applyTheme(name);
  }
  function applyTheme(name) {
    if (!THEMES[name]) name = 'dark';
    try { document.documentElement.dataset.nicheTheme = name; } catch (e) {}
    const P = THEMES[name];
    ACCENT = P.ACCENT; CARD_BG = P.CARD_BG; BORDER = P.BORDER;
    BG = P.BG; TEXT = P.TEXT; NAV_BTN = P.NAV_BTN; STAR = P.STAR;
    ICON = P.ICON; ONACC = P.ONACC; HOV = P.HOV;
    removeCSS();
    injectCSS();
    applyWallpaper();
    startStars();
    markSysElements();
    notifyIframes(true, name);
    watchIframes();
    patchLumi();
  }
  function applyDark() { applyTheme('dark'); }
  function applyLight() { applyTheme('ocean'); }

  window.nicheToggleTheme = function () {
    const cur = getTheme();
    if (cur === 'ocean') {
      let back = 'dark';
      try { back = localStorage.getItem('niche-theme-dark') || 'dark'; } catch (e) {}
      setTheme(THEMES[back] ? back : 'dark');
    } else {
      try { localStorage.setItem('niche-theme-dark', cur); } catch (e) {}
      setTheme('ocean');
    }
  };
  window.nicheSetTheme = function (name) { setTheme(name); };
  window.nicheGetTheme = function () { return getTheme(); };
  window.nicheSetWallpaper = function (d) { setWallpaper(d); };
  window.nicheGetWallpaper = function () { return getWallpaper(); };
  window.nicheClearWallpaper = function () { setWallpaper(null); };

  window.addEventListener('message', e => {
    if (!e.data || !e.data.nicheTheme) return;
    const named = e.data.nicheThemeName;
    if (named && THEMES[named]) { applyTheme(named); return; }
    applyTheme(e.data.nicheTheme === 'dark' ? 'dark' : 'ocean');
  });

  window.addEventListener('storage', e => {
    if (e.key === WALL_KEY) { applyWallpaper(); return; }
    if (e.key === AUTH_KEY) { applyTheme(getTheme()); return; }
    if (e.key === THEME_KEY) {
      try { if (localStorage.getItem(AUTH_KEY)) { applyTheme(getTheme()); return; } } catch (e3) {}
      applyTheme(e.newValue); return;
    }
    if (e.key !== STORAGE_KEY) return;
    try { if (localStorage.getItem(AUTH_KEY)) return; } catch (e2) {}
    e.newValue === '1' ? applyDark() : applyLight();
  });

  function init() {
    markSysElements();
    watchIframes();
    hookChangePage();
    applyTheme(getTheme());
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();

(function () {
  if (document.getElementById('niche-extra-themes')) return;
  var s = document.createElement('style');
  s.id = 'niche-extra-themes';
  s.textContent = `
html[data-niche-theme="sunset"]:not(.has-wallpaper),
html[data-niche-theme="sunset"]:not(.has-wallpaper) body{background:linear-gradient(135deg,#17100e 0%,#2e1d1a 30%,#6a3a30 60%,#b06a4e 85%,#e3b184 100%) fixed !important;}
html[data-niche-theme="sunset"] h1.hop,html[data-niche-theme="sunset"] .agbalumo{background:linear-gradient(90deg,#d98a6a 0%,#e3b184 50%,#f0d2a8 100%);-webkit-background-clip:text !important;background-clip:text !important;-webkit-text-fill-color:transparent !important;color:transparent !important;}
html[data-niche-theme="aero"]:not(.has-wallpaper),
html[data-niche-theme="aero"]:not(.has-wallpaper) body{background:radial-gradient(120% 55% at 50% -12%,rgba(255,255,255,.98),rgba(255,255,255,0) 60%),radial-gradient(100% 45% at 50% 106%,rgba(108,196,84,.9),rgba(108,196,84,0) 72%),linear-gradient(180deg,#7ccff2 0%,#b8e6fb 32%,#e9faff 56%,#c6ecf1 76%,#9ad9a4 100%) !important;background-attachment:fixed,scroll,scroll !important;}
html[data-niche-theme="aero"] h1.hop,html[data-niche-theme="aero"] .agbalumo{background:linear-gradient(180deg,#ffffff 0%,#7fe3ff 42%,#0b9fd4 100%);-webkit-background-clip:text !important;background-clip:text !important;-webkit-text-fill-color:transparent !important;color:transparent !important;filter:drop-shadow(0 1px 1px rgba(9,74,101,.35));}
html[data-niche-theme="aero"] [class*="rounded-2xl"],html[data-niche-theme="aero"] .card,html[data-niche-theme="aero"] #niche-modal{box-shadow:inset 0 1px 0 rgba(255,255,255,.95),0 10px 26px rgba(14,86,120,.16) !important;}
html[data-niche-theme="aero"] button[class*="bg-blue"],html[data-niche-theme="aero"] .pill,html[data-niche-theme="aero"] .btn{background-image:linear-gradient(180deg,rgba(255,255,255,.85) 0%,rgba(255,255,255,0) 52%) !important;}
html[data-niche-theme="aero"] #sroot .card{background:rgba(255,255,255,.55) !important;backdrop-filter:blur(6px) saturate(1.1);}
html[data-niche-theme="christmas"]:not(.has-wallpaper),
html[data-niche-theme="christmas"]:not(.has-wallpaper) body{background:radial-gradient(120% 60% at 50% -10%,rgba(230,57,70,.30),rgba(230,57,70,0) 62%),radial-gradient(95% 55% at 50% 112%,rgba(38,160,90,.40),rgba(38,160,90,0) 72%),linear-gradient(165deg,#050b08 0%,#08160f 38%,#0b2016 68%,#12301f 100%) !important;background-attachment:fixed,scroll,scroll !important;}
html[data-niche-theme="christmas"] h1.hop,html[data-niche-theme="christmas"] .agbalumo{background:none !important;-webkit-background-clip:border-box !important;background-clip:border-box !important;-webkit-text-fill-color:#e63946 !important;color:#e63946 !important;}
html[data-niche-theme="christmas"] [class*="rounded-2xl"],html[data-niche-theme="christmas"] .card,html[data-niche-theme="christmas"] #niche-modal{box-shadow:inset 0 0 0 1px rgba(230,57,70,.28),0 12px 30px rgba(0,0,0,.55) !important;}
html[data-niche-theme="christmas"] button[class*="bg-blue"],html[data-niche-theme="christmas"] .pill,html[data-niche-theme="christmas"] .btn{background-image:linear-gradient(180deg,rgba(255,255,255,.10) 0%,rgba(255,255,255,0) 55%) !important;}
html[data-niche-theme="christmas"] #sroot .card{background:rgba(16,26,20,.62) !important;}
html[data-niche-theme="christmas"] #sroot .pill.on{box-shadow:inset 0 0 0 1px rgba(46,158,91,.55),0 0 18px rgba(230,57,70,.35) !important;}
html[data-niche-theme="christmas"] #niche-watch-btn{box-shadow:0 0 16px rgba(230,57,70,.45) !important;}
`;
  document.head.appendChild(s);
})();