// melune-bodian-music v1.0.0 (melune-ext/v1, strict ES2019)
// Ported from Coda Bodian protocol (bd-api.kuwo.cn MD5 signed API)

module.exports = defineMelunePlugin({
  async setup(ctx) {
    const API_BASE = 'https://bd-api.kuwo.cn';
    const STORAGE_AUTH = 'bodian.auth.v1';
    const STORAGE_DEV = 'bodian.dev.v1';
    const STORAGE_PREFS = 'bodian.prefs.v1';
    const HOT_TAGS = ['周杰伦', '陈奕迅', '林俊杰', '邓紫棋', '王菲', '粤语经典', '华语热歌', '欧美流行'];

    function randHex(len) {
      const hex = '0123456789abcdef';
      let out = '';
      for (let i = 0; i < len; i += 1) {
        out += hex[Math.floor(Math.random() * 16)];
      }
      return out;
    }

    let deviceId = await ctx.storage.get(STORAGE_DEV, '');
    if (!deviceId || deviceId.length !== 32) {
      deviceId = randHex(32);
      await ctx.storage.set(STORAGE_DEV, deviceId);
    }

    let auth = await ctx.storage.get(STORAGE_AUTH, { uid: '', token: '', nickname: '' });
    let prefs = await ctx.storage.get(STORAGE_PREFS, { enableResolver: true, preferLossless: true });

    let activeTab = 'discover';
    let keyword = '';
    let searching = false;
    let searchSongs = [];
    let charts = [];
    let chartTracks = [];
    let activeChartTitle = '';
    let loadingChart = false;
    let qrState = { key: '', url: '', status: '' };

    function encodeFormVal(v) {
      return encodeURIComponent(String(v == null ? '' : v))
        .replace(/[!'()~]/g, function (c) { return '%' + c.charCodeAt(0).toString(16).toUpperCase(); })
        .replace(/%20/g, '+');
    }

    function formEncode(pairs) {
      return pairs.map(function (p) { return encodeFormVal(p[0]) + '=' + encodeFormVal(p[1]); }).join('&');
    }

    function sortedJson(val) {
      if (Array.isArray(val)) return '[' + val.map(sortedJson).join(',') + ']';
      if (val && typeof val === 'object') {
        return '{' + Object.keys(val).sort().map(function (k) {
          return JSON.stringify(k) + ':' + sortedJson(val[k]);
        }).join(',') + '}';
      }
      return JSON.stringify(val);
    }

    function signRequest(path, queryStr, bodyStr) {
      let seed = 'kuwotest' + queryStr.replace(/[^A-Za-z0-9]/g, '').split('').sort().join('');
      if (bodyStr) seed += ctx.crypto.md5Hex(bodyStr + 'kuwotest');
      return ctx.crypto.md5Hex(seed + path);
    }

    async function callApi(path, opts) {
      const o = opts || {};
      const method = o.method || 'GET';
      const useAuth = !o.anonymous && auth && auth.uid && auth.token;
      const pairs = (o.params || []).concat([
        ['uid', useAuth ? String(auth.uid) : '-1'],
        ['token', useAuth ? String(auth.token) : ''],
      ]);
      const bodyStr = o.body && method !== 'GET' ? sortedJson(o.body) : '';
      if (o.signed) {
        pairs.push(['timestamp', String(Date.now())]);
        pairs.push(['sign', signRequest(path, formEncode(pairs), bodyStr)]);
      }
      const url = API_BASE + path + '?' + formEncode(pairs);
      const headers = {
        plat: 'win',
        channel: 'W1',
        ver: '1.1.7',
        svrver: '13',
        'api-ver': 'application/json',
        brand: 'Windows',
        net: 'wifi',
        devid: deviceId,
        qimei36: deviceId,
        'Content-Type': 'application/json',
        'User-Agent': 'Dart/3.3 (dart:io)',
      };
      if (useAuth) {
        headers.uid = String(auth.uid);
        headers.token = String(auth.token);
      }
      const res = await ctx.http.request({
        url: url,
        method: method,
        headers: headers,
        body: bodyStr || undefined,
        timeoutMs: 12000,
      });
      if (!res || res.status < 200 || res.status >= 300) {
        throw new Error('波点接口响应异常 (' + (res ? res.status : 0) + ')');
      }
      let json = null;
      try { json = JSON.parse(res.body || '{}'); } catch (e) { throw new Error('波点返回数据解析失败'); }
      const code = Number(json && json.code);
      if (code !== 200) {
        if (code === 407) throw new Error('波点音乐存在地区版权限制，请关闭海外代理');
        if (code === 11012 || code === -101) throw new Error('波点登录已失效，请重新扫码');
        throw new Error((json && (json.msg || json.message)) || ('波点请求被拒 (' + code + ')'));
      }
      return json;
    }

    function toMeluneSong(row) {
      const rid = String((row && (row.id || row.rid || row.musicId)) || '').replace(/^MUSIC_/i, '').trim();
      const title = String((row && (row.name || row.songName || row.title)) || '未知歌曲').trim();
      const artist = String((row && (row.artist || row.artistName || row.singer)) || '未知歌手').trim();
      const album = String((row && (row.album || row.albumName)) || '').trim();
      const pic = String((row && (row.pic || row.pic120 || row.albumPic || row.cover)) || '').replace(/^http:\/\//i, 'https://');
      const dur = Number((row && (row.duration || row.songTimeMinutes)) || 0);
      const freeSign = String((row && (row.freeSign || row.fsig)) || '').slice(0, 4096);
      return {
        id: 'bodian:' + rid,
        hash: '',
        title: title,
        artist: artist,
        album: album,
        coverUrl: pic,
        duration: dur > 3600 ? Math.round(dur / 1000) : Math.round(dur),
        sourcePluginId: 'melune-bodian-music',
        sourceTrackId: rid,
        extra: { bodianId: rid, freeSign: freeSign },
      };
    }

    async function doSearch(q, page, pageSize) {
      const kw = String(q || '').trim();
      if (!kw) return [];
      const pn = Math.max(1, Number(page) || 1);
      const rn = Math.min(30, Math.max(5, Number(pageSize) || 20));
      const json = await callApi('/api/search/music/list', {
        params: [['keyword', kw], ['pn', String(pn)], ['rn', String(rn)], ['correct', '1']],
        signed: true,
      });
      const list = (json.data && (json.data.list || json.data.dataList || json.data.musicList)) || [];
      return list.map(toMeluneSong).filter(function (s) { return Boolean(s.sourceTrackId); });
    }

    async function resolveBodianStream(rid, freeSign, quality) {
      if (!rid) return null;
      const tiers = [];
      if (prefs.preferLossless && (quality === 'flac' || quality === 'high')) {
        tiers.push({ format: 'flac', br: '2000kflac', q: 'flac', tag: '波点 · 无损 FLAC' });
      }
      if (quality !== '128') {
        tiers.push({ format: 'mp3', br: '320kmp3', q: '320', tag: '波点 · 320k' });
      }
      tiers.push({ format: 'mp3', br: '128kmp3', q: '128', tag: '波点 · 128k' });

      if (freeSign) {
        try {
          await callApi('/api/play/music/v2/checkRight', {
            params: [['musicId', rid], ['freeSign', freeSign]],
            signed: true,
          });
        } catch (e) {
          // continue trying audioUrl directly
        }
      }

      for (let i = 0; i < tiers.length; i += 1) {
        const tier = tiers[i];
        try {
          const json = await callApi('/api/play/music/v2/audioUrl', {
            params: [
              ['devId', deviceId],
              ['musicId', rid],
              ['format', tier.format],
              ['br', tier.br],
              ['freeSign', freeSign || ''],
            ],
            signed: true,
          });
          const d = json && json.data ? json.data : {};
          const url = String(d.audioHttpsUrl || d.audioUrl || '').trim();
          if (url && /^https?:\/\//i.test(url)) {
            const actualFmt = String(d.format || tier.format).toLowerCase();
            const actualBr = Number(d.bitrate || 0);
            const realQ = actualFmt === 'flac' ? 'flac' : actualBr >= 300 ? '320' : '128';
            const realTag = realQ === 'flac' ? '波点 · 无损 FLAC' : realQ === '320' ? '波点 · 320k' : '波点 · 128k';
            return { url: url, quality: realQ, sourceTag: realTag };
          }
        } catch (e) {
          // try lower tier
        }
      }
      return null;
    }

    async function loadCharts() {
      loadingChart = true;
      ctx.ui.refreshPanel();
      try {
        const json = await callApi('/api/service/home/bangNew', { signed: true });
        const raw = (json.data && (json.data.list || json.data.bangList || json.data.dataList)) || [];
        charts = raw.slice(0, 12).map(function (b) {
          return {
            id: String(b.id || b.sourceid || ''),
            name: String(b.name || b.title || '波点热榜'),
            coverUrl: String(b.pic || b.pic2 || b.cover || '').replace(/^http:\/\//i, 'https://'),
            subtitle: String(b.intro || b.pub || '波点官方排行'),
          };
        }).filter(function (c) { return Boolean(c.id); });
      } catch (e) {
        ctx.log('warn', 'loadCharts failed: ' + (e && e.message ? e.message : e));
      } finally {
        loadingChart = false;
        ctx.ui.refreshPanel();
      }
    }

    async function openChart(chart) {
      loadingChart = true;
      activeChartTitle = chart.name;
      chartTracks = [];
      ctx.ui.refreshPanel();
      try {
        const json = await callApi('/api/service/bang/' + encodeURIComponent(chart.id) + '/musics', {
          params: [['pn', '1'], ['rn', '50']],
          signed: true,
        });
        const list = (json.data && (json.data.musicList || json.data.list || json.data.dataList)) || [];
        chartTracks = list.map(toMeluneSong).filter(function (s) { return Boolean(s.sourceTrackId); });
      } catch (e) {
        ctx.ui.toast((e && e.message) || '加载波点榜单失败');
      } finally {
        loadingChart = false;
        ctx.ui.refreshPanel();
      }
    }

    async function saveTracksToLocalPlaylist(title, list) {
      if (!ctx.localPlaylists || !list.length) {
        ctx.ui.toast('当前版本暂不支持写入本地混合歌单');
        return;
      }
      const pl = await ctx.localPlaylists.create(title, '由波点音乐源导入');
      if (!pl || !pl.id) return;
      const added = await ctx.localPlaylists.addTracks(pl.id, list);
      ctx.ui.toast('已保存 ' + added + ' 首到弥音本地歌单「' + title + '」');
    }

    if (typeof ctx.registerSearchProvider === 'function') {
      ctx.registerSearchProvider({
        id: 'melune-bodian-music',
        label: '波点音乐',
        badge: '波点',
        async search(q, page, pageSize) {
          const songs = await doSearch(q, page, pageSize);
          return { songs: songs, total: songs.length };
        },
      });
    }

    ctx.registerAudioResolver({
      id: 'melune-bodian-music',
      label: '波点音乐',
      async searchCandidates(song) {
        if (!prefs.enableResolver) return [];
        const q = (song.title || '') + (song.artist ? ' ' + song.artist : '');
        const rows = await doSearch(q, 1, 8).catch(function () { return []; });
        return rows.map(function (r) {
          return {
            id: r.sourceTrackId,
            platform: 'bodian',
            platformLabel: '波点音乐',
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
        const rid = String((cand && ((cand.extra && cand.extra.bodianId) || cand.id)) || '');
        const freeSign = String((cand && cand.extra && cand.extra.freeSign) || '');
        return resolveBodianStream(rid, freeSign, quality);
      },
      async resolveFallback(song, quality) {
        if (!prefs.enableResolver && song.sourcePluginId !== 'melune-bodian-music') return null;
        if (song.sourcePluginId === 'melune-bodian-music' && song.sourceTrackId) {
          const direct = await resolveBodianStream(
            song.sourceTrackId,
            String((song.extra && song.extra.freeSign) || ''),
            quality,
          );
          if (direct) return direct;
        }
        const q = (song.title || '') + (song.artist ? ' ' + song.artist : '');
        const rows = await doSearch(q, 1, 5).catch(function () { return []; });
        if (!rows.length) return null;
        return resolveBodianStream(rows[0].sourceTrackId, String((rows[0].extra && rows[0].extra.freeSign) || ''), quality);
      },
    });

    ctx.registerPanel({
      title: '波点音乐',
      async render() {
        const sections = [
          {
            blocks: [
              {
                type: 'segmented',
                id: 'bdTab',
                value: activeTab,
                action: 'switchTab',
                options: [
                  { id: 'discover', label: '热榜发现' },
                  { id: 'search', label: '全库搜索' },
                  { id: 'account', label: auth.uid ? '已登录' : '扫码登录' },
                ],
              },
            ],
          },
        ];

        if (activeTab === 'discover') {
          if (activeChartTitle) {
            sections.push({
              blocks: [
                {
                  type: 'compact-header',
                  title: activeChartTitle,
                  subtitle: chartTracks.length + ' 首曲目 · 免登录直听',
                  backAction: { label: '返回榜单', action: 'closeChart' },
                  primaryAction: { label: '播放全部', action: 'playChart', disabled: !chartTracks.length },
                  secondaryAction: { label: '存本地歌单', action: 'saveChartLocal', disabled: !chartTracks.length },
                },
                {
                  type: 'track-list',
                  emptyText: loadingChart ? '正在拉取波点榜单…' : '暂无曲目',
                  items: chartTracks.map(function (s, idx) {
                    return {
                      id: s.id,
                      title: s.title,
                      artist: s.artist,
                      album: s.album,
                      coverUrl: s.coverUrl,
                      rank: idx + 1,
                      action: 'playChartAt',
                      payload: { index: idx },
                    };
                  }),
                },
              ],
            });
          } else {
            sections.push({
              blocks: [
                {
                  type: 'compact-header',
                  title: '波点音乐热榜',
                  subtitle: '酷我系完整免费曲库 · 支持无损 FLAC',
                  primaryAction: { label: loadingChart ? '刷新中…' : '刷新榜单', action: 'refreshCharts', loading: loadingChart },
                },
                {
                  type: 'media-grid',
                  columns: 2,
                  emptyText: loadingChart ? '正在加载波点热榜…' : '点击上方「刷新榜单」拉取波点排行',
                  items: charts.map(function (c) {
                    return {
                      id: c.id,
                      title: c.name,
                      subtitle: c.subtitle,
                      coverUrl: c.coverUrl,
                      action: 'openChart',
                      payload: c,
                    };
                  }),
                },
              ],
            });
          }
        } else if (activeTab === 'search') {
          sections.push({
            blocks: [
              {
                type: 'search-bar',
                id: 'bdSearch',
                placeholder: '搜索波点歌曲、歌手或专辑…',
                value: keyword,
                submitLabel: searching ? '搜索中' : '搜索',
                action: 'runSearch',
                clearAction: 'clearSearch',
              },
              {
                type: 'filter-chips',
                items: HOT_TAGS.map(function (tag) {
                  return { id: 'kw-' + tag, label: tag, active: keyword === tag, action: 'runSearch', payload: { value: tag } };
                }),
              },
              ...(searchSongs.length
                ? [
                    {
                      type: 'button-row',
                      buttons: [
                        { id: 'playSearchAll', label: '播放搜索结果', action: 'playSearchAll', variant: 'primary' },
                        { id: 'saveSearchLocal', label: '存为本地歌单', action: 'saveSearchLocal', variant: 'secondary' },
                      ],
                    },
                  ]
                : []),
              {
                type: 'track-list',
                emptyText: searching ? '正在搜索波点曲库…' : '输入关键词或点上方热词搜索',
                items: searchSongs.map(function (s, idx) {
                  return {
                    id: s.id,
                    title: s.title,
                    artist: s.artist,
                    album: s.album,
                    coverUrl: s.coverUrl,
                    action: 'playSearchAt',
                    payload: { index: idx },
                  };
                }),
              },
            ],
          });
        } else {
          sections.push({
            blocks: [
              {
                type: 'toggle',
                id: 'bdEnableResolver',
                label: '作为弥音全局换源/解灰通道',
                sub: '主源无版权或试听时自动尝试波点音乐直链',
                value: prefs.enableResolver,
                action: 'toggleResolver',
              },
              {
                type: 'toggle',
                id: 'bdPreferFlac',
                label: '优先请求波点无损 FLAC',
                sub: '自动验证服务端实际返回码率并回退 320k / 128k',
                value: prefs.preferLossless,
                action: 'toggleFlac',
              },
              {
                type: 'notice',
                tone: 'info',
                text: auth.uid ? '当前已登录波点账号 UID: ' + auth.uid : '当前免登录游客模式即可听歌与查榜；需要同步个人歌单可点击下方获取波点扫码链接。',
              },
              {
                type: 'button-row',
                buttons: [
                  { id: 'genQr', label: '获取波点登录二维码', action: 'getQr', variant: 'primary' },
                  ...(qrState.key ? [{ id: 'checkQr', label: '检查扫码状态', action: 'checkQr', variant: 'secondary' }] : []),
                  ...(auth.uid ? [{ id: 'logoutBd', label: '退出账号', action: 'logout', variant: 'danger' }] : []),
                ],
              },
              ...(qrState.url ? [{ type: 'qr-card', title: '波点音乐 App 扫码', subtitle: qrState.status || '扫码确认后点击「检查扫码状态」', url: qrState.url }] : []),
            ],
          });
        }

        return { displayMode: 'page', sections: sections };
      },

      async onAction(action, payload) {
        if (action === 'switchTab') {
          activeTab = String((payload && payload.value) || 'discover');
          if (activeTab === 'discover' && !charts.length) void loadCharts();
          ctx.ui.refreshPanel();
          return;
        }
        if (action === 'refreshCharts') {
          await loadCharts();
          return;
        }
        if (action === 'openChart' && payload && payload.id) {
          await openChart(payload);
          return;
        }
        if (action === 'closeChart') {
          activeChartTitle = '';
          chartTracks = [];
          ctx.ui.refreshPanel();
          return;
        }
        if (action === 'playChart' && chartTracks.length) {
          await ctx.player.playTracks(chartTracks, 0);
          return;
        }
        if (action === 'playChartAt' && chartTracks.length) {
          await ctx.player.playTracks(chartTracks, Number(payload && payload.index) || 0);
          return;
        }
        if (action === 'saveChartLocal' && chartTracks.length) {
          await saveTracksToLocalPlaylist('波点 · ' + activeChartTitle, chartTracks);
          return;
        }
        if (action === 'runSearch') {
          keyword = String((payload && payload.value) || '').trim();
          if (!keyword) {
            searchSongs = [];
            ctx.ui.refreshPanel();
            return;
          }
          searching = true;
          ctx.ui.refreshPanel();
          try {
            searchSongs = await doSearch(keyword, 1, 25);
          } catch (e) {
            ctx.ui.toast((e && e.message) || '搜索波点失败');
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
        if (action === 'playSearchAll' && searchSongs.length) {
          await ctx.player.playTracks(searchSongs, 0);
          return;
        }
        if (action === 'playSearchAt' && searchSongs.length) {
          await ctx.player.playTracks(searchSongs, Number(payload && payload.index) || 0);
          return;
        }
        if (action === 'saveSearchLocal' && searchSongs.length) {
          await saveTracksToLocalPlaylist('波点搜索 · ' + keyword, searchSongs);
          return;
        }
        if (action === 'toggleResolver') {
          prefs = { enableResolver: !prefs.enableResolver, preferLossless: prefs.preferLossless };
          await ctx.storage.set(STORAGE_PREFS, prefs);
          ctx.ui.refreshPanel();
          return;
        }
        if (action === 'toggleFlac') {
          prefs = { enableResolver: prefs.enableResolver, preferLossless: !prefs.preferLossless };
          await ctx.storage.set(STORAGE_PREFS, prefs);
          ctx.ui.refreshPanel();
          return;
        }
        if (action === 'getQr') {
          try {
            const json = await callApi('/api/ucenter/login/qrCode', { signed: true, anonymous: true });
            const key = String((json.data && (json.data.qrCode || json.data.key)) || '');
            if (!key) throw new Error('未获取到二维码 key');
            qrState = {
              key: key,
              url: 'https://bodian-oia.kuwo.cn/bodian/download.html?qrCode=' + encodeURIComponent(key),
              status: '请使用波点音乐 App 扫描二维码',
            };
            ctx.ui.refreshPanel();
          } catch (e) {
            ctx.ui.toast((e && e.message) || '获取二维码失败');
          }
          return;
        }
        if (action === 'checkQr' && qrState.key) {
          try {
            const st = await callApi('/api/ucenter/login/qrCodeStatus', {
              params: [['qrCode', qrState.key]],
              signed: true,
              anonymous: true,
            });
            const statusNum = Number(st.data && st.data.status);
            if (statusNum === 2) {
              qrState.status = '二维码已过期，请重新获取';
              ctx.ui.refreshPanel();
              return;
            }
            if (statusNum === 3) {
              const loginRes = await callApi('/api/ucenter/users/login', {
                method: 'POST',
                body: { authType: 10, qrCode: qrState.key },
                signed: true,
                anonymous: true,
              });
              const d = loginRes.data || {};
              if (d.uid && d.token) {
                auth = { uid: String(d.uid), token: String(d.token), nickname: String(d.nickName || '') };
                await ctx.storage.set(STORAGE_AUTH, auth);
                qrState = { key: '', url: '', status: '' };
                ctx.ui.toast('波点账号登录成功');
                ctx.ui.refreshPanel();
                return;
              }
            }
            qrState.status = '等待波点 App 扫码确认…';
            ctx.ui.refreshPanel();
          } catch (e) {
            ctx.ui.toast((e && e.message) || '检查扫码状态失败');
          }
          return;
        }
        if (action === 'logout') {
          auth = { uid: '', token: '', nickname: '' };
          await ctx.storage.set(STORAGE_AUTH, auth);
          ctx.ui.toast('已退出波点账号');
          ctx.ui.refreshPanel();
        }
      },
    });

    void loadCharts();
  },
});
