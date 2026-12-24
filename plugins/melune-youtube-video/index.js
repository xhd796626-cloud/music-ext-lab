// melune-youtube-video v1.0.0 (melune-ext/v1, strict ES2019)
// YouTube full-site video/MV/live audio track & public playlist extractor

module.exports = defineMelunePlugin({
  async setup(ctx) {
    const STORAGE_PREFS = 'ytv.prefs.v1';
    const INNERTUBE_BASE = 'https://www.youtube.com/youtubei/v1';
    const ANDROID_VR_CTX = {
      client: {
        clientName: 'ANDROID_VR',
        clientVersion: '1.60.19',
        deviceMake: 'Oculus',
        deviceModel: 'Quest 3',
        osName: 'Android',
        osVersion: '12L',
        hl: 'zh-CN',
        gl: 'US',
      },
    };
    const WEB_CTX = {
      client: {
        clientName: 'WEB',
        clientVersion: '2.20250601.00.00',
        hl: 'zh-CN',
        gl: 'US',
      },
    };

    let prefs = await ctx.storage.get(STORAGE_PREFS, {
      bridgeUrl: 'http://127.0.0.1:17890',
      cookie: '',
      enableResolver: false,
    });
    let keyword = '';
    let playlistLink = '';
    let busy = false;
    let listTitle = '';
    let songs = [];

    function parseDurationSec(text) {
      const parts = String(text || '').trim().split(':').map(function (n) { return parseInt(n, 10) || 0; });
      if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
      if (parts.length === 2) return parts[0] * 60 + parts[1];
      return 0;
    }

    function walkRenderers(node, keyName, out) {
      if (!node || typeof node !== 'object') return;
      if (node[keyName]) out.push(node[keyName]);
      if (Array.isArray(node)) {
        for (let i = 0; i < node.length; i += 1) walkRenderers(node[i], keyName, out);
      } else {
        const keys = Object.keys(node);
        for (let k = 0; k < keys.length; k += 1) walkRenderers(node[keys[k]], keyName, out);
      }
    }

    function textOf(runsObj) {
      if (!runsObj) return '';
      if (typeof runsObj.simpleText === 'string') return runsObj.simpleText;
      if (Array.isArray(runsObj.runs)) return runsObj.runs.map(function (r) { return r.text || ''; }).join('');
      return '';
    }

    async function searchVideos(q) {
      const res = await ctx.http.request({
        url: INNERTUBE_BASE + '/search?prettyPrint=false',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126.0.0.0 Safari/537.36',
          Cookie: prefs.cookie || '',
        },
        body: JSON.stringify({ context: WEB_CTX, query: q }),
        timeoutMs: 14000,
      });
      if (!res || res.status < 200 || res.status >= 300) throw new Error('YouTube 搜索失败，请确认网络代理已连通');
      const json = JSON.parse(res.body || '{}');
      const items = [];
      walkRenderers(json, 'videoRenderer', items);
      return items.slice(0, 25).map(function (v) {
        const vid = String(v.videoId || '');
        const thumbs = (v.thumbnail && v.thumbnail.thumbnails) || [];
        const cover = thumbs.length ? thumbs[thumbs.length - 1].url : ('https://i.ytimg.com/vi/' + vid + '/hqdefault.jpg');
        return {
          id: 'ytv:' + vid,
          hash: '',
          title: textOf(v.title) || 'YouTube Video',
          artist: textOf(v.ownerText) || textOf(v.longBylineText) || 'YouTube',
          album: 'YouTube',
          coverUrl: String(cover || ''),
          duration: parseDurationSec(textOf(v.lengthText)),
          sourcePluginId: 'melune-youtube-video',
          sourceTrackId: vid,
        };
      }).filter(function (s) { return Boolean(s.sourceTrackId); });
    }

    async function fetchPublicPlaylist(listId) {
      const res = await ctx.http.request({
        url: INNERTUBE_BASE + '/browse?prettyPrint=false',
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: prefs.cookie || '' },
        body: JSON.stringify({ context: WEB_CTX, browseId: 'VL' + listId }),
        timeoutMs: 14000,
      });
      if (!res || res.status < 200 || res.status >= 300) throw new Error('拉取 YouTube 播放列表失败');
      const json = JSON.parse(res.body || '{}');
      const rows = [];
      walkRenderers(json, 'playlistVideoRenderer', rows);
      const list = rows.slice(0, 80).map(function (v) {
        const vid = String(v.videoId || '');
        return {
          id: 'ytv:' + vid,
          hash: '',
          title: textOf(v.title) || 'YouTube Video',
          artist: textOf(v.shortBylineText) || 'YouTube',
          album: 'YouTube Playlist',
          coverUrl: 'https://i.ytimg.com/vi/' + vid + '/hqdefault.jpg',
          duration: Number(v.lengthSeconds || 0) || parseDurationSec(textOf(v.lengthText)),
          sourcePluginId: 'melune-youtube-video',
          sourceTrackId: vid,
        };
      }).filter(function (s) { return Boolean(s.sourceTrackId); });
      return list;
    }

    async function resolveVideoAudio(videoId) {
      if (!videoId) return null;
      // 1. Try local yt-bridge first if configured
      const bridge = String(prefs.bridgeUrl || '').trim().replace(/\/+$/, '');
      if (bridge) {
        try {
          const br = await ctx.http.request({
            url: bridge + '/resolve?videoId=' + encodeURIComponent(videoId),
            method: 'GET',
            timeoutMs: 12000,
          });
          if (br && br.status === 200) {
            const bj = JSON.parse(br.body || '{}');
            if (bj && bj.url && /^https?:\/\//i.test(bj.url)) {
              return { url: bj.url, quality: '320', sourceTag: 'YouTube · 桥接 M4A', headers: bj.headers || {} };
            }
          }
        } catch (e) {}
      }
      // 2. Direct ANDROID_VR InnerTube player (strict M4A/AAC itag 141/140 for 4-platform decoding)
      try {
        const pr = await ctx.http.request({
          url: INNERTUBE_BASE + '/player?prettyPrint=false',
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'User-Agent': 'com.google.android.apps.youtube.vr.oculus/1.60.19 (Linux; U; Android 12L)',
            Cookie: prefs.cookie || '',
          },
          body: JSON.stringify({ context: ANDROID_VR_CTX, videoId: videoId, contentCheckOk: true, racyCheckOk: true }),
          timeoutMs: 14000,
        });
        if (pr && pr.status === 200) {
          const pj = JSON.parse(pr.body || '{}');
          const fmts = (pj && pj.streamingData && pj.streamingData.adaptiveFormats) || [];
          const m4a = fmts.filter(function (f) {
            return f && f.url && /^audio\/mp4/i.test(String(f.mimeType || ''));
          });
          m4a.sort(function (a, b) { return Number(b.bitrate || 0) - Number(a.bitrate || 0); });
          if (m4a.length) {
            return {
              url: m4a[0].url,
              quality: Number(m4a[0].bitrate || 0) >= 220000 ? '320' : '128',
              sourceTag: 'YouTube · M4A',
            };
          }
        }
      } catch (e) {}
      return null;
    }

    ctx.registerAudioResolver({
      id: 'melune-youtube-video',
      label: 'YouTube 全站',
      async searchCandidates(song) {
        if (!prefs.enableResolver) return [];
        const q = (song.title || '') + (song.artist ? ' ' + song.artist : '');
        const rows = await searchVideos(q).catch(function () { return []; });
        return rows.slice(0, 6).map(function (r) {
          return {
            id: r.sourceTrackId,
            platform: 'youtube',
            platformLabel: 'YouTube',
            title: r.title,
            artist: r.artist,
            duration: r.duration,
            coverUrl: r.coverUrl,
          };
        });
      },
      async resolveCandidate(cand) {
        return resolveVideoAudio(String((cand && cand.id) || ''));
      },
      async resolveFallback(song) {
        if (song.sourcePluginId === 'melune-youtube-video' && song.sourceTrackId) {
          return resolveVideoAudio(song.sourceTrackId);
        }
        if (!prefs.enableResolver) return null;
        const rows = await searchVideos((song.title || '') + ' ' + (song.artist || '')).catch(function () { return []; });
        return rows.length ? resolveVideoAudio(rows[0].sourceTrackId) : null;
      },
    });

    ctx.registerPanel({
      title: 'YouTube 全站音轨',
      async render() {
        return {
          displayMode: 'page',
          sections: [
            {
              blocks: [
                {
                  type: 'compact-header',
                  title: listTitle || 'YouTube 全站音轨',
                  subtitle: 'MV / 演唱会 Live / 公开歌单直听 · 严格 M4A/AAC',
                },
                {
                  type: 'search-bar',
                  id: 'ytvSearch',
                  placeholder: '搜索 YouTube 歌曲、Live 现场或 MV…',
                  value: keyword,
                  submitLabel: busy ? '搜索中' : '搜索',
                  action: 'runSearch',
                  clearAction: 'clearSearch',
                },
                {
                  type: 'text-input',
                  id: 'ytvPl',
                  label: '导入 YouTube 公开播放列表链接',
                  value: playlistLink,
                  placeholder: 'https://www.youtube.com/playlist?list=PL...',
                  submitLabel: '读取列表',
                  action: 'parsePlaylist',
                },
                ...(songs.length
                  ? [
                      {
                        type: 'button-row',
                        buttons: [
                          { id: 'ytvPlayAll', label: '播放全部', action: 'playAll', variant: 'primary' },
                          { id: 'ytvSaveLocal', label: '存为弥音本地歌单', action: 'saveLocal', variant: 'secondary' },
                        ],
                      },
                    ]
                  : []),
                {
                  type: 'track-list',
                  emptyText: busy ? '正在从 YouTube 拉取…' : '输入关键词或粘贴公开播放列表链接',
                  items: songs.map(function (s, idx) {
                    return {
                      id: s.id,
                      title: s.title,
                      artist: s.artist,
                      coverUrl: s.coverUrl,
                      action: 'playAt',
                      payload: { index: idx },
                    };
                  }),
                },
                {
                  type: 'collapsible',
                  id: 'ytvCfg',
                  title: '桥接与风控兜底设置',
                  summary: prefs.bridgeUrl ? '已配置本地桥接' : '直连模式',
                  defaultOpen: false,
                  blocks: [
                    {
                      type: 'text-input',
                      id: 'ytvBridge',
                      label: '本地解析桥接地址（可选）',
                      value: prefs.bridgeUrl,
                      placeholder: 'http://127.0.0.1:17890',
                      submitLabel: '保存',
                      action: 'saveBridge',
                    },
                    {
                      type: 'toggle',
                      id: 'ytvResolver',
                      label: '参与全局灰歌兜底',
                      sub: '仅在代理连通时建议开启',
                      value: prefs.enableResolver,
                      action: 'toggleResolver',
                    },
                  ],
                },
              ],
            },
          ],
        };
      },
      async onAction(action, payload) {
        if (action === 'runSearch') {
          keyword = String((payload && payload.value) || '').trim();
          if (!keyword) return;
          busy = true;
          ctx.ui.refreshPanel();
          try {
            songs = await searchVideos(keyword);
            listTitle = 'YouTube · ' + keyword;
          } catch (e) { ctx.ui.toast((e && e.message) || '搜索失败'); }
          finally { busy = false; ctx.ui.refreshPanel(); }
          return;
        }
        if (action === 'parsePlaylist') {
          playlistLink = String((payload && payload.value) || '').trim();
          const m = /[?&]list=([A-Za-z0-9_-]+)/i.exec(playlistLink);
          if (!m) { ctx.ui.toast('未识别到有效的 list= 参数'); return; }
          busy = true;
          ctx.ui.refreshPanel();
          try {
            songs = await fetchPublicPlaylist(m[1]);
            listTitle = 'YouTube 列表 (' + songs.length + ')';
            ctx.ui.toast('已读取 ' + songs.length + ' 条音轨');
          } catch (e) { ctx.ui.toast((e && e.message) || '读取列表失败'); }
          finally { busy = false; ctx.ui.refreshPanel(); }
          return;
        }
        if (action === 'clearSearch') {
          keyword = '';
          songs = [];
          listTitle = '';
          ctx.ui.refreshPanel();
          return;
        }
        if (action === 'playAll' && songs.length) {
          await ctx.player.playTracks(songs, 0);
          return;
        }
        if (action === 'playAt' && songs.length) {
          await ctx.player.playTracks(songs, Number(payload && payload.index) || 0);
          return;
        }
        if (action === 'saveLocal' && songs.length && ctx.localPlaylists) {
          const pl = await ctx.localPlaylists.create(listTitle || 'YouTube 歌单', '由 YouTube 全站音轨导入');
          if (pl && pl.id) {
            const added = await ctx.localPlaylists.addTracks(pl.id, songs);
            ctx.ui.toast('已保存 ' + added + ' 首到弥音本地歌单');
          }
          return;
        }
        if (action === 'saveBridge') {
          prefs = Object.assign({}, prefs, { bridgeUrl: String((payload && payload.value) || '').trim() });
          await ctx.storage.set(STORAGE_PREFS, prefs);
          ctx.ui.toast('已保存桥接地址');
          ctx.ui.refreshPanel();
          return;
        }
        if (action === 'toggleResolver') {
          prefs = Object.assign({}, prefs, { enableResolver: !prefs.enableResolver });
          await ctx.storage.set(STORAGE_PREFS, prefs);
          ctx.ui.refreshPanel();
        }
      },
    });
  },
});
