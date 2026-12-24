// melune-yingxia-unblock v1.0.0 (melune-ext/v1, strict ES2019)
// Ported from Aloha / Coda Yingxia 2.4.0 six-channel resolver

module.exports = defineMelunePlugin({
  async setup(ctx) {
    const DEFAULT_TVBOX_URL = 'https://bright-harbor.pages.dev/v1/tvbox.json';
    const STORAGE_PREFS = 'yingxia.prefs.v1';
    const VER_RE = /(live|remaster|remastered|deluxe|acoustic|instrumental|karaoke|demo|remix|dj|伴奏|纯音乐|现场|重制|混音|翻唱)/i;

    let prefs = await ctx.storage.get(STORAGE_PREFS, {
      enabled: true,
      tvboxUrl: DEFAULT_TVBOX_URL,
      hywKey: '',
      disabledChannels: [],
    });
    let cachedBundle = null;
    let lastStatus = '就绪 · 将在换源或灰歌解灰时自动调用 6 通道';

    function normStr(s) {
      return String(s || '')
        .toLowerCase()
        .replace(/\([^)]*\)|\[[^\]]*\]|（[^）]*）|【[^】]*】/g, ' ')
        .replace(/[^0-9a-z\u4e00-\u9fff]+/g, '')
        .trim();
    }

    function scoreMatch(wantTitle, wantArtist, wantDurSec, candTitle, candArtist, candDurSec) {
      const wt = normStr(wantTitle);
      const ct = normStr(candTitle);
      if (!wt || !ct) return 0;
      if (VER_RE.test(String(wantTitle || '')) !== VER_RE.test(String(candTitle || ''))) return 0;
      let score = 0;
      if (wt === ct) score += 100;
      else if (wt.length >= 3 && (ct.indexOf(wt) >= 0 || wt.indexOf(ct) >= 0)) score += 70;
      else return 0;
      const wa = normStr(String(wantArtist || '').split(/[/、,&，]/)[0]);
      const ca = normStr(candArtist);
      if (wa && ca && (ca.indexOf(wa) >= 0 || wa.indexOf(ca) >= 0)) score += 30;
      else if (score < 100) return 0;
      if (wantDurSec > 10 && candDurSec > 10) {
        const diff = Math.abs(wantDurSec - candDurSec);
        if (diff <= 5) score += 15;
        else if (diff > 25) return 0;
      }
      return score;
    }

    async function loadYingxiaScript(force) {
      if (!force && cachedBundle && Date.now() - cachedBundle.at < 10 * 60 * 1000) {
        return cachedBundle;
      }
      const res = await ctx.http.request({ url: prefs.tvboxUrl || DEFAULT_TVBOX_URL, method: 'GET', timeoutMs: 12000 });
      if (!res || res.status < 200 || res.status >= 300) throw new Error('拉取映匣配置失败');
      const root = JSON.parse(res.body || '{}');
      const music = root && root.yingxiaMusic;
      if (!music || !music.api || !Array.isArray(music.order)) throw new Error('映匣配置格式不兼容');
      const scriptRes = await ctx.http.request({ url: music.api, method: 'GET', timeoutMs: 12000 });
      if (!scriptRes || scriptRes.status < 200 || scriptRes.status >= 300) throw new Error('拉取映匣解析脚本失败');
      const rawCode = String(scriptRes.body || '').replace(/export\s*\{[\s\S]*?\};?\s*$/, '');
      const injected = rawCode
        .replace(/return \{ error: "invalidResponse"/g, 'if (error && error.__need) throw error; return { error: "invalidResponse"')
        .replace(/catch \{\s*return false;\s*\}/g, 'catch (e) { if (e && e.__need) throw e; return false; }');
      let playFn = null;
      try { playFn = new Function(injected + '\nreturn play;')(); } catch (e) { playFn = null; }
      if (typeof playFn !== 'function') {
        playFn = new Function(rawCode + '\nreturn play;')();
      }
      if (typeof playFn !== 'function') throw new Error('映匣脚本缺少 play 入口');
      cachedBundle = { order: music.order, play: playFn, channels: music.channels || [], at: Date.now() };
      lastStatus = '已载入 ' + music.order.length + ' 条映匣通道规则';
      return cachedBundle;
    }

    async function runPlayBridge(bundle, flagObj, trackId) {
      const cache = new Map();
      const prevReq = typeof globalThis !== 'undefined' ? globalThis.req : undefined;
      if (typeof globalThis !== 'undefined') {
        globalThis.req = function (url, options) {
          const key = String(url) + '\n' + JSON.stringify(options || {});
          if (cache.has(key)) return cache.get(key);
          const err = new Error('need-fetch');
          err.__need = { url: String(url), options: options || {}, key: key };
          throw err;
        };
      }
      try {
        for (let round = 0; round < 20; round += 1) {
          try {
            return bundle.play(JSON.stringify(flagObj), String(trackId));
          } catch (e) {
            if (!e || !e.__need) throw e;
            const reqInfo = e.__need;
            let reply = { code: 0, content: '' };
            try {
              const r = await ctx.http.request({
                url: reqInfo.url,
                method: (reqInfo.options && reqInfo.options.method) || 'GET',
                headers: (reqInfo.options && reqInfo.options.headers) || {},
                body: reqInfo.options ? reqInfo.options.body : undefined,
                timeoutMs: (reqInfo.options && reqInfo.options.timeout) || 8000,
              });
              reply = { code: r ? r.status : 0, content: (r && r.body) || '' };
            } catch (netErr) {
              reply = { code: 0, content: '' };
            }
            cache.set(reqInfo.key, reply);
          }
        }
        return { error: 'timeout' };
      } finally {
        if (typeof globalThis !== 'undefined') {
          globalThis.req = prevReq;
        }
      }
    }

    async function searchCrossPlatformIds(song) {
      const kw = (song.title || '') + (song.artist ? ' ' + song.artist : '');
      if (!kw.trim()) return [];
      const found = [];

      // 1. NetEase public search
      try {
        const nr = await ctx.http.request({
          url: 'https://music.163.com/api/search/get/web?type=1&limit=6&s=' + encodeURIComponent(kw),
          method: 'GET',
          headers: { Referer: 'https://music.163.com/' },
          timeoutMs: 5000,
        });
        const nj = JSON.parse((nr && nr.body) || '{}');
        const ns = (nj && nj.result && nj.result.songs) || [];
        for (let i = 0; i < ns.length; i += 1) {
          const item = ns[i];
          const art = Array.isArray(item.artists) ? item.artists.map(function (a) { return a.name; }).join('/') : '';
          const sc = scoreMatch(song.title, song.artist, song.duration, item.name, art, Math.round((item.duration || 0) / 1000));
          if (sc > 0) found.push({ platform: 'netease', id: String(item.id), title: item.name, artist: art, duration: Math.round((item.duration || 0) / 1000), score: sc });
        }
      } catch (e) {}

      // 2. Kuwo public search
      try {
        const kr = await ctx.http.request({
          url: 'https://search.kuwo.cn/r.s?client=kt&all=' + encodeURIComponent(kw) + '&pn=0&rn=6&ft=music&rformat=json&encoding=utf8',
          method: 'GET',
          timeoutMs: 5000,
        });
        const rawText = String((kr && kr.body) || '').replace(/'/g, '"');
        const kj = JSON.parse(rawText || '{}');
        const ks = (kj && kj.abslist) || [];
        for (let j = 0; j < ks.length; j += 1) {
          const item = ks[j];
          const rid = String(item.MUSICRID || '').replace(/^MUSIC_/i, '');
          const sc = scoreMatch(song.title, song.artist, song.duration, item.SONGNAME, item.ARTIST, Number(item.DURATION || 0));
          if (rid && sc > 0) found.push({ platform: 'kuwo', id: rid, title: item.SONGNAME, artist: item.ARTIST, duration: Number(item.DURATION || 0), score: sc });
        }
      } catch (e) {}

      // 3. Migu public search
      try {
        const mr = await ctx.http.request({
          url: 'https://app.u.nf.migu.cn/pc/resource/song/item/search/v1.0?text=' + encodeURIComponent(kw) + '&pageNo=1&pageSize=6',
          method: 'GET',
          headers: { Referer: 'https://music.migu.cn/' },
          timeoutMs: 5000,
        });
        const mj = JSON.parse((mr && mr.body) || '{}');
        const ms = Array.isArray(mj && mj.data) ? mj.data : [];
        for (let k = 0; k < ms.length; k += 1) {
          const item = ms[k];
          const art = Array.isArray(item.singerList) ? item.singerList.map(function (a) { return a.name; }).join('/') : '';
          const sc = scoreMatch(song.title, song.artist, song.duration, item.songName, art, Number(item.duration || 0));
          if (item.copyrightId && sc > 0) found.push({ platform: 'migu', id: String(item.copyrightId), title: item.songName, artist: art, duration: Number(item.duration || 0), score: sc });
        }
      } catch (e) {}

      found.sort(function (a, b) { return b.score - a.score; });
      return found.slice(0, 4);
    }

    async function resolveViaChannels(platform, id, quality) {
      const bundle = await loadYingxiaScript(false);
      const q = quality === '128' ? 'standard' : quality === '320' ? 'high' : 'lossless';
      const disabled = new Set(Array.isArray(prefs.disabledChannels) ? prefs.disabledChannels : []);
      for (let i = 0; i < bundle.order.length; i += 1) {
        const pair = bundle.order[i];
        const pf = pair && pair[0];
        const ch = pair && pair[1];
        if (pf !== platform || !ch || disabled.has(ch)) continue;
        if (ch === 'hyw' && !String(prefs.hywKey || '').trim()) continue;
        const result = await runPlayBridge(bundle, {
          channel: ch,
          platform: platform,
          quality: q,
          key: ch === 'hyw' ? String(prefs.hywKey || '').trim() : '',
        }, id);
        if (result && result.url && /^https?:\/\//i.test(result.url)) {
          const isFlac = /\.flac(\?|$)/i.test(result.url);
          return {
            url: result.url,
            quality: isFlac ? 'flac' : q === 'standard' ? '128' : '320',
            sourceTag: '映匣(' + ch + ') · ' + (isFlac ? 'FLAC' : '320k'),
          };
        }
      }
      return null;
    }

    ctx.registerAudioResolver({
      id: 'melune-yingxia-unblock',
      label: '映匣六通道',
      async searchCandidates(song) {
        if (!prefs.enabled) return [];
        const matches = await searchCrossPlatformIds(song);
        return matches.map(function (m) {
          return {
            id: m.platform + ':' + m.id,
            platform: m.platform,
            platformLabel: '映匣 · ' + m.platform.toUpperCase(),
            title: m.title,
            artist: m.artist,
            duration: m.duration,
            extra: { yxPlatform: m.platform, yxId: m.id },
          };
        });
      },
      async resolveCandidate(cand, quality) {
        const pf = String((cand && cand.extra && cand.extra.yxPlatform) || '');
        const tid = String((cand && cand.extra && cand.extra.yxId) || '');
        if (!pf || !tid) return null;
        return resolveViaChannels(pf, tid, quality);
      },
      async resolveFallback(song, quality) {
        if (!prefs.enabled) return null;
        const matches = await searchCrossPlatformIds(song);
        for (let i = 0; i < matches.length; i += 1) {
          const hit = await resolveViaChannels(matches[i].platform, matches[i].id, quality).catch(function () { return null; });
          if (hit) return hit;
        }
        return null;
      },
    });

    ctx.registerPanel({
      title: '映匣六通道换源',
      async render() {
        return {
          displayMode: 'sheet',
          sections: [
            {
              blocks: [
                {
                  type: 'notice',
                  tone: 'info',
                  text: lastStatus,
                },
                {
                  type: 'toggle',
                  id: 'yxEnabled',
                  label: '启用映匣六通道跨源解析',
                  sub: '自动跨网易/酷我/咪咕/QQ 认同一录音并走六通道取无损流',
                  value: prefs.enabled,
                  action: 'toggleEnabled',
                },
                {
                  type: 'text-input',
                  id: 'yxTvboxUrl',
                  label: '映匣通道配置地址 (tvbox.json)',
                  value: prefs.tvboxUrl,
                  placeholder: DEFAULT_TVBOX_URL,
                  submitLabel: '保存并刷新',
                  action: 'saveTvboxUrl',
                },
                {
                  type: 'text-input',
                  id: 'yxHywKey',
                  label: '可选：HYW 通道密钥',
                  value: prefs.hywKey,
                  placeholder: '留空则自动跳过 HYW 通道',
                  submitLabel: '保存密钥',
                  action: 'saveHywKey',
                },
                {
                  type: 'button-row',
                  buttons: [
                    { id: 'testLoad', label: '立即连通测试', action: 'testLoad', variant: 'primary' },
                  ],
                },
              ],
            },
          ],
        };
      },
      async onAction(action, payload) {
        if (action === 'toggleEnabled') {
          prefs = Object.assign({}, prefs, { enabled: !prefs.enabled });
          await ctx.storage.set(STORAGE_PREFS, prefs);
          ctx.ui.refreshPanel();
          return;
        }
        if (action === 'saveTvboxUrl') {
          const v = String((payload && payload.value) || '').trim() || DEFAULT_TVBOX_URL;
          prefs = Object.assign({}, prefs, { tvboxUrl: v });
          await ctx.storage.set(STORAGE_PREFS, prefs);
          cachedBundle = null;
          ctx.ui.toast('已更新映匣配置地址');
          ctx.ui.refreshPanel();
          return;
        }
        if (action === 'saveHywKey') {
          prefs = Object.assign({}, prefs, { hywKey: String((payload && payload.value) || '').trim() });
          await ctx.storage.set(STORAGE_PREFS, prefs);
          ctx.ui.toast('已保存 HYW 密钥');
          ctx.ui.refreshPanel();
          return;
        }
        if (action === 'testLoad') {
          try {
            const b = await loadYingxiaScript(true);
            ctx.ui.toast('映匣通道就绪：共 ' + b.order.length + ' 条规则');
          } catch (e) {
            ctx.ui.toast((e && e.message) || '映匣连接失败');
          }
          ctx.ui.refreshPanel();
        }
      },
    });
  },
});
