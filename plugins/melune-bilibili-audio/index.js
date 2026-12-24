// melune-bilibili-audio v1.1.0 (melune-ext/v1)
// Local private extension for zero-proxy Bilibili audio extraction (Live, ACG, Covers, OST, Multi-P albums, Favorites).
// - Pure-JS Wbi signer + automatic /x/frontend/finger/spi buvid3 cookie bootstrap
// - Extracts high-bitrate DASH audio/mp4 (30280 192k AAC -> 30232 132k -> 30216 64k, plus optional Hi-Res FLAC)
// - Always injects mandatory Referer: https://www.bilibili.com/ header for all 4 platforms
// - Multi-P BV/b23.tv link expansion, public/personal Favorites reader, Music Zone Ranking, and smart non-music filter
// Strict ES2019 (zero optional chaining / nullish coalescing) for Android 6-10 WebView compatibility.

module.exports = defineMelunePlugin({
  async setup(ctx) {
    var STORAGE_PREFS_KEY = 'bili.prefs.v1';
    var STORAGE_AUTH_KEY = 'bili.auth.v1';
    var BILI_UA =
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
    var BILI_REFERER = 'https://www.bilibili.com/';

    var MIXIN_KEY_ENC_TAB = [
      46, 47, 18, 2, 53, 8, 23, 32, 15, 50, 10, 31, 58, 3, 45, 35,
      27, 43, 5, 49, 33, 9, 42, 19, 29, 28, 14, 39, 12, 38, 41, 13,
      37, 48, 7, 16, 24, 55, 40, 61, 26, 17, 0, 1, 60, 51, 30, 4,
      22, 25, 54, 21, 56, 59, 6, 63, 57, 62, 11, 36, 20, 34, 44, 52,
    ];

    var RANK_ZONES = [
      { id: 'rank-music', label: '音乐总榜', mode: 'rank', rid: 3 },
      { id: 'zone-live', label: '现场 Live', mode: 'search', keyword: '演唱会 现场 Live 高清 音乐' },
      { id: 'zone-acg', label: 'ACG / VOCALOID', mode: 'search', keyword: 'VOCALOID 日音 ACG 原曲' },
      { id: 'zone-cover', label: '优质翻唱', mode: 'search', keyword: '翻唱 开口跪 音乐区' },
      { id: 'zone-ost', label: '原声演奏', mode: 'search', keyword: '纯音乐 演奏 OST 原声' },
      { id: 'zone-classic', label: '华语经典', mode: 'search', keyword: '华语 经典 无损 现场' },
    ];
    var HOT_KEYWORDS = ['周杰伦 现场', '王菲 演唱会', '陈奕迅 Live', 'YOASOBI', '米津玄师', 'VOCALOID', '戏腔', '游戏 OST'];

    var NON_MUSIC_RE =
      /reaction|反应|教学|教程|盘点|解说|鬼畜|鬼畜调教|配音|杂谈|开箱|测评|vlog|1小时|一小时|10小时|循环|合集|歌单|串烧|电台|学习用|助眠|白噪音|剪辑|混剪|伴奏|karaoke|instrumental/i;

    // ---- Pure-JS RFC 1321 MD5 ----
    function pureMd5Hex(input) {
      var str = unescape(encodeURIComponent(String(input || '')));
      var x = [];
      var len = str.length;
      for (var i = 0; i < len; i += 1) {
        x[i >> 2] |= (str.charCodeAt(i) & 0xff) << ((i % 4) * 8);
      }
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
      function rol(num, cnt) {
        return (num << cnt) | (num >>> (32 - cnt));
      }
      function cmn(q, a, b, xk, s, t) {
        return add(rol(add(add(a, q), add(xk || 0, t)), s), b);
      }
      function ff(a, b, c, d, xk, s, t) {
        return cmn((b & c) | (~b & d), a, b, xk, s, t);
      }
      function gg(a, b, c, d, xk, s, t) {
        return cmn((b & d) | (c & ~d), a, b, xk, s, t);
      }
      function hh(a, b, c, d, xk, s, t) {
        return cmn(b ^ c ^ d, a, b, xk, s, t);
      }
      function ii(a, b, c, d, xk, s, t) {
        return cmn(c ^ (b | ~d), a, b, xk, s, t);
      }

      var a = 1732584193;
      var b = -271733879;
      var c = -1732584194;
      var d = 271733878;

      for (var k = 0; k < wordCount; k += 16) {
        var oa = a;
        var ob = b;
        var oc = c;
        var od = d;
        a = ff(a, b, c, d, x[k + 0], 7, -680876936);
        d = ff(d, a, b, c, x[k + 1], 12, -389564586);
        c = ff(c, d, a, b, x[k + 2], 17, 606105819);
        b = ff(b, c, d, a, x[k + 3], 22, -1044525330);
        a = ff(a, b, c, d, x[k + 4], 7, -176418897);
        d = ff(d, a, b, c, x[k + 5], 12, 1200080426);
        c = ff(c, d, a, b, x[k + 6], 17, -1473231341);
        b = ff(b, c, d, a, x[k + 7], 22, -45705983);
        a = ff(a, b, c, d, x[k + 8], 7, 1770035416);
        d = ff(d, a, b, c, x[k + 9], 12, -1958414417);
        c = ff(c, d, a, b, x[k + 10], 17, -42063);
        b = ff(b, c, d, a, x[k + 11], 22, -1990404162);
        a = ff(a, b, c, d, x[k + 12], 7, 1804603682);
        d = ff(d, a, b, c, x[k + 13], 12, -40341101);
        c = ff(c, d, a, b, x[k + 14], 17, -1502002290);
        b = ff(b, c, d, a, x[k + 15], 22, 1236535329);

        a = gg(a, b, c, d, x[k + 1], 5, -165796510);
        d = gg(d, a, b, c, x[k + 6], 9, -1069501632);
        c = gg(c, d, a, b, x[k + 11], 14, 643717713);
        b = gg(b, c, d, a, x[k + 0], 20, -373897302);
        a = gg(a, b, c, d, x[k + 5], 5, -701558691);
        d = gg(d, a, b, c, x[k + 10], 9, 38016083);
        c = gg(c, d, a, b, x[k + 15], 14, -660478335);
        b = gg(b, c, d, a, x[k + 4], 20, -405537848);
        a = gg(a, b, c, d, x[k + 9], 5, 568446438);
        d = gg(d, a, b, c, x[k + 14], 9, -1019803690);
        c = gg(c, d, a, b, x[k + 3], 14, -187363961);
        b = gg(b, c, d, a, x[k + 8], 20, 1163531501);
        a = gg(a, b, c, d, x[k + 13], 5, -1444681467);
        d = gg(d, a, b, c, x[k + 2], 9, -51403784);
        c = gg(c, d, a, b, x[k + 7], 14, 1735328473);
        b = gg(b, c, d, a, x[k + 12], 20, -1926607734);

        a = hh(a, b, c, d, x[k + 5], 4, -378558);
        d = hh(d, a, b, c, x[k + 8], 11, -2022574463);
        c = hh(c, d, a, b, x[k + 11], 16, 1839030562);
        b = hh(b, c, d, a, x[k + 14], 23, -35309556);
        a = hh(a, b, c, d, x[k + 1], 4, -1530992060);
        d = hh(d, a, b, c, x[k + 4], 11, 1272893353);
        c = hh(c, d, a, b, x[k + 7], 16, -155497632);
        b = hh(b, c, d, a, x[k + 10], 23, -1094730640);
        a = hh(a, b, c, d, x[k + 13], 4, 681279174);
        d = hh(d, a, b, c, x[k + 0], 11, -358537222);
        c = hh(c, d, a, b, x[k + 3], 16, -722521979);
        b = hh(b, c, d, a, x[k + 6], 23, 76029189);
        a = hh(a, b, c, d, x[k + 9], 4, -640364487);
        d = hh(d, a, b, c, x[k + 12], 11, -421815835);
        c = hh(c, d, a, b, x[k + 15], 16, 530742520);
        b = hh(b, c, d, a, x[k + 2], 23, -995338651);

        a = ii(a, b, c, d, x[k + 0], 6, -198630844);
        d = ii(d, a, b, c, x[k + 7], 10, 1126891415);
        c = ii(c, d, a, b, x[k + 14], 15, -1416354905);
        b = ii(b, c, d, a, x[k + 5], 21, -57434055);
        a = ii(a, b, c, d, x[k + 12], 6, 1700485571);
        d = ii(d, a, b, c, x[k + 3], 10, -1894986606);
        c = ii(c, d, a, b, x[k + 10], 15, -1051523);
        b = ii(b, c, d, a, x[k + 1], 21, -2054922799);
        a = ii(a, b, c, d, x[k + 8], 6, 1873313359);
        d = ii(d, a, b, c, x[k + 15], 10, -30611744);
        c = ii(c, d, a, b, x[k + 6], 15, -1560198380);
        b = ii(b, c, d, a, x[k + 13], 21, 1309151649);
        a = ii(a, b, c, d, x[k + 4], 6, -145523070);
        d = ii(d, a, b, c, x[k + 11], 10, -1120210379);
        c = ii(c, d, a, b, x[k + 2], 15, 718787259);
        b = ii(b, c, d, a, x[k + 9], 21, -343485551);

        a = add(a, oa);
        b = add(b, ob);
        c = add(c, oc);
        d = add(d, od);
      }

      var words = [a, b, c, d];
      var hex = '';
      var chars = '0123456789abcdef';
      for (var w = 0; w < 4; w += 1) {
        for (var j = 0; j < 4; j += 1) {
          var byteVal = (words[w] >>> (j * 8)) & 0xff;
          hex += chars.charAt((byteVal >>> 4) & 0x0f) + chars.charAt(byteVal & 0x0f);
        }
      }
      return hex;
    }

    function md5Hex(text) {
      if (ctx.crypto && typeof ctx.crypto.md5Hex === 'function') {
        return String(ctx.crypto.md5Hex(String(text || ''))).toLowerCase();
      }
      return pureMd5Hex(text);
    }

    function cleanHtmlTitle(raw) {
      return String(raw || '')
        .replace(/<[^>]+>/g, '')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#39;|&#x27;|&apos;/gi, "'")
        .replace(/\s+/g, ' ')
        .trim();
    }

    function normalizeHttpsUrl(u) {
      var s = String(u || '').trim();
      if (!s) return '';
      if (s.indexOf('//') === 0) return 'https:' + s;
      return s.replace(/^http:\/\//i, 'https://');
    }

    function parseDurationSec(val) {
      if (typeof val === 'number' && isFinite(val)) return Math.max(0, Math.round(val));
      var s = String(val || '').trim();
      if (!s) return 0;
      if (/^\d+$/.test(s)) return Number(s);
      var parts = s.split(':').map(function (p) { return Number(p) || 0; });
      if (parts.length === 2) return parts[0] * 60 + parts[1];
      if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
      return 0;
    }

    function formatDuration(sec) {
      var n = Math.max(0, Math.floor(Number(sec) || 0));
      if (!n) return '';
      var m = Math.floor(n / 60);
      var s = n % 60;
      return m + ':' + (s < 10 ? '0' + s : String(s));
    }

    function normalizeCmp(s) {
      return String(s || '')
        .toLowerCase()
        .replace(/\([^)]*\)|\[[^\]]*\]|（[^）]*）|【[^】]*】|《[^》]*》/g, ' ')
        .replace(/[\s\-_'".,·•!！?？/\\]+/g, '')
        .trim();
    }

    // ---- State ----
    var prefs = await ctx.storage.get(STORAGE_PREFS_KEY, {
      enableSearchProvider: true,
      enableAudioResolver: true,
      musicZoneOnly: true,
      smartMusicFilter: true,
      preferFlac: true,
    });
    var auth = await ctx.storage.get(STORAGE_AUTH_KEY, {
      sessdata: '',
      mid: '',
      uname: '',
    });

    var activeTab = 'ranking'; // 'ranking' | 'search' | 'fav' | 'settings'
    var activeZone = RANK_ZONES[0];
    var zoneTracks = [];
    var loadingZone = false;
    var lastError = '';

    var searchQuery = '';
    var searching = false;
    var searchTracks = [];

    var favInput = '';
    var loadingFav = false;
    var favFolders = [];
    var loadedCollection = null; // { title, subtitle, tracks }

    // Session cache for buvid3/buvid4, Wbi mixin key, and resolved DASH audio URLs
    var buvidState = { b3: '', b4: '', fetchedAt: 0 };
    var wbiState = { mixinKey: '', fetchedAt: 0 };
    var streamCache = {}; // { [key]: { url, headers, quality, sourceTag, expiresAt } }

    async function persistPrefs() {
      await ctx.storage.set(STORAGE_PREFS_KEY, prefs);
    }

    async function persistAuth() {
      await ctx.storage.set(STORAGE_AUTH_KEY, auth);
    }

    // ---- Session Cookie & Wbi Signer ----
    function buildCookieHeader() {
      var parts = [];
      if (buvidState.b3) parts.push('buvid3=' + buvidState.b3);
      if (buvidState.b4) parts.push('buvid4=' + buvidState.b4);
      parts.push('b_nut=' + Math.floor((buvidState.fetchedAt || Date.now()) / 1000));
      if (auth.sessdata) {
        var raw = String(auth.sessdata).trim();
        if (raw.indexOf('SESSDATA=') !== -1) {
          parts.push(raw);
        } else {
          parts.push('SESSDATA=' + raw);
        }
      }
      return parts.join('; ');
    }

    function biliHeaders(extra) {
      var h = {
        'User-Agent': BILI_UA,
        Referer: BILI_REFERER,
        Origin: 'https://www.bilibili.com',
        Accept: 'application/json, text/plain, */*',
      };
      var cookie = buildCookieHeader();
      if (cookie) h.Cookie = cookie;
      if (extra) {
        var keys = Object.keys(extra);
        for (var i = 0; i < keys.length; i += 1) h[keys[i]] = extra[keys[i]];
      }
      return h;
    }

    async function ensureBuvid() {
      if (buvidState.b3 && Date.now() - buvidState.fetchedAt < 6 * 3600 * 1000) return;
      var res = await ctx.http.getJson('https://api.bilibili.com/x/frontend/finger/spi', {
        'User-Agent': BILI_UA,
        Referer: BILI_REFERER,
      }, 8000).catch(function () { return null; });
      if (res && res.code === 0 && res.data && res.data.b_3) {
        buvidState = {
          b3: String(res.data.b_3),
          b4: String(res.data.b_4 || ''),
          fetchedAt: Date.now(),
        };
      }
    }

    function extractKeyFromUrl(url) {
      var s = String(url || '');
      var slash = s.lastIndexOf('/');
      var file = slash >= 0 ? s.slice(slash + 1) : s;
      var dot = file.indexOf('.');
      return dot >= 0 ? file.slice(0, dot) : file;
    }

    function buildMixinKey(orig) {
      var out = '';
      for (var i = 0; i < MIXIN_KEY_ENC_TAB.length; i += 1) {
        var idx = MIXIN_KEY_ENC_TAB[i];
        if (idx < orig.length) out += orig.charAt(idx);
      }
      return out.slice(0, 32);
    }

    async function ensureWbiMixinKey() {
      await ensureBuvid();
      if (wbiState.mixinKey && Date.now() - wbiState.fetchedAt < 4 * 3600 * 1000) {
        return wbiState.mixinKey;
      }
      var nav = await ctx.http.getJson('https://api.bilibili.com/x/web-interface/nav', biliHeaders(), 10000);
      var wbiImg = nav && nav.data && nav.data.wbi_img;
      if (nav && nav.data && nav.data.isLogin && nav.data.mid) {
        auth.mid = String(nav.data.mid);
        auth.uname = String(nav.data.uname || '');
      }
      if (!wbiImg || !wbiImg.img_url || !wbiImg.sub_url) {
        throw new Error('未能获取 B 站 Wbi 签名密钥');
      }
      var rawKey = extractKeyFromUrl(wbiImg.img_url) + extractKeyFromUrl(wbiImg.sub_url);
      wbiState = {
        mixinKey: buildMixinKey(rawKey),
        fetchedAt: Date.now(),
      };
      return wbiState.mixinKey;
    }

    function wbiEncodeComponent(val) {
      return encodeURIComponent(String(val == null ? '' : val).replace(/[!'()*]/g, ''));
    }

    async function signWbiQuery(params) {
      var mixinKey = await ensureWbiMixinKey();
      var copy = {};
      var keys = Object.keys(params || {});
      for (var i = 0; i < keys.length; i += 1) {
        if (params[keys[i]] !== undefined && params[keys[i]] !== null) {
          copy[keys[i]] = params[keys[i]];
        }
      }
      copy.wts = Math.floor(Date.now() / 1000);
      var sortedKeys = Object.keys(copy).sort();
      var pairs = [];
      for (var j = 0; j < sortedKeys.length; j += 1) {
        var k = sortedKeys[j];
        pairs.push(encodeURIComponent(k) + '=' + wbiEncodeComponent(copy[k]));
      }
      var qs = pairs.join('&');
      var wRid = md5Hex(qs + mixinKey);
      return qs + '&w_rid=' + wRid;
    }

    // ---- Normalize Track Items ----
    function makeBiliSong(opts) {
      var bvid = String(opts.bvid || '').trim();
      var cid = opts.cid ? String(opts.cid) : '';
      return {
        id: cid ? 'bili_' + bvid + '_' + cid : 'bili_' + bvid,
        hash: '',
        title: cleanHtmlTitle(opts.title || 'B 站音频'),
        artist: cleanHtmlTitle(opts.artist || 'UP 主'),
        album: cleanHtmlTitle(opts.album || 'Bilibili'),
        duration: parseDurationSec(opts.duration),
        coverUrl: normalizeHttpsUrl(opts.coverUrl),
        sourcePluginId: 'melune-bilibili-audio',
        lyricsMode: 'unsupported',
        _biliBvid: bvid,
        _biliCid: cid,
        _biliBadge: opts.badge || 'DASH',
      };
    }

    // ---- Search & Music Ranking ----
    async function searchBili(query, pageSize, musicOnly) {
      var kw = String(query || '').trim();
      if (!kw) return [];
      var params = {
        search_type: 'video',
        keyword: kw,
        page: 1,
        page_size: Math.max(10, Math.min(40, Number(pageSize) || 25)),
      };
      if (musicOnly) {
        params.tids = 3; // 音乐区
      }
      var qs = await signWbiQuery(params);
      var res = await ctx.http.getJson(
        'https://api.bilibili.com/x/web-interface/wbi/search/type?' + qs,
        biliHeaders(),
        12000,
      );
      if (!res || res.code !== 0) {
        // Fallback to non-wbi search endpoint if needed
        var res2 = await ctx.http.getJson(
          'https://api.bilibili.com/x/web-interface/search/type?search_type=video&keyword=' +
            encodeURIComponent(kw) +
            (musicOnly ? '&tids=3' : '') +
            '&page=1&page_size=' +
            params.page_size,
          biliHeaders(),
          12000,
        );
        res = res2;
      }
      var list = (res && res.data && Array.isArray(res.data.result) && res.data.result) || [];
      var songs = [];
      for (var i = 0; i < list.length; i += 1) {
        var it = list[i];
        if (!it || !it.bvid) continue;
        var title = cleanHtmlTitle(it.title);
        var dur = parseDurationSec(it.duration);
        if (prefs.smartMusicFilter && dur > 900 && NON_MUSIC_RE.test(title)) continue;
        songs.push(
          makeBiliSong({
            bvid: it.bvid,
            cid: '',
            title: title,
            artist: it.author || 'UP 主',
            album: it.typename || 'B站音乐',
            duration: dur,
            coverUrl: it.pic || '',
            badge: it.typename || 'B站',
          }),
        );
      }
      return songs;
    }

    async function fetchMusicRanking() {
      var qs = await signWbiQuery({ rid: 3, type: 'all' });
      var res = await ctx.http.getJson(
        'https://api.bilibili.com/x/web-interface/ranking/v2?' + qs,
        biliHeaders(),
        12000,
      );
      var list = (res && res.code === 0 && res.data && Array.isArray(res.data.list) && res.data.list) || [];
      if (!list.length) {
        return searchBili('音乐 热歌 现场', 25, true);
      }
      return list.slice(0, 30).map(function (it, idx) {
        return makeBiliSong({
          bvid: it.bvid,
          cid: it.cid || '',
          title: it.title,
          artist: (it.owner && it.owner.name) || 'UP 主',
          album: it.tname || '音乐榜',
          duration: it.duration || 0,
          coverUrl: it.pic || '',
          badge: '#' + (idx + 1),
        });
      });
    }

    // ---- BV / b23.tv Multi-P Video Expansion & Favorites ----
    async function expandBvidOrUrl(rawInput) {
      var text = String(rawInput || '').trim();
      var bvidMatch = /(BV[0-9A-Za-z]{10})/.exec(text);
      var bvid = bvidMatch ? bvidMatch[1] : '';

      if (!bvid && /b23\.tv\/[0-9A-Za-z]+/i.test(text)) {
        var urlM = /https?:\/\/b23\.tv\/[0-9A-Za-z]+/i.exec(text);
        if (urlM) {
          var hop = await ctx.http.getText(urlM[0], biliHeaders(), 10000);
          var hopText = ((hop && hop.url) || '') + '\n' + ((hop && hop.body) || '');
          var m2 = /(BV[0-9A-Za-z]{10})/.exec(hopText);
          if (m2) bvid = m2[1];
        }
      }

      if (!bvid) return null;
      await ensureBuvid();
      var info = await ctx.http.getJson(
        'https://api.bilibili.com/x/web-interface/view?bvid=' + encodeURIComponent(bvid),
        biliHeaders(),
        10000,
      );
      if (!info || info.code !== 0 || !info.data) {
        throw new Error('读取视频信息失败：' + ((info && info.message) || bvid));
      }
      var d = info.data;
      var pages = Array.isArray(d.pages) && d.pages.length ? d.pages : [{ cid: d.cid, part: d.title, duration: d.duration, page: 1 }];
      var upName = (d.owner && d.owner.name) || 'UP 主';
      var tracks = pages.map(function (pg) {
        var partTitle = pages.length > 1
          ? (pg.part && pg.part !== d.title ? pg.part : d.title + ' (P' + (pg.page || 1) + ')')
          : d.title;
        return makeBiliSong({
          bvid: d.bvid || bvid,
          cid: pg.cid || d.cid,
          title: partTitle,
          artist: upName,
          album: d.title,
          duration: pg.duration || d.duration || 0,
          coverUrl: d.pic || '',
          badge: pages.length > 1 ? 'P' + (pg.page || 1) : 'DASH',
        });
      });
      return {
        title: cleanHtmlTitle(d.title),
        subtitle: upName + ' · 共 ' + tracks.length + ' P',
        tracks: tracks,
      };
    }

    async function fetchFavoritesList(mediaId) {
      var fid = String(mediaId || '').replace(/^ml/i, '').trim();
      if (!/^\d+$/.test(fid)) throw new Error('无效的收藏夹 ID');
      await ensureBuvid();
      var all = [];
      var title = 'B 站收藏夹 ' + fid;
      var maxPages = 5;
      for (var pn = 1; pn <= maxPages; pn += 1) {
        var res = await ctx.http.getJson(
          'https://api.bilibili.com/x/v3/fav/resource/list?media_id=' + encodeURIComponent(fid) + '&pn=' + pn + '&ps=20&platform=web',
          biliHeaders(),
          10000,
        );
        if (!res || res.code !== 0 || !res.data) {
          if (pn === 1) throw new Error('读取收藏夹失败：' + ((res && res.message) || '请确认该收藏夹已公开或已填 SESSDATA'));
          break;
        }
        if (pn === 1 && res.data.info && res.data.info.title) {
          title = cleanHtmlTitle(res.data.info.title);
        }
        var medias = Array.isArray(res.data.medias) ? res.data.medias : [];
        for (var i = 0; i < medias.length; i += 1) {
          var m = medias[i];
          if (!m || !m.bvid || m.attr === 9) continue;
          all.push(
            makeBiliSong({
              bvid: m.bvid,
              cid: '',
              title: m.title,
              artist: (m.upper && m.upper.name) || 'UP 主',
              album: title,
              duration: m.duration || 0,
              coverUrl: m.cover || '',
              badge: '收藏夹',
            }),
          );
        }
        if (!res.data.has_more || medias.length < 20) break;
      }
      return {
        title: title,
        subtitle: '共读取 ' + all.length + ' 首音频',
        tracks: all,
      };
    }

    async function loadUserFavFolders() {
      if (!auth.sessdata) {
        favFolders = [];
        return;
      }
      await ensureWbiMixinKey().catch(function () {});
      if (!auth.mid) return;
      var res = await ctx.http.getJson(
        'https://api.bilibili.com/x/v3/fav/folder/created/list-all?up_mid=' + encodeURIComponent(auth.mid),
        biliHeaders(),
        10000,
      ).catch(function () { return null; });
      if (res && res.code === 0 && res.data && Array.isArray(res.data.list)) {
        favFolders = res.data.list.map(function (f) {
          return {
            id: String(f.id),
            title: cleanHtmlTitle(f.title),
            count: Number(f.media_count || 0),
          };
        });
      }
    }

    // ---- DASH Audio Stream Resolution (192k AAC / Hi-Res FLAC + Mandatory Referer) ----
    async function resolveBiliAudio(bvid, cid) {
      var cleanBvid = String(bvid || '').trim();
      var cleanCid = String(cid || '').trim();
      if (!cleanBvid) return null;

      var cacheKey = cleanBvid + ':' + (cleanCid || 'p1');
      var cached = streamCache[cacheKey];
      if (cached && cached.url && cached.expiresAt > Date.now()) {
        return cached;
      }

      await ensureBuvid();
      if (!cleanCid) {
        var pageRes = await ctx.http.getJson(
          'https://api.bilibili.com/x/player/pagelist?bvid=' + encodeURIComponent(cleanBvid),
          biliHeaders(),
          10000,
        );
        var firstPage = pageRes && pageRes.code === 0 && Array.isArray(pageRes.data) ? pageRes.data[0] : null;
        if (firstPage && firstPage.cid) {
          cleanCid = String(firstPage.cid);
        }
      }
      if (!cleanCid) return null;

      var qs = await signWbiQuery({
        bvid: cleanBvid,
        cid: cleanCid,
        qn: 127,
        fnval: 4048,
        fnver: 0,
        fourk: 1,
      });
      var playRes = await ctx.http.getJson(
        'https://api.bilibili.com/x/player/wbi/playurl?' + qs,
        biliHeaders(),
        12000,
      );
      if (!playRes || playRes.code !== 0 || !playRes.data || !playRes.data.dash) {
        // Fallback fnval=16 (standard DASH)
        var qs2 = await signWbiQuery({
          bvid: cleanBvid,
          cid: cleanCid,
          qn: 80,
          fnval: 16,
          fnver: 0,
        });
        playRes = await ctx.http.getJson(
          'https://api.bilibili.com/x/player/wbi/playurl?' + qs2,
          biliHeaders(),
          12000,
        );
      }

      var dash = playRes && playRes.code === 0 && playRes.data && playRes.data.dash;
      if (!dash) return null;

      var playHeaders = {
        Referer: BILI_REFERER,
        'User-Agent': BILI_UA,
      };

      // 1. Optional Hi-Res FLAC (available when SESSDATA is VIP and video has Hi-Res track)
      if (prefs.preferFlac && dash.flac && dash.flac.audio) {
        var flacUrl = dash.flac.audio.baseUrl || dash.flac.audio.base_url || (dash.flac.audio.backupUrl && dash.flac.audio.backupUrl[0]);
        if (flacUrl && /^https?:\/\//i.test(flacUrl)) {
          var flacOut = {
            url: flacUrl,
            headers: playHeaders,
            quality: 'flac',
            sourceTag: 'B站 · Hi-Res FLAC',
            sourcePlatform: 'bilibili',
            externalId: cleanBvid + '_' + cleanCid,
            expiresAt: Date.now() + 25 * 60 * 1000,
          };
          streamCache[cacheKey] = flacOut;
          return flacOut;
        }
      }

      // 2. DASH audio/mp4 AAC stream selection: 30280 (192k) > 30232 (132k) > 30216 (64k) > highest bandwidth
      var audios = Array.isArray(dash.audio) ? dash.audio.slice() : [];
      if (!audios.length) return null;

      audios.sort(function (a, b) {
        var idOrder = { 30280: 4, 30232: 3, 30216: 2 };
        var ra = idOrder[Number(a && a.id)] || 1;
        var rb = idOrder[Number(b && b.id)] || 1;
        if (rb !== ra) return rb - ra;
        return Number((b && b.bandwidth) || 0) - Number((a && a.bandwidth) || 0);
      });

      var best = audios[0];
      var bestUrl = (best && (best.baseUrl || best.base_url || (best.backupUrl && best.backupUrl[0]) || (best.backup_url && best.backup_url[0]))) || '';
      if (!/^https?:\/\//i.test(bestUrl)) return null;

      var aid = Number(best.id || 0);
      var quality = aid === 30280 ? '320' : '128';
      var label = aid === 30280 ? '192k AAC' : aid === 30232 ? '132k AAC' : 'DASH AAC';
      var out = {
        url: bestUrl,
        headers: playHeaders,
        quality: quality,
        sourceTag: 'B站 · ' + label,
        sourcePlatform: 'bilibili',
        externalId: cleanBvid + '_' + cleanCid,
        expiresAt: Date.now() + 25 * 60 * 1000,
      };
      streamCache[cacheKey] = out;
      return out;
    }

    function parseBiliSongId(rawId) {
      var s = String(rawId || '');
      if (s.indexOf('bili_') !== 0) return null;
      var rest = s.slice(5);
      var idx = rest.indexOf('_');
      if (idx > 0) {
        return { bvid: rest.slice(0, idx), cid: rest.slice(idx + 1) };
      }
      return { bvid: rest, cid: '' };
    }

    // ---- Smart Pure-Music Scoring for Fallback / Grey-Track Resolution ----
    function scoreBiliCandidate(targetSong, item) {
      var targetRaw = String((targetSong && targetSong.title) || '');
      var targetT = normalizeCmp(targetRaw);
      var targetA = normalizeCmp((targetSong && targetSong.artist) || '');
      var candRaw = String((item && item.title) || '');
      var candT = normalizeCmp(candRaw);
      var candA = normalizeCmp((item && item.artist) || '');
      if (!targetT || !candT) return 0;

      // Reject > 12 min compilations during single-track fallback
      if (item.duration > 720 && (!targetSong.duration || targetSong.duration < 600)) return 0;

      var score = 0;
      if (candT === targetT) score += 0.52;
      else if (candT.indexOf(targetT) !== -1 || targetT.indexOf(candT) !== -1) score += 0.38;
      else return 0;

      if (targetA && (candA.indexOf(targetA) !== -1 || candT.indexOf(targetA) !== -1)) {
        score += 0.3;
      }

      if (targetSong.duration > 0 && item.duration > 0) {
        var diff = Math.abs(targetSong.duration - item.duration);
        if (diff > 35) score -= 0.25;
        else if (diff <= 8) score += 0.14;
        else if (diff <= 18) score += 0.06;
      }

      if (prefs.smartMusicFilter && NON_MUSIC_RE.test(candRaw) && !NON_MUSIC_RE.test(targetRaw)) {
        score -= 0.45;
      }
      if (/官方|mv|原版|无损|flac|hi-?res|live/i.test(candRaw)) {
        score += 0.05;
      }

      return Math.max(0, Math.min(1, Number(score.toFixed(3))));
    }

    async function searchCandidatesForSong(song) {
      if (!song || !song.title) return [];
      var q = song.artist ? song.title + ' ' + song.artist : song.title;
      var list = await searchBili(q, 15, true).catch(function () { return []; });
      var scored = [];
      for (var i = 0; i < list.length; i += 1) {
        var it = list[i];
        var sc = scoreBiliCandidate(song, it);
        if (sc < 0.44) continue;
        scored.push({
          id: 'external:bili:' + it._biliBvid,
          channel: 'external',
          channelLabel: 'B站音乐音轨',
          provider: 'custom',
          sourcePlatform: 'bilibili',
          externalId: it._biliBvid + (it._biliCid ? '_' + it._biliCid : ''),
          title: it.title,
          artist: it.artist,
          album: it.album,
          duration: it.duration,
          quality: '320',
          score: sc,
        });
      }
      scored.sort(function (a, b) { return b.score - a.score; });
      return scored.slice(0, 4);
    }

    // ---- Register Audio Resolver ----
    ctx.registerAudioResolver({
      id: 'melune-bilibili-audio',
      label: 'B站音频源',
      async searchCandidates(song) {
        var parsed = parseBiliSongId(song && song.id);
        if (parsed) {
          return [
            {
              id: 'external:bili:' + parsed.bvid + (parsed.cid ? '_' + parsed.cid : ''),
              channel: 'external',
              channelLabel: 'B站 DASH 音轨',
              provider: 'custom',
              sourcePlatform: 'bilibili',
              externalId: parsed.bvid + (parsed.cid ? '_' + parsed.cid : ''),
              title: (song && song.title) || '',
              artist: (song && song.artist) || '',
              album: (song && song.album) || '',
              duration: (song && song.duration) || 0,
              quality: '320',
              score: 1,
            },
          ];
        }
        if (!prefs.enableAudioResolver) return [];
        return searchCandidatesForSong(song);
      },
      async resolveCandidate(cand) {
        if (!cand || cand.sourcePlatform !== 'bilibili' || !cand.externalId) return null;
        var idx = String(cand.externalId).indexOf('_');
        var bvid = idx > 0 ? cand.externalId.slice(0, idx) : cand.externalId;
        var cid = idx > 0 ? cand.externalId.slice(idx + 1) : '';
        return resolveBiliAudio(bvid, cid);
      },
      async resolveFallback(song) {
        var parsed = parseBiliSongId(song && song.id);
        if (parsed) {
          return resolveBiliAudio(parsed.bvid, parsed.cid);
        }
        if (!prefs.enableAudioResolver) return null;
        var cands = await searchCandidatesForSong(song);
        for (var i = 0; i < Math.min(2, cands.length); i += 1) {
          var ext = String(cands[i].externalId || '');
          var sep = ext.indexOf('_');
          var res = await resolveBiliAudio(sep > 0 ? ext.slice(0, sep) : ext, sep > 0 ? ext.slice(sep + 1) : '');
          if (res && res.url) return res;
        }
        return null;
      },
    });

    // ---- Register Global Search Provider ----
    if (typeof ctx.registerSearchProvider === 'function') {
      ctx.registerSearchProvider({
        id: 'melune-bilibili-audio',
        label: 'B站音频',
        badge: 'BILI',
        async search(query, _page, pageSize) {
          if (!prefs.enableSearchProvider) return { songs: [], total: 0 };
          var songs = await searchBili(query, pageSize || 25, prefs.musicZoneOnly).catch(function () { return []; });
          return { songs: songs, total: songs.length };
        },
      });
    }

    // ---- Zone Loader ----
    async function loadZone(zone) {
      activeZone = zone || RANK_ZONES[0];
      loadingZone = true;
      lastError = '';
      ctx.ui.refreshPanel();
      try {
        if (activeZone.mode === 'rank') {
          zoneTracks = await fetchMusicRanking();
        } else {
          zoneTracks = await searchBili(activeZone.keyword, 25, true);
        }
      } catch (err) {
        lastError = (err && err.message) || '加载 B 站音乐区失败';
        zoneTracks = [];
      } finally {
        loadingZone = false;
        ctx.ui.refreshPanel();
      }
    }

    async function saveBiliTracksToLocalPlaylist(title, tracks) {
      if (!tracks || !tracks.length) {
        ctx.ui.toast('当前列表没有可保存的曲目');
        return;
      }
      if (!ctx.localPlaylists || typeof ctx.localPlaylists.create !== 'function') {
        ctx.ui.toast('请先更新弥音客户端至 v2.8.7-beta.6 以上，即可使用本地全源歌单');
        return;
      }
      try {
        var cleanTitle = String(title || 'B站音乐歌单').trim() || 'B站音乐歌单';
        var created = await ctx.localPlaylists.create(cleanTitle, '来自 B 站音源 · DASH 全源本地歌单');
        var playlistId = created && created.id;
        if (!playlistId) throw new Error('创建本地歌单失败');
        var res = await ctx.localPlaylists.addTracks(playlistId, tracks);
        ctx.ui.haptic('success');
        ctx.ui.toast('已存入弥音本地歌单「' + cleanTitle + '」（共 ' + ((res && res.added) || tracks.length) + ' 首）', 3200);
      } catch (err) {
        ctx.ui.toast('写入本地歌单失败：' + ((err && err.message) || '未知错误'), 3200);
      }
    }

    function mapTracks(tracks, actionName) {
      return tracks.map(function (t, idx) {
        return {
          id: t.id || String(idx),
          title: t.title,
          artist: t.artist + (t.album ? ' · ' + t.album : ''),
          coverUrl: t.coverUrl || '',
          badge: t._biliBadge || 'DASH',
          badgeTone: 'accent',
          durationText: formatDuration(t.duration),
          action: actionName,
          payload: { index: idx },
        };
      });
    }

    // ---- Declarative Panel ----
    ctx.registerPanel({
      title: 'B站音源',
      subtitle: '免代理提取高码率 DASH 音轨 · Live / ACG / 多P分集 / 收藏夹',
      getBadge: function () {
        if (auth.sessdata) return { text: auth.uname || 'SESSDATA', tone: 'success' };
        return { text: '免代理直连', tone: 'accent' };
      },
      render: function () {
        var sections = [
          {
            blocks: [
              {
                type: 'segmented',
                id: 'biliTab',
                value: activeTab,
                action: 'switchTab',
                options: [
                  { id: 'ranking', label: '音乐榜' },
                  { id: 'search', label: '搜索' },
                  { id: 'fav', label: 'BV / 收藏夹' },
                  { id: 'settings', label: '设置' },
                ],
              },
            ],
          },
        ];

        if (activeTab === 'ranking') {
          sections.push({
            blocks: [
              {
                type: 'compact-header',
                title: activeZone.label,
                subtitle: '国内免代理直连 · 自动注入 Referer 防盗链 · DASH 192k AAC 原音轨',
                badge: auth.sessdata ? '高音质通道' : '免登录直出',
                tone: 'teal',
                primaryAction: zoneTracks.length
                  ? { label: '播放本榜', action: 'playZoneAll' }
                  : { label: loadingZone ? '加载中…' : '刷新榜单', action: 'reloadZone', loading: loadingZone },
                secondaryAction: zoneTracks.length
                  ? { label: '存本地歌单', action: 'saveZoneLocal' }
                  : undefined,
              },
              {
                type: 'filter-chips',
                items: RANK_ZONES.map(function (z) {
                  return {
                    id: z.id,
                    label: z.label,
                    active: activeZone.id === z.id,
                    action: 'selectZone',
                    payload: { id: z.id },
                  };
                }),
              },
            ],
          });

          if (lastError) {
            sections.push({
              blocks: [{ type: 'notice', tone: 'warning', text: lastError }],
            });
          }

          sections.push({
            blocks: [
              {
                type: 'track-list',
                emptyText: loadingZone ? '正在拉取 B 站音乐区…' : '点击上方「刷新榜单」立即获取音乐区热门音轨',
                items: mapTracks(zoneTracks, 'playZoneTrack'),
              },
            ],
          });
        } else if (activeTab === 'search') {
          sections.push({
            blocks: [
              {
                type: 'search-bar',
                id: 'biliSearch',
                placeholder: '搜索 Live / ACG / 翻唱 / 戏腔，或直接贴 BV 号…',
                value: searchQuery,
                submitLabel: searching ? '搜索中' : '搜索',
                action: 'runSearch',
                clearAction: 'clearSearch',
              },
              {
                type: 'filter-chips',
                title: '快捷搜词',
                items: HOT_KEYWORDS.map(function (kw) {
                  return {
                    id: 'bkw-' + kw,
                    label: kw,
                    action: 'quickSearch',
                    payload: { query: kw },
                  };
                }),
              },
              ...(searchTracks.length
                ? [
                    {
                      type: 'button-row',
                      buttons: [
                        {
                          id: 'biliSaveSearchLocal',
                          label: '将搜索结果存为弥音本地歌单',
                          action: 'saveSearchLocal',
                          variant: 'secondary',
                        },
                      ],
                    },
                  ]
                : []),
              {
                type: 'track-list',
                emptyText: searching
                  ? '正在检索 B 站音频…'
                  : searchQuery
                    ? '未找到匹配音频'
                    : '输入关键词即刻检索，亦已同步接入弥音主搜索栏「B站音频」标签',
                items: mapTracks(searchTracks, 'playSearchTrack'),
              },
            ],
          });
        } else if (activeTab === 'fav') {
          var favBlocks = [
            {
              type: 'text-input',
              id: 'biliFavInput',
              label: '粘贴 BV 号 / b23.tv 链接（自动展开多P）或公开收藏夹 ID (ml...)',
              placeholder: '例如：BV1xx411c7mD、https://b23.tv/xxx 或 ml12345678',
              value: favInput,
              multiline: true,
              rows: 2,
              clearable: true,
              submitLabel: loadingFav ? '解析中…' : '读取分集 / 收藏夹',
              action: 'parseFavOrBv',
            },
          ];
          if (favFolders.length > 0) {
            favBlocks.push({
              type: 'filter-chips',
              title: '我的 B 站收藏夹',
              items: favFolders.map(function (f) {
                return {
                  id: 'ff-' + f.id,
                  label: f.title,
                  count: f.count,
                  action: 'openMyFavFolder',
                  payload: { fid: f.id },
                };
              }),
            });
          }
          sections.push({ blocks: favBlocks });

          if (loadedCollection) {
            sections.push({
              blocks: [
                {
                  type: 'compact-header',
                  title: loadedCollection.title,
                  subtitle: loadedCollection.subtitle,
                  badge: loadedCollection.tracks.length + ' 首',
                  tone: 'indigo',
                  primaryAction: loadedCollection.tracks.length
                    ? { label: '全部播放', action: 'playCollectionAll' }
                    : undefined,
                  secondaryAction: loadedCollection.tracks.length
                    ? { label: '存本地歌单', action: 'saveCollectionLocal' }
                    : undefined,
                },
                {
                  type: 'track-list',
                  emptyText: '暂无可播曲目',
                  items: mapTracks(loadedCollection.tracks, 'playCollectionTrack'),
                },
              ],
            });
          }
        } else if (activeTab === 'settings') {
          sections.push({
            title: '搜索与音质偏好',
            blocks: [
              {
                type: 'toggle',
                id: 'enableSearch',
                label: '接入弥音全局搜索栏',
                sub: '在主搜索页增加「B站音频 (BILI)」分栏',
                value: prefs.enableSearchProvider,
                action: 'toggleSearchProvider',
              },
              {
                type: 'toggle',
                id: 'enableResolver',
                label: '作为灰歌与 Live 补充音源',
                sub: '参与弥音换源与无版权曲目兜底解析',
                value: prefs.enableAudioResolver,
                action: 'toggleAudioResolver',
              },
              {
                type: 'toggle',
                id: 'musicZoneOnly',
                label: '优先限定在 B 站音乐区检索',
                sub: '关闭后可搜全站（含鬼畜/游戏/影视原声）',
                value: prefs.musicZoneOnly,
                action: 'toggleMusicZoneOnly',
              },
              {
                type: 'toggle',
                id: 'smartFilter',
                label: '智能剔除非音乐视频（合集 / 反应 / 教学）',
                sub: '换源与兜底时自动过滤 1 小时循环、Reaction 与超长合集',
                value: prefs.smartMusicFilter,
                action: 'toggleSmartFilter',
              },
              {
                type: 'toggle',
                id: 'preferFlac',
                label: '优先提取 Hi-Res FLAC（视频支持且已填 SESSDATA 时）',
                sub: '未提供或视频无 Hi-Res 时自动回落至 192k AAC (30280)',
                value: prefs.preferFlac,
                action: 'togglePreferFlac',
              },
            ],
          });

          sections.push({
            blocks: [
              {
                type: 'collapsible',
                id: 'biliCookieBox',
                title: '可选：SESSDATA（解锁个人收藏夹与 Hi-Res FLAC）',
                summary: auth.sessdata ? (auth.uname ? '已配置 · ' + auth.uname : '已配置') : '默认免登录',
                blocks: [
                  {
                    type: 'notice',
                    tone: 'info',
                    text: '日常免登录即可畅听 B 站全部公开音轨；仅当需要读取私密收藏夹或尝试大会员 Hi-Res FLAC 音轨时才需填写 SESSDATA。',
                  },
                  {
                    type: 'text-input',
                    id: 'biliSessdata',
                    label: 'SESSDATA 值（仅保存在本地插件隔离存储）',
                    placeholder: '留空即免登录；可从浏览器 bilibili.com Cookie 中复制 SESSDATA 值',
                    value: auth.sessdata,
                    clearable: true,
                    submitLabel: '保存 SESSDATA',
                    action: 'saveSessdata',
                  },
                ],
              },
            ],
          });
        }

        return { sections: sections };
      },

      async onAction(action, payload) {
        var p = payload || {};
        if (action === 'switchTab') {
          activeTab = String(p.value || 'ranking');
          ctx.ui.refreshPanel();
          if (activeTab === 'ranking' && !zoneTracks.length && !loadingZone) {
            void loadZone(activeZone);
          }
          if (activeTab === 'fav' && auth.sessdata && !favFolders.length) {
            void loadUserFavFolders().then(function () { ctx.ui.refreshPanel(); });
          }
          return;
        }
        if (action === 'selectZone') {
          var z = RANK_ZONES[0];
          for (var i = 0; i < RANK_ZONES.length; i += 1) {
            if (RANK_ZONES[i].id === p.id) {
              z = RANK_ZONES[i];
              break;
            }
          }
          await loadZone(z);
          return;
        }
        if (action === 'reloadZone') {
          await loadZone(activeZone);
          return;
        }
        if (action === 'playZoneAll' && zoneTracks.length) {
          await ctx.player.playTracks(zoneTracks, 0);
          return;
        }
        if (action === 'saveZoneLocal') {
          await saveBiliTracksToLocalPlaylist('B站 · ' + activeZone.label, zoneTracks);
          return;
        }
        if (action === 'saveSearchLocal') {
          await saveBiliTracksToLocalPlaylist(searchQuery ? 'B站 · ' + searchQuery : 'B站搜索结果', searchTracks);
          return;
        }
        if (action === 'saveCollectionLocal' && loadedCollection) {
          await saveBiliTracksToLocalPlaylist(loadedCollection.title || 'B站收藏夹', loadedCollection.tracks);
          return;
        }
        if (action === 'playZoneTrack' && zoneTracks.length) {
          await ctx.player.playTracks(zoneTracks, Number(p.index || 0));
          return;
        }
        if (action === 'runSearch' || action === 'quickSearch') {
          searchQuery = String(action === 'quickSearch' ? p.query : p.value || '').trim();
          if (!searchQuery) {
            searchTracks = [];
            ctx.ui.refreshPanel();
            return;
          }
          searching = true;
          ctx.ui.refreshPanel();
          try {
            if (/BV[0-9A-Za-z]{10}|b23\.tv\//i.test(searchQuery)) {
              var expanded = await expandBvidOrUrl(searchQuery);
              searchTracks = expanded ? expanded.tracks : [];
            } else {
              searchTracks = await searchBili(searchQuery, 25, prefs.musicZoneOnly);
            }
          } catch (err) {
            ctx.ui.toast((err && err.message) || '搜索失败');
            searchTracks = [];
          } finally {
            searching = false;
            ctx.ui.refreshPanel();
          }
          return;
        }
        if (action === 'clearSearch') {
          searchQuery = '';
          searchTracks = [];
          ctx.ui.refreshPanel();
          return;
        }
        if (action === 'playSearchTrack' && searchTracks.length) {
          await ctx.player.playTracks(searchTracks, Number(p.index || 0));
          return;
        }
        if (action === 'parseFavOrBv') {
          favInput = String(p.value || '').trim();
          if (!favInput) {
            ctx.ui.toast('请先输入 BV 号、b23 链接或收藏夹 ID');
            return;
          }
          loadingFav = true;
          ctx.ui.refreshPanel();
          try {
            if (/BV[0-9A-Za-z]{10}|b23\.tv\//i.test(favInput)) {
              loadedCollection = await expandBvidOrUrl(favInput);
            } else {
              var fidMatch = /(?:fid=|ml)(\d{4,15})/i.exec(favInput) || /^(\d{4,15})$/.exec(favInput);
              if (!fidMatch) throw new Error('未识别到 BV 号或收藏夹 ml/fid 编号');
              loadedCollection = await fetchFavoritesList(fidMatch[1]);
            }
            if (loadedCollection) {
              ctx.ui.toast('已读取 ' + loadedCollection.tracks.length + ' 首曲目');
            }
          } catch (err) {
            ctx.ui.toast((err && err.message) || '解析失败');
          } finally {
            loadingFav = false;
            ctx.ui.refreshPanel();
          }
          return;
        }
        if (action === 'openMyFavFolder' && p.fid) {
          loadingFav = true;
          ctx.ui.refreshPanel();
          try {
            loadedCollection = await fetchFavoritesList(p.fid);
          } catch (err) {
            ctx.ui.toast((err && err.message) || '读取收藏夹失败');
          } finally {
            loadingFav = false;
            ctx.ui.refreshPanel();
          }
          return;
        }
        if (action === 'playCollectionAll' && loadedCollection && loadedCollection.tracks.length) {
          await ctx.player.playTracks(loadedCollection.tracks, 0);
          return;
        }
        if (action === 'playCollectionTrack' && loadedCollection && loadedCollection.tracks.length) {
          await ctx.player.playTracks(loadedCollection.tracks, Number(p.index || 0));
          return;
        }
        if (action === 'toggleSearchProvider') {
          prefs.enableSearchProvider = !prefs.enableSearchProvider;
          await persistPrefs();
          ctx.ui.refreshPanel();
          return;
        }
        if (action === 'toggleAudioResolver') {
          prefs.enableAudioResolver = !prefs.enableAudioResolver;
          await persistPrefs();
          ctx.ui.refreshPanel();
          return;
        }
        if (action === 'toggleMusicZoneOnly') {
          prefs.musicZoneOnly = !prefs.musicZoneOnly;
          await persistPrefs();
          ctx.ui.refreshPanel();
          return;
        }
        if (action === 'toggleSmartFilter') {
          prefs.smartMusicFilter = !prefs.smartMusicFilter;
          await persistPrefs();
          ctx.ui.refreshPanel();
          return;
        }
        if (action === 'togglePreferFlac') {
          prefs.preferFlac = !prefs.preferFlac;
          streamCache = {};
          await persistPrefs();
          ctx.ui.refreshPanel();
          return;
        }
        if (action === 'saveSessdata') {
          auth.sessdata = String(p.value || '').trim();
          auth.mid = '';
          auth.uname = '';
          wbiState = { mixinKey: '', fetchedAt: 0 };
          streamCache = {};
          if (auth.sessdata) {
            await ensureWbiMixinKey().catch(function () {});
            await loadUserFavFolders().catch(function () {});
          } else {
            favFolders = [];
          }
          await persistAuth();
          ctx.ui.toast(auth.sessdata ? (auth.uname ? '已验证账号：' + auth.uname : '已保存 SESSDATA') : '已清除 SESSDATA');
          ctx.ui.refreshPanel();
          return;
        }
      },
    });
  },
});
