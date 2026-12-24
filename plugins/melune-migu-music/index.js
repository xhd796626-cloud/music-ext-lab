// melune-migu-music v1.0.0 (melune-ext/v1, strict ES2019)
// Ported from Coda Migu Music protocol

module.exports = defineMelunePlugin({
  async setup(ctx) {
    const PC_API = 'https://app.u.nf.migu.cn';
    const APP_API = 'https://app.c.nf.migu.cn';
    const IMG_BASE = 'https://d.musicapp.migu.cn';
    const APP_UA = 'Android_migu';
    const APP_VER = '5.0.1';
    const STORAGE_PREFS = 'migu.prefs.v1';
    const HOT_WORDS = ['周杰伦', '稻香', '七里香', '林俊杰', '陈奕迅', '五月天', '邓紫棋', '陶喆'];

    let prefs = await ctx.storage.get(STORAGE_PREFS, { enableResolver: true, cookie: '' });
    let keyword = '';
    let searching = false;
    let searchSongs = [];

    function fixImg(v) {
      const s = String(v || '').trim();
      if (!s) return '';
      if (/^https?:\/\//i.test(s)) return s.replace(/^http:\/\//i, 'https://');
      if (s.indexOf('//') === 0) return 'https:' + s;
      return IMG_BASE + (s.charAt(0) === '/' ? s : '/' + s);
    }

    function toMeluneSong(raw) {
      const contentId = String((raw && (raw.contentId || raw.id)) || '').trim();
      const copyrightId = String((raw && raw.copyrightId) || '').trim();
      const title = String((raw && (raw.songName || raw.name || raw.title)) || '未知歌曲').trim();
      const singers = Array.isArray(raw && raw.singerList)
        ? raw.singerList.map(function (s) { return String((s && s.name) || ''); }).filter(Boolean).join(' / ')
        : String((raw && (raw.singer || raw.artist)) || '未知歌手');
      const album = String((raw && (raw.album || (raw.albumObj && raw.albumObj.name))) || '').trim();
      const cover = fixImg(
        (raw && raw.imgItems && raw.imgItems[0] && raw.imgItems[0].img) ||
        (raw && raw.albumImgs && raw.albumImgs[0] && raw.albumImgs[0].img) ||
        (raw && raw.img) || '',
      );
      const dur = Number((raw && (raw.duration || raw.length)) || 0);
      return {
        id: 'migu:' + (contentId || copyrightId),
        hash: '',
        title: title,
        artist: singers || '未知歌手',
        album: album,
        coverUrl: cover,
        duration: dur > 3600 ? Math.round(dur / 1000) : Math.round(dur),
        sourcePluginId: 'melune-migu-music',
        sourceTrackId: contentId || copyrightId,
        extra: { miguContentId: contentId, miguCopyrightId: copyrightId },
      };
    }

    async function doSearch(q, page, pageSize) {
      const text = String(q || '').trim();
      if (!text) return [];
      const url =
        PC_API +
        '/pc/resource/song/item/search/v1.0?text=' +
        encodeURIComponent(text) +
        '&pageNo=' +
        Math.max(1, Number(page) || 1) +
        '&pageSize=' +
        Math.min(30, Math.max(5, Number(pageSize) || 20));
      const res = await ctx.http.request({
        url: url,
        method: 'GET',
        headers: {
          Referer: 'https://music.migu.cn/',
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126.0.0.0 Safari/537.36',
          Cookie: prefs.cookie || '',
        },
        timeoutMs: 12000,
      });
      if (!res || res.status < 200 || res.status >= 300) return [];
      let json = null;
      try { json = JSON.parse(res.body || '{}'); } catch (e) { return []; }
      const rows = (json && (json.data || json.songResultData && json.songResultData.result || json.musics)) || [];
      const arr = Array.isArray(rows) ? rows : Array.isArray(rows.result) ? rows.result : [];
      return arr.map(toMeluneSong).filter(function (s) { return Boolean(s.sourceTrackId); });
    }

    async function resolveMiguStream(contentId, copyrightId, quality) {
      if (!contentId && !copyrightId) return null;
      const flags = [];
      if (quality === 'high' || quality === 'flac') {
        flags.push({ flag: 'SQ', q: 'flac', tag: '咪咕 · 无损 FLAC' });
      }
      if (quality !== '128') {
        flags.push({ flag: 'HQ', q: '320', tag: '咪咕 · 320k' });
      }
      flags.push({ flag: 'PQ', q: '128', tag: '咪咕 · 128k' });

      for (let i = 0; i < flags.length; i += 1) {
        const f = flags[i];
        const query =
          'toneFlag=' + encodeURIComponent(f.flag) +
          '&netType=00&userId=&ua=' + encodeURIComponent(APP_UA) +
          '&version=' + encodeURIComponent(APP_VER) +
          '&channel=0&copyrightId=' + encodeURIComponent(copyrightId || '') +
          '&contentId=' + encodeURIComponent(contentId || '') +
          '&resourceType=2';
        const url = APP_API + '/MIGUM2.0/v1.0/content/sub/listenSong.do?' + query;
        try {
          const res = await ctx.http.request({
            url: url,
            method: 'GET',
            headers: {
              'User-Agent': APP_UA,
              Referer: 'https://music.migu.cn/',
              Cookie: prefs.cookie || '',
            },
            timeoutMs: 12000,
          });
          const loc = (res && res.headers && (res.headers.location || res.headers.Location)) || '';
          if (loc && /^https?:\/\//i.test(loc)) {
            return { url: loc, quality: f.q, sourceTag: f.tag };
          }
          if (res && res.url && res.url !== url && /\.(mp3|flac|m4a|aac)/i.test(res.url)) {
            return { url: res.url, quality: f.q, sourceTag: f.tag };
          }
        } catch (e) {
          // fallback to next flag
        }
      }
      // Fallback: Migu public H5 listen API
      if (copyrightId) {
        try {
          const h5Url =
            'https://c.musicapp.migu.cn/MIGUM2.0/v1.0/content/resourceinfo.do?copyrightId=' +
            encodeURIComponent(copyrightId) +
            '&resourceType=2';
          const res = await ctx.http.request({
            url: h5Url,
            method: 'GET',
            headers: { Referer: 'https://music.migu.cn/', 'User-Agent': APP_UA },
            timeoutMs: 10000,
          });
          const j = JSON.parse((res && res.body) || '{}');
          const info = j && j.resource && j.resource[0];
          const rates = (info && (info.newRateFormats || info.rateFormats)) || [];
          for (let k = rates.length - 1; k >= 0; k -= 1) {
            const rf = rates[k];
            const rawUrl = String((rf && (rf.androidUrl || rf.url)) || '');
            if (rawUrl) {
              const cleanUrl = rawUrl.replace(/^ftp:\/\/[^/]+/i, 'https://freetyst.nf.migu.cn');
              if (/^https?:\/\//i.test(cleanUrl)) {
                const isFlac = /\.flac/i.test(cleanUrl);
                return {
                  url: cleanUrl,
                  quality: isFlac ? 'flac' : /320|HQ/i.test(String(rf.formatType || '')) ? '320' : '128',
                  sourceTag: isFlac ? '咪咕 · 无损 FLAC' : '咪咕 · 音频直链',
                };
              }
            }
          }
        } catch (e) {
          // ignore
        }
      }
      return null;
    }

    if (typeof ctx.registerSearchProvider === 'function') {
      ctx.registerSearchProvider({
        id: 'melune-migu-music',
        label: '咪咕音乐',
        badge: '咪咕',
        async search(q, page, pageSize) {
          const songs = await doSearch(q, page, pageSize);
          return { songs: songs, total: songs.length };
        },
      });
    }

    ctx.registerAudioResolver({
      id: 'melune-migu-music',
      label: '咪咕音乐',
      async searchCandidates(song) {
        if (!prefs.enableResolver) return [];
        const q = (song.title || '') + (song.artist ? ' ' + song.artist : '');
        const rows = await doSearch(q, 1, 8).catch(function () { return []; });
        return rows.map(function (r) {
          return {
            id: r.sourceTrackId,
            platform: 'migu',
            platformLabel: '咪咕音乐',
            title: r.title,
            artist: r.artist,
            album: r.album,
            duration: r.duration,
            coverUrl: r.coverUrl,
            extra: r.extra,
          };
        });
      },
      async resolveCandidate(cand, quality) {
        const cid = String((cand && cand.extra && cand.extra.miguContentId) || (cand && cand.id) || '');
        const crid = String((cand && cand.extra && cand.extra.miguCopyrightId) || '');
        return resolveMiguStream(cid, crid, quality);
      },
      async resolveFallback(song, quality) {
        if (!prefs.enableResolver && song.sourcePluginId !== 'melune-migu-music') return null;
        if (song.sourcePluginId === 'melune-migu-music') {
          const cid = String((song.extra && song.extra.miguContentId) || song.sourceTrackId || '');
          const crid = String((song.extra && song.extra.miguCopyrightId) || '');
          const hit = await resolveMiguStream(cid, crid, quality);
          if (hit) return hit;
        }
        const q = (song.title || '') + (song.artist ? ' ' + song.artist : '');
        const rows = await doSearch(q, 1, 5).catch(function () { return []; });
        if (!rows.length) return null;
        return resolveMiguStream(rows[0].extra.miguContentId, rows[0].extra.miguCopyrightId, quality);
      },
    });

    ctx.registerPanel({
      title: '咪咕音乐',
      async render() {
        return {
          displayMode: 'page',
          sections: [
            {
              blocks: [
                {
                  type: 'compact-header',
                  title: '咪咕音乐源',
                  subtitle: '补齐周杰伦等热门无损版权 · 免登录直搜',
                },
                {
                  type: 'search-bar',
                  id: 'mgSearch',
                  placeholder: '搜索咪咕歌曲或歌手…',
                  value: keyword,
                  submitLabel: searching ? '搜索中' : '搜索',
                  action: 'runSearch',
                  clearAction: 'clearSearch',
                },
                {
                  type: 'filter-chips',
                  items: HOT_WORDS.map(function (w) {
                    return { id: 'mg-' + w, label: w, active: keyword === w, action: 'runSearch', payload: { value: w } };
                  }),
                },
                ...(searchSongs.length
                  ? [
                      {
                        type: 'button-row',
                        buttons: [
                          { id: 'playAll', label: '播放全部', action: 'playAll', variant: 'primary' },
                          { id: 'saveLocal', label: '存为本地歌单', action: 'saveLocal', variant: 'secondary' },
                        ],
                      },
                    ]
                  : []),
                {
                  type: 'track-list',
                  emptyText: searching ? '正在搜索咪咕曲库…' : '点选热词或输入歌名搜索',
                  items: searchSongs.map(function (s, idx) {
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
                  type: 'toggle',
                  id: 'mgResolver',
                  label: '参与弥音全局换源/解灰',
                  sub: '其他源灰歌或仅试听时自动走咪咕曲库匹配',
                  value: prefs.enableResolver,
                  action: 'toggleResolver',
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
          searching = true;
          ctx.ui.refreshPanel();
          try {
            searchSongs = await doSearch(keyword, 1, 25);
          } finally {
            searching = false;
            ctx.ui.refreshPanel();
          }
          return;
        }
        if (action === 'clearSearch') {
          keyword = '';
          searchSongs = [];
          ctx.ui.refreshPanel();
          return;
        }
        if (action === 'playAll' && searchSongs.length) {
          await ctx.player.playTracks(searchSongs, 0);
          return;
        }
        if (action === 'playAt' && searchSongs.length) {
          await ctx.player.playTracks(searchSongs, Number(payload && payload.index) || 0);
          return;
        }
        if (action === 'saveLocal' && searchSongs.length && ctx.localPlaylists) {
          const pl = await ctx.localPlaylists.create('咪咕 · ' + keyword, '由咪咕音乐源导入');
          if (pl && pl.id) {
            const added = await ctx.localPlaylists.addTracks(pl.id, searchSongs);
            ctx.ui.toast('已保存 ' + added + ' 首到本地歌单');
          }
          return;
        }
        if (action === 'toggleResolver') {
          prefs = { enableResolver: !prefs.enableResolver, cookie: prefs.cookie };
          await ctx.storage.set(STORAGE_PREFS, prefs);
          ctx.ui.refreshPanel();
        }
      },
    });
  },
});
