// melune-omni-sources v2.2.0 (melune-ext/v1, strict ES2019)
// Flagship 11-platform music source, Source Workspace provider, multi-method login center & waterfall resolver.
// Strictly ES2019: zero optional chaining, zero nullish coalescing, zero Unicode property escapes.

module.exports = defineMelunePlugin({
  async setup(ctx) {
    var PLUGIN_ID = 'melune-omni-sources';
    var STORAGE_PREFS = 'omni.prefs.v1';
    var STORAGE_AUTH = 'omni.auth.v1';
    var STORAGE_DEV = 'omni.dev.v1';
    var STORAGE_COVERS = 'omni.covers.v2';
    var STORAGE_PLAYLISTS = 'omni.playlists.v1';

    var DESKTOP_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36';
    var MOBILE_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.2 Mobile/15E148 Safari/604.1';
    var NCM_PC_UA = 'Mozilla/5.0 (Windows NT 10.0; WOW64) AppleWebKit/537.36 (KHTML, like Gecko) Safari/537.36 Chrome/91.0.4472.164 NeteaseMusicDesktop/3.0.18.203152';
    var QQ_ANDROID_UA = 'QQMusic 20090008(android 14)';
    var BILI_REFERER = 'https://www.bilibili.com/';
    var EAPI_KEY = 'e82ckenh8dichen8';
    var DEFAULT_TVBOX_URL = 'https://bright-harbor.pages.dev/v1/tvbox.json';
    var DEFAULT_YT_BRIDGE = 'http://127.0.0.1:19876';

    var SOURCE_CATALOG = [
      { id: 'netease', label: '网易云', fullName: '网易云音乐', badge: '网易', desc: '直搜 · FLAC/320K 直连', searchable: true, playable: true, defaultOn: true },
      { id: 'qq', label: 'QQ音乐', fullName: 'QQ 音乐', badge: 'QQ', desc: '直搜 · 多节点 CDN 出流', searchable: true, playable: true, defaultOn: true },
      { id: 'bodian', label: '波点', fullName: '波点音乐', badge: '波点', desc: '酷我系免费曲库 · 无损直连', searchable: true, playable: true, defaultOn: true },
      { id: 'migu', label: '咪咕', fullName: '咪咕音乐', badge: '咪咕', desc: '热门版权直搜 · 直连取流', searchable: true, playable: true, defaultOn: true },
      { id: 'kuwo', label: '酷我', fullName: '酷我音乐', badge: '酷我', desc: '全库直搜 · 多档直链回退', searchable: true, playable: true, defaultOn: true },
      { id: 'yingxia', label: '映匣', fullName: '映匣多通道解灰', badge: '映匣', desc: '六通道跨源聚合解灰兜底', searchable: false, playable: true, defaultOn: true },
      { id: 'bilibili', label: 'B站音频', fullName: 'Bilibili 音频', badge: 'B站', desc: 'DASH Hi-Res / AAC 音轨', searchable: true, playable: true, defaultOn: true },
      { id: 'ytm', label: 'YouTube', fullName: 'YouTube / YTM 全站', badge: 'YT', desc: '全站 MV/Live/歌单 · M4A（需代理）', searchable: true, playable: true, defaultOn: false },
      { id: 'apple', label: 'Apple', fullName: 'Apple Music 目录', badge: 'AM', desc: '六区服热榜与目录 · 跨源出声', searchable: true, playable: false, defaultOn: false },
      { id: 'qishui', label: '汽水', fullName: '汽水音乐分享', badge: '汽水', desc: '免登录分享歌单与单曲解析', searchable: false, playable: false, defaultOn: true },
      { id: 'spotify', label: 'Spotify', fullName: 'Spotify 公开歌单', badge: 'SP', desc: '公开歌单/专辑直读（需代理）', searchable: false, playable: false, defaultOn: true }
    ];

    var SOURCE_MAP = {};
    for (var si = 0; si < SOURCE_CATALOG.length; si += 1) {
      SOURCE_MAP[SOURCE_CATALOG[si].id] = SOURCE_CATALOG[si];
    }

    var DEFAULT_ORDER = SOURCE_CATALOG.map(function (s) { return s.id; });
    var DEFAULT_ENABLED = {};
    for (var di = 0; di < SOURCE_CATALOG.length; di += 1) {
      DEFAULT_ENABLED[SOURCE_CATALOG[di].id] = SOURCE_CATALOG[di].defaultOn;
    }

    var APPLE_REGIONS = [
      { id: 'cn', label: '国区 CN' },
      { id: 'hk', label: '港区 HK' },
      { id: 'tw', label: '台区 TW' },
      { id: 'jp', label: '日区 JP' },
      { id: 'us', label: '美区 US' },
      { id: 'gb', label: '英区 UK' }
    ];

    var CURATED_CHARTS_BASE = [
      { id: 'ncm_19723756', platform: 'netease', targetId: '19723756', label: '云音乐飙升榜', sub: '网易云 · 每日急速升温', badge: '网易云', tone: 'rose', color: 'linear-gradient(135deg, #e11d48, #fb7185)', coverUrl: '' },
      { id: 'ncm_3778678', platform: 'netease', targetId: '3778678', label: '云音乐热歌榜', sub: '网易云 · 全网高热金曲', badge: '网易云', tone: 'rose', color: 'linear-gradient(135deg, #ea580c, #f97316)', coverUrl: '' },
      { id: 'ncm_3779629', platform: 'netease', targetId: '3779629', label: '云音乐新歌榜', sub: '网易云 · 每日新声首发', badge: '网易云', tone: 'rose', color: 'linear-gradient(135deg, #2563eb, #60a5fa)', coverUrl: '' },
      { id: 'qq_26', platform: 'qq', targetId: '26', label: 'QQ 热歌榜', sub: 'QQ音乐 · 全站高热单曲', badge: 'QQ音乐', tone: 'emerald', color: 'linear-gradient(135deg, #059669, #34d399)', coverUrl: '' },
      { id: 'qq_60', platform: 'qq', targetId: '60', label: '抖音热歌榜', sub: 'QQ音乐 · 短视频爆款', badge: '抖音榜', tone: 'emerald', color: 'linear-gradient(135deg, #db2777, #f472b6)', coverUrl: '' },
      { id: 'qq_62', platform: 'qq', targetId: '62', label: 'QQ 飙升榜', sub: 'QQ音乐 · 实时热度上升', badge: 'QQ音乐', tone: 'emerald', color: 'linear-gradient(135deg, #0ea5e9, #38bdf8)', coverUrl: '' },
      { id: 'bili_rank', platform: 'bilibili', targetId: '3', label: 'B站音乐总榜', sub: 'Bilibili · 音乐区总榜', badge: 'B站', tone: 'indigo', color: 'linear-gradient(135deg, #00a1d6, #fb7299)', coverUrl: '' },
      { id: 'apple_top', platform: 'apple', targetId: 'top50', label: 'Apple Top 50', sub: 'Apple Music 精选热榜', badge: 'Apple', tone: 'rose', color: 'linear-gradient(135deg, #fa243c, #a855f7)', coverUrl: '' }
    ];

    var HOT_KEYWORDS = ['周杰伦', '王菲', '陈奕迅', '林俊杰', '邓紫棋', 'YOASOBI', 'Taylor Swift', '粤语经典'];
    var HEALTH_TARGETS = ['netease', 'qq', 'bodian', 'migu', 'kuwo', 'bilibili', 'ytm', 'apple'];

    var MIXIN_KEY_ENC_TAB = [
      46, 47, 18, 2, 53, 8, 23, 32, 15, 50, 10, 31, 58, 3, 45, 35,
      27, 43, 5, 49, 33, 9, 42, 19, 29, 28, 14, 39, 12, 38, 41, 13,
      37, 48, 7, 16, 24, 55, 40, 61, 26, 17, 0, 1, 60, 51, 30, 4,
      22, 25, 54, 21, 56, 59, 6, 63, 57, 62, 11, 36, 20, 34, 44, 52
    ];

    var VER_RE = /(live|remaster|remastered|deluxe|acoustic|instrumental|karaoke|demo|remix|dj|伴奏|纯音乐|现场|重制|混音|翻唱)/i;

    function delay(ms) {
      return new Promise(function (resolve) { setTimeout(resolve, ms); });
    }

    function randHex(len, upper) {
      var chars = upper ? '0123456789ABCDEF' : '0123456789abcdef';
      var out = '';
      for (var i = 0; i < len; i += 1) {
        out += chars.charAt(Math.floor(Math.random() * 16));
      }
      return out;
    }

    function randUuid() {
      var h = randHex(32, false);
      return h.slice(0, 8) + '-' + h.slice(8, 12) + '-4' + h.slice(13, 16) + '-a' + h.slice(17, 20) + '-' + h.slice(20, 32);
    }

    function normalizeHttps(u) {
      var s = String(u || '').trim();
      if (!s) return '';
      if (s.indexOf('//') === 0) return 'https:' + s;
      return s.replace(/^http:\/\//i, 'https://');
    }

    function formatDuration(sec) {
      var n = Math.max(0, Math.round(Number(sec || 0)));
      if (!n) return '';
      var m = Math.floor(n / 60);
      var s = n % 60;
      return (m < 10 ? '0' + m : String(m)) + ':' + (s < 10 ? '0' + s : String(s));
    }

    function parseClockSec(text) {
      if (typeof text === 'number' && isFinite(text)) return Math.max(0, Math.round(text));
      var parts = String(text || '').trim().split(':').map(function (n) { return parseInt(n, 10) || 0; });
      if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
      if (parts.length === 2) return parts[0] * 60 + parts[1];
      return 0;
    }

    function cleanHtml(s) {
      return String(s || '')
        .replace(/<[^>]+>/g, '')
        .replace(/&nbsp;/g, ' ')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#39;|&#x27;|&apos;/gi, "'")
        .replace(/\s+/g, ' ')
        .trim();
    }

    function normCmp(s) {
      return String(s || '')
        .toLowerCase()
        .replace(/\([^)]*\)|\[[^\]]*\]|（[^）]*）|【[^】]*】|《[^》]*》/g, ' ')
        .replace(/[^0-9a-z\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]+/g, '')
        .trim();
    }

    function scoreTrackMatch(wantTitle, wantArtist, wantDur, candTitle, candArtist, candDur) {
      var wt = normCmp(wantTitle);
      var ct = normCmp(candTitle);
      if (!wt || !ct) return 0;
      if (VER_RE.test(String(wantTitle || '')) !== VER_RE.test(String(candTitle || ''))) {
        return 0;
      }
      var score = 0;
      if (ct === wt) score += 0.58;
      else if (wt.length >= 2 && (ct.indexOf(wt) >= 0 || wt.indexOf(ct) >= 0)) score += 0.4;
      else return 0;

      var primaryWa = normCmp(String(wantArtist || '').split(/[/、,&，]+/)[0] || '');
      var ca = normCmp(candArtist);
      if (primaryWa && ca) {
        if (ca.indexOf(primaryWa) >= 0 || primaryWa.indexOf(ca) >= 0) score += 0.3;
        else if (score < 0.55) return 0;
      }
      if (wantDur > 10 && candDur > 10) {
        var diff = Math.abs(wantDur - candDur);
        if (diff > 30) score -= 0.25;
        else if (diff <= 6) score += 0.12;
        else if (diff <= 15) score += 0.05;
      }
      return Math.max(0, Math.min(1, Number(score.toFixed(3))));
    }

    function collectSetCookies(res) {
      var out = [];
      if (res && Array.isArray(res.setCookies)) {
        for (var i = 0; i < res.setCookies.length; i += 1) out.push(String(res.setCookies[i] || ''));
      }
      if (res && res.headers) {
        var hdr = res.headers['set-cookie'] || res.headers['Set-Cookie'];
        if (hdr && out.length === 0) out.push(String(hdr));
      }
      return out;
    }

    function parseSetCookiesToMap(setCookies, existingMap) {
      var jar = existingMap instanceof Map ? new Map(existingMap) : new Map();
      var list = Array.isArray(setCookies) ? setCookies : setCookies ? [String(setCookies)] : [];
      for (var i = 0; i < list.length; i += 1) {
        var firstPart = String(list[i] || '').split(';')[0].trim();
        var eqIdx = firstPart.indexOf('=');
        if (eqIdx <= 0) continue;
        var name = firstPart.slice(0, eqIdx).trim();
        var val = firstPart.slice(eqIdx + 1).trim();
        if (!name || !val) continue;
        jar.set(name, val);
      }
      return jar;
    }

    function serializeCookieMap(jar) {
      var pairs = [];
      jar.forEach(function (v, k) { pairs.push(k + '=' + v); });
      return pairs.join('; ');
    }

    function extractCookieFromList(setCookies, name) {
      var jar = parseSetCookiesToMap(setCookies);
      if (jar.has(name)) return jar.get(name) || '';
      var lower = String(name || '').toLowerCase();
      var found = '';
      jar.forEach(function (v, k) {
        if (!found && k.toLowerCase() === lower) found = v;
      });
      return found;
    }

    function getTimeGreeting() {
      var h = new Date().getHours();
      if (h < 6) return '夜深了';
      if (h < 12) return '早安';
      if (h < 18) return '午后好';
      return '晚上好';
    }

    function pureMd5Hex(input) {
      if (ctx.crypto && typeof ctx.crypto.md5Hex === 'function') {
        return String(ctx.crypto.md5Hex(String(input || ''))).toLowerCase();
      }
      var str = unescape(encodeURIComponent(String(input || '')));
      var x = [];
      var len = str.length;
      for (var i = 0; i < len; i += 1) x[i >> 2] |= (str.charCodeAt(i) & 0xff) << ((i % 4) * 8);
      x[len >> 2] |= 0x80 << ((len % 4) * 8);
      var bitLen = len * 8;
      var wordCount = (((len + 8) >> 6) + 1) * 16;
      x[wordCount - 2] = bitLen & 0xffffffff;
      x[wordCount - 1] = Math.floor(bitLen / 4294967296);
      function add(a, b) {
        var lsw = (a & 0xffff) + (b & 0xffff);
        var msw = (a >> 16) + (b >> 16) + (lsw >> 16);
        return (msw << 16) | (lsw & 0xffff);
      }
      function rol(num, cnt) { return (num << cnt) | (num >>> (32 - cnt)); }
      function cmn(q, a, b, xk, s, t) { return add(rol(add(add(a, q), add(xk || 0, t)), s), b); }
      function ff(a, b, c, d, xk, s, t) { return cmn((b & c) | (~b & d), a, b, xk, s, t); }
      function gg(a, b, c, d, xk, s, t) { return cmn((b & d) | (c & ~d), a, b, xk, s, t); }
      function hh(a, b, c, d, xk, s, t) { return cmn(b ^ c ^ d, a, b, xk, s, t); }
      function ii(a, b, c, d, xk, s, t) { return cmn(c ^ (b | ~d), a, b, xk, s, t); }
      var a = 1732584193;
      var b = -271733879;
      var c = -1732584194;
      var d = 271733878;
      for (var k = 0; k < wordCount; k += 16) {
        var oa = a; var ob = b; var oc = c; var od = d;
        a = ff(a, b, c, d, x[k + 0], 7, -680876936); d = ff(d, a, b, c, x[k + 1], 12, -389564586);
        c = ff(c, d, a, b, x[k + 2], 17, 606105819); b = ff(b, c, d, a, x[k + 3], 22, -1044525330);
        a = ff(a, b, c, d, x[k + 4], 7, -176418897); d = ff(d, a, b, c, x[k + 5], 12, 1200080426);
        c = ff(c, d, a, b, x[k + 6], 17, -1473231341); b = ff(b, c, d, a, x[k + 7], 22, -45705983);
        a = ff(a, b, c, d, x[k + 8], 7, 1770035416); d = ff(d, a, b, c, x[k + 9], 12, -1958414417);
        c = ff(c, d, a, b, x[k + 10], 17, -42063); b = ff(b, c, d, a, x[k + 11], 22, -1990404162);
        a = ff(a, b, c, d, x[k + 12], 7, 1804603682); d = ff(d, a, b, c, x[k + 13], 12, -40341101);
        c = ff(c, d, a, b, x[k + 14], 17, -1502002290); b = ff(b, c, d, a, x[k + 15], 22, 1236535329);
        a = gg(a, b, c, d, x[k + 1], 5, -165796510); d = gg(d, a, b, c, x[k + 6], 9, -1069501632);
        c = gg(c, d, a, b, x[k + 11], 14, 643717713); b = gg(b, c, d, a, x[k + 0], 20, -373897302);
        a = gg(a, b, c, d, x[k + 5], 5, -701558691); d = gg(d, a, b, c, x[k + 10], 9, 38016083);
        c = gg(c, d, a, b, x[k + 15], 14, -660478335); b = gg(b, c, d, a, x[k + 4], 20, -405537848);
        a = gg(a, b, c, d, x[k + 9], 5, 568446438); d = gg(d, a, b, c, x[k + 14], 9, -1019803690);
        c = gg(c, d, a, b, x[k + 3], 14, -187363961); b = gg(b, c, d, a, x[k + 8], 20, 1163531501);
        a = gg(a, b, c, d, x[k + 13], 5, -1444681467); d = gg(d, a, b, c, x[k + 2], 9, -51403784);
        c = gg(c, d, a, b, x[k + 7], 14, 1735328473); b = gg(b, c, d, a, x[k + 12], 20, -1926607734);
        a = hh(a, b, c, d, x[k + 5], 4, -378558); d = hh(d, a, b, c, x[k + 8], 11, -2022574463);
        c = hh(c, d, a, b, x[k + 11], 16, 1839030562); b = hh(b, c, d, a, x[k + 14], 23, -35309556);
        a = hh(a, b, c, d, x[k + 1], 4, -1530992060); d = hh(d, a, b, c, x[k + 4], 11, 1272893353);
        c = hh(c, d, a, b, x[k + 7], 16, -155497632); b = hh(b, c, d, a, x[k + 10], 23, -1094730640);
        a = hh(a, b, c, d, x[k + 13], 4, 681279174); d = hh(d, a, b, c, x[k + 0], 11, -358537222);
        c = hh(c, d, a, b, x[k + 3], 16, -722521979); b = hh(b, c, d, a, x[k + 6], 23, 76029189);
        a = hh(a, b, c, d, x[k + 9], 4, -640364487); d = hh(d, a, b, c, x[k + 12], 11, -421815835);
        c = hh(c, d, a, b, x[k + 15], 16, 530742520); b = hh(b, c, d, a, x[k + 2], 23, -995338651);
        a = ii(a, b, c, d, x[k + 0], 6, -198630844); d = ii(d, a, b, c, x[k + 7], 10, 1126891415);
        c = ii(c, d, a, b, x[k + 14], 15, -1416354905); b = ii(b, c, d, a, x[k + 5], 21, -57434055);
        a = ii(a, b, c, d, x[k + 12], 6, 1700485571); d = ii(d, a, b, c, x[k + 3], 10, -1894986606);
        c = ii(c, d, a, b, x[k + 10], 15, -1051523); b = ii(b, c, d, a, x[k + 1], 21, -2054922799);
        a = ii(a, b, c, d, x[k + 8], 6, 1873313359); d = ii(d, a, b, c, x[k + 15], 10, -30611744);
        c = ii(c, d, a, b, x[k + 6], 15, -1560198380); b = ii(b, c, d, a, x[k + 13], 21, 1309151649);
        a = ii(a, b, c, d, x[k + 4], 6, -145523070); d = ii(d, a, b, c, x[k + 11], 10, -1120210379);
        c = ii(c, d, a, b, x[k + 2], 15, 718787259); b = ii(b, c, d, a, x[k + 9], 21, -343485551);
        a = add(a, oa); b = add(b, ob); c = add(c, oc); d = add(d, od);
      }
      var words = [a, b, c, d];
      var hex = '';
      var chs = '0123456789abcdef';
      for (var w = 0; w < 4; w += 1) {
        for (var j = 0; j < 4; j += 1) {
          var bv = (words[w] >>> (j * 8)) & 0xff;
          hex += chs.charAt((bv >>> 4) & 0x0f) + chs.charAt(bv & 0x0f);
        }
      }
      return hex;
    }

    // ---- Persistent State ----
    var dev = await ctx.storage.get(STORAGE_DEV, null);
    if (!dev || !dev.ncmDevId || !dev.guid) {
      dev = {
        ncmDevId: randHex(52, true),
        nmtid: randHex(32, false),
        guid: randHex(32, false),
        bodianDevId: randHex(32, false)
      };
      await ctx.storage.set(STORAGE_DEV, dev);
    }

    var savedPrefs = await ctx.storage.get(STORAGE_PREFS, null);
    var prefs = {
      enabled: Object.assign({}, DEFAULT_ENABLED, (savedPrefs && savedPrefs.enabled) || {}),
      order: Array.isArray(savedPrefs && savedPrefs.order) && savedPrefs.order.length ? savedPrefs.order.slice() : DEFAULT_ORDER.slice(),
      appleRegion: (savedPrefs && savedPrefs.appleRegion) || 'hk',
      enableHostSearch: savedPrefs && typeof savedPrefs.enableHostSearch === 'boolean' ? savedPrefs.enableHostSearch : true,
      enableHostResolver: savedPrefs && typeof savedPrefs.enableHostResolver === 'boolean' ? savedPrefs.enableHostResolver : true,
      preferLossless: savedPrefs && typeof savedPrefs.preferLossless === 'boolean' ? savedPrefs.preferLossless : true
    };
    for (var oi = 0; oi < DEFAULT_ORDER.length; oi += 1) {
      if (prefs.order.indexOf(DEFAULT_ORDER[oi]) === -1) prefs.order.push(DEFAULT_ORDER[oi]);
    }

    var savedAuth = await ctx.storage.get(STORAGE_AUTH, null);
    var auth = Object.assign({
      neteaseMusicU: '',
      neteaseUid: '',
      neteaseNickname: '',
      neteaseAvatar: '',
      neteaseVip: false,
      qqCookie: '',
      qqUin: '',
      qqKey: '',
      qqEncryptUin: '',
      qqLoginType: 0,
      qqNickname: '',
      qqAvatar: '',
      qqVipLabel: '',
      biliSessdata: '',
      biliMid: '',
      biliNickname: '',
      biliAvatar: '',
      biliVip: false,
      qishuiCookie: '',
      qishuiNickname: '',
      kuwoCred: '',
      kuwoCookie: '',
      kuwoNickname: '',
      miguCookie: '',
      miguNickname: '',
      ytBridgeUrl: '',
      ytCookie: '',
      ytLoggedIn: false,
      yingxiaTvboxUrl: DEFAULT_TVBOX_URL,
      yingxiaHywKey: ''
    }, savedAuth || {});

    var cachedPlaylists = await ctx.storage.get(STORAGE_PLAYLISTS, null);
    var userPlaylists = {
      netease: Array.isArray(cachedPlaylists && cachedPlaylists.netease) ? cachedPlaylists.netease : [],
      qq: Array.isArray(cachedPlaylists && cachedPlaylists.qq) ? cachedPlaylists.qq : [],
      bilibili: Array.isArray(cachedPlaylists && cachedPlaylists.bilibili) ? cachedPlaylists.bilibili : []
    };

    var cachedCovers = await ctx.storage.get(STORAGE_COVERS, null);
    var chartCards = CURATED_CHARTS_BASE.map(function (c) {
      var copy = Object.assign({}, c);
      if (cachedCovers && cachedCovers.map && cachedCovers.map[c.id]) {
        if (cachedCovers.map[c.id].coverUrl) copy.coverUrl = cachedCovers.map[c.id].coverUrl;
        if (cachedCovers.map[c.id].sub) copy.sub = cachedCovers.map[c.id].sub;
      }
      return copy;
    });

    async function savePrefs() { await ctx.storage.set(STORAGE_PREFS, prefs); }
    async function saveAuth() { await ctx.storage.set(STORAGE_AUTH, auth); }
    async function saveUserPlaylists() { await ctx.storage.set(STORAGE_PLAYLISTS, userPlaylists); }
    async function saveCoversCache() {
      var map = {};
      for (var i = 0; i < chartCards.length; i += 1) {
        map[chartCards[i].id] = { coverUrl: chartCards[i].coverUrl || '', sub: chartCards[i].sub || '' };
      }
      await ctx.storage.set(STORAGE_COVERS, { at: Date.now(), region: prefs.appleRegion, map: map });
    }

    // ---- Panel & Workspace UI State ----
    var activeTab = 'discover'; // 'discover' | 'search' | 'accounts' | 'settings'
    var hydratingCovers = false;
    var syncingPlaylists = false;

    var collectionOpen = false;
    var activeChartId = '';
    var loadingChart = false;
    var collectionTitle = '';
    var collectionCoverUrl = '';
    var collectionBadge = '';
    var collectionTone = 'indigo';
    var collectionTracks = [];
    var linkInput = '';
    var parsingLink = false;

    var searchQuery = '';
    var sourceFilter = 'all';
    var searching = false;
    var searchResults = [];
    var searchCounts = {};
    var searchStatsText = '';

    var checkingHealth = false;
    var healthMap = {};
    var healthSummaryText = '';

    var webLoginBusy = '';
    var probingYtBridge = false;
    var ytBridgeProbe = { status: 'idle', ms: 0, detail: '' };

    var qrSession = {
      active: false,
      platform: '', // 'netease' | 'bilibili' | 'qq' | 'qq_wx'
      title: '',
      subtitle: '',
      value: '',
      imageUrl: '',
      status: 'idle',
      statusText: ''
    };
    var qrPollGen = 0;

    function stopQrSession(clearUi) {
      qrPollGen += 1;
      if (clearUi) {
        qrSession = { active: false, platform: '', title: '', subtitle: '', value: '', imageUrl: '', status: 'idle', statusText: '' };
      }
    }

    // Runtime Caches
    var buvidState = { b3: '', b4: '', at: 0 };
    var wbiState = { mixinKey: '', at: 0 };
    var yingxiaBundle = null;
    var streamCache = {};
    var wsFeedCache = {}; // { [workspaceId]: { at, tracks } }

    function isEnabled(srcId) {
      return Boolean(prefs.enabled[srcId]);
    }

    function orderedSources(predicate) {
      var out = [];
      for (var i = 0; i < prefs.order.length; i += 1) {
        var id = prefs.order[i];
        var meta = SOURCE_MAP[id];
        if (!meta) continue;
        if (!predicate || predicate(meta)) out.push(meta);
      }
      return out;
    }

    function getSourceBadgeTone(song) {
      var ref = parseOmniRef(song);
      var plat = ref ? ref.platform : '';
      if (plat === 'netease' || plat === 'apple') return 'accent';
      if (plat === 'qq' || plat === 'bodian' || plat === 'migu') return 'success';
      return 'muted';
    }

    function makeOmniTrack(plat, rawId, fields) {
      var meta = SOURCE_MAP[plat] || { label: plat, badge: plat };
      var cleanId = String(rawId || '').trim();
      var extra = Object.assign({ omniPlatform: plat, omniTrackId: cleanId }, fields.extra || {});
      return {
        id: 'omni_' + plat + '_' + cleanId,
        hash: '',
        title: cleanHtml(fields.title || '未知歌曲'),
        artist: cleanHtml(fields.artist || '未知歌手'),
        album: cleanHtml(fields.album || ''),
        coverUrl: normalizeHttps(fields.coverUrl || ''),
        duration: Math.max(0, Math.round(Number(fields.duration || 0))),
        sourcePluginId: PLUGIN_ID,
        sourcePlatform: plat,
        sourceTrackId: plat + ':' + cleanId,
        sourceTag: meta.badge,
        lyricsMode: plat === 'bilibili' ? 'unsupported' : undefined,
        extra: extra
      };
    }

    function parseOmniRef(song) {
      if (!song) return null;
      if (song.extra && song.extra.omniPlatform && song.extra.omniTrackId) {
        return { platform: String(song.extra.omniPlatform), trackId: String(song.extra.omniTrackId), extra: song.extra };
      }
      var stid = String(song.sourceTrackId || '');
      var colon = stid.indexOf(':');
      if (colon > 0 && SOURCE_MAP[stid.slice(0, colon)]) {
        return { platform: stid.slice(0, colon), trackId: stid.slice(colon + 1), extra: song.extra || {} };
      }
      var id = String(song.id || '');
      if (id.indexOf('omni_') === 0) {
        var rest = id.slice(5);
        var u = rest.indexOf('_');
        if (u > 0 && SOURCE_MAP[rest.slice(0, u)]) {
          return { platform: rest.slice(0, u), trackId: rest.slice(u + 1), extra: song.extra || {} };
        }
      }
      return null;
    }

    // ==================== 1. NETEASE ENGINE ====================
    function extractMusicU(sources) {
      var list = Array.isArray(sources) ? sources : [sources];
      for (var i = 0; i < list.length; i += 1) {
        var text = String(list[i] || '').trim();
        if (!text) continue;
        var m = /MUSIC_U=([^;\s\r\n,]+)/i.exec(text);
        if (m && m[1] && m[1].trim().length >= 16) return m[1].trim();
        if (list.length === 1 && text.indexOf('=') === -1 && text.length >= 16) return text;
      }
      return '';
    }

    async function eapiPostFull(apiPath, payload, timeoutMs) {
      if (!ctx.crypto || typeof ctx.crypto.aes128EcbHex !== 'function') {
        throw new Error('缺少 EAPI 加密能力');
      }
      var mu = extractMusicU(auth.neteaseMusicU);
      var headerObj = {
        osver: 'Microsoft-Windows-10-Professional-build-22631-64bit',
        deviceId: dev.ncmDevId,
        os: 'pc',
        appver: '3.0.18.203152',
        versioncode: '3001800',
        channel: 'netease',
        requestId: String(Date.now()) + '_' + String(Math.floor(Math.random() * 1000))
      };
      if (mu) headerObj.MUSIC_U = mu;
      var bodyObj = Object.assign({}, payload || {}, { e_r: false, header: JSON.stringify(headerObj) });
      var text = JSON.stringify(bodyObj);
      var digest = pureMd5Hex('nobody' + apiPath + 'use' + text + 'md5forencrypt');
      var paramsHex = ctx.crypto.aes128EcbHex(apiPath + '-36cd479b6b5-' + text + '-36cd479b6b5-' + digest, EAPI_KEY);
      var cookieParts = ['os=pc', 'appver=3.0.18.203152', 'channel=netease', 'deviceId=' + dev.ncmDevId, 'NMTID=' + dev.nmtid];
      if (mu) cookieParts.push('MUSIC_U=' + mu);
      var res = await ctx.http.request({
        method: 'POST',
        url: 'https://interface.music.163.com' + apiPath.replace(/^\/api\//, '/eapi/'),
        headers: {
          'User-Agent': NCM_PC_UA,
          Referer: 'https://music.163.com',
          'Content-Type': 'application/x-www-form-urlencoded',
          Cookie: cookieParts.join('; ')
        },
        body: 'params=' + encodeURIComponent(paramsHex),
        timeoutMs: timeoutMs || 9000
      });
      var json = null;
      try { json = res && res.body ? JSON.parse(res.body) : null; } catch (e) { json = null; }
      return { status: res ? res.status : 0, json: json, setCookies: collectSetCookies(res) };
    }

    async function eapiPost(apiPath, payload, timeoutMs) {
      var full = await eapiPostFull(apiPath, payload, timeoutMs);
      return full.json;
    }

    function mapNcmSong(raw) {
      var ar = Array.isArray(raw.ar) ? raw.ar.map(function (a) { return a && a.name; }).filter(Boolean).join(' / ') : '';
      return makeOmniTrack('netease', String(raw.id), {
        title: raw.name,
        artist: ar || '未知歌手',
        album: (raw.al && raw.al.name) || '',
        coverUrl: (raw.al && raw.al.picUrl) || '',
        duration: Math.round(Number(raw.dt || 0) / 1000)
      });
    }

    async function searchNetease(q, limit) {
      var json = await eapiPost('/api/cloudsearch/pc', { s: q, type: 1, limit: limit || 12, offset: 0 });
      var list = (json && json.result && Array.isArray(json.result.songs) && json.result.songs) || [];
      return list.map(mapNcmSong);
    }

    async function resolveNetease(ncmId, quality, expectedDurationSec) {
      var levels = (prefs.preferLossless && (quality === 'flac' || quality === 'high'))
        ? ['lossless', 'exhigh', 'standard']
        : quality === '128'
          ? ['standard']
          : ['exhigh', 'standard'];
      var expDur = Number(expectedDurationSec || 0);
      for (var i = 0; i < levels.length; i += 1) {
        try {
          var json = await eapiPost('/api/song/enhance/player/url/v1', {
            ids: JSON.stringify([Number(ncmId)]),
            level: levels[i],
            encodeType: 'flac'
          });
          var item = json && Array.isArray(json.data) ? json.data[0] : null;
          if (!item) continue;
          if (item.code && Number(item.code) !== 200) continue;
          var rawUrl = String(item.url || '').trim();
          if (!rawUrl || !/^https?:\/\//i.test(rawUrl)) continue;
          // Always reject VIP/paid trial snippets regardless of login state so host falls through cleanly
          if (item.freeTrialInfo) continue;
          var itemTimeMs = Number(item.time || 0);
          var itemFee = Number(item.fee || 0);
          if (itemTimeMs > 0 && itemTimeMs <= 45000) {
            if (expDur > 75 || itemFee === 1 || itemFee === 4) continue;
          }
          var cleanUrl = normalizeHttps(rawUrl).replace(/^https:\/\/m([78])\.music\.126\.net\//i, 'https://m$101.music.126.net/');
          var itemBr = Number(item.br || 0);
          var itemLevel = String(item.level || '').toLowerCase();
          var isFlac = /\.flac(\?|$)/i.test(cleanUrl) || itemLevel === 'lossless' || itemLevel === 'hires' || itemBr >= 700000;
          var q = isFlac ? 'flac' : (itemBr >= 256000 || itemLevel === 'exhigh' ? '320' : '128');
          return {
            url: cleanUrl,
            quality: q,
            sourcePlatform: 'netease',
            sourceTag: '全源 · 网易云 ' + (q === 'flac' ? 'FLAC' : q + 'k'),
            durationMs: itemTimeMs > 0 ? itemTimeMs : undefined
          };
        } catch (e) {}
      }
      return null;
    }

    async function fetchNeteasePlaylist(playlistId) {
      var json = await eapiPost('/api/v6/playlist/detail', { id: Number(playlistId), n: 100, s: 0 });
      var pl = json && json.playlist;
      var coverUrl = normalizeHttps((pl && pl.coverImgUrl) || '');
      var rawTracks = (pl && Array.isArray(pl.tracks) && pl.tracks) || [];
      var trackIds = (pl && Array.isArray(pl.trackIds))
        ? pl.trackIds.slice(0, 120).map(function (t) { return Number(t && t.id); }).filter(Boolean)
        : [];
      var songs = rawTracks;
      if (trackIds.length > rawTracks.length) {
        try {
          var detail = await eapiPost('/api/v3/song/detail', {
            c: JSON.stringify(trackIds.map(function (id) { return { id: id }; }))
          });
          if (detail && Array.isArray(detail.songs) && detail.songs.length) {
            songs = detail.songs;
          }
        } catch (e) {}
      }
      return {
        title: (pl && pl.name) || '网易云歌单',
        coverUrl: coverUrl,
        tracks: songs.slice(0, 120).map(mapNcmSong)
      };
    }

    async function syncNeteaseProfileAndPlaylists() {
      if (!extractMusicU(auth.neteaseMusicU)) return false;
      try {
        var json = await eapiPost('/api/nuser/account/get', {}, 7000);
        var profile = json && json.profile;
        var account = json && json.account;
        if (profile && (profile.userId || profile.nickname)) {
          auth.neteaseUid = String(profile.userId || auth.neteaseUid || '');
          auth.neteaseNickname = String(profile.nickname || auth.neteaseNickname || '网易云用户');
          auth.neteaseAvatar = normalizeHttps(profile.avatarUrl || auth.neteaseAvatar || '');
          auth.neteaseVip = Number((account && account.vipType) || profile.vipType || 0) > 0;
          await saveAuth();
        }
        if (auth.neteaseUid) {
          var plRes = await eapiPost('/api/user/playlist', { uid: Number(auth.neteaseUid), limit: 30, offset: 0, includeVideo: false }, 8000);
          var list = (plRes && Array.isArray(plRes.playlist) && plRes.playlist) || [];
          if (list.length) {
            userPlaylists.netease = list.slice(0, 20).map(function (pl) {
              return {
                platform: 'netease',
                id: String(pl.id),
                name: String(pl.name || '网易云歌单'),
                coverUrl: normalizeHttps(pl.coverImgUrl || ''),
                trackCount: Number(pl.trackCount || 0),
                badge: String((pl.creator && pl.creator.userId) || '') === String(auth.neteaseUid) ? '网易自建' : '网易收藏'
              };
            });
            await saveUserPlaylists();
          }
        }
        return true;
      } catch (e) {
        return false;
      }
    }

    // ==================== 2. QQ MUSIC ENGINE ====================
    function inferQqLoginType(explicitType, musickey) {
      var n = Number(explicitType || 0);
      if (n === 1 || n === 2 || n === 6) return n;
      var key = String(musickey || '');
      if (key.indexOf('W_X') === 0) return 1;
      if (key.indexOf('Q_H_L') === 0) return 2;
      return n > 0 ? n : 2;
    }

    function parseQqCreds() {
      var raw = String(auth.qqCookie || '').trim();
      var uinM = /(?:^|[;\s])(?:qqmusic_|wx|p_)?uin=o?(\d+)/i.exec(raw);
      var keyM = /(?:^|[;\s])(?:qqmusic_key|qm_keyst)=([^;\s]+)/i.exec(raw);
      var euinM = /(?:^|[;\s])(?:euin|encryptUin)=([^;\s]+)/i.exec(raw);
      var uin = String(auth.qqUin || (uinM ? uinM[1] : '')).replace(/\D/g, '');
      var key = String(auth.qqKey || (keyM ? keyM[1] : '')).trim();
      var euin = String(auth.qqEncryptUin || (euinM ? euinM[1] : '')).trim();
      var loginType = inferQqLoginType(auth.qqLoginType, key);
      var cookie = raw || (uin && key ? ('uin=' + uin + '; qqmusic_uin=' + uin + '; qqmusic_key=' + key + '; qm_keyst=' + key + '; tmeLoginType=' + loginType + (euin ? '; euin=' + euin : '')) : '');
      return { uin: uin, key: key, euin: euin, loginType: loginType, raw: cookie };
    }

    function buildQqAndroidComm(extra) {
      var cred = parseQqCreds();
      var uidPart = cred.uin || dev.guid;
      var comm = {
        ct: '11',
        cv: '20090008',
        v: '20090008',
        chid: '10003505',
        tmeAppID: 'qqmusic',
        traceid: '10002_' + uidPart + '_' + Math.floor(Date.now() / 1000),
        QIMEI36: '',
        OpenUDID: dev.guid,
        udid: dev.guid,
        os_ver: '14',
        phonetype: 'Pixel 8'
      };
      if (cred.uin && cred.key) {
        comm.qq = cred.uin;
        comm.authst = cred.key;
        comm.tmeLoginType = String(cred.loginType);
      }
      if (extra) {
        var ks = Object.keys(extra);
        for (var i = 0; i < ks.length; i += 1) {
          var k = ks[i];
          if (extra[k] === '' || extra[k] === null || extra[k] === undefined) delete comm[k];
          else comm[k] = String(extra[k]);
        }
      }
      return comm;
    }

    async function musicuAndroidBatchPost(requestsMap, commExtra, timeoutMs) {
      var cred = parseQqCreds();
      var payload = Object.assign({ comm: buildQqAndroidComm(commExtra) }, requestsMap || {});
      var headers = { 'User-Agent': QQ_ANDROID_UA, 'Content-Type': 'application/json' };
      if (cred.raw) headers.Cookie = cred.raw;
      var res = await ctx.http.request({
        method: 'POST',
        url: 'https://u.y.qq.com/cgi-bin/musicu.fcg',
        headers: headers,
        body: JSON.stringify(payload),
        timeoutMs: timeoutMs || 9500
      });
      var rawBody = String((res && res.body) || '');
      try {
        var parsed = rawBody ? JSON.parse(rawBody) : null;
        if (parsed && parsed.req && parsed.req.data && typeof parsed.req.data === 'object') {
          var strM = /"str_musicid"\s*:\s*"(\d+)"/.exec(rawBody);
          var numM = /"musicid"\s*:\s*(\d{5,})/.exec(rawBody);
          if (strM && strM[1]) parsed.req.data._exactMusicId = strM[1];
          else if (numM && numM[1]) parsed.req.data._exactMusicId = numM[1];
        }
        return parsed;
      } catch (e) {
        return null;
      }
    }

    async function musicuPost(bodyObj, timeoutMs) {
      var cred = parseQqCreds();
      var headers = { 'Content-Type': 'application/json', Referer: 'https://y.qq.com/', 'User-Agent': DESKTOP_UA };
      if (cred.raw) headers.Cookie = cred.raw;
      var res = await ctx.http.request({
        method: 'POST',
        url: 'https://u.y.qq.com/cgi-bin/musicu.fcg',
        headers: headers,
        body: JSON.stringify(bodyObj),
        timeoutMs: timeoutMs || 9000
      });
      try { return res && res.body ? JSON.parse(res.body) : null; } catch (e) { return null; }
    }

    function mapQqSong(s) {
      var mid = String(s.mid || s.songmid || '').trim();
      if (!mid) return null;
      var mediaMid = String((s.file && s.file.media_mid) || s.strMediaMid || mid);
      var albumMid = String((s.album && (s.album.mid || s.album.pmid)) || s.albummid || '');
      var singers = Array.isArray(s.singer) ? s.singer.map(function (a) { return a && (a.name || a.title); }).filter(Boolean).join(' / ') : '';
      return makeOmniTrack('qq', mid, {
        title: s.title || s.name || s.songname,
        artist: singers || '未知歌手',
        album: (s.album && (s.album.name || s.album.title)) || s.albumname || '',
        coverUrl: albumMid ? 'https://y.gtimg.cn/music/photo_new/T002R300x300M000' + albumMid + '.jpg' : '',
        duration: Number(s.interval || 0),
        extra: { qqMid: mid, mediaMid: mediaMid }
      });
    }

    async function searchQq(q, limit) {
      var json = await musicuPost({
        req_0: {
          module: 'music.search.SearchCgiService',
          method: 'DoSearchForQQMusicDesktop',
          param: { query: q, page_num: 1, num_per_page: limit || 12, search_type: 0 }
        }
      });
      var list = (json && json.req_0 && json.req_0.data && json.req_0.data.body && json.req_0.data.body.song && json.req_0.data.body.song.list) || [];
      return list.map(mapQqSong).filter(Boolean);
    }

    function isQqTrialOrInvalidUrl(info, purl) {
      if (!info || !purl) return true;
      var code = Number(info.result || 0);
      if (code !== 0 && code !== 200) return true;
      if (info.is_try === 1 || info.is_try === true || Number(info.is_try || 0) === 1) return true;
      if (info.isTry === 1 || info.isTry === true) return true;
      var fn = String(info.filename || '').trim();
      var opi30 = String(info.opi30surl || '').trim();
      if (opi30 && purl === opi30) return true;
      if (/[?&]vkey=(?:&|$)/i.test(purl)) return true;
      // Reject QQ trial prefixes (RS02...), standalone 0000 preview filenames, and explicit try/preview markers
      if (/(?:^|\/)RS02/i.test(purl) || /^RS02/i.test(fn)) return true;
      if (/(?:^|\/)0000[^/?#]*\.(?:mp3|m4a|flac|ogg)/i.test(purl) || /^0000/i.test(fn)) return true;
      if (/[?&](?:is_try|try|preview)=1/i.test(purl) || /(?:^|\/)(?:try_|preview_|sample_)/i.test(purl)) return true;
      return false;
    }

    async function resolveQq(qqMid, mediaMid, quality, expectedDurationSec) {
      var cred = parseQqCreds();
      var mMid = mediaMid || qqMid;
      var tiers = [];
      if (cred.key && prefs.preferLossless && (quality === 'flac' || quality === 'high')) {
        tiers.push({ file: 'F000' + mMid + '.flac', q: 'flac' });
      }
      if (cred.key && quality !== '128') {
        tiers.push({ file: 'M800' + mMid + '.mp3', q: '320' });
      }
      tiers.push({ file: 'M500' + mMid + '.mp3', q: '128' });
      tiers.push({ file: 'C400' + mMid + '.m4a', q: '128' });

      var cdnHosts = [
        'https://isure.stream.qqmusic.qq.com/',
        'https://dl.stream.qqmusic.qq.com/',
        'https://ws.stream.qqmusic.qq.com/'
      ];
      for (var i = 0; i < tiers.length; i += 1) {
        try {
          var vkeyReq = {
            req_0: {
              module: 'vkey.GetVkeyServer',
              method: 'CgiGetVkey',
              param: {
                guid: dev.guid || '7823415620',
                songmid: [qqMid],
                songtype: [0],
                filename: [tiers[i].file],
                uin: cred.uin || '0',
                loginflag: 1,
                platform: '20'
              }
            }
          };
          var json = cred.key ? await musicuAndroidBatchPost(vkeyReq) : await musicuPost(vkeyReq);
          var data = json && json.req_0 && json.req_0.data;
          var info = data && Array.isArray(data.midurlinfo) ? data.midurlinfo[0] : null;
          var purl = String((info && info.purl) || '').trim();
          if (purl && !isQqTrialOrInvalidUrl(info, purl)) {
            var sip = (data && Array.isArray(data.sip) && data.sip[0] && /^https?:\/\//i.test(data.sip[0]))
              ? normalizeHttps(data.sip[0])
              : cdnHosts[0];
            var fullUrl = /^https?:\/\//i.test(purl) ? normalizeHttps(purl) : sip + purl;
            var actualQ = /\.flac(\?|$)/i.test(fullUrl) ? 'flac' : tiers[i].q;
            return { url: fullUrl, quality: actualQ, sourcePlatform: 'qq', sourceTag: '全源 · QQ ' + (actualQ === 'flac' ? 'FLAC' : actualQ + 'k') };
          }
        } catch (e) {}
      }
      return null;
    }

    async function fetchQqToplist(topId) {
      var json = await musicuPost({
        detail: {
          module: 'musicToplist.ToplistInfoServer',
          method: 'GetDetail',
          param: { topId: Number(topId), offset: 0, num: 50, period: '' }
        }
      });
      var data = json && json.detail && json.detail.data;
      var meta = data && data.data;
      var list = (data && Array.isArray(data.songInfoList) && data.songInfoList) || [];
      var tracks = list.map(mapQqSong).filter(Boolean);
      var cover = normalizeHttps((meta && (meta.frontPicUrl || meta.mbFrontLogoUrl || meta.headPicUrl)) || (tracks[0] && tracks[0].coverUrl) || '');
      return { title: (meta && meta.title) || '', coverUrl: cover, tracks: tracks };
    }

    async function fetchQqPlaylist(disstid, dirId) {
      var cred = parseQqCreds();
      var numTid = Number(String(disstid || '').replace(/\D/g, '') || 0);
      var numDirId = Number(dirId || 0);
      var param = {
        disstid: numDirId === 201 && !numTid ? 0 : numTid,
        dirid: numDirId,
        tag: 1,
        song_begin: 0,
        song_num: 120,
        userinfo: 1,
        orderlist: 1,
        onlysong: 0
      };
      if (cred.euin) param.enc_host_uin = cred.euin;
      var json = cred.key
        ? await musicuAndroidBatchPost({ diss: { module: 'music.srfDissInfo.DissInfo', method: 'CgiGetDiss', param: param } })
        : await musicuPost({ diss: { module: 'music.srfDissInfo.DissInfo', method: 'CgiGetDiss', param: param } });
      var d = json && json.diss && json.diss.data;
      var list = (d && Array.isArray(d.songlist) && d.songlist) || [];
      var tracks = list.map(mapQqSong).filter(Boolean);
      return {
        title: (d && d.dirinfo && (d.dirinfo.title || d.dirinfo.dissname)) || 'QQ 音乐歌单',
        coverUrl: normalizeHttps((d && d.dirinfo && (d.dirinfo.picurl || d.dirinfo.logo)) || (tracks[0] && tracks[0].coverUrl) || ''),
        tracks: tracks
      };
    }

    async function syncQqProfileAndPlaylists() {
      var cred = parseQqCreds();
      if (!cred.uin || !cred.key) return false;
      try {
        var batch = {
          req_created: { module: 'music.musicasset.PlaylistBaseRead', method: 'GetPlaylistByUin', param: { uin: cred.uin } },
          req_vip: { module: 'VipLogin.VipLoginInter', method: 'vip_login_base', param: {} }
        };
        var knownEuin = cred.euin;
        if (knownEuin) {
          batch.req_home = { module: 'music.UnifiedHomepage.UnifiedHomepageSrv', method: 'GetHomepageHeader', param: { uin: knownEuin, IsQueryTabDetail: 1 } };
          batch.req_fav = { module: 'music.musicasset.PlaylistFavRead', method: 'CgiGetPlaylistFavInfo', param: { uin: knownEuin, offset: 0, size: 30 } };
        }
        var json = await musicuAndroidBatchPost(batch, null, 8500);
        var createdRaw = (json && json.req_created && Number(json.req_created.code || 0) === 0 && json.req_created.data && Array.isArray(json.req_created.data.v_playlist))
          ? json.req_created.data.v_playlist : [];
        var vipData = json && json.req_vip && Number(json.req_vip.code || 0) === 0 ? json.req_vip.data : null;
        if (vipData && typeof vipData === 'object') {
          var vid = vipData.identity || {};
          if (Number(vipData.svip || 0) > 0) auth.qqVipLabel = '超级会员';
          else if (Number(vid.HugeVip || vid.huge_vip || 0) > 0) auth.qqVipLabel = '豪华绿钻';
          else if (Number(vid.vip || 0) > 0) auth.qqVipLabel = '绿钻 VIP';
          else auth.qqVipLabel = '';
        }

        var homeBase = (json && json.req_home && Number(json.req_home.code || 0) === 0 && json.req_home.data && json.req_home.data.Info)
          ? json.req_home.data.Info.BaseInfo : null;
        var favRaw = (json && json.req_fav && Number(json.req_fav.code || 0) === 0 && json.req_fav.data && Array.isArray(json.req_fav.data.v_list))
          ? json.req_fav.data.v_list : [];

        var mapped = [];
        var seen = {};
        for (var i = 0; i < createdRaw.length; i += 1) {
          var r = createdRaw[i];
          if (!r || r.invalid === true) continue;
          var dirId = Number(r.dirId !== undefined ? r.dirId : (r.dirid !== undefined ? r.dirid : 0));
          var tid = Number(r.tid || r.id || r.dissid || 0);
          if (Number(r.dirShow === undefined ? 1 : r.dirShow) === 0 && dirId !== 201) continue;
          if (!tid && dirId !== 201) continue;
          var pid = tid ? String(tid) : 'dir_' + dirId;
          seen[pid] = true;
          if (r.nick && (!auth.qqNickname || /^QQ\s+\d+$/.test(auth.qqNickname))) auth.qqNickname = String(r.nick).trim();
          if (r.avatar && !auth.qqAvatar) auth.qqAvatar = normalizeHttps(r.avatar);
          mapped.push({
            platform: 'qq',
            id: pid,
            tid: tid,
            dirId: dirId,
            name: String(r.dirName || r.title || r.dissname || (dirId === 201 ? '我喜欢' : 'QQ 自建歌单')).trim(),
            coverUrl: normalizeHttps(r.bigpicUrl || r.picUrl || r.picurl || r.albumPicUrl || r.logo || ''),
            trackCount: Math.max(0, Number(r.songNum || r.songnum || r.song_cnt || 0)),
            badge: dirId === 201 ? 'QQ红心' : 'QQ自建'
          });
        }
        mapped.sort(function (a, b) { return a.dirId === 201 ? -1 : b.dirId === 201 ? 1 : 0; });

        if (!knownEuin) {
          var probe = mapped[0] || { tid: 0, dirId: 201 };
          var dp = await musicuAndroidBatchPost({
            diss: {
              module: 'music.srfDissInfo.DissInfo',
              method: 'CgiGetDiss',
              param: { disstid: probe.dirId === 201 && !probe.tid ? 0 : probe.tid, dirid: probe.dirId, tag: 1, song_begin: 0, song_num: 1, userinfo: 1, orderlist: 0 }
            }
          }, null, 6500).catch(function () { return null; });
          var creator = dp && dp.diss && dp.diss.data && dp.diss.data.dirinfo && dp.diss.data.dirinfo.creator;
          if (creator) {
            if (creator.encrypt_uin) knownEuin = String(creator.encrypt_uin).trim();
            if (creator.nick) auth.qqNickname = String(creator.nick).trim();
            if (creator.headurl) auth.qqAvatar = normalizeHttps(creator.headurl);
          }
          if (knownEuin) {
            var follow = await musicuAndroidBatchPost({
              req_home: { module: 'music.UnifiedHomepage.UnifiedHomepageSrv', method: 'GetHomepageHeader', param: { uin: knownEuin, IsQueryTabDetail: 1 } },
              req_fav: { module: 'music.musicasset.PlaylistFavRead', method: 'CgiGetPlaylistFavInfo', param: { uin: knownEuin, offset: 0, size: 30 } }
            }, null, 6500).catch(function () { return null; });
            if (follow && follow.req_home && follow.req_home.data && follow.req_home.data.Info) homeBase = follow.req_home.data.Info.BaseInfo;
            if (follow && follow.req_fav && follow.req_fav.data && Array.isArray(follow.req_fav.data.v_list)) favRaw = follow.req_fav.data.v_list;
          }
        }

        if (homeBase) {
          if (homeBase.Name) auth.qqNickname = String(homeBase.Name).trim();
          var av = normalizeHttps(homeBase.BigAvatar || homeBase.Avatar || '');
          if (av) auth.qqAvatar = av;
          if (homeBase.EncryptedUin && !knownEuin) knownEuin = String(homeBase.EncryptedUin).trim();
        }
        if (knownEuin) auth.qqEncryptUin = knownEuin;

        for (var j = 0; j < favRaw.length; j += 1) {
          var f = favRaw[j];
          var ftid = Number((f && (f.tid || f.id || f.dissid)) || 0);
          if (!ftid || seen[String(ftid)]) continue;
          seen[String(ftid)] = true;
          mapped.push({
            platform: 'qq',
            id: String(ftid),
            tid: ftid,
            dirId: 0,
            name: String(f.title || f.dirName || f.dissname || 'QQ 收藏歌单').trim(),
            coverUrl: normalizeHttps(f.picUrl || f.picurl || f.albumPicUrl || f.logo || ''),
            trackCount: Math.max(0, Number(f.songNum || f.songnum || f.song_cnt || 0)),
            badge: 'QQ收藏'
          });
        }

        userPlaylists.qq = mapped.slice(0, 20);
        await saveAuth();
        await saveUserPlaylists();
        return true;
      } catch (e) {
        return false;
      }
    }

    // ==================== 3. BODIAN ENGINE ====================
    function bdEncodeVal(v) {
      return encodeURIComponent(String(v == null ? '' : v))
        .replace(/[!'()~]/g, function (c) { return '%' + c.charCodeAt(0).toString(16).toUpperCase(); })
        .replace(/%20/g, '+');
    }

    function bdFormEncode(pairs) {
      return pairs.map(function (p) { return bdEncodeVal(p[0]) + '=' + bdEncodeVal(p[1]); }).join('&');
    }

    async function callBodian(path, pairs, timeoutMs) {
      var all = (pairs || []).concat([['uid', '-1'], ['token', ''], ['timestamp', String(Date.now())]]);
      var qs = bdFormEncode(all);
      var seed = 'kuwotest' + qs.replace(/[^A-Za-z0-9]/g, '').split('').sort().join('');
      all.push(['sign', pureMd5Hex(seed + path)]);
      var url = 'https://bd-api.kuwo.cn' + path + '?' + bdFormEncode(all);
      var res = await ctx.http.request({
        url: url,
        method: 'GET',
        headers: {
          plat: 'win', channel: 'W1', ver: '1.1.7', svrver: '13', 'api-ver': 'application/json',
          brand: 'Windows', net: 'wifi', devid: dev.bodianDevId, qimei36: dev.bodianDevId, 'User-Agent': 'Dart/3.3 (dart:io)'
        },
        timeoutMs: timeoutMs || 8500
      });
      if (!res || res.status < 200 || res.status >= 300) return null;
      var json = null;
      try { json = JSON.parse(res.body || '{}'); } catch (e) { return null; }
      return json && Number(json.code) === 200 ? json : null;
    }

    async function searchBodian(q, limit) {
      var json = await callBodian('/api/search/music/list', [['keyword', q], ['pn', '1'], ['rn', String(limit || 12)], ['correct', '1']]);
      var list = (json && json.data && (json.data.list || json.data.dataList || json.data.musicList)) || [];
      return list.map(function (row) {
        var rid = String((row && (row.id || row.rid || row.musicId)) || '').replace(/^MUSIC_/i, '').trim();
        var dur = Number((row && (row.duration || row.songTimeMinutes)) || 0);
        return makeOmniTrack('bodian', rid, {
          title: row.name || row.songName || row.title,
          artist: row.artist || row.artistName || row.singer,
          album: row.album || row.albumName || '',
          coverUrl: row.pic || row.pic120 || row.albumPic || '',
          duration: dur > 3600 ? Math.round(dur / 1000) : dur,
          extra: { bodianId: rid, freeSign: String(row.freeSign || row.fsig || '').slice(0, 4096) }
        });
      }).filter(function (t) { return Boolean(t.extra.bodianId); });
    }

    async function resolveBodian(rid, freeSign, quality) {
      if (!rid) return null;
      var tiers = [];
      if (prefs.preferLossless && (quality === 'flac' || quality === 'high')) tiers.push({ fmt: 'flac', br: '2000kflac', q: 'flac' });
      if (quality !== '128') tiers.push({ fmt: 'mp3', br: '320kmp3', q: '320' });
      tiers.push({ fmt: 'mp3', br: '128kmp3', q: '128' });
      if (freeSign) {
        await callBodian('/api/play/music/v2/checkRight', [['musicId', rid], ['freeSign', freeSign]]).catch(function () {});
      }
      for (var i = 0; i < tiers.length; i += 1) {
        try {
          var json = await callBodian('/api/play/music/v2/audioUrl', [
            ['devId', dev.bodianDevId], ['musicId', rid], ['format', tiers[i].fmt], ['br', tiers[i].br], ['freeSign', freeSign || '']
          ]);
          var d = json && json.data ? json.data : {};
          var url = normalizeHttps(d.audioHttpsUrl || d.audioUrl || '');
          if (url && /^https?:\/\//i.test(url)) {
            var q = String(d.format || tiers[i].fmt).toLowerCase() === 'flac' ? 'flac' : tiers[i].q;
            return { url: url, quality: q, sourcePlatform: 'bodian', sourceTag: '全源 · 波点 ' + (q === 'flac' ? 'FLAC' : q + 'k') };
          }
        } catch (e) {}
      }
      return null;
    }

    // ==================== 4. MIGU ENGINE ====================
    function fixMiguImg(v) {
      var s = String(v || '').trim();
      if (!s) return '';
      if (/^https?:\/\//i.test(s) || s.indexOf('//') === 0) return normalizeHttps(s);
      return 'https://d.musicapp.migu.cn' + (s.charAt(0) === '/' ? s : '/' + s);
    }

    async function searchMigu(q, limit) {
      var url = 'https://app.u.nf.migu.cn/pc/resource/song/item/search/v1.0?text=' + encodeURIComponent(q) + '&pageNo=1&pageSize=' + (limit || 12);
      var hdrs = { Referer: 'https://music.migu.cn/', 'User-Agent': DESKTOP_UA };
      if (auth.miguCookie) hdrs.Cookie = auth.miguCookie;
      var res = await ctx.http.request({ url: url, method: 'GET', headers: hdrs, timeoutMs: 8500 });
      if (!res || res.status < 200 || res.status >= 300) return [];
      var json = null;
      try { json = JSON.parse(res.body || '{}'); } catch (e) { return []; }
      var rows = (json && (json.data || (json.songResultData && json.songResultData.result) || json.musics)) || [];
      var arr = Array.isArray(rows) ? rows : Array.isArray(rows.result) ? rows.result : [];
      return arr.map(function (raw) {
        var cid = String((raw && (raw.contentId || raw.id)) || '').trim();
        var crid = String((raw && raw.copyrightId) || '').trim();
        var singers = Array.isArray(raw && raw.singerList)
          ? raw.singerList.map(function (s) { return s && s.name; }).filter(Boolean).join(' / ')
          : String((raw && (raw.singer || raw.artist)) || '未知歌手');
        var pic = (raw && raw.imgItems && raw.imgItems[0] && raw.imgItems[0].img) || (raw && raw.img) || '';
        return makeOmniTrack('migu', cid || crid, {
          title: raw.songName || raw.name || raw.title,
          artist: singers,
          album: raw.album || '',
          coverUrl: fixMiguImg(pic),
          duration: Number(raw.duration || raw.length || 0),
          extra: { miguContentId: cid, miguCopyrightId: crid }
        });
      }).filter(function (t) { return Boolean(t.extra.miguContentId || t.extra.miguCopyrightId); });
    }

    async function resolveMigu(contentId, copyrightId, quality) {
      var flags = [];
      if (prefs.preferLossless && (quality === 'flac' || quality === 'high')) flags.push({ f: 'SQ', q: 'flac' });
      if (quality !== '128') flags.push({ f: 'HQ', q: '320' });
      flags.push({ f: 'PQ', q: '128' });
      var hdrs = { 'User-Agent': 'Android_migu', Referer: 'https://music.migu.cn/' };
      if (auth.miguCookie) hdrs.Cookie = auth.miguCookie;
      for (var i = 0; i < flags.length; i += 1) {
        try {
          var qStr = 'toneFlag=' + flags[i].f + '&netType=00&userId=&ua=Android_migu&version=5.0.1&channel=0&copyrightId=' +
            encodeURIComponent(copyrightId || '') + '&contentId=' + encodeURIComponent(contentId || '') + '&resourceType=2';
          var u = 'https://app.c.nf.migu.cn/MIGUM2.0/v1.0/content/sub/listenSong.do?' + qStr;
          var res = await ctx.http.request({ url: u, method: 'GET', headers: hdrs, timeoutMs: 8500 });
          var loc = (res && res.headers && (res.headers.location || res.headers.Location)) || '';
          if (loc && /^https?:\/\//i.test(loc)) {
            return { url: normalizeHttps(loc), quality: flags[i].q, sourcePlatform: 'migu', sourceTag: '全源 · 咪咕 ' + (flags[i].q === 'flac' ? 'FLAC' : flags[i].q + 'k') };
          }
          if (res && res.url && res.url !== u && /\.(mp3|flac|m4a|aac)/i.test(res.url)) {
            return { url: normalizeHttps(res.url), quality: flags[i].q, sourcePlatform: 'migu', sourceTag: '全源 · 咪咕 ' + flags[i].q };
          }
        } catch (e) {}
      }
      if (copyrightId) {
        try {
          var h5 = await ctx.http.request({
            url: 'https://c.musicapp.migu.cn/MIGUM2.0/v1.0/content/resourceinfo.do?copyrightId=' + encodeURIComponent(copyrightId) + '&resourceType=2',
            method: 'GET', headers: hdrs, timeoutMs: 8000
          });
          var j = JSON.parse((h5 && h5.body) || '{}');
          var info = j && j.resource && j.resource[0];
          var rates = (info && (info.newRateFormats || info.rateFormats)) || [];
          for (var k = rates.length - 1; k >= 0; k -= 1) {
            var rawUrl = String((rates[k] && (rates[k].androidUrl || rates[k].url)) || '');
            if (rawUrl) {
              var cleanUrl = rawUrl.replace(/^ftp:\/\/[^/]+/i, 'https://freetyst.nf.migu.cn');
              if (/^https?:\/\//i.test(cleanUrl)) {
                var isFlac = /\.flac/i.test(cleanUrl);
                return { url: normalizeHttps(cleanUrl), quality: isFlac ? 'flac' : '320', sourcePlatform: 'migu', sourceTag: isFlac ? '全源 · 咪咕 FLAC' : '全源 · 咪咕直链' };
              }
            }
          }
        } catch (e) {}
      }
      return null;
    }

    // ==================== 5. KUWO ENGINE ====================
    async function searchKuwo(q, limit) {
      var url = 'https://search.kuwo.cn/r.s?client=kt&all=' + encodeURIComponent(q) +
        '&pn=0&rn=' + (limit || 12) + '&uid=794762570&ver=kwplayer_ar_9.2.2.1&vipver=1&show_copyright_off=1&newver=1&ft=music&encoding=utf8&rformat=json&mobi=1';
      var res = await ctx.http.request({ url: url, method: 'GET', headers: { 'User-Agent': MOBILE_UA }, timeoutMs: 8500 });
      if (!res || res.status < 200 || res.status >= 300) return [];
      var json = null;
      try { json = JSON.parse(String(res.body || '{}').replace(/'/g, '"')); } catch (e) { return []; }
      var list = (json && json.abslist) || [];
      return list.map(function (it) {
        var rid = String(it.MUSICRID || it.DC_TARGETID || '').replace(/^MUSIC_/i, '').trim();
        var pic = String(it.web_albumpic_short || it.hts_MVPIC || '').trim();
        if (pic && !/^https?:\/\//i.test(pic)) pic = 'https://img1.kuwo.cn/star/albumcover/' + pic.replace(/^\/+/, '');
        return makeOmniTrack('kuwo', rid, {
          title: cleanHtml(it.SONGNAME || it.NAME),
          artist: cleanHtml(it.ARTIST || '未知歌手').replace(/&/g, ' / '),
          album: cleanHtml(it.ALBUM || ''),
          coverUrl: pic,
          duration: parseInt(it.DURATION || '0', 10) || 0,
          extra: { kuwoRid: rid }
        });
      }).filter(function (t) { return Boolean(t.extra.kuwoRid); });
    }

    async function resolveKuwo(rid, quality) {
      if (!rid) return null;
      var credParts = String(auth.kuwoCred || '').trim().split(/[:\s,]+/);
      var uid = credParts[0] || '';
      var sid = credParts[1] || '';
      var ladder = [];
      if (uid && sid && prefs.preferLossless && (quality === 'flac' || quality === 'high')) ladder.push({ br: '2000kflac', fmt: 'flac', q: 'flac' });
      if (quality !== '128') ladder.push({ br: '320kmp3', fmt: 'mp3', q: '320' });
      ladder.push({ br: '128kmp3', fmt: 'mp3', q: '128' });
      for (var i = 0; i < ladder.length; i += 1) {
        try {
          var qStr = 'type=convert_url&format=' + ladder[i].fmt + '&response=url&rid=MUSIC_' + encodeURIComponent(rid) + '&br=' + ladder[i].br;
          var hdr = { 'User-Agent': MOBILE_UA };
          if (uid && sid) {
            qStr += '&user=' + encodeURIComponent(uid) + '&sid=' + encodeURIComponent(sid);
            hdr.Cookie = auth.kuwoCookie || ('userid=' + uid + '; sid=' + sid);
          } else if (auth.kuwoCookie) {
            hdr.Cookie = auth.kuwoCookie;
          }
          var res = await ctx.http.request({ url: 'https://antiserver.kuwo.cn/anti.s?' + qStr, method: 'GET', headers: hdr, timeoutMs: 8500 });
          var txt = String((res && res.body) || '').trim();
          if (/^https?:\/\/\S+/.test(txt)) {
            var u = normalizeHttps(txt);
            var isFlac = /\.flac(\?|$)/i.test(u);
            return { url: u, quality: isFlac ? 'flac' : ladder[i].q, sourcePlatform: 'kuwo', sourceTag: '全源 · 酷我 ' + (isFlac ? 'FLAC' : ladder[i].q + 'k') };
          }
        } catch (e) {}
      }
      try {
        var mr = await ctx.http.request({
          url: 'https://mobi.kuwo.cn/mobi.s?f=web&source=kwplayer_ar_5.1.0.0_B_jiakong_vh.apk&type=convert_url_with_sign&rid=' + encodeURIComponent(rid) + '&br=' + (quality === '128' ? '128kmp3' : '320kmp3'),
          method: 'GET', headers: { 'User-Agent': MOBILE_UA }, timeoutMs: 8000
        });
        var mj = JSON.parse((mr && mr.body) || '{}');
        var mu = normalizeHttps((mj && mj.data && mj.data.url) || '');
        if (mu && /^https?:\/\//i.test(mu)) return { url: mu, quality: quality === '128' ? '128' : '320', sourcePlatform: 'kuwo', sourceTag: '全源 · 酷我直链' };
      } catch (e) {}
      return null;
    }

    // ==================== 6. YINGXIA MULTI-CHANNEL UNBLOCK ENGINE ====================
    async function loadYingxiaBundle() {
      if (yingxiaBundle && Date.now() - yingxiaBundle.at < 10 * 60 * 1000) return yingxiaBundle;
      var tvUrl = String(auth.yingxiaTvboxUrl || DEFAULT_TVBOX_URL).trim() || DEFAULT_TVBOX_URL;
      var res = await ctx.http.request({ url: tvUrl, method: 'GET', timeoutMs: 9000 });
      if (!res || res.status < 200 || res.status >= 300) return null;
      var root = JSON.parse(res.body || '{}');
      var music = root && root.yingxiaMusic;
      if (!music || !music.api || !Array.isArray(music.order)) return null;
      var sRes = await ctx.http.request({ url: music.api, method: 'GET', timeoutMs: 9000 });
      if (!sRes || sRes.status < 200 || sRes.status >= 300) return null;
      var rawCode = String(sRes.body || '').replace(/export\s*\{[\s\S]*?\};?\s*$/, '');
      var injected = rawCode
        .replace(/return \{ error: "invalidResponse"/g, 'if (error && error.__need) throw error; return { error: "invalidResponse"')
        .replace(/catch \{\s*return false;\s*\}/g, 'catch (e) { if (e && e.__need) throw e; return false; }');
      var playFn = null;
      try { playFn = new Function(injected + '\nreturn play;')(); } catch (e) { playFn = null; }
      if (typeof playFn !== 'function') {
        try { playFn = new Function(rawCode + '\nreturn play;')(); } catch (e) { playFn = null; }
      }
      if (typeof playFn !== 'function') return null;
      yingxiaBundle = { order: music.order, play: playFn, at: Date.now() };
      return yingxiaBundle;
    }

    async function resolveViaYingxia(platform, trackId, quality, expectedDurationSec) {
      var bundle = await loadYingxiaBundle().catch(function () { return null; });
      if (!bundle) return null;
      var q = quality === '128' ? 'standard' : quality === '320' ? 'high' : 'lossless';
      var expDur = Number(expectedDurationSec || 0);
      for (var i = 0; i < bundle.order.length; i += 1) {
        var pair = bundle.order[i];
        if (!pair || pair[0] !== platform || !pair[1]) continue;
        var ch = pair[1];
        if (ch === 'hyw' && !String(auth.yingxiaHywKey || '').trim()) continue;
        var cache = new Map();
        var prevReq = typeof globalThis !== 'undefined' ? globalThis.req : undefined;
        if (typeof globalThis !== 'undefined') {
          globalThis.req = function (url, options) {
            var key = String(url) + '\n' + JSON.stringify(options || {});
            if (cache.has(key)) return cache.get(key);
            var err = new Error('need-fetch');
            err.__need = { url: String(url), options: options || {}, key: key };
            throw err;
          };
        }
        try {
          var result = null;
          for (var round = 0; round < 16; round += 1) {
            try {
              result = bundle.play(JSON.stringify({ channel: ch, platform: platform, quality: q, key: ch === 'hyw' ? String(auth.yingxiaHywKey || '').trim() : '' }), String(trackId));
              break;
            } catch (e) {
              if (!e || !e.__need) break;
              var info = e.__need;
              var reply = { code: 0, content: '' };
              try {
                var r = await ctx.http.request({
                  url: info.url,
                  method: (info.options && info.options.method) || 'GET',
                  headers: (info.options && info.options.headers) || {},
                  body: info.options ? info.options.body : undefined,
                  timeoutMs: 7000
                });
                reply = { code: r ? r.status : 0, content: (r && r.body) || '' };
              } catch (netE) {}
              cache.set(info.key, reply);
            }
          }
          if (result && result.url && /^https?:\/\//i.test(result.url)) {
            var resUrl = String(result.url).trim();
            var resTimeMs = Number(result.time || result.durationMs || 0);
            if (result.freeTrialInfo || result.is_try === 1 || result.isTrial === true) continue;
            if (/(?:^|\/)RS02/i.test(resUrl) || /[?&](?:is_try|try|preview|freeTrial)=1/i.test(resUrl)) continue;
            if (expDur > 75 && resTimeMs > 0 && resTimeMs <= 45000) continue;
            var isFlac = /\.flac(\?|$)/i.test(resUrl);
            return {
              url: normalizeHttps(resUrl),
              quality: isFlac ? 'flac' : '320',
              sourcePlatform: platform,
              sourceTag: '全源 · 映匣(' + ch + ')',
              durationMs: resTimeMs > 0 ? resTimeMs : undefined
            };
          }
        } finally {
          if (typeof globalThis !== 'undefined') globalThis.req = prevReq;
        }
      }
      return null;
    }

    // ==================== 7. BILIBILI AUDIO ENGINE ====================
    function extractBiliSessdata(raw) {
      var s = String(raw || '').trim();
      if (!s) return '';
      var m = /(?:^|[;\s])SESSDATA=([^;\s\r\n&]+)/i.exec(s);
      if (m && m[1]) return m[1].trim();
      if (s.indexOf('=') === -1 && s.length >= 12) return s;
      return '';
    }

    function biliHeaders() {
      var parts = [];
      if (buvidState.b3) parts.push('buvid3=' + buvidState.b3);
      if (buvidState.b4) parts.push('buvid4=' + buvidState.b4);
      var sd = String(auth.biliSessdata || '').trim();
      if (sd) parts.push(sd.indexOf('SESSDATA=') >= 0 ? sd : 'SESSDATA=' + sd);
      var h = { 'User-Agent': DESKTOP_UA, Referer: BILI_REFERER, Origin: 'https://www.bilibili.com' };
      if (parts.length) h.Cookie = parts.join('; ');
      return h;
    }

    async function ensureBiliWbi() {
      if (!buvidState.b3 || Date.now() - buvidState.at > 4 * 3600 * 1000) {
        var spi = await ctx.http.getJson('https://api.bilibili.com/x/frontend/finger/spi', { 'User-Agent': DESKTOP_UA, Referer: BILI_REFERER }, 7000).catch(function () { return null; });
        if (spi && spi.code === 0 && spi.data && spi.data.b_3) {
          buvidState = { b3: String(spi.data.b_3), b4: String(spi.data.b_4 || ''), at: Date.now() };
        }
      }
      if (wbiState.mixinKey && Date.now() - wbiState.at < 3 * 3600 * 1000) return wbiState.mixinKey;
      var nav = await ctx.http.getJson('https://api.bilibili.com/x/web-interface/nav', biliHeaders(), 8000).catch(function () { return null; });
      var img = nav && nav.data && nav.data.wbi_img;
      if (!img || !img.img_url || !img.sub_url) return '';
      function tailKey(u) {
        var s = String(u || '');
        var f = s.slice(s.lastIndexOf('/') + 1);
        var d = f.indexOf('.');
        return d >= 0 ? f.slice(0, d) : f;
      }
      var raw = tailKey(img.img_url) + tailKey(img.sub_url);
      var out = '';
      for (var i = 0; i < MIXIN_KEY_ENC_TAB.length; i += 1) {
        if (MIXIN_KEY_ENC_TAB[i] < raw.length) out += raw.charAt(MIXIN_KEY_ENC_TAB[i]);
      }
      wbiState = { mixinKey: out.slice(0, 32), at: Date.now() };
      return wbiState.mixinKey;
    }

    async function signBiliQuery(params) {
      var mixin = await ensureBiliWbi();
      var copy = Object.assign({}, params, { wts: Math.floor(Date.now() / 1000) });
      var keys = Object.keys(copy).sort();
      var pairs = [];
      for (var i = 0; i < keys.length; i += 1) {
        var v = String(copy[keys[i]] == null ? '' : copy[keys[i]]).replace(/[!'()*]/g, '');
        pairs.push(encodeURIComponent(keys[i]) + '=' + encodeURIComponent(v));
      }
      var qs = pairs.join('&');
      return mixin ? qs + '&w_rid=' + pureMd5Hex(qs + mixin) : qs;
    }

    async function syncBiliProfileAndFavorites() {
      if (!String(auth.biliSessdata || '').trim()) return false;
      try {
        var nav = await ctx.http.getJson('https://api.bilibili.com/x/web-interface/nav', biliHeaders(), 8000);
        var d = nav && nav.code === 0 ? nav.data : null;
        if (d && d.isLogin) {
          auth.biliMid = String(d.mid || auth.biliMid || '');
          auth.biliNickname = String(d.uname || auth.biliNickname || 'B站用户');
          auth.biliAvatar = normalizeHttps(d.face || auth.biliAvatar || '');
          auth.biliVip = Number(d.vipStatus || 0) === 1;
          await saveAuth();
          if (auth.biliMid) {
            var favRes = await ctx.http.getJson(
              'https://api.bilibili.com/x/v3/fav/folder/created/list-all?up_mid=' + encodeURIComponent(auth.biliMid),
              biliHeaders(),
              8000
            ).catch(function () { return null; });
            var flist = (favRes && favRes.code === 0 && favRes.data && Array.isArray(favRes.data.list)) ? favRes.data.list : [];
            userPlaylists.bilibili = flist.slice(0, 16).map(function (f) {
              return {
                platform: 'bilibili',
                id: String(f.id),
                name: cleanHtml(f.title || 'B 站收藏夹'),
                coverUrl: '',
                trackCount: Number(f.media_count || 0),
                badge: 'B站收藏'
              };
            });
            await saveUserPlaylists();
          }
          return true;
        }
        return false;
      } catch (e) {
        return false;
      }
    }

    async function fetchBiliFavList(mediaId) {
      var fid = String(mediaId || '').replace(/^ml/i, '').trim();
      if (!/^\d+$/.test(fid)) throw new Error('无效的 B 站收藏夹 ID');
      await ensureBiliWbi();
      var all = [];
      var title = 'B 站收藏夹';
      var cover = '';
      for (var pn = 1; pn <= 4; pn += 1) {
        var res = await ctx.http.getJson(
          'https://api.bilibili.com/x/v3/fav/resource/list?media_id=' + encodeURIComponent(fid) + '&pn=' + pn + '&ps=20&platform=web',
          biliHeaders(),
          9000
        );
        if (!res || res.code !== 0 || !res.data) {
          if (pn === 1) throw new Error((res && res.message) || '读取 B 站收藏夹失败');
          break;
        }
        if (pn === 1 && res.data.info) {
          if (res.data.info.title) title = cleanHtml(res.data.info.title);
          if (res.data.info.cover) cover = normalizeHttps(res.data.info.cover);
        }
        var medias = Array.isArray(res.data.medias) ? res.data.medias : [];
        for (var i = 0; i < medias.length; i += 1) {
          var m = medias[i];
          if (!m || !m.bvid || m.attr === 9) continue;
          all.push(makeOmniTrack('bilibili', String(m.bvid), {
            title: m.title,
            artist: (m.upper && m.upper.name) || 'UP 主',
            album: title,
            coverUrl: m.cover || '',
            duration: Number(m.duration || 0),
            extra: { bvid: String(m.bvid), cid: '' }
          }));
        }
        if (!res.data.has_more || medias.length < 20) break;
      }
      return { title: title, coverUrl: cover || (all[0] && all[0].coverUrl) || '', tracks: all };
    }

    async function searchBilibili(q, limit) {
      var qs = await signBiliQuery({ search_type: 'video', keyword: q, tids: 3, page: 1, page_size: limit || 10 });
      var res = await ctx.http.getJson('https://api.bilibili.com/x/web-interface/wbi/search/type?' + qs, biliHeaders(), 8500).catch(function () { return null; });
      var list = (res && res.code === 0 && res.data && Array.isArray(res.data.result) && res.data.result) || [];
      return list.slice(0, limit || 10).map(function (it) {
        return makeOmniTrack('bilibili', String(it.bvid || ''), {
          title: cleanHtml(it.title),
          artist: cleanHtml(it.author || 'UP 主'),
          album: it.typename || 'B站音频',
          coverUrl: it.pic || '',
          duration: parseClockSec(it.duration),
          extra: { bvid: String(it.bvid || ''), cid: '' }
        });
      }).filter(function (t) { return Boolean(t.extra.bvid); });
    }

    async function fetchBiliRanking() {
      var qs = await signBiliQuery({ rid: 3, type: 'all' });
      var res = await ctx.http.getJson('https://api.bilibili.com/x/web-interface/ranking/v2?' + qs, biliHeaders(), 9000).catch(function () { return null; });
      var list = (res && res.code === 0 && res.data && Array.isArray(res.data.list) && res.data.list) || [];
      return list.slice(0, 30).map(function (it) {
        return makeOmniTrack('bilibili', String(it.bvid) + (it.cid ? '_' + String(it.cid) : ''), {
          title: it.title,
          artist: (it.owner && it.owner.name) || 'UP 主',
          album: it.tname || 'B站音乐总榜',
          coverUrl: it.pic || '',
          duration: Number(it.duration || 0),
          extra: { bvid: String(it.bvid), cid: String(it.cid || '') }
        });
      });
    }

    async function expandBiliVideo(raw) {
      var m = /(BV[0-9A-Za-z]{10})/.exec(raw);
      var bvid = m ? m[1] : '';
      if (!bvid && /b23\.tv\/[0-9A-Za-z]+/i.test(raw)) {
        var uM = /https?:\/\/b23\.tv\/[0-9A-Za-z]+/i.exec(raw);
        if (uM) {
          var hop = await ctx.http.getText(uM[0], biliHeaders(), 8000).catch(function () { return null; });
          var m2 = /(BV[0-9A-Za-z]{10})/.exec(((hop && hop.url) || '') + '\n' + ((hop && hop.body) || ''));
          if (m2) bvid = m2[1];
        }
      }
      if (!bvid) return null;
      await ensureBiliWbi();
      var info = await ctx.http.getJson('https://api.bilibili.com/x/web-interface/view?bvid=' + encodeURIComponent(bvid), biliHeaders(), 9000);
      if (!info || info.code !== 0 || !info.data) return null;
      var d = info.data;
      var pages = Array.isArray(d.pages) && d.pages.length ? d.pages : [{ cid: d.cid, part: d.title, duration: d.duration, page: 1 }];
      return {
        title: d.title || bvid,
        coverUrl: normalizeHttps(d.pic || ''),
        tracks: pages.map(function (pg) {
          return makeOmniTrack('bilibili', d.bvid + '_' + pg.cid, {
            title: pages.length > 1 ? (pg.part || d.title + ' P' + pg.page) : d.title,
            artist: (d.owner && d.owner.name) || 'UP 主',
            album: d.title,
            coverUrl: d.pic || '',
            duration: Number(pg.duration || d.duration || 0),
            extra: { bvid: String(d.bvid), cid: String(pg.cid) }
          });
        })
      };
    }

    async function resolveBilibili(bvid, cid) {
      if (!bvid) return null;
      var cleanCid = String(cid || '');
      if (!cleanCid) {
        var pRes = await ctx.http.getJson('https://api.bilibili.com/x/player/pagelist?bvid=' + encodeURIComponent(bvid), biliHeaders(), 8000).catch(function () { return null; });
        var first = pRes && pRes.code === 0 && Array.isArray(pRes.data) ? pRes.data[0] : null;
        if (first && first.cid) cleanCid = String(first.cid);
      }
      if (!cleanCid) return null;
      var qs = await signBiliQuery({ bvid: bvid, cid: cleanCid, qn: 127, fnval: 4048, fnver: 0, fourk: 1 });
      var playRes = await ctx.http.getJson('https://api.bilibili.com/x/player/wbi/playurl?' + qs, biliHeaders(), 9500).catch(function () { return null; });
      var dash = playRes && playRes.code === 0 && playRes.data && playRes.data.dash;
      if (!dash) return null;
      var playHeaders = { Referer: BILI_REFERER, 'User-Agent': DESKTOP_UA };
      if (prefs.preferLossless && dash.flac && dash.flac.audio) {
        var fu = dash.flac.audio.baseUrl || dash.flac.audio.base_url;
        if (fu && /^https?:\/\//i.test(fu)) return { url: fu, headers: playHeaders, quality: 'flac', sourcePlatform: 'bilibili', sourceTag: '全源 · B站 Hi-Res FLAC' };
      }
      var audios = Array.isArray(dash.audio) ? dash.audio.slice() : [];
      if (!audios.length) return null;
      audios.sort(function (a, b) {
        var ord = { 30280: 4, 30232: 3, 30216: 2 };
        return (ord[Number(b && b.id)] || 1) - (ord[Number(a && a.id)] || 1) || Number((b && b.bandwidth) || 0) - Number((a && a.bandwidth) || 0);
      });
      var bestUrl = audios[0] && (audios[0].baseUrl || audios[0].base_url || (audios[0].backupUrl && audios[0].backupUrl[0]));
      if (!bestUrl) return null;
      var q = Number(audios[0].id || 0) === 30280 ? '320' : '128';
      return { url: bestUrl, headers: playHeaders, quality: q, sourcePlatform: 'bilibili', sourceTag: '全源 · B站 DASH AAC' };
    }

    // ==================== 8. YOUTUBE & YOUTUBE MUSIC FULL-SITE ENGINE ====================
    function runsText(obj) {
      if (!obj) return '';
      if (typeof obj.simpleText === 'string') return obj.simpleText;
      if (Array.isArray(obj.runs)) return obj.runs.map(function (r) { return (r && r.text) || ''; }).join('');
      return '';
    }

    function collectYtmTracks(node, out, seen, limit) {
      if (!node || typeof node !== 'object' || out.length >= limit) return;
      if (Array.isArray(node)) {
        for (var i = 0; i < node.length; i += 1) {
          collectYtmTracks(node[i], out, seen, limit);
          if (out.length >= limit) return;
        }
        return;
      }
      var item = node.musicResponsiveListItemRenderer || node.playlistVideoRenderer || node.videoRenderer;
      if (item && typeof item === 'object') {
        var vid = String(
          item.videoId ||
          (item.playlistItemData && item.playlistItemData.videoId) ||
          (item.overlay && item.overlay.musicItemThumbnailOverlayRenderer && item.overlay.musicItemThumbnailOverlayRenderer.content &&
            item.overlay.musicItemThumbnailOverlayRenderer.content.musicPlayButtonRenderer &&
            item.overlay.musicItemThumbnailOverlayRenderer.content.musicPlayButtonRenderer.playNavigationEndpoint &&
            item.overlay.musicItemThumbnailOverlayRenderer.content.musicPlayButtonRenderer.playNavigationEndpoint.watchEndpoint &&
            item.overlay.musicItemThumbnailOverlayRenderer.content.musicPlayButtonRenderer.playNavigationEndpoint.watchEndpoint.videoId) || ''
        ).trim();
        if (vid && vid.length === 11 && !seen[vid]) {
          seen[vid] = true;
          var isVideo = Boolean(node.videoRenderer || node.playlistVideoRenderer);
          var cols = Array.isArray(item.flexColumns) ? item.flexColumns : [];
          var t0 = cols[0] && cols[0].musicResponsiveListItemFlexColumnRenderer && runsText(cols[0].musicResponsiveListItemFlexColumnRenderer.text);
          var t1 = cols[1] && cols[1].musicResponsiveListItemFlexColumnRenderer && runsText(cols[1].musicResponsiveListItemFlexColumnRenderer.text);
          var title = t0 || runsText(item.title) || 'YouTube Track';
          var rawByline = t1 || runsText(item.ownerText) || runsText(item.longBylineText) || runsText(item.shortBylineText) || '';
          var artistParts = String(rawByline).split('•').map(function (x) { return x.trim(); }).filter(Boolean);
          var artist = artistParts[0] === 'Song' || artistParts[0] === '歌曲' || artistParts[0] === 'Video' ? (artistParts[1] || 'YouTube') : (artistParts[0] || 'YouTube');
          var dur = Number(item.lengthSeconds || 0) || parseClockSec(runsText(item.lengthText));
          if (!dur && artistParts.length > 1) {
            var lastP = artistParts[artistParts.length - 1];
            if (/^\d{1,2}:\d{2}(?::\d{2})?$/.test(lastP)) dur = parseClockSec(lastP);
          }
          var thumbs = (item.thumbnail && item.thumbnail.thumbnails) || (item.thumbnail && item.thumbnail.musicThumbnailRenderer && item.thumbnail.musicThumbnailRenderer.thumbnail && item.thumbnail.musicThumbnailRenderer.thumbnail.thumbnails) || [];
          var cover = thumbs.length ? thumbs[thumbs.length - 1].url : ('https://i.ytimg.com/vi/' + encodeURIComponent(vid) + '/hqdefault.jpg');
          out.push(makeOmniTrack('ytm', vid, {
            title: title,
            artist: artist,
            album: isVideo ? 'YouTube 全站音轨' : 'YouTube Music',
            coverUrl: cover,
            duration: dur,
            extra: { videoId: vid }
          }));
          if (out.length >= limit) return;
        }
      }
      var keys = Object.keys(node);
      for (var k = 0; k < keys.length; k += 1) {
        collectYtmTracks(node[keys[k]], out, seen, limit);
        if (out.length >= limit) return;
      }
    }

    function ytHeaders(isMusic) {
      var h = {
        'User-Agent': DESKTOP_UA,
        'Content-Type': 'application/json',
        Origin: isMusic ? 'https://music.youtube.com' : 'https://www.youtube.com',
        Referer: isMusic ? 'https://music.youtube.com/' : 'https://www.youtube.com/'
      };
      if (isMusic) h['X-YouTube-Client-Name'] = '67';
      if (auth.ytCookie) h.Cookie = auth.ytCookie;
      return h;
    }

    async function searchYtm(q, limit, timeoutMs) {
      var maxCount = limit || 12;
      var to = timeoutMs || 9000;
      var musicTask = ctx.http.postJson(
        'https://music.youtube.com/youtubei/v1/search?prettyPrint=false',
        { context: { client: { clientName: 'WEB_REMIX', clientVersion: '1.20260708.01.00', hl: 'zh-CN', gl: 'US' } }, query: q, params: 'EgWKAQIIAWoMEA4QChADEAQQCRAF' },
        ytHeaders(true),
        to
      ).catch(function () { return null; });
      // Also query full-site YouTube WEB search so official MVs, concerts, Live & covers are included
      var webTask = ctx.http.postJson(
        'https://www.youtube.com/youtubei/v1/search?prettyPrint=false',
        { context: { client: { clientName: 'WEB', clientVersion: '2.20250601.00.00', hl: 'zh-CN', gl: 'US' } }, query: q },
        ytHeaders(false),
        to
      ).catch(function () { return null; });

      var results = await Promise.all([musicTask, webTask]);
      var out = [];
      var seen = {};
      var wantMusicFirst = !/(mv|live|现场|演唱会|翻唱|视频|concert)/i.test(q);
      var firstRes = wantMusicFirst ? results[0] : results[1];
      var secondRes = wantMusicFirst ? results[1] : results[0];
      if (firstRes && firstRes.json) collectYtmTracks(firstRes.json, out, seen, Math.max(6, Math.ceil(maxCount * 0.7)));
      if (secondRes && secondRes.json && out.length < maxCount) collectYtmTracks(secondRes.json, out, seen, maxCount);
      return out.slice(0, maxCount);
    }

    async function fetchYtmPlaylist(listId) {
      var browseId = String(listId || '').indexOf('VL') === 0 ? listId : 'VL' + listId;
      var out = [];
      var seen = {};
      var plTitle = 'YouTube 播放列表';
      var res = await ctx.http.postJson(
        'https://music.youtube.com/youtubei/v1/browse?prettyPrint=false',
        { context: { client: { clientName: 'WEB_REMIX', clientVersion: '1.20260708.01.00', hl: 'zh-CN', gl: 'US' } }, browseId: browseId },
        ytHeaders(true),
        11000
      ).catch(function () { return null; });
      if (res && res.json) collectYtmTracks(res.json, out, seen, 80);

      if (out.length < 2) {
        var webRes = await ctx.http.postJson(
          'https://www.youtube.com/youtubei/v1/browse?prettyPrint=false',
          { context: { client: { clientName: 'WEB', clientVersion: '2.20250601.00.00', hl: 'zh-CN', gl: 'US' } }, browseId: browseId },
          ytHeaders(false),
          11000
        ).catch(function () { return null; });
        if (webRes && webRes.json) {
          var metaTitle = webRes.json.metadata && webRes.json.metadata.playlistMetadataRenderer && webRes.json.metadata.playlistMetadataRenderer.title;
          if (metaTitle) plTitle = String(metaTitle);
          collectYtmTracks(webRes.json, out, seen, 80);
        }
      }
      return { title: plTitle, coverUrl: (out[0] && out[0].coverUrl) || '', tracks: out };
    }

    async function fetchYoutubeSingleTrack(videoId) {
      var cover = 'https://i.ytimg.com/vi/' + encodeURIComponent(videoId) + '/hqdefault.jpg';
      var title = 'YouTube ' + videoId;
      var artist = 'YouTube';
      try {
        var oe = await ctx.http.getJson(
          'https://www.youtube.com/oembed?url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + videoId) + '&format=json',
          { 'User-Agent': DESKTOP_UA },
          6000
        );
        if (oe && oe.title) title = String(oe.title);
        if (oe && oe.author_name) artist = String(oe.author_name);
        if (oe && oe.thumbnail_url) cover = normalizeHttps(oe.thumbnail_url);
      } catch (e) {}
      return makeOmniTrack('ytm', videoId, {
        title: title,
        artist: artist,
        album: 'YouTube 全站音轨',
        coverUrl: cover,
        extra: { videoId: videoId }
      });
    }

    async function resolveYtm(videoId) {
      if (!videoId) return null;
      var base = String(auth.ytBridgeUrl || DEFAULT_YT_BRIDGE).trim().replace(/\/+$/, '');
      if (base && /^https?:\/\//i.test(base)) {
        var br = await ctx.http.postJson(base + '/yt', { videoId: videoId, cookie: auth.ytCookie || '' }, { 'Content-Type': 'application/json' }, 11000).catch(function () { return null; });
        if (br && br.status >= 200 && br.status < 300 && br.json && typeof br.json.url === 'string' && /^https?:\/\//i.test(br.json.url)) {
          return { url: br.json.url, headers: br.json.headers || {}, quality: Number(br.json.bitrate || 0) >= 220000 ? '320' : '128', sourcePlatform: 'ytm', sourceTag: '全源 · YouTube Bridge' };
        }
        var br2 = await ctx.http.request({ url: base + '/resolve?videoId=' + encodeURIComponent(videoId), method: 'GET', timeoutMs: 8000 }).catch(function () { return null; });
        if (br2 && br2.status === 200) {
          try {
            var bj = JSON.parse(br2.body || '{}');
            if (bj && bj.url && /^https?:\/\//i.test(bj.url)) {
              return { url: bj.url, headers: bj.headers || {}, quality: '320', sourcePlatform: 'ytm', sourceTag: '全源 · YouTube Bridge' };
            }
          } catch (e) {}
        }
      }
      var clients = [
        { num: 28, ua: 'com.google.android.apps.youtube.vr.oculus/1.60.19 (Linux; U; Android 12L; eureka-user Build/SQ3A.220605.009.A1) gzip', client: { clientName: 'ANDROID_VR', clientVersion: '1.60.19', deviceMake: 'Oculus', deviceModel: 'Quest 3', osName: 'Android', osVersion: '12L', androidSdkVersion: 32, hl: 'en', gl: 'US' } },
        { num: 5, ua: 'com.google.ios.youtube/20.10.4 (iPhone16,2; U; CPU iOS 18_3_2 like Mac OS X;)', client: { clientName: 'IOS', clientVersion: '20.10.4', deviceMake: 'Apple', deviceModel: 'iPhone16,2', osName: 'iPhone', osVersion: '18.3.2.22D82', hl: 'en', gl: 'US' } }
      ];
      for (var i = 0; i < clients.length; i += 1) {
        var c = clients[i];
        var pHdr = { 'User-Agent': c.ua, 'Content-Type': 'application/json', 'X-YouTube-Client-Name': String(c.num), 'X-YouTube-Client-Version': c.client.clientVersion };
        if (auth.ytCookie) pHdr.Cookie = auth.ytCookie;
        var pr = await ctx.http.postJson(
          'https://www.youtube.com/youtubei/v1/player?prettyPrint=false',
          { context: { client: c.client }, videoId: videoId, contentCheckOk: true, racyCheckOk: true },
          pHdr,
          10000
        ).catch(function () { return null; });
        var sd = pr && pr.json && pr.json.streamingData;
        var formats = (sd && Array.isArray(sd.adaptiveFormats) ? sd.adaptiveFormats : []).filter(function (f) {
          var mime = String((f && f.mimeType) || '').toLowerCase();
          return f && f.url && (mime.indexOf('audio/mp4') >= 0 || mime.indexOf('mp4a') >= 0);
        });
        if (formats.length) {
          formats.sort(function (a, b) {
            var ra = Number(a.itag) === 141 ? 3 : Number(a.itag) === 140 ? 2 : 1;
            var rb = Number(b.itag) === 141 ? 3 : Number(b.itag) === 140 ? 2 : 1;
            return rb - ra || Number(b.bitrate || 0) - Number(a.bitrate || 0);
          });
          var best = formats[0];
          return { url: best.url, headers: { 'User-Agent': c.ua }, quality: Number(best.itag) === 141 ? '320' : '128', sourcePlatform: 'ytm', sourceTag: '全源 · YouTube AAC' };
        }
      }
      return null;
    }

    // ==================== 9. APPLE MUSIC CATALOG ENGINE ====================
    async function searchApple(q, limit) {
      var sf = prefs.appleRegion || 'hk';
      var res = await ctx.http.request({
        url: 'https://itunes.apple.com/search?media=music&entity=song&limit=' + (limit || 10) + '&country=' + encodeURIComponent(sf) + '&term=' + encodeURIComponent(q),
        method: 'GET', timeoutMs: 8500
      }).catch(function () { return null; });
      if (!res || res.status < 200 || res.status >= 300) return [];
      var j = null;
      try { j = JSON.parse(res.body || '{}'); } catch (e) { return []; }
      var rows = (j && j.results) || [];
      return rows.map(function (r) {
        return makeOmniTrack('apple', sf + '_' + r.trackId, {
          title: r.trackName,
          artist: r.artistName,
          album: r.collectionName || '',
          coverUrl: String(r.artworkUrl100 || '').replace(/\/\d+x\d+(?:bb|cc)?\.(jpg|png|webp)/i, '/600x600bb.jpg'),
          duration: Math.round(Number(r.trackTimeMillis || 0) / 1000)
        });
      });
    }

    async function fetchAppleTop50(limitCount) {
      var sf = prefs.appleRegion || 'hk';
      var n = limitCount || 50;
      var res = await ctx.http.request({ url: 'https://rss.applemarketingtools.com/api/v2/' + encodeURIComponent(sf) + '/music/most-played/' + n + '/songs.json', method: 'GET', timeoutMs: 10000 });
      if (!res || res.status < 200 || res.status >= 300) return [];
      var j = JSON.parse(res.body || '{}');
      var rows = (j && j.feed && j.feed.results) || [];
      return rows.map(function (r) {
        return makeOmniTrack('apple', sf + '_' + r.id, {
          title: r.name,
          artist: r.artistName,
          album: r.collectionName || '',
          coverUrl: String(r.artworkUrl100 || '').replace(/\/\d+x\d+(?:bb|cc)?\.(jpg|png|webp)/i, '/600x600bb.jpg'),
          duration: 0
        });
      });
    }

    // ==================== 10. QISHUI SHARE PARSER ====================
    function extractBalancedJson(html, marker) {
      var str = String(html || '');
      var idx = str.indexOf(marker);
      if (idx < 0) return null;
      var start = str.indexOf('{', idx);
      if (start < 0) return null;
      var depth = 0; var inStr = false; var esc = false;
      for (var i = start; i < str.length; i += 1) {
        var ch = str.charAt(i);
        if (inStr) {
          if (esc) esc = false;
          else if (ch === '\\') esc = true;
          else if (ch === '"') inStr = false;
          continue;
        }
        if (ch === '"') inStr = true;
        else if (ch === '{') depth += 1;
        else if (ch === '}') {
          depth -= 1;
          if (depth === 0) {
            try { return JSON.parse(str.slice(start, i + 1)); } catch (e) { return null; }
          }
        }
      }
      return null;
    }

    function pickQishuiCoverUrl(obj) {
      if (!obj) return '';
      if (typeof obj === 'string') return normalizeHttps(obj);
      var urls = Array.isArray(obj.urls) ? obj.urls : (Array.isArray(obj.url_list) ? obj.url_list : []);
      var uri = String(obj.uri || '').trim();
      if (urls.length) {
        var prefix = String(urls[0] || '').trim();
        if (prefix && uri && prefix.indexOf(uri) === -1) {
          return normalizeHttps(prefix + uri + '~c5_720x720.jpeg');
        }
        return normalizeHttps(prefix);
      }
      return '';
    }

    function pickNonEmptyList(candidates) {
      for (var i = 0; i < candidates.length; i += 1) {
        if (Array.isArray(candidates[i]) && candidates[i].length > 0) return candidates[i];
      }
      return [];
    }

    function findQishuiPageData(rd) {
      var loader = (rd && rd.loaderData) || {};
      if (loader.playlist_page) return loader.playlist_page;
      if (loader.playlist) return loader.playlist;
      var keys = Object.keys(loader);
      for (var i = 0; i < keys.length; i += 1) {
        var v = loader[keys[i]];
        if (v && typeof v === 'object' && (v.playlistInfo || v.playlist_info || v.medias || v.trackList || v.track_list || v.audioWithLyricsOptionList)) {
          return v;
        }
      }
      return {};
    }

    function parseQishuiPlaylistRouterData(rd, fallbackId) {
      var page = findQishuiPageData(rd);
      var info = page.playlistInfo || page.playlist_info || page.playlist || {};
      var list = pickNonEmptyList([
        page.medias,
        page.audioWithLyricsOptionList,
        page.trackList,
        page.track_list,
        info.tracks,
        info.trackList,
        info.medias
      ]);
      var tracks = [];
      for (var i = 0; i < list.length; i += 1) {
        var raw = list[i];
        if (!raw) continue;
        var t = raw.track || (raw.entity && raw.entity.track) || raw;
        var title = String(t.name || t.title || raw.name || raw.title || '').trim();
        if (!title) continue;
        var arts = Array.isArray(t.artists)
          ? t.artists.map(function (a) { return a && (a.name || a.title); }).filter(Boolean).join(' / ')
          : String(t.artist || '');
        var cUrl = pickQishuiCoverUrl((t.album && t.album.url_cover) || t.url_cover || t.cover || raw.coverUrl);
        var rawDur = Number(t.duration || t.duration_ms || 0);
        var durSec = rawDur > 10000 ? Math.round(rawDur / 1000) : Math.round(rawDur);
        tracks.push(makeOmniTrack('qishui', String(t.id || t.track_id || (fallbackId + '_' + i)), {
          title: title,
          artist: arts || '汽水音乐人',
          album: (t.album && (t.album.name || t.album.title)) || t.albumName || '',
          coverUrl: cUrl,
          duration: durSec
        }));
      }
      var plCover = pickQishuiCoverUrl(info.url_cover || info.cover) || (tracks[0] && tracks[0].coverUrl) || '';
      return {
        id: String(info.id || fallbackId || ''),
        title: String(info.title || info.name || info.public_title || '汽水分享歌单'),
        coverUrl: plCover,
        tracks: tracks
      };
    }

    async function fetchQishuiShare(rawInput) {
      var text = String(rawInput || '').trim();
      var hdrs = {
        'User-Agent': MOBILE_UA,
        Accept: 'text/html,application/xhtml+xml,*/*',
        'Accept-Language': 'zh-CN,zh;q=0.9'
      };
      if (auth.qishuiCookie) hdrs.Cookie = auth.qishuiCookie;

      var searchBlob = text;
      var directRouterData = null;

      var shortM = /https?:\/\/(?:qishui\.douyin\.com|luna\.douyin\.com|v\.douyin\.com)\/[^\s"'<>，。！？）】》]+/i.exec(text);
      if (shortM && !/(?:playlist_id|track_id)=\d+/i.test(shortM[0])) {
        var hop = await ctx.http.request({ url: shortM[0], method: 'GET', headers: hdrs, timeoutMs: 10000 });
        var hopLoc = (hop && hop.headers && (hop.headers.location || hop.headers.Location)) || '';
        var hopUrl = (hop && (hop.url || hop.finalUrl)) || '';
        var hopBody = String((hop && hop.body) || '');
        searchBlob = [text, hopUrl, hopLoc, hopBody.slice(0, 60000)].join('\n');
        var hopRd = extractBalancedJson(hopBody, '_ROUTER_DATA');
        if (hopRd && hopRd.loaderData) {
          directRouterData = hopRd;
          var hopPage = findQishuiPageData(hopRd);
          var hopInfo = hopPage.playlistInfo || hopPage.playlist_info || hopPage.playlist || {};
          if (hopInfo && hopInfo.id) searchBlob += '\nplaylist_id=' + hopInfo.id;
        }
      }

      if (directRouterData) {
        var directParsed = parseQishuiPlaylistRouterData(directRouterData, 'qishui');
        if (directParsed.tracks.length) return directParsed;
      }

      var plM = /playlist_id=(\d+)/i.exec(searchBlob) || /\/playlist\/(\d+)/i.exec(searchBlob);
      if (plM && plM[1]) {
        var h5 = await ctx.http.request({
          url: 'https://music.douyin.com/qishui/share/playlist?playlist_id=' + encodeURIComponent(plM[1]),
          method: 'GET',
          headers: hdrs,
          timeoutMs: 10000
        });
        if (!h5 || (h5.status && (h5.status < 200 || h5.status >= 400))) {
          throw new Error('汽水歌单页请求异常（HTTP ' + ((h5 && h5.status) || 0) + '）');
        }
        var rd = extractBalancedJson(h5.body, '_ROUTER_DATA');
        if (!rd) {
          throw new Error('未能从汽水分享页提取 _ROUTER_DATA，请稍后重试');
        }
        var parsedPl = parseQishuiPlaylistRouterData(rd, plM[1]);
        if (!parsedPl.tracks.length) {
          throw new Error('歌单曲目为空（请确认歌单已设为公开）');
        }
        return parsedPl;
      }

      var trM = /track_id=(\d+)/i.exec(searchBlob) || /\/track\/(\d+)/i.exec(searchBlob);
      if (trM && trM[1]) {
        var seo = await ctx.http.request({
          url: 'https://beta-luna.douyin.com/luna/h5/seo_track?track_id=' + encodeURIComponent(trM[1]),
          method: 'GET',
          headers: hdrs,
          timeoutMs: 9000
        }).catch(function () { return null; });
        var sj = null;
        try { sj = seo && seo.body ? JSON.parse(seo.body) : null; } catch (e) { sj = null; }
        var tr = sj && (sj.track || (sj.seo_track && sj.seo_track.track));
        if (!tr) {
          var th5 = await ctx.http.request({
            url: 'https://music.douyin.com/qishui/share/track?track_id=' + encodeURIComponent(trM[1]),
            method: 'GET',
            headers: hdrs,
            timeoutMs: 9000
          }).catch(function () { return null; });
          var trd = extractBalancedJson(th5 && th5.body, '_ROUTER_DATA');
          var tLoader = (trd && trd.loaderData) || {};
          var tPage = tLoader.track_page || {};
          tr = tPage.track || (tPage.audioWithLyricsOption && tPage.audioWithLyricsOption.track) || null;
        }
        if (tr && (tr.name || tr.title)) {
          var a2 = Array.isArray(tr.artists) ? tr.artists.map(function (a) { return a && (a.name || a.title); }).filter(Boolean).join(' / ') : '';
          var c2 = pickQishuiCoverUrl((tr.album && tr.album.url_cover) || tr.url_cover || tr.cover);
          var rawDur2 = Number(tr.duration || tr.duration_ms || 0);
          var dur2 = rawDur2 > 10000 ? Math.round(rawDur2 / 1000) : Math.round(rawDur2);
          return {
            title: tr.name || tr.title || '汽水单曲',
            coverUrl: c2,
            tracks: [makeOmniTrack('qishui', trM[1], {
              title: tr.name || tr.title,
              artist: a2 || '汽水音乐人',
              album: (tr.album && (tr.album.name || tr.album.title)) || '',
              coverUrl: c2,
              duration: dur2
            })]
          };
        }
        throw new Error('未能提取该汽水单曲信息');
      }

      throw new Error('短链未能解析出 playlist_id 或 track_id，请重新在汽水音乐复制分享链接');
    }

    // ==================== 11. SPOTIFY PUBLIC EMBED PARSER ====================
    async function fetchSpotifyPublic(kind, id) {
      var res = await ctx.http.request({
        url: 'https://open.spotify.com/embed/' + kind + '/' + encodeURIComponent(id),
        method: 'GET', headers: { 'User-Agent': DESKTOP_UA }, timeoutMs: 11000
      });
      if (!res || res.status < 200 || res.status >= 300) throw new Error('Spotify 页面请求失败（请确认代理连通）');
      var m = /<script id="__NEXT_DATA__" type="application\/json">([\s\S]*?)<\/script>/i.exec(res.body || '');
      if (!m) throw new Error('未能解析 Spotify 公开数据结构');
      var data = JSON.parse(m[1]);
      var entity = data && data.props && data.props.pageProps && data.props.pageProps.state && data.props.pageProps.state.data && data.props.pageProps.state.data.entity;
      if (!entity) throw new Error('该 Spotify 链接可能为私密或已失效');
      var title = String(entity.name || entity.title || 'Spotify 歌单');
      var cover = normalizeHttps(String((entity.coverArt && entity.coverArt.sources && entity.coverArt.sources[0] && entity.coverArt.sources[0].url) || ''));
      var rawList = Array.isArray(entity.trackList) ? entity.trackList : [];
      return {
        title: title,
        coverUrl: cover,
        tracks: rawList.map(function (t, idx) {
          return makeOmniTrack('spotify', String(t.uri || id + '_' + idx).replace(/[^A-Za-z0-9_-]/g, ''), {
            title: t.title || 'Unknown Track',
            artist: String(t.subtitle || 'Unknown Artist').replace(/\u00a0/g, ' '),
            album: kind === 'album' ? title : '',
            coverUrl: cover,
            duration: Math.round(Number(t.duration || 0) / 1000)
          });
        })
      };
    }

    // ==================== DISCOVER POSTER COVER HYDRATION ====================
    function updateChartCard(id, patch) {
      for (var i = 0; i < chartCards.length; i += 1) {
        if (chartCards[i].id === id) {
          chartCards[i] = Object.assign({}, chartCards[i], patch);
          return;
        }
      }
    }

    async function hydrateAllChartCovers(showToast) {
      if (hydratingCovers) return;
      hydratingCovers = true;
      ctx.ui.refreshPanel();
      var updatedCount = 0;
      try {
        var ncmTask = eapiPost('/api/toplist', {}, 6500).then(function (json) {
          var list = (json && Array.isArray(json.list) && json.list) || [];
          var byId = {};
          for (var i = 0; i < list.length; i += 1) {
            if (list[i] && list[i].id) byId[String(list[i].id)] = list[i];
          }
          var ids = ['19723756', '3778678', '3779629'];
          for (var j = 0; j < ids.length; j += 1) {
            var hit = byId[ids[j]];
            if (hit && hit.coverImgUrl) {
              updateChartCard('ncm_' + ids[j], {
                coverUrl: normalizeHttps(hit.coverImgUrl),
                sub: String(hit.updateFrequency || '').trim() || undefined
              });
              updatedCount += 1;
            }
          }
        }).catch(function () {});

        var qqBody = {};
        var qqIds = [26, 60, 62];
        for (var qi = 0; qi < qqIds.length; qi += 1) {
          qqBody['top_' + qqIds[qi]] = {
            module: 'musicToplist.ToplistInfoServer',
            method: 'GetDetail',
            param: { topId: qqIds[qi], offset: 0, num: 1, period: '' }
          };
        }
        var qqTask = musicuPost(qqBody, 6500).then(function (json) {
          if (!json) return;
          for (var k = 0; k < qqIds.length; k += 1) {
            var node = json['top_' + qqIds[k]] && json['top_' + qqIds[k]].data;
            var meta = node && node.data;
            var firstSong = node && Array.isArray(node.songInfoList) ? node.songInfoList[0] : null;
            var fallbackAlb = firstSong && firstSong.album && firstSong.album.mid
              ? 'https://y.gtimg.cn/music/photo_new/T002R300x300M000' + firstSong.album.mid + '.jpg'
              : '';
            var pic = normalizeHttps((meta && (meta.frontPicUrl || meta.mbFrontLogoUrl || meta.headPicUrl)) || fallbackAlb);
            if (pic) {
              var patch = { coverUrl: pic };
              if (meta && meta.updateTime) patch.sub = '更新于 ' + String(meta.updateTime);
              updateChartCard('qq_' + qqIds[k], patch);
              updatedCount += 1;
            }
          }
        }).catch(function () {});

        var biliTask = fetchBiliRanking().then(function (tracks) {
          var top = tracks && tracks[0];
          if (top && top.coverUrl) {
            updateChartCard('bili_rank', {
              coverUrl: top.coverUrl,
              sub: 'TOP1 · ' + String(top.title || '').slice(0, 14)
            });
            updatedCount += 1;
          }
        }).catch(function () {});

        var appleTask = fetchAppleTop50(5).then(function (tracks) {
          var top = tracks && tracks[0];
          var sf = String(prefs.appleRegion || 'hk').toUpperCase();
          if (top && top.coverUrl) {
            updateChartCard('apple_top', {
              coverUrl: top.coverUrl,
              sub: sf + ' · #1 ' + String(top.title || '').slice(0, 12)
            });
            updatedCount += 1;
          }
        }).catch(function () {});

        await Promise.all([ncmTask, qqTask, biliTask, appleTask]);
        await saveCoversCache();
        if (showToast) {
          ctx.ui.haptic('success');
          ctx.ui.toast(updatedCount > 0 ? '已刷新 ' + updatedCount + ' 张跨平台官方热榜封面' : '封面已是最新或网络暂不可达');
        }
      } finally {
        hydratingCovers = false;
        ctx.ui.refreshPanel();
      }
    }

    async function syncAllLoggedPlaylists(showToast) {
      if (syncingPlaylists) return;
      syncingPlaylists = true;
      ctx.ui.refreshPanel();
      try {
        var tasks = [];
        if (extractMusicU(auth.neteaseMusicU)) tasks.push(syncNeteaseProfileAndPlaylists());
        var qqCred = parseQqCreds();
        if (qqCred.uin && qqCred.key) tasks.push(syncQqProfileAndPlaylists());
        if (String(auth.biliSessdata || '').trim()) tasks.push(syncBiliProfileAndFavorites());
        if (tasks.length) await Promise.all(tasks);
        if (showToast) ctx.ui.toast('跨平台账号歌单已同步');
      } finally {
        syncingPlaylists = false;
        ctx.ui.refreshPanel();
      }
    }

    // ==================== CONNECTIVITY HEALTH DIAGNOSTICS ====================
    async function pingSingleSource(srcId) {
      var t0 = Date.now();
      try {
        if (srcId === 'netease') {
          var nj = await eapiPost('/api/toplist', {}, 4500);
          var nok = Boolean(nj && Array.isArray(nj.list) && nj.list.length > 0);
          return { ok: nok, ms: Date.now() - t0, detail: nok ? 'EAPI 正常' : '返回为空' };
        }
        if (srcId === 'qq') {
          var qj = await musicuPost({
            req_0: { module: 'music.search.SearchCgiService', method: 'DoSearchForQQMusicDesktop', param: { query: '周杰伦', page_num: 1, num_per_page: 1, search_type: 0 } }
          }, 4500);
          var ql = qj && qj.req_0 && qj.req_0.data && qj.req_0.data.body && qj.req_0.data.body.song && qj.req_0.data.body.song.list;
          var qok = Boolean(Array.isArray(ql) && ql.length > 0);
          return { ok: qok, ms: Date.now() - t0, detail: qok ? 'musicu 正常' : '返回异常' };
        }
        if (srcId === 'bodian') {
          var bj = await callBodian('/api/search/music/list', [['keyword', '周杰伦'], ['pn', '1'], ['rn', '1'], ['correct', '1']], 4500);
          var bok = Boolean(bj && Number(bj.code) === 200);
          return { ok: bok, ms: Date.now() - t0, detail: bok ? '签名接口正常' : '签名超时' };
        }
        if (srcId === 'migu') {
          var mr = await ctx.http.request({
            url: 'https://app.u.nf.migu.cn/pc/resource/song/item/search/v1.0?text=test&pageNo=1&pageSize=1',
            method: 'GET', headers: { Referer: 'https://music.migu.cn/', 'User-Agent': DESKTOP_UA }, timeoutMs: 4500
          });
          var mok = Boolean(mr && mr.status >= 200 && mr.status < 300);
          return { ok: mok, ms: Date.now() - t0, detail: mok ? 'HTTP ' + mr.status : '连接失败' };
        }
        if (srcId === 'kuwo') {
          var kr = await ctx.http.request({
            url: 'https://search.kuwo.cn/r.s?client=kt&all=test&pn=0&rn=1&ft=music&encoding=utf8&rformat=json&mobi=1',
            method: 'GET', headers: { 'User-Agent': MOBILE_UA }, timeoutMs: 4500
          });
          var kok = Boolean(kr && kr.status >= 200 && kr.status < 300);
          return { ok: kok, ms: Date.now() - t0, detail: kok ? 'HTTP ' + kr.status : '连接失败' };
        }
        if (srcId === 'bilibili') {
          var br = await ctx.http.getJson('https://api.bilibili.com/x/frontend/finger/spi', { 'User-Agent': DESKTOP_UA, Referer: BILI_REFERER }, 4500);
          var brok = Boolean(br && br.code === 0);
          return { ok: brok, ms: Date.now() - t0, detail: brok ? 'WBI 正常' : '连接异常' };
        }
        if (srcId === 'ytm') {
          var yr = await ctx.http.postJson(
            'https://music.youtube.com/youtubei/v1/search?prettyPrint=false',
            { context: { client: { clientName: 'WEB_REMIX', clientVersion: '1.20260708.01.00', hl: 'en', gl: 'US' } }, query: 'music', params: 'EgWKAQIIAWoMEA4QChADEAQQCRAF' },
            ytHeaders(true),
            4500
          );
          var yok = Boolean(yr && yr.status >= 200 && yr.status < 300 && yr.json);
          return { ok: yok, ms: Date.now() - t0, detail: yok ? 'InnerTube 正常' : '需开启代理' };
        }
        if (srcId === 'apple') {
          var sf = prefs.appleRegion || 'hk';
          var ar = await ctx.http.request({
            url: 'https://itunes.apple.com/search?media=music&entity=song&limit=1&country=' + encodeURIComponent(sf) + '&term=music',
            method: 'GET', timeoutMs: 4500
          });
          var aok = Boolean(ar && ar.status >= 200 && ar.status < 300);
          return { ok: aok, ms: Date.now() - t0, detail: aok ? sf.toUpperCase() + ' 目录正常' : '需开启代理' };
        }
        return { ok: false, ms: Date.now() - t0, detail: '不支持诊断' };
      } catch (e) {
        return { ok: false, ms: Date.now() - t0, detail: '超时/不可达' };
      }
    }

    async function runAllHealthChecks() {
      if (checkingHealth) return;
      checkingHealth = true;
      healthSummaryText = '正在并发探测 8 大核心音源延迟…';
      ctx.ui.refreshPanel();
      try {
        var results = await Promise.all(HEALTH_TARGETS.map(function (id) {
          return pingSingleSource(id).then(function (r) { return { id: id, res: r }; });
        }));
        var okCount = 0;
        for (var i = 0; i < results.length; i += 1) {
          healthMap[results[i].id] = results[i].res;
          if (results[i].res.ok) okCount += 1;
        }
        healthSummaryText = '诊断完成：' + okCount + '/' + HEALTH_TARGETS.length + ' 核心音源连通正常';
        ctx.ui.haptic(okCount > 0 ? 'success' : 'light');
        ctx.ui.toast(healthSummaryText, 2800);
      } finally {
        checkingHealth = false;
        ctx.ui.refreshPanel();
      }
    }

    // ==================== ALL-PLATFORM MULTI-METHOD LOGIN CENTER ====================
    function isDesktopEnv() {
      if (!ctx.env) return false;
      if (typeof ctx.env.isDesktop === 'boolean') return ctx.env.isDesktop;
      var p = String(ctx.env.platform || '').toLowerCase();
      return p === 'desktop' || p === 'windows' || p === 'macos' || p === 'linux' || p === 'win32' || p === 'darwin';
    }

    function openOmniPanel() {
      if (ctx.ui && typeof ctx.ui.openSelfPanel === 'function') {
        ctx.ui.openSelfPanel();
      } else if (ctx.ui && typeof ctx.ui.openPanel === 'function') {
        ctx.ui.openPanel();
      }
    }

    function getWebLoginFn() {
      if (ctx.webAuth && typeof ctx.webAuth.openLogin === 'function') {
        return function (opts) { return ctx.webAuth.openLogin(opts); };
      }
      if (ctx.auth && typeof ctx.auth.openWebLogin === 'function') {
        return function (opts) { return ctx.auth.openWebLogin(opts); };
      }
      return null;
    }

    function isWebLoginAvailable() {
      if (ctx.webAuth && typeof ctx.webAuth.openLogin === 'function') {
        if (typeof ctx.webAuth.isSupported === 'function') {
          try { return Boolean(ctx.webAuth.isSupported()); } catch (e) { return true; }
        }
        return true;
      }
      if (ctx.auth && typeof ctx.auth.openWebLogin === 'function') {
        if (typeof ctx.auth.isWebLoginSupported === 'function') {
          try { return Boolean(ctx.auth.isWebLoginSupported()); } catch (e) { return true; }
        }
        return true;
      }
      return false;
    }

    // ---- 1A. NetEase Native In-App QR Login ----
    async function startNeteaseQrLogin() {
      stopQrSession(false);
      var myGen = qrPollGen;
      qrSession = {
        active: true,
        platform: 'netease',
        title: '网易云音乐 · 扫码登录',
        subtitle: '打开手机网易云音乐 App 扫一扫确认登录（若遇风控可改用下方网页登录）',
        value: '',
        imageUrl: '',
        status: 'loading',
        statusText: '正在申请网易云登录二维码…'
      };
      ctx.ui.refreshPanel();
      try {
        var usePlain = false;
        var unikey = '';
        var keyCode = 0;
        try {
          var keyRes = await eapiPostFull('/api/login/qrcode/unikey', { type: 3 }, 7000);
          keyCode = Number((keyRes && keyRes.json && keyRes.json.code) || 0);
          unikey = String((keyRes && keyRes.json && keyRes.json.unikey) || '').trim();
        } catch (e) {}
        if (!unikey && keyCode !== -462 && keyCode !== 8821) {
          usePlain = true;
          var pRes = await ctx.http.request({
            url: 'https://music.163.com/api/login/qrcode/unikey?type=1',
            method: 'GET',
            headers: { 'User-Agent': DESKTOP_UA, Referer: 'https://music.163.com/' },
            timeoutMs: 7000
          });
          var pj = JSON.parse((pRes && pRes.body) || '{}');
          keyCode = Number(pj.code || 0);
          unikey = String(pj.unikey || '').trim();
        }
        if (myGen !== qrPollGen) return;
        if (keyCode === -462 || keyCode === 8821) {
          qrSession = Object.assign({}, qrSession, { status: 'error', statusText: '触发网易风控 (' + keyCode + ')，建议点下方「网页登录」完成安全认证' });
          ctx.ui.refreshPanel();
          return;
        }
        if (!unikey) throw new Error('未能获取网易云二维码凭证');
        qrSession = Object.assign({}, qrSession, {
          value: 'https://music.163.com/login?codekey=' + unikey,
          status: 'waiting',
          statusText: '等待手机网易云音乐 App 扫码…'
        });
        ctx.ui.refreshPanel();

        (async function () {
          for (var round = 0; round < 65; round += 1) {
            await delay(2300);
            if (myGen !== qrPollGen) return;
            try {
              var chk = null;
              var ckList = [];
              if (usePlain) {
                var r = await ctx.http.request({
                  url: 'https://music.163.com/api/login/qrcode/client/login?key=' + encodeURIComponent(unikey) + '&type=1',
                  method: 'GET',
                  headers: { 'User-Agent': DESKTOP_UA, Referer: 'https://music.163.com/' },
                  timeoutMs: 7000
                });
                chk = JSON.parse((r && r.body) || '{}');
                ckList = collectSetCookies(r);
              } else {
                var full = await eapiPostFull('/api/login/qrcode/client/login', { key: unikey, type: 3 }, 7000);
                chk = full.json || {};
                ckList = full.setCookies || [];
              }
              if (myGen !== qrPollGen) return;
              var code = Number((chk && chk.code) || 0);
              if (code === 800) {
                qrSession = Object.assign({}, qrSession, { status: 'expired', statusText: '二维码已过期，点击刷新重新生成' });
                ctx.ui.refreshPanel();
                return;
              }
              if (code === 802) {
                qrSession = Object.assign({}, qrSession, { status: 'scanned', statusText: '已扫码，请在网易云 App 上点击「确认登录」' });
                ctx.ui.refreshPanel();
                continue;
              }
              if (code === -462 || code === 8821) {
                qrSession = Object.assign({}, qrSession, { status: 'error', statusText: '网易安全校验拦截 (' + code + ')，请改用「网页登录」' });
                ctx.ui.refreshPanel();
                return;
              }
              if (code === 803) {
                var musicU = extractMusicU(ckList) || extractMusicU((chk && chk.cookie) || '');
                if (!musicU) {
                  qrSession = Object.assign({}, qrSession, { status: 'error', statusText: '未捕获到 MUSIC_U，请改用「网页登录」' });
                  ctx.ui.refreshPanel();
                  return;
                }
                auth.neteaseMusicU = musicU;
                auth.neteaseNickname = '';
                auth.neteaseVip = false;
                streamCache = {};
                wsFeedCache = {};
                await saveAuth();
                stopQrSession(true);
                await syncNeteaseProfileAndPlaylists();
                ctx.ui.haptic('success');
                ctx.ui.toast('网易云扫码登录成功' + (auth.neteaseNickname ? '：' + auth.neteaseNickname : ''));
                ctx.ui.refreshPanel();
                return;
              }
            } catch (e) {}
          }
          if (myGen === qrPollGen) {
            qrSession = Object.assign({}, qrSession, { status: 'expired', statusText: '扫码超时，请点击刷新二维码' });
            ctx.ui.refreshPanel();
          }
        })();
      } catch (e) {
        if (myGen !== qrPollGen) return;
        qrSession = Object.assign({}, qrSession, { status: 'error', statusText: '生成失败：' + ((e && e.message) || '请重试或改用网页登录') });
        ctx.ui.refreshPanel();
      }
    }

    // ---- 1B. NetEase Official WebView Login ----
    async function startNeteaseWebLogin() {
      var openWeb = getWebLoginFn();
      if (!openWeb) {
        ctx.ui.toast('当前环境不支持内置网页登录，请使用扫码或下方手动 Cookie', 3200);
        return;
      }
      if (webLoginBusy) return;
      stopQrSession(true);
      webLoginBusy = 'netease';
      ctx.ui.refreshPanel();
      try {
        var res = await openWeb({
          url: 'https://music.163.com/#/login',
          title: '网易云音乐官方网页登录',
          cookieUrls: ['https://music.163.com/', 'https://interface.music.163.com/', 'https://y.music.163.com/', 'https://163.com/'],
          requiredCookieGroups: [['MUSIC_U']],
          userAgent: DESKTOP_UA,
          clearExistingCookies: true
        });
        if (!res || !res.ok) {
          if (res && !res.cancelled && res.error) ctx.ui.toast(res.error, 3400);
          return;
        }
        var captured = String((res.cookies && res.cookies.MUSIC_U) || extractMusicU(res.cookie) || '').trim();
        if (captured.length < 16) {
          ctx.ui.toast('未采集到有效 MUSIC_U，请重试登录', 3200);
          return;
        }
        auth.neteaseMusicU = captured;
        auth.neteaseNickname = '';
        auth.neteaseVip = false;
        streamCache = {};
        wsFeedCache = {};
        await saveAuth();
        await syncNeteaseProfileAndPlaylists();
        ctx.ui.haptic('success');
        ctx.ui.toast('网易云登录成功' + (auth.neteaseNickname ? '：' + auth.neteaseNickname : ''));
      } catch (e) {
        ctx.ui.toast('网易云网页登录失败：' + ((e && e.message) || '请重试'), 3400);
      } finally {
        webLoginBusy = '';
        ctx.ui.refreshPanel();
      }
    }

    // ---- 2A. Bilibili Native In-App QR Login ----
    async function startBiliQrLogin() {
      stopQrSession(false);
      var myGen = qrPollGen;
      qrSession = {
        active: true,
        platform: 'bilibili',
        title: 'Bilibili · 扫码登录',
        subtitle: '打开手机哔哩哔哩 App 扫一扫授权，登录后自动解锁个人收藏夹与大会员 Hi-Res FLAC',
        value: '',
        imageUrl: '',
        status: 'loading',
        statusText: '正在申请 B 站登录二维码…'
      };
      ctx.ui.refreshPanel();
      try {
        var gen = await ctx.http.getJson(
          'https://passport.bilibili.com/x/passport-login/web/qrcode/generate',
          { 'User-Agent': DESKTOP_UA, Referer: 'https://passport.bilibili.com/login' },
          8000
        );
        if (myGen !== qrPollGen) return;
        var qUrl = gen && gen.code === 0 && gen.data ? String(gen.data.url || '') : '';
        var qKey = gen && gen.code === 0 && gen.data ? String(gen.data.qrcode_key || '') : '';
        if (!qUrl || !qKey) throw new Error('未能获取 B 站二维码');
        qrSession = Object.assign({}, qrSession, {
          value: qUrl,
          status: 'waiting',
          statusText: '等待手机哔哩哔哩 App 扫码…'
        });
        ctx.ui.refreshPanel();

        (async function () {
          for (var round = 0; round < 65; round += 1) {
            await delay(2200);
            if (myGen !== qrPollGen) return;
            try {
              var pr = await ctx.http.request({
                url: 'https://passport.bilibili.com/x/passport-login/web/qrcode/poll?qrcode_key=' + encodeURIComponent(qKey),
                method: 'GET',
                headers: { 'User-Agent': DESKTOP_UA, Referer: 'https://passport.bilibili.com/login' },
                timeoutMs: 8000
              });
              if (myGen !== qrPollGen) return;
              var pj = JSON.parse((pr && pr.body) || '{}');
              var d = pj && pj.data ? pj.data : {};
              var code = Number(d.code);
              if (code === 86038) {
                qrSession = Object.assign({}, qrSession, { status: 'expired', statusText: 'B 站二维码已过期，请点击刷新' });
                ctx.ui.refreshPanel();
                return;
              }
              if (code === 86090) {
                qrSession = Object.assign({}, qrSession, { status: 'scanned', statusText: '已扫码，请在 B 站 App 点击「确认登录」' });
                ctx.ui.refreshPanel();
                continue;
              }
              if (code === 0) {
                var ckList = collectSetCookies(pr);
                var retUrl = String(d.url || '');
                var sessM = /[?&]SESSDATA=([^&]+)/i.exec(retUrl);
                var uidM = /[?&]DedeUserID=([^&]+)/i.exec(retUrl);
                var sessdata = (sessM && decodeURIComponent(sessM[1])) || extractCookieFromList(ckList, 'SESSDATA');
                var mid = (uidM && decodeURIComponent(uidM[1])) || extractCookieFromList(ckList, 'DedeUserID');
                if (!sessdata) {
                  qrSession = Object.assign({}, qrSession, { status: 'error', statusText: '未提取到 SESSDATA，请改用「网页登录」' });
                  ctx.ui.refreshPanel();
                  return;
                }
                auth.biliSessdata = sessdata;
                if (mid) auth.biliMid = mid;
                streamCache = {};
                wsFeedCache = {};
                await saveAuth();
                stopQrSession(true);
                await syncBiliProfileAndFavorites();
                ctx.ui.haptic('success');
                ctx.ui.toast('B 站登录成功' + (auth.biliNickname ? '：' + auth.biliNickname : '') + (auth.biliVip ? '（大会员 Hi-Res 已解锁）' : ''));
                ctx.ui.refreshPanel();
                return;
              }
            } catch (e) {}
          }
          if (myGen === qrPollGen) {
            qrSession = Object.assign({}, qrSession, { status: 'expired', statusText: '扫码超时，请点击刷新二维码' });
            ctx.ui.refreshPanel();
          }
        })();
      } catch (e) {
        if (myGen !== qrPollGen) return;
        qrSession = Object.assign({}, qrSession, { status: 'error', statusText: '生成失败：' + ((e && e.message) || '请重试或改用网页登录') });
        ctx.ui.refreshPanel();
      }
    }

    // ---- 2B. Bilibili Official WebView Login ----
    async function startBiliWebLogin() {
      var openWeb = getWebLoginFn();
      if (!openWeb) {
        ctx.ui.toast('当前环境不支持内置网页登录，请使用扫码或下方手动 SESSDATA', 3200);
        return;
      }
      if (webLoginBusy) return;
      stopQrSession(true);
      webLoginBusy = 'bilibili';
      ctx.ui.refreshPanel();
      try {
        var desktop = isDesktopEnv();
        var res = await openWeb({
          url: desktop ? 'https://passport.bilibili.com/login' : 'https://passport.bilibili.com/h5-app/passport/login',
          title: 'Bilibili 官方网页登录',
          cookieUrls: ['https://www.bilibili.com', 'https://m.bilibili.com', 'https://passport.bilibili.com', 'https://api.bilibili.com'],
          requiredCookieGroups: [['SESSDATA']],
          userAgent: desktop ? DESKTOP_UA : MOBILE_UA,
          clearExistingCookies: true
        });
        if (!res || !res.ok) {
          if (res && !res.cancelled && res.error) ctx.ui.toast(res.error, 3400);
          return;
        }
        var sd = String((res.cookies && res.cookies.SESSDATA) || extractBiliSessdata(res.cookie) || '').trim();
        if (!sd) {
          ctx.ui.toast('未采集到有效 SESSDATA，请重试登录', 3200);
          return;
        }
        auth.biliSessdata = sd;
        var uidMatch = /(?:^|[;\s])DedeUserID=(\d+)/i.exec(String(res.cookie || ''));
        if (res.cookies && res.cookies.DedeUserID) auth.biliMid = String(res.cookies.DedeUserID);
        else if (uidMatch && uidMatch[1]) auth.biliMid = uidMatch[1];
        streamCache = {};
        wsFeedCache = {};
        await saveAuth();
        await syncBiliProfileAndFavorites();
        ctx.ui.haptic('success');
        ctx.ui.toast('B 站登录成功' + (auth.biliNickname ? '：' + auth.biliNickname : ''));
      } catch (e) {
        ctx.ui.toast('B 站网页登录失败：' + ((e && e.message) || '请重试'), 3400);
      } finally {
        webLoginBusy = '';
        ctx.ui.refreshPanel();
      }
    }

    // ---- 3A. QQ Music Native In-App QQ QR & WeChat QR Login ----
    function computePtqrToken(qrsig) {
      var e = 0;
      var s = String(qrsig || '');
      for (var i = 0; i < s.length; i += 1) e += (e << 5) + s.charCodeAt(i);
      return 2147483647 & e;
    }

    function computeGtk(pSkey) {
      var h = 5381;
      var s = String(pSkey || '');
      for (var i = 0; i < s.length; i += 1) h += (h << 5) + s.charCodeAt(i);
      return h & 0x7fffffff;
    }

    async function exchangeQqLoginCode(code, channel) {
      var isWx = channel === 'wx';
      var json = await musicuAndroidBatchPost(
        {
          req: isWx
            ? { module: 'music.login.LoginServer', method: 'Login', param: { code: String(code), strAppid: 'wx48db31d50e334801' } }
            : { module: 'QQConnectLogin.LoginServer', method: 'QQLogin', param: { code: String(code) } }
        },
        { qq: '', authst: '', tmeLoginType: isWx ? 1 : 2 },
        10000
      );
      var node = json && json.req;
      if (!node || Number(node.code || 0) !== 0 || !node.data) {
        throw new Error('QQ 音乐换票失败 (' + (node ? node.code : '无响应') + ')，请重试或改用网页登录');
      }
      var d = node.data;
      var uin = String(d.str_musicid || d._exactMusicId || d.musicid || d.uin || '').replace(/\D/g, '').trim();
      var musickey = String(d.musickey || d.qqmusic_key || d.qm_keyst || '').trim();
      if (!uin || !musickey) throw new Error('登录未返回完整 musickey，请改用网页登录');
      var lt = inferQqLoginType(d.loginType || d.login_type || (isWx ? 1 : 2), musickey);
      var euin = String(d.encryptUin || d.encrypt_uin || d.euin || '').trim();
      var ckParts = ['uin=' + uin, 'qqmusic_uin=' + uin, 'qqmusic_key=' + musickey, 'qm_keyst=' + musickey, 'tmeLoginType=' + lt];
      if (euin) ckParts.push('euin=' + euin);
      auth.qqUin = uin;
      auth.qqKey = musickey;
      auth.qqEncryptUin = euin;
      auth.qqLoginType = lt;
      auth.qqCookie = ckParts.join('; ');
      auth.qqNickname = String(d.nick || d.nickname || (isWx ? '微信 QQ 音乐用户' : 'QQ ' + uin)).trim();
      auth.qqAvatar = normalizeHttps(d.headpic || d.avatar || '');
      streamCache = {};
      wsFeedCache = {};
      await saveAuth();
      stopQrSession(true);
      await syncQqProfileAndPlaylists();
      ctx.ui.haptic('success');
      ctx.ui.toast('QQ 音乐登录成功：' + (auth.qqNickname || ('QQ ' + uin)));
      ctx.ui.refreshPanel();
    }

    async function authorizeQqQrCallback(redirectUrl) {
      var sigxM = /[?&]ptsigx=([^&]+)/.exec(redirectUrl);
      var uinM = /[?&]uin=([^&]+)/.exec(redirectUrl);
      var checkSigUrl = sigxM && uinM
        ? 'https://ssl.ptlogin2.graph.qq.com/check_sig?uin=' + encodeURIComponent(uinM[1]) +
          '&pttype=1&service=ptqrlogin&nodirect=0&ptsigx=' + encodeURIComponent(sigxM[1]) +
          '&s_url=' + encodeURIComponent('https://graph.qq.com/oauth2.0/login_jump') +
          '&ptlang=2052&ptredirect=100&aid=716027609&daid=383&j_later=0&low_login_hour=0&regmaster=0' +
          '&pt_login_type=3&pt_aid=0&pt_aaid=16&pt_light=0&pt_3rd_aid=100497308'
        : redirectUrl;
      var jRes = await ctx.http.request({
        method: 'GET',
        url: checkSigUrl,
        headers: { 'User-Agent': DESKTOP_UA, Referer: 'https://xui.ptlogin2.qq.com/' },
        followRedirects: false,
        timeoutMs: 9000
      });
      var jar = parseSetCookiesToMap(collectSetCookies(jRes));
      var pSkey = jar.get('p_skey') || '';
      if (!pSkey) throw new Error('QQ 互联未返回 p_skey，建议改用「网页登录」或「微信扫码」');
      var gtk = computeGtk(pSkey);
      var body =
        'response_type=code&client_id=100497308&redirect_uri=' +
        encodeURIComponent('https://y.qq.com/portal/wx_redirect.html?login_type=1&surl=https://y.qq.com/') +
        '&scope=get_user_info,get_app_friends&state=state&switch=&from_ptlogin=1&src=1&update_auth=1&openapi=1010_1030&g_tk=' +
        encodeURIComponent(String(gtk)) +
        '&auth_time=' + encodeURIComponent(String(Math.floor(Date.now() / 1000) * 1000)) +
        '&ui=' + encodeURIComponent(randUuid());
      var oauthRes = await ctx.http.request({
        method: 'POST',
        url: 'https://graph.qq.com/oauth2.0/authorize',
        headers: {
          'User-Agent': DESKTOP_UA,
          Referer: 'https://graph.qq.com/oauth2.0/show',
          'Content-Type': 'application/x-www-form-urlencoded',
          Cookie: serializeCookieMap(jar)
        },
        body: body,
        followRedirects: false,
        timeoutMs: 9000
      });
      var loc = String((oauthRes && oauthRes.headers && (oauthRes.headers.location || oauthRes.headers.Location)) || (oauthRes && oauthRes.url) || '');
      var codeM = /[?&]code=([^&#\s]+)/.exec(loc);
      if (!codeM || !codeM[1]) throw new Error('QQ 互联授权回调未返回 code，建议改用「网页登录」');
      await exchangeQqLoginCode(codeM[1], 'qq');
    }

    async function startQqQrLogin() {
      stopQrSession(false);
      var myGen = qrPollGen;
      qrSession = {
        active: true,
        platform: 'qq',
        title: 'QQ 音乐 · 手机 QQ 扫码登录',
        subtitle: '打开手机 QQ 扫一扫授权登录；也可点下方切换「微信扫码」或「官方网页登录」',
        value: '',
        imageUrl: '',
        status: 'loading',
        statusText: '正在向 QQ 互联申请登录二维码…'
      };
      ctx.ui.refreshPanel();
      try {
        var showRes = await ctx.http.request({
          method: 'GET',
          url: 'https://ssl.ptlogin2.qq.com/ptqrshow?appid=716027609&e=2&l=M&s=3&d=72&v=4&t=' + Math.random() + '&daid=383&pt_3rd_aid=100497308',
          headers: { 'User-Agent': DESKTOP_UA, Referer: 'https://xui.ptlogin2.qq.com/' },
          responseType: 'base64',
          timeoutMs: 9000
        });
        if (myGen !== qrPollGen) return;
        var qrsig = extractCookieFromList(collectSetCookies(showRes), 'qrsig');
        var b64 = String((showRes && showRes.body) || '').trim();
        if (!qrsig || b64.length < 80) {
          qrSession = Object.assign({}, qrSession, {
            status: 'error',
            statusText: '当前环境未能采集 QQ qrsig，请直接点下方「网页登录（支持 QQ / 微信）」或「微信扫码」'
          });
          ctx.ui.refreshPanel();
          return;
        }
        var ptqrtoken = computePtqrToken(qrsig);
        qrSession = Object.assign({}, qrSession, {
          imageUrl: 'data:image/png;base64,' + b64,
          status: 'waiting',
          statusText: '请使用手机 QQ 扫一扫授权登录 QQ 音乐…'
        });
        ctx.ui.refreshPanel();

        (async function () {
          for (var round = 0; round < 65; round += 1) {
            await delay(2200);
            if (myGen !== qrPollGen) return;
            try {
              var pollUrl =
                'https://ssl.ptlogin2.qq.com/ptqrlogin?u1=' +
                encodeURIComponent('https://graph.qq.com/oauth2.0/login_jump') +
                '&ptqrtoken=' + ptqrtoken +
                '&ptredirect=0&h=1&t=1&g=1&from_ui=1&ptlang=2052&action=0-0-' + Date.now() +
                '&js_ver=20102616&js_type=1&login_sig=&pt_uistyle=40&aid=716027609&daid=383&pt_3rd_aid=100497308&has_onekey=1';
              var pRes = await ctx.http.request({
                method: 'GET',
                url: pollUrl,
                headers: { 'User-Agent': DESKTOP_UA, Referer: 'https://xui.ptlogin2.qq.com/', Cookie: 'qrsig=' + qrsig },
                timeoutMs: 8000
              });
              if (myGen !== qrPollGen) return;
              var cb = /ptuiCB\('([^']*)','([^']*)','([^']*)','([^']*)','([^']*)'/.exec(String((pRes && pRes.body) || ''));
              if (!cb) continue;
              var code = cb[1];
              var redirectUrl = cb[3];
              if (code === '67') {
                qrSession = Object.assign({}, qrSession, { status: 'scanned', statusText: '已扫码，请在手机 QQ 点击「确认授权」' });
                ctx.ui.refreshPanel();
                continue;
              }
              if (code === '65' || code === '68') {
                qrSession = Object.assign({}, qrSession, {
                  status: 'expired',
                  statusText: code === '68' ? '已取消 QQ 授权，请刷新二维码' : 'QQ 二维码已过期，请点击刷新'
                });
                ctx.ui.refreshPanel();
                return;
              }
              if (code === '0' && redirectUrl) {
                qrSession = Object.assign({}, qrSession, { status: 'scanned', statusText: 'QQ 授权通过，正在换取 QQ 音乐凭证…' });
                ctx.ui.refreshPanel();
                try {
                  await authorizeQqQrCallback(redirectUrl);
                } catch (exErr) {
                  if (myGen === qrPollGen) {
                    qrSession = Object.assign({}, qrSession, { status: 'error', statusText: (exErr && exErr.message) || 'QQ 登录换票失败，请改用网页登录' });
                    ctx.ui.refreshPanel();
                  }
                }
                return;
              }
            } catch (e) {}
          }
          if (myGen === qrPollGen) {
            qrSession = Object.assign({}, qrSession, { status: 'expired', statusText: '扫码超时，请点击刷新二维码' });
            ctx.ui.refreshPanel();
          }
        })();
      } catch (e) {
        if (myGen !== qrPollGen) return;
        qrSession = Object.assign({}, qrSession, { status: 'error', statusText: '生成 QQ 二维码失败，建议改用「官方网页登录」或「微信扫码」' });
        ctx.ui.refreshPanel();
      }
    }

    async function startQqWxQrLogin() {
      stopQrSession(false);
      var myGen = qrPollGen;
      qrSession = {
        active: true,
        platform: 'qq_wx',
        title: 'QQ 音乐 · 微信扫码登录',
        subtitle: '打开微信扫一扫完成授权，自动同步 QQ 音乐个人歌单与高音质通道',
        value: '',
        imageUrl: '',
        status: 'loading',
        statusText: '正在申请微信开放平台二维码…'
      };
      ctx.ui.refreshPanel();
      try {
        var pageRes = await ctx.http.request({
          method: 'GET',
          url: 'https://open.weixin.qq.com/connect/qrconnect?appid=wx48db31d50e334801&redirect_uri=https%3A%2F%2Fy.qq.com%2Fportal%2Fwx_redirect.html%3Flogin_type%3D2%26surl%3Dhttps%253A%252F%252Fy.qq.com%252F&response_type=code&scope=snsapi_login&state=STATE#wechat_redirect',
          headers: { 'User-Agent': DESKTOP_UA, Referer: 'https://y.qq.com/' },
          timeoutMs: 9000
        });
        var uuidM = /\/connect\/qrcode\/([a-zA-Z0-9_-]+)/.exec(String((pageRes && pageRes.body) || ''));
        if (!uuidM || !uuidM[1]) throw new Error('未能提取微信扫码凭证');
        var uuid = uuidM[1];
        var imgRes = await ctx.http.request({
          method: 'GET',
          url: 'https://open.weixin.qq.com/connect/qrcode/' + uuid,
          headers: { 'User-Agent': DESKTOP_UA, Referer: 'https://open.weixin.qq.com/' },
          responseType: 'base64',
          timeoutMs: 9000
        });
        if (myGen !== qrPollGen) return;
        var b64 = String((imgRes && imgRes.body) || '').trim();
        var mime = b64.indexOf('iVBOR') === 0 ? 'image/png' : 'image/jpeg';
        var imgUrl = b64.length > 80 ? ('data:' + mime + ';base64,' + b64) : ('https://open.weixin.qq.com/connect/qrcode/' + uuid);
        qrSession = Object.assign({}, qrSession, {
          imageUrl: imgUrl,
          status: 'waiting',
          statusText: '请使用微信扫一扫授权登录 QQ 音乐…'
        });
        ctx.ui.refreshPanel();

        (async function () {
          var lastCode = '';
          for (var round = 0; round < 40; round += 1) {
            if (myGen !== qrPollGen) return;
            try {
              var lpUrl = 'https://lp.open.weixin.qq.com/connect/l/qrconnect?uuid=' + encodeURIComponent(uuid) + '&_=' + Date.now() + (lastCode ? '&last=' + lastCode : '');
              var lpRes = await ctx.http.request({
                method: 'GET',
                url: lpUrl,
                headers: { 'User-Agent': DESKTOP_UA, Referer: 'https://open.weixin.qq.com/' },
                timeoutMs: 22000
              });
              if (myGen !== qrPollGen) return;
              var body = String((lpRes && lpRes.body) || '');
              var errM = /window\.wx_errcode\s*=\s*(\d+)/.exec(body);
              var codeM = /window\.wx_code\s*=\s*['"]([^'"]*)['"]/.exec(body);
              var errCode = errM ? Number(errM[1]) : 408;
              if (errCode === 405 && codeM && codeM[1]) {
                qrSession = Object.assign({}, qrSession, { status: 'scanned', statusText: '微信授权成功，正在换取 QQ 音乐凭证…' });
                ctx.ui.refreshPanel();
                try {
                  await exchangeQqLoginCode(codeM[1], 'wx');
                } catch (exErr) {
                  if (myGen === qrPollGen) {
                    qrSession = Object.assign({}, qrSession, { status: 'error', statusText: (exErr && exErr.message) || '换票失败，请改用网页登录' });
                    ctx.ui.refreshPanel();
                  }
                }
                return;
              }
              if (errCode === 404) {
                lastCode = '404';
                qrSession = Object.assign({}, qrSession, { status: 'scanned', statusText: '已扫码，请在微信点击「确认登录」' });
                ctx.ui.refreshPanel();
                continue;
              }
              if (errCode === 402 || errCode === 403) {
                qrSession = Object.assign({}, qrSession, { status: 'expired', statusText: errCode === 403 ? '已取消微信授权' : '二维码已过期，请刷新' });
                ctx.ui.refreshPanel();
                return;
              }
            } catch (e) {
              await delay(1500);
            }
          }
          if (myGen === qrPollGen) {
            qrSession = Object.assign({}, qrSession, { status: 'expired', statusText: '扫码超时，请点击刷新二维码' });
            ctx.ui.refreshPanel();
          }
        })();
      } catch (e) {
        if (myGen !== qrPollGen) return;
        qrSession = Object.assign({}, qrSession, { status: 'error', statusText: '微信二维码申请失败，请改用「官方网页登录」' });
        ctx.ui.refreshPanel();
      }
    }

    // ---- 3B. QQ Music Official WebView Login ----
    async function startQqWebLogin() {
      var openWeb = getWebLoginFn();
      if (!openWeb) {
        ctx.ui.toast('当前环境不支持内置网页登录，请使用扫码或下方手动 Cookie', 3200);
        return;
      }
      if (webLoginBusy) return;
      stopQrSession(true);
      webLoginBusy = 'qq';
      ctx.ui.refreshPanel();
      try {
        var res = await openWeb({
          url: 'https://y.qq.com/',
          title: 'QQ 音乐官方网页登录（支持 QQ / 微信）',
          cookieUrls: ['https://y.qq.com/', 'https://u.y.qq.com/', 'https://c.y.qq.com/', 'https://qq.com/'],
          requiredCookieGroups: [
            ['qqmusic_key', 'uin'],
            ['qm_keyst', 'uin'],
            ['qqmusic_key', 'qqmusic_uin'],
            ['qm_keyst', 'qqmusic_uin'],
            ['qqmusic_key', 'wxuin'],
            ['qm_keyst', 'wxuin']
          ],
          userAgent: DESKTOP_UA,
          clearExistingCookies: true
        });
        if (!res || !res.ok) {
          if (res && !res.cancelled && res.error) ctx.ui.toast(res.error, 3400);
          return;
        }
        var ck = res.cookies || {};
        var rawUin = String(ck.qqmusic_uin || ck.wxuin || ck.uin || ck.p_uin || '').replace(/^o/i, '').replace(/\D/g, '');
        var rawKey = String(ck.qqmusic_key || ck.qm_keyst || '').trim();
        var rawEuin = String(ck.euin || ck.encryptUin || '').trim();
        var rawCookie = String(res.cookie || '').trim();
        if (!rawUin || !rawKey) {
          ctx.ui.toast('未采集到完整 uin / qqmusic_key，请重试登录', 3200);
          return;
        }
        var lt = inferQqLoginType(Number(ck.tmeLoginType || 0), rawKey);
        var composed = 'uin=' + rawUin + '; qqmusic_uin=' + rawUin + '; qqmusic_key=' + rawKey + '; qm_keyst=' + rawKey + '; tmeLoginType=' + lt;
        if (rawEuin) composed += '; euin=' + rawEuin;
        if (rawCookie) composed = composed + '; ' + rawCookie;
        auth.qqUin = rawUin;
        auth.qqKey = rawKey;
        auth.qqEncryptUin = rawEuin;
        auth.qqLoginType = lt;
        auth.qqCookie = composed;
        auth.qqNickname = lt === 1 ? '微信 QQ 音乐用户' : ('QQ ' + rawUin);
        streamCache = {};
        wsFeedCache = {};
        await saveAuth();
        await syncQqProfileAndPlaylists();
        ctx.ui.haptic('success');
        ctx.ui.toast('QQ 音乐登录成功：' + (auth.qqNickname || ('QQ ' + rawUin)));
      } catch (e) {
        ctx.ui.toast('QQ 音乐网页登录失败：' + ((e && e.message) || '请重试'), 3400);
      } finally {
        webLoginBusy = '';
        ctx.ui.refreshPanel();
      }
    }

    // ---- 4. Qishui / KuWo / Migu / YouTube Official WebView Login ----
    async function startQishuiWebLogin() {
      var openWeb = getWebLoginFn();
      if (!openWeb) { ctx.ui.toast('当前环境不支持内置网页登录', 3000); return; }
      if (webLoginBusy) return;
      stopQrSession(true);
      webLoginBusy = 'qishui';
      ctx.ui.refreshPanel();
      try {
        var desktop = isDesktopEnv();
        var res = await openWeb({
          url: 'https://sso.douyin.com/',
          title: '抖音 / 汽水音乐官方登录',
          cookieUrls: ['https://www.douyin.com', 'https://sso.douyin.com', 'https://music.douyin.com', 'https://m.douyin.com', 'https://www.qishui.com', 'https://api.qishui.com'],
          requiredCookieGroups: [['sessionid'], ['sessionid_ss'], ['sid_tt']],
          userAgent: desktop ? DESKTOP_UA : MOBILE_UA,
          clearExistingCookies: true
        });
        if (!res || !res.ok) {
          if (res && !res.cancelled && res.error) ctx.ui.toast(res.error, 3200);
          return;
        }
        var rawCk = String(res.cookie || '').trim();
        if (!rawCk && res.cookies) {
          var ps = [];
          var ks = Object.keys(res.cookies);
          for (var i = 0; i < ks.length; i += 1) ps.push(ks[i] + '=' + res.cookies[ks[i]]);
          rawCk = ps.join('; ');
        }
        if (!rawCk) { ctx.ui.toast('未采集到汽水会话 Cookie', 3000); return; }
        auth.qishuiCookie = rawCk;
        auth.qishuiNickname = '汽水已登录';
        await saveAuth();
        ctx.ui.haptic('success');
        ctx.ui.toast('汽水音乐网页登录成功');
      } catch (e) {
        ctx.ui.toast('汽水网页登录失败：' + ((e && e.message) || '请重试'), 3200);
      } finally {
        webLoginBusy = '';
        ctx.ui.refreshPanel();
      }
    }

    async function startKuwoWebLogin() {
      var openWeb = getWebLoginFn();
      if (!openWeb) { ctx.ui.toast('当前环境不支持内置网页登录', 3000); return; }
      if (webLoginBusy) return;
      stopQrSession(true);
      webLoginBusy = 'kuwo';
      ctx.ui.refreshPanel();
      try {
        var desktop = isDesktopEnv();
        var res = await openWeb({
          url: desktop ? 'https://www.kuwo.cn/' : 'https://m.kuwo.cn/newh5app/',
          title: '酷我音乐官方网页登录',
          cookieUrls: ['https://www.kuwo.cn', 'https://m.kuwo.cn', 'https://kuwo.cn'],
          requiredCookieGroups: [['userid', 'websid'], ['userid', 'sid'], ['userid', 'token']],
          userAgent: desktop ? DESKTOP_UA : MOBILE_UA,
          clearExistingCookies: true
        });
        if (!res || !res.ok) {
          if (res && !res.cancelled && res.error) ctx.ui.toast(res.error, 3200);
          return;
        }
        var ck = res.cookies || {};
        var rawCk = String(res.cookie || '').trim();
        var uid = String(ck.userid || '').trim();
        var sid = String(ck.websid || ck.sid || '').trim();
        if (uid && sid) auth.kuwoCred = uid + ':' + sid;
        auth.kuwoCookie = rawCk || (uid && sid ? ('userid=' + uid + '; websid=' + sid) : '');
        auth.kuwoNickname = uid ? ('酷我 ' + uid) : '酷我已登录';
        streamCache = {};
        await saveAuth();
        ctx.ui.haptic('success');
        ctx.ui.toast('酷我音乐网页登录成功');
      } catch (e) {
        ctx.ui.toast('酷我网页登录失败：' + ((e && e.message) || '请重试'), 3200);
      } finally {
        webLoginBusy = '';
        ctx.ui.refreshPanel();
      }
    }

    async function startMiguWebLogin() {
      var openWeb = getWebLoginFn();
      if (!openWeb) { ctx.ui.toast('当前环境不支持内置网页登录', 3000); return; }
      if (webLoginBusy) return;
      stopQrSession(true);
      webLoginBusy = 'migu';
      ctx.ui.refreshPanel();
      try {
        var desktop = isDesktopEnv();
        var res = await openWeb({
          url: desktop ? 'https://music.migu.cn/v5/' : 'https://m.music.migu.cn/v5/',
          title: '咪咕音乐官方网页登录',
          cookieUrls: ['https://music.migu.cn', 'https://m.music.migu.cn', 'https://passport.migu.cn'],
          requiredCookieGroups: [['migu_music_status'], ['migu_music_uid'], ['migu_music_passid'], ['LTToken']],
          userAgent: desktop ? DESKTOP_UA : MOBILE_UA,
          clearExistingCookies: true
        });
        if (!res || !res.ok) {
          if (res && !res.cancelled && res.error) ctx.ui.toast(res.error, 3200);
          return;
        }
        var rawCk = String(res.cookie || '').trim();
        if (!rawCk && res.cookies) {
          var ps = [];
          var ks = Object.keys(res.cookies);
          for (var i = 0; i < ks.length; i += 1) ps.push(ks[i] + '=' + res.cookies[ks[i]]);
          rawCk = ps.join('; ');
        }
        if (!rawCk) { ctx.ui.toast('未采集到咪咕会话 Cookie', 3000); return; }
        auth.miguCookie = rawCk;
        auth.miguNickname = '咪咕已登录';
        streamCache = {};
        await saveAuth();
        ctx.ui.haptic('success');
        ctx.ui.toast('咪咕音乐网页登录成功');
      } catch (e) {
        ctx.ui.toast('咪咕网页登录失败：' + ((e && e.message) || '请重试'), 3200);
      } finally {
        webLoginBusy = '';
        ctx.ui.refreshPanel();
      }
    }

    async function startYoutubeWebLogin() {
      var openWeb = getWebLoginFn();
      if (!openWeb) { ctx.ui.toast('当前环境不支持内置网页登录', 3000); return; }
      if (webLoginBusy) return;
      stopQrSession(true);
      webLoginBusy = 'ytm';
      ctx.ui.refreshPanel();
      try {
        var desktop = isDesktopEnv();
        var res = await openWeb({
          url: 'https://music.youtube.com/',
          title: 'YouTube Music 官方网页登录',
          cookieUrls: ['https://music.youtube.com', 'https://www.youtube.com', 'https://m.youtube.com'],
          requiredCookieGroups: [['SAPISID'], ['__Secure-3PAPISID']],
          userAgent: desktop ? DESKTOP_UA : MOBILE_UA,
          clearExistingCookies: true
        });
        if (!res || !res.ok) {
          if (res && !res.cancelled && res.error) ctx.ui.toast(res.error, 3200);
          return;
        }
        var rawCk = String(res.cookie || '').trim();
        if (!rawCk && res.cookies) {
          var ps = [];
          var ks = Object.keys(res.cookies);
          for (var i = 0; i < ks.length; i += 1) ps.push(ks[i] + '=' + res.cookies[ks[i]]);
          rawCk = ps.join('; ');
        }
        if (!rawCk) { ctx.ui.toast('未采集到 YouTube 登录凭证', 3000); return; }
        auth.ytCookie = rawCk;
        auth.ytLoggedIn = true;
        streamCache = {};
        await saveAuth();
        ctx.ui.haptic('success');
        ctx.ui.toast('YouTube Music 网页登录成功');
      } catch (e) {
        ctx.ui.toast('YouTube 网页登录失败：' + ((e && e.message) || '请重试'), 3200);
      } finally {
        webLoginBusy = '';
        ctx.ui.refreshPanel();
      }
    }

    async function probeYtBridgeHealth() {
      if (probingYtBridge) return;
      probingYtBridge = true;
      ctx.ui.refreshPanel();
      var base = String(auth.ytBridgeUrl || DEFAULT_YT_BRIDGE).trim().replace(/\/+$/, '') || DEFAULT_YT_BRIDGE;
      var t0 = Date.now();
      try {
        var res = await ctx.http.request({ url: base + '/health', method: 'GET', timeoutMs: 4000 });
        var ms = Date.now() - t0;
        if (res && res.status >= 200 && res.status < 300) {
          var extra = '';
          try {
            var j = JSON.parse(res.body || '{}');
            if (j && (j.version || j.status)) extra = String(j.version || j.status);
          } catch (e) {}
          ytBridgeProbe = { status: 'ok', ms: ms, detail: 'HTTP ' + res.status + (extra ? ' · ' + extra : '') };
          ctx.ui.haptic('success');
          ctx.ui.toast('yt-bridge 本地服务在线（' + ms + 'ms）');
        } else {
          ytBridgeProbe = { status: 'fail', ms: ms, detail: res && res.status ? 'HTTP ' + res.status : '服务未响应' };
          ctx.ui.toast('yt-bridge 探测失败：' + ytBridgeProbe.detail, 3000);
        }
      } catch (e) {
        ytBridgeProbe = { status: 'fail', ms: Date.now() - t0, detail: '连接被拒绝，请确认本机已启动 yt-bridge' };
        ctx.ui.toast('未检测到本机 yt-bridge 服务', 3000);
      } finally {
        probingYtBridge = false;
        ctx.ui.refreshPanel();
      }
    }

    // ==================== UNIFIED DISPATCHER ====================
    async function searchSinglePlatform(plat, q, limit) {
      if (plat === 'netease') return searchNetease(q, limit);
      if (plat === 'qq') return searchQq(q, limit);
      if (plat === 'bodian') return searchBodian(q, limit);
      if (plat === 'migu') return searchMigu(q, limit);
      if (plat === 'kuwo') return searchKuwo(q, limit);
      if (plat === 'bilibili') return searchBilibili(q, limit);
      if (plat === 'ytm') return searchYtm(q, limit);
      if (plat === 'apple') return searchApple(q, limit);
      return [];
    }

    function isValidPlayableResult(res, expectedDurationSec) {
      if (!res || !res.url || !/^https?:\/\//i.test(String(res.url))) return false;
      var u = String(res.url).trim();
      if (res.isTrial === true) return false;
      if (/(?:^|\/)RS02/i.test(u) || /[?&](?:is_try|try|preview|freeTrial)=1/i.test(u)) return false;
      var expDur = Number(expectedDurationSec || 0);
      var durMs = Number(res.durationMs || 0);
      if (expDur > 75 && durMs > 0 && durMs <= 45000) return false;
      return true;
    }

    async function resolveSinglePlatform(plat, trackId, extra, quality, expectedDurationSec) {
      var ex = extra || {};
      var expDur = Number(expectedDurationSec || 0);
      if (plat === 'netease') return resolveNetease(trackId, quality, expDur);
      if (plat === 'qq') return resolveQq(ex.qqMid || trackId, ex.mediaMid || trackId, quality, expDur);
      if (plat === 'bodian') return resolveBodian(ex.bodianId || trackId, ex.freeSign || '', quality);
      if (plat === 'migu') return resolveMigu(ex.miguContentId || trackId, ex.miguCopyrightId || '', quality);
      if (plat === 'kuwo') return resolveKuwo(ex.kuwoRid || trackId, quality);
      if (plat === 'bilibili') return resolveBilibili(ex.bvid || trackId.split('_')[0], ex.cid || trackId.split('_')[1] || '');
      if (plat === 'ytm') return resolveYtm(ex.videoId || trackId);
      return null;
    }

    function withTimeout(promise, ms) {
      return new Promise(function (resolve) {
        var settled = false;
        var timer = setTimeout(function () {
          if (!settled) { settled = true; resolve([]); }
        }, ms);
        Promise.resolve(promise).then(function (val) {
          if (!settled) { settled = true; clearTimeout(timer); resolve(Array.isArray(val) ? val : []); }
        }).catch(function () {
          if (!settled) { settled = true; clearTimeout(timer); resolve([]); }
        });
      });
    }

    async function aggregatedSearch(q, filterPlat, perSourceLimit) {
      var kw = String(q || '').trim();
      if (!kw) return { songs: [], counts: {} };
      var targets = orderedSources(function (m) {
        if (!m.searchable) return false;
        if (filterPlat && filterPlat !== 'all') return m.id === filterPlat;
        return isEnabled(m.id);
      });
      if (!targets.length) return { songs: [], counts: {} };
      var batches = await Promise.all(targets.map(function (m) {
        return withTimeout(searchSinglePlatform(m.id, kw, perSourceLimit || 10), 4600).then(function (rows) {
          return { id: m.id, rows: rows };
        });
      }));
      var counts = {};
      var interleaved = [];
      var maxLen = 0;
      for (var i = 0; i < batches.length; i += 1) {
        counts[batches[i].id] = batches[i].rows.length;
        if (batches[i].rows.length > maxLen) maxLen = batches[i].rows.length;
      }
      for (var r = 0; r < maxLen; r += 1) {
        for (var b = 0; b < batches.length; b += 1) {
          if (batches[b].rows[r]) interleaved.push(batches[b].rows[r]);
        }
      }
      return { songs: interleaved, counts: counts };
    }

    async function waterfallResolveSong(song, quality) {
      var cacheKey = String((song && (song.id || (song.title + '|' + song.artist))) || '') + '@' + String(quality || 'flac');
      var cached = streamCache[cacheKey];
      var songDur = Number((song && song.duration) || 0);
      if (cached && isValidPlayableResult(cached, songDur) && cached.expiresAt > Date.now()) return cached;

      var ref = parseOmniRef(song);
      if (ref && SOURCE_MAP[ref.platform] && SOURCE_MAP[ref.platform].playable && ref.platform !== 'yingxia') {
        var direct = await resolveSinglePlatform(ref.platform, ref.trackId, ref.extra, quality, songDur).catch(function () { return null; });
        if (isValidPlayableResult(direct, songDur)) {
          streamCache[cacheKey] = Object.assign({}, direct, { expiresAt: Date.now() + 18 * 60 * 1000 });
          return direct;
        }
        if (isEnabled('yingxia') && (ref.platform === 'netease' || ref.platform === 'kuwo' || ref.platform === 'migu')) {
          var yxId = ref.platform === 'migu' ? (ref.extra.miguCopyrightId || ref.trackId) : ref.trackId;
          var yxHit = await resolveViaYingxia(ref.platform, yxId, quality, songDur).catch(function () { return null; });
          if (isValidPlayableResult(yxHit, songDur)) {
            streamCache[cacheKey] = Object.assign({}, yxHit, { expiresAt: Date.now() + 18 * 60 * 1000 });
            return yxHit;
          }
        }
      }

      var kw = (String((song && song.title) || '') + ' ' + String((song && song.artist) || '').split(/[/、,&，]+/)[0]).trim();
      if (!kw) return null;
      var playableSources = orderedSources(function (m) { return m.playable && isEnabled(m.id); });
      var yingxiaOn = isEnabled('yingxia');

      for (var i = 0; i < playableSources.length; i += 1) {
        var src = playableSources[i];
        if (src.id === 'yingxia') continue;
        if (ref && ref.platform === src.id) continue;
        var candidates = await withTimeout(searchSinglePlatform(src.id, kw, 5), 4200);
        var best = null;
        var bestScore = 0;
        for (var j = 0; j < candidates.length; j += 1) {
          var sc = scoreTrackMatch(song.title, song.artist, songDur, candidates[j].title, candidates[j].artist, candidates[j].duration);
          if (sc > bestScore) { bestScore = sc; best = candidates[j]; }
        }
        if (!best || bestScore < 0.52) continue;
        var bRef = parseOmniRef(best);
        if (!bRef) continue;
        var candDur = Number(best.duration || songDur || 0);
        var resolved = await resolveSinglePlatform(src.id, bRef.trackId, bRef.extra, quality, candDur).catch(function () { return null; });
        if (isValidPlayableResult(resolved, candDur)) {
          streamCache[cacheKey] = Object.assign({}, resolved, { expiresAt: Date.now() + 18 * 60 * 1000 });
          return resolved;
        }
        if (yingxiaOn && (src.id === 'netease' || src.id === 'kuwo' || src.id === 'migu')) {
          var yxTarget = src.id === 'migu' ? (bRef.extra.miguCopyrightId || bRef.trackId) : bRef.trackId;
          var yxRes = await resolveViaYingxia(src.id, yxTarget, quality, candDur).catch(function () { return null; });
          if (isValidPlayableResult(yxRes, candDur)) {
            streamCache[cacheKey] = Object.assign({}, yxRes, { expiresAt: Date.now() + 18 * 60 * 1000 });
            return yxRes;
          }
        }
      }
      return null;
    }

    // ==================== CHART / PLAYLIST LOADER & LINK PARSER ====================
    async function loadChartById(chartId) {
      var chart = null;
      for (var i = 0; i < chartCards.length; i += 1) {
        if (chartCards[i].id === chartId) { chart = chartCards[i]; break; }
      }
      if (!chart) return { title: '跨平台热榜', coverUrl: '', badge: '热榜', tone: 'indigo', tracks: [] };
      if (chart.platform === 'netease') {
        var npl = await fetchNeteasePlaylist(chart.targetId);
        if (npl.coverUrl) updateChartCard(chart.id, { coverUrl: npl.coverUrl });
        return { title: chart.label, coverUrl: npl.coverUrl || chart.coverUrl, badge: chart.badge, tone: chart.tone, tracks: npl.tracks };
      }
      if (chart.platform === 'qq') {
        var qpl = await fetchQqToplist(chart.targetId);
        if (qpl.coverUrl) updateChartCard(chart.id, { coverUrl: qpl.coverUrl });
        return { title: chart.label, coverUrl: qpl.coverUrl || chart.coverUrl, badge: chart.badge, tone: chart.tone, tracks: qpl.tracks };
      }
      if (chart.platform === 'bilibili') {
        var bt = await fetchBiliRanking();
        var bc = (bt[0] && bt[0].coverUrl) || chart.coverUrl;
        if (bc) updateChartCard(chart.id, { coverUrl: bc });
        return { title: chart.label, coverUrl: bc, badge: chart.badge, tone: chart.tone, tracks: bt };
      }
      if (chart.platform === 'apple') {
        var at = await fetchAppleTop50(50);
        var ac = (at[0] && at[0].coverUrl) || chart.coverUrl;
        if (ac) updateChartCard(chart.id, { coverUrl: ac });
        return { title: chart.label, coverUrl: ac, badge: chart.badge, tone: chart.tone, tracks: at };
      }
      return { title: chart.label, coverUrl: chart.coverUrl, badge: chart.badge, tone: chart.tone, tracks: [] };
    }

    async function loadUserPlaylistTracks(platform, id, tid, dirId) {
      if (platform === 'netease') {
        var n = await fetchNeteasePlaylist(id);
        return { title: n.title, coverUrl: n.coverUrl, badge: '网易云歌单', tone: 'rose', tracks: n.tracks };
      }
      if (platform === 'qq') {
        var q = await fetchQqPlaylist(tid || id, dirId || 0);
        return { title: q.title, coverUrl: q.coverUrl, badge: 'QQ 歌单', tone: 'emerald', tracks: q.tracks };
      }
      if (platform === 'bilibili') {
        var b = await fetchBiliFavList(id);
        return { title: b.title, coverUrl: b.coverUrl, badge: 'B站收藏夹', tone: 'indigo', tracks: b.tracks };
      }
      return { title: '云歌单', coverUrl: '', badge: '歌单', tone: 'indigo', tracks: [] };
    }

    function openCollectionView(opts) {
      collectionOpen = true;
      activeChartId = opts.chartId || '';
      collectionTitle = opts.title || '跨平台歌单';
      collectionCoverUrl = normalizeHttps(opts.coverUrl || '');
      collectionBadge = opts.badge || '跨平台歌单';
      collectionTone = opts.tone || 'indigo';
      collectionTracks = Array.isArray(opts.tracks) ? opts.tracks : [];
    }

    async function parseUniversalLink(raw) {
      var text = String(raw || '').trim();
      if (!text) {
        ctx.ui.toast('请粘贴网易云、QQ、汽水、Spotify、YouTube 或 B站链接');
        return;
      }
      parsingLink = true;
      ctx.ui.refreshPanel();
      try {
        var spPl = /spotify\.com\/(?:intl-[a-z-]+\/)?(playlist|album)\/([A-Za-z0-9]+)/i.exec(text);
        if (spPl) {
          var spRes = await fetchSpotifyPublic(spPl[1].toLowerCase(), spPl[2]);
          openCollectionView({ title: spRes.title, coverUrl: spRes.coverUrl, badge: 'Spotify', tone: 'emerald', tracks: spRes.tracks });
          ctx.ui.toast('已识别 Spotify 链接，读取 ' + spRes.tracks.length + ' 首');
          return;
        }
        var biliFav = /(?:bilibili\.com\/[^\s]*?favlist\?[^\s]*?fid=|bilibili\.com\/medialist\/detail\/ml)(\d+)/i.exec(text);
        if (biliFav) {
          var bfRes = await fetchBiliFavList(biliFav[1]);
          openCollectionView({ title: bfRes.title, coverUrl: bfRes.coverUrl, badge: 'B站收藏夹', tone: 'indigo', tracks: bfRes.tracks });
          ctx.ui.toast('已读取 B 站收藏夹，共 ' + bfRes.tracks.length + ' 首');
          return;
        }
        if (/BV[0-9A-Za-z]{10}|b23\.tv\//i.test(text)) {
          var bRes = await expandBiliVideo(text);
          if (bRes && bRes.tracks.length) {
            openCollectionView({ title: bRes.title, coverUrl: bRes.coverUrl, badge: 'B站分P', tone: 'indigo', tracks: bRes.tracks });
            ctx.ui.toast('已展开 B 站视频分 P，共 ' + bRes.tracks.length + ' 首');
            return;
          }
        }
        var ytList = /(?:youtube\.com|youtu\.be)[^\s]*[?&]list=([A-Za-z0-9_-]{10,80})/i.exec(text);
        if (ytList) {
          var yRes = await fetchYtmPlaylist(ytList[1]);
          openCollectionView({ title: yRes.title, coverUrl: yRes.coverUrl, badge: 'YouTube', tone: 'rose', tracks: yRes.tracks });
          ctx.ui.toast('已读取 YouTube 播放列表，共 ' + yRes.tracks.length + ' 首');
          return;
        }
        var ytVid = /(?:youtube\.com\/(?:watch\?[^\s]*v=|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/i.exec(text);
        if (ytVid) {
          var singleTrack = await fetchYoutubeSingleTrack(ytVid[1]);
          openCollectionView({
            title: singleTrack.title,
            coverUrl: singleTrack.coverUrl,
            badge: 'YouTube',
            tone: 'rose',
            tracks: [singleTrack]
          });
          ctx.ui.toast('已识别 YouTube 音轨，点击即可播放');
          return;
        }
        if (/qishui\.douyin\.com|music\.douyin\.com\/qishui|luna\.douyin\.com|qishui\.com/i.test(text)) {
          try {
            var qRes = await fetchQishuiShare(text);
            if (qRes && qRes.tracks && qRes.tracks.length) {
              openCollectionView({ title: qRes.title, coverUrl: qRes.coverUrl, badge: '汽水分享', tone: 'teal', tracks: qRes.tracks });
              ctx.ui.haptic('success');
              ctx.ui.toast('已解析汽水分享「' + qRes.title + '」，共 ' + qRes.tracks.length + ' 首');
              return;
            }
            ctx.ui.toast('汽水歌单解析失败：未能读取到公开曲目', 3600);
          } catch (qErr) {
            ctx.ui.toast('汽水歌单解析失败：' + ((qErr && qErr.message) || '请确认分享链接有效'), 3600);
          }
          return;
        }
        var ncmPl = /(?:music\.163\.com|163cn\.tv)[^\s]*?(?:playlist\?[^#\s]*?id=|playlist\/)(\d+)/i.exec(text);
        if (ncmPl) {
          var nRes = await fetchNeteasePlaylist(ncmPl[1]);
          openCollectionView({ title: nRes.title, coverUrl: nRes.coverUrl, badge: '网易云歌单', tone: 'rose', tracks: nRes.tracks });
          ctx.ui.toast('已读取网易云歌单，共 ' + nRes.tracks.length + ' 首');
          return;
        }
        var qqPl = /(?:y\.qq\.com|i\.y\.qq\.com)[^\s]*?(?:playlist\/|id=)(\d{6,})/i.exec(text);
        if (qqPl) {
          var qqRes = await fetchQqPlaylist(qqPl[1], 0);
          openCollectionView({ title: qqRes.title, coverUrl: qqRes.coverUrl, badge: 'QQ 歌单', tone: 'emerald', tracks: qqRes.tracks });
          ctx.ui.toast('已读取 QQ 歌单，共 ' + qqRes.tracks.length + ' 首');
          return;
        }
        ctx.ui.toast('暂未识别该链接格式，请粘贴完整分享链接');
      } catch (err) {
        ctx.ui.toast('链接解析失败：' + ((err && err.message) || '请检查网络与代理'), 3400);
      } finally {
        parsingLink = false;
        ctx.ui.refreshPanel();
      }
    }

    async function saveListToLocalPlaylist(title, tracks) {
      if (!tracks || !tracks.length) {
        ctx.ui.toast('当前列表为空');
        return;
      }
      if (!ctx.localPlaylists || typeof ctx.localPlaylists.create !== 'function') {
        ctx.ui.toast('请升级弥音客户端以使用全源本地歌单');
        return;
      }
      var clean = String(title || '全源收藏歌单').trim();
      var created = await ctx.localPlaylists.create(clean, '来自全源融合引擎 · Omni v2.2');
      if (!created || !created.id) {
        ctx.ui.toast('创建本地歌单失败');
        return;
      }
      var added = await ctx.localPlaylists.addTracks(created.id, tracks);
      var addedCount = typeof added === 'number'
        ? added
        : (added && typeof added.added === 'number' ? added.added : tracks.length);
      ctx.ui.haptic('success');
      ctx.ui.toast('已存入弥音本地歌单「' + clean + '」（' + addedCount + ' 首）', 3200);
    }

    function getAllUserPlaylistsFlat() {
      var list = [];
      if (extractMusicU(auth.neteaseMusicU)) list = list.concat(userPlaylists.netease || []);
      var qc = parseQqCreds();
      if (qc.uin && qc.key) list = list.concat(userPlaylists.qq || []);
      if (String(auth.biliSessdata || '').trim()) list = list.concat(userPlaylists.bilibili || []);
      return list;
    }

    // ==================== HOST REGISTRATIONS ====================
    if (typeof ctx.registerSearchProvider === 'function') {
      ctx.registerSearchProvider({
        id: PLUGIN_ID,
        label: '全源融合',
        badge: '全源',
        async search(q, page, pageSize) {
          if (!prefs.enableHostSearch) return { songs: [], total: 0 };
          var res = await aggregatedSearch(q, 'all', Math.min(10, Math.max(4, Math.ceil((pageSize || 24) / 4))));
          return { songs: res.songs, total: res.songs.length };
        }
      });
    }

    ctx.registerAudioResolver({
      id: PLUGIN_ID,
      label: '全源融合引擎',
      async searchCandidates(song) {
        if (!prefs.enableHostResolver) return [];
        var kw = (String((song && song.title) || '') + ' ' + String((song && song.artist) || '').split(/[/、,&，]+/)[0]).trim();
        if (!kw) return [];
        var res = await aggregatedSearch(kw, 'all', 4);
        var out = [];
        for (var i = 0; i < res.songs.length; i += 1) {
          var s = res.songs[i];
          var ref = parseOmniRef(s);
          if (!ref || !SOURCE_MAP[ref.platform] || !SOURCE_MAP[ref.platform].playable) continue;
          var sc = scoreTrackMatch(song.title, song.artist, Number(song.duration || 0), s.title, s.artist, s.duration);
          if (sc < 0.45) continue;
          out.push({
            id: s.sourceTrackId,
            platform: ref.platform,
            sourcePlatform: ref.platform,
            platformLabel: '全源 · ' + SOURCE_MAP[ref.platform].label,
            title: s.title,
            artist: s.artist,
            album: s.album,
            duration: s.duration,
            coverUrl: s.coverUrl,
            score: sc,
            extra: s.extra
          });
        }
        out.sort(function (a, b) { return b.score - a.score; });
        return out.slice(0, 8);
      },
      async resolveCandidate(cand, quality) {
        var plat = String((cand && ((cand.extra && cand.extra.omniPlatform) || cand.sourcePlatform || cand.platform)) || '');
        var tid = String((cand && ((cand.extra && cand.extra.omniTrackId) || (cand.id && cand.id.split(':')[1]))) || '');
        if (!plat || !tid) return null;
        var candDur = Number((cand && cand.duration) || 0);
        var res = await resolveSinglePlatform(plat, tid, cand.extra || {}, quality, candDur);
        return isValidPlayableResult(res, candDur) ? res : null;
      },
      async resolveFallback(song, quality) {
        if (!prefs.enableHostResolver && (!song || song.sourcePluginId !== PLUGIN_ID)) return null;
        return waterfallResolveSong(song, quality);
      }
    });

    // ==================== STANDARD SOURCE WORKSPACE PROVIDER (v2.9.0+) ====================
    async function getWorkspaceTracks(workspaceId, forceRefresh) {
      var cached = wsFeedCache[workspaceId];
      if (!forceRefresh && cached && cached.tracks && cached.tracks.length && Date.now() - cached.at < 5 * 60 * 1000) {
        return cached.tracks;
      }
      var tracks = [];
      try {
        if (workspaceId === 'netease') {
          var npl = await fetchNeteasePlaylist('19723756');
          tracks = (npl && npl.tracks ? npl.tracks : []).slice(0, 20);
        } else if (workspaceId === 'qq') {
          var qpl = await fetchQqToplist(26);
          tracks = (qpl && qpl.tracks ? qpl.tracks : []).slice(0, 20);
        } else if (workspaceId === 'bilibili') {
          tracks = (await fetchBiliRanking()).slice(0, 24);
        } else {
          var parts = await Promise.all([
            withTimeout(fetchNeteasePlaylist('19723756').then(function (r) { return (r && r.tracks) || []; }), 5000),
            withTimeout(fetchQqToplist(26).then(function (r) { return (r && r.tracks) || []; }), 5000),
            withTimeout(fetchBiliRanking(), 5000)
          ]);
          for (var i = 0; i < 8; i += 1) {
            if (parts[0][i]) tracks.push(parts[0][i]);
            if (parts[1][i]) tracks.push(parts[1][i]);
            if (parts[2][i]) tracks.push(parts[2][i]);
          }
          tracks = tracks.slice(0, 24);
        }
      } catch (e) {}
      if (tracks.length) {
        wsFeedCache[workspaceId] = { at: Date.now(), tracks: tracks };
      }
      return tracks;
    }

    function mapChartShelfItems(filterPlat) {
      return chartCards
        .filter(function (c) { return !filterPlat || c.platform === filterPlat; })
        .map(function (c) {
          return {
            id: c.id,
            title: c.label,
            subtitle: c.sub,
            coverUrl: c.coverUrl || undefined,
            badge: c.badge,
            placeholderColor: c.color,
            action: 'playChart',
            payload: { chartId: c.id }
          };
        });
    }

    function mapPlaylistShelfItems(list) {
      return (list || []).slice(0, 12).map(function (pl) {
        var color = pl.platform === 'netease' ? '#e60026' : pl.platform === 'qq' ? '#12b76a' : '#00a1d6';
        return {
          id: pl.platform + '_' + pl.id,
          title: pl.name,
          subtitle: pl.trackCount ? pl.trackCount + ' 首' : (pl.badge || '云歌单'),
          coverUrl: pl.coverUrl || undefined,
          badge: pl.badge || '',
          placeholderColor: color,
          action: 'playPlaylist',
          payload: { platform: pl.platform, id: pl.id, tid: pl.tid || 0, dirId: pl.dirId || 0, name: pl.name }
        };
      });
    }

    if (typeof ctx.registerSourceWorkspaceProvider === 'function') {
      ctx.registerSourceWorkspaceProvider({
        listWorkspaces: function () {
          var enabledCount = orderedSources(function (m) { return isEnabled(m.id); }).length;
          var hasNcm = Boolean(extractMusicU(auth.neteaseMusicU));
          var qqCred = parseQqCreds();
          var hasQq = Boolean(qqCred.uin && qqCred.key);
          var hasBili = Boolean(String(auth.biliSessdata || '').trim());
          return [
            { id: 'omni', label: 'Omni · 全源聚合', shortLabel: '全源聚合', badge: enabledCount + ' 源', accentColor: '#3456be', icon: 'sparkles' },
            { id: 'netease', label: '网易云音乐', shortLabel: '网易云', badge: hasNcm ? (auth.neteaseVip ? '黑胶 VIP' : '已登录') : '免登录', accentColor: '#e60026', icon: 'music' },
            { id: 'qq', label: 'QQ 音乐', shortLabel: 'QQ 音乐', badge: hasQq ? (auth.qqVipLabel || '已登录') : '免登录', accentColor: '#12b76a', icon: 'music' },
            { id: 'bilibili', label: 'Bilibili 音频', shortLabel: 'B 站音频', badge: hasBili ? (auth.biliVip ? '大会员' : '已登录') : '免登录', accentColor: '#00a1d6', icon: 'disc' }
          ];
        },

        async getHomeFeed(workspaceId, options) {
          var wsId = String(workspaceId || 'omni');
          var force = Boolean(options && options.forceRefresh);
          var greeting = getTimeGreeting();
          var enabledCount = orderedSources(function (m) { return isEnabled(m.id); }).length;
          var hasNcm = Boolean(extractMusicU(auth.neteaseMusicU));
          var qqCred = parseQqCreds();
          var hasQq = Boolean(qqCred.uin && qqCred.key);
          var hasBili = Boolean(String(auth.biliSessdata || '').trim());
          var tracks = await getWorkspaceTracks(wsId, force);

          if (wsId === 'netease') {
            var nShelves = [];
            if (hasNcm && userPlaylists.netease.length) {
              nShelves.push({
                id: 'ws_ncm_user',
                title: '我的网易云歌单',
                subtitle: (auth.neteaseNickname || '已同步') + ' · 点击即刻播放',
                layout: 'row',
                items: mapPlaylistShelfItems(userPlaylists.netease)
              });
            }
            nShelves.push({
              id: 'ws_ncm_charts',
              title: '网易云官方热榜',
              subtitle: '飙升 / 热歌 / 新歌实时直连',
              layout: 'grid',
              items: mapChartShelfItems('netease')
            });
            return {
              title: '网易云音乐',
              subtitle: hasNcm ? (auth.neteaseNickname || '已登录') + (auth.neteaseVip ? ' · 黑胶 VIP 无损直连' : ' · 个人歌单已同步') : '免登录畅听云音乐榜单 · 登录解锁私人歌单与无损',
              greeting: greeting,
              accentColor: '#e60026',
              shelves: nShelves,
              tracks: tracks,
              tracksTitle: '云音乐飙升榜 · 实时热曲',
              loginAction: hasNcm ? undefined : { label: '扫码 / 网页登录网易云', action: 'wsLoginNetease' },
              refreshAction: { label: '刷新网易云', action: 'wsRefresh', payload: { workspaceId: 'netease' } }
            };
          }

          if (wsId === 'qq') {
            var qShelves = [];
            if (hasQq && userPlaylists.qq.length) {
              qShelves.push({
                id: 'ws_qq_user',
                title: '我的 QQ 音乐歌单',
                subtitle: (auth.qqNickname || ('QQ ' + qqCred.uin)) + ' · 红心/自建/收藏',
                layout: 'row',
                items: mapPlaylistShelfItems(userPlaylists.qq)
              });
            }
            qShelves.push({
              id: 'ws_qq_charts',
              title: 'QQ 音乐官方榜单',
              subtitle: '热歌 / 抖音 / 飙升多节点出流',
              layout: 'grid',
              items: mapChartShelfItems('qq')
            });
            return {
              title: 'QQ 音乐',
              subtitle: hasQq ? (auth.qqNickname || ('QQ ' + qqCred.uin)) + (auth.qqVipLabel ? ' · ' + auth.qqVipLabel : ' · 已同步个人歌单') : '免登录直听 QQ 音乐热榜 · 登录解锁红心歌单与绿钻音质',
              greeting: greeting,
              accentColor: '#12b76a',
              shelves: qShelves,
              tracks: tracks,
              tracksTitle: 'QQ 热歌榜 · 全站高热',
              loginAction: hasQq ? undefined : { label: '扫码 / 网页登录 QQ 音乐', action: 'wsLoginQq' },
              refreshAction: { label: '刷新 QQ 音乐', action: 'wsRefresh', payload: { workspaceId: 'qq' } }
            };
          }

          if (wsId === 'bilibili') {
            var bShelves = [];
            if (hasBili && userPlaylists.bilibili.length) {
              bShelves.push({
                id: 'ws_bili_fav',
                title: '我的 B 站收藏夹',
                subtitle: (auth.biliNickname || '已登录') + (auth.biliVip ? ' · 大会员 Hi-Res' : ''),
                layout: 'row',
                items: mapPlaylistShelfItems(userPlaylists.bilibili)
              });
            }
            if (tracks.length) {
              bShelves.push({
                id: 'ws_bili_covers',
                title: 'B站音乐区精选',
                subtitle: 'Live 现场 · ACG · 优质翻唱 DASH 直出',
                layout: 'grid',
                items: tracks.slice(0, 6).map(function (t, idx) {
                  return {
                    id: t.id,
                    title: t.title,
                    subtitle: t.artist,
                    coverUrl: t.coverUrl || undefined,
                    badge: '#' + (idx + 1),
                    placeholderColor: 'linear-gradient(135deg, #00a1d6, #fb7299)',
                    action: 'playTrack',
                    payload: { workspaceId: 'bilibili', index: idx }
                  };
                })
              });
            }
            return {
              title: 'Bilibili 音频',
              subtitle: hasBili ? (auth.biliNickname || 'B站用户') + (auth.biliVip ? ' · 大会员 Hi-Res FLAC' : ' · 收藏夹已同步') : '免登录直出 DASH 192K 音频 · 扫码登录解锁收藏夹与 Hi-Res',
              greeting: greeting,
              accentColor: '#00a1d6',
              shelves: bShelves,
              tracks: tracks,
              tracksTitle: 'B站音乐区实时总榜',
              loginAction: hasBili ? undefined : { label: '扫码 / 网页登录 B 站', action: 'wsLoginBili' },
              refreshAction: { label: '刷新 B 站音乐榜', action: 'wsRefresh', payload: { workspaceId: 'bilibili' } }
            };
          }

          // Default: 'omni'
          var allUserPls = getAllUserPlaylistsFlat();
          var omniShelves = [
            {
              id: 'ws_omni_charts',
              title: '跨平台精选唱片墙',
              subtitle: '网易云 · QQ音乐 · B站 · Apple Music 实时热榜',
              layout: 'grid',
              items: mapChartShelfItems('')
            }
          ];
          if (allUserPls.length) {
            omniShelves.push({
              id: 'ws_omni_user',
              title: '我的跨平台云歌单',
              subtitle: '共 ' + allUserPls.length + ' 个已同步歌单',
              layout: 'row',
              items: mapPlaylistShelfItems(allUserPls)
            });
          }
          return {
            title: 'Omni · 全源聚合',
            subtitle: enabledCount + ' 大音源联动 · 跨平台热榜与无损瀑布流',
            greeting: greeting,
            accentColor: '#3456be',
            shelves: omniShelves,
            tracks: tracks,
            tracksTitle: '全网跨平台热门单曲',
            refreshAction: { label: '刷新全源推荐', action: 'wsRefresh', payload: { workspaceId: 'omni' } }
          };
        },

        async getProfile(workspaceId) {
          var wsId = String(workspaceId || 'omni');
          var enabledCount = orderedSources(function (m) { return isEnabled(m.id); }).length;
          var hasNcm = Boolean(extractMusicU(auth.neteaseMusicU));
          var qqCred = parseQqCreds();
          var hasQq = Boolean(qqCred.uin && qqCred.key);
          var hasBili = Boolean(String(auth.biliSessdata || '').trim());

          if (wsId === 'netease') {
            return {
              loggedIn: hasNcm,
              nickname: hasNcm ? (auth.neteaseNickname || '网易云用户') : '未登录网易云音乐',
              avatar: auth.neteaseAvatar || '',
              subtitle: hasNcm ? '已连接网易云登录态，支持私人歌单与高音质直连' : '支持应用内原生扫码与官方 WebView 登录',
              badge: hasNcm ? (auth.neteaseVip ? '黑胶 VIP' : '已登录') : '未登录',
              accentColor: '#e60026',
              metrics: [
                { label: '云歌单', value: String(userPlaylists.netease.length) },
                { label: '首选音质', value: prefs.preferLossless ? 'FLAC' : '320K' }
              ],
              primaryAction: hasNcm
                ? { label: '同步网易云歌单', action: 'wsRefresh', payload: { workspaceId: 'netease' } }
                : { label: '网页登录网易云', action: 'wsLoginNetease' },
              secondaryAction: hasNcm
                ? { label: '管理账号', action: 'wsOpenAccounts' }
                : { label: '网易云扫码', action: 'wsStartQrNetease' },
              playlists: mapPlaylistShelfItems(userPlaylists.netease)
            };
          }

          if (wsId === 'qq') {
            return {
              loggedIn: hasQq,
              nickname: hasQq ? (auth.qqNickname || ('QQ ' + qqCred.uin)) : '未登录 QQ 音乐',
              avatar: auth.qqAvatar || '',
              subtitle: hasQq ? '已同步 QQ 音乐红心、自建与收藏歌单' : '支持 QQ / 微信扫码及官方 WebView 登录',
              badge: hasQq ? (auth.qqVipLabel || '已登录') : '未登录',
              accentColor: '#12b76a',
              metrics: [
                { label: 'QQ 歌单', value: String(userPlaylists.qq.length) },
                { label: '首选音质', value: prefs.preferLossless ? 'FLAC' : '320K' }
              ],
              primaryAction: hasQq
                ? { label: '同步 QQ 歌单', action: 'wsRefresh', payload: { workspaceId: 'qq' } }
                : { label: '网页登录 QQ 音乐', action: 'wsLoginQq' },
              secondaryAction: hasQq
                ? { label: '管理账号', action: 'wsOpenAccounts' }
                : { label: 'QQ 扫码', action: 'wsStartQrQq' },
              playlists: mapPlaylistShelfItems(userPlaylists.qq)
            };
          }

          if (wsId === 'bilibili') {
            return {
              loggedIn: hasBili,
              nickname: hasBili ? (auth.biliNickname || 'B站用户') : '未登录 Bilibili',
              avatar: auth.biliAvatar || '',
              subtitle: hasBili ? (auth.biliVip ? '大会员 Hi-Res FLAC 与收藏夹已就绪' : '已同步 B 站个人收藏夹') : '扫码或网页登录解锁收藏夹与大会员 Hi-Res FLAC',
              badge: hasBili ? (auth.biliVip ? '大会员' : '已登录') : '未登录',
              accentColor: '#00a1d6',
              metrics: [
                { label: '收藏夹', value: String(userPlaylists.bilibili.length) },
                { label: '音轨通道', value: auth.biliVip ? 'Hi-Res FLAC' : '192K AAC' }
              ],
              primaryAction: hasBili
                ? { label: '同步 B 站收藏夹', action: 'wsRefresh', payload: { workspaceId: 'bilibili' } }
                : { label: '网页登录 B 站', action: 'wsLoginBili' },
              secondaryAction: hasBili
                ? { label: '管理账号', action: 'wsOpenAccounts' }
                : { label: 'B 站扫码', action: 'wsStartQrBili' },
              playlists: mapPlaylistShelfItems(userPlaylists.bilibili)
            };
          }

          var allPls = getAllUserPlaylistsFlat();
          var loggedCount = (hasNcm ? 1 : 0) + (hasQq ? 1 : 0) + (hasBili ? 1 : 0) +
            (auth.qishuiCookie ? 1 : 0) + (auth.kuwoCred || auth.kuwoCookie ? 1 : 0) +
            (auth.miguCookie ? 1 : 0) + (auth.ytCookie ? 1 : 0);
          return {
            loggedIn: loggedCount > 0,
            nickname: 'Omni · 全源融合',
            avatar: auth.neteaseAvatar || auth.qqAvatar || auth.biliAvatar || '',
            subtitle: loggedCount > 0 ? ('已连接 ' + loggedCount + ' 个平台账号 · ' + allPls.length + ' 个云歌单') : '免登录畅听公开曲库 · 登录解锁多平台云歌单与无损',
            badge: enabledCount + '/11 源',
            accentColor: '#3456be',
            metrics: [
              { label: '已启音源', value: enabledCount + '/11' },
              { label: '已登平台', value: String(loggedCount) },
              { label: '云歌单', value: String(allPls.length) }
            ],
            primaryAction: { label: '打开账号登录中心', action: 'wsOpenAccounts' },
            secondaryAction: { label: '同步全部歌单', action: 'wsRefresh', payload: { workspaceId: 'omni' } },
            playlists: mapPlaylistShelfItems(allPls)
          };
        },

        async onAction(workspaceId, action, payload) {
          var p = payload || {};
          if (action === 'playChart' && p.chartId) {
            ctx.ui.toast('正在载入榜单…', 1500);
            var col = await loadChartById(String(p.chartId));
            if (col && col.tracks && col.tracks.length) {
              await ctx.player.playTracks(col.tracks, 0);
              ctx.ui.haptic('light');
            } else {
              ctx.ui.toast('未能加载该榜单曲目，请检查网络或代理');
            }
            return;
          }
          if (action === 'playPlaylist' && p.platform && p.id) {
            ctx.ui.toast('正在载入「' + (p.name || '云歌单') + '」…', 1500);
            var plRes = await loadUserPlaylistTracks(String(p.platform), String(p.id), Number(p.tid || 0), Number(p.dirId || 0));
            if (plRes && plRes.tracks && plRes.tracks.length) {
              await ctx.player.playTracks(plRes.tracks, 0);
              ctx.ui.haptic('light');
            } else {
              ctx.ui.toast('该歌单暂无可播放曲目');
            }
            return;
          }
          if (action === 'playTrack' && typeof p.index === 'number') {
            var targetWs = String(p.workspaceId || workspaceId || 'omni');
            var list = (wsFeedCache[targetWs] && wsFeedCache[targetWs].tracks) || (await getWorkspaceTracks(targetWs, false));
            if (list && list.length) {
              await ctx.player.playTracks(list, Math.max(0, Math.min(list.length - 1, p.index)));
            }
            return;
          }
          if (action === 'wsLoginNetease') {
            if (isWebLoginAvailable()) { await startNeteaseWebLogin(); return; }
            activeTab = 'accounts';
            openOmniPanel();
            await startNeteaseQrLogin();
            return;
          }
          if (action === 'wsLoginQq') {
            if (isWebLoginAvailable()) { await startQqWebLogin(); return; }
            activeTab = 'accounts';
            openOmniPanel();
            await startQqQrLogin();
            return;
          }
          if (action === 'wsLoginBili') {
            if (isWebLoginAvailable()) { await startBiliWebLogin(); return; }
            activeTab = 'accounts';
            openOmniPanel();
            await startBiliQrLogin();
            return;
          }
          if (action === 'wsStartQrNetease') {
            activeTab = 'accounts';
            openOmniPanel();
            await startNeteaseQrLogin();
            return;
          }
          if (action === 'wsStartQrQq') {
            activeTab = 'accounts';
            openOmniPanel();
            await startQqQrLogin();
            return;
          }
          if (action === 'wsStartQrBili') {
            activeTab = 'accounts';
            openOmniPanel();
            await startBiliQrLogin();
            return;
          }
          if (action === 'wsOpenAccounts') {
            activeTab = 'accounts';
            openOmniPanel();
            ctx.ui.refreshPanel();
            return;
          }
          if (action === 'wsRefresh') {
            var targetId = String(p.workspaceId || workspaceId || 'omni');
            delete wsFeedCache[targetId];
            await Promise.all([
              hydrateAllChartCovers(false).catch(function () {}),
              syncAllLoggedPlaylists(false).catch(function () {}),
              getWorkspaceTracks(targetId, true).catch(function () {})
            ]);
            ctx.ui.toast('工作区数据已刷新');
          }
        }
      });
    }

    // Background hydrate real chart covers & logged-in user playlists
    var coverCacheStale = !cachedCovers || !cachedCovers.at || (Date.now() - cachedCovers.at > 6 * 3600 * 1000) || cachedCovers.region !== prefs.appleRegion;
    if (coverCacheStale) {
      hydrateAllChartCovers(false).catch(function () {});
    }
    syncAllLoggedPlaylists(false).catch(function () {});

    // ==================== APPLE MUSIC–GRADE 4-TAB PANEL ====================
    ctx.registerPanel({
      title: '全源融合 · Omni',
      getBadge: function () {
        if (checkingHealth) return { text: '诊断中…', tone: 'accent' };
        var cnt = orderedSources(function (m) { return isEnabled(m.id); }).length;
        return { text: cnt + ' 源就绪', tone: 'accent' };
      },

      async render() {
        var enabledCount = orderedSources(function (m) { return isEnabled(m.id); }).length;
        var tabSection = {
          blocks: [
            {
              type: 'segmented',
              id: 'omniTab',
              value: activeTab,
              action: 'switchTab',
              options: [
                { id: 'discover', label: '发现' },
                { id: 'search', label: '搜索' },
                { id: 'accounts', label: '账号登录' },
                { id: 'settings', label: '音源设置' }
              ]
            }
          ]
        };

        // ---- TAB 1: DISCOVER (Clean Editorial Record Wall + Logged-in Cloud Playlists + Collapsible Link Parser) ----
        if (activeTab === 'discover') {
          if (collectionOpen) {
            var heroCover = collectionCoverUrl || (collectionTracks[0] && collectionTracks[0].coverUrl) || '';
            return {
              displayMode: 'page',
              sections: [
                tabSection,
                {
                  blocks: [
                    {
                      type: 'compact-header',
                      title: collectionTitle || '跨平台精选',
                      subtitle: loadingChart
                        ? '正在拉取跨平台曲目与高清封面…'
                        : '共 ' + collectionTracks.length + ' 首 · 点击单曲即刻瀑布流出流播放',
                      coverUrl: heroCover,
                      badge: collectionBadge || '跨平台热榜',
                      tone: collectionTone || 'indigo',
                      backAction: { label: '返回发现', action: 'closeCollection' },
                      primaryAction: {
                        label: collectionTracks.length ? '播放全部 (' + collectionTracks.length + ')' : '播放全部',
                        action: 'playColAll',
                        loading: loadingChart,
                        disabled: loadingChart || !collectionTracks.length
                      },
                      secondaryAction: {
                        label: '存本地歌单',
                        action: 'saveColLocal',
                        disabled: loadingChart || !collectionTracks.length
                      }
                    },
                    {
                      type: 'track-list',
                      emptyText: loadingChart ? '正在拉取跨平台曲目…' : '暂未读取到曲目，请检查网络或代理设置',
                      items: collectionTracks.map(function (s, idx) {
                        var durText = formatDuration(s.duration);
                        return {
                          id: s.id + '_' + idx,
                          title: s.title,
                          artist: s.artist,
                          album: s.album,
                          coverUrl: s.coverUrl,
                          rank: idx + 1,
                          badge: s.sourceTag || '全源',
                          badgeTone: getSourceBadgeTone(s),
                          durationText: durText || undefined,
                          action: 'playColAt',
                          payload: { index: idx }
                        };
                      })
                    }
                  ]
                }
              ]
            };
          }

          var discoverSections = [
            tabSection,
            {
              blocks: [
                {
                  type: 'compact-header',
                  title: '跨平台精选唱片墙',
                  subtitle: '网易云 · QQ音乐 · B站 · Apple Top 50（' + String(prefs.appleRegion || 'hk').toUpperCase() + '）',
                  primaryAction: {
                    label: hydratingCovers ? '刷新中…' : '刷新封面',
                    action: 'refreshDiscover',
                    loading: hydratingCovers
                  }
                },
                {
                  type: 'media-grid',
                  columns: 2,
                  items: chartCards.map(function (c) {
                    return {
                      id: c.id,
                      title: c.label,
                      subtitle: c.sub,
                      badge: c.badge,
                      coverUrl: c.coverUrl || undefined,
                      placeholderColor: c.color,
                      action: 'openChart',
                      payload: { chartId: c.id }
                    };
                  })
                }
              ]
            }
          ];

          var allUserPls = getAllUserPlaylistsFlat();
          var anyCoreLogged = Boolean(extractMusicU(auth.neteaseMusicU)) ||
            Boolean(parseQqCreds().uin && parseQqCreds().key) ||
            Boolean(String(auth.biliSessdata || '').trim());

          if (anyCoreLogged) {
            discoverSections.push({
              blocks: [
                {
                  type: 'compact-header',
                  title: '我的跨平台云歌单',
                  subtitle: allUserPls.length
                    ? '已同步 ' + allUserPls.length + ' 个网易云 / QQ / B站歌单与收藏夹'
                    : (syncingPlaylists ? '正在同步已登录平台的云歌单…' : '点击右侧同步已登录平台的云歌单'),
                  primaryAction: {
                    label: syncingPlaylists ? '同步中…' : '同步歌单',
                    action: 'syncAllPlaylists',
                    loading: syncingPlaylists
                  }
                },
                {
                  type: 'media-grid',
                  columns: 2,
                  emptyText: syncingPlaylists ? '正在拉取云歌单…' : '暂未读取到云歌单，可点上方刷新',
                  items: allUserPls.slice(0, 16).map(function (pl) {
                    var color = pl.platform === 'netease'
                      ? 'linear-gradient(135deg, #e11d48, #fb7185)'
                      : pl.platform === 'qq'
                        ? 'linear-gradient(135deg, #059669, #34d399)'
                        : 'linear-gradient(135deg, #00a1d6, #38bdf8)';
                    return {
                      id: pl.platform + '_' + pl.id,
                      title: pl.name,
                      subtitle: pl.trackCount ? pl.trackCount + ' 首' : (pl.badge || '云歌单'),
                      badge: pl.badge || '',
                      coverUrl: pl.coverUrl || undefined,
                      placeholderColor: color,
                      action: 'openUserPlaylist',
                      payload: { platform: pl.platform, id: pl.id, tid: pl.tid || 0, dirId: pl.dirId || 0, name: pl.name, coverUrl: pl.coverUrl || '' }
                    };
                  })
                }
              ]
            });
          }

          discoverSections.push({
            blocks: [
              {
                type: 'collapsible',
                id: 'omniUniversalLinkFold',
                title: '万能链接导入',
                badge: '6 平台直读',
                defaultOpen: false,
                blocks: [
                  {
                    type: 'text-input',
                    id: 'omniLink',
                    label: '汽水短链 / 网易云 / QQ / Spotify / YouTube / B站 BV 与收藏夹',
                    value: linkInput,
                    placeholder: '粘贴任意平台分享链接（含汽水短链、歌单或单曲）…',
                    submitLabel: parsingLink ? '解析中…' : '解析',
                    action: 'parseLink',
                    clearable: true
                  }
                ]
              }
            ]
          });

          return { displayMode: 'page', sections: discoverSections };
        }

        // ---- TAB 2: ULTRA-CLEAN SEARCH ----
        if (activeTab === 'search') {
          var totalHits = 0;
          var countKeys = Object.keys(searchCounts);
          for (var cki = 0; cki < countKeys.length; cki += 1) {
            totalHits += Number(searchCounts[countKeys[cki]] || 0);
          }
          var filterItems = [
            {
              id: 'f-all',
              label: '全部',
              count: searchResults.length && sourceFilter === 'all' ? searchResults.length : (totalHits || undefined),
              active: sourceFilter === 'all',
              action: 'setFilter',
              payload: { value: 'all' }
            }
          ];
          var searchables = orderedSources(function (m) { return m.searchable && isEnabled(m.id); });
          for (var fi = 0; fi < searchables.length; fi += 1) {
            var sid = searchables[fi].id;
            filterItems.push({
              id: 'f-' + sid,
              label: searchables[fi].label,
              count: searchCounts[sid] > 0 ? searchCounts[sid] : undefined,
              active: sourceFilter === sid,
              action: 'setFilter',
              payload: { value: sid }
            });
          }

          var searchBlocks = [
            {
              type: 'search-bar',
              id: 'omniSearch',
              placeholder: '搜索歌曲、歌手、专辑或 YouTube MV…',
              value: searchQuery,
              submitLabel: searching ? '搜索中' : '搜索',
              action: 'runSearch',
              clearAction: 'clearSearch'
            },
            {
              type: 'filter-chips',
              items: filterItems
            }
          ];

          if (!searchResults.length && !searching) {
            searchBlocks.push({
              type: 'filter-chips',
              title: '热门搜索',
              items: HOT_KEYWORDS.map(function (w) {
                return { id: 'hw-' + w, label: w, active: searchQuery === w, action: 'runSearch', payload: { value: w } };
              })
            });
          }

          if (searchResults.length) {
            searchBlocks.push({
              type: 'button-row',
              buttons: [
                { id: 'omniPlaySearchAll', label: '播放全部 (' + searchResults.length + ')', action: 'playSearchAll', variant: 'primary' },
                { id: 'omniSaveSearchLocal', label: '存本地歌单', action: 'saveSearchLocal', variant: 'secondary' }
              ]
            });
          } else if (searchStatsText && !searching) {
            searchBlocks.push({ type: 'notice', tone: 'warning', text: searchStatsText });
          }

          searchBlocks.push({
            type: 'track-list',
            emptyText: searching ? '正在并发检索已启用音源…' : '输入关键词或点选热词开始全源搜歌',
            items: searchResults.map(function (s, idx) {
              var durText = formatDuration(s.duration);
              return {
                id: s.id + '_' + idx,
                title: s.title,
                artist: s.artist,
                album: s.album,
                coverUrl: s.coverUrl,
                badge: s.sourceTag || '全源',
                badgeTone: getSourceBadgeTone(s),
                durationText: durText || undefined,
                action: 'playSearchAt',
                payload: { index: idx }
              };
            })
          });

          return {
            displayMode: 'page',
            sections: [tabSection, { blocks: searchBlocks }]
          };
        }

        // ---- TAB 3: ALL-PLATFORM MULTI-METHOD ACCOUNT LOGIN CENTER ----
        if (activeTab === 'accounts') {
          var hasNcm = Boolean(extractMusicU(auth.neteaseMusicU));
          var qqCred = parseQqCreds();
          var hasQq = Boolean(qqCred.uin && qqCred.key);
          var hasBili = Boolean(String(auth.biliSessdata || '').trim());
          var hasQishui = Boolean(String(auth.qishuiCookie || '').trim());
          var hasKuwo = Boolean(String(auth.kuwoCred || '').trim() || String(auth.kuwoCookie || '').trim());
          var hasMigu = Boolean(String(auth.miguCookie || '').trim());
          var hasYt = Boolean(String(auth.ytCookie || '').trim());
          var ytBridgeBase = String(auth.ytBridgeUrl || DEFAULT_YT_BRIDGE).trim().replace(/\/+$/, '') || DEFAULT_YT_BRIDGE;

          var loggedTotal = (hasNcm ? 1 : 0) + (hasQq ? 1 : 0) + (hasBili ? 1 : 0) +
            (hasQishui ? 1 : 0) + (hasKuwo ? 1 : 0) + (hasMigu ? 1 : 0) + (hasYt ? 1 : 0);
          var allSyncedPls = getAllUserPlaylistsFlat();
          var anyCoreSynced = hasNcm || hasQq || hasBili;

          var accSections = [tabSection];

          accSections.push({
            blocks: [
              {
                type: 'compact-header',
                title: '多平台账号中心',
                subtitle: loggedTotal > 0
                  ? ('已连接 ' + loggedTotal + '/7 个平台' + (allSyncedPls.length ? ' · 已同步 ' + allSyncedPls.length + ' 个云歌单' : ' · 凭证已安全保存至本机'))
                  : '支持应用内原生扫码与官方网页登录，免登录亦可畅听公开曲库',
                badge: loggedTotal + '/7 已连',
                tone: loggedTotal > 0 ? 'emerald' : 'indigo',
                primaryAction: anyCoreSynced
                  ? { label: syncingPlaylists ? '同步中…' : '同步全部歌单', action: 'syncAllPlaylists', loading: syncingPlaylists }
                  : undefined
              }
            ]
          });

          // Live QR Card right at the top whenever a QR login session is active
          if (qrSession.active) {
            var qrBlocks = [];
            var refreshAction = qrSession.platform === 'netease'
              ? 'qrLoginNetease'
              : qrSession.platform === 'bilibili'
                ? 'qrLoginBili'
                : qrSession.platform === 'qq_wx'
                  ? 'qrLoginQqWx'
                  : 'qrLoginQq';
            if (qrSession.value || qrSession.imageUrl) {
              qrBlocks.push({
                type: 'qr-card',
                id: 'omniLiveQr',
                value: qrSession.value || '',
                imageUrl: qrSession.imageUrl || undefined,
                title: qrSession.title,
                subtitle: qrSession.subtitle,
                statusText: qrSession.statusText,
                actionLabel: '刷新二维码',
                action: refreshAction
              });
            } else {
              qrBlocks.push({
                type: 'notice',
                tone: qrSession.status === 'error' ? 'warning' : 'info',
                text: qrSession.title + '：' + (qrSession.statusText || '准备中…')
              });
            }

            var qrBtns = [
              { id: 'qrRefreshBtn', label: '刷新二维码', action: refreshAction, variant: 'secondary' },
              { id: 'qrCancelBtn', label: '取消扫码', action: 'cancelQr', variant: 'secondary' }
            ];
            if (qrSession.platform === 'qq') {
              qrBtns.unshift({ id: 'qrSwitchWx', label: '切微信扫码', action: 'qrLoginQqWx', variant: 'primary' });
            } else if (qrSession.platform === 'qq_wx') {
              qrBtns.unshift({ id: 'qrSwitchQq', label: '切 QQ 扫码', action: 'qrLoginQq', variant: 'primary' });
            }
            qrBlocks.push({ type: 'button-row', buttons: qrBtns });
            accSections.push({ blocks: qrBlocks });
          }

          // Core 3 platforms with real avatar/nickname/VIP card when logged in + Native QR & Official WebView buttons
          var coreBlocks = [];

          // NetEase Account Card
          coreBlocks.push({
            type: 'compact-header',
            title: hasNcm ? (auth.neteaseNickname || '网易云音乐用户') : '网易云音乐',
            subtitle: hasNcm
              ? ('已同步 ' + userPlaylists.netease.length + ' 个云歌单 · ' + (auth.neteaseVip ? '黑胶 VIP 无损直连' : '已连接个人曲库'))
              : '支持应用内扫码与官方网页登录（手机号 / 微信 / QQ）',
            coverUrl: hasNcm && auth.neteaseAvatar ? auth.neteaseAvatar : undefined,
            badge: hasNcm ? (auth.neteaseVip ? '黑胶 VIP' : '已登录') : '未登录',
            tone: 'rose',
            primaryAction: hasNcm
              ? { label: syncingPlaylists ? '同步中…' : '同步歌单', action: 'syncNcmOnly', loading: syncingPlaylists }
              : { label: '扫码登录', action: 'qrLoginNetease' },
            secondaryAction: hasNcm
              ? { label: '退出', action: 'clearNcmAuth' }
              : { label: webLoginBusy === 'netease' ? '打开中…' : '网页登录', action: 'webLoginNetease', disabled: Boolean(webLoginBusy) }
          });

          // QQ Music Account Card
          coreBlocks.push({
            type: 'compact-header',
            title: hasQq ? (auth.qqNickname || ('QQ ' + qqCred.uin)) : 'QQ 音乐',
            subtitle: hasQq
              ? ('已同步 ' + userPlaylists.qq.length + ' 个歌单 · ' + (auth.qqVipLabel ? auth.qqVipLabel + '高音质' : '已同步红心与歌单'))
              : '支持应用内 QQ / 微信扫码与官方网页登录',
            coverUrl: hasQq && auth.qqAvatar ? auth.qqAvatar : undefined,
            badge: hasQq ? (auth.qqVipLabel || '已登录') : '未登录',
            tone: 'emerald',
            primaryAction: hasQq
              ? { label: syncingPlaylists ? '同步中…' : '同步歌单', action: 'syncQqOnly', loading: syncingPlaylists }
              : { label: '扫码登录', action: 'qrLoginQq' },
            secondaryAction: hasQq
              ? { label: '退出', action: 'clearQqAuth' }
              : { label: webLoginBusy === 'qq' ? '打开中…' : '网页登录', action: 'webLoginQq', disabled: Boolean(webLoginBusy) }
          });

          // Bilibili Account Card
          coreBlocks.push({
            type: 'compact-header',
            title: hasBili ? (auth.biliNickname || 'Bilibili 用户') : 'Bilibili 音频',
            subtitle: hasBili
              ? ('已同步 ' + userPlaylists.bilibili.length + ' 个收藏夹 · ' + (auth.biliVip ? 'Hi-Res FLAC 已解锁' : 'DASH 192K 已就绪'))
              : '支持 B 站 App 扫码与官方网页登录，解锁收藏夹与 Hi-Res',
            coverUrl: hasBili && auth.biliAvatar ? auth.biliAvatar : undefined,
            badge: hasBili ? (auth.biliVip ? '大会员' : '已登录') : '未登录',
            tone: 'indigo',
            primaryAction: hasBili
              ? { label: syncingPlaylists ? '同步中…' : '同步收藏', action: 'syncBiliOnly', loading: syncingPlaylists }
              : { label: '扫码登录', action: 'qrLoginBili' },
            secondaryAction: hasBili
              ? { label: '退出', action: 'clearBiliAuth' }
              : { label: webLoginBusy === 'bilibili' ? '打开中…' : '网页登录', action: 'webLoginBili', disabled: Boolean(webLoginBusy) }
          });

          accSections.push({ title: '核心曲库与云歌单同步', blocks: coreBlocks });

          // Secondary 4 platforms via Official WebView Login
          var moreLoginRows = [
            {
              id: 'wl-qishui',
              title: '汽水音乐',
              subtitle: hasQishui ? '已保存抖音 / 汽水会话 · 支持分享链接高稳定直解' : '抖音 / 汽水官方登录（分享链接免登录即可直解）',
              badge: hasQishui ? '已登录' : '免登录可用',
              badgeTone: hasQishui ? 'success' : 'muted',
              action: 'webLoginQishui',
              actionLabel: webLoginBusy === 'qishui' ? '打开中…' : (hasQishui ? '重登' : '网页登录'),
              variant: hasQishui ? 'secondary' : 'primary',
              disabled: Boolean(webLoginBusy),
              secondaryAction: hasQishui ? { label: '清除', action: 'clearQishuiAuth' } : undefined
            },
            {
              id: 'wl-kuwo',
              title: '酷我音乐',
              subtitle: hasKuwo ? (auth.kuwoNickname || '已配置账号凭证') + ' · 支持无损通道' : '官方网页登录酷我账号 · 增强无损通道',
              badge: hasKuwo ? '已登录' : '免登录可用',
              badgeTone: hasKuwo ? 'success' : 'muted',
              action: 'webLoginKuwo',
              actionLabel: webLoginBusy === 'kuwo' ? '打开中…' : (hasKuwo ? '重登' : '网页登录'),
              variant: hasKuwo ? 'secondary' : 'primary',
              disabled: Boolean(webLoginBusy),
              secondaryAction: hasKuwo ? { label: '清除', action: 'clearKuwoAuth' } : undefined
            },
            {
              id: 'wl-migu',
              title: '咪咕音乐',
              subtitle: hasMigu ? '已保存会话凭证 · 增强版权曲库直连' : '官方网页登录咪咕账号 · 增强版权直连',
              badge: hasMigu ? '已登录' : '免登录可用',
              badgeTone: hasMigu ? 'success' : 'muted',
              action: 'webLoginMigu',
              actionLabel: webLoginBusy === 'migu' ? '打开中…' : (hasMigu ? '重登' : '网页登录'),
              variant: hasMigu ? 'secondary' : 'primary',
              disabled: Boolean(webLoginBusy),
              secondaryAction: hasMigu ? { label: '清除', action: 'clearMiguAuth' } : undefined
            },
            {
              id: 'wl-ytm',
              title: 'YouTube Music',
              subtitle: hasYt ? '已保存登录态 · 支持风控绕过与高码率提取' : '官方网页登录 music.youtube.com（需代理）',
              badge: hasYt ? '已登录' : '免登录可用',
              badgeTone: hasYt ? 'success' : 'muted',
              action: 'webLoginYt',
              actionLabel: webLoginBusy === 'ytm' ? '打开中…' : (hasYt ? '重登' : '网页登录'),
              variant: hasYt ? 'secondary' : 'primary',
              disabled: Boolean(webLoginBusy),
              secondaryAction: hasYt ? { label: '清除', action: 'clearYtAuth' } : undefined
            }
          ];
          accSections.push({ title: '更多平台官方网页登录', blocks: [{ type: 'action-list', items: moreLoginRows }] });

          // ONE collapsed collapsible for all manual Cookie / yt-bridge / tvbox settings (defaultOpen: false)
          var ytStatusText = ytBridgeProbe.status === 'ok'
            ? '在线 · ' + ytBridgeProbe.ms + 'ms'
            : ytBridgeProbe.status === 'fail'
              ? '不可达'
              : '未探测';
          accSections.push({
            blocks: [
              {
                type: 'collapsible',
                id: 'omniManualAdvFold',
                title: '手动 Cookie 与高级节点配置',
                badge: '高级 / 兜底',
                defaultOpen: false,
                blocks: [
                  {
                    type: 'text-input',
                    id: 'accNcm',
                    label: '网易云 MUSIC_U（支持粘贴完整 Cookie）',
                    value: auth.neteaseMusicU || '',
                    placeholder: '粘贴 MUSIC_U 值或完整 Cookie…',
                    submitLabel: '保存',
                    action: 'saveNcm',
                    clearable: true
                  },
                  {
                    type: 'text-input',
                    id: 'accQq',
                    label: 'QQ 音乐 Cookie（含 uin 与 qqmusic_key）',
                    value: auth.qqCookie || '',
                    placeholder: 'uin=...; qqmusic_key=...',
                    submitLabel: '保存',
                    action: 'saveQq',
                    clearable: true
                  },
                  {
                    type: 'text-input',
                    id: 'accBili',
                    label: 'B 站 SESSDATA（解锁 Hi-Res FLAC）',
                    value: auth.biliSessdata || '',
                    placeholder: '粘贴 SESSDATA…',
                    submitLabel: '保存',
                    action: 'saveBili',
                    clearable: true
                  },
                  {
                    type: 'text-input',
                    id: 'accKuwo',
                    label: '酷我凭证（格式 userid:sid）',
                    value: auth.kuwoCred || '',
                    placeholder: 'userid:sid',
                    submitLabel: '保存',
                    action: 'saveKuwo',
                    clearable: true
                  },
                  {
                    type: 'text-input',
                    id: 'accYtCookie',
                    label: 'YouTube Cookie（可选）',
                    value: auth.ytCookie || '',
                    placeholder: 'SAPISID=...; ...',
                    submitLabel: '保存',
                    action: 'saveYtCookie',
                    clearable: true
                  },
                  {
                    type: 'text-input',
                    id: 'accYtBridge',
                    label: 'YouTube 本地桥接 yt-bridge 地址（' + ytStatusText + '）',
                    value: auth.ytBridgeUrl || '',
                    placeholder: '默认 ' + DEFAULT_YT_BRIDGE,
                    submitLabel: '保存',
                    action: 'saveYtBridge',
                    clearable: true
                  },
                  {
                    type: 'text-input',
                    id: 'accYingxia',
                    label: '映匣配置地址（tvbox.json）',
                    value: auth.yingxiaTvboxUrl || DEFAULT_TVBOX_URL,
                    placeholder: DEFAULT_TVBOX_URL,
                    submitLabel: '保存',
                    action: 'saveYingxia',
                    clearable: true
                  },
                  {
                    type: 'button-row',
                    buttons: [
                      { id: 'probeYtBridgeBtn', label: probingYtBridge ? '探测中…' : '探测 yt-bridge (' + ytBridgeBase.replace(/^https?:\/\//, '') + ')', action: 'probeYtBridge', variant: 'secondary' },
                      { id: 'clearStreamCache', label: '清空音轨与封面缓存', action: 'clearCache', variant: 'secondary' }
                    ]
                  }
                ]
              }
            ]
          });

          return { displayMode: 'page', sections: accSections };
        }

        // ---- TAB 4: COMPACT SOURCE SETTINGS (Clean Single-Row Engine List, Zero Clutter) ----
        var ordered = orderedSources();
        var engineRows = [];
        for (var mi = 0; mi < ordered.length; mi += 1) {
          var src = ordered[mi];
          var on = isEnabled(src.id);
          var h = healthMap[src.id];
          var badgeText = on ? (mi === 0 ? '首选' : '已启用') : '已停用';
          var badgeTone = on ? (mi === 0 ? 'accent' : 'success') : 'muted';
          var subText = src.desc;
          if (h) {
            if (h.ok) {
              badgeText = (on ? '' : '停用 · ') + h.ms + 'ms';
              badgeTone = on ? (h.ms > 1800 ? 'warning' : 'success') : 'muted';
              subText = src.desc + ' · ' + h.detail;
            } else {
              badgeText = on ? '不可达' : '停用';
              badgeTone = 'warning';
              subText = src.desc + ' · ' + h.detail;
            }
          }
          var row = {
            id: 'mat-' + src.id,
            title: (mi + 1) + '. ' + src.fullName,
            subtitle: subText,
            badge: badgeText,
            badgeTone: badgeTone,
            action: 'toggleSource',
            payload: { id: src.id },
            actionLabel: on ? '停用' : '启用',
            variant: on ? 'secondary' : 'primary'
          };
          if (mi > 0) {
            row.secondaryAction = {
              label: mi === 1 ? '置顶' : '上移',
              action: mi === 1 ? 'moveTop' : 'moveUp',
              payload: { id: src.id }
            };
          }
          engineRows.push(row);
        }

        var priorityBlocks = [
          {
            type: 'button-row',
            buttons: [
              { id: 'omniRunHealth', label: checkingHealth ? '诊断中…' : '连通性诊断', action: 'runHealthCheck', variant: 'secondary' },
              { id: 'omniResetMatrix', label: '恢复默认顺序', action: 'resetMatrix', variant: 'secondary' }
            ]
          }
        ];
        if (healthSummaryText) {
          priorityBlocks.push({ type: 'notice', tone: 'info', text: healthSummaryText });
        }
        priorityBlocks.push({
          type: 'action-list',
          items: engineRows
        });

        var settingsSections = [
          tabSection,
          {
            title: '全局策略',
            blocks: [
              {
                type: 'toggle',
                id: 'togHostSearch',
                label: '接入弥音主搜索栏',
                sub: '在弥音全局搜索栏自动并入 Omni 多源检索结果',
                value: Boolean(prefs.enableHostSearch),
                action: 'toggleHostSearch'
              },
              {
                type: 'toggle',
                id: 'togHostResolver',
                label: '自动解灰换源',
                sub: '无版权或试听歌曲按下方顺序自动瀑布流换源出声',
                value: Boolean(prefs.enableHostResolver),
                action: 'toggleHostResolver'
              },
              {
                type: 'toggle',
                id: 'togLossless',
                label: '优先无损 FLAC',
                sub: '可用时优先拉取无损 FLAC，否则自动回落 320K / 标准',
                value: Boolean(prefs.preferLossless),
                action: 'toggleLossless'
              }
            ]
          },
          {
            title: '音源优先级（' + enabledCount + '/11 启用）',
            blocks: priorityBlocks
          },
          {
            title: 'Apple Music 榜单区服',
            blocks: [
              {
                type: 'filter-chips',
                items: APPLE_REGIONS.map(function (r) {
                  return { id: 'amreg-' + r.id, label: r.label, active: prefs.appleRegion === r.id, action: 'setAppleRegion', payload: { region: r.id } };
                })
              }
            ]
          }
        ];

        return { displayMode: 'page', sections: settingsSections };
      },

      async onAction(action, payload) {
        var p = payload || {};
        if (action === 'switchTab') {
          activeTab = String(p.value || 'discover');
          if (activeTab !== 'accounts') stopQrSession(true);
          ctx.ui.refreshPanel();
          return;
        }
        if (action === 'refreshDiscover') {
          await hydrateAllChartCovers(true);
          return;
        }
        if (action === 'syncAllPlaylists') {
          await syncAllLoggedPlaylists(true);
          return;
        }
        if (action === 'syncNcmOnly') {
          syncingPlaylists = true;
          ctx.ui.refreshPanel();
          try {
            await syncNeteaseProfileAndPlaylists();
            ctx.ui.toast('已同步 ' + userPlaylists.netease.length + ' 个网易云歌单');
          } finally {
            syncingPlaylists = false;
            ctx.ui.refreshPanel();
          }
          return;
        }
        if (action === 'syncQqOnly') {
          syncingPlaylists = true;
          ctx.ui.refreshPanel();
          try {
            await syncQqProfileAndPlaylists();
            ctx.ui.toast('已同步 ' + userPlaylists.qq.length + ' 个 QQ 音乐歌单');
          } finally {
            syncingPlaylists = false;
            ctx.ui.refreshPanel();
          }
          return;
        }
        if (action === 'syncBiliOnly') {
          syncingPlaylists = true;
          ctx.ui.refreshPanel();
          try {
            await syncBiliProfileAndFavorites();
            ctx.ui.toast('已同步 ' + userPlaylists.bilibili.length + ' 个 B 站收藏夹');
          } finally {
            syncingPlaylists = false;
            ctx.ui.refreshPanel();
          }
          return;
        }
        if (action === 'closeCollection') {
          collectionOpen = false;
          ctx.ui.refreshPanel();
          return;
        }
        if (action === 'setFilter') {
          sourceFilter = String(p.value || 'all');
          if (searchQuery) {
            searching = true;
            ctx.ui.refreshPanel();
            try {
              var fres = await aggregatedSearch(searchQuery, sourceFilter, 12);
              searchResults = fres.songs;
              if (sourceFilter === 'all') searchCounts = fres.counts;
              else searchCounts[sourceFilter] = fres.songs.length;
              var parts = [];
              var cks = Object.keys(fres.counts);
              for (var ci = 0; ci < cks.length; ci += 1) {
                if (fres.counts[cks[ci]] > 0) parts.push((SOURCE_MAP[cks[ci]] ? SOURCE_MAP[cks[ci]].label : cks[ci]) + ' ' + fres.counts[cks[ci]]);
              }
              searchStatsText = parts.length ? parts.join(' · ') : '当前筛选源未命中结果';
            } finally {
              searching = false;
              ctx.ui.refreshPanel();
            }
          } else {
            ctx.ui.refreshPanel();
          }
          return;
        }
        if (action === 'runSearch') {
          searchQuery = String(p.value || '').trim();
          if (!searchQuery) return;
          searching = true;
          searchStatsText = '';
          ctx.ui.refreshPanel();
          try {
            var res = await aggregatedSearch(searchQuery, sourceFilter, 12);
            searchResults = res.songs;
            searchCounts = res.counts || {};
            var ps = [];
            var ks = Object.keys(searchCounts);
            for (var i = 0; i < ks.length; i += 1) {
              if (searchCounts[ks[i]] > 0) ps.push((SOURCE_MAP[ks[i]] ? SOURCE_MAP[ks[i]].label : ks[i]) + ' ' + searchCounts[ks[i]]);
            }
            searchStatsText = ps.length ? ps.join(' · ') : '未搜到匹配曲目，可检查网络或前往「音源设置」启用更多音源';
          } catch (e) {
            ctx.ui.toast('搜索异常：' + ((e && e.message) || '请重试'));
          } finally {
            searching = false;
            ctx.ui.refreshPanel();
          }
          return;
        }
        if (action === 'clearSearch') {
          searchQuery = '';
          searchResults = [];
          searchCounts = {};
          searchStatsText = '';
          ctx.ui.refreshPanel();
          return;
        }
        if (action === 'playSearchAt' && typeof p.index === 'number') {
          await ctx.player.playTracks(searchResults, p.index);
          return;
        }
        if (action === 'playSearchAll') {
          if (searchResults.length) await ctx.player.playTracks(searchResults, 0);
          return;
        }
        if (action === 'saveSearchLocal') {
          await saveListToLocalPlaylist('全源搜索 · ' + (searchQuery || '精选'), searchResults);
          return;
        }
        if (action === 'parseLink') {
          linkInput = String(p.value || '').trim();
          await parseUniversalLink(linkInput);
          return;
        }
        if (action === 'openChart' && p.chartId) {
          var chart = chartCards.find(function (c) { return c.id === p.chartId; });
          if (!chart) return;
          openCollectionView({
            chartId: chart.id,
            title: chart.label,
            coverUrl: chart.coverUrl || '',
            badge: chart.badge || '跨平台热榜',
            tone: chart.tone || 'indigo',
            tracks: []
          });
          loadingChart = true;
          ctx.ui.refreshPanel();
          try {
            var loaded = await loadChartById(chart.id);
            collectionTracks = loaded.tracks || [];
            if (loaded.coverUrl) collectionCoverUrl = loaded.coverUrl;
          } catch (e) {
            ctx.ui.toast('加载榜单失败：' + ((e && e.message) || '请检查网络或代理'));
          } finally {
            loadingChart = false;
            ctx.ui.refreshPanel();
          }
          return;
        }
        if (action === 'openUserPlaylist' && p.platform && p.id) {
          openCollectionView({
            title: p.name || '我的云歌单',
            coverUrl: p.coverUrl || '',
            badge: p.platform === 'netease' ? '网易云歌单' : p.platform === 'qq' ? 'QQ 歌单' : 'B站收藏夹',
            tone: p.platform === 'netease' ? 'rose' : p.platform === 'qq' ? 'emerald' : 'indigo',
            tracks: []
          });
          loadingChart = true;
          ctx.ui.refreshPanel();
          try {
            var plData = await loadUserPlaylistTracks(String(p.platform), String(p.id), Number(p.tid || 0), Number(p.dirId || 0));
            collectionTitle = plData.title || collectionTitle;
            if (plData.coverUrl) collectionCoverUrl = plData.coverUrl;
            collectionTracks = plData.tracks || [];
          } catch (e) {
            ctx.ui.toast('读取云歌单失败：' + ((e && e.message) || '请检查登录态或网络'));
          } finally {
            loadingChart = false;
            ctx.ui.refreshPanel();
          }
          return;
        }
        if (action === 'playColAt' && typeof p.index === 'number') {
          await ctx.player.playTracks(collectionTracks, p.index);
          return;
        }
        if (action === 'playColAll') {
          if (collectionTracks.length) await ctx.player.playTracks(collectionTracks, 0);
          return;
        }
        if (action === 'saveColLocal') {
          await saveListToLocalPlaylist(collectionTitle || '跨平台热榜', collectionTracks);
          return;
        }
        if (action === 'runHealthCheck') {
          await runAllHealthChecks();
          return;
        }
        if (action === 'toggleHostSearch') {
          prefs.enableHostSearch = !prefs.enableHostSearch;
          await savePrefs();
          ctx.ui.refreshPanel();
          return;
        }
        if (action === 'toggleHostResolver') {
          prefs.enableHostResolver = !prefs.enableHostResolver;
          await savePrefs();
          ctx.ui.refreshPanel();
          return;
        }
        if (action === 'toggleLossless') {
          prefs.preferLossless = !prefs.preferLossless;
          await savePrefs();
          ctx.ui.refreshPanel();
          return;
        }
        if (action === 'setAppleRegion' && p.region) {
          prefs.appleRegion = String(p.region);
          await savePrefs();
          ctx.ui.toast('Apple Music 区服已切至 ' + prefs.appleRegion.toUpperCase());
          ctx.ui.refreshPanel();
          fetchAppleTop50(5).then(function (tracks) {
            if (tracks && tracks[0] && tracks[0].coverUrl) {
              updateChartCard('apple_top', {
                coverUrl: tracks[0].coverUrl,
                sub: prefs.appleRegion.toUpperCase() + ' · #1 ' + String(tracks[0].title || '').slice(0, 12)
              });
              saveCoversCache().catch(function () {});
              ctx.ui.refreshPanel();
            }
          }).catch(function () {});
          return;
        }
        if (action === 'toggleSource' && p.id && SOURCE_MAP[p.id]) {
          prefs.enabled[p.id] = !prefs.enabled[p.id];
          await savePrefs();
          ctx.ui.refreshPanel();
          return;
        }
        if (action === 'moveUp' && p.id) {
          var idx = prefs.order.indexOf(p.id);
          if (idx > 0) {
            var tmp = prefs.order[idx - 1];
            prefs.order[idx - 1] = prefs.order[idx];
            prefs.order[idx] = tmp;
            await savePrefs();
            ctx.ui.refreshPanel();
          }
          return;
        }
        if (action === 'moveTop' && p.id) {
          var tIdx = prefs.order.indexOf(p.id);
          if (tIdx > 0) {
            prefs.order.splice(tIdx, 1);
            prefs.order.unshift(p.id);
            await savePrefs();
            ctx.ui.haptic('selection');
            ctx.ui.refreshPanel();
          }
          return;
        }
        if (action === 'resetMatrix') {
          prefs.order = DEFAULT_ORDER.slice();
          prefs.enabled = Object.assign({}, DEFAULT_ENABLED);
          healthMap = {};
          healthSummaryText = '';
          await savePrefs();
          ctx.ui.toast('已恢复默认 11 音源排序与启用状态');
          ctx.ui.refreshPanel();
          return;
        }

        // ---- Login Actions ----
        if (action === 'qrLoginNetease') { await startNeteaseQrLogin(); return; }
        if (action === 'qrLoginBili') { await startBiliQrLogin(); return; }
        if (action === 'qrLoginQq') { await startQqQrLogin(); return; }
        if (action === 'qrLoginQqWx') { await startQqWxQrLogin(); return; }
        if (action === 'cancelQr') { stopQrSession(true); ctx.ui.refreshPanel(); return; }
        if (action === 'webLoginNetease') { await startNeteaseWebLogin(); return; }
        if (action === 'webLoginQq') { await startQqWebLogin(); return; }
        if (action === 'webLoginBili') { await startBiliWebLogin(); return; }
        if (action === 'webLoginQishui') { await startQishuiWebLogin(); return; }
        if (action === 'webLoginKuwo') { await startKuwoWebLogin(); return; }
        if (action === 'webLoginMigu') { await startMiguWebLogin(); return; }
        if (action === 'webLoginYt') { await startYoutubeWebLogin(); return; }

        if (action === 'clearNcmAuth') {
          auth.neteaseMusicU = ''; auth.neteaseUid = ''; auth.neteaseNickname = ''; auth.neteaseAvatar = ''; auth.neteaseVip = false;
          userPlaylists.netease = [];
          streamCache = {};
          wsFeedCache = {};
          await saveAuth(); await saveUserPlaylists();
          ctx.ui.toast('已退出网易云音乐登录');
          ctx.ui.refreshPanel();
          return;
        }
        if (action === 'clearQqAuth') {
          auth.qqCookie = ''; auth.qqUin = ''; auth.qqKey = ''; auth.qqEncryptUin = ''; auth.qqLoginType = 0; auth.qqNickname = ''; auth.qqAvatar = ''; auth.qqVipLabel = '';
          userPlaylists.qq = [];
          streamCache = {};
          wsFeedCache = {};
          await saveAuth(); await saveUserPlaylists();
          ctx.ui.toast('已退出 QQ 音乐登录');
          ctx.ui.refreshPanel();
          return;
        }
        if (action === 'clearBiliAuth') {
          auth.biliSessdata = ''; auth.biliMid = ''; auth.biliNickname = ''; auth.biliAvatar = ''; auth.biliVip = false;
          userPlaylists.bilibili = [];
          streamCache = {};
          wsFeedCache = {};
          await saveAuth(); await saveUserPlaylists();
          ctx.ui.toast('已退出 B 站登录');
          ctx.ui.refreshPanel();
          return;
        }
        if (action === 'clearQishuiAuth') {
          auth.qishuiCookie = ''; auth.qishuiNickname = '';
          await saveAuth();
          ctx.ui.toast('已清除汽水音乐凭证');
          ctx.ui.refreshPanel();
          return;
        }
        if (action === 'clearKuwoAuth') {
          auth.kuwoCred = ''; auth.kuwoCookie = ''; auth.kuwoNickname = '';
          streamCache = {};
          await saveAuth();
          ctx.ui.toast('已清除酷我音乐凭证');
          ctx.ui.refreshPanel();
          return;
        }
        if (action === 'clearMiguAuth') {
          auth.miguCookie = ''; auth.miguNickname = '';
          streamCache = {};
          await saveAuth();
          ctx.ui.toast('已清除咪咕音乐凭证');
          ctx.ui.refreshPanel();
          return;
        }
        if (action === 'clearYtAuth') {
          auth.ytCookie = ''; auth.ytLoggedIn = false;
          streamCache = {};
          await saveAuth();
          ctx.ui.toast('已清除 YouTube 登录态');
          ctx.ui.refreshPanel();
          return;
        }

        // ---- Manual / Advanced Settings Actions ----
        if (action === 'probeYtBridge') { await probeYtBridgeHealth(); return; }
        if (action === 'saveNcm') {
          auth.neteaseMusicU = String(p.value || '').trim();
          auth.neteaseNickname = ''; auth.neteaseVip = false;
          await saveAuth();
          streamCache = {};
          await syncNeteaseProfileAndPlaylists();
          ctx.ui.toast('已保存网易云凭证');
          ctx.ui.refreshPanel();
          return;
        }
        if (action === 'saveQq') {
          auth.qqCookie = String(p.value || '').trim();
          auth.qqUin = ''; auth.qqKey = ''; auth.qqEncryptUin = '';
          await saveAuth();
          streamCache = {};
          await syncQqProfileAndPlaylists();
          ctx.ui.toast('已保存 QQ 音乐 Cookie');
          ctx.ui.refreshPanel();
          return;
        }
        if (action === 'saveBili') {
          auth.biliSessdata = extractBiliSessdata(p.value || '') || String(p.value || '').trim();
          await saveAuth();
          streamCache = {};
          await syncBiliProfileAndFavorites();
          ctx.ui.toast('已保存 B 站 SESSDATA');
          ctx.ui.refreshPanel();
          return;
        }
        if (action === 'saveKuwo') {
          auth.kuwoCred = String(p.value || '').trim();
          await saveAuth();
          streamCache = {};
          ctx.ui.toast('已保存酷我凭证');
          ctx.ui.refreshPanel();
          return;
        }
        if (action === 'saveYtCookie') {
          auth.ytCookie = String(p.value || '').trim();
          auth.ytLoggedIn = Boolean(auth.ytCookie);
          await saveAuth();
          streamCache = {};
          ctx.ui.toast('已保存 YouTube Cookie');
          ctx.ui.refreshPanel();
          return;
        }
        if (action === 'saveYtBridge') {
          auth.ytBridgeUrl = String(p.value || '').trim();
          ytBridgeProbe = { status: 'idle', ms: 0, detail: '' };
          await saveAuth();
          streamCache = {};
          ctx.ui.toast('已保存 yt-bridge 地址');
          ctx.ui.refreshPanel();
          return;
        }
        if (action === 'saveYingxia') {
          auth.yingxiaTvboxUrl = String(p.value || '').trim() || DEFAULT_TVBOX_URL;
          yingxiaBundle = null;
          await saveAuth();
          ctx.ui.toast('已保存映匣配置地址');
          ctx.ui.refreshPanel();
          return;
        }
        if (action === 'clearCache') {
          streamCache = {};
          yingxiaBundle = null;
          wsFeedCache = {};
          await ctx.storage.remove(STORAGE_COVERS);
          ctx.ui.toast('已清空音轨解析与封面缓存');
          ctx.ui.refreshPanel();
        }
      }
    });
  }
});
