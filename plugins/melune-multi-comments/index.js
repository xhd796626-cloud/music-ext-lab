// melune-multi-comments v1.0.0 (melune-ext/v1, strict ES2019)
// Multi-platform hot song comments viewer (NetEase / QQ Music / Bodian)

module.exports = defineMelunePlugin({
  async setup(ctx) {
    let activePlatform = 'netease';
    let loading = false;
    let currentKey = '';
    let comments = [];
    let statusMsg = '';

    async function fetchNeteaseComments(title, artist) {
      const kw = title + (artist ? ' ' + artist : '');
      const sr = await ctx.http.request({
        url: 'https://music.163.com/api/search/get/web?type=1&limit=3&s=' + encodeURIComponent(kw),
        method: 'GET',
        headers: { Referer: 'https://music.163.com/' },
        timeoutMs: 10000,
      });
      const sj = JSON.parse((sr && sr.body) || '{}');
      const hit = sj && sj.result && sj.result.songs && sj.result.songs[0];
      if (!hit || !hit.id) return [];
      const cr = await ctx.http.request({
        url: 'https://music.163.com/api/v1/resource/comments/R_SO_4_' + hit.id + '?limit=20&offset=0',
        method: 'GET',
        headers: { Referer: 'https://music.163.com/' },
        timeoutMs: 10000,
      });
      const cj = JSON.parse((cr && cr.body) || '{}');
      const rows = (cj && cj.hotComments && cj.hotComments.length ? cj.hotComments : cj.comments) || [];
      return rows.slice(0, 20).map(function (c) {
        return {
          id: String(c.commentId || Math.random()),
          user: String((c.user && c.user.nickname) || '云村听友'),
          content: String(c.content || '').trim(),
          likes: Number(c.likedCount || 0),
          time: String(c.timeStr || ''),
        };
      });
    }

    async function fetchQqComments(title, artist) {
      const kw = title + (artist ? ' ' + artist : '');
      const sr = await ctx.http.request({
        url: 'https://u.y.qq.com/cgi-bin/musicu.fcg',
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Referer: 'https://y.qq.com/' },
        body: JSON.stringify({
          req_0: {
            module: 'music.search.SearchCgiService',
            method: 'DoSearchForQQMusicDesktop',
            param: { query: kw, num_per_page: 3, page_num: 1, search_type: 0 },
          },
        }),
        timeoutMs: 10000,
      });
      const sj = JSON.parse((sr && sr.body) || '{}');
      const list = (sj && sj.req_0 && sj.req_0.data && sj.req_0.data.body && sj.req_0.data.body.song && sj.req_0.data.body.song.list) || [];
      const songId = list[0] && list[0].id;
      if (!songId) return [];
      const cr = await ctx.http.request({
        url: 'https://c.y.qq.com/base/fcgi-bin/fcg_global_comment_h5.fcg?biztype=1&topid=' + songId + '&cmd=8&pagenum=0&pagesize=20&format=json',
        method: 'GET',
        headers: { Referer: 'https://y.qq.com/' },
        timeoutMs: 10000,
      });
      const cj = JSON.parse((cr && cr.body) || '{}');
      const rows = (cj && cj.hot_comment && cj.hot_comment.commentlist) || (cj && cj.comment && cj.comment.commentlist) || [];
      return rows.slice(0, 20).map(function (c) {
        return {
          id: String(c.commentid || Math.random()),
          user: String(c.nick || 'QQ音乐听友'),
          content: String(c.rootcommentcontent || '').replace(/\\n/g, '\n').trim(),
          likes: Number(c.praisenum || 0),
          time: '',
        };
      });
    }

    async function fetchBodianComments(title, artist) {
      const kw = title + (artist ? ' ' + artist : '');
      const sr = await ctx.http.request({
        url: 'https://search.kuwo.cn/r.s?client=kt&all=' + encodeURIComponent(kw) + '&pn=0&rn=3&ft=music&rformat=json&encoding=utf8',
        method: 'GET',
        timeoutMs: 10000,
      });
      const sj = JSON.parse(String((sr && sr.body) || '{}').replace(/'/g, '"'));
      const rid = sj && sj.abslist && sj.abslist[0] && String(sj.abslist[0].MUSICRID || '').replace(/^MUSIC_/i, '');
      if (!rid) return [];
      const cr = await ctx.http.request({
        url: 'https://comment.kuwo.cn/com.s?type=get_rec_comment&f=web&page=1&rows=20&digest=15&sid=' + encodeURIComponent(rid) + '&uid=0&prod=newWeb',
        method: 'GET',
        timeoutMs: 10000,
      });
      const cj = JSON.parse((cr && cr.body) || '{}');
      const rows = (cj && cj.rows) || [];
      return rows.slice(0, 20).map(function (c) {
        return {
          id: String(c.id || Math.random()),
          user: decodeURIComponent(String(c.u_name || '酷我/波点听友')).replace(/\+/g, ' '),
          content: String(c.msg || '').trim(),
          likes: Number(c.like_num || 0),
          time: String(c.time || ''),
        };
      });
    }

    async function loadCommentsForCurrent(force) {
      const cur = ctx.player.getCurrentTrack();
      if (!cur || !cur.title) {
        comments = [];
        statusMsg = '请先播放一首歌曲，即可自动聚合各平台热评';
        ctx.ui.refreshPanel();
        return;
      }
      const key = activePlatform + '::' + cur.title + '|' + (cur.artist || '');
      if (!force && key === currentKey && comments.length) return;
      currentKey = key;
      loading = true;
      statusMsg = '';
      ctx.ui.refreshPanel();
      try {
        if (activePlatform === 'netease') comments = await fetchNeteaseComments(cur.title, cur.artist);
        else if (activePlatform === 'qq') comments = await fetchQqComments(cur.title, cur.artist);
        else comments = await fetchBodianComments(cur.title, cur.artist);
        if (!comments.length) statusMsg = '该平台暂未匹配到此曲的热评，可切换其他平台看看';
      } catch (e) {
        comments = [];
        statusMsg = '拉取评论失败：' + ((e && e.message) || '网络异常');
      } finally {
        loading = false;
        ctx.ui.refreshPanel();
      }
    }

    if (typeof ctx.player.onTrackChange === 'function') {
      ctx.player.onTrackChange(function () {
        currentKey = '';
      });
    }

    ctx.registerPanel({
      title: '多平台热评',
      async render() {
        const cur = ctx.player.getCurrentTrack();
        const sections = [
          {
            blocks: [
              {
                type: 'compact-header',
                title: cur ? cur.title : '多平台热评聚合',
                subtitle: cur ? (cur.artist || '正在播放') + ' · 一键切换跨平台热评' : '等待播放歌曲',
                coverUrl: cur ? cur.coverUrl : undefined,
                primaryAction: { label: loading ? '加载中…' : '刷新热评', action: 'refresh', loading: loading },
              },
              {
                type: 'segmented',
                id: 'cmtPlatform',
                value: activePlatform,
                action: 'switchPlatform',
                options: [
                  { id: 'netease', label: '网易云' },
                  { id: 'qq', label: 'QQ 音乐' },
                  { id: 'bodian', label: '波点/酷我' },
                ],
              },
            ],
          },
        ];

        if (statusMsg) {
          sections.push({ blocks: [{ type: 'notice', tone: 'info', text: statusMsg }] });
        }

        if (comments.length) {
          sections.push({
            blocks: [
              {
                type: 'list',
                items: comments.map(function (c) {
                  return {
                    id: c.id,
                    title: c.user + (c.likes > 0 ? ' · ' + c.likes + ' 赞' : ''),
                    subtitle: c.content,
                    action: 'copyComment',
                    payload: { text: c.content + ' —— ' + c.user },
                  };
                }),
              },
            ],
          });
        }

        return { displayMode: 'sheet', sections: sections };
      },
      async onAction(action, payload) {
        if (action === 'switchPlatform') {
          activePlatform = String((payload && payload.value) || 'netease');
          await loadCommentsForCurrent(true);
          return;
        }
        if (action === 'refresh') {
          await loadCommentsForCurrent(true);
          return;
        }
        if (action === 'copyComment' && payload && payload.text) {
          await ctx.ui.copy(String(payload.text));
          ctx.ui.toast('已复制热评到剪贴板');
        }
      },
    });
  },
});
