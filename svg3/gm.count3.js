const GNMATH_API = "https://cdn.jsdelivr.net/gh/freebuisness/assets@main/zones.json";
const GNMATH_COVER = "https://cdn.jsdelivr.net/gh/freebuisness/covers@main";
const GNMATH_HTML = "https://cdn.jsdelivr.net/gh/freebuisness/html@main";
const UGS_API = "https://cdn.jsdelivr.net/gh/Sea-Math/ugs-json@main/games.json";
const UGS_HTML_URL1 = "https://cdn.jsdelivr.net/gh/Sea-Math/ugs-1@main";
const UGS_HTML_URL2 = "https://cdn.jsdelivr.net/gh/Sea-Math/ugs-2@main";
const UGS_HTML_URL3 = "https://cdn.jsdelivr.net/gh/Sea-Math/ugs-3@main";
const DAKNUX_API_URLS = [
    "https://cdn.jsdelivr.net/gh/daknux/assets@latest/zones.json",
    "https://cdn.jsdelivr.net/gh/daknux/assets@master/zones.json"
];
let DAKNUX_API = DAKNUX_API_URLS[Math.floor(Math.random() * DAKNUX_API_URLS.length)];
const DAKNUX_COVER = "https://cdn.jsdelivr.net/gh/daknux/covers@main";
const DAKNUX_HTML = "https://cdn.jsdelivr.net/gh/daknux/html@main";
const FALLBACK_IMAGE = "https://s3.envato.com/files/fed15e2f-5abf-4758-a1a2-3e3d68013f0d/inline_image_preview.jpg";
const NEBULA_BASE = "https://cdn.jsdelivr.net/gh/GoatTech-42/NEBULA-CDN@main";
const NEBULA_API = `${NEBULA_BASE}/games.json`;

const TRUFFLED_BASE = "https://cdn.jsdelivr.net/gh/gmshelf/truffled@main";
const TRUFFLED_API = `${TRUFFLED_BASE}/truffled.json`;
const TRUFFLED_COVERS = `${TRUFFLED_BASE}/covers`;

// Lumin and CKV games load through the proxy by default. The "Proxy games"
// switch in settings (or the in-player "Blocked? Proxy the game" chip) can turn
// that off, which makes them load directly again.
const PROXY_GAMES_KEY = "niche-proxy-games";
function proxyGamesOn() {
    try { return localStorage.getItem(PROXY_GAMES_KEY) !== "0"; } catch (e) { return true; }
}
function setProxyGames(on) {
    try {
        if (on) localStorage.setItem(PROXY_GAMES_KEY, "1");
        else localStorage.setItem(PROXY_GAMES_KEY, "0");
    } catch (e) {}
}

// Prefer the browser shell's Scramjet v2 frame (it rewrites whole pages, so
// games actually run), and fall back to the page's own v1 proxy when the games
// page is opened outside the shell.
function proxiedGameUrl(target) {
    var wins = [];
    try { wins.push(window); } catch (e) {}
    try { if (window.parent && window.parent !== window) wins.push(window.parent); } catch (e) {}
    try { if (window.top && window.top !== window) wins.push(window.top); } catch (e) {}
    for (var i = 0; i < wins.length; i++) {
        try {
            var fn = wins[i].__nicheProxyUrlV2;
            if (typeof fn === "function") {
                var u = fn(target);
                if (u) return Promise.resolve(u);
            }
        } catch (e) {}
    }
    if (typeof window.nicheProxyUrl === "function") {
        try { return Promise.resolve(window.nicheProxyUrl(target)); } catch (e) {}
    }
    return Promise.resolve(null);
}


