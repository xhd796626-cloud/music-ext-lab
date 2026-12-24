// melune-kuwo-music v1.0.0 (melune-ext/v1, strict ES2019)
// Ported from Coda Kuwo Music plugin

module.exports = defineMelunePlugin({
  async setup(ctx) {
    const SEARCH_URL = 'https://search.kuwo.cn/r.s';
    const ANTI_URL = 'https://antiserver.kuwo.cn/anti.s';
    const MOBI_URL = 'https://mobi.kuwo.cn/mobi.s';
    const STORAGE_PREFS = 'kuwo.prefs.v1';
    const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1';
    const HOT_WORDS = ['周杰伦', '陈奕迅', '林俊杰', '王菲', '邓紫棋', '陶喆', '怀旧金曲', '粤语老歌'];

    let prefs = await ctx.storage.get(STORAGE_PREFS, { enableResolver: true, userid: '', sid: '' });
    let keyword = '';
    let searching = false;
    let searchSongs = [];

    function cleanHtmlEntities(s) {
      return String(s || '')
        .replace(/&nbsp;/g, ' ')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .trim();
    }

    function coverOf(pic) {
      const s = String(pic || '').trim();
      if (!s) return '';
      if (/^https?:\/\//i.test(s)) return s.replace(/^http:\/\//i, 'https://');
      return 'https://img1.kuwo.cn/star/albumcover/' + s.replace(/^\/+/, '');
    }

    async function doSearch(q, page, pageSize) {
      const kw = String(q || '').trim();
      if (!kw) return [];
      const pn = Math.max(0, (Number(page) || 1) - 1);
      const rn = Math.min(30, Math.max(5, Number(pageSize) || 20));
      const url =
        SEARCH_URL +
        '?client=kt&all=' +
        encodeURIComponent(kw) +
        '&pn=' + pn +
        '&rn=' + rn +
        '&uid=794762570&ver=kwplayer_ar_9.2.2.1&vipver=1&show_copyright_off=1&newver=1&ft=music&cluster=0&strategy=2012&encoding=utf8&rformat=json&vermerge=1&mobi=1';
      const res = await ctx.http.request({
        url: url,
        method: 'GET',
        headers: { 'User-Agent': UA },
        timeoutMs: 12000,
      });
      if (!res || res.status < 200 || res.status >= 300) return [];
      let json = null;
      try {
        json = JSON.parse(String(res.body || '{}').replace(/'/g, '"'));
      } catch (e) {
        return [];
      }
      const list = (json && json.abslist) || [];
      return list.map(function (item) {
        const rid = String(item.MUSICRID || item.DC_TARGETID || '').replace(/^MUSIC_/i, '').trim();
        return {
          id: 'kuwo:' + rid,
          hash: '',
          title: cleanHtmlEntities(item.SONGNAME || item.NAME || '未知歌曲'),
          artist: cleanHtmlEntities(item.ARTIST || '未知歌手').replace(/&/g, ' / '),
          album: cleanHtmlEntities(item.ALBUM || ''),
          coverUrl: coverOf(item.web_albumpic_short || item.hts_MVPIC || ''),
          duration: Math.max(0, parseInt(item.DURATION || '0', 10) || 0),
          sourcePluginId: 'melune-kuwo-music',
          sourceTrackId: rid,
          extra: { kuwoRid: rid },
        };
      }).filter(function (s) { return Boolean(s.sourceTrackId); });
    }

    async function resolveKuwoStream(rid, quality) {
      if (!rid) return null;
      const hasAuth = Boolean(prefs.userid && prefs.sid);
      const ladder = [];
      if (hasAuth && (quality === 'flac' || quality === 'high')) {
        ladder.push({ br: '2000kflac', fmt: 'flac', q: 'flac', tag: '酷我 · 无损 FLAC' });
      }
      if (quality !== '128') {
        ladder.push({ br: '320kmp3', fmt: 'mp3', q: '320', tag: '酷我 · 320k' });
      }
      ladder.push({ br: '128kmp3', fmt: 'mp3', q: '128', tag: '酷我 · 128k' });

      // 1. Try antiserver.kuwo.cn/anti.s (Coda Kuwo direct antiUrl)
      for (let i = 0; i < ladder.length; i += 1) {
        const t = ladder[i];
        let qStr =
          'type=convert_url&format=' + encodeURIComponent(t.fmt) +
          '&response=url&rid=MUSIC_' + encodeURIComponent(rid) +
          '&br=' + encodeURIComponent(t.br);
        const headers = { 'User-Agent': UA };
        if (hasAuth) {
          qStr += '&user=' + encodeURIComponent(prefs.userid) + '&sid=' + encodeURIComponent(prefs.sid);
          headers.Cookie = 'userid=' + prefs.userid + '; sid=' + prefs.sid;
        }
        try {
          const res = await ctx.http.request({
            url: ANTI_URL + '?' + qStr,
            method: 'GET',
            headers: headers,
            timeoutMs: 12000,
          });
          const text = String((res && res.body) || '').trim();
          if (/^https?:\/\/\S+/.test(text)) {
            const cleanUrl = text.replace(/^http:\/\//i, 'https://');
            const isFlac = /\.flac(\?|$)/i.test(cleanUrl);
            return {
              url: cleanUrl,
              quality: isFlac ? 'flac' : t.q === 'flac' ? '320' : t.q,
              sourceTag: isFlac ? '酷我 · 无损 FLAC' : t.tag,
            };
          }
        } catch (e) {}
      }

      // 2. Fallback: mobi.kuwo.cn convert_url_with_sign
      try {
        const mUrl =
          MOBI_URL +
          '?f=web&source=kwplayer_ar_5.1.0.0_B_jiakong_vh.apk&type=convert_url_with_sign&rid=' +
          encodeURIComponent(rid) +
          '&br=' + (quality === '128' ? '128kmp3' : '320kmp3');
        const mr = await ctx.http.request({ url: mUrl, method: 'GET', headers: { 'User-Agent': UA }, timeoutMs: 10000 });
        const mj = JSON.parse((mr && mr.body) || '{}');
        const url = String((mj && mj.data && mj.data.url) || '').trim().replace(/^http:\/\//i, 'https://');
        if (url && /^https?:\/\//i.test(url)) {
          return { url: url, quality: quality === '128' ? '128' : '320', sourceTag: '酷我 · 音频直链' };
        }
      } catch (e) {}
      return null;
    }

    if (typeof ctx.registerSearchProvider === 'function') {
      ctx.registerSearchProvider({
        id: 'melune-kuwo-music',
        label: '酷我音乐',
        badge: '酷我',
        async search(q, page, pageSize) {
          const songs = await doSearch(q, page, pageSize);
          return { songs: songs, total: songs.length };
        },
      });
    }

    ctx.registerAudioResolver({
      id: 'melune-kuwo-music',
      label: '酷我音乐',
      async searchCandidates(song) {
        if (!prefs.enableResolver) return [];
        const rows = await doSearch((song.title || '') + ' ' + (song.artist || ''), 1, 8).catch(function () { return []; });
        return rows.map(function (r) {
          return {
            id: r.sourceTrackId,
            platform: 'kuwo',
            platformLabel: '酷我音乐',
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
        return resolveKuwoStream(String((cand && ((cand.extra && cand.extra.kuwoRid) || cand.id)) || ''), quality);
      },
      async resolveFallback(song, quality) {
        if (!prefs.enableResolver && song.sourcePluginId !== 'melune-kuwo-music') return null;
        if (song.sourcePluginId === 'melune-kuwo-music' && song.sourceTrackId) {
          const hit = await resolveKuwoStream(song.sourceTrackId, quality);
          if (hit) return hit;
        }
        const rows = await doSearch((song.title || '') + ' ' + (song.artist || ''), 1, 5).catch(function () { return []; });
        return rows.length ? resolveKuwoStream(rows[0].sourceTrackId, quality) : null;
      },
    });

    ctx.registerPanel({
      title: '酷我音乐',
      async render() {
        return {
          displayMode: 'page',
          sections: [
            {
              blocks: [
                {
                  type: 'compact-header',
                  title: '酷我音乐源',
                  subtitle: '免登录直搜直听 · 支持填入酷我 uid/sid 解锁高品与无损',
                },
                {
                  type: 'search-bar',
                  id: 'kwSearch',
                  placeholder: '搜索酷我歌曲、歌手或专辑…',
                  value: keyword,
                  submitLabel: searching ? '搜索中' : '搜索',
                  action: 'runSearch',
                  clearAction: 'clearSearch',
                },
                {
                  type: 'filter-chips',
                  items: HOT_WORDS.map(function (w) {
                    return { id: 'kw-' + w, label: w, active: keyword === w, action: 'runSearch', payload: { value: w } };
                  }),
                },
                ...(searchSongs.length
                  ? [
                      {
                        type: 'button-row',
                        buttons: [
                          { id: 'kwPlayAll', label: '播放全部', action: 'playAll', variant: 'primary' },
                          { id: 'kwSaveLocal', label: '存为弥音本地歌单', action: 'saveLocal', variant: 'secondary' },
                        ],
                      },
                    ]
                  : []),
                {
                  type: 'track-list',
                  emptyText: searching ? '正在搜索酷我曲库…' : '输入歌名或点击热词搜索',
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
                  type: 'collapsible',
                  id: 'kwAuth',
                  title: '酷我换源与账号设置',
                  summary: prefs.userid ? '已配 uid' : '免登录模式',
                  defaultOpen: false,
                  blocks: [
                    {
                      type: 'toggle',
                      id: 'kwResolver',
                      label: '参与弥音全局换源/解灰',
                      sub: '主源无版权时自动从酷我匹配直链',
                      value: prefs.enableResolver,
                      action: 'toggleResolver',
                    },
                    {
                      type: 'text-input',
                      id: 'kwCred',
                      label: '可选：填入 userid:sid（解锁会员无损）',
                      value: prefs.userid && prefs.sid ? prefs.userid + ':' + prefs.sid : '',
                      placeholder: '格式 userid:sid',
                      submitLabel: '保存凭证',
                      action: 'saveCred',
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
          searching = true;
          ctx.ui.refreshPanel();
          try { searchSongs = await doSearch(keyword, 1, 25); } finally { searching = false; ctx.ui.refreshPanel(); }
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
          const pl = await ctx.localPlaylists.create('酷我 · ' + keyword, '由酷我音乐源导入');
          if (pl && pl.id) {
            const added = await ctx.localPlaylists.addTracks(pl.id, searchSongs);
            ctx.ui.toast('已保存 ' + added + ' 首到本地歌单');
          }
          return;
        }
        if (action === 'toggleResolver') {
          prefs = Object.assign({}, prefs, { enableResolver: !prefs.enableResolver });
          await ctx.storage.set(STORAGE_PREFS, prefs);
          ctx.ui.refreshPanel();
          return;
        }
        if (action === 'saveCred') {
          const raw = String((payload && payload.value) || '').trim();
          const parts = raw.split(':');
          prefs = Object.assign({}, prefs, { userid: (parts[0] || '').trim(), sid: (parts[1] || '').trim() });
          await ctx.storage.set(STORAGE_PREFS, prefs);
          ctx.ui.toast(prefs.userid ? '已保存酷我凭证' : '已清除酷我凭证');
          ctx.ui.refreshPanel();
        }
      },
    });
  },
});
