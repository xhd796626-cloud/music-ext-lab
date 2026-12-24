// melune-youtube-music v1.1.0 (melune-ext/v1)
// Local private extension for global catalog search, public playlist reading, and grey-track audio fallback.
// - Zero-login InnerTube WEB_REMIX search + public playlist/video link reader
// - Auto-connects to local MELUNE yt-bridge (http://127.0.0.1:19876 or LAN IP) with 1-Click Isolated Edge Login (no F12!)
// - Multi-client direct waterfall (IOS -> ANDROID_VR -> TVHTML5_SIMPLY_EMBEDDED_PLAYER) paired with 512KB chunked Range streaming
// - Strictly selects audio/mp4 (M4A/AAC, itag 141/140) so Android Media3, iOS AVAudioEngine, and Desktop Symphonia decode natively
// Strict ES2019 (zero optional chaining / nullish coalescing) for Android 6-10 WebView compatibility.

module.exports = defineMelunePlugin({
  async setup(ctx) {
    var STORAGE_PREFS_KEY = 'ytm.prefs.v1';
    var STORAGE_AUTH_KEY = 'ytm.auth.v1';
    var YTM_ORIGIN = 'https://music.youtube.com';
    var YTM_SEARCH_URL = 'https://music.youtube.com/youtubei/v1/search?prettyPrint=false';
    var YTM_BROWSE_URL = 'https://music.youtube.com/youtubei/v1/browse?prettyPrint=false';
    var YT_PLAYER_URL = 'https://www.youtube.com/youtubei/v1/player?prettyPrint=false';
    var YTM_PLAYER_URL = 'https://music.youtube.com/youtubei/v1/player?prettyPrint=false';
    var WEB_REMIX_CLIENT = {
      clientName: 'WEB_REMIX',
      clientVersion: '1.20260708.01.00',
      hl: 'zh-CN',
      gl: 'US',
    };
    var WEB_UA =
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36';
    var SONGS_SEARCH_PARAM = 'EgWKAQIIAWoMEA4QChADEAQQCRAF';

    var CURATED_CHANNELS = [
      { id: 'global-top', label: '欧美热歌', query: 'Global Top Songs Official Audio', color: '#e11d48' },
      { id: 'jpop', label: 'J-Pop 热歌', query: 'J-Pop Official Topic Songs', color: '#2563eb' },
      { id: 'kpop', label: 'K-Pop 热门', query: 'K-Pop Top Hits Official Audio', color: '#7c3aed' },
      { id: 'acg', label: 'ACG 动漫', query: 'Anime Opening OST Official Audio', color: '#0891b2' },
      { id: 'mandopop', label: '华语金曲', query: '周杰伦 王菲 陈奕迅 精选', color: '#ea580c' },
      { id: 'lofi', label: 'Lo-Fi 轻音', query: 'Lofi Beats Instrumental Study', color: '#059669' },
    ];
    var HOT_KEYWORDS = ['Taylor Swift', 'YOASOBI', 'Billie Eilish', '周杰伦', '米津玄師', 'The Weeknd', 'NewJeans', 'Aimer'];

    var NOISE_PENALTY_RE =
      /\b(cover|reaction|karaoke|instrumental|tutorial|lesson|piano\s*cover|guitar\s*cover|drum\s*cover|nightcore|slowed|reverb|sped\s*up|8d\s*audio|1\s*hour|10\s*hours|loop|mashup|remix|dj|parody|shorts)\b|翻唱|伴奏|反应|教学|钢琴版|吉他版|循环|合集|串烧|纯音乐/i;

    // ---- Pure-JS SHA-1 for optional Google SAPISIDHASH ----
    function pureSha1Hex(input) {
      var str = unescape(encodeURIComponent(String(input || '')));
      var msgLen = str.length;
      var words = [];
      for (var i = 0; i < msgLen; i += 1) {
        words[i >> 2] = (words[i >> 2] || 0) | ((str.charCodeAt(i) & 0xff) << (24 - (i % 4) * 8));
      }
      words[msgLen >> 2] = (words[msgLen >> 2] || 0) | (0x80 << (24 - (msgLen % 4) * 8));
      var totalWords = (((msgLen + 8) >> 6) + 1) * 16;
      for (var p = 0; p < totalWords; p += 1) {
        if (words[p] === undefined) words[p] = 0;
      }
      var bitLen = msgLen * 8;
      words[totalWords - 2] = Math.floor(bitLen / 4294967296);
      words[totalWords - 1] = bitLen & 0xffffffff;

      function rol(n, s) {
        return (n << s) | (n >>> (32 - s));
      }

      var h0 = 0x67452301;
      var h1 = 0xefcdab89;
      var h2 = 0x98badcfe;
      var h3 = 0x10325476;
      var h4 = 0xc3d2e1f0;
      var w = new Array(80);

      for (var chunk = 0; chunk < totalWords; chunk += 16) {
        for (var j = 0; j < 16; j += 1) w[j] = words[chunk + j] | 0;
        for (var t = 16; t < 80; t += 1) w[t] = rol(w[t - 3] ^ w[t - 8] ^ w[t - 14] ^ w[t - 16], 1);

        var a = h0;
        var b = h1;
        var c = h2;
        var d = h3;
        var e = h4;

        for (var r = 0; r < 80; r += 1) {
          var f = 0;
          var k = 0;
          if (r < 20) {
            f = (b & c) | (~b & d);
            k = 0x5a827999;
          } else if (r < 40) {
            f = b ^ c ^ d;
            k = 0x6ed9eba1;
          } else if (r < 60) {
            f = (b & c) | (b & d) | (c & d);
            k = 0x8f1bbcdc;
          } else {
            f = b ^ c ^ d;
            k = 0xca62c1d6;
          }
          var temp = (rol(a, 5) + f + e + k + w[r]) | 0;
          e = d;
          d = c;
          c = rol(b, 30);
          b = a;
          a = temp;
        }

        h0 = (h0 + a) | 0;
        h1 = (h1 + b) | 0;
        h2 = (h2 + c) | 0;
        h3 = (h3 + d) | 0;
        h4 = (h4 + e) | 0;
      }

      var hashes = [h0, h1, h2, h3, h4];
      var out = '';
      for (var z = 0; z < hashes.length; z += 1) {
        var v = (hashes[z] >>> 0).toString(16);
        while (v.length < 8) v = '0' + v;
        out += v;
      }
      return out;
    }

    function normalizeCookieInput(raw) {
      var s = String(raw || '').trim();
      if (!s) return '';
      s = s.replace(/^cookie\s*:\s*/i, '');
      s = s.replace(/[\r\n]+/g, '; ');
      s = s.replace(/\s*;\s*/g, '; ').replace(/^;\s*|\s*;$/g, '');
      return s.trim();
    }

    function extractCookieValue(cookieStr, key) {
      var parts = String(cookieStr || '').split(';');
      for (var i = 0; i < parts.length; i += 1) {
        var seg = parts[i].trim();
        var eq = seg.indexOf('=');
        if (eq > 0 && seg.slice(0, eq).trim() === key) {
          return seg.slice(eq + 1).trim();
        }
      }
      return '';
    }

    function buildOptionalAuthHeaders(cookieStr, origin) {
      var raw = normalizeCookieInput(cookieStr);
      if (!raw) return {};
      var orig = origin || YTM_ORIGIN;
      var sapisid = extractCookieValue(raw, 'SAPISID');
      var s1p = extractCookieValue(raw, '__Secure-1PAPISID');
      var s3p = extractCookieValue(raw, '__Secure-3PAPISID');
      var h = { Cookie: raw };
      var ts = Math.floor(Date.now() / 1000);
      var tokens = [];
      if (sapisid || s3p) {
        tokens.push('SAPISIDHASH ' + ts + '_' + pureSha1Hex(ts + ' ' + (sapisid || s3p) + ' ' + orig));
      }
      if (s1p) {
        tokens.push('SAPISID1PHASH ' + ts + '_' + pureSha1Hex(ts + ' ' + s1p + ' ' + orig));
      }
      if (s3p) {
        tokens.push('SAPISID3PHASH ' + ts + '_' + pureSha1Hex(ts + ' ' + s3p + ' ' + orig));
      }
      if (tokens.length) {
        h.Authorization = tokens.join(' ');
        h.Origin = orig;
        h['X-Origin'] = orig;
        h['X-Goog-AuthUser'] = '0';
      }
      return h;
    }

    function normalizeCmp(s) {
      return String(s || '')
        .toLowerCase()
        .replace(/\([^)]*\)|\[[^\]]*\]|（[^）]*）|【[^】]*】/g, '')
        .replace(/\s*-\s*topic$/i, '')
        .replace(/[\s\-_'".,·•!！?？/\\]+/g, '')
        .trim();
    }

    function formatDuration(sec) {
      var n = Math.max(0, Math.floor(Number(sec) || 0));
      if (!n) return '';
      var m = Math.floor(n / 60);
      var s = n % 60;
      return m + ':' + (s < 10 ? '0' + s : String(s));
    }

    function parseDurationText(text) {
      var s = String(text || '').trim();
      var m = /^(?:(\d+):)?(\d{1,2}):(\d{2})$/.exec(s);
      if (!m) return 0;
      return Number(m[1] || 0) * 3600 + Number(m[2] || 0) * 60 + Number(m[3] || 0);
    }

    function runsText(obj) {
      if (!obj) return '';
      if (typeof obj.simpleText === 'string') return obj.simpleText;
      if (Array.isArray(obj.runs)) {
        return obj.runs.map(function (r) { return (r && r.text) || ''; }).join('');
      }
      return '';
    }

    function bestThumbnail(thumbObj, videoId) {
      var list = thumbObj && Array.isArray(thumbObj.thumbnails) ? thumbObj.thumbnails : [];
      if (list.length) {
        var last = list[list.length - 1];
        if (last && last.url) {
          var u = String(last.url);
          if (u.indexOf('//') === 0) u = 'https:' + u;
          return u.replace(/=w\d+-h\d+[^&]*/i, '=w544-h544-l90-rj');
        }
      }
      if (videoId) {
        return 'https://i.ytimg.com/vi/' + encodeURIComponent(videoId) + '/hqdefault.jpg';
      }
      return '';
    }

    // ---- State ----
    var prefs = await ctx.storage.get(STORAGE_PREFS_KEY, {
      enableSearchProvider: true,
      enableAudioResolver: true,
      songsOnlyFilter: true,
      strictNoiseFilter: true,
      fallbackEndpoint: '',
    });
    var auth = await ctx.storage.get(STORAGE_AUTH_KEY, {
      cookie: '',
    });

    var activeTab = 'explore'; // 'explore' | 'search' | 'link' | 'settings'
    var selectedChannel = CURATED_CHANNELS[0];
    var channelTracks = [];
    var loadingChannel = false;
    var lastError = '';

    var searchQuery = '';
    var searching = false;
    var searchTracks = [];

    var linkInput = '';
    var parsingLink = false;
    var linkPlaylist = null; // { title, subtitle, tracks }
    var DEFAULT_LOCAL_BRIDGE = 'http://127.0.0.1:19876';
    var visitorData = '';
    var lastBotGateReason = '';
    var lastBotToastAt = 0;
    var bridgeHealthInfo = null;
    var bridgeAuthRunning = false;
    var bridgeAuthMessage = '';
    var bridgePollTimer = null;
    var diagRunning = false;
    var diagTone = 'info';
    var diagSummary = '';
    var diagSteps = [];

    // Memory stream cache { [videoId]: { url, headers, quality, sourceTag, expiresAt } }
    var streamCache = {};

    async function persistPrefs() {
      await ctx.storage.set(STORAGE_PREFS_KEY, prefs);
    }

    async function persistAuth() {
      await ctx.storage.set(STORAGE_AUTH_KEY, auth);
    }

    // ---- InnerTube JSON Parser for YTM Track Rows ----
    function parseResponsiveTrackItem(renderer) {
      if (!renderer || typeof renderer !== 'object') return null;
      var videoId =
        (renderer.playlistItemData && renderer.playlistItemData.videoId) ||
        (renderer.overlay &&
          renderer.overlay.musicItemThumbnailOverlayRenderer &&
          renderer.overlay.musicItemThumbnailOverlayRenderer.content &&
          renderer.overlay.musicItemThumbnailOverlayRenderer.content.musicPlayButtonRenderer &&
          renderer.overlay.musicItemThumbnailOverlayRenderer.content.musicPlayButtonRenderer.playNavigationEndpoint &&
          renderer.overlay.musicItemThumbnailOverlayRenderer.content.musicPlayButtonRenderer.playNavigationEndpoint.watchEndpoint &&
          renderer.overlay.musicItemThumbnailOverlayRenderer.content.musicPlayButtonRenderer.playNavigationEndpoint.watchEndpoint.videoId) ||
        '';

      var cols = Array.isArray(renderer.flexColumns) ? renderer.flexColumns : [];
      var col0 =
        cols[0] &&
        cols[0].musicResponsiveListItemFlexColumnRenderer &&
        cols[0].musicResponsiveListItemFlexColumnRenderer.text;
      if (!videoId && col0 && Array.isArray(col0.runs)) {
        for (var r = 0; r < col0.runs.length; r += 1) {
          var we = col0.runs[r] && col0.runs[r].navigationEndpoint && col0.runs[r].navigationEndpoint.watchEndpoint;
          if (we && we.videoId) {
            videoId = we.videoId;
            break;
          }
        }
      }
      if (!videoId || !/^[A-Za-z0-9_-]{11}$/.test(videoId)) return null;

      var title = runsText(col0).trim();
      if (!title) return null;

      var col1 =
        cols[1] &&
        cols[1].musicResponsiveListItemFlexColumnRenderer &&
        cols[1].musicResponsiveListItemFlexColumnRenderer.text;
      var metaParts = [];
      if (col1 && Array.isArray(col1.runs)) {
        var cur = '';
        for (var i = 0; i < col1.runs.length; i += 1) {
          var txt = String((col1.runs[i] && col1.runs[i].text) || '');
          if (txt.trim() === '•' || txt.trim() === '·') {
            if (cur.trim()) metaParts.push(cur.trim());
            cur = '';
          } else {
            cur += txt;
          }
        }
        if (cur.trim()) metaParts.push(cur.trim());
      }

      // Filter out leading type tags like "Song" / "歌曲" / "Video" / "视频"
      var cleanMeta = metaParts.filter(function (part) {
        return !/^(song|video|歌曲|视频|single|单曲|ep|album|专辑)$/i.test(part);
      });

      var duration = 0;
      var nonDurParts = [];
      for (var k = 0; k < cleanMeta.length; k += 1) {
        var dSec = parseDurationText(cleanMeta[k]);
        if (dSec > 0) {
          duration = dSec;
        } else if (!/^\d[\d,.]*\s*(?:views|plays|次播放|次观看|万次)/i.test(cleanMeta[k])) {
          nonDurParts.push(cleanMeta[k]);
        }
      }

      if (!duration && Array.isArray(renderer.fixedColumns)) {
        for (var f = 0; f < renderer.fixedColumns.length; f += 1) {
          var ftxt = runsText(
            renderer.fixedColumns[f] &&
              renderer.fixedColumns[f].musicResponsiveListItemFixedColumnRenderer &&
              renderer.fixedColumns[f].musicResponsiveListItemFixedColumnRenderer.text,
          );
          var fd = parseDurationText(ftxt);
          if (fd > 0) {
            duration = fd;
            break;
          }
        }
      }

      var rawArtist = nonDurParts[0] || 'YouTube Music';
      var isTopic = /\s*-\s*topic$/i.test(rawArtist);
      var artist = rawArtist.replace(/\s*-\s*topic$/i, '').trim() || 'YouTube Music';
      var album = nonDurParts.length > 1 ? nonDurParts[1] : '';
      var thumbObj =
        renderer.thumbnail &&
        renderer.thumbnail.musicThumbnailRenderer &&
        renderer.thumbnail.musicThumbnailRenderer.thumbnail;

      return {
        id: 'ytm_' + videoId,
        hash: '',
        title: title,
        artist: artist,
        album: album,
        duration: duration,
        coverUrl: bestThumbnail(thumbObj, videoId),
        sourcePluginId: 'melune-youtube-music',
        lyricsMode: 'unsupported',
        _ytmVideoId: videoId,
        _ytmIsTopic: isTopic || Boolean(album),
      };
    }

    function parseCardShelfTopSong(card) {
      if (!card || typeof card !== 'object') return null;
      var vid =
        card.onTap &&
        card.onTap.watchEndpoint &&
        card.onTap.watchEndpoint.videoId;
      if (!vid || !/^[A-Za-z0-9_-]{11}$/.test(vid)) return null;
      var title = runsText(card.title).trim();
      if (!title) return null;
      var subText = runsText(card.subtitle).trim();
      var segs = subText.split(/\s*[•·]\s*/).filter(Boolean);
      var clean = segs.filter(function (s) {
        return !/^(song|video|歌曲|视频)$/i.test(s);
      });
      var dur = 0;
      var rest = [];
      for (var i = 0; i < clean.length; i += 1) {
        var ds = parseDurationText(clean[i]);
        if (ds > 0) dur = ds;
        else rest.push(clean[i]);
      }
      var thumbObj =
        card.thumbnail &&
        card.thumbnail.musicThumbnailRenderer &&
        card.thumbnail.musicThumbnailRenderer.thumbnail;
      return {
        id: 'ytm_' + vid,
        hash: '',
        title: title,
        artist: (rest[0] || 'YouTube Music').replace(/\s*-\s*topic$/i, '').trim(),
        album: rest[1] || '',
        duration: dur,
        coverUrl: bestThumbnail(thumbObj, vid),
        sourcePluginId: 'melune-youtube-music',
        lyricsMode: 'unsupported',
        _ytmVideoId: vid,
        _ytmIsTopic: true,
      };
    }

    function collectTracksFromInnerTubeTree(root, maxCount) {
      var out = [];
      var seen = {};
      var limit = maxCount || 50;
      var visited = 0;

      function walk(node, depth) {
        if (!node || typeof node !== 'object' || depth > 22 || visited > 30000 || out.length >= limit) return;
        visited += 1;
        if (Array.isArray(node)) {
          for (var i = 0; i < node.length; i += 1) walk(node[i], depth + 1);
          return;
        }
        if (node.musicCardShelfRenderer) {
          var topSong = parseCardShelfTopSong(node.musicCardShelfRenderer);
          if (topSong && !seen[topSong._ytmVideoId]) {
            seen[topSong._ytmVideoId] = true;
            out.push(topSong);
          }
        }
        if (node.musicResponsiveListItemRenderer) {
          var rowSong = parseResponsiveTrackItem(node.musicResponsiveListItemRenderer);
          if (rowSong && !seen[rowSong._ytmVideoId]) {
            seen[rowSong._ytmVideoId] = true;
            out.push(rowSong);
          }
          return;
        }
        var keys = Object.keys(node);
        for (var k = 0; k < keys.length; k += 1) {
          var v = node[keys[k]];
          if (v && typeof v === 'object') walk(v, depth + 1);
        }
      }

      walk(root, 0);
      return out;
    }

    // ---- InnerTube Search ----
    async function searchYtm(query, songsOnly, limit) {
      var kw = String(query || '').trim();
      if (!kw) return [];
      var headers = Object.assign(
        {
          'User-Agent': WEB_UA,
          Origin: YTM_ORIGIN,
          Referer: YTM_ORIGIN + '/',
          'X-YouTube-Client-Name': '67',
          'X-YouTube-Client-Version': WEB_REMIX_CLIENT.clientVersion,
          'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
        },
        buildOptionalAuthHeaders(auth.cookie, YTM_ORIGIN),
      );
      var body = {
        context: { client: WEB_REMIX_CLIENT },
        query: kw,
      };
      if (songsOnly) {
        body.params = SONGS_SEARCH_PARAM;
      }
      var res = await ctx.http.postJson(YTM_SEARCH_URL, body, headers, 12000);
      if (!res || res.status < 200 || res.status >= 400 || !res.json) {
        throw new Error('YouTube Music 搜索失败 (HTTP ' + (res ? res.status : '网络不可达，请确认代理') + ')');
      }
      if (res.json.responseContext && res.json.responseContext.visitorData) {
        visitorData = String(res.json.responseContext.visitorData);
      }
      var tracks = collectTracksFromInnerTubeTree(res.json, limit || 30);
      if (!tracks.length && songsOnly) {
        // Fallback to unfiltered music search for live/niche queries
        var res2 = await ctx.http.postJson(
          YTM_SEARCH_URL,
          { context: { client: WEB_REMIX_CLIENT }, query: kw },
          headers,
          12000,
        );
        if (res2 && res2.json) {
          tracks = collectTracksFromInnerTubeTree(res2.json, limit || 30);
        }
      }
      return tracks;
    }

    // ---- Public Playlist / Video Link Reader ----
    function parseYtmLinkInput(raw) {
      var text = String(raw || '').trim();
      if (!text) return null;
      var listMatch = /[?&]list=([A-Za-z0-9_-]{10,80})/i.exec(text);
      if (listMatch) return { kind: 'playlist', listId: listMatch[1] };
      var vMatch =
        /(?:[?&]v=|youtu\.be\/|\/shorts\/|\/embed\/)([A-Za-z0-9_-]{11})/i.exec(text) ||
        /^([A-Za-z0-9_-]{11})$/.exec(text);
      if (vMatch) return { kind: 'video', videoId: vMatch[1] };
      return null;
    }

    async function fetchPublicPlaylist(listId) {
      var browseId = String(listId || '').indexOf('VL') === 0 ? listId : 'VL' + listId;
      var headers = Object.assign(
        {
          'User-Agent': WEB_UA,
          Origin: YTM_ORIGIN,
          Referer: YTM_ORIGIN + '/',
          'X-YouTube-Client-Name': '67',
          'X-YouTube-Client-Version': WEB_REMIX_CLIENT.clientVersion,
          'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
        },
        buildOptionalAuthHeaders(auth.cookie, YTM_ORIGIN),
      );
      var res = await ctx.http.postJson(
        YTM_BROWSE_URL,
        { context: { client: WEB_REMIX_CLIENT }, browseId: browseId },
        headers,
        14000,
      );
      if (!res || res.status < 200 || res.status >= 400 || !res.json) {
        throw new Error('读取公开歌单失败 (HTTP ' + (res ? res.status : '网络错误') + ')');
      }
      var tracks = collectTracksFromInnerTubeTree(res.json, 120);
      var hdr =
        (res.json.header &&
          (res.json.header.musicDetailHeaderRenderer ||
            res.json.header.musicEditablePlaylistDetailHeaderRenderer &&
              res.json.header.musicEditablePlaylistDetailHeaderRenderer.header &&
              res.json.header.musicEditablePlaylistDetailHeaderRenderer.header.musicDetailHeaderRenderer ||
            res.json.header.musicResponsiveHeaderRenderer)) ||
        null;
      var title = (hdr && runsText(hdr.title).trim()) || 'YouTube Music 歌单';
      var sub = (hdr && runsText(hdr.subtitle).trim()) || tracks.length + ' 首曲目';
      return { title: title, subtitle: sub, tracks: tracks };
    }

    // ---- Audio Stream Selection: STRICTLY audio/mp4 (M4A/AAC) for 4-Platform Native Decode ----
    function extractExpireMs(url) {
      var m = /[?&]expire=(\d{9,12})/i.exec(String(url || ''));
      if (!m) return Date.now() + 20 * 60 * 1000;
      return Math.max(Date.now() + 60 * 1000, Number(m[1]) * 1000 - 120 * 1000);
    }

    function selectBestM4aFormat(streamingData) {
      if (!streamingData || typeof streamingData !== 'object') return null;
      var pool = [];
      if (Array.isArray(streamingData.adaptiveFormats)) {
        pool = pool.concat(streamingData.adaptiveFormats);
      }
      if (Array.isArray(streamingData.formats)) {
        pool = pool.concat(streamingData.formats);
      }
      var m4aCandidates = [];
      for (var i = 0; i < pool.length; i += 1) {
        var f = pool[i];
        if (!f || typeof f !== 'object') continue;
        var url = String(f.url || '').trim();
        if (!/^https?:\/\//i.test(url)) continue;
        var mime = String(f.mimeType || f.mime_type || '').toLowerCase();
        // STRICT RULE: Desktop Symphonia supports aac/isomp4 and does NOT enable webm/opus!
        var isAudioMp4 = mime.indexOf('audio/mp4') !== -1 || (mime.indexOf('audio/') === 0 && mime.indexOf('mp4a') !== -1);
        if (!isAudioMp4) continue;
        m4aCandidates.push({
          itag: Number(f.itag || 0),
          bitrate: Number(f.bitrate || f.averageBitrate || 0),
          url: url,
          mimeType: mime,
        });
      }
      if (!m4aCandidates.length) return null;

      // Priority: itag 141 (256k AAC) > itag 140 (128k AAC) > highest bitrate audio/mp4
      m4aCandidates.sort(function (a, b) {
        var rankA = a.itag === 141 ? 3 : a.itag === 140 ? 2 : 1;
        var rankB = b.itag === 141 ? 3 : b.itag === 140 ? 2 : 1;
        if (rankB !== rankA) return rankB - rankA;
        return b.bitrate - a.bitrate;
      });
      return m4aCandidates[0];
    }

    async function tryPlayerClient(videoId, clientCfg) {
      var headers = {
        'User-Agent': clientCfg.userAgent,
        'Content-Type': 'application/json',
        'X-YouTube-Client-Name': String(clientCfg.clientNum),
        'X-YouTube-Client-Version': clientCfg.client.clientVersion,
      };
      if (visitorData) {
        headers['X-Goog-Visitor-Id'] = visitorData;
      }
      if (clientCfg.useAuth && auth.cookie) {
        var authH = buildOptionalAuthHeaders(auth.cookie, clientCfg.origin || YTM_ORIGIN);
        var ak = Object.keys(authH);
        for (var i = 0; i < ak.length; i += 1) headers[ak[i]] = authH[ak[i]];
      }
      var clientCopy = Object.assign({}, clientCfg.client);
      if (visitorData) clientCopy.visitorData = visitorData;
      var payload = {
        context: {
          client: clientCopy,
        },
        videoId: videoId,
        contentCheckOk: true,
        racyCheckOk: true,
      };
      if (clientCfg.thirdParty) {
        payload.context.thirdParty = clientCfg.thirdParty;
      }
      var res = await ctx.http.postJson(clientCfg.endpoint || YT_PLAYER_URL, payload, headers, 12000);
      if (!res || res.status < 200 || res.status >= 400 || !res.json) return null;
      var playStatus = res.json.playabilityStatus && res.json.playabilityStatus.status;
      var playReason = (res.json.playabilityStatus && res.json.playabilityStatus.reason) || '';
      if (playStatus === 'LOGIN_REQUIRED' && /bot|sign in|机器人|请登录|验证/i.test(playReason || 'bot')) {
        lastBotGateReason = playReason || 'LOGIN_REQUIRED';
      }
      if (playStatus && playStatus !== 'OK' && !res.json.streamingData) return null;
      var best = selectBestM4aFormat(res.json.streamingData);
      if (!best) return null;
      var quality = best.itag === 141 || best.bitrate >= 220000 ? '320' : '128';
      var brKbps = best.bitrate ? Math.round(best.bitrate / 1000) : quality === '320' ? 256 : 128;
      return {
        url: best.url,
        headers: { 'User-Agent': clientCfg.userAgent },
        quality: quality,
        sourceTag: 'YouTube Music · AAC ' + brKbps + 'k',
        sourcePlatform: 'youtube-music',
        externalId: videoId,
        videoDetails: res.json.videoDetails || null,
        expiresAt: extractExpireMs(best.url),
      };
    }

    function getBridgeCandidateBase() {
      var ep = String(prefs.fallbackEndpoint || '').trim().replace(/\/+$/, '');
      if (ep && /^https?:\/\//i.test(ep)) return ep;
      return DEFAULT_LOCAL_BRIDGE;
    }

    async function probeBridgeHealth(baseUrl) {
      var target = String(baseUrl || '').trim().replace(/\/+$/, '');
      if (!target || target.indexOf('{id}') !== -1) return null;
      var res = await ctx.http.getJson(target + '/health', {}, 1800).catch(function () { return null; });
      if (res && res.ok && res.service === 'melune-yt-bridge') {
        bridgeHealthInfo = res;
        return res;
      }
      bridgeHealthInfo = null;
      return null;
    }

    function stopBridgeAuthPoll() {
      if (bridgePollTimer) {
        clearInterval(bridgePollTimer);
        bridgePollTimer = null;
      }
    }

    async function startBridgeOneClickLogin() {
      var base = getBridgeCandidateBase();
      var health = await probeBridgeHealth(base);
      if (!health) {
        ctx.ui.toast('未检测到本地 yt-bridge（127.0.0.1:19876），请先启动本机桥接服务', 3600);
        ctx.ui.refreshPanel();
        return;
      }
      bridgeAuthRunning = true;
      bridgeAuthMessage = '正在本机拉起独立小号登录窗口…';
      ctx.ui.refreshPanel();
      try {
        var res = await ctx.http.postJson(base + '/auth/login', {}, { 'Content-Type': 'application/json' }, 8000);
        var body = (res && res.json) || {};
        if (!res || res.status >= 400 || !body.ok) {
          bridgeAuthRunning = false;
          bridgeAuthMessage = body.error || '拉起独立登录窗口失败';
          ctx.ui.toast(bridgeAuthMessage, 3600);
          ctx.ui.refreshPanel();
          return;
        }
        bridgeAuthMessage = body.message || '独立登录窗口已弹出，请登录谷歌小号（完成后自动关闭并保存）…';
        ctx.ui.toast('独立登录窗口已弹出，请登录非主力谷歌小号', 3200);
        ctx.ui.refreshPanel();

        stopBridgeAuthPoll();
        var started = Date.now();
        bridgePollTimer = setInterval(async function () {
          if (Date.now() - started > 280000) {
            stopBridgeAuthPoll();
            bridgeAuthRunning = false;
            bridgeAuthMessage = '登录等待超时，可重新点击登录';
            ctx.ui.refreshPanel();
            return;
          }
          var st = await ctx.http.getJson(base + '/auth/status', {}, 2200).catch(function () { return null; });
          if (!st) return;
          if (st.status === 'authenticated' && st.hasValidCookies) {
            stopBridgeAuthPoll();
            bridgeAuthRunning = false;
            bridgeAuthMessage = st.message || '小号登录态已自动托管保存';
            streamCache = {};
            lastBotGateReason = '';
            await probeBridgeHealth(base);
            ctx.ui.toast('小号登录成功！cookies.txt 已自动保存，正在验证出流…', 3200);
            ctx.ui.refreshPanel();
            await runDiagnostic();
          } else if (st.status === 'error' || st.status === 'idle') {
            stopBridgeAuthPoll();
            bridgeAuthRunning = false;
            bridgeAuthMessage = st.message || '登录窗口已关闭';
            await probeBridgeHealth(base);
            ctx.ui.refreshPanel();
          }
        }, 2000);
      } catch (err) {
        bridgeAuthRunning = false;
        bridgeAuthMessage = (err && err.message) || '无法连接本地 yt-bridge';
        ctx.ui.toast(bridgeAuthMessage, 3200);
        ctx.ui.refreshPanel();
      }
    }

    async function logoutBridgeCookies() {
      stopBridgeAuthPoll();
      bridgeAuthRunning = false;
      var base = getBridgeCandidateBase();
      await ctx.http.postJson(base + '/auth/logout', {}, { 'Content-Type': 'application/json' }, 4000).catch(function () { return null; });
      streamCache = {};
      bridgeAuthMessage = '已清除本地桥接登录态';
      await probeBridgeHealth(base);
      ctx.ui.toast('已退出并清除桥接登录态');
      ctx.ui.refreshPanel();
    }

    async function tryMeluneYtBridge(videoId, baseUrl) {
      var ep = String(baseUrl || '').trim().replace(/\/+$/, '');
      if (!ep || !/^https?:\/\//i.test(ep) || ep.indexOf('{id}') !== -1) return null;
      var res = await ctx.http
        .postJson(
          ep + '/yt',
          { videoId: videoId, cookie: auth.cookie || '' },
          { 'Content-Type': 'application/json' },
          24000,
        )
        .catch(function () { return null; });
      if (!res || !res.json) return null;
      if (res.status >= 200 && res.status < 300 && typeof res.json.url === 'string' && /^https?:\/\//i.test(res.json.url)) {
        var br = Number(res.json.bitrate || 0);
        var q = br >= 220000 || String(res.json.itag || '') === '141' ? '320' : '128';
        var brK = br ? Math.round(br / 1000) : q === '320' ? 256 : 128;
        return {
          url: res.json.url,
          headers: res.json.headers && typeof res.json.headers === 'object' ? res.json.headers : undefined,
          quality: q,
          sourceTag: 'YTM 桥接 · AAC ' + brK + 'k',
          sourcePlatform: 'youtube-music',
          externalId: videoId,
          videoDetails: {
            title: res.json.title || '',
            author: res.json.author || '',
            lengthSeconds: res.json.duration || 0,
          },
          expiresAt: extractExpireMs(res.json.url),
        };
      }
      if (res.json.botGate) {
        lastBotGateReason = String(res.json.error || 'LOGIN_REQUIRED');
      }
      return null;
    }

    async function tryFallbackEndpoint(videoId) {
      var configuredEp = String(prefs.fallbackEndpoint || '').trim().replace(/\/+$/, '');
      // 1. Try MELUNE yt-bridge protocol (POST /yt with Cookie forwarding) on configured or default local bridge
      var bridgeTargets = [];
      if (configuredEp && /^https?:\/\//i.test(configuredEp) && configuredEp.indexOf('{id}') === -1) {
        bridgeTargets.push(configuredEp);
      }
      if (bridgeTargets.indexOf(DEFAULT_LOCAL_BRIDGE) === -1) {
        bridgeTargets.push(DEFAULT_LOCAL_BRIDGE);
      }
      for (var b = 0; b < bridgeTargets.length; b += 1) {
        var bRes = await tryMeluneYtBridge(videoId, bridgeTargets[b]).catch(function () { return null; });
        if (bRes && bRes.url) return bRes;
      }

      if (!configuredEp || !/^https?:\/\//i.test(configuredEp)) return null;
      var ep = configuredEp;

      var urlsToTry = [];
      if (ep.indexOf('{id}') !== -1) {
        urlsToTry.push(ep.replace(/\{id\}/g, encodeURIComponent(videoId)));
      } else {
        urlsToTry.push(ep + '/streams/' + encodeURIComponent(videoId));
        urlsToTry.push(ep + '/api/v1/videos/' + encodeURIComponent(videoId));
      }

      for (var i = 0; i < urlsToTry.length; i += 1) {
        var data = await ctx.http.getJson(urlsToTry[i], { 'User-Agent': WEB_UA }, 10000).catch(function () { return null; });
        if (!data || typeof data !== 'object') continue;

        // Custom JSON direct response: { url: 'https://...', headers?, bitrate? }
        if (typeof data.url === 'string' && /^https?:\/\//i.test(data.url)) {
          return {
            url: data.url,
            headers: data.headers && typeof data.headers === 'object' ? data.headers : undefined,
            quality: Number(data.bitrate || 0) >= 220000 ? '320' : '128',
            sourceTag: 'YTM 备用解析 · M4A',
            sourcePlatform: 'youtube-music',
            externalId: videoId,
            expiresAt: extractExpireMs(data.url),
          };
        }

        // Piped format: data.audioStreams[]
        var streams = Array.isArray(data.audioStreams)
          ? data.audioStreams
          : Array.isArray(data.adaptiveFormats)
            ? data.adaptiveFormats
            : [];
        var m4a = [];
        for (var j = 0; j < streams.length; j += 1) {
          var s = streams[j];
          if (!s || typeof s.url !== 'string' || !/^https?:\/\//i.test(s.url)) continue;
          var mime = String(s.mimeType || s.type || '').toLowerCase();
          var fmt = String(s.format || '').toLowerCase();
          if (mime.indexOf('audio/mp4') !== -1 || mime.indexOf('mp4a') !== -1 || fmt === 'm4a') {
            m4a.push({
              url: s.url,
              bitrate: Number(s.bitrate || 0),
              itag: Number(s.itag || 0),
            });
          }
        }
        if (m4a.length) {
          m4a.sort(function (a, b) { return b.bitrate - a.bitrate; });
          var top = m4a[0];
          return {
            url: top.url,
            quality: top.bitrate >= 220000 ? '320' : '128',
            sourceTag: 'YTM 备用解析 · AAC',
            sourcePlatform: 'youtube-music',
            externalId: videoId,
            expiresAt: extractExpireMs(top.url),
          };
        }
      }
      return null;
    }

    async function resolveVideoAudio(videoId) {
      var cleanId = String(videoId || '').trim();
      if (!/^[A-Za-z0-9_-]{11}$/.test(cleanId)) return null;

      var cached = streamCache[cleanId];
      if (cached && cached.url && cached.expiresAt > Date.now()) {
        return cached;
      }

      var iosBaseClient = {
        clientName: 'IOS',
        clientVersion: '20.22.1',
        deviceMake: 'Apple',
        deviceModel: 'iPhone16,2',
        osName: 'iPhone',
        osVersion: '18.5.0.22F76',
        hl: 'zh-CN',
        gl: 'US',
      };
      var iosUa = 'com.google.ios.youtube/20.22.1 (iPhone16,2; U; CPU iOS 18_5 like Mac OS X;)';
      var vrClientCfg = {
        name: 'ANDROID_VR',
        endpoint: YT_PLAYER_URL,
        clientNum: 28,
        useAuth: false,
        userAgent:
          'com.google.android.apps.youtube.vr.oculus/1.65.10 (Linux; U; Android 12L; eureka-user Build/SQ3A.220605.009.A1) gzip',
        client: {
          clientName: 'ANDROID_VR',
          clientVersion: '1.65.10',
          deviceMake: 'Oculus',
          deviceModel: 'Quest 3',
          osName: 'Android',
          osVersion: '12L',
          androidSdkVersion: 32,
          hl: 'zh-CN',
          gl: 'US',
        },
      };
      var tvClientCfg = {
        name: 'TV_EMBEDDED',
        endpoint: YT_PLAYER_URL,
        clientNum: 85,
        useAuth: false,
        userAgent: 'Mozilla/5.0 (ChromiumStylePlatform) Cobalt/Version',
        client: {
          clientName: 'TVHTML5_SIMPLY_EMBEDDED_PLAYER',
          clientVersion: '2.0',
          hl: 'zh-CN',
          gl: 'US',
        },
        thirdParty: {
          embedUrl: 'https://www.youtube.com/',
        },
      };

      // When user configured a browser Cookie OR local/LAN yt-bridge already holds valid cookies.txt, try yt-bridge FIRST
      // because native IOS InnerTube clients ignore browser Cookies while yt-dlp honors them + JS challenges!
      var bridgeHasCookies = Boolean(bridgeHealthInfo && bridgeHealthInfo.hasValidCookies);
      if (auth.cookie || bridgeHasCookies) {
        var bridgeEp = getBridgeCandidateBase();
        var bridgeFirst = await tryMeluneYtBridge(cleanId, bridgeEp).catch(function () { return null; });
        if (bridgeFirst && bridgeFirst.url) {
          lastBotGateReason = '';
          streamCache[cleanId] = bridgeFirst;
          return bridgeFirst;
        }
      }

      // Direct InnerTube waterfall (IOS first, ANDROID_VR second — both work with MELUNE v2.8.7-beta.3+ 512KB chunked Range)
      var clients = [
        {
          name: 'IOS',
          endpoint: YT_PLAYER_URL,
          origin: 'https://www.youtube.com',
          clientNum: 5,
          useAuth: false,
          userAgent: iosUa,
          client: iosBaseClient,
        },
        vrClientCfg,
        tvClientCfg,
      ];

      for (var i = 0; i < clients.length; i += 1) {
        var resolved = await tryPlayerClient(cleanId, clients[i]).catch(function () { return null; });
        if (resolved && resolved.url) {
          lastBotGateReason = '';
          streamCache[cleanId] = resolved;
          return resolved;
        }
      }

      var fallbackRes = await tryFallbackEndpoint(cleanId).catch(function () { return null; });
      if (fallbackRes && fallbackRes.url) {
        lastBotGateReason = '';
        streamCache[cleanId] = fallbackRes;
        return fallbackRes;
      }

      if (lastBotGateReason) {
        var nowMs = Date.now();
        if (nowMs - lastBotToastAt > 8000) {
          lastBotToastAt = nowMs;
          ctx.ui.toast(
            auth.cookie
              ? '当前小号 Cookie 需搭配本地 yt-bridge 生效，或请重新复制小号 Cookie / 切换非机房节点'
              : '当前代理出口 IP 触发 YouTube 人机风控，请切换非机房节点或在设置中启用本地桥接 + 小号 Cookie',
            4500,
          );
          ctx.ui.refreshPanel();
        }
      }
      return null;
    }

    // ---- One-Click Connectivity & Bot-Gate Diagnostic ----
    async function runDiagnostic() {
      if (diagRunning) return;
      diagRunning = true;
      diagTone = 'info';
      diagSummary = '正在检测搜索接口、本地桥接、播放风控与音频流直链…';
      diagSteps = [
        { label: '1. InnerTube 搜索接口（代理连通性）', status: 'running', detail: '请求中…' },
        { label: '2. 播放接口 / 桥接解流（风控检测）', status: 'idle', detail: '等待中' },
        { label: '3. googlevideo M4A 直链探测', status: 'idle', detail: '等待中' },
      ];
      ctx.ui.refreshPanel();

      try {
        bridgeHealthInfo = await probeBridgeHealth(getBridgeCandidateBase());
        // Step 1: Search probe
        var sampleTracks = await searchYtm('YOASOBI Idol', true, 3);
        if (!sampleTracks || !sampleTracks.length) {
          diagSteps[0] = { label: '1. InnerTube 搜索接口（代理连通性）', status: 'failed', detail: '返回为空' };
          diagSteps[1] = { label: '2. 播放接口 / 桥接解流（风控检测）', status: 'skipped', detail: '跳过' };
          diagSteps[2] = { label: '3. googlevideo M4A 直链探测', status: 'skipped', detail: '跳过' };
          diagTone = 'error';
          diagSummary = '搜索接口无结果，请确认代理已开启且可访问 music.youtube.com';
          return;
        }
        diagSteps[0] = {
          label: '1. InnerTube 搜索接口（代理连通性）',
          status: 'success',
          detail: '正常（命中 ' + sampleTracks.length + ' 首）',
        };
        diagSteps[1] = {
          label: '2. 播放接口 / 桥接解流（风控检测）',
          status: 'running',
          detail: bridgeHealthInfo ? '已发现本地 yt-bridge，测试真实音轨…' : '测试真实音轨…',
        };
        ctx.ui.refreshPanel();

        // Step 2: Real YTM music track player probe (never a whitelisted video!)
        var probeVid = (sampleTracks[0] && sampleTracks[0]._ytmVideoId) || 'm9SMT5ipbxk';
        delete streamCache[probeVid];
        lastBotGateReason = '';
        var stream = await resolveVideoAudio(probeVid);
        if (!stream || !stream.url) {
          var isBot = Boolean(lastBotGateReason);
          diagSteps[1] = {
            label: '2. 播放接口 / 桥接解流（风控检测）',
            status: 'failed',
            detail: isBot ? '触发人机校验 (LOGIN_REQUIRED)' : '未能提取音频流',
          };
          diagSteps[2] = { label: '3. googlevideo M4A 直链探测', status: 'skipped', detail: '跳过' };
          diagTone = 'warning';
          if (isBot) {
            if (bridgeHealthInfo && !bridgeHealthInfo.hasValidCookies && !auth.cookie) {
              diagSummary = '本地 yt-bridge 已在线，但当前机房代理 IP 触发了 YouTube 人机风控：点下方「一键弹出独立小号窗口登录（免 F12）」完成一次小号登录即可立刻解锁！';
            } else if (auth.cookie && !bridgeHealthInfo) {
              diagSummary = '已填小号 Cookie，但原生客户端不认浏览器 Cookie：电脑端请运行本地 yt-bridge，手机端填电脑局域网桥接地址（或换非机房代理节点）。';
            } else if ((auth.cookie || (bridgeHealthInfo && bridgeHealthInfo.hasValidCookies)) && bridgeHealthInfo) {
              diagSummary = '本地 yt-bridge 已带登录态请求但仍被拒，建议点「重新登录换号」刷新完整登录态或切换非机房节点。';
            } else {
              diagSummary = '搜索正常，但当前代理出口 IP（如 AWS 机房）被 YouTube 触发人机风控！切换非机房节点，或配合本地 yt-bridge 一键登录即可畅听。';
            }
          } else {
            diagSummary = '播放接口未返回可用 M4A 直链，请检查代理节点或本地 yt-bridge 状态。';
          }
          ctx.ui.toast(diagSummary, 4500);
          return;
        }

        diagSteps[1] = {
          label: '2. 播放接口 / 桥接解流（风控检测）',
          status: 'success',
          detail: '通过（' + stream.sourceTag + '）',
        };
        diagSteps[2] = { label: '3. googlevideo M4A 直链探测', status: 'running', detail: '探测分片首包…' };
        ctx.ui.refreshPanel();

        // Step 3: Probe real audio bytes (Range 0-65535)
        var probeHdrs = Object.assign({ Range: 'bytes=0-65535' }, stream.headers || {});
        var probeRes = await ctx.http
          .request({ url: stream.url, method: 'GET', headers: probeHdrs, timeoutMs: 10000 })
          .catch(function () { return null; });
        var stCode = probeRes ? Number(probeRes.status || 0) : 0;
        if (stCode === 200 || stCode === 206) {
          diagSteps[2] = {
            label: '3. googlevideo M4A 直链探测',
            status: 'success',
            detail: 'HTTP ' + stCode + ' 正常出流',
          };
          diagTone = 'success';
          diagSummary =
            '全链路正常！搜索、解流与分片出流均已打通（请确保安卓与电脑均已升级至 v2.8.7-beta.3+ 以启用 512KB 分片拉流防卡死）。';
          ctx.ui.toast('YouTube 音源诊断通过，可直接播放', 2600);
        } else {
          diagSteps[2] = {
            label: '3. googlevideo M4A 直链探测',
            status: 'failed',
            detail: 'HTTP ' + (stCode || '超时'),
          };
          diagTone = 'warning';
          diagSummary = '接口解析成功，但音频直链返回 HTTP ' + (stCode || '超时') + '，建议切换代理节点或升级至弥音 v2.8.7-beta.3+。';
          ctx.ui.toast(diagSummary, 3800);
        }
      } catch (err) {
        diagSteps[0] = {
          label: '1. InnerTube 搜索接口（代理连通性）',
          status: 'failed',
          detail: (err && err.message) || '网络不可达',
        };
        diagTone = 'error';
        diagSummary = '无法连通 YouTube：请确认代理软件已开启（Windows 桌面端会自动跟随系统代理）。';
        ctx.ui.toast(diagSummary, 3800);
      } finally {
        diagRunning = false;
        ctx.ui.refreshPanel();
      }
    }

    // ---- Smart Scoring for Fallback / Grey-Track Matching ----
    function scoreTrackMatch(targetSong, candidate) {
      var targetRawTitle = String((targetSong && targetSong.title) || '');
      var targetT = normalizeCmp(targetRawTitle);
      var targetA = normalizeCmp((targetSong && targetSong.artist) || '');
      var candRawTitle = String((candidate && candidate.title) || '');
      var candT = normalizeCmp(candRawTitle);
      var candA = normalizeCmp((candidate && candidate.artist) || '');
      if (!targetT || !candT) return 0;

      var score = 0;
      if (candT === targetT) score += 0.52;
      else if (candT.indexOf(targetT) !== -1 || targetT.indexOf(candT) !== -1) score += 0.36;
      else return 0;

      if (targetA && (candA.indexOf(targetA) !== -1 || targetA.indexOf(candA) !== -1)) {
        score += 0.32;
      } else if (targetA && candT.indexOf(targetA) !== -1) {
        score += 0.2;
      } else if (targetA) {
        score -= 0.15;
      }

      if (candidate._ytmIsTopic) score += 0.1;

      if (targetSong.duration > 0 && candidate.duration > 0) {
        var diff = Math.abs(targetSong.duration - candidate.duration);
        if (diff > 28) return 0;
        if (diff <= 5) score += 0.1;
        else if (diff <= 12) score += 0.04;
      }

      if (prefs.strictNoiseFilter && NOISE_PENALTY_RE.test(candRawTitle) && !NOISE_PENALTY_RE.test(targetRawTitle)) {
        score -= 0.45;
      }

      return Math.max(0, Math.min(1, Number(score.toFixed(3))));
    }

    async function searchCandidatesForSong(song) {
      if (!song || !song.title) return [];
      var query = song.artist ? song.title + ' ' + song.artist : song.title;
      var rows = await searchYtm(query, true, 10).catch(function () { return []; });
      var scored = [];
      for (var i = 0; i < rows.length; i += 1) {
        var r = rows[i];
        var sc = scoreTrackMatch(song, r);
        if (sc < 0.45) continue;
        scored.push({
          id: 'external:ytm:' + r._ytmVideoId,
          channel: 'external',
          channelLabel: auth.cookie ? 'YouTube Music (Cookie)' : 'YouTube Music',
          provider: 'custom',
          sourcePlatform: 'youtube-music',
          externalId: r._ytmVideoId,
          title: r.title,
          artist: r.artist,
          album: r.album,
          duration: r.duration,
          quality: auth.cookie ? '320' : '128',
          score: sc,
        });
      }
      scored.sort(function (a, b) { return b.score - a.score; });
      return scored.slice(0, 4);
    }

    // ---- Register Audio Resolver ----
    ctx.registerAudioResolver({
      id: 'melune-youtube-music',
      label: 'YouTube Music',
      async searchCandidates(song) {
        var rawId = String((song && song.id) || '');
        if (rawId.indexOf('ytm_') === 0) {
          var vid = rawId.slice(4);
          return [
            {
              id: 'external:ytm:' + vid,
              channel: 'external',
              channelLabel: 'YouTube Music 直连',
              provider: 'custom',
              sourcePlatform: 'youtube-music',
              externalId: vid,
              title: (song && song.title) || '',
              artist: (song && song.artist) || '',
              album: (song && song.album) || '',
              duration: (song && song.duration) || 0,
              quality: auth.cookie ? '320' : '128',
              score: 1,
            },
          ];
        }
        if (!prefs.enableAudioResolver) return [];
        return searchCandidatesForSong(song);
      },
      async resolveCandidate(cand) {
        if (!cand || cand.sourcePlatform !== 'youtube-music' || !cand.externalId) return null;
        return resolveVideoAudio(cand.externalId);
      },
      async resolveFallback(song) {
        var rawId = String((song && song.id) || '');
        if (rawId.indexOf('ytm_') === 0) {
          return resolveVideoAudio(rawId.slice(4));
        }
        if (!prefs.enableAudioResolver) return null;
        var cands = await searchCandidatesForSong(song);
        for (var i = 0; i < Math.min(2, cands.length); i += 1) {
          var res = await resolveVideoAudio(cands[i].externalId);
          if (res && res.url) return res;
        }
        return null;
      },
    });

    // ---- Register Global Search Provider ----
    if (typeof ctx.registerSearchProvider === 'function') {
      ctx.registerSearchProvider({
        id: 'melune-youtube-music',
        label: 'YouTube',
        badge: 'YTM',
        async search(query, _page, pageSize) {
          if (!prefs.enableSearchProvider) return { songs: [], total: 0 };
          var songs = await searchYtm(query, prefs.songsOnlyFilter, pageSize || 25).catch(function () { return []; });
          return { songs: songs, total: songs.length };
        },
      });
    }

    // ---- Load Channel ----
    async function loadChannel(ch) {
      selectedChannel = ch || CURATED_CHANNELS[0];
      loadingChannel = true;
      lastError = '';
      ctx.ui.refreshPanel();
      try {
        channelTracks = await searchYtm(selectedChannel.query, true, 24);
      } catch (err) {
        lastError = (err && err.message) || '加载失败，请确认当前网络代理已连通 YouTube';
        channelTracks = [];
      } finally {
        loadingChannel = false;
        ctx.ui.refreshPanel();
      }
    }

    async function saveYtmTracksToLocalPlaylist(title, tracks) {
      if (!tracks || !tracks.length) {
        ctx.ui.toast('当前列表没有可保存的曲目');
        return;
      }
      if (!ctx.localPlaylists || typeof ctx.localPlaylists.create !== 'function') {
        ctx.ui.toast('请先更新弥音客户端至 v2.8.7-beta.6 以上，即可使用本地全源歌单');
        return;
      }
      try {
        var cleanTitle = String(title || 'YouTube 歌单').trim() || 'YouTube 歌单';
        var created = await ctx.localPlaylists.create(cleanTitle, '来自 YouTube Music · M4A 全源本地歌单');
        var playlistId = created && created.id;
        if (!playlistId) throw new Error('创建本地歌单失败');
        var res = await ctx.localPlaylists.addTracks(playlistId, tracks);
        ctx.ui.haptic('success');
        ctx.ui.toast('已存入弥音本地歌单「' + cleanTitle + '」（共 ' + ((res && res.added) || tracks.length) + ' 首）', 3200);
      } catch (err) {
        ctx.ui.toast('写入本地歌单失败：' + ((err && err.message) || '未知错误'), 3200);
      }
    }

    function mapTracksForUi(tracks, actionName) {
      return tracks.map(function (t, idx) {
        return {
          id: t.id || String(idx),
          title: t.title,
          artist: t.artist + (t.album ? ' · ' + t.album : ''),
          coverUrl: t.coverUrl || '',
          badge: t._ytmIsTopic ? '官方音轨' : 'YTM',
          badgeTone: t._ytmIsTopic ? 'success' : 'accent',
          durationText: formatDuration(t.duration),
          action: actionName,
          payload: { index: idx },
        };
      });
    }

    // ---- Declarative Panel ----
    ctx.registerPanel({
      title: 'YouTube 音源',
      subtitle: '全球曲库免登录直搜 · 严格 M4A/AAC 四端原生直解',
      getBadge: function () {
        if (bridgeHealthInfo && bridgeHealthInfo.hasValidCookies) return { text: '桥接已登录', tone: 'success' };
        if (auth.cookie) return { text: 'Cookie 256k', tone: 'success' };
        return { text: '免登录', tone: 'accent' };
      },
      render: function () {
        var sections = [
          {
            blocks: [
              {
                type: 'segmented',
                id: 'ytmTab',
                value: activeTab,
                action: 'switchTab',
                options: [
                  { id: 'explore', label: '发现' },
                  { id: 'search', label: '搜索' },
                  { id: 'link', label: '歌单链接' },
                  { id: 'settings', label: '设置' },
                ],
              },
            ],
          },
        ];

        if (activeTab === 'explore') {
          sections.push({
            blocks: [
              {
                type: 'compact-header',
                title: selectedChannel.label,
                subtitle: '免登录直连 InnerTube · 需代理环境 · 严格 M4A/AAC 音轨',
                badge: auth.cookie ? 'Cookie 增强' : '免登录直出',
                tone: 'rose',
                primaryAction: channelTracks.length
                  ? { label: '播放本榜', action: 'playChannelAll' }
                  : { label: loadingChannel ? '加载中…' : '立即拉取', action: 'reloadChannel', loading: loadingChannel },
                secondaryAction: channelTracks.length
                  ? { label: '存本地歌单', action: 'saveChannelLocal' }
                  : undefined,
              },
              {
                type: 'filter-chips',
                items: CURATED_CHANNELS.map(function (ch) {
                  return {
                    id: 'ch-' + ch.id,
                    label: ch.label,
                    active: selectedChannel.id === ch.id,
                    action: 'selectChannel',
                    payload: { id: ch.id },
                  };
                }),
              },
            ],
          });

          if (lastError) {
            sections.push({
              blocks: [{ type: 'notice', tone: 'warning', text: lastError }],
            });
          } else if (lastBotGateReason && !prefs.fallbackEndpoint) {
            sections.push({
              blocks: [
                {
                  type: 'notice',
                  tone: 'warning',
                  title: '当前代理出口 IP 触发了 YouTube 人机校验',
                  text: auth.cookie
                    ? '当前小号 Cookie 可能已失效或缺少 SAPISID，请切换干净节点或重新复制小号 Cookie。'
                    : '搜索正常但播放接口要求验证非机器人（共享机房 IP 常见现象）：切换冷门/住宅代理节点，或在「设置」里花 10 秒粘贴非主力谷歌小号 Cookie 即可正常播放。',
                },
                {
                  type: 'button-row',
                  buttons: [
                    {
                      id: 'ytmGoCookieGuide',
                      label: '去设置小号 Cookie / 一键诊断',
                      action: 'openSettingsDiag',
                      variant: 'primary',
                    },
                  ],
                },
              ],
            });
          }

          sections.push({
            blocks: [
              {
                type: 'track-list',
                emptyText: loadingChannel ? '正在拉取 YouTube Music 曲目…' : '暂无曲目，请确认代理已开启后点击「立即拉取」',
                items: mapTracksForUi(channelTracks, 'playChannelTrack'),
              },
            ],
          });
        } else if (activeTab === 'search') {
          if (lastBotGateReason && !prefs.fallbackEndpoint) {
            sections.push({
              blocks: [
                {
                  type: 'notice',
                  tone: 'warning',
                  title: '当前代理出口 IP 触发 YouTube 人机风控',
                  text: '所以能搜出曲目但无法起播：切换干净节点，或前往「设置」一键诊断并粘贴非主力谷歌小号 Cookie 即可畅听。',
                },
                {
                  type: 'button-row',
                  buttons: [
                    {
                      id: 'ytmSearchGoSettings',
                      label: '前往设置 / 一键诊断',
                      action: 'openSettingsDiag',
                      variant: 'primary',
                    },
                  ],
                },
              ],
            });
          }
          sections.push({
            blocks: [
              {
                type: 'search-bar',
                id: 'ytmSearch',
                placeholder: '搜索欧美 / 日韩 / ACG / 现场 Live / 灰歌…',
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
                    id: 'kw-' + kw,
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
                          id: 'ytmSaveSearchLocal',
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
                  ? '正在检索 YouTube Music…'
                  : searchQuery
                    ? '未找到匹配结果，请确认代理连通状态'
                    : '输入关键词直搜，亦已同步接入弥音主搜索栏「YouTube」标签',
                items: mapTracksForUi(searchTracks, 'playSearchTrack'),
              },
            ],
          });
        } else if (activeTab === 'link') {
          sections.push({
            blocks: [
              {
                type: 'text-input',
                id: 'ytmLinkInput',
                label: '粘贴 YouTube Music 公开歌单或单曲链接',
                placeholder: '例如：https://music.youtube.com/playlist?list=PL... 或 https://youtu.be/...',
                value: linkInput,
                multiline: true,
                rows: 2,
                clearable: true,
                submitLabel: parsingLink ? '解析中…' : '读取并播放',
                action: 'parseLink',
              },
            ],
          });
          if (linkPlaylist) {
            sections.push({
              blocks: [
                {
                  type: 'compact-header',
                  title: linkPlaylist.title,
                  subtitle: linkPlaylist.subtitle,
                  badge: linkPlaylist.tracks.length + ' 首',
                  tone: 'indigo',
                  primaryAction: linkPlaylist.tracks.length
                    ? { label: '播放全部', action: 'playLinkAll' }
                    : undefined,
                  secondaryAction: linkPlaylist.tracks.length
                    ? { label: '存本地歌单', action: 'saveLinkLocal' }
                    : undefined,
                },
                {
                  type: 'track-list',
                  emptyText: '该公开歌单下未解析到可播曲目',
                  items: mapTracksForUi(linkPlaylist.tracks, 'playLinkTrack'),
                },
              ],
            });
          }
        } else if (activeTab === 'settings') {
          var bridgeAuthed = Boolean(bridgeHealthInfo && bridgeHealthInfo.hasValidCookies);
          var diagBlocks = [
            {
              type: 'compact-header',
              title: '播放连通性与风控诊断',
              subtitle: '实测搜索接口、本地 yt-bridge 登录态与 M4A 直链出流',
              badge: bridgeAuthed ? '桥接已登录 · 自动破风控' : auth.cookie ? '已配手动 Cookie' : '免登录模式',
              tone: diagTone === 'success' || bridgeAuthed ? 'emerald' : diagTone === 'error' ? 'rose' : 'amber',
              primaryAction: {
                label: diagRunning ? '诊断中…' : '一键诊断',
                action: 'runDiag',
                loading: diagRunning,
              },
            },
          ];
          if (bridgeHealthInfo) {
            diagBlocks.push({
              type: 'notice',
              tone: bridgeAuthed ? 'success' : 'info',
              title: bridgeAuthed
                ? '本地 yt-bridge 在线 · 已自动托管登录态（' + (bridgeHealthInfo.cookieCount || 0) + ' 条 Cookie）'
                : '本地 yt-bridge 桥接在线（yt-dlp ' + (bridgeHealthInfo.ytdlp || '') + '）· 尚未登录小号',
              text:
                '电脑已自动直连 ' +
                DEFAULT_LOCAL_BRIDGE +
                '（当前系统代理：' +
                (bridgeHealthInfo.proxy || '直连') +
                '）。手机同 Wi-Fi 填局域网地址 http://' +
                (bridgeHealthInfo.lanIp || '127.0.0.1') +
                ':' +
                (bridgeHealthInfo.port || 19876) +
                ' 即可直接共享电脑登录态免登录畅听！',
            });
            diagBlocks.push({
              type: 'button-row',
              buttons: bridgeAuthed
                ? [
                    {
                      id: 'ytmBridgeRelogin',
                      label: bridgeAuthRunning ? '等待独立窗口登录中…' : '重新弹出小号窗口换号',
                      action: 'bridgeOneClickLogin',
                      variant: 'secondary',
                    },
                    {
                      id: 'ytmBridgeLogout',
                      label: '清除桥接登录态',
                      action: 'bridgeLogout',
                      variant: 'secondary',
                    },
                  ]
                : [
                    {
                      id: 'ytmBridgeLogin',
                      label: bridgeAuthRunning ? '等待独立窗口登录中…' : '一键弹出独立小号窗口登录（免 F12）',
                      action: 'bridgeOneClickLogin',
                      variant: 'primary',
                    },
                  ],
            });
            if (bridgeAuthMessage) {
              diagBlocks.push({
                type: 'notice',
                tone: bridgeAuthRunning ? 'info' : 'success',
                text: bridgeAuthMessage,
              });
            }
          } else {
            diagBlocks.push({
              type: 'notice',
              tone: 'warning',
              title: '未检测到本地 yt-bridge（127.0.0.1:19876）',
              text: '电脑端可运行 private-plugins-src/yt-bridge/install-autostart.vbs 注册开机无感自启并支持一键独立窗口登录；手机端请在下方填入电脑局域网桥接地址。',
            });
          }
          if (diagSummary) {
            diagBlocks.push({
              type: 'notice',
              tone: diagTone,
              text: diagSummary,
            });
          }
          if (diagSteps.length) {
            diagBlocks.push({
              type: 'steps',
              items: diagSteps,
            });
          }
          sections.push({ blocks: diagBlocks });

          sections.push({
            title: '桥接地址与手动 Cookie 备用方案',
            blocks: [
              {
                type: 'collapsible',
                id: 'ytmFallbackBox',
                title: '本地 / 局域网 yt-bridge 桥接或自定义解析地址',
                summary: prefs.fallbackEndpoint
                  ? prefs.fallbackEndpoint
                  : bridgeHealthInfo
                    ? '自动连本机 :19876'
                    : '默认自动探测 127.0.0.1:19876',
                blocks: [
                  {
                    type: 'text-input',
                    id: 'ytmFallbackEp',
                    label: '桥接地址（电脑留空自动连 127.0.0.1:19876；手机同 Wi-Fi 可填 http://电脑局域网IP:19876）',
                    placeholder: '例如：http://192.168.1.10:19876',
                    value: prefs.fallbackEndpoint,
                    clearable: true,
                    submitLabel: '保存并测试',
                    action: 'saveFallbackEndpoint',
                  },
                ],
              },
              {
                type: 'collapsible',
                id: 'ytmManualCookieBox',
                title: '手动粘贴小号 Cookie（无桥接时备用）',
                summary: auth.cookie ? '已保存手动 Cookie' : '推荐优先使用上方「一键独立窗口登录」',
                blocks: [
                  {
                    type: 'notice',
                    tone: 'info',
                    text: '如需手动粘贴：在浏览器打开 music.youtube.com 登录谷歌小号 → F12 → Network → 筛 youtubei → 复制 Request Headers 中的 cookie 整段粘贴即可。',
                  },
                  {
                    type: 'text-input',
                    id: 'ytmCookie',
                    label: 'YouTube Music Cookie（含 SAPISID / __Secure-3PAPISID）',
                    placeholder: '留空即使用桥接 cookies.txt 或免登录模式',
                    value: auth.cookie,
                    multiline: true,
                    rows: 3,
                    clearable: true,
                    submitLabel: '保存并验证 Cookie',
                    action: 'saveCookie',
                  },
                ],
              },
            ],
          });

          sections.push({
            title: '音源与检索策略',
            blocks: [
              {
                type: 'toggle',
                id: 'enableSearch',
                label: '接入弥音全局搜索栏',
                sub: '在主搜索页增加「YouTube (YTM)」结果标签',
                value: prefs.enableSearchProvider,
                action: 'toggleSearchProvider',
              },
              {
                type: 'toggle',
                id: 'enableResolver',
                label: '作为灰歌终极兜底音源',
                sub: '当其他音源无版权或播放失败时自动从 YouTube Music 匹配官方音轨',
                value: prefs.enableAudioResolver,
                action: 'toggleAudioResolver',
              },
              {
                type: 'toggle',
                id: 'songsOnly',
                label: '优先仅返回官方歌曲 (Songs)',
                sub: '关闭后同时返回演唱会 Live / MV / 翻唱等视频音轨',
                value: prefs.songsOnlyFilter,
                action: 'toggleSongsOnly',
              },
              {
                type: 'toggle',
                id: 'strictNoise',
                label: '智能过滤翻唱 / Reaction / 1小时循环',
                sub: '在自动换源与灰歌兜底时降低非原唱视频权重',
                value: prefs.strictNoiseFilter,
                action: 'toggleStrictNoise',
              },
            ],
          });
        }

        return { sections: sections };
      },

      async onAction(action, payload) {
        var p = payload || {};
        if (action === 'switchTab') {
          activeTab = String(p.value || 'explore');
          if (activeTab === 'settings') {
            probeBridgeHealth(getBridgeCandidateBase()).then(function () {
              ctx.ui.refreshPanel();
            });
          }
          ctx.ui.refreshPanel();
          return;
        }
        if (action === 'selectChannel') {
          var found = CURATED_CHANNELS[0];
          for (var i = 0; i < CURATED_CHANNELS.length; i += 1) {
            if (CURATED_CHANNELS[i].id === p.id) {
              found = CURATED_CHANNELS[i];
              break;
            }
          }
          await loadChannel(found);
          return;
        }
        if (action === 'reloadChannel') {
          await loadChannel(selectedChannel);
          return;
        }
        if (action === 'playChannelAll' && channelTracks.length) {
          await ctx.player.playTracks(channelTracks, 0);
          return;
        }
        if (action === 'saveChannelLocal') {
          await saveYtmTracksToLocalPlaylist('YTM · ' + selectedChannel.label, channelTracks);
          return;
        }
        if (action === 'saveSearchLocal') {
          await saveYtmTracksToLocalPlaylist(searchQuery ? 'YTM · ' + searchQuery : 'YTM 搜索结果', searchTracks);
          return;
        }
        if (action === 'saveLinkLocal' && linkPlaylist) {
          await saveYtmTracksToLocalPlaylist(linkPlaylist.title || 'YouTube 歌单', linkPlaylist.tracks);
          return;
        }
        if (action === 'playChannelTrack' && channelTracks.length) {
          await ctx.player.playTracks(channelTracks, Number(p.index || 0));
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
            searchTracks = await searchYtm(searchQuery, prefs.songsOnlyFilter, 30);
          } catch (err) {
            ctx.ui.toast((err && err.message) || '搜索失败，请检查代理');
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
        if (action === 'parseLink') {
          linkInput = String(p.value || '').trim();
          var parsed = parseYtmLinkInput(linkInput);
          if (!parsed) {
            ctx.ui.toast('未识别到有效的 YouTube / YTM 歌单或单曲链接');
            return;
          }
          parsingLink = true;
          ctx.ui.refreshPanel();
          try {
            if (parsed.kind === 'playlist') {
              linkPlaylist = await fetchPublicPlaylist(parsed.listId);
              ctx.ui.toast('已读取 ' + linkPlaylist.tracks.length + ' 首曲目');
            } else {
              var resolved = await resolveVideoAudio(parsed.videoId);
              if (!resolved) throw new Error('未能解析该单曲音频流');
              var vd = resolved.videoDetails || {};
              var single = {
                id: 'ytm_' + parsed.videoId,
                hash: '',
                title: String(vd.title || 'YouTube 单曲'),
                artist: String(vd.author || 'YouTube Music').replace(/\s*-\s*topic$/i, ''),
                album: '',
                duration: Number(vd.lengthSeconds || 0),
                coverUrl: bestThumbnail(vd.thumbnail, parsed.videoId),
                sourcePluginId: 'melune-youtube-music',
                lyricsMode: 'unsupported',
                _ytmVideoId: parsed.videoId,
                _ytmIsTopic: true,
              };
              linkPlaylist = { title: single.title, subtitle: single.artist, tracks: [single] };
              await ctx.player.playTracks([single], 0);
            }
          } catch (err) {
            ctx.ui.toast((err && err.message) || '链接解析失败');
          } finally {
            parsingLink = false;
            ctx.ui.refreshPanel();
          }
          return;
        }
        if (action === 'playLinkAll' && linkPlaylist && linkPlaylist.tracks.length) {
          await ctx.player.playTracks(linkPlaylist.tracks, 0);
          return;
        }
        if (action === 'playLinkTrack' && linkPlaylist && linkPlaylist.tracks.length) {
          await ctx.player.playTracks(linkPlaylist.tracks, Number(p.index || 0));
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
        if (action === 'toggleSongsOnly') {
          prefs.songsOnlyFilter = !prefs.songsOnlyFilter;
          await persistPrefs();
          ctx.ui.refreshPanel();
          return;
        }
        if (action === 'toggleStrictNoise') {
          prefs.strictNoiseFilter = !prefs.strictNoiseFilter;
          await persistPrefs();
          ctx.ui.refreshPanel();
          return;
        }
        if (action === 'openSettingsDiag') {
          activeTab = 'settings';
          ctx.ui.refreshPanel();
          await runDiagnostic();
          return;
        }
        if (action === 'runDiag') {
          await runDiagnostic();
          return;
        }
        if (action === 'bridgeOneClickLogin') {
          await startBridgeOneClickLogin();
          return;
        }
        if (action === 'bridgeLogout') {
          await logoutBridgeCookies();
          return;
        }
        if (action === 'saveCookie') {
          auth.cookie = normalizeCookieInput(p.value);
          streamCache = {};
          lastBotGateReason = '';
          await persistAuth();
          ctx.ui.toast(auth.cookie ? '已保存小号 Cookie，正在验证是否解除风控…' : '已清除 Cookie，恢复免登录模式');
          ctx.ui.refreshPanel();
          if (auth.cookie) {
            await runDiagnostic();
          }
          return;
        }
        if (action === 'saveFallbackEndpoint') {
          prefs.fallbackEndpoint = String(p.value || '').trim().replace(/\/+$/, '');
          streamCache = {};
          lastBotGateReason = '';
          await persistPrefs();
          await probeBridgeHealth(getBridgeCandidateBase());
          ctx.ui.toast(prefs.fallbackEndpoint ? '已保存并检测桥接地址' : '已恢复自动探测本机 127.0.0.1:19876');
          ctx.ui.refreshPanel();
          return;
        }
      },
    });

    // Silently probe local yt-bridge on plugin activation so bridge auth status is ready immediately
    probeBridgeHealth(getBridgeCandidateBase()).then(function () {
      ctx.ui.refreshPanel();
    });
  },
});