const TRUFFLED_COVER_NAMES = new Set([
    "1", "1.5.2", "10", "12", "1v1", "2048", "3", "30", "3f", "WIJ", "YOMI", "academytale", "achieve", "adgac", "adofai", "adventure",
    "aman", "amaze", "among", "angry", "angrybirdsonline", "anton", "archer", "arthursnight", "avh", "bad", "badice1", "badice2", "badice3", "badp", "badt", "bake",
    "bal", "baldi", "baldiplus", "baldire", "balls", "banjokazooie", "bart", "bartbash", "basebros", "basket", "basketbro", "basketstars", "bbe", "bday", "beatblock", "bendy",
    "ber", "bfdia5b", "bfs", "bit", "blackhole", "blackjack", "blo2", "blo3", "blo5", "blo6", "blood", "bloons", "bloxorz", "blue", "boilambeternal", "bomberman",
    "bomberman2", "bopcity", "boxing", "breath", "btd4", "buck", "burger", "burrito", "capuchin", "caseoh", "celeste", "cheese", "christmas", "class", "clover", "cluster",
    "coffee", "cookie", "cookingmama", "cookingmama2", "cookingmama3", "crash1", "crash2", "crash3", "crazyca", "crossy", "cruelty", "crystal", "cs08", "csgo", "cup", "cus",
    "custom", "cut1", "cut2", "daddy", "dadish", "dadish2", "dadish3", "dadish3d", "daily", "dan", "deadp", "deadseat", "deadta", "death", "deltarune", "deltatr",
    "diablo", "diceamillion", "dino", "doge", "dogeminer2", "domekeeper", "dont", "donut", "doodle", "doom", "doom2", "doom3", "doom64", "dread", "driftboss", "drive",
    "drmario", "duck1", "duck2", "duck3", "duck4", "duck5", "ducklife6", "ducklife7", "ducklifeadc", "dumb", "eggycar", "em", "epic", "escape2", "fallout", "fallout2",
    "fancy2", "fear", "ffvii", "fire1", "fire2", "fire3", "fire4", "fish", "flapp", "flip", "flying", "fnac", "fnac2", "fnae", "fnaf2", "fnaf4",
    "fnafworld", "fnaw", "fne", "fnf", "footbros", "fpa1", "fpa3", "fred", "freeze", "fused240", "gabriel", "gachalife", "gachaverse", "gate2", "gd", "getaway",
    "gettin", "glad", "gold", "google", "gotobed", "gran2", "gran3", "granny", "gravity", "grey", "gta", "gta2", "gta3", "gtag", "gtaiv", "gtasan",
    "gun", "gun2", "gun3", "guns", "halflife", "happy", "hit", "hlof", "hollow", "hollowween", "hot", "house", "human", "hunt", "icebaby2", "idle",
    "iroonlung", "jammer", "jeb", "jeffys", "jelly", "jet", "jumbo", "karlson", "karlson2d", "kart", "kil", "kind1", "kind2", "kind3", "kirbysoftandwet", "lacey",
    "lbp", "learn1", "learn2", "learn3", "learni", "legostarwars", "level", "lil", "line", "little2", "madness", "mania", "marioparty1", "marioparty2", "marioparty3", "mcpe",
    "meat", "megaman", "melon", "milk", "minese", "mineseplu", "minus3", "mk64", "mk7", "mkds", "monk", "monkb", "monkey", "moto", "mytear", "nazi",
    "ngon", "ninja", "nodebuster", "nsmb", "nso", "nubby", "omnomrun", "omori", "oneshot", "orange", "oshi", "osu", "overburden", "ovo", "ovo2", "ovodi",
    "pacman", "pacmanworld", "pacmanworld2", "paintgal", "paperio2", "papermario", "papers", "parappa2", "path", "paws", "peaksofyore", "peggle", "peoplepg", "pixelgun", "pizza", "pizzatower",
    "pokemonacademy", "pokemonfirered", "poly", "portal", "postal", "pre", "pts", "pvz", "pvz2", "quake", "quakeii", "quakeiii", "quiz", "raft", "raft1", "raft2",
    "raldi", "rapper", "rayman", "repo", "rerun", "res1", "res2", "retro", "retroc", "reup", "riddle1", "riddle2", "riddle3", "riddle4", "riddle5", "riddletr",
    "riddletr2", "road", "roadcity", "robo", "roof1", "roof2", "rot", "run1", "run2", "run3", "runaway", "saihatestation", "sand", "sanicball", "shift", "silk",
    "sister", "ski", "slender", "slendy", "sli", "slienthill", "slime", "slope", "slow", "sm64", "smashkarts", "smb", "smgds", "snow", "snowio", "soccer",
    "soccerra", "solar", "soli", "sonic1", "sonic2", "sonic3", "sonic3dblast", "sonic4", "soniccd", "sonicexe", "sonicjam", "sonicr", "space", "speed", "spelunkyclassic", "splash",
    "ssf2", "ssm", "starbound", "stardew", "stick", "stickman", "stickwar", "sub", "super-falling-fred", "superhot", "supermonkey", "superoliverworld", "supersmash", "survivorio", "swn", "taiko",
    "tanukisunset", "tat", "tboi", "tboir", "tboiw", "ten", "ter", "tet", "tetriss", "thatsnot", "tim1", "tim2", "tim3", "time", "ting", "tiny",
    "tloz", "to", "tomb", "tomo", "touhou", "tube", "tung", "udy", "uertale", "ultra", "ultrapool", "unnamed", "untitled", "vampire", "vex", "vex2",
    "vex3", "vex4", "vex5", "vex6", "vex7", "vex8", "vice", "wariowarediy", "wbwwb", "web", "witches", "world", "worldcup", "wrdd", "yandere", "yoked",
    "yumi"
]);

const CKV_URL = "https://raw.githack.com/carbonicality/ChickenKingsVault/main";
const CKV_ICONS_URL = "https://cdn.jsdelivr.net/gh/carbonicality/ChickenKingsVault@main";

const LAST_GAME_KEY = "niche-last-game";
const RESUME_GAME_KEY = "niche-resume-game";

function rememberLastGame(game) {
    if (!game || !game.url) return;
    try {
        localStorage.setItem(LAST_GAME_KEY, JSON.stringify({
            title: game.title || "Game",
            cover: game.cover && game.cover !== FALLBACK_IMAGE ? game.cover : "",
            url: game.url,
            source: game.source === "Lumin" ? "Direct" : (game.source || "")
        }));
    } catch (e) {}
}

function resumeLastGame() {
    let wanted = false;
    try {
        const flag = JSON.parse(localStorage.getItem(RESUME_GAME_KEY) || "null");
        localStorage.removeItem(RESUME_GAME_KEY);
        wanted = !!flag && typeof flag.t === "number" && Date.now() - flag.t < 60000;
    } catch (e) {
        return;
    }
    if (!wanted) return;

    let last = null;
    try { last = JSON.parse(localStorage.getItem(LAST_GAME_KEY) || "null"); } catch (e) { return; }
    if (!last || !last.url) return;

    let ticks = 0;
    const timer = setInterval(() => {
        ticks += 1;
        if (ticks > 160) { clearInterval(timer); return; }
        const sdk = window.__nicheLumi;
        if (!sdk || !sdk.loaded || !sdk.games || !sdk.games.length) return;
        clearInterval(timer);
        let index = sdk.games.findIndex((g) => g.url === last.url && g.title === last.title);
        let game = index >= 0 ? sdk.games[index] : null;
        if (!game) {
            game = { title: last.title || "Game", cover: last.cover || "", url: last.url, source: last.source || "Direct" };
            sdk.games.push(game);
            index = sdk.games.length - 1;
        }
        sdk.loadGame(sdk._gameId(game, index));
    }, 250);
}

class LumiSDK {
    static urlCache = new Map();
    static htmlCache = new Map();
    constructor() {
        this.games = [];
        this.filteredGames = [];
        this.currentPage = 1;
        this.currentSearch = "";
        this.currentSource = "All";
        this.currentGameUrl = "";
        this.currentGameHtml = "";
        this.currentGameTitle = "game";
        this.loaded = false;

        this.config = {
            container: '#games',
            columns: 8,
            rows: 4,
            gamesPerPage: 32,
            fontFamily: "'Inter', 'Poppins', 'Segoe UI', sans-serif"
        };

        this.colors = {
            menuBackground: "transparent", gameBackground: "red", text: "#ffffff",
            searchBackground: "transparent", searchBorder: "#222", searchFocus: "#555",
            dropdownBackground: "#0a0a0a", dropdownBorder: "#222", cardBackground: "#050505",
            cardBorder: "#1a1a1a", cardHoverBorder: "#444", badgeBackground: "rgba(0,0,0,0.9)",
            badgeText: "#ffffff", randomBtnBg: "#ffffff", randomBtnText: "#000000",
            randomBtnHover: "#e0e0e0", pageBtnBg: "#0a0a0a", pageBtnText: "#ffffff",
            pageBtnBorder: "#222", pageBtnActiveBg: "#ffffff", pageBtnActiveText: "#000000",
            actionBtnBorder: "#333", backBtnBg: "#aa2e25", backBtnHover: "#d32f2f",
            backBtnText: "#ffffff", downloadBtnBg: "#000000", downloadBtnHover: "#1a1a1a",
            downloadBtnText: "#ffffff", blankBtnBg: "#000000", blankBtnHover: "#1a1a1a",
            blankBtnText: "#ffffff", fullscreenBtnBg: "#0a0a0a", fullscreenBtnHover: "#1a1a1a",
            fullscreenBtnText: "#ffffff"
        };
    }

