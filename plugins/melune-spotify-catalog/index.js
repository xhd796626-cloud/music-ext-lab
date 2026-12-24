// melune-spotify-catalog v1.0.0 (melune-ext/v1, strict ES2019)
// Spotify catalog & public playlist importer + cross-source playback handoff

module.exports = defineMelunePlugin({
  async setup(ctx) {
    const STORAGE_KEY = 'spotify.prefs.v1';
    let prefs = await ctx.storage.get(STORAGE_KEY, { accessToken: '', market: 'US' });
    let linkInput = '';
    let searchQuery = '';
    let busy = false;
    let currentTitle = '';
    let tracks = [];

    function extractSpotifyRef(raw) {
      const s = String(raw || '').trim();
      const pl = /spotify\.com\/(?:intl-[a-z-]+\/)?playlist\/([A-Za-z0-9]+)/i.exec(s);
      if (pl) return { kind: 'playlist', id: pl[1] };
      const al = /spotify\.com\/(?:intl-[a-z-]+\/)?album\/([A-Za-z0-9]+)/i.exec(s);
      if (al) return { kind: 'album', id: al[1] };
      return null;
    }

    async function fetchPublicEmbedTracks(kind, id) {
      const embedUrl = 'https://open.spotify.com/embed/' + kind + '/' + encodeURIComponent(id);
      const res = await ctx.http.request({
        url: embedUrl,
        method: 'GET',
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126.0.0.0 Safari/537.36',
        },
        timeoutMs: 14000,
      });
      if (!res || res.status < 200 || res.status >= 300) throw new Error('拉取 Spotify 公开页面失败（请确认代理连通）');
      const m = /<script id="__NEXT_DATA__" type="application\/json">([\s\S]*?)<\/script>/i.exec(res.body || '');
      if (!m) throw new Error('未能解析 Spotify 公开数据结构');
      const data = JSON.parse(m[1]);
      const entity = data && data.props && data.props.pageProps && data.props.pageProps.state && data.props.pageProps.state.data && data.props.pageProps.state.data.entity;
      if (!entity) throw new Error('该 Spotify 链接可能为私密或不存在');
      const title = String(entity.name || entity.title || 'Spotify 歌单');
      const cover = String((entity.coverArt && entity.coverArt.sources && entity.coverArt.sources[0] && entity.coverArt.sources[0].url) || '');
      const rawList = Array.isArray(entity.trackList) ? entity.trackList : [];
      const list = rawList.map(function (t, idx) {
        return {
          id: 'spotify:' + (t.uri || id + '_' + idx),
          hash: '',
          title: String(t.title || 'Unknown Track'),
          artist: String(t.subtitle || 'Unknown Artist').replace(/\u00a0/g, ' '),
          album: kind === 'album' ? title : '',
          coverUrl: cover,
          duration: Math.round(Number(t.duration || 0) / 1000),
          sourcePluginId: 'melune-spotify-catalog',
          sourceTrackId: String(t.uri || idx),
        };
      });
      return { title: title, tracks: list };
    }

    async function searchWithToken(q) {
      if (!prefs.accessToken) throw new Error('搜索全库需先填入 Spotify Bearer Token，或直接粘贴公开歌单/专辑链接免登录读取');
      const url = 'https://api.spotify.com/v1/search?type=track&limit=25&market=' + encodeURIComponent(prefs.market || 'US') + '&q=' + encodeURIComponent(q);
      const res = await ctx.http.request({
        url: url,
        method: 'GET',
        headers: { Authorization: 'Bearer ' + prefs.accessToken },
        timeoutMs: 12000,
      });
      if (!res || res.status === 401) throw new Error('Spotify Token 已过期，请重新填入');
      if (res.status < 200 || res.status >= 300) throw new Error('Spotify API 异常 (' + res.status + ')');
      const j = JSON.parse(res.body || '{}');
      const items = (j && j.tracks && j.tracks.items) || [];
      return items.map(function (t) {
        const artists = Array.isArray(t.artists) ? t.artists.map(function (a) { return a.name; }).join(' / ') : '';
        const cover = (t.album && t.album.images && t.album.images[0] && t.album.images[0].url) || '';
        return {
          id: 'spotify:' + t.id,
          hash: '',
          title: String(t.name || ''),
          artist: artists,
          album: String((t.album && t.album.name) || ''),
          coverUrl: cover,
          duration: Math.round(Number(t.duration_ms || 0) / 1000),
          sourcePluginId: 'melune-spotify-catalog',
          sourceTrackId: String(t.id),
        };
      });
    }

    async function resolveAndPlay(list, startIndex) {
      const picked = list.slice(startIndex, startIndex + 25);
      if (!picked.length) return;
      ctx.ui.toast('已交给弥音跨源引擎播放（自动联动酷狗/映匣/波点/YouTube 音源）');
      await ctx.player.playTracks(picked, 0);
    }

    ctx.registerPanel({
      title: 'Spotify 目录',
      async render() {
        return {
          displayMode: 'page',
          sections: [
            {
              blocks: [
                {
                  type: 'compact-header',
                  title: currentTitle || 'Spotify 全球目录源',
                  subtitle: '免登录读取公开歌单/专辑 · 自动联动全站音源播放',
                },
                {
                  type: 'text-input',
                  id: 'spLink',
                  label: '粘贴 Spotify 公开歌单或专辑链接（免登录）',
                  value: linkInput,
                  placeholder: 'https://open.spotify.com/playlist/...',
                  submitLabel: busy ? '读取中' : '读取歌单',
                  action: 'parseLink',
                },
                {
                  type: 'search-bar',
                  id: 'spSearch',
                  placeholder: '搜索 Spotify 曲目（需配置 Token）…',
                  value: searchQuery,
                  submitLabel: busy ? '搜索中' : '搜索',
                  action: 'runSearch',
                  clearAction: 'clearSearch',
                },
                ...(tracks.length
                  ? [
                      {
                        type: 'button-row',
                        buttons: [
                          { id: 'playSpAll', label: '跨源播放全部', action: 'playAll', variant: 'primary' },
                          { id: 'saveSpLocal', label: '存为弥音本地歌单', action: 'saveLocal', variant: 'secondary' },
                        ],
                      },
                    ]
                  : []),
                {
                  type: 'track-list',
                  emptyText: busy ? '正在从 Spotify 读取…' : '粘贴任意公开歌单链接即可立刻读取曲目',
                  items: tracks.map(function (s, idx) {
                    return {
                      id: s.id,
                      title: s.title,
                      artist: s.artist,
                      album: s.album,
                      coverUrl: s.coverUrl,
                      action: 'playAt',
                      payload: { index: idx },
                    };
                  }),
                },
                {
                  type: 'collapsible',
                  id: 'spSettings',
                  title: '可选：配置 Spotify API Token',
                  summary: prefs.accessToken ? '已填 Token' : '仅全库搜索时需要',
                  defaultOpen: false,
                  blocks: [
                    {
                      type: 'text-input',
                      id: 'spToken',
                      label: 'Bearer Access Token',
                      value: prefs.accessToken,
                      placeholder: 'BQ...',
                      submitLabel: '保存',
                      action: 'saveToken',
                    },
                  ],
                },
              ],
            },
          ],
        };
      },
      async onAction(action, payload) {
        if (action === 'parseLink') {
          linkInput = String((payload && payload.value) || '').trim();
          const ref = extractSpotifyRef(linkInput);
          if (!ref) {
            ctx.ui.toast('请粘贴有效的 open.spotify.com/playlist 或 /album 链接');
            return;
          }
          busy = true;
          ctx.ui.refreshPanel();
          try {
            const res = await fetchPublicEmbedTracks(ref.kind, ref.id);
            currentTitle = res.title;
            tracks = res.tracks;
            ctx.ui.toast('已读取 ' + tracks.length + ' 首曲目');
          } catch (e) {
            ctx.ui.toast((e && e.message) || '读取失败');
          } finally {
            busy = false;
            ctx.ui.refreshPanel();
          }
          return;
        }
        if (action === 'runSearch') {
          searchQuery = String((payload && payload.value) || '').trim();
          if (!searchQuery) return;
          busy = true;
          ctx.ui.refreshPanel();
          try {
            tracks = await searchWithToken(searchQuery);
            currentTitle = 'Spotify 搜索 · ' + searchQuery;
          } catch (e) {
            ctx.ui.toast((e && e.message) || '搜索失败');
          } finally {
            busy = false;
            ctx.ui.refreshPanel();
          }
          return;
        }
        if (action === 'clearSearch') {
          searchQuery = '';
          tracks = [];
          currentTitle = '';
          ctx.ui.refreshPanel();
          return;
        }
        if (action === 'playAll' && tracks.length) {
          await resolveAndPlay(tracks, 0);
          return;
        }
        if (action === 'playAt' && tracks.length) {
          await resolveAndPlay(tracks, Number(payload && payload.index) || 0);
          return;
        }
        if (action === 'saveLocal' && tracks.length && ctx.localPlaylists) {
          const pl = await ctx.localPlaylists.create(currentTitle || 'Spotify 歌单', '由 Spotify 目录源导入');
          if (pl && pl.id) {
            const added = await ctx.localPlaylists.addTracks(pl.id, tracks);
            ctx.ui.toast('已保存 ' + added + ' 首到弥音本地歌单');
          }
          return;
        }
        if (action === 'saveToken') {
          prefs = { accessToken: String((payload && payload.value) || '').trim(), market: prefs.market || 'US' };
          await ctx.storage.set(STORAGE_KEY, prefs);
          ctx.ui.toast('已保存 Spotify Token');
          ctx.ui.refreshPanel();
        }
      },
    });
  },
});
