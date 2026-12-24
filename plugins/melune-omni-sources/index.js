// melune-omni-sources v1.0.0 (melune-ext/v1, strict ES2019)
// Unified 11-platform local offline music source & fallback engine for MELUNE.
// Strictly ES2019 (zero optional chaining, zero nullish coalescing, zero Unicode property escapes).

module.exports = defineMelunePlugin({
  async setup(ctx) {
    var PLUGIN_ID = 'melune-omni-sources';
    var STORAGE_PREFS = 'omni.prefs.v1';
    var STORAGE_AUTH = 'omni.auth.v1';
    var STORAGE_DEV = 'omni.dev.v1';

    var DESKTOP_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36';
    var MOBILE_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.2 Mobile/15E148 Safari/604.1';
    var NCM_PC_UA = 'Mozilla/5.0 (Windows NT 10.0; WOW64) AppleWebKit/537.36 (KHTML, like Gecko) Safari/537.36 Chrome/91.0.4472.164 NeteaseMusicDesktop/3.0.18.203152';
    var BILI_REFERER = 'https://www.bilibili.com/';
    var EAPI_KEY = 'e82ckenh8dichen8';
    var DEFAULT_TVBOX_URL = 'https://bright-harbor.pages.dev/v1/tvbox.json';
    var DEFAULT_YT_BRIDGE = 'http://127.0.0.1:19876';

    var SOURCE_CATALOG = [
      { id: 'netease', label: '网易云', fullName: '网易云音乐', badge: '网易', searchable: true, playable: true, defaultOn: true },
      { id: 'qq', label: 'QQ音乐', fullName: 'QQ 音乐', badge: 'QQ', searchable: true, playable: true, defaultOn: true },
      { id: 'bodian', label: '波点', fullName: '波点音乐', badge: '波点', searchable: true, playable: true, defaultOn: true },
      { id: 'migu', label: '咪咕', fullName: '咪咕音乐', badge: '咪咕', searchable: true, playable: true, defaultOn: true },
      { id: 'kuwo', label: '酷我', fullName: '酷我音乐', badge: '酷我', searchable: true, playable: true, defaultOn: true },
      { id: 'yingxia', label: '映匣', fullName: '映匣多通道解灰', badge: '映匣', searchable: false, playable: true, defaultOn: true },
      { id: 'bilibili', label: 'B站音频', fullName: 'Bilibili 音频', badge: 'B站', searchable: true, playable: true, defaultOn: true },
      { id: 'ytm', label: 'YouTube', fullName: 'YouTube Music', badge: 'YT', searchable: true, playable: true, defaultOn: false },
      { id: 'apple', label: 'Apple', fullName: 'Apple Music 目录', badge: 'AM', searchable: true, playable: false, defaultOn: false },
      { id: 'qishui', label: '汽水', fullName: '汽水音乐分享', badge: '汽水', searchable: false, playable: false, defaultOn: true },
      { id: 'spotify', label: 'Spotify', fullName: 'Spotify 公开歌单', badge: 'SP', searchable: false, playable: false, defaultOn: true }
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

    var CURATED_CHARTS = [
      { id: 'ncm_19723756', platform: 'netease', targetId: '19723756', label: '网易飙升榜' },
      { id: 'ncm_3778678', platform: 'netease', targetId: '3778678', label: '网易热歌榜' },
      { id: 'qq_26', platform: 'qq', targetId: '26', label: 'QQ 热歌榜' },
      { id: 'qq_60', platform: 'qq', targetId: '60', label: '抖音热歌榜' },
      { id: 'bili_rank', platform: 'bilibili', targetId: '3', label: 'B站音乐总榜' },
      { id: 'apple_top', platform: 'apple', targetId: 'top50', label: 'Apple Top 50' }
    ];

    var HOT_KEYWORDS = ['周杰伦', '王菲', '陈奕迅', '林俊杰', '邓紫棋', 'YOASOBI', 'Taylor Swift', '粤语经典'];

    var MIXIN_KEY_ENC_TAB = [
      46, 47, 18, 2, 53, 8, 23, 32, 15, 50, 10, 31, 58, 3, 45, 35,
      27, 43, 5, 49, 33, 9, 42, 19, 29, 28, 14, 39, 12, 38, 41, 13,
      37, 48, 7, 16, 24, 55, 40, 61, 26, 17, 0, 1, 60, 51, 30, 4,
      22, 25, 54, 21, 56, 59, 6, 63, 57, 62, 11, 36, 20, 34, 44, 52
    ];

    var VER_RE = /(live|remaster|remastered|deluxe|acoustic|instrumental|karaoke|demo|remix|dj|伴奏|纯音乐|现场|重制|混音|翻唱)/i;

    function randHex(len, upper) {
      var chars = upper ? '0123456789ABCDEF' : '0123456789abcdef';
      var out = '';
      for (var i = 0; i < len; i += 1) {
        out += chars.charAt(Math.floor(Math.random() * 16));
      }
      return out;
    }

    function normalizeHttps(u) {
      var s = String(u || '').trim();
      if (!s) return '';
      if (s.indexOf('//') === 0) return 'https:' + s;
      return s.replace(/^http:\/\//i, 'https://');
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
    // Ensure all 11 sources exist in order
    for (var oi = 0; oi < DEFAULT_ORDER.length; oi += 1) {
      if (prefs.order.indexOf(DEFAULT_ORDER[oi]) === -1) prefs.order.push(DEFAULT_ORDER[oi]);
    }

    var auth = await ctx.storage.get(STORAGE_AUTH, {
      neteaseMusicU: '',
      qqCookie: '',
      biliSessdata: '',
      kuwoCred: '',
      ytBridgeUrl: '',
      ytCookie: '',
      yingxiaTvboxUrl: DEFAULT_TVBOX_URL,
      yingxiaHywKey: ''
    });

    async function savePrefs() { await ctx.storage.set(STORAGE_PREFS, prefs); }
    async function saveAuth() { await ctx.storage.set(STORAGE_AUTH, auth); }

    // Panel UI State
    var activeTab = 'search'; // 'search' | 'discover' | 'matrix' | 'accounts'
    var searchQuery = '';
    var sourceFilter = 'all';
    var searching = false;
    var searchResults = [];
    var searchStatsText = '';

    var linkInput = '';
    var parsingLink = false;
    var activeChartId = '';
    var loadingChart = false;
    var collectionTitle = '';
    var collectionTracks = [];

    // Runtime Caches
    var buvidState = { b3: '', b4: '', at: 0 };
    var wbiState = { mixinKey: '', at: 0 };
    var yingxiaBundle = null;
    var streamCache = {};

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
    function extractMusicU(raw) {
      var s = String(raw || '').trim();
      if (!s) return '';
      var m = /MUSIC_U=([^;\s\r\n,]+)/i.exec(s);
      if (m && m[1]) return m[1].trim();
      if (s.indexOf('=') === -1 && s.length >= 16) return s;
      return '';
    }

    async function eapiPost(apiPath, payload) {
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
        timeoutMs: 9000
      });
      var json = null;
      try { json = res && res.body ? JSON.parse(res.body) : null; } catch (e) { json = null; }
      return json;
    }

    async function searchNetease(q, limit) {
      var json = await eapiPost('/api/cloudsearch/pc', { s: q, type: 1, limit: limit || 12, offset: 0 });
      var list = (json && json.result && Array.isArray(json.result.songs) && json.result.songs) || [];
      return list.map(function (raw) {
        var ar = Array.isArray(raw.ar) ? raw.ar.map(function (a) { return a && a.name; }).filter(Boolean).join(' / ') : '';
        return makeOmniTrack('netease', String(raw.id), {
          title: raw.name,
          artist: ar || '未知歌手',
          album: (raw.al && raw.al.name) || '',
          coverUrl: (raw.al && raw.al.picUrl) || '',
          duration: Math.round(Number(raw.dt || 0) / 1000)
        });
      });
    }

    async function resolveNetease(ncmId, quality) {
      var levels = (prefs.preferLossless && (quality === 'flac' || quality === 'high'))
        ? ['lossless', 'exhigh', 'standard']
        : quality === '128'
          ? ['standard']
          : ['exhigh', 'standard'];
      for (var i = 0; i < levels.length; i += 1) {
        try {
          var json = await eapiPost('/api/song/enhance/player/url/v1', {
            ids: JSON.stringify([Number(ncmId)]),
            level: levels[i],
            encodeType: 'flac'
          });
          var item = json && Array.isArray(json.data) ? json.data[0] : null;
          var rawUrl = String((item && item.url) || '').trim();
          if (rawUrl && /^https?:\/\//i.test(rawUrl)) {
            if (item && item.freeTrialInfo && !extractMusicU(auth.neteaseMusicU)) continue;
            var cleanUrl = normalizeHttps(rawUrl).replace(/^https:\/\/m([78])\.music\.126\.net\//i, 'https://m$101.music.126.net/');
            var q = levels[i] === 'lossless' || /\.flac/i.test(cleanUrl) ? 'flac' : levels[i] === 'exhigh' ? '320' : '128';
            return { url: cleanUrl, quality: q, sourceTag: '全源 · 网易云 ' + (q === 'flac' ? 'FLAC' : q + 'k') };
          }
        } catch (e) {}
      }
      return null;
    }

    async function fetchNeteasePlaylist(playlistId) {
      var json = await eapiPost('/api/v6/playlist/detail', { id: Number(playlistId), n: 80, s: 0 });
      var pl = json && json.playlist;
      var rawTracks = (pl && Array.isArray(pl.tracks) && pl.tracks) || [];
      return {
        title: (pl && pl.name) || '网易云歌单',
        tracks: rawTracks.slice(0, 80).map(function (raw) {
          var ar = Array.isArray(raw.ar) ? raw.ar.map(function (a) { return a && a.name; }).filter(Boolean).join(' / ') : '';
          return makeOmniTrack('netease', String(raw.id), {
            title: raw.name,
            artist: ar || '未知歌手',
            album: (raw.al && raw.al.name) || '',
            coverUrl: (raw.al && raw.al.picUrl) || '',
            duration: Math.round(Number(raw.dt || 0) / 1000)
          });
        })
      };
    }

    // ==================== 2. QQ MUSIC ENGINE ====================
    function parseQqCreds() {
      var raw = String(auth.qqCookie || '').trim();
      var uinM = /(?:^|[;\s])(?:qqmusic_)?uin=o?(\d+)/i.exec(raw);
      var keyM = /(?:^|[;\s])(?:qqmusic_key|qm_keyst)=([^;\s]+)/i.exec(raw);
      return { uin: uinM ? uinM[1] : '', key: keyM ? keyM[1] : '', raw: raw };
    }

    async function musicuPost(bodyObj) {
      var cred = parseQqCreds();
      var headers = { 'Content-Type': 'application/json', Referer: 'https://y.qq.com/', 'User-Agent': DESKTOP_UA };
      if (cred.raw) headers.Cookie = cred.raw;
      var res = await ctx.http.request({
        method: 'POST',
        url: 'https://u.y.qq.com/cgi-bin/musicu.fcg',
        headers: headers,
        body: JSON.stringify(bodyObj),
        timeoutMs: 9000
      });
      try { return res && res.body ? JSON.parse(res.body) : null; } catch (e) { return null; }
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
      return list.map(function (s) {
        var mid = String(s.mid || '').trim();
        var mediaMid = String((s.file && s.file.media_mid) || mid);
        var albumMid = String((s.album && s.album.mid) || '');
        var singers = Array.isArray(s.singer) ? s.singer.map(function (a) { return a && a.name; }).filter(Boolean).join(' / ') : '';
        return makeOmniTrack('qq', mid, {
          title: s.title || s.name,
          artist: singers || '未知歌手',
          album: (s.album && s.album.name) || '',
          coverUrl: albumMid ? 'https://y.qq.com/music/photo_new/T002R300x300M000' + albumMid + '.jpg' : '',
          duration: Number(s.interval || 0),
          extra: { qqMid: mid, mediaMid: mediaMid }
        });
      }).filter(function (t) { return Boolean(t.extra.qqMid); });
    }

    async function resolveQq(qqMid, mediaMid, quality) {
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
          var json = await musicuPost({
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
          });
          var data = json && json.req_0 && json.req_0.data;
          var info = data && Array.isArray(data.midurlinfo) ? data.midurlinfo[0] : null;
          var purl = String((info && info.purl) || '').trim();
          if (purl) {
            var sip = (data && Array.isArray(data.sip) && data.sip[0] && /^https?:\/\//i.test(data.sip[0]))
              ? normalizeHttps(data.sip[0])
              : cdnHosts[0];
            var fullUrl = /^https?:\/\//i.test(purl) ? normalizeHttps(purl) : sip + purl;
            return { url: fullUrl, quality: tiers[i].q, sourceTag: '全源 · QQ ' + (tiers[i].q === 'flac' ? 'FLAC' : tiers[i].q + 'k') };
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
      var list = (json && json.detail && json.detail.data && json.detail.data.songInfoList) || [];
      return list.map(function (s) {
        var mid = String(s.mid || '').trim();
        var albumMid = String((s.album && s.album.mid) || '');
        var singers = Array.isArray(s.singer) ? s.singer.map(function (a) { return a && a.name; }).filter(Boolean).join(' / ') : '';
        return makeOmniTrack('qq', mid, {
          title: s.title || s.name,
          artist: singers || '未知歌手',
          album: (s.album && s.album.name) || '',
          coverUrl: albumMid ? 'https://y.qq.com/music/photo_new/T002R300x300M000' + albumMid + '.jpg' : '',
          duration: Number(s.interval || 0),
          extra: { qqMid: mid, mediaMid: String((s.file && s.file.media_mid) || mid) }
        });
      });
    }

    async function fetchQqPlaylist(disstid) {
      var json = await musicuPost({
        diss: {
          module: 'music.srfDissInfo.DissInfo',
          method: 'CgiGetDiss',
          param: { disstid: Number(disstid), dirid: 0, tag: 1, song_begin: 0, song_num: 80, userinfo: 1, orderlist: 1 }
        }
      });
      var d = json && json.diss && json.diss.data;
      var list = (d && Array.isArray(d.songlist) && d.songlist) || [];
      return {
        title: (d && d.dirinfo && d.dirinfo.title) || 'QQ 音乐歌单',
        tracks: list.map(function (s) {
          var mid = String(s.mid || s.songmid || '').trim();
          var albumMid = String((s.album && s.album.mid) || s.albummid || '');
          var singers = Array.isArray(s.singer) ? s.singer.map(function (a) { return a && a.name; }).filter(Boolean).join(' / ') : '';
          return makeOmniTrack('qq', mid, {
            title: s.title || s.name || s.songname,
            artist: singers || '未知歌手',
            album: (s.album && s.album.name) || s.albumname || '',
            coverUrl: albumMid ? 'https://y.qq.com/music/photo_new/T002R300x300M000' + albumMid + '.jpg' : '',
            duration: Number(s.interval || 0),
            extra: { qqMid: mid, mediaMid: String((s.file && s.file.media_mid) || mid) }
          });
        })
      };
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

    async function callBodian(path, pairs) {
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
        timeoutMs: 8500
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
            return { url: url, quality: q, sourceTag: '全源 · 波点 ' + (q === 'flac' ? 'FLAC' : q + 'k') };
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
      var res = await ctx.http.request({ url: url, method: 'GET', headers: { Referer: 'https://music.migu.cn/', 'User-Agent': DESKTOP_UA }, timeoutMs: 8500 });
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
      for (var i = 0; i < flags.length; i += 1) {
        try {
          var qStr = 'toneFlag=' + flags[i].f + '&netType=00&userId=&ua=Android_migu&version=5.0.1&channel=0&copyrightId=' +
            encodeURIComponent(copyrightId || '') + '&contentId=' + encodeURIComponent(contentId || '') + '&resourceType=2';
          var u = 'https://app.c.nf.migu.cn/MIGUM2.0/v1.0/content/sub/listenSong.do?' + qStr;
          var res = await ctx.http.request({ url: u, method: 'GET', headers: { 'User-Agent': 'Android_migu', Referer: 'https://music.migu.cn/' }, timeoutMs: 8500 });
          var loc = (res && res.headers && (res.headers.location || res.headers.Location)) || '';
          if (loc && /^https?:\/\//i.test(loc)) {
            return { url: normalizeHttps(loc), quality: flags[i].q, sourceTag: '全源 · 咪咕 ' + (flags[i].q === 'flac' ? 'FLAC' : flags[i].q + 'k') };
          }
          if (res && res.url && res.url !== u && /\.(mp3|flac|m4a|aac)/i.test(res.url)) {
            return { url: normalizeHttps(res.url), quality: flags[i].q, sourceTag: '全源 · 咪咕 ' + flags[i].q };
          }
        } catch (e) {}
      }
      if (copyrightId) {
        try {
          var h5 = await ctx.http.request({
            url: 'https://c.musicapp.migu.cn/MIGUM2.0/v1.0/content/resourceinfo.do?copyrightId=' + encodeURIComponent(copyrightId) + '&resourceType=2',
            method: 'GET', headers: { Referer: 'https://music.migu.cn/', 'User-Agent': 'Android_migu' }, timeoutMs: 8000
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
                return { url: normalizeHttps(cleanUrl), quality: isFlac ? 'flac' : '320', sourceTag: isFlac ? '全源 · 咪咕 FLAC' : '全源 · 咪咕直链' };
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
            hdr.Cookie = 'userid=' + uid + '; sid=' + sid;
          }
          var res = await ctx.http.request({ url: 'https://antiserver.kuwo.cn/anti.s?' + qStr, method: 'GET', headers: hdr, timeoutMs: 8500 });
          var txt = String((res && res.body) || '').trim();
          if (/^https?:\/\/\S+/.test(txt)) {
            var u = normalizeHttps(txt);
            var isFlac = /\.flac(\?|$)/i.test(u);
            return { url: u, quality: isFlac ? 'flac' : ladder[i].q, sourceTag: '全源 · 酷我 ' + (isFlac ? 'FLAC' : ladder[i].q + 'k') };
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
        if (mu && /^https?:\/\//i.test(mu)) return { url: mu, quality: quality === '128' ? '128' : '320', sourceTag: '全源 · 酷我直链' };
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

    async function resolveViaYingxia(platform, trackId, quality) {
      var bundle = await loadYingxiaBundle().catch(function () { return null; });
      if (!bundle) return null;
      var q = quality === '128' ? 'standard' : quality === '320' ? 'high' : 'lossless';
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
            var isFlac = /\.flac(\?|$)/i.test(result.url);
            return { url: normalizeHttps(result.url), quality: isFlac ? 'flac' : '320', sourceTag: '全源 · 映匣(' + ch + ')' };
          }
        } finally {
          if (typeof globalThis !== 'undefined') globalThis.req = prevReq;
        }
      }
      return null;
    }

    // ==================== 7. BILIBILI AUDIO ENGINE ====================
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

    function parseBiliDur(val) {
      if (typeof val === 'number') return Math.round(val);
      var parts = String(val || '').split(':').map(function (n) { return Number(n) || 0; });
      if (parts.length === 2) return parts[0] * 60 + parts[1];
      if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
      return 0;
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
          duration: parseBiliDur(it.duration),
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
        if (fu && /^https?:\/\//i.test(fu)) return { url: fu, headers: playHeaders, quality: 'flac', sourceTag: '全源 · B站 Hi-Res FLAC' };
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
      return { url: bestUrl, headers: playHeaders, quality: q, sourceTag: '全源 · B站 DASH AAC' };
    }

    // ==================== 8. YOUTUBE MUSIC ENGINE ====================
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
      var item = node.musicResponsiveListItemRenderer || node.playlistVideoRenderer;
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
          var cols = Array.isArray(item.flexColumns) ? item.flexColumns : [];
          var t0 = cols[0] && cols[0].musicResponsiveListItemFlexColumnRenderer && runsText(cols[0].musicResponsiveListItemFlexColumnRenderer.text);
          var t1 = cols[1] && cols[1].musicResponsiveListItemFlexColumnRenderer && runsText(cols[1].musicResponsiveListItemFlexColumnRenderer.text);
          var title = t0 || runsText(item.title) || 'YouTube Track';
          var artistParts = String(t1 || runsText(item.shortBylineText) || '').split('•').map(function (x) { return x.trim(); }).filter(Boolean);
          var artist = artistParts[0] === 'Song' || artistParts[0] === '歌曲' || artistParts[0] === 'Video' ? (artistParts[1] || 'YouTube') : (artistParts[0] || 'YouTube');
          out.push(makeOmniTrack('ytm', vid, {
            title: title,
            artist: artist,
            album: 'YouTube Music',
            coverUrl: 'https://i.ytimg.com/vi/' + encodeURIComponent(vid) + '/hqdefault.jpg',
            duration: 0,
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

    async function searchYtm(q, limit) {
      var res = await ctx.http.postJson(
        'https://music.youtube.com/youtubei/v1/search?prettyPrint=false',
        { context: { client: { clientName: 'WEB_REMIX', clientVersion: '1.20260708.01.00', hl: 'zh-CN', gl: 'US' } }, query: q, params: 'EgWKAQIIAWoMEA4QChADEAQQCRAF' },
        { 'User-Agent': DESKTOP_UA, Origin: 'https://music.youtube.com', Referer: 'https://music.youtube.com/', 'X-YouTube-Client-Name': '67' },
        9000
      ).catch(function () { return null; });
      if (!res || !res.json) return [];
      var out = [];
      collectYtmTracks(res.json, out, {}, limit || 10);
      return out;
    }

    async function fetchYtmPlaylist(listId) {
      var browseId = String(listId || '').indexOf('VL') === 0 ? listId : 'VL' + listId;
      var res = await ctx.http.postJson(
        'https://music.youtube.com/youtubei/v1/browse?prettyPrint=false',
        { context: { client: { clientName: 'WEB_REMIX', clientVersion: '1.20260708.01.00', hl: 'zh-CN', gl: 'US' } }, browseId: browseId },
        { 'User-Agent': DESKTOP_UA, Origin: 'https://music.youtube.com', Referer: 'https://music.youtube.com/', 'X-YouTube-Client-Name': '67' },
        11000
      );
      var out = [];
      if (res && res.json) collectYtmTracks(res.json, out, {}, 80);
      return { title: 'YouTube Music 歌单', tracks: out };
    }

    async function resolveYtm(videoId) {
      if (!videoId) return null;
      // 1. Try yt-bridge if reachable
      var base = String(auth.ytBridgeUrl || DEFAULT_YT_BRIDGE).trim().replace(/\/+$/, '');
      if (base && /^https?:\/\//i.test(base)) {
        var br = await ctx.http.postJson(base + '/yt', { videoId: videoId, cookie: auth.ytCookie || '' }, { 'Content-Type': 'application/json' }, 12000).catch(function () { return null; });
        if (br && br.status >= 200 && br.status < 300 && br.json && typeof br.json.url === 'string' && /^https?:\/\//i.test(br.json.url)) {
          return { url: br.json.url, quality: Number(br.json.bitrate || 0) >= 220000 ? '320' : '128', sourceTag: '全源 · YouTube Bridge' };
        }
      }
      // 2. Direct InnerTube ANDROID_VR / IOS strict audio/mp4 (M4A/AAC)
      var clients = [
        { num: 28, ua: 'com.google.android.apps.youtube.vr.oculus/1.60.19 (Linux; U; Android 12L; eureka-user Build/SQ3A.220605.009.A1) gzip', client: { clientName: 'ANDROID_VR', clientVersion: '1.60.19', deviceMake: 'Oculus', deviceModel: 'Quest 3', osName: 'Android', osVersion: '12L', androidSdkVersion: 32, hl: 'en', gl: 'US' } },
        { num: 5, ua: 'com.google.ios.youtube/20.10.4 (iPhone16,2; U; CPU iOS 18_3_2 like Mac OS X;)', client: { clientName: 'IOS', clientVersion: '20.10.4', deviceMake: 'Apple', deviceModel: 'iPhone16,2', osName: 'iPhone', osVersion: '18.3.2.22D82', hl: 'en', gl: 'US' } }
      ];
      for (var i = 0; i < clients.length; i += 1) {
        var c = clients[i];
        var pr = await ctx.http.postJson(
          'https://www.youtube.com/youtubei/v1/player?prettyPrint=false',
          { context: { client: c.client }, videoId: videoId, contentCheckOk: true, racyCheckOk: true },
          { 'User-Agent': c.ua, 'Content-Type': 'application/json', 'X-YouTube-Client-Name': String(c.num), 'X-YouTube-Client-Version': c.client.clientVersion },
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
          return { url: best.url, headers: { 'User-Agent': c.ua }, quality: Number(best.itag) === 141 ? '320' : '128', sourceTag: '全源 · YouTube AAC' };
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

    async function fetchAppleTop50() {
      var sf = prefs.appleRegion || 'hk';
      var res = await ctx.http.request({ url: 'https://rss.applemarketingtools.com/api/v2/' + encodeURIComponent(sf) + '/music/most-played/50/songs.json', method: 'GET', timeoutMs: 10000 });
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

    async function fetchQishuiShare(rawInput) {
      var targetUrl = rawInput;
      var shortM = /https?:\/\/qishui\.douyin\.com\/s\/[A-Za-z0-9]+/i.exec(rawInput);
      if (shortM) {
        var hop = await ctx.http.request({ url: shortM[0], method: 'GET', headers: { 'User-Agent': MOBILE_UA }, timeoutMs: 9000 });
        targetUrl = (hop && hop.url) || rawInput;
      }
      var plM = /playlist_id=(\d+)/i.exec(targetUrl);
      if (plM) {
        var h5 = await ctx.http.request({ url: 'https://music.douyin.com/qishui/share/playlist?playlist_id=' + plM[1], method: 'GET', headers: { 'User-Agent': MOBILE_UA }, timeoutMs: 10000 });
        var rd = extractBalancedJson(h5 && h5.body, '_ROUTER_DATA');
        var loader = (rd && rd.loaderData) || {};
        var page = loader.playlist_page || loader.playlist || {};
        var list = page.audioWithLyricsOptionList || page.medias || page.trackList || [];
        var tracks = list.map(function (raw, idx) {
          var t = raw.track || (raw.entity && raw.entity.track) || raw;
          var arts = Array.isArray(t.artists) ? t.artists.map(function (a) { return a && a.name; }).filter(Boolean).join(' / ') : '';
          return makeOmniTrack('qishui', String(t.id || plM[1] + '_' + idx), {
            title: t.name || t.title || '汽水曲目',
            artist: arts || '汽水音乐人',
            album: (t.album && t.album.name) || '',
            duration: Math.round(Number(t.duration || 0) / (Number(t.duration || 0) > 10000 ? 1000 : 1))
          });
        });
        return { title: (page.playlistInfo && page.playlistInfo.title) || '汽水分享歌单', tracks: tracks };
      }
      var trM = /track_id=(\d+)/i.exec(targetUrl);
      if (trM) {
        var seo = await ctx.http.request({ url: 'https://beta-luna.douyin.com/luna/h5/seo_track?track_id=' + trM[1], method: 'GET', headers: { 'User-Agent': MOBILE_UA }, timeoutMs: 9000 });
        var sj = JSON.parse((seo && seo.body) || '{}');
        var tr = sj && (sj.track || (sj.seo_track && sj.seo_track.track));
        if (tr) {
          var a2 = Array.isArray(tr.artists) ? tr.artists.map(function (a) { return a && a.name; }).filter(Boolean).join(' / ') : '';
          return {
            title: tr.name || '汽水单曲',
            tracks: [makeOmniTrack('qishui', trM[1], { title: tr.name, artist: a2 || '汽水音乐人', album: (tr.album && tr.album.name) || '' })]
          };
        }
      }
      return null;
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
      var cover = String((entity.coverArt && entity.coverArt.sources && entity.coverArt.sources[0] && entity.coverArt.sources[0].url) || '');
      var rawList = Array.isArray(entity.trackList) ? entity.trackList : [];
      return {
        title: title,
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

    async function resolveSinglePlatform(plat, trackId, extra, quality) {
      var ex = extra || {};
      if (plat === 'netease') return resolveNetease(trackId, quality);
      if (plat === 'qq') return resolveQq(ex.qqMid || trackId, ex.mediaMid || trackId, quality);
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
      // Interleave in priority order so top matches from every enabled source surface cleanly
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
      if (cached && cached.url && cached.expiresAt > Date.now()) return cached;

      // 1. Direct resolution if the track originated from a specific Omni playable engine
      var ref = parseOmniRef(song);
      if (ref && SOURCE_MAP[ref.platform] && SOURCE_MAP[ref.platform].playable && ref.platform !== 'yingxia') {
        var direct = await resolveSinglePlatform(ref.platform, ref.trackId, ref.extra, quality).catch(function () { return null; });
        if (direct && direct.url) {
          streamCache[cacheKey] = Object.assign({}, direct, { expiresAt: Date.now() + 18 * 60 * 1000 });
          return direct;
        }
        // If NetEase / Kuwo / Migu direct returned empty and Yingxia is enabled, try Yingxia on the exact ID!
        if (isEnabled('yingxia') && (ref.platform === 'netease' || ref.platform === 'kuwo' || ref.platform === 'migu')) {
          var yxId = ref.platform === 'migu' ? (ref.extra.miguCopyrightId || ref.trackId) : ref.trackId;
          var yxHit = await resolveViaYingxia(ref.platform, yxId, quality).catch(function () { return null; });
          if (yxHit && yxHit.url) {
            streamCache[cacheKey] = Object.assign({}, yxHit, { expiresAt: Date.now() + 18 * 60 * 1000 });
            return yxHit;
          }
        }
      }

      // 2. Priority waterfall across enabled playable sources
      var kw = (String((song && song.title) || '') + ' ' + String((song && song.artist) || '').split(/[/、,&，]+/)[0]).trim();
      if (!kw) return null;
      var playableSources = orderedSources(function (m) { return m.playable && isEnabled(m.id); });
      var yingxiaOn = isEnabled('yingxia');

      for (var i = 0; i < playableSources.length; i += 1) {
        var src = playableSources[i];
        if (src.id === 'yingxia') continue;
        if (ref && ref.platform === src.id) continue; // already tried directly above
        var candidates = await withTimeout(searchSinglePlatform(src.id, kw, 5), 4200);
        var best = null;
        var bestScore = 0;
        for (var j = 0; j < candidates.length; j += 1) {
          var sc = scoreTrackMatch(song.title, song.artist, Number(song.duration || 0), candidates[j].title, candidates[j].artist, candidates[j].duration);
          if (sc > bestScore) { bestScore = sc; best = candidates[j]; }
        }
        if (!best || bestScore < 0.52) continue;
        var bRef = parseOmniRef(best);
        if (!bRef) continue;
        var resolved = await resolveSinglePlatform(src.id, bRef.trackId, bRef.extra, quality).catch(function () { return null; });
        if (resolved && resolved.url) {
          streamCache[cacheKey] = Object.assign({}, resolved, { expiresAt: Date.now() + 18 * 60 * 1000 });
          return resolved;
        }
        if (yingxiaOn && (src.id === 'netease' || src.id === 'kuwo' || src.id === 'migu')) {
          var yxTarget = src.id === 'migu' ? (bRef.extra.miguCopyrightId || bRef.trackId) : bRef.trackId;
          var yxRes = await resolveViaYingxia(src.id, yxTarget, quality).catch(function () { return null; });
          if (yxRes && yxRes.url) {
            streamCache[cacheKey] = Object.assign({}, yxRes, { expiresAt: Date.now() + 18 * 60 * 1000 });
            return yxRes;
          }
        }
      }
      return null;
    }

    // ==================== UNIVERSAL LINK PARSER ====================
    async function parseUniversalLink(raw) {
      var text = String(raw || '').trim();
      if (!text) {
        ctx.ui.toast('请粘贴网易云、QQ、汽水、Spotify、YouTube 或 B站链接');
        return;
      }
      parsingLink = true;
      ctx.ui.refreshPanel();
      try {
        // 1. Spotify playlist / album
        var spPl = /spotify\.com\/(?:intl-[a-z-]+\/)?(playlist|album)\/([A-Za-z0-9]+)/i.exec(text);
        if (spPl) {
          var spRes = await fetchSpotifyPublic(spPl[1].toLowerCase(), spPl[2]);
          collectionTitle = 'Spotify · ' + spRes.title;
          collectionTracks = spRes.tracks;
          ctx.ui.toast('已识别 Spotify 链接，读取 ' + spRes.tracks.length + ' 首');
          return;
        }
        // 2. Bilibili BV / b23.tv
        if (/BV[0-9A-Za-z]{10}|b23\.tv\//i.test(text)) {
          var bRes = await expandBiliVideo(text);
          if (bRes && bRes.tracks.length) {
            collectionTitle = 'B站 · ' + bRes.title;
            collectionTracks = bRes.tracks;
            ctx.ui.toast('已展开 B 站视频分 P，共 ' + bRes.tracks.length + ' 首');
            return;
          }
        }
        // 3. YouTube playlist / video
        var ytList = /(?:youtube\.com|youtu\.be)[^\s]*[?&]list=([A-Za-z0-9_-]{10,80})/i.exec(text);
        if (ytList) {
          var yRes = await fetchYtmPlaylist(ytList[1]);
          collectionTitle = yRes.title;
          collectionTracks = yRes.tracks;
          ctx.ui.toast('已读取 YouTube 歌单，共 ' + yRes.tracks.length + ' 首');
          return;
        }
        var ytVid = /(?:youtube\.com\/watch\?[^\s]*v=|youtu\.be\/)([A-Za-z0-9_-]{11})/i.exec(text);
        if (ytVid) {
          collectionTitle = 'YouTube 单曲';
          collectionTracks = [makeOmniTrack('ytm', ytVid[1], { title: 'YouTube ' + ytVid[1], artist: 'YouTube Music', coverUrl: 'https://i.ytimg.com/vi/' + ytVid[1] + '/hqdefault.jpg', extra: { videoId: ytVid[1] } })];
          ctx.ui.toast('已识别 YouTube 单曲，点击即可播放');
          return;
        }
        // 4. Qishui share link
        if (/qishui\.douyin\.com|music\.douyin\.com\/qishui/i.test(text)) {
          var qRes = await fetchQishuiShare(text);
          if (qRes && qRes.tracks.length) {
            collectionTitle = '汽水 · ' + qRes.title;
            collectionTracks = qRes.tracks;
            ctx.ui.toast('已解析汽水分享，共 ' + qRes.tracks.length + ' 首');
            return;
          }
        }
        // 5. NetEase playlist
        var ncmPl = /(?:music\.163\.com|163cn\.tv)[^\s]*?(?:playlist\?[^#\s]*?id=|playlist\/)(\d+)/i.exec(text);
        if (ncmPl) {
          var nRes = await fetchNeteasePlaylist(ncmPl[1]);
          collectionTitle = '网易云 · ' + nRes.title;
          collectionTracks = nRes.tracks;
          ctx.ui.toast('已读取网易云歌单，共 ' + nRes.tracks.length + ' 首');
          return;
        }
        // 6. QQ Music playlist
        var qqPl = /(?:y\.qq\.com|i\.y\.qq\.com)[^\s]*?(?:playlist\/|id=)(\d{6,})/i.exec(text);
        if (qqPl) {
          var qqRes = await fetchQqPlaylist(qqPl[1]);
          collectionTitle = 'QQ · ' + qqRes.title;
          collectionTracks = qqRes.tracks;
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
        ctx.ui.toast('请升级弥音至 v2.8.7-beta.6 以上以使用全源本地歌单');
        return;
      }
      var clean = String(title || '全源收藏歌单').trim();
      var created = await ctx.localPlaylists.create(clean, '来自全源融合引擎 · Omni');
      if (!created || !created.id) {
        ctx.ui.toast('创建本地歌单失败');
        return;
      }
      var added = await ctx.localPlaylists.addTracks(created.id, tracks);
      ctx.ui.haptic('success');
      ctx.ui.toast('已存入弥音本地歌单「' + clean + '」（' + ((added && added.added) || tracks.length) + ' 首）', 3200);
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
        var plat = String((cand && ((cand.extra && cand.extra.omniPlatform) || cand.platform)) || '');
        var tid = String((cand && ((cand.extra && cand.extra.omniTrackId) || (cand.id && cand.id.split(':')[1]))) || '');
        if (!plat || !tid) return null;
        return resolveSinglePlatform(plat, tid, cand.extra || {}, quality);
      },
      async resolveFallback(song, quality) {
        if (!prefs.enableHostResolver && (!song || song.sourcePluginId !== PLUGIN_ID)) return null;
        return waterfallResolveSong(song, quality);
      }
    });

    // ==================== UNIFIED 4-TAB UI PANEL ====================
    ctx.registerPanel({
      title: '全源融合引擎',
      async render() {
        var enabledCount = orderedSources(function (m) { return isEnabled(m.id); }).length;
        var headerBlock = {
          type: 'compact-header',
          title: '全源融合引擎 · Omni',
          subtitle: '已启用 ' + enabledCount + '/11 大引擎 · 自动接入弥音主搜索栏与灰歌优先级瀑布流'
        };
        var tabBar = {
          type: 'segmented',
          id: 'omniTab',
          value: activeTab,
          action: 'switchTab',
          options: [
            { id: 'search', label: '聚合搜索' },
            { id: 'discover', label: '热榜与链接' },
            { id: 'matrix', label: '音源矩阵' },
            { id: 'accounts', label: '账号中心' }
          ]
        };

        if (activeTab === 'search') {
          var filterItems = [{ id: 'f-all', label: '全部启用源', active: sourceFilter === 'all', action: 'setFilter', payload: { value: 'all' } }];
          var searchables = orderedSources(function (m) { return m.searchable && isEnabled(m.id); });
          for (var fi = 0; fi < searchables.length; fi += 1) {
            filterItems.push({
              id: 'f-' + searchables[fi].id,
              label: searchables[fi].label,
              active: sourceFilter === searchables[fi].id,
              action: 'setFilter',
              payload: { value: searchables[fi].id }
            });
          }
          var blocks = [
            headerBlock,
            tabBar,
            {
              type: 'search-bar',
              id: 'omniSearch',
              placeholder: '一次搜遍所有已启用音源（歌名 / 歌手 / 专辑）…',
              value: searchQuery,
              submitLabel: searching ? '聚合搜索中' : '全源搜索',
              action: 'runSearch',
              clearAction: 'clearSearch'
            },
            { type: 'filter-chips', items: filterItems },
            {
              type: 'filter-chips',
              title: '热门直搜',
              items: HOT_KEYWORDS.map(function (w) {
                return { id: 'hw-' + w, label: w, active: searchQuery === w, action: 'runSearch', payload: { value: w } };
              })
            }
          ];
          if (searchStatsText) {
            blocks.push({ type: 'banner', tone: 'info', text: searchStatsText });
          }
          if (searchResults.length) {
            blocks.push({
              type: 'button-row',
              buttons: [
                { id: 'playAllSearch', label: '播放全部 (' + searchResults.length + ')', action: 'playSearchAll', variant: 'primary' },
                { id: 'saveSearchLocal', label: '存为弥音本地歌单', action: 'saveSearchLocal', variant: 'secondary' }
              ]
            });
          }
          blocks.push({
            type: 'track-list',
            emptyText: searching ? '正在并发检索所有已启用音源…' : '输入关键词或轻点热词，一次聚合多平台结果',
            items: searchResults.map(function (s, idx) {
              return {
                id: s.id + '_' + idx,
                title: s.title,
                artist: '[' + (s.sourceTag || '全源') + '] ' + s.artist,
                album: s.album,
                coverUrl: s.coverUrl,
                action: 'playSearchAt',
                payload: { index: idx }
              };
            })
          });
          return { displayMode: 'page', sections: [{ blocks: blocks }] };
        }

        if (activeTab === 'discover') {
          var dBlocks = [
            headerBlock,
            tabBar,
            {
              type: 'text-input',
              id: 'omniLink',
              label: '万能分享链接解析（自动识别 网易云 / QQ / 汽水 / Spotify / YouTube / B站 BV）',
              value: linkInput,
              placeholder: '粘贴任意平台歌单或视频链接…',
              submitLabel: parsingLink ? '解析中' : '一键读取',
              action: 'parseLink'
            },
            {
              type: 'filter-chips',
              title: '跨平台精选热榜',
              items: CURATED_CHARTS.map(function (c) {
                return { id: c.id, label: c.label, active: activeChartId === c.id, action: 'openChart', payload: { chartId: c.id } };
              })
            }
          ];
          if (collectionTracks.length) {
            dBlocks.push({
              type: 'button-row',
              buttons: [
                { id: 'playColAll', label: '播放「' + (collectionTitle || '当前歌单') + '」(' + collectionTracks.length + ')', action: 'playColAll', variant: 'primary' },
                { id: 'saveColLocal', label: '存为本地歌单', action: 'saveColLocal', variant: 'secondary' }
              ]
            });
          }
          dBlocks.push({
            type: 'track-list',
            emptyText: loadingChart || parsingLink ? '正在拉取跨平台曲目…' : '点击上方任意平台热榜，或粘贴分享链接立即解析播放',
            items: collectionTracks.map(function (s, idx) {
              return {
                id: s.id + '_' + idx,
                title: s.title,
                artist: '[' + (s.sourceTag || '全源') + '] ' + s.artist,
                album: s.album,
                coverUrl: s.coverUrl,
                rank: idx + 1,
                action: 'playColAt',
                payload: { index: idx }
              };
            })
          });
          return { displayMode: 'page', sections: [{ blocks: dBlocks }] };
        }

        if (activeTab === 'matrix') {
          var ordered = orderedSources();
          var mBlocks = [
            headerBlock,
            tabBar,
            {
              type: 'banner',
              tone: 'info',
              text: '排在越靠前的音源越优先被「聚合搜索」和「灰歌自动换源瀑布流」调用。海外源（YouTube / Apple / Spotify）建议开启代理后启用。'
            },
            {
              type: 'button-row',
              buttons: [
                { id: 'togHostSearch', label: '接入主搜索栏：' + (prefs.enableHostSearch ? '已开' : '已关'), action: 'toggleHostSearch', variant: prefs.enableHostSearch ? 'primary' : 'secondary' },
                { id: 'togHostResolver', label: '自动解灰换源：' + (prefs.enableHostResolver ? '已开' : '已关'), action: 'toggleHostResolver', variant: prefs.enableHostResolver ? 'primary' : 'secondary' },
                { id: 'togLossless', label: '优先无损：' + (prefs.preferLossless ? '已开' : '已关'), action: 'toggleLossless', variant: 'secondary' }
              ]
            },
            {
              type: 'filter-chips',
              title: 'Apple Music 区服（Storefront）',
              items: APPLE_REGIONS.map(function (r) {
                return { id: 'amreg-' + r.id, label: r.label, active: prefs.appleRegion === r.id, action: 'setAppleRegion', payload: { region: r.id } };
              })
            }
          ];
          for (var mi = 0; mi < ordered.length; mi += 1) {
            var src = ordered[mi];
            var on = isEnabled(src.id);
            var btns = [
              { id: 'tog-' + src.id, label: on ? '已启用' : '已停用', action: 'toggleSource', payload: { id: src.id }, variant: on ? 'primary' : 'secondary' }
            ];
            if (mi > 0) {
              btns.push({ id: 'up-' + src.id, label: '上移', action: 'moveUp', payload: { id: src.id }, variant: 'secondary' });
              btns.push({ id: 'top-' + src.id, label: '置顶', action: 'moveTop', payload: { id: src.id }, variant: 'secondary' });
            }
            mBlocks.push({
              type: 'collapsible',
              id: 'mat-' + src.id,
              title: '#' + (mi + 1) + '  ' + src.fullName,
              summary: (on ? '运行中' : '已关闭') + ' · ' + (src.playable ? '支持直出音频' : '目录/歌单源'),
              defaultOpen: true,
              blocks: [{ type: 'button-row', buttons: btns }]
            });
          }
          mBlocks.push({
            type: 'button-row',
            buttons: [{ id: 'resetMatrix', label: '恢复默认音源排序与开关', action: 'resetMatrix', variant: 'secondary' }]
          });
          return { displayMode: 'page', sections: [{ blocks: mBlocks }] };
        }

        // Accounts & Endpoints Center
        return {
          displayMode: 'page',
          sections: [{
            blocks: [
              headerBlock,
              tabBar,
              {
                type: 'banner',
                tone: 'info',
                text: '所有凭据均仅保存在本机插件私有沙盒中，不填也可免登录搜索播放大部分公开曲目；填入账号 Cookie 后可解锁更高音质或会员曲库。'
              },
              {
                type: 'text-input',
                id: 'accNcm',
                label: '网易云 MUSIC_U（可选，解锁无损/黑胶曲库）',
                value: auth.neteaseMusicU || '',
                placeholder: '粘贴 MUSIC_U 值或完整 Cookie…',
                submitLabel: '保存',
                action: 'saveNcm'
              },
              {
                type: 'text-input',
                id: 'accQq',
                label: 'QQ 音乐 Cookie（可选，含 uin 与 qqmusic_key）',
                value: auth.qqCookie || '',
                placeholder: 'uin=...; qqmusic_key=...',
                submitLabel: '保存',
                action: 'saveQq'
              },
              {
                type: 'text-input',
                id: 'accBili',
                label: 'B 站 SESSDATA（可选，解锁 Hi-Res FLAC）',
                value: auth.biliSessdata || '',
                placeholder: '粘贴 SESSDATA…',
                submitLabel: '保存',
                action: 'saveBili'
              },
              {
                type: 'text-input',
                id: 'accKuwo',
                label: '酷我账号凭据（可选，格式 userid:sid）',
                value: auth.kuwoCred || '',
                placeholder: 'userid:sid',
                submitLabel: '保存',
                action: 'saveKuwo'
              },
              {
                type: 'text-input',
                id: 'accYtBridge',
                label: 'YouTube 本机/局域网 yt-bridge 地址（可选）',
                value: auth.ytBridgeUrl || '',
                placeholder: '默认 http://127.0.0.1:19876',
                submitLabel: '保存',
                action: 'saveYtBridge'
              },
              {
                type: 'text-input',
                id: 'accYingxia',
                label: '映匣配置地址（tvbox.json）',
                value: auth.yingxiaTvboxUrl || DEFAULT_TVBOX_URL,
                placeholder: DEFAULT_TVBOX_URL,
                submitLabel: '保存',
                action: 'saveYingxia'
              },
              {
                type: 'button-row',
                buttons: [{ id: 'clearStreamCache', label: '清空音轨解析缓存', action: 'clearCache', variant: 'secondary' }]
              }
            ]
          }]
        };
      },

      async onAction(action, payload) {
        var p = payload || {};
        if (action === 'switchTab') {
          activeTab = String(p.value || 'search');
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
              var parts = [];
              var cks = Object.keys(fres.counts);
              for (var ci = 0; ci < cks.length; ci += 1) {
                if (fres.counts[cks[ci]] > 0) parts.push((SOURCE_MAP[cks[ci]] ? SOURCE_MAP[cks[ci]].label : cks[ci]) + ' ' + fres.counts[cks[ci]]);
              }
              searchStatsText = parts.length ? '命中统计：' + parts.join(' · ') : '当前筛选源未命中结果';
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
            var ps = [];
            var ks = Object.keys(res.counts);
            for (var i = 0; i < ks.length; i += 1) {
              if (res.counts[ks[i]] > 0) ps.push((SOURCE_MAP[ks[i]] ? SOURCE_MAP[ks[i]].label : ks[i]) + ' ' + res.counts[ks[i]]);
            }
            searchStatsText = ps.length ? '已聚合 ' + searchResults.length + ' 首：' + ps.join(' · ') : '未搜到匹配曲目，可检查网络或启用更多音源';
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
          var chart = CURATED_CHARTS.find(function (c) { return c.id === p.chartId; });
          if (!chart) return;
          activeChartId = chart.id;
          loadingChart = true;
          collectionTitle = chart.label;
          collectionTracks = [];
          ctx.ui.refreshPanel();
          try {
            if (chart.platform === 'netease') {
              var npl = await fetchNeteasePlaylist(chart.targetId);
              collectionTracks = npl.tracks;
            } else if (chart.platform === 'qq') {
              collectionTracks = await fetchQqToplist(chart.targetId);
            } else if (chart.platform === 'bilibili') {
              collectionTracks = await fetchBiliRanking();
            } else if (chart.platform === 'apple') {
              collectionTracks = await fetchAppleTop50();
            }
          } catch (e) {
            ctx.ui.toast('加载榜单失败：' + ((e && e.message) || '请检查网络或代理'));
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
            ctx.ui.refreshPanel();
          }
          return;
        }
        if (action === 'resetMatrix') {
          prefs.order = DEFAULT_ORDER.slice();
          prefs.enabled = Object.assign({}, DEFAULT_ENABLED);
          await savePrefs();
          ctx.ui.toast('已恢复默认 11 音源排序与启用状态');
          ctx.ui.refreshPanel();
          return;
        }
        if (action === 'saveNcm') { auth.neteaseMusicU = String(p.value || '').trim(); await saveAuth(); streamCache = {}; ctx.ui.toast('已保存网易云凭据'); ctx.ui.refreshPanel(); return; }
        if (action === 'saveQq') { auth.qqCookie = String(p.value || '').trim(); await saveAuth(); streamCache = {}; ctx.ui.toast('已保存 QQ 音乐 Cookie'); ctx.ui.refreshPanel(); return; }
        if (action === 'saveBili') { auth.biliSessdata = String(p.value || '').trim(); await saveAuth(); streamCache = {}; ctx.ui.toast('已保存 B 站 SESSDATA'); ctx.ui.refreshPanel(); return; }
        if (action === 'saveKuwo') { auth.kuwoCred = String(p.value || '').trim(); await saveAuth(); streamCache = {}; ctx.ui.toast('已保存酷我凭据'); ctx.ui.refreshPanel(); return; }
        if (action === 'saveYtBridge') { auth.ytBridgeUrl = String(p.value || '').trim(); await saveAuth(); streamCache = {}; ctx.ui.toast('已保存 yt-bridge 地址'); ctx.ui.refreshPanel(); return; }
        if (action === 'saveYingxia') { auth.yingxiaTvboxUrl = String(p.value || '').trim() || DEFAULT_TVBOX_URL; yingxiaBundle = null; await saveAuth(); ctx.ui.toast('已保存映匣配置地址'); ctx.ui.refreshPanel(); return; }
        if (action === 'clearCache') { streamCache = {}; yingxiaBundle = null; ctx.ui.toast('已清空音轨与通道缓存'); return; }
      }
    });
  }
});