    async init(options = {}) {
        this.config = { ...this.config, ...options };
        if (options.colors) {
            this.colors = { ...this.colors, ...options.colors };
        }

        try {
            if (!this.loaded) {
                await this.loadGames();
                this.loaded = true;
            }
        } catch (err) {
            if (typeof options.onError === 'function') {
                options.onError(err);
                return;
            }
            throw err;
        }

        if (options.headless || !options.container) {
            if (typeof options.onReady === 'function') options.onReady();
            return;
        }

        this.container = document.querySelector(this.config.container);
        if (!this.container) {
            if (typeof options.onReady === 'function') options.onReady();
            return;
        }

        this.injectStyles();
        this.buildUI();
        this.applyFilters();

        if (typeof options.onReady === 'function') options.onReady();
    }

    _gameId(game, index) {
        const slug = (game.title || '').toLowerCase().replace(/[^a-z0-9]/g, '');
        return `${game.source}_${index}_${slug}`;
    }

    async getGames(options = {}) {
        if (!this.loaded) {
            await this.init({ headless: true });
        }

        const page = options.page || 1;
        const limit = options.limit || 50;
        const q = (options.q || "").toLowerCase().trim();

        let filtered = this.games;
        if (q) {
            filtered = this.games.filter(g => g.title.toLowerCase().includes(q));
        }

        const totalPages = Math.ceil(filtered.length / limit);
        const start = (page - 1) * limit;
        const pageGames = filtered.slice(start, start + limit);

        return {
            games: pageGames.map((g) => {
                const globalIndex = this.games.indexOf(g);
                return {
                    id: this._gameId(g, globalIndex),
                    name: g.title,
                    image_token: g.cover,
                    url: g.url,
                    source: g.source
                };
            }),
            pages: totalPages || 1
        };
    }

    async getImageUrl(image_token) {
        if (!image_token) return FALLBACK_IMAGE;
        return image_token;
    }

