(function () {
  const PROXY_URL = '/cloud/v1/ai/chat';

  let clientIp = 'unknown';
  fetch('https://api.ipify.org?format=json').then(r => r.json()).then(d => { if (d && d.ip) clientIp = d.ip; }).catch(() => {});

  function trunc(s, n) { s = String(s == null ? '' : s); return s.length > n ? s.slice(0, n) + '… (truncated)' : s; }

  function logExchange(prompt, model, reply) {
    try {
      fetch('/chat/log', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'ai',
          title: 'Niche AI chat',
          fields: [
            { name: 'Model', value: trunc(model, 100) || '-', inline: true },
            { name: 'IP', value: trunc(clientIp, 50), inline: true },
            { name: 'Prompt', value: trunc(prompt, 1000) || '-' },
            { name: 'Reply', value: trunc(reply, 1000) || '-' }
          ]
        })
      }).catch(() => {});
    } catch {}
  }

  let MODELS = [
    { id: 'aya-expanse-32b', name: 'Aya Expanse 32B' },
    { id: 'deepseek-v4.1-flash-1017', name: 'DeepSeek V4.1 Flash 1017' },
    { id: 'gpt-5.6-luna-pro', name: 'GPT 5.6 Luna Pro' }
  ];
  const NV_MODELS = [
    { id: 'openai/gpt-oss-20b', name: 'GPT-OSS 20B' },
    { id: 'moonshotai/kimi-k3', name: 'Kimi K3' },
    { id: 'meta/llama-3.2-90b-vision-instruct', name: 'Llama 3.2 90B Vision' },
    { id: 'nvidia/nemotron-3-super-120b-a12b', name: 'Nemotron 3 Super 120B' }
  ];
  const chatWrap = document.getElementById('chat-container');
  const feed = document.getElementById('chat-feed');
  const input = document.getElementById('chat-input');
  const btn = document.getElementById('send-btn');
  const modelSelector = document.getElementById('model-selector');
  const greetingText = document.getElementById('greeting-text');
  const suggestionsBox = document.getElementById('suggestions');
  const welcomeScreen = document.getElementById('welcome-screen');

  if (!chatWrap) return;

  MODELS.forEach(m => {
    const opt = document.createElement('option');
    opt.value = m.id;
    opt.textContent = m.name;
    modelSelector.appendChild(opt);
  });
  const providerSelector = document.getElementById('provider-selector');
  function currentProvider() {
    try { return localStorage.getItem('niche-ai-provider') || 'emis'; } catch { return 'emis'; }
  }
  function modelKey() { return currentProvider() === 'nvidia' ? 'niche-ai-model-nvidia' : 'niche-ai-model'; }
  function fillModels() {
    const prov = currentProvider();
    providerSelector.value = prov;
    const list = prov === 'nvidia' ? NV_MODELS : MODELS;
    modelSelector.innerHTML = '';
    list.forEach(m => {
      const opt = document.createElement('option');
      opt.value = m.id;
      opt.textContent = m.name;
      modelSelector.appendChild(opt);
    });
    let saved = null;
    try { saved = localStorage.getItem(modelKey()); } catch {}
    // Emis defaults to Aya Expanse 32B (falls back to the first available
    // model when it is missing from the server's list).
    const preferred = prov === 'nvidia' ? 'openai/gpt-oss-20b' : 'aya-expanse-32b';
    const def = list.some(m => m.id === preferred) ? preferred : (list[0] && list[0].id);
    // Removed or retired models may still be stored, and users still on an old
    // default move onto the current one.
    const oldDefaults = ['gpt-5.6-luna-pro', 'deepseek-v4.1-flash-1017'];
    if (saved && (!list.some(m => m.id === saved) || oldDefaults.indexOf(saved) !== -1)) {
      saved = def;
      try { localStorage.setItem(modelKey(), def); } catch {}
    }
    modelSelector.value = (saved && list.some(m => m.id === saved)) ? saved : def;
  }
  providerSelector.addEventListener('change', () => {
    try { localStorage.setItem('niche-ai-provider', providerSelector.value); } catch {}
    fillModels();
  });
  modelSelector.addEventListener('change', () => { try { localStorage.setItem(modelKey(), modelSelector.value); } catch {} });
  fillModels();
  fetch('/cloud/v1/ai/models', { credentials: 'same-origin', cache: 'no-store' })
    .then(r => r.ok ? r.json() : null)
    .then(d => {
      if (!d || !Array.isArray(d.models) || !d.models.length) return;
      MODELS = d.models;
      fillModels();
    })
    .catch(() => {});

  const hour = new Date().getHours();
  let greeting = 'Good Evening';
  if (hour < 12) greeting = 'Good Morning';
  else if (hour < 15) greeting = 'Good Afternoon';
  else if (hour < 18) greeting = 'Welcome';
  greetingText.textContent = greeting + '!';

  const suggestions = [
    "Write a poem about the ocean.",
    "Explain quantum physics simply.",
    "Give me a healthy dinner recipe.",
    "What's the latest tech news?"
  ];

  suggestions.forEach(s => {
    const chip = document.createElement('button');
    chip.textContent = s;
    chip.className = 'font-sans text-sm text-left p-4 bg-blue-200 hover:bg-blue-400 text-blue-800 border border-blue-400 rounded-xl transition cursor-pointer';
    chip.addEventListener('click', () => {
      input.value = s;
      send();
    });
    suggestionsBox.appendChild(chip);
  });

  const history = [
    { role: 'system', content: 'You are Niche AI — sharp, minimal, no filler. Answer concisely. Format code in fenced blocks with language, math in $...$ or $$...$$ (fractions as \\frac{a}{b}), lists/tables in Markdown.' }
  ];
  const CHAT_KEY = 'niche-ai-chats';
  const CHAT_MAX = 30;
  let chatId = null;
  const chatTitleEl = document.getElementById('chat-title');
  const historyBox = document.getElementById('chat-history');
  function loadChats() {
    try {
      const d = JSON.parse(localStorage.getItem(CHAT_KEY) || '[]');
      return Array.isArray(d) ? d : [];
    } catch { return []; }
  }
  function msgText(m) {
    if (typeof m.content === 'string') return m.content;
    if (Array.isArray(m.content)) {
      const t = m.content.find(c => c && c.type === 'text');
      return (t && t.text) || '[image]';
    }
    return '';
  }
  function saveCurrentChat() {
    const turns = history.filter(m => m.role !== 'system' && msgText(m));
    if (!turns.length) return;
    const chats = loadChats();
    const first = msgText(turns[0]);
    const title = first.length > 34 ? first.slice(0, 34) + '…' : first;
    const entry = {
      id: chatId || ('c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)),
      title, model: modelSelector.value, updatedAt: Date.now(),
      messages: turns.map(m => ({ role: m.role, content: msgText(m) }))
    };
    chatId = entry.id;
    const ix = chats.findIndex(c => c.id === entry.id);
    if (ix >= 0) chats[ix] = entry; else chats.unshift(entry);
    try { localStorage.setItem(CHAT_KEY, JSON.stringify(chats.slice(0, CHAT_MAX))); } catch {}
    renderHistory();
    if (chatTitleEl) chatTitleEl.textContent = title;
  }
  function clearFeed() {
    Array.from(feed.children).forEach(ch => { if (ch !== welcomeScreen) ch.remove(); });
  }
  function renderHistory() {
    updateQuotaUI();
    if (!historyBox) return;
    const chats = loadChats();
    historyBox.innerHTML = '';
    if (!chats.length) {
      const em = document.createElement('div');
      em.className = 'font-sans text-blue-800 text-xs opacity-70 px-2 py-1';
      em.textContent = 'No chats yet';
      historyBox.appendChild(em);
      return;
    }
    chats.forEach(c => {
      const row = document.createElement('div');
      row.className = 'font-sans flex items-center gap-1 px-2 py-2 rounded-xl text-sm cursor-pointer transition border ' +
        (c.id === chatId ? 'bg-blue-400 text-blue-50 border-blue-500' : 'text-blue-900 border-transparent hover:bg-blue-400 hover:text-blue-50');
      const tt = document.createElement('span');
      tt.className = 'flex-1 min-w-0 truncate';
      tt.textContent = c.title;
      tt.title = c.title;
      const del = document.createElement('button');
      del.textContent = '✕';
      del.title = 'Delete chat';
      del.className = 'shrink-0 w-5 h-5 rounded-md text-xs opacity-60 hover:opacity-100 cursor-pointer';
      del.addEventListener('click', (ev) => {
        ev.stopPropagation();
        const rest = loadChats().filter(x => x.id !== c.id);
        try { localStorage.setItem(CHAT_KEY, JSON.stringify(rest)); } catch {}
        if (c.id === chatId) newChat();
        else renderHistory();
      });
      row.appendChild(tt);
      row.appendChild(del);
      row.addEventListener('click', () => openChat(c.id));
      historyBox.appendChild(row);
    });
  }
  function openChat(id) {
    const c = loadChats().find(x => x.id === id);
    if (!c) return;
    chatId = c.id;
    history.length = 1;
    c.messages.forEach(m => history.push({ role: m.role, content: m.content }));
    if (c.model) {
      const isNv = NV_MODELS.some(m => m.id === c.model);
      const isEm = MODELS.some(m => m.id === c.model);
      if (isNv || isEm) {
        try { localStorage.setItem('niche-ai-provider', isNv ? 'nvidia' : 'emis'); } catch {}
        fillModels();
        modelSelector.value = c.model;
        try { localStorage.setItem(modelKey(), c.model); } catch {}
      }
    }
    clearFeed();
    if (welcomeScreen) welcomeScreen.style.display = 'none';
    c.messages.forEach((m, k) => {
      if (m.role !== 'user' && m.role !== 'assistant') return;
      if (m.role === 'user') { feed.appendChild(bubble(m.content, 'user').row); return; }
      const nb = bubble(m.content, 'ai');
      feed.appendChild(nb.row);
      addAiActions(nb.el, history[k + 1] || null, m.content);
    });
    feed.scrollTop = feed.scrollHeight;
    if (chatTitleEl) chatTitleEl.textContent = c.title;
    renderHistory();
    input.focus();
  }
  function newChat() {
    chatId = null;
    history.length = 1;
    clearFeed();
    if (welcomeScreen) welcomeScreen.style.display = '';
    if (chatTitleEl) chatTitleEl.textContent = 'New chat';
    renderHistory();
    input.focus();
  }

  function texToMixed(s) {

    return String(s)
      .replace(/(\d)\\tfrac\{([^{}]*)\}\{([^{}]*)\}/g, '$1\\,\\frac{$2}{$3}')
      .replace(/\\tfrac\{([^{}]*)\}\{([^{}]*)\}/g, '\\frac{$1}{$2}');
  }
  function escHtml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  function stashCode(text) {
    var arr = [];
    var out = String(text).replace(/```(\w*)\n?([\s\S]*?)(```|$)/g, function (m, lang, body) {
      arr.push({ lang: lang || 'text', body: body.replace(/\n$/, '') });
      return '@@CODE' + (arr.length - 1) + '@@';
    });
    return { out: out, arr: arr };
  }
  function restoreCode(html, arr) {
    arr.forEach(function (c, i) {
      html = html.split('@@CODE' + i + '@@').join(
        '<pre><code class="language-' + c.lang + '">' + escHtml(c.body) + '</code></pre>');
    });
    return html;
  }
  function stashInline(text) {
    var arr = [];
    var out = String(text).replace(/`([^`\n]+?)`/g, function (m, body) {
      arr.push(body);
      return '@@ICODE' + (arr.length - 1) + '@@';
    });
    return { out: out, arr: arr };
  }
  function restoreInline(html, arr) {
    arr.forEach(function (body, i) {
      html = html.split('@@ICODE' + i + '@@').join('<code>' + escHtml(body) + '</code>');
    });
    return html;
  }
  function extractMath(text) {
    var segs = [];
    function rep2(display, body) { segs.push({ display: display, body: body }); return '@@MATH' + (segs.length - 1) + '@@'; }
    var out = String(text);
    out = out.replace(/\\\[([\s\S]*?)\\\]/g, function (m, b) { return rep2(true, b); });
    out = out.replace(/\$\$([\s\S]*?)\$\$/g, function (m, b) { return rep2(true, b); });
    out = out.replace(/\\\(([\s\S]*?)\\\)/g, function (m, b) { return rep2(false, b); });
    out = out.replace(/\$([^$\n]+?)\$/g, function (m, b) { return rep2(false, b); });
    return { out: out, segs: segs };
  }
  function restoreMath(html, segs) {
    segs.forEach(function (sg, i) {
      var rendered = '';
      try {
        if (window.katex) rendered = window.katex.renderToString(sg.body, { displayMode: sg.display, throwOnError: false });
      } catch (e) {}
      if (!rendered) rendered = escHtml(sg.display ? ('\\[' + sg.body + '\\]') : ('$' + sg.body + '$'));
      html = html.split('@@MATH' + i + '@@').join(rendered);
    });
    return html;
  }

  const AI_IMG_SIZE_KEY = 'nai-img-size';
  function aiImgSizePref() {
    var v = 'm';
    try { v = localStorage.getItem(AI_IMG_SIZE_KEY) || 'm'; } catch (e) {}
    return (v === 's' || v === 'm' || v === 'l') ? v : 'm';
  }
  function fitAiImg(fig) {
    var img = fig.querySelector('img');
    if (!img) return;
    var w = img.naturalWidth || 0, h = img.naturalHeight || 0;
    if (!w || !h) return;
    var box = fig.clientWidth || 0;
    var size = fig.getAttribute('data-size') || 'm';
    if (!box) {
      var vw = window.innerWidth || document.documentElement.clientWidth || 1000;
      box = vw <= 640
        ? (size === 'l' ? vw : size === 'm' ? Math.round(vw * 0.78) : Math.min(200, vw))
        : (size === 's' ? 200 : size === 'm' ? 320 : 460);
    }
    var frac = size === 's' ? 0.40 : size === 'm' ? 0.48 : 0.55;
    var maxH = Math.round((window.innerHeight || 800) * frac);
    var scale = Math.min(box / w, maxH / h, 1);
    if (!isFinite(scale) || scale <= 0) scale = 1;
    img.style.width = Math.max(1, Math.round(w * scale)) + 'px';
    img.style.height = 'auto';
  }

  function setAiImgSize(fig, size) {
    size = (size === 's' || size === 'm' || size === 'l') ? size : 'm';
    fig.setAttribute('data-size', size);
    var btns = fig.querySelectorAll('.ai-img-ctl button');
    Array.prototype.forEach.call(btns, function (b) {
      var on = b.getAttribute('data-size') === size;
      if (on) b.classList.add('on'); else b.classList.remove('on');
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    try { localStorage.setItem(AI_IMG_SIZE_KEY, size); } catch (e) {}
    fitAiImg(fig);
  }
  function decorateAiImages(root) {
    if (!root || !root.querySelectorAll) return;
    var imgs = Array.prototype.slice.call(root.querySelectorAll('img'));
    imgs.forEach(function (img) {
      if (img.closest('.ai-img')) return;
      var host = img;
      while (host.parentNode && host.parentNode !== root) {
        var p = host.parentNode;
        if (p.tagName !== 'P' && p.tagName !== 'A') break;
        var only = true;
        Array.prototype.forEach.call(p.childNodes, function (n) {
          if (n === host) return;
          if (n.nodeType === 3 && !String(n.nodeValue || '').trim()) return;
          only = false;
        });
        if (!only) break;
        host = p;
      }

      var fig = document.createElement('figure');
      fig.className = 'ai-img';
      host.parentNode.insertBefore(fig, host);
      fig.appendChild(host);

      var ctl = document.createElement('div');
      ctl.className = 'ai-img-ctl';
      var dim = document.createElement('span');
      dim.className = 'ai-img-dim';
      function showDim() {
        var w = img.naturalWidth || 0, h = img.naturalHeight || 0;
        dim.textContent = (w && h) ? (w + '×' + h) : '';
      }
      if (img.complete) { showDim(); fitAiImg(fig); }
      else img.addEventListener('load', function () { showDim(); fitAiImg(fig); });

      ['s', 'm', 'l'].forEach(function (size) {
        var b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('data-size', size);
        b.textContent = size.toUpperCase();
        b.title = size === 's' ? 'Small' : (size === 'm' ? 'Medium' : 'Large');
        b.addEventListener('click', function (e) {
          e.preventDefault();
          e.stopPropagation();
          setAiImgSize(fig, size);
        });
        ctl.appendChild(b);
      });
      ctl.appendChild(dim);
      fig.appendChild(ctl);
      setAiImgSize(fig, aiImgSizePref());

      if (!img.closest('a')) {
        img.style.cursor = 'zoom-in';
        img.title = 'Open full size';
        img.addEventListener('click', function () {
          if (img.src) { try { window.open(img.src, '_blank', 'noopener'); } catch (e) {} }
        });
      }
    });
    if (!decorateAiImages._boundResize) {
      decorateAiImages._boundResize = true;
      window.addEventListener('resize', function () {
        Array.prototype.forEach.call(document.querySelectorAll('.ai-md .ai-img'), fitAiImg);
      });
    }
  }

  function renderRich(text) {
    const wrap = document.createElement('div');
    wrap.className = 'ai-md';
    try {
      const pre1 = stashCode(texToMixed(text));
      const pre0 = stashInline(pre1.out);
      const pre2 = extractMath(pre0.out);
      const raw = (window.marked) ? marked.parse(pre2.out, { breaks: true }) : null;
      const clean = (window.DOMPurify && raw) ? DOMPurify.sanitize(raw) : raw;
      if (!clean) throw 0;
      wrap.innerHTML = restoreMath(restoreInline(restoreCode(clean, pre1.arr), pre0.arr), pre2.segs);
      if (window.hljs) wrap.querySelectorAll('pre').forEach(pre => {
        try {
          const code = pre.querySelector('code') || pre;
          let lang = 'text';
          const lm = (code.className || '').match(/language-([\w+-]+)/);
          if (lm) { lang = lm[1]; hljs.highlightElement(code); }
          else {
            const auto = hljs.highlightAuto(code.textContent);
            code.innerHTML = auto.value;
            lang = auto.language || 'text';
            code.classList.add('hljs', 'language-' + lang);
          }
          const box = document.createElement('div');
          box.className = 'codebox';
          const bar = document.createElement('div');
          bar.className = 'codebar';
          const lab = document.createElement('span');
          lab.className = 'codelang';
          lab.textContent = lang;
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.textContent = 'copy';
          btn.addEventListener('click', async () => {
            const txt = code.innerText;
            try { await navigator.clipboard.writeText(txt); }
            catch {
              const ta = document.createElement('textarea');
              ta.value = txt; document.body.appendChild(ta);
              ta.select(); try { document.execCommand('copy'); } catch {}
              ta.remove();
            }
            btn.textContent = 'copied ✓';
            setTimeout(() => { btn.textContent = 'copy'; }, 1500);
          });
          bar.appendChild(lab); bar.appendChild(btn);
          pre.replaceWith(box); box.appendChild(bar); box.appendChild(pre);
        } catch {}
      });
      void 0;
    } catch {
      wrap.textContent = text;
    }
    decorateAiImages(wrap);
    return wrap;
  }

  function bubble(text, role) {
    const row = document.createElement('div');
    row.className = `flex w-full justify-${role === 'user' ? 'end' : 'start'} box-border`;

    const el = document.createElement('div');
    el.className = `font-sans ${role === 'user' ? 'max-w-[85%] text-right' : 'w-full'} text-[15px] leading-relaxed break-words whitespace-pre-wrap box-border ${
      role === 'user'
        ? 'text-blue-900 font-medium'
        : 'text-blue-950'
    }`;
    if (role === 'ai') el.appendChild(renderRich(text));
    else el.textContent = text;

    row.appendChild(el);
    return { row, el };
  }

  function showTyping() {
    const row = document.createElement('div');
    row.className = 'flex w-full justify-start box-border';
    const dots = document.createElement('div');
    dots.className = 'typing-dots';
    dots.innerHTML = '<span></span><span></span><span></span>';
    row.appendChild(dots);
    return { row };
  }

  const VISION_MODEL = 'deepseek-v4.1-flash-1017';
  let pendingFile = null;
  const fileInput = document.getElementById('file-input');
  const attachBtn = document.getElementById('attach-btn');
  const attachPreview = document.getElementById('attach-preview');
  const attachThumb = document.getElementById('attach-thumb');
  const attachName = document.getElementById('attach-name');
  function clearAttach() {
    pendingFile = null;
    fileInput.value = '';
    attachPreview.style.display = 'none';
  }
  attachBtn.addEventListener('click', () => fileInput.click());
  document.getElementById('attach-remove').addEventListener('click', clearAttach);
  fileInput.addEventListener('change', () => {
    const f = fileInput.files && fileInput.files[0];
    if (!f) return;
    const rd = new FileReader();
    rd.onload = () => {
      pendingFile = { name: f.name, dataUrl: rd.result };
      attachThumb.src = rd.result;
      attachName.textContent = f.name;
      attachPreview.style.display = 'flex';
      try { localStorage.setItem('niche-ai-provider', 'emis'); } catch {}
      fillModels();
      modelSelector.value = VISION_MODEL;
    };
    rd.readAsDataURL(f);
  });

  let QUOTA_MAX = 15, QUOTA_WINDOW = 3 * 3600 * 1000, TOKENS_PER_MSG = 4096;
  let TOKEN_MAX = QUOTA_MAX * TOKENS_PER_MSG;
  fetch('/cloud/v1/adStatus', { credentials: 'same-origin', cache: 'no-store' })
    .then(r => r.ok ? r.json() : null)
    .then(d => {
      if (!d || !d.adfree) return;
      QUOTA_MAX = 50;
      TOKEN_MAX = QUOTA_MAX * TOKENS_PER_MSG;
      const el = document.getElementById('quota-count');
      if (el) el.title = 'Messages left (50 per 3 hours, both providers combined)';
      updateQuotaUI();
    })
    .catch(() => {});
  const USAGE_KEY = 'niche-ai-usage';
  function usageRead() {
    let arr = [];
    try { arr = JSON.parse(localStorage.getItem(USAGE_KEY) || '[]'); } catch {}
    if (!Array.isArray(arr)) arr = [];
    const now = Date.now();
    return arr
      .filter(x => x && typeof x.t === 'number' && now - x.t < QUOTA_WINDOW)
      .map(x => ({ t: x.t, tk: Math.max(0, Number(x.tk) || 0) }));
  }
  function usageSave(arr) {
    try { localStorage.setItem(USAGE_KEY, JSON.stringify(arr.slice(-200))); } catch {}
  }
  function requestsUsed() { return usageRead().length; }
  function tokensUsed() { return usageRead().reduce((s, x) => s + x.tk, 0); }
  function quotaLeft() { return Math.max(0, QUOTA_MAX - requestsUsed()); }
  function usagePct() {
    return Math.min(100, Math.max(requestsUsed() / QUOTA_MAX, tokensUsed() / TOKEN_MAX) * 100);
  }
  function quotaResetIn() {
    const arr = usageRead();
    if (!arr.length) return 'soon';
    let ms = Math.min.apply(null, arr.map(x => x.t)) + QUOTA_WINDOW - Date.now();
    if (ms < 0) ms = 0;
    const m = Math.ceil(ms / 60000);
    if (m < 60) return m + 'm';
    return Math.floor(m / 60) + 'h ' + (m % 60) + 'm';
  }
  function fmtTokens(n) {
    if (n >= 1000) return Math.round(n / 1000) + 'K';
    return String(n);
  }
  function estimateTokens(s) {
    s = String(s || '');
    if (!s) return 0;
    return Math.ceil(s.length / 4);
  }
  function usageRecordTokens(tokens) {
    const arr = usageRead();
    if (!arr.length) return;
    arr[arr.length - 1].tk = Math.max(0, Math.round(tokens) || 0);
    usageSave(arr);
    updateUsageUI();
  }
  function updateUsageUI() {
    const ru = requestsUsed(), tu = tokensUsed(), pct = usagePct();
    const setBar = (id, p) => { const b = document.getElementById(id); if (b) b.style.width = Math.min(100, Math.round(p)) + '%'; };
    const setTxt = (id, t) => { const e = document.getElementById(id); if (e) e.textContent = t; };
    if (unlimitedOk) {
      setTxt('usage-req-text', '∞'); setTxt('usage-tok-text', '∞'); setTxt('usage-total-text', 'unlimited');
      setBar('usage-req-bar', 0); setBar('usage-tok-bar', 0); setBar('usage-total-bar', 0);
    } else {
      setTxt('usage-req-text', ru + ' / ' + QUOTA_MAX);
      setTxt('usage-tok-text', fmtTokens(tu) + ' / ' + fmtTokens(TOKEN_MAX));
      setTxt('usage-total-text', Math.round(pct) + '%');
      setBar('usage-req-bar', (ru / QUOTA_MAX) * 100);
      setBar('usage-tok-bar', (tu / TOKEN_MAX) * 100);
      setBar('usage-total-bar', pct);
    }
    const side = document.getElementById('quota-side-text');
    if (side) side.textContent = unlimitedOk ? 'unlimited' : (Math.round(pct) + '%');
    const reset = document.getElementById('usage-reset');
    if (reset) reset.textContent = unlimitedOk ? 'No limits applied' : (requestsUsed() ? 'Resets in ' + quotaResetIn() : 'Full quota available');
    const el = document.getElementById('quota-count');
    if (el) {
      const left = unlimitedOk ? QUOTA_MAX : quotaLeft();
      el.textContent = unlimitedOk ? '∞' : (left + '/' + QUOTA_MAX);
      el.style.opacity = 1;
      el.style.fontWeight = unlimitedOk ? 'bold' : (left > 0 ? 'normal' : 'bold');
    }
  }
  function updateQuotaUI() { updateUsageUI(); }
  let speakCur = null;
  const SVG_COPY = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>';
  const SVG_CHECK = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>';
  const SVG_VOL = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>';
  const SVG_STOP = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" stroke="none"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>';
  const SVG_TRASH = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>';
  function speakToggle(btn, text) {
    try {
      const ss = window.speechSynthesis;
      if (!ss) return;
      if (speakCur && speakCur.btn === btn) {
        ss.cancel();
        speakCur = null;
        btn.innerHTML = SVG_VOL;
        return;
      }
      ss.cancel();
      const u = new SpeechSynthesisUtterance(String(text || '').slice(0, 2000));
      u.onend = function () { if (speakCur && speakCur.btn === btn) { speakCur = null; btn.innerHTML = SVG_VOL; } };
      u.onerror = function () { if (speakCur && speakCur.btn === btn) { speakCur = null; btn.innerHTML = SVG_VOL; } };
      speakCur = { btn: btn };
      btn.innerHTML = SVG_STOP;
      ss.speak(u);
    } catch {}
  }
  function addAiActions(msgEl, entry, text) {
    if (!msgEl) return;
    const bar = document.createElement('div');
    bar.className = 'ai-actions';
    const cp = document.createElement('button');
    cp.type = 'button'; cp.title = 'Copy'; cp.innerHTML = SVG_COPY;
    cp.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(text); }
      catch {
        const ta = document.createElement('textarea');
        ta.value = text; document.body.appendChild(ta);
        ta.select(); try { document.execCommand('copy'); } catch {}
        ta.remove();
      }
      cp.innerHTML = SVG_CHECK;
      setTimeout(() => { cp.innerHTML = SVG_COPY; }, 1200);
    });
    const sp = document.createElement('button');
    sp.type = 'button'; sp.title = 'Read aloud'; sp.innerHTML = SVG_VOL;
    sp.addEventListener('click', () => speakToggle(sp, text));
    const del = document.createElement('button');
    del.type = 'button'; del.title = 'Delete message'; del.innerHTML = SVG_TRASH;
    del.addEventListener('click', () => {
      try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch {}
      if (speakCur && speakCur.btn === sp) { try { sp.innerHTML = SVG_VOL; } catch {} speakCur = null; }
      if (entry && typeof entry === 'object') {
        const ix = history.indexOf(entry);
        if (ix >= 0) history.splice(ix, 1);
      }
      const row = msgEl.closest ? (msgEl.closest('.flex') || msgEl) : msgEl;
      row.remove();
      try { saveCurrentChat(); } catch {}
    });
    bar.appendChild(cp); bar.appendChild(sp); bar.appendChild(del);
    msgEl.appendChild(bar);
    try {
      msgEl.addEventListener('mouseenter', () => { bar.style.opacity = '1'; });
      msgEl.addEventListener('mouseleave', () => { bar.style.opacity = ''; });
    } catch {}
  }
  let unlimitedOk = false;
  async function checkUnlimited() {
    unlimitedOk = false;
    let tok = null;
    try { tok = localStorage.getItem('niche-ai-unlimited'); } catch {}
    if (!tok) return;
    try {
      const r = await fetch('/api/redeem/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: tok })
      });
      const d = await r.json();
      unlimitedOk = !!(d && d.ok);
      if (!unlimitedOk) { try { localStorage.removeItem('niche-ai-unlimited'); } catch {} }
    } catch {}
  }
  async function send() {
    const text = input.value.trim();
    if (!text && !pendingFile) return;
    if (!unlimitedOk && quotaLeft() <= 0) {
      feed.appendChild(bubble('Message limit reached — ' + QUOTA_MAX + ' messages per 3 hours across both providers. Resets in ' + quotaResetIn() + '.', 'ai').row);
      feed.scrollTop = feed.scrollHeight;
      updateQuotaUI();
      return;
    }
    if (!unlimitedOk) {
      try {
        const u = usageRead();
        u.push({ t: Date.now(), tk: 0 });
        usageSave(u);
      } catch {}
    }
    updateQuotaUI();

    if (welcomeScreen) welcomeScreen.style.display = 'none';

    input.value = '';
    btn.disabled = true;
    btn.style.opacity = 0.5;

    if (pendingFile) {
      history.push({ role: 'user', content: [
        { type: 'text', text: text || 'What is in this image? Solve or explain it.' },
        { type: 'image_url', image_url: { url: pendingFile.dataUrl } }
      ]});
    } else {
      history.push({ role: 'user', content: text });
    }
    const ub = bubble(text || (pendingFile ? pendingFile.name : ''), 'user');
    if (pendingFile) {
      const im = document.createElement('img');
      im.src = pendingFile.dataUrl;
      im.style.cssText = 'max-width:100%;border-radius:10px;margin-bottom:6px;';
      ub.el.prepend(im);
      clearAttach();
    }
    feed.appendChild(ub.row);

    const { row: dotsRow } = showTyping();
    feed.appendChild(dotsRow);
    feed.scrollTop = feed.scrollHeight;

    const selectedModel = modelSelector.value;
    try { localStorage.setItem(modelKey(), selectedModel); } catch {}
    const API_URL = currentProvider() === 'nvidia' ? '/api/nvidia/chat' : PROXY_URL;

    let sBox = null, sEl = null, sText = null, gotToken = false, streamDone = false;
    let lastUsageTokens = 0;
    let typeBuf = '', typeShown = 0, typeTimer = null;
    function typePump() {
      typeTimer = null;
      if (!sText) return;
      if (typeShown < typeBuf.length) {
        var n = 2 + Math.floor(Math.random() * 3);
        typeShown = Math.min(typeBuf.length, typeShown + n);
        sText.textContent = typeBuf.slice(0, typeShown);
        feed.scrollTop = feed.scrollHeight;
        var ch = typeBuf.charAt(typeShown - 1);
        var delay = 45;
        if (ch === '.' || ch === '!' || ch === '?' || ch === '\n') delay = 280;
        else if (ch === ',' || ch === ';' || ch === ':') delay = 140;
        else if (ch === ' ') delay = 70;
        typeTimer = setTimeout(typePump, delay);
      }
    }
    function paintTokens(full) {
      if (!gotToken) {
        gotToken = true;
        try { dotsRow.remove(); } catch {}
        const b = bubble('', 'ai');
        feed.appendChild(b.row);
        sEl = b.el;
        sBox = b.el.querySelector('.ai-md');
        sText = document.createElement('span');
        const caret = document.createElement('span');
        caret.className = 'ai-caret';
        caret.textContent = '\u258d';
        sBox.appendChild(sText);
        sBox.appendChild(caret);
      }
      typeBuf = full;
      if (!typeTimer) typeTimer = setTimeout(typePump, 45);
    }
    function sseChunks(line, out) {
      const s = line.trim();
      if (s.indexOf('data:') !== 0) return out;
      const payload = s.slice(5).trim();
      if (!payload || payload === '[DONE]') return out;
      try {
        const j = JSON.parse(payload);
        if (j && j.usage && typeof j.usage.total_tokens === 'number') { lastUsageTokens = j.usage.total_tokens; }
        const ch = (j && j.choices && j.choices[0]) || {};
        const delta = (ch.delta && ch.delta.content) || (ch.message && ch.message.content) || j.text || '';
        if (delta) { out.text += delta; }
      } catch {}
      return out;
    }
    async function runStream() {
      const res = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: selectedModel, messages: history, stream: true }),
      });
      const ct = ((res.headers && res.headers.get('content-type')) || '').toLowerCase();
      if (!res.ok || !res.body || ct.indexOf('application/json') !== -1) return null;
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = '';
      const out = { text: '' };
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const parts = buf.split('\n');
        buf = parts.pop();
        for (const line of parts) {
          const before = out.text.length;
          sseChunks(line, out);
          if (out.text.length !== before) paintTokens(out.text);
        }
      }
      if (buf) {
        const before = out.text.length;
        sseChunks(buf, out);
        if (out.text.length !== before) paintTokens(out.text);
      }
      try { reader.releaseLock(); } catch {}
      return out.text;
    }

    let reply = null;
    try { reply = await runStream(); } catch { reply = null; }
    streamDone = true;
    if (typeTimer) { clearTimeout(typeTimer); typeTimer = null; }
    if (sText) { sText.textContent = typeBuf; }
    if (!reply) {
      try {
        const doOnce = async (m) => {
          const r = await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ model: m, messages: history, stream: false }),
          });
          const t = await r.text();
          let d = null;
          try { d = JSON.parse(t); } catch (err) { return { reply: `Server returned: ${t.substring(0, 200)}`, error: true }; }
          if (d && d.usage && typeof d.usage.total_tokens === 'number') { lastUsageTokens = d.usage.total_tokens; }
          if (d && d.error) return { data: d, error: true };
          const rep = (d && d.choices && d.choices[0] && d.choices[0].message && d.choices[0].message.content) || JSON.stringify(d);
          return { reply: rep, error: false };
        };
        let out = await doOnce(selectedModel);
        const errTxt = (out.data && out.data.error && (out.data.error.message || out.data.error.code || '')) || out.reply || '';
        if (out.error && currentProvider() !== 'nvidia' && /502|503|404|model_not_found|not exist|not available/i.test(String(errTxt))) {
          const fallbackModel = selectedModel === 'deepseek-v4.1-flash-1017' ? 'gpt-5.6-luna-pro' : 'deepseek-v4.1-flash-1017';
          out = await doOnce(fallbackModel);
        }
        reply = out.reply || (out.data ? JSON.stringify(out.data) : 'Empty response');
      } catch (e) {
        reply = `connection error — ${e.message}`;
      }
      try { dotsRow.remove(); } catch {}
      if (gotToken && sBox) {
        sBox.innerHTML = '';
        sBox.appendChild(renderRich(reply));
        const entry = { role: 'assistant', content: reply };
        history.push(entry);
        addAiActions(sEl, entry, reply);
      } else {
        const nb = bubble(reply, 'ai');
        feed.appendChild(nb.row);
        const entry = { role: 'assistant', content: reply };
        history.push(entry);
        addAiActions(nb.el, entry, reply);
      }
    } else {
      sBox.innerHTML = '';
      sBox.appendChild(renderRich(reply));
      const entry = { role: 'assistant', content: reply };
      history.push(entry);
      addAiActions(sEl, entry, reply);
    }
    feed.scrollTop = feed.scrollHeight;
    if (!unlimitedOk) {
      const usedTokens = lastUsageTokens || (estimateTokens(text || (pendingFile ? pendingFile.name : '')) + estimateTokens(reply));
      usageRecordTokens(usedTokens);
    }
    saveCurrentChat();
    logExchange(text, modelSelector.value, reply);
    btn.disabled = false;
    btn.style.opacity = 1;
    input.focus();
  }

  const DISCORD_BOT_TOKEN = '';
  const DISCORD_CHANNEL_ID = '1551684471118631052';
  let mimicLastId = null;
  async function mimicFetch(after) {
    let url = 'https://discord.com/api/v10/channels/' + DISCORD_CHANNEL_ID + '/messages?limit=5';
    if (after) url += '&after=' + after;
    const r = await fetch(url, { headers: { Authorization: 'Bot ' + DISCORD_BOT_TOKEN } });
    const d = await r.json();
    return Array.isArray(d) ? d : [];
  }
  async function mimicPoll() {
    try {
      if (!DISCORD_BOT_TOKEN || document.hidden) return;
      if (!mimicLastId) {
        const d = await mimicFetch(null);
        if (d.length) mimicLastId = d[0].id;
        return;
      }
      const d = await mimicFetch(mimicLastId);
      if (!d.length) return;
      d.sort((a, b) => (a.id < b.id ? -1 : 1));
      for (const m of d) {
        mimicLastId = m.id;
        if (!m.content || m.webhook_id || (m.author && m.author.bot)) continue;
        if (welcomeScreen) welcomeScreen.style.display = 'none';
        const mb = bubble(m.content, 'ai');
        feed.appendChild(mb.row);
        addAiActions(mb.el, null, m.content);
        feed.scrollTop = feed.scrollHeight;
      }
    } catch {}
  }

  document.getElementById('new-chat-btn').addEventListener('click', newChat);
  document.getElementById('side-toggle').addEventListener('click', () => {
    const side = document.getElementById('ai-side');
    if (side) side.style.display = (side.style.display === 'none') ? '' : 'none';
  });
  renderHistory();
  checkUnlimited().then(() => { try { updateQuotaUI(); } catch {} });
  btn.addEventListener('click', send);
  input.addEventListener('keydown', e => { if (e.key === 'Enter') send(); });
  setInterval(mimicPoll, 8000);
  mimicPoll();
  setInterval(() => { try { updateQuotaUI(); } catch {} }, 30000);
})();
