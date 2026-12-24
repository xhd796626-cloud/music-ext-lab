// melune-apple-music v1.0.0 (melune-ext/v1, strict ES2019)
// Multi-region Apple Music catalog, charts & cross-source recording playback

module.exports = defineMelunePlugin({
  async setup(ctx) {
    const STORAGE_PREFS = 'am.prefs.v1';
    const REGIONS = [
      { id: 'cn', label: '国区 CN', lang: 'zh-cn' },
      { id: 'hk', label: '港区 HK', lang: 'zh-hk' },
      { id: 'tw', label: '台区 TW', lang: 'zh-tw' },
      { id: 'jp', label: '日区 JP', lang: 'ja-jp' },
      { id: 'us', label: '美区 US', lang: 'en-us' },
      { id: 'gb', label: '英区 UK', lang: 'en-gb' },
    ];

    let prefs = await ctx.storage.get(STORAGE_PREFS, { region: 'hk', mediaUserToken: '' });
    let activeTab = 'charts';
    let keyword = '';
    let busy = false;
    let chartSongs = [];
    let searchSongs = [];

    function highResArtwork(url) {
      return String(url || '')
        .replace(/\/\d+x\d+(?:bb|cc)?\.(jpg|png|webp)/i, '/600x600bb.jpg')
        .replace(/^http:\/\//i, 'https://');
    }

    async function loadTopSongsChart() {
      busy = true;
      ctx.ui.refreshPanel();
      try {
        const sf = prefs.region || 'hk';
        const rssUrl = 'https://rss.applemarketingtools.com/api/v2/' + encodeURIComponent(sf) + '/music/most-played/50/songs.json';
        const res = await ctx.http.request({ url: rssUrl, method: 'GET', timeoutMs: 14000 });
        if (!res || res.status < 200 || res.status >= 300) throw new Error('Apple Music 榜单接口不可达，请检查代理或换区');
        const json = JSON.parse(res.body || '{}');
        const rows = (json && json.feed && json.feed.results) || [];
        chartSongs = rows.map(function (r) {
          return {
            id: 'applemusic:' + sf + ':' + r.id,
            hash: '',
            title: String(r.name || ''),
            artist: String(r.artistName || ''),
            album: String(r.collectionName || ''),
            coverUrl: highResArtwork(r.artworkUrl100 || ''),
            duration: 0,
            sourcePluginId: 'melune-apple-music',
            sourceTrackId: String(r.id || ''),
            extra: { storefront: sf, appleUrl: String(r.url || '') },
          };
        });
      } catch (e) {
        ctx.ui.toast((e && e.message) || '拉取 Apple Music 榜单失败');
      } finally {
        busy = false;
        ctx.ui.refreshPanel();
      }
    }

    async function doSearch(q) {
      const term = String(q || '').trim();
      if (!term) return [];
      const sf = prefs.region || 'hk';
      const url =
        'https://itunes.apple.com/search?media=music&entity=song&limit=30&country=' +
        encodeURIComponent(sf) +
        '&term=' +
        encodeURIComponent(term);
      const res = await ctx.http.request({ url: url, method: 'GET', timeoutMs: 14000 });
      if (!res || res.status < 200 || res.status >= 300) throw new Error('Apple Music 搜索失败 (' + (res ? res.status : 0) + ')');
      const json = JSON.parse(res.body || '{}');
      const rows = (json && json.results) || [];
      return rows.map(function (r) {
        return {
          id: 'applemusic:' + sf + ':' + r.trackId,
          hash: '',
          title: String(r.trackName || ''),
          artist: String(r.artistName || ''),
          album: String(r.collectionName || ''),
          coverUrl: highResArtwork(r.artworkUrl100 || r.artworkUrl60 || ''),
          duration: Math.round(Number(r.trackTimeMillis || 0) / 1000),
          sourcePluginId: 'melune-apple-music',
          sourceTrackId: String(r.trackId || ''),
          extra: { storefront: sf, isrc: String(r.isrc || '') },
        };
      });
    }

    async function playAppleTracks(list, startIndex) {
      if (!list.length) return;
      ctx.ui.toast('正在按同一录音跨源匹配完整无损音频（绝不用 30s 试听）');
      await ctx.player.playTracks(list, startIndex);
    }

    if (typeof ctx.registerSearchProvider === 'function') {
      ctx.registerSearchProvider({
        id: 'melune-apple-music',
        label: 'Apple Music',
        badge: 'AM',
        async search(q) {
          const songs = await doSearch(q).catch(function () { return []; });
          return { songs: songs, total: songs.length };
        },
      });
    }

    ctx.registerPanel({
      title: 'Apple Music 换区',
      async render() {
        const curRegionObj = REGIONS.find(function (r) { return r.id === prefs.region; }) || REGIONS[1];
        const activeList = activeTab === 'charts' ? chartSongs : searchSongs;
        return {
          displayMode: 'page',
          sections: [
            {
              blocks: [
                {
                  type: 'compact-header',
                  title: 'Apple Music · ' + curRegionObj.label,
                  subtitle: '免登录六区秒切 · 跨源精准匹配同一录音播放',
                  primaryAction: { label: '播放全部', action: 'playAll', disabled: !activeList.length },
                  secondaryAction: { label: '存本地歌单', action: 'saveLocal', disabled: !activeList.length },
                },
                {
                  type: 'filter-chips',
                  title: '切换区服（Storefront）',
                  items: REGIONS.map(function (r) {
                    return { id: 'reg-' + r.id, label: r.label, active: prefs.region === r.id, action: 'setRegion', payload: { region: r.id } };
                  }),
                },
                {
                  type: 'segmented',
                  id: 'amTab',
                  value: activeTab,
                  action: 'switchTab',
                  options: [
                    { id: 'charts', label: '热歌 Top 50' },
                    { id: 'search', label: '全库搜索' },
                  ],
                },
                ...(activeTab === 'search'
                  ? [
                      {
                        type: 'search-bar',
                        id: 'amSearch',
                        placeholder: '在 ' + curRegionObj.label + ' 曲库搜索歌名、歌手或专辑…',
                        value: keyword,
                        submitLabel: busy ? '搜索中' : '搜索',
                        action: 'runSearch',
                        clearAction: 'clearSearch',
                      },
                    ]
                  : []),
                {
                  type: 'track-list',
                  emptyText: busy ? '正在从 Apple Music 拉取数据…' : '暂无曲目',
                  items: activeList.map(function (s, idx) {
                    return {
                      id: s.id,
                      title: s.title,
                      artist: s.artist,
                      album: s.album,
                      coverUrl: s.coverUrl,
                      rank: activeTab === 'charts' ? idx + 1 : undefined,
                      action: 'playAt',
                      payload: { index: idx },
                    };
                  }),
                },
              ],
            },
          ],
        };
      },
      async onAction(action, payload) {
        if (action === 'setRegion' && payload && payload.region) {
          prefs = Object.assign({}, prefs, { region: String(payload.region) });
          await ctx.storage.set(STORAGE_PREFS, prefs);
          if (activeTab === 'charts') {
            await loadTopSongsChart();
          } else if (keyword) {
            busy = true;
            ctx.ui.refreshPanel();
            try { searchSongs = await doSearch(keyword); } finally { busy = false; ctx.ui.refreshPanel(); }
          } else {
            ctx.ui.refreshPanel();
          }
          return;
        }
        if (action === 'switchTab') {
          activeTab = String((payload && payload.value) || 'charts');
          if (activeTab === 'charts' && !chartSongs.length) await loadTopSongsChart();
          else ctx.ui.refreshPanel();
          return;
        }
        if (action === 'runSearch') {
          keyword = String((payload && payload.value) || '').trim();
          if (!keyword) return;
          busy = true;
          ctx.ui.refreshPanel();
          try { searchSongs = await doSearch(keyword); } catch (e) { ctx.ui.toast((e && e.message) || '搜索失败'); }
          finally { busy = false; ctx.ui.refreshPanel(); }
          return;
        }
        if (action === 'clearSearch') {
          keyword = '';
          searchSongs = [];
          ctx.ui.refreshPanel();
          return;
        }
        const activeList = activeTab === 'charts' ? chartSongs : searchSongs;
        if (action === 'playAll' && activeList.length) {
          await playAppleTracks(activeList, 0);
          return;
        }
        if (action === 'playAt' && activeList.length) {
          await playAppleTracks(activeList, Number(payload && payload.index) || 0);
          return;
        }
        if (action === 'saveLocal' && activeList.length && ctx.localPlaylists) {
          const title = activeTab === 'charts' ? 'Apple Music ' + (prefs.region || 'hk').toUpperCase() + ' Top 50' : 'Apple Music · ' + keyword;
          const pl = await ctx.localPlaylists.create(title, '由 Apple Music 换区源导入');
          if (pl && pl.id) {
            const added = await ctx.localPlaylists.addTracks(pl.id, activeList);
            ctx.ui.toast('已保存 ' + added + ' 首到弥音本地歌单');
          }
        }
      },
    });

    void loadTopSongsChart();
  },
});