    prepareGameHtml(htmlText, game, url) {
        const defaultHtmlUrl = game.source === 'GNMath' ? GNMATH_HTML : game.source === 'Daknux' ? DAKNUX_HTML : game.source === 'Truffled' ? TRUFFLED_BASE : UGS_HTML_URL1;
        const defaultCoverUrl = game.source === 'GNMath' ? GNMATH_COVER : game.source === 'Daknux' ? DAKNUX_COVER : UGS_HTML_URL1.replace('/ugs-1@main', '/ugs-covers@main');

        htmlText = htmlText
            .replace(/{HTML_URL1}/gi, UGS_HTML_URL1)
            .replace(/%7BHTML_URL1%7D/gi, UGS_HTML_URL1)
            .replace(/{HTML_URL2}/gi, UGS_HTML_URL2)
            .replace(/%7BHTML_URL2%7D/gi, UGS_HTML_URL2)
            .replace(/{HTML_URL3}/gi, UGS_HTML_URL3)
            .replace(/%7BHTML_URL3%7D/gi, UGS_HTML_URL3)
            .replace(/{HTML_URL}/gi, defaultHtmlUrl)
            .replace(/%7BHTML_URL%7D/gi, defaultHtmlUrl)
            .replace(/{COVER_URL}/gi, defaultCoverUrl)
            .replace(/%7BCOVER_URL%7D/gi, defaultCoverUrl);

        htmlText = htmlText.replace(/(src|href|action|data)=(['"])\/([^/])/gi, '$1=$2$3');

        const baseUrl = url.substring(0, url.lastIndexOf('/') + 1);

        if (!/<base\b[^>]*>/i.test(htmlText)) {
            const baseTag = `<base href="${baseUrl}">`;
            if (htmlText.match(/<head[^>]*>/i)) {
                htmlText = htmlText.replace(/(<head[^>]*>)/i, `$1\n    ${baseTag}`);
            } else {
                htmlText = `${baseTag}\n${htmlText}`;
            }
        }





        let effectiveBase = url;
        const baseMatch = htmlText.match(/<base\b[^>]*\bhref\s*=\s*(['"])([^'"]*)\1/i);
        if (baseMatch && baseMatch[2]) {
            try { effectiveBase = new URL(baseMatch[2], url).href; } catch (e) {}
        }
        const urlPatch = `<script>try{Object.defineProperty(document,"URL",{configurable:true,get:function(){return ${JSON.stringify(effectiveBase)};}});}catch(e){}</script>`;
        if (/<head[^>]*>/i.test(htmlText)) {
            htmlText = htmlText.replace(/(<head[^>]*>)/i, `$1${urlPatch}`);
        } else if (/<html[^>]*>/i.test(htmlText)) {
            htmlText = htmlText.replace(/(<html[^>]*>)/i, `$1${urlPatch}`);
        } else {
            htmlText = urlPatch + htmlText;
        }

        return htmlText;
    }

    async warmGame(game) {
        if (!game || game._html || game._warming) return;
        if (game.source === "Lumin") return;
        if (game._resolvedUrl && LumiSDK.htmlCache.has(game._resolvedUrl)) {
            game._html = LumiSDK.htmlCache.get(game._resolvedUrl);
            return;
        }
        game._warming = true;
        try {
            let url = game.url;
            if (game.source === "Lumin") {
                const playUrl = await this.resolveLuminUrl(game.url);
                if (!playUrl) return;
                game._resolvedUrl = playUrl;
                url = playUrl;
            }
            const response = await fetch(url);
            game._html = this.prepareGameHtml(await response.text(), game, url);
            LumiSDK.htmlCache.set(url, game._html);
            if (LumiSDK.htmlCache.size > 20) {
                LumiSDK.htmlCache.delete(LumiSDK.htmlCache.keys().next().value);
            }
        } catch (e) {}
    }

    async loadGame(id) {
        if (!this.loaded) {
            await this.init({ headless: true });
        }

        let game = this.games.find((g, i) => this._gameId(g, i) === id);
        if (!game) {
            console.error("Game not found:", id);
            return null;
        }
        this.currentGameId = id;
        this.currentGameIsLumin = game.source === "Lumin";
        this.currentGameIsProxyable = game.source === "Lumin" || game.source === "CKV";

        if (game.source === "Lumin") {
            const playUrl = await this.resolveLuminUrl(game.url);
            if (!playUrl) {
                console.error("Lumin game failed to resolve:", id);
                return null;
            }
            game = { ...game, url: playUrl };
        }

        // Only Lumin and CKV games are proxied; everything else loads directly.
        if (this.currentGameIsProxyable) {
            game._proxiedUrl = null;
            if (proxyGamesOn()) {
                try {
                    game._proxiedUrl = await proxiedGameUrl(game.url);
                } catch (e) {}
            }
        }

        let targetIframe;
        let playerWrapper = document.querySelector('.lumin-player');

        if (this.gameView && this.iframe) {
            targetIframe = this.iframe;
            this.menuView.style.display = 'none';
            this.gameView.style.display = 'block';
            this.currentGameUrl = game.url;
            this.currentGameTitle = game.title || "game";
        } else {
            if (!playerWrapper) {
                playerWrapper = document.createElement('div');
                playerWrapper.className = 'lumin-player';
                playerWrapper.style.cssText = 'position:fixed;inset:0;background:#000;z-index:9999;display:none;';

                const flyout = document.createElement('div');
                flyout.className = 'lumin-player-flyout';
                flyout.style.cssText = 'position:absolute;inset:0;background:#000;';

                targetIframe = document.createElement('iframe');
                targetIframe.className = 'lumin-player-iframe';
                targetIframe.style.cssText = 'width:100%;height:100%;border:none;background:#000;';
                targetIframe.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-pointer-lock allow-forms allow-popups allow-modals allow-downloads');
                targetIframe.setAttribute('allowfullscreen', 'true');

                const closeBtn = document.createElement('button');
                closeBtn.className = 'lumin-player-close';
                closeBtn.innerHTML = '&times;';
                closeBtn.style.cssText = 'position:absolute;top:20px;right:20px;width:40px;height:40px;background:#fff;color:#000;border:none;border-radius:50%;font-size:24px;cursor:pointer;z-index:10000;display:flex;align-items:center;justify-content:center;';
                closeBtn.onclick = () => {
                    playerWrapper.style.display = 'none';
                    targetIframe.srcdoc = '';
                    targetIframe.src = '';
                };

                const backBtn = document.createElement('button');
                backBtn.className = 'lumin-player-back';
                backBtn.innerHTML = '&#8592;';
                backBtn.style.cssText = 'position:absolute;top:20px;left:20px;width:40px;height:40px;background:#fff;color:#000;border:none;border-radius:50%;font-size:24px;cursor:pointer;z-index:10000;display:flex;align-items:center;justify-content:center;';
                backBtn.onclick = () => {
                    playerWrapper.style.display = 'none';
                    targetIframe.srcdoc = '';
                    targetIframe.src = '';
                };

                const fsBtn = document.createElement('button');
                fsBtn.className = 'lumin-player-fullscreen';
                fsBtn.innerHTML = '&#9974;';
                fsBtn.style.cssText = 'position:absolute;top:20px;left:70px;width:40px;height:40px;background:#fff;color:#000;border:none;border-radius:50%;font-size:20px;cursor:pointer;z-index:10000;display:flex;align-items:center;justify-content:center;';
                fsBtn.onclick = () => {
                    try {
                        if (document.fullscreenElement) document.exitFullscreen();
                        else if (playerWrapper.requestFullscreen) playerWrapper.requestFullscreen();
                    } catch {}
                };

                flyout.appendChild(targetIframe);
                flyout.appendChild(closeBtn);
                flyout.appendChild(backBtn);
                flyout.appendChild(fsBtn);
                playerWrapper.appendChild(flyout);
                document.body.appendChild(playerWrapper);
            } else {
                targetIframe = playerWrapper.querySelector('.lumin-player-iframe');
            }
            playerWrapper.style.display = 'block';
        }

        rememberLastGame(game);
        this.updateProxyHint();

        if (game._proxiedUrl) {
            this.currentGameUrl = game._proxiedUrl;
            this.currentGameHtml = "";
            targetIframe.removeAttribute("srcdoc");
            targetIframe.src = game._proxiedUrl;
            return game._proxiedUrl;
        }

        if (game._html) {
            this.currentGameHtml = game._html;
            targetIframe.srcdoc = game._html;
            return game._resolvedUrl || game.url;
        }

        try {
            const response = await fetch(game.url);
            game._html = this.prepareGameHtml(await response.text(), game, game.url);
            this.currentGameHtml = game._html;
            targetIframe.srcdoc = game._html;
        } catch (e) {
            targetIframe.src = game.url;
        }

        return game.url;
    }

    injectStyles() {
        if (document.getElementById('lumi-styles')) {
            document.getElementById('lumi-styles').remove();
        }

        const c = this.colors;
        const style = document.createElement('style');
        style.id = 'lumi-styles';

        style.innerHTML = `
            .lumi-wrapper { font-family: ${this.config.fontFamily}; background: ${c.menuBackground}; color: ${c.text}; width: 100vw; height: 100vh; padding: 2vh 2vw; box-sizing: border-box; display: flex; flex-direction: column; }
            .lumi-wrapper *, .lumi-wrapper *::before, .lumi-wrapper *::after { box-sizing: border-box; }
            .lumi-menu-view { display: flex; flex-direction: column; height: 100%; width: 100%; }
            .lumi-header { flex-shrink: 0; display: flex; gap: 1vw; margin-bottom: 2vh; align-items: center; }
            .lumi-search { flex-grow: 1; padding: 1.5vh 1.5vw; border: 1px solid ${c.searchBorder}; border-radius: 8px; background: ${c.searchBackground}; color: ${c.text}; font-size: max(14px, 1vw); outline: none; transition: all 0.3s ease; }
            .lumi-search:focus { border-color: ${c.searchFocus}; }
            .lumi-search::placeholder { color: #666; }
            .lumi-source-select { padding: 1.5vh 1.5vw; border: 1px solid ${c.dropdownBorder}; border-radius: 8px; background: ${c.dropdownBackground}; color: ${c.text}; font-size: max(14px, 1vw); outline: none; cursor: pointer; transition: all 0.3s ease; }
            .lumi-source-select:hover { filter: brightness(1.2); }
            .lumi-btn { background: ${c.randomBtnBg}; color: ${c.randomBtnText}; border: none; padding: 1.5vh 2vw; border-radius: 8px; cursor: pointer; font-size: max(13px, 0.9vw); font-weight: 700; transition: all 0.2s ease; text-transform: uppercase; }
            .lumi-btn:hover { background: ${c.randomBtnHover}; transform: translateY(-2px); }
            .lumi-btn:disabled { cursor: default; transform: none; }
            .lumi-btn:active { transform: translateY(1px); }
            .lumi-grid { flex-grow: 1; display: grid; grid-template-columns: repeat(${this.config.columns}, 1fr); grid-template-rows: repeat(${this.config.rows}, 1fr); gap: 1.5vh 1vw; min-height: 0; }
            .lumi-game-card { background: ${c.cardBackground}; border-radius: 12px; overflow: hidden; position: relative; transition: all 0.2s ease; cursor: pointer; border: 1px solid ${c.cardBorder}; width: 100%; height: 100%; }
            .lumi-game-card:hover { transform: scale(1.02); border-color: ${c.cardHoverBorder}; box-shadow: 0 10px 30px rgba(0,0,0,0.8); z-index: 10; }
            .lumi-game-img { width: 100%; height: 100%; object-fit: cover; transition: all 0.3s ease; }
            .lumi-noimg { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; text-align: center; padding: 12px; font-weight: 700; font-size: max(12px, 0.9vw); color: #fff; background: linear-gradient(135deg, #1a2b4a 0%, #0a0a0a 100%); }
            .lumi-game-card:hover .lumi-game-img { filter: brightness(0.6); transform: scale(1.05); }
            .lumi-badge { position: absolute; top: 8px; right: 8px; background: ${c.badgeBackground}; color: ${c.badgeText}; font-size: max(9px, 0.7vw); font-weight: 700; padding: 4px 8px; border-radius: 6px; z-index: 2; border: 1px solid #333; text-transform: uppercase; }
            .lumi-game-title-overlay { position: absolute; bottom: 0; left: 0; width: 100%; background: linear-gradient(to top, #000 0%, rgba(0,0,0,0.9) 60%, transparent 100%); color: ${c.text}; padding: 20px 10px 10px 10px; font-size: max(12px, 0.9vw); font-weight: 700; text-align: center; opacity: 0; transition: opacity 0.2s ease; pointer-events: none; z-index: 2; }
            .lumi-game-card:hover .lumi-game-title-overlay { opacity: 1; }
            .lumi-pagination { flex-shrink: 0; display: flex; justify-content: center; gap: 0.5vw; margin-top: 2vh; }
            .lumi-page-btn { padding: 1vh 1.5vw; border: 1px solid ${c.pageBtnBorder}; background: ${c.pageBtnBg}; color: ${c.pageBtnText}; border-radius: 8px; cursor: pointer; transition: all 0.2s ease; font-weight: 600; font-size: max(13px, 0.9vw); }
            .lumi-page-btn:hover { filter: brightness(1.2); }
            .lumi-page-btn.active { background: ${c.pageBtnActiveBg}; color: ${c.pageBtnActiveText}; border-color: ${c.pageBtnActiveBg}; }
            .lumi-game-view { display: none; position: fixed; inset: 0; width: 100vw; height: 100vh; background: ${c.gameBackground}; overflow: hidden; border: 0; border-radius: 0; z-index: 9999; }
            .lumi-iframe { width: 100%; height: 100%; border: none; background: transparent; }
            .lumi-toolbar { position: absolute; top: 12px; left: 12px; display: flex; align-items: center; gap: 8px; z-index: 10; }
            .lumi-action-btn { width: 42px; height: 42px; padding: 0; border: 1px solid ${c.actionBtnBorder}; border-radius: 10px; cursor: pointer; display: flex; align-items: center; justify-content: center; transition: all 0.2s ease; }
            .lumi-action-btn svg { width: 21px; height: 21px; fill: none; stroke: currentColor; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; pointer-events: none; }
            .lumi-back-btn { background: ${c.backBtnBg}; color: ${c.backBtnText}; }
            .lumi-back-btn:hover { background: ${c.backBtnHover}; }
            .lumi-fullscreen-btn { background: ${c.fullscreenBtnBg}; color: ${c.fullscreenBtnText}; }
            .lumi-fullscreen-btn:hover { background: ${c.fullscreenBtnHover}; }
            .lumi-proxy-hint { position: absolute; left: 50%; bottom: 4px; transform: translateX(-50%); z-index: 20; padding: 3px 8px; border-radius: 999px; border: 1px solid var(--niche-border, rgba(255,255,255,.16)); background: color-mix(in srgb, var(--niche-card, #050505) 82%, transparent); color: var(--niche-text, #cfd8e3); font: 600 10px/1.1 system-ui, -apple-system, 'Segoe UI', sans-serif; letter-spacing: .02em; opacity: .5; cursor: pointer; display: none; backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px); }
            .lumi-proxy-hint:hover { opacity: 1; border-color: var(--niche-accent, #4A9BE1); color: var(--niche-accent, #4A9BE1); background: color-mix(in srgb, var(--niche-card, #050505) 92%, transparent); }
            .lumi-proxy-hint:active { transform: translateX(-50%) translateY(1px); }
        `;

        document.head.appendChild(style);
    }

    buildUI() {
        this.container.innerHTML = `
            <div class="lumi-wrapper" id="lumi-main-wrapper">
                <div class="lumi-menu-view">
                    <div class="lumi-header">
                        <select class="lumi-source-select">
                            <option value="All">All Sources</option>
                            <option value="Lumin">Lumin</option>
                            <option value="CKV">Chicken Kings Vault</option>
                            <option value="GNMath">GNMath</option>
                            <option value="UGS">UGS</option>
                            <option value="Daknux">Daknux</option>
                            <option value="Nebula">Nebula</option>
                            <option value="Truffled">Truffled</option>
                        </select>
                        <input type="text" class="lumi-search" placeholder="Search games...">
                        <button class="lumi-btn lumi-count" disabled>… games</button>
                    </div>
                    <div class="lumi-grid"></div>
                    <div class="lumi-pagination"></div>
                </div>
                <div class="lumi-game-view">
                    <div class="lumi-toolbar">
                        <button class="lumi-action-btn lumi-back-btn" aria-label="Back" title="Back">
                            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>
                        </button>
                        <button class="lumi-action-btn lumi-fullscreen-btn" aria-label="Fullscreen" title="Fullscreen">
                            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M16 3h3a2 2 0 0 1 2 2v3"/><path d="M3 16v3a2 2 0 0 0 2 2h3"/><path d="M21 16v3a2 2 0 0 1-2 2h-3"/></svg>
                        </button>
                    </div>
                    <iframe class="lumi-iframe" src="" sandbox="allow-scripts allow-same-origin allow-pointer-lock allow-forms" allowfullscreen></iframe>
                    <button class="lumi-proxy-hint" type="button" title="Load this game through the proxy">Blocked? Proxy the game</button>
                </div>
            </div>
        `;

        this.wrapper = this.container.querySelector('#lumi-main-wrapper');
        this.menuView = this.container.querySelector('.lumi-menu-view');
        this.grid = this.container.querySelector('.lumi-grid');
        this.pagination = this.container.querySelector('.lumi-pagination');
        this.searchInput = this.container.querySelector('.lumi-search');
        this.sourceSelect = this.container.querySelector('.lumi-source-select');
        this.gameCount = this.container.querySelector('.lumi-count');

        this.gameView = this.container.querySelector('.lumi-game-view');
        this.iframe = this.container.querySelector('.lumi-iframe');
        this.backBtn = this.container.querySelector('.lumi-back-btn');
        this.fullscreenBtn = this.container.querySelector('.lumi-fullscreen-btn');
        this.proxyHint = this.container.querySelector('.lumi-proxy-hint');

        this.searchInput.addEventListener('input', (e) => {
            this.currentSearch = e.target.value;
            this.applyFilters();
        });

        this.sourceSelect.addEventListener('change', (e) => {
            this.currentSource = e.target.value;
            this.applyFilters();
        });

        this.backBtn.addEventListener('click', () => this.closeGame());

        if (this.proxyHint) {
            this.proxyHint.addEventListener('click', () => this.proxyCurrentGame());
        }

        this.fullscreenBtn.addEventListener('click', () => {
            if (this.gameView.requestFullscreen) {
                this.gameView.requestFullscreen();
            } else if (this.gameView.webkitRequestFullscreen) {
                this.gameView.webkitRequestFullscreen();
            } else if (this.iframe.requestFullscreen) {
                this.iframe.requestFullscreen();
            }
        });
    }

    cleanPath(path) {
        if (!path) return '';
        return path
            .replace(/%7BHTML_URL%7D\//gi, '')
            .replace(/{HTML_URL}\//gi, '')
            .replace(/%7BCOVER_URL%7D\//gi, '')
            .replace(/^\//, '');
    }

    async ensureLuminReady() {
        if (this._luminReady) return;
        if (!window.Lumin) throw new Error("Lumin SDK not loaded");
        if (typeof window.Lumin.init === 'function') {
            const initP = (async () => {
                try {
                    await window.Lumin.init({ headless: true });
                } catch {
                    await new Promise((resolve, reject) => {
                        window.Lumin.init({ headless: true, onReady: resolve, onError: reject });
                    });
                }
            })();
            await Promise.race([
                initP,
                new Promise((_, reject) => setTimeout(() => reject(new Error("Lumin init timeout")), 20000))
            ]);
        }
        this._luminReady = true;
    }

    async resolveLuminUrl(id) {
        if (LumiSDK.urlCache.has(id)) return LumiSDK.urlCache.get(id);
        try { await this.ensureLuminReady(); } catch { return null; }
        try {
            if (typeof window.Lumin.getGameUrl === 'function') {
                const r = await window.Lumin.getGameUrl(id);
                const out = (typeof r === 'string') ? r : (r && r.url) || null;
                if (out) {
                    LumiSDK.urlCache.set(id, out);
                    if (LumiSDK.urlCache.size > 120) {
                        LumiSDK.urlCache.delete(LumiSDK.urlCache.keys().next().value);
                    }
                    return out;
                }
            }
        } catch {}
        return null;
    }

    prefetchVisible() {
        try {
            if (document.hidden) return;
            const idle = window.requestIdleCallback || function (fn) { return setTimeout(fn, 800); };
            idle(() => {
                try {
                    const cards = this.grid ? this.grid.querySelectorAll('.lumi-game-card') : [];
                    let n = 0;
                    for (const card of cards) {
                        if (n >= 3) break;
                        const game = card._game;
                        if (game && !game._html && !game._warming) {
                            n++;
                            this.warmGame(game);
                        }
                    }
                } catch (e) {}
            });
        } catch (e) {}
    }

    _truffledCover(title, url) {
        const slug = (v) => String(v || '').toLowerCase().replace(/\.html?$/i, '').replace(/[^a-z0-9]/g, '');
        let path = String(url || '');
        try { if (/^https?:/i.test(path)) path = new URL(path).pathname; } catch (e) {}
        const parts = path.split('/').filter(Boolean);
        const entry = parts.length ? parts[parts.length - 1] : '';
        const folder = parts.length > 1 ? parts[parts.length - 2] : '';
        const cands = [];
        const push = (v) => { const s = slug(v); if (s && cands.indexOf(s) === -1) cands.push(s); };
        push(title);
        push(folder);
        push(entry);
        cands.slice().forEach((s) => { if (s.endsWith('webport')) push(s.slice(0, -7)); });
        for (const c of cands) {
            if (TRUFFLED_COVER_NAMES.has(c)) return `${TRUFFLED_COVERS}/${c}.webp`;
        }
        for (const c of cands) {
            let best = '';
            for (const cover of TRUFFLED_COVER_NAMES) {
                if (cover.length >= 4 && c.startsWith(cover) && cover.length > best.length) best = cover;
            }
            if (best) return `${TRUFFLED_COVERS}/${best}.webp`;
        }
        return FALLBACK_IMAGE;
    }

    async loadGames() {
        let loadedGames = [];
        const fetchJSON = async (url) => {
            try {
                return await (await fetch(url)).json();
            } catch (e) {
                return [];
            }
        };
        const publish = () => {
            this.games = loadedGames
                .filter(game => game.url && game.title)
                .sort((a, b) => (b.source === "Lumin") - (a.source === "Lumin"));
            this.applyFilters();
        };

        try {
            const iconMap = {};
            try {
                const iconRes = await fetch(`${CKV_ICONS_URL}/games.json?t=${Date.now()}`);
                const iconJson = await iconRes.json();
                iconJson.forEach(g => {
                    const key = g.name.toLowerCase().replace(/[^a-z0-9]/g, '');
                    iconMap[key] = `${CKV_ICONS_URL}/gameimages/${g.img}`;
                });
            } catch (e) {}

            const apiUrl = `https://api.github.com/repos/carbonicality/ChickenKingsVault/contents/gamefiles/`;
            const res = await fetch(apiUrl);
            let json = await res.json();
            if (!Array.isArray(json)) json = [];
            let htmlFiles = json.filter(f => f.type === 'file' && f.name.endsWith('.html') && f.name !== 'index.html');
            const prettyFiles = htmlFiles.filter(f => /[A-Z\s]/.test(f.name));
            if (prettyFiles.length > 0) htmlFiles = prettyFiles;

            htmlFiles.forEach(f => {
                const normKey = f.name.replace('.html', '').toLowerCase().replace(/[^a-z0-9]/g, '');
                loadedGames.push({
                    title: f.name.replace('.html', ''),
                    cover: iconMap[normKey] || FALLBACK_IMAGE,
                    url: `${CKV_URL}/gamefiles/${f.name}`,
                    source: "CKV"
                });
            });
        } catch (e) {
            console.error('Failed CKV fetch:', e);
        }
        publish();

        const gnmathData = await fetchJSON(GNMATH_API);
        gnmathData.forEach(g => {
            const cleanUrlParam = this.cleanPath(g.url);
            const gameUrl = cleanUrlParam.includes('.') ? `${GNMATH_HTML}/${cleanUrlParam}` : `${GNMATH_HTML}/${cleanUrlParam}/index.html`;

            loadedGames.push({
                title: g.title || g.name,
                cover: g.cover ? `${GNMATH_COVER}/${this.cleanPath(g.cover)}` : FALLBACK_IMAGE,
                url: gameUrl,
                source: "GNMath"
            });
        });
        publish();

        const ugsData = await fetchJSON(UGS_API);
        ugsData.forEach(g => {
            let ugsHtmlBase = UGS_HTML_URL1;
            let rawUrl = g.url || "";

            if (rawUrl.includes("{HTML_URL2}") || g.repo === 'ugs-2') {
                ugsHtmlBase = UGS_HTML_URL2;
            } else if (rawUrl.includes("{HTML_URL3}") || g.repo === 'ugs-3') {
                ugsHtmlBase = UGS_HTML_URL3;
            }

            let finalCover = g.cover || g.image || "";
            finalCover = finalCover.replace(/{COVER_URL}/g, UGS_HTML_URL1.replace('/ugs-1@main', '/ugs-covers@main'));
            if (!finalCover.startsWith('http')) {
                finalCover = `${UGS_HTML_URL1}/${this.cleanPath(finalCover)}`;
            }

            let finalUrl = rawUrl
                .replace(/{HTML_URL1}/g, UGS_HTML_URL1)
                .replace(/{HTML_URL2}/g, UGS_HTML_URL2)
                .replace(/{HTML_URL3}/g, UGS_HTML_URL3);

            if (!finalUrl.startsWith('http')) {
                finalUrl = `${ugsHtmlBase}/${this.cleanPath(finalUrl)}`;
            }

            loadedGames.push({
                title: g.title || g.name,
                cover: finalCover || FALLBACK_IMAGE,
                url: finalUrl,
                source: "UGS"
            });
        });
        publish();

        const daknuxData = await fetchJSON(DAKNUX_API);
        daknuxData.forEach(g => {
            const cleanUrlParam = this.cleanPath(g.url);
            const gameUrl = cleanUrlParam.includes('.') ? `${DAKNUX_HTML}/${cleanUrlParam}/index.html` : `${DAKNUX_HTML}/${cleanUrlParam}/index.html`;

            loadedGames.push({
                title: g.title || g.name,
                cover: g.cover ? `${DAKNUX_COVER}/${this.cleanPath(g.cover)}` : FALLBACK_IMAGE,
                url: gameUrl,
                source: "Daknux"
            });
        });
        publish();

        const nebulaData = await fetchJSON(NEBULA_API);
        const nebulaGames = Array.isArray(nebulaData) ? nebulaData : (nebulaData.games || []);
        nebulaGames.forEach(g => {
            const file = g.file || "";
            if (!file) return;
            loadedGames.push({
                title: g.name || g.slug || "Unknown Game",
                cover: FALLBACK_IMAGE,
                url: `${NEBULA_BASE}/${file}`,
                source: "Nebula"
            });
        });
        publish();

        const truffledData = await fetchJSON(TRUFFLED_API);
        const truffledGames = Array.isArray(truffledData) ? truffledData : (truffledData.games || []);
        truffledGames.forEach((g) => {
            const raw = String(g.url || "");
            if (!raw) return;
            const url = raw.startsWith("http") ? raw : `${TRUFFLED_BASE}/${this.cleanPath(raw.replace(/^\/+/, ""))}`;
            loadedGames.push({
                title: g.name || g.title || "Unknown Game",
                cover: this._truffledCover(g.name || g.title || "", raw),
                url,
                source: "Truffled"
            });
        });
        publish();

        try {
            await this.ensureLuminReady();
            const luminResult = await Promise.race([
                window.Lumin.getGames({ limit: 999 }),
                new Promise((_, reject) => setTimeout(() => reject(new Error("Lumin timeout")), 25000))
            ]);
            const luminGames = luminResult.games || luminResult || [];
            luminGames.forEach((g) => {
                loadedGames.push({
                    title: g.name || g.title || "Unknown Game",
                    cover: FALLBACK_IMAGE,
                    url: g.id,
                    source: "Lumin",
                    image_token: g.image_token || ""
                });
            });
            publish();
            const pending = loadedGames.filter((g) => g.source === "Lumin" && g.image_token && g.cover === FALLBACK_IMAGE);
            const BATCH = 12;
            for (let i = 0; i < pending.length; i += BATCH) {
                await Promise.allSettled(pending.slice(i, i + BATCH).map(async (g) => {
                    try {
                        if (typeof window.Lumin.getImageUrl === 'function') {
                            const cover = await window.Lumin.getImageUrl(g.image_token);
                            if (cover) g.cover = cover;
                        }
                    } catch {}
                }));
                if (this.currentPage === 1) this.updateView();
            }
            this.updateView();
        } catch (e) {
            console.error('Failed Lumin fetch:', e);
        }
    }

    applyFilters() {
        const lowerQuery = this.currentSearch.toLowerCase();

        this.filteredGames = this.games.filter(game => {
            const matchesSearch = game.title.toLowerCase().includes(lowerQuery);
            const matchesSource = this.currentSource === "All" || game.source === this.currentSource;
            return matchesSearch && matchesSource;
        });

        this.currentPage = 1;
        this.updateView();
    }

    renderGrid() {
        if (!this.grid) return;
        this.grid.innerHTML = '';
        const start = (this.currentPage - 1) * this.config.gamesPerPage;
        const pageGames = this.filteredGames.slice(start, start + this.config.gamesPerPage);

        const fragment = document.createDocumentFragment();
        pageGames.forEach(game => {
            const card = document.createElement('div');
            card.className = 'lumi-game-card';
            const hasCover = game.cover && game.cover !== FALLBACK_IMAGE;
            card.innerHTML = `
                <span class="lumi-badge">${game.source}</span>
                ${hasCover ? `<img src="${game.cover}" alt="${game.title}" class="lumi-game-img" loading="lazy" onerror="this.src='${FALLBACK_IMAGE}'">` : `<div class="lumi-noimg">${game.title}</div>`}
                <div class="lumi-game-title-overlay">${game.title}</div>
            `;
            card._game = game;
            card.onclick = () => this.playGame(game);
            card.addEventListener("mouseenter", () => this.warmGame(game), { once: true });
            card.addEventListener("pointerdown", () => this.warmGame(game), { once: true });
            fragment.appendChild(card);
        });

        this.grid.appendChild(fragment);
        this.prefetchVisible();
    }

    renderPagination() {
        if (!this.pagination) return;
        this.pagination.innerHTML = '';
        const totalPages = Math.ceil(this.filteredGames.length / this.config.gamesPerPage);
        if (totalPages <= 1) return;

        const fragment = document.createDocumentFragment();

        const createBtn = (text, page, isActive = false) => {
            const btn = document.createElement('button');
            btn.className = `lumi-page-btn ${isActive ? 'active' : ''}`;
            btn.innerText = text;
            btn.onclick = () => {
                this.currentPage = page;
                this.updateView();
            };
            fragment.appendChild(btn);
        };

        if (this.currentPage > 1) createBtn('Prev', this.currentPage - 1);

        let startPage = Math.max(1, this.currentPage - 2);
        let endPage = Math.min(totalPages, startPage + 4);

        for (let i = startPage; i <= endPage; i++) {
            createBtn(i, i, i === this.currentPage);
        }

        if (this.currentPage < totalPages) createBtn('Next', this.currentPage + 1);

        this.pagination.appendChild(fragment);
    }

    updateView() {
        if (this.gameCount) this.gameCount.textContent = `${this.games.length} games`;
        this.renderGrid();
        this.renderPagination();
    }

    async playGame(game) {
        if (!game || !game.url) return;
        const now = Date.now();
        if (this._lastOpen && this._lastOpen.url === game.url && now - this._lastOpen.t < 1500) return;
        this._lastOpen = { url: game.url, t: now };
        this.loadGame(this._gameId(game, this.games.indexOf(game)));
    }

    updateProxyHint() {
        if (!this.proxyHint) return;
        const inGame = !!(this.gameView && this.gameView.style.display !== "none");
        const show = inGame && !!this.currentGameIsProxyable && !proxyGamesOn();
        this.proxyHint.style.display = show ? "block" : "none";
    }

    async proxyCurrentGame() {
        if (this._proxyingGame) return;
        this._proxyingGame = true;
        setProxyGames(true);
        if (this.proxyHint) {
            this.proxyHint.textContent = "Proxying…";
            this.proxyHint.style.display = "block";
        }
        try {
            if (this.currentGameId != null) await this.loadGame(this.currentGameId);
        } catch (e) {
            console.error("Proxy game failed:", e);
        } finally {
            this._proxyingGame = false;
            if (this.proxyHint) {
                this.proxyHint.textContent = "Blocked? Proxy the game";
                this.updateProxyHint();
            }
        }
    }

    downloadGame() {
        if (!this.currentGameHtml) {
            alert("This game cannot be downloaded directly (cross-origin restrictions or no source provided).");
            return;
        }

        const blob = new Blob([this.currentGameHtml], { type: 'text/html' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;

        const cleanTitle = this.currentGameTitle.replace(/[^a-z0-9]/gi, '_').toLowerCase();
        a.download = `${cleanTitle}.html`;

        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    closeGame() {
        if (document.fullscreenElement) {
            try { document.exitFullscreen(); } catch (e) {}
        }
        this.gameView.style.display = 'none';
        this.menuView.style.display = 'flex';
        this.iframe.removeAttribute('srcdoc');
        this.iframe.src = '';
        this.currentGameUrl = "";
        this.currentGameHtml = "";
        this.currentGameTitle = "game";
        this.currentGameId = null;
        this.currentGameIsLumin = false;
        this.currentGameIsProxyable = false;
        this.updateProxyHint();
    }
}

window.Lumin = new LumiSDK();
window.__nicheLumi = window.Lumin;
resumeLastGame();