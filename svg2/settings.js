(function () {
  var THEMES = [
    { id: 'dark', name: 'Dark', dots: ['#000000', '#111111', '#ffffff'] },
    { id: 'halloween', name: 'Ember', dots: ['#0a0705', '#120c07', '#d99a5f'] },
    { id: 'red', name: 'Crimson', dots: ['#0d0807', '#150c0a', '#d67f6d'] },
    { id: 'green', name: 'Moss', dots: ['#070a07', '#0c110b', '#a3b18a'] },
    { id: 'white', name: 'White', dots: ['#f4f1ea', '#ffffff', '#2f5d8a'] },
    { id: 'ocean', name: 'Ocean Blue', dots: ['#060b10', '#0a1218', '#5aa9e6'] },
    { id: 'sunset', name: 'Sunset', dots: ['#b06a4e', '#e3b184', '#f0d2a8'] },
    { id: 'aero', name: 'Frutiger Aero', dots: ['#7ccff2', '#22b8ea', '#9ad9a4'] },
    { id: 'christmas', name: 'Christmas', dots: ['#e63946', '#101a14', '#2fa45f'] }
  ];
  var CLOAKS = [
    { id: 'classroom', name: 'Google Classroom', title: 'Home - Classroom', icon: 'https://www.gstatic.com/classroom/ic_product_classroom_32.png' },
    { id: 'docs', name: 'Google Docs', title: 'Google Docs', icon: 'https://docs.google.com/favicon.ico' },
    { id: 'drive', name: 'Google Drive', title: 'Home - Google Drive', icon: 'https://drive.google.com/favicon.ico' }
  ];
  var ENGINES = [
    { id: 'scramjet', name: 'Scramjet' },
    { id: 'stomp', name: 'STOMP (powerMouse)' }
  ];
  var TRANSPORTS = [
    { id: 'epoxy', name: 'Epoxy' },
    { id: 'baremux', name: 'BareMux (libcurl)' }
  ];

  function currentEngine() {
    try { return localStorage.getItem('niche-engine') === 'stomp' ? 'stomp' : 'scramjet'; }
    catch (e) { return 'scramjet'; }
  }

  function renderEngines() {
    var box = document.getElementById('engine-list');
    if (!box) return;
    var cur = currentEngine();
    box.innerHTML = '';
    ENGINES.forEach(function (en) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'pill' + (en.id === cur ? ' on' : '');
      var t = document.createElement('span');
      t.textContent = en.name;
      b.appendChild(t);
      b.addEventListener('click', function () {
        try { localStorage.setItem('niche-engine', en.id); } catch (e) {}
        renderEngines();
      });
      box.appendChild(b);
    });
  }

  function currentTransport() {
    try { return localStorage.getItem('niche-transport') === 'baremux' ? 'baremux' : 'epoxy'; }
    catch (e) { return 'epoxy'; }
  }

  function proxyGamesOn() {
    try { return localStorage.getItem('niche-proxy-games') !== '0'; } catch (e) { return true; }
  }

  function setProxyGames(on) {
    try {
      if (on) localStorage.setItem('niche-proxy-games', '1');
      else localStorage.setItem('niche-proxy-games', '0');
    } catch (e) {}
  }

  function renderProxyGames() {
    var st = document.getElementById('proxy-games-status');
    var btn = document.getElementById('proxy-games-toggle');
    if (!st || !btn) return;
    var on = proxyGamesOn();
    st.textContent = on
      ? 'On — Lumin and CKV games load through the proxy.'
      : 'Off — Lumin and CKV games load directly.';
    btn.textContent = on ? 'Disable' : 'Enable';
    btn.className = 'btn' + (on ? ' ghost' : '');
  }

  function renderTransports() {
    var box = document.getElementById('transport-list');
    if (!box) return;
    var cur = currentTransport();
    box.innerHTML = '';
    TRANSPORTS.forEach(function (tr) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'pill' + (tr.id === cur ? ' on' : '');
      var t = document.createElement('span');
      t.textContent = tr.name;
      b.appendChild(t);
      b.addEventListener('click', function () {
        try { localStorage.setItem('niche-transport', tr.id); } catch (e) {}
        renderTransports();
      });
      box.appendChild(b);
    });
  }

  function current() {
    try {
      if (typeof window.nicheGetTheme === 'function') return window.nicheGetTheme();
      return localStorage.getItem('niche-theme') || 'dark';
    } catch (e) { return 'dark'; }
  }

  function syncPresetTheme(id) {
    try {
      var cur = localStorage.getItem('theme');
      if (id === 'christmas') {
        if (cur && cur !== 'christmas') localStorage.setItem('theme-before-christmas', cur);
        localStorage.setItem('theme', 'christmas');
      } else if (cur === 'christmas') {
        var back = localStorage.getItem('theme-before-christmas');
        if (back) localStorage.setItem('theme', back);
        else localStorage.removeItem('theme');
        localStorage.removeItem('theme-before-christmas');
      }
    } catch (e) {}
  }

  function pick(id) {
    try {
      syncPresetTheme(id);
      if (typeof window.nicheSetTheme === 'function') window.nicheSetTheme(id);
      else {
        localStorage.setItem('niche-theme', id);
        localStorage.setItem('niche-dark', '1');
        location.reload();
      }
    } catch (e) {}
    renderThemes();
  }

  function renderThemes() {
    var cur = current();
    var pill = document.getElementById('settings-current');
    if (pill) pill.textContent = cur;
    var box = document.getElementById('theme-list');
    if (!box) return;
    box.innerHTML = '';
    THEMES.forEach(function (th) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'pill' + (th.id === cur ? ' on' : '');
      th.dots.forEach(function (c) {
        var d = document.createElement('span');
        d.className = 'dot';
        d.style.background = c;
        b.appendChild(d);
      });
      var t = document.createElement('span');
      t.textContent = th.name;
      b.appendChild(t);
      b.addEventListener('click', function () { pick(th.id); });
      box.appendChild(b);
    });
  }

  function getCloak() {
    try {
      var v = JSON.parse(localStorage.getItem('niche-cloak') || 'null');
      if (v && typeof v === 'object') return v;
    } catch (e) {}
    return null;
  }

  function applyCloak(c) {
    if (c && c.title) document.title = c.title;
    var link = document.querySelector('link[rel="icon"]');
    if (c && c.icon) {
      if (!link) {
        link = document.createElement('link');
        link.rel = 'icon';
        document.head.appendChild(link);
      }
      link.href = c.icon;
    } else if (link) link.removeAttribute('href');
  }

  function saveCloak(c) {
    try {
      if (c) localStorage.setItem('niche-cloak', JSON.stringify(c));
      else localStorage.removeItem('niche-cloak');
    } catch (e) {}
    applyCloak(c);
    renderCloaks();
  }

  function renderCloaks() {
    var cur = getCloak();
    var box = document.getElementById('cloak-list');
    if (!box) return;
    box.innerHTML = '';
    CLOAKS.forEach(function (cl) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'pill' + (cur && cur.id === cl.id ? ' on' : '');
      if (cl.icon) {
        var im = document.createElement('img');
        im.className = 'dot';
        im.src = cl.icon;
        im.alt = '';
        b.appendChild(im);
      } else {
        var dot = document.createElement('span');
        dot.className = 'dot';
        dot.style.background = '#7585f5';
        b.appendChild(dot);
      }
      var t = document.createElement('span');
      t.textContent = cl.name;
      b.appendChild(t);
      b.addEventListener('click', function () {
        saveCloak({ id: cl.id, title: cl.title, icon: cl.icon });
      });
      box.appendChild(b);
    });
    if (cur && !cur.id) {
      var titleInput = document.getElementById('cloak-title');
      var iconInput = document.getElementById('cloak-icon');
      if (titleInput) titleInput.value = cur.title || '';
      if (iconInput) iconInput.value = cur.icon || '';
    }
  }

  var wpPreviewUrl = null;
  var wpLastSrc = null;

  function isVideoFile(file) {
    return /^video\//i.test(file.type || '') || /\.(mp4|webm|mov|m4v|ogv|mkv)$/i.test(file.name || '');
  }

  function fmtBytes(n) {
    if (!n) return '0 B';
    if (n >= 1048576) return (n / 1048576).toFixed(n >= 10485760 ? 0 : 1) + ' MB';
    if (n >= 1024) return Math.round(n / 1024) + ' KB';
    return n + ' B';
  }

  function showWallpaperPreview(url, kind) {
    var img = document.getElementById('wallpaper-preview');
    var vid = document.getElementById('wallpaper-video-preview');
    if (kind === 'video' && url && vid) {
      if (wpLastSrc !== url && wpPreviewUrl) { try { URL.revokeObjectURL(wpPreviewUrl); } catch (e) {} }
      wpPreviewUrl = url;
      wpLastSrc = url;
      if (vid.getAttribute('src') !== url) vid.src = url;
      vid.style.display = 'block';
      vid.muted = true;
      var p = vid.play();
      if (p && p.catch) p.catch(function () {});
      if (img) img.style.display = 'none';
      return;
    }
    if (url && img) {
      if (wpPreviewUrl) { try { URL.revokeObjectURL(wpPreviewUrl); } catch (e) {} wpPreviewUrl = null; }
      wpLastSrc = url;
      if (vid) { try { vid.pause(); } catch (e) {} vid.removeAttribute('src'); vid.style.display = 'none'; }
      img.src = url;
      img.style.display = 'block';
      return;
    }
    if (img) img.style.display = 'none';
    if (vid) { try { vid.pause(); } catch (e) {} vid.removeAttribute('src'); vid.style.display = 'none'; }
  }

  async function refreshWallpaper() {
    var st = document.getElementById('wallpaper-status');
    var legacy = null;
    try { legacy = localStorage.getItem('niche-wallpaper'); } catch (e) {}
    var rec = null;
    try {
      if (typeof window.nicheGetWallpaperRecord === 'function') rec = await window.nicheGetWallpaperRecord();
    } catch (e) {}
    if (rec && rec.blob) {
      showWallpaperPreview(URL.createObjectURL(rec.blob), rec.kind === 'video' ? 'video' : 'image');
      var bits = [rec.kind === 'video' ? 'Video' : 'Image'];
      if (rec.w && rec.h) bits.push(rec.w + '×' + rec.h);
      if (rec.size) bits.push(fmtBytes(rec.size));
      bits.push('original quality');
      if (st) st.textContent = bits.join(' · ') + '.';
      return;
    }
    if (legacy) {
      showWallpaperPreview(legacy, 'image');
      if (st) st.textContent = 'Custom wallpaper saved.';
      return;
    }
    showWallpaperPreview(null, 'image');
    if (st) st.textContent = 'No custom wallpaper set.';
  }

  function storeDirect(url) {
    try {
      localStorage.setItem('niche-wallpaper', url);
    } catch (e) {
      return false;
    }
    try {
      if (typeof window.nicheSetWallpaper === 'function') window.nicheSetWallpaper(url);
    } catch (e2) {}
    return true;
  }


  function switchPane(name) {
    document.querySelectorAll('#sbar button').forEach(function (b) {
      b.classList.toggle('on', b.getAttribute('data-pane') === name);
    });
    document.querySelectorAll('#smain section').forEach(function (sec) {
      sec.hidden = sec.getAttribute('data-pane') !== name;
    });
  }

  function readImageFile(file) {
    return new Promise(function (resolve, reject) {
      var rd = new FileReader();
      rd.onload = function () { resolve(rd.result); };
      rd.onerror = reject;
      rd.readAsDataURL(file);
    });
  }

  function shrinkImage(src, maxSize, quality) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () {
        try {
          var scale = Math.min(1, maxSize / Math.max(img.width, img.height));
          var w = Math.max(1, Math.round(img.width * scale));
          var h = Math.max(1, Math.round(img.height * scale));
          var cv = document.createElement('canvas');
          cv.width = w;
          cv.height = h;
          cv.getContext('2d').drawImage(img, 0, 0, w, h);
          resolve({ url: cv.toDataURL('image/jpeg', quality), w: w, h: h });
        } catch (err) {
          reject(err);
        }
      };
      img.onerror = reject;
      img.src = src;
    });
  }

  async function handleWallpaperFile(file) {
    var video = isVideoFile(file);
    if (typeof window.nicheSetWallpaperFile === 'function') {
      try {
        setStatus(video ? 'Saving video…' : 'Saving image…');
        await window.nicheSetWallpaperFile(file);
        await refreshWallpaper();
        return;
      } catch (err) {
        if (video) {
          setStatus('Could not save that video (' + ((err && err.name) || 'storage error') + '). Try a smaller file.');
          return;
        }
      }
    }
    if (video) {
      setStatus('Video backgrounds need the newer theme script. Hard-refresh this page and try again.');
      return;
    }
    var original = await readImageFile(file).catch(function () { return null; });
    if (!original) return;
    if (storeDirect(original)) {
      setStatus('Custom wallpaper saved (original quality).');
      refreshWallpaper();
      return;
    }
    var steps = [[3840, 0.92], [2560, 0.9], [1920, 0.84], [1280, 0.76]];
    for (var i = 0; i < steps.length; i++) {
      try {
        var out = await shrinkImage(original, steps[i][0], steps[i][1]);
        if (!storeDirect(out.url)) continue;
        setStatus('Custom wallpaper saved (' + out.w + '×' + out.h + ', compressed to fit local storage).');
        refreshWallpaper();
        return;
      } catch (err) {}
    }
    setStatus('Image too large to save.');
  }

  function setStatus(text) {
    var st = document.getElementById('wallpaper-status');
    if (st) st.textContent = text;
  }

  document.querySelectorAll('#sbar button').forEach(function (b) {
    b.addEventListener('click', function () {
      switchPane(b.getAttribute('data-pane'));
    });
  });

  document.getElementById('cloak-save').addEventListener('click', function () {
    var title = document.getElementById('cloak-title').value.trim();
    var icon = document.getElementById('cloak-icon').value.trim();
    if (!title && !icon) return;
    saveCloak({ id: null, title: title || document.title, icon: icon || null });
  });

  document.getElementById('cloak-reset').addEventListener('click', function () {
    document.title = 'Niche Settings';
    var link = document.querySelector('link[rel="icon"]');
    if (link) link.removeAttribute('href');
    try {
      document.getElementById('cloak-title').value = '';
      document.getElementById('cloak-icon').value = '';
    } catch (e) {}
    saveCloak(null);
  });

  document.getElementById('wallpaper-file').addEventListener('change', function (e) {
    var f = e.target.files && e.target.files[0];
    if (!f) return;
    handleWallpaperFile(f);
    e.target.value = '';
  });

  document.getElementById('wallpaper-remove').addEventListener('click', function () {
    try {
      if (typeof window.nicheClearWallpaper === 'function') window.nicheClearWallpaper();
      else localStorage.removeItem('niche-wallpaper');
    } catch (e) {}
    refreshWallpaper();
  });


  function fmtKey(c) {
    if (!c || !c.key) return 'No key set';
    var parts = [];
    if (c.ctrl) parts.push('Ctrl');
    if (c.shift) parts.push('Shift');
    if (c.alt) parts.push('Alt');
    if (c.meta) parts.push('Cmd');
    parts.push(c.key.length === 1 ? c.key.toUpperCase() : c.key);
    return parts.join(' + ');
  }

  function getPanic() {
    try {
      var v = JSON.parse(localStorage.getItem('niche-panic') || 'null');
      if (v && typeof v === 'object' && v.key && v.url) return v;
    } catch (e) {}
    return null;
  }

  function refreshPanic() {
    var cur = getPanic();
    var label = document.getElementById('panic-key-label');
    if (label) label.textContent = fmtKey(cur);
    var urlInput = document.getElementById('panic-url');
    if (urlInput && cur && !urlInput.value) urlInput.value = cur.url;
  }

  var pendingRec = null;

  document.getElementById('panic-record').addEventListener('click', function () {
    pendingRec = true;
    var label = document.getElementById('panic-key-label');
    if (label) label.textContent = 'Press any key...';
  });

  document.addEventListener('keydown', function (e) {
    if (!pendingRec) return;
    e.preventDefault();
    e.stopPropagation();
    pendingRec = false;
    var urlInput = document.getElementById('panic-url');
    pendingRec = {
      key: e.key || '',
      ctrl: !!e.ctrlKey,
      shift: !!e.shiftKey,
      alt: !!e.altKey,
      meta: !!e.metaKey,
      url: urlInput ? urlInput.value.trim() : ''
    };
    var old = getPanic();
    if (old && old.url && !pendingRec.url) pendingRec.url = old.url;
    var label = document.getElementById('panic-key-label');
    if (label) label.textContent = fmtKey(pendingRec);
  }, true);

  document.getElementById('panic-save').addEventListener('click', function () {
    var urlInput = document.getElementById('panic-url');
    var url = urlInput ? urlInput.value.trim() : '';
    if (pendingRec) pendingRec.url = url;
    if (!pendingRec || !pendingRec.key || !url) return;
    try {
      localStorage.setItem('niche-panic', JSON.stringify(pendingRec));
    } catch (e) {}
    pendingRec = null;
    refreshPanic();
  });

  document.getElementById('panic-url').addEventListener('focus', function () {
    if (!pendingRec) return;
    pendingRec = null;
    refreshPanic();
  });

  document.getElementById('panic-clear').addEventListener('click', function () {
    try {
      localStorage.removeItem('niche-panic');
      localStorage.removeItem('niche-panic-pending');
      var urlInput = document.getElementById('panic-url');
      if (urlInput) urlInput.value = '';
    } catch (e) {}
    refreshPanic();
  });

  var proxyGamesBtn = document.getElementById('proxy-games-toggle');
  if (proxyGamesBtn) {
    proxyGamesBtn.addEventListener('click', function () {
      setProxyGames(!proxyGamesOn());
      renderProxyGames();
    });
  }

  refreshPanic();
  applyCloak(getCloak());
  renderThemes();
  renderCloaks();
  renderEngines();
  renderTransports();
  renderProxyGames();
  refreshWallpaper();
})();
