// melune-amll-lyrics v1.0.0 (melune-ext/v1, strict ES2019)
// AMLL TTML word-by-word lyric enhancer + metadata credit purifier + Kana->Romaji helper

module.exports = defineMelunePlugin({
  async setup(ctx) {
    const STORAGE_PREFS = 'amll.prefs.v1';
    const CREDIT_RE = /^\s*(?:作词|作曲|编曲|词|曲|制作人|混音|母带|监制|录音|和声|出品|发行|吉他|贝斯|鼓|弦乐|钢琴|版权|未经许可|lyricist|composer|arranger|producer|mixed\s*by|mastered\s*by|copyright)\s*[:：\-]/i;
    const KANA_MAP = {
      あ:'a',い:'i',う:'u',え:'e',お:'o',か:'ka',き:'ki',く:'ku',け:'ke',こ:'ko',
      さ:'sa',し:'shi',す:'su',せ:'se',そ:'so',た:'ta',ち:'chi',つ:'tsu',て:'te',と:'to',
      な:'na',に:'ni',ぬ:'nu',ね:'ne',の:'no',は:'ha',ひ:'hi',ふ:'fu',へ:'he',ほ:'ho',
      ま:'ma',み:'mi',む:'mu',め:'me',も:'mo',や:'ya',ゆ:'yu',よ:'yo',
      ら:'ra',り:'ri',る:'ru',れ:'re',ろ:'ro',わ:'wa',を:'o',ん:'n',
      が:'ga',ぎ:'gi',ぐ:'gu',げ:'ge',ご:'go',ざ:'za',じ:'ji',ず:'zu',ぜ:'ze',ぞ:'zo',
      だ:'da',ぢ:'ji',づ:'zu',で:'de',ど:'do',ば:'ba',び:'bi',ぶ:'bu',べ:'be',ぼ:'bo',
      ぱ:'pa',ぴ:'pi',ぷ:'pu',ぺ:'pe',ぽ:'po',
      ア:'a',イ:'i',ウ:'u',エ:'e',オ:'o',カ:'ka',キ:'ki',ク:'ku',ケ:'ke',コ:'ko',
      サ:'sa',シ:'shi',ス:'su',セ:'se',ソ:'so',タ:'ta',チ:'chi',ツ:'tsu',テ:'te',ト:'to',
      ナ:'na',ニ:'ni',ヌ:'nu',ネ:'ne',ノ:'no',ハ:'ha',ヒ:'hi',フ:'fu',ヘ:'he',ホ:'ho',
      マ:'ma',ミ:'mi',ム:'mu',メ:'me',モ:'mo',ヤ:'ya',ユ:'yu',ヨ:'yo',
      ラ:'ra',リ:'ri',ル:'ru',レ:'re',ロ:'ro',ワ:'wa',ヲ:'o',ン:'n',
      ガ:'ga',ギ:'gi',グ:'gu',ゲ:'ge',ゴ:'go',ザ:'za',ジ:'ji',ズ:'zu',ゼ:'ze',ゾ:'zo',
      ダ:'da',ヂ:'ji',ヅ:'zu',デ:'de',ド:'do',バ:'ba',ビ:'bi',ブ:'bu',ベ:'be',ボ:'bo',
      パ:'pa',ピ:'pi',プ:'pu',ペ:'pe',ポ:'po',
    };

    let prefs = await ctx.storage.get(STORAGE_PREFS, {
      enableAmllFetch: true,
      stripCredits: true,
      autoRomaji: true,
      mirrorBase: 'https://cdn.jsdelivr.net/gh/Steve-xmh/amll-ttml-db@main/ncm-lyrics',
    });
    let stats = { hits: 0, cleanedLines: 0, lastHitSong: '' };
    const ttmlCache = new Map();

    function parseTtmlTimeMs(raw) {
      const s = String(raw || '').trim();
      if (!s) return 0;
      const parts = s.split(':');
      let sec = 0;
      if (parts.length === 3) {
        sec = (parseFloat(parts[0]) || 0) * 3600 + (parseFloat(parts[1]) || 0) * 60 + (parseFloat(parts[2]) || 0);
      } else if (parts.length === 2) {
        sec = (parseFloat(parts[0]) || 0) * 60 + (parseFloat(parts[1]) || 0);
      } else {
        sec = parseFloat(s.replace(/s$/i, '')) || 0;
      }
      return Math.max(0, Math.round(sec * 1000));
    }

    function decodeXml(str) {
      return String(str || '')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'");
    }

    function parseTtmlToParsedLyrics(xml) {
      const pRe = /<p\b([^>]*)>([\s\S]*?)<\/p>/gi;
      const lines = [];
      let m;
      while ((m = pRe.exec(xml)) !== null) {
        const attrs = m[1] || '';
        const inner = m[2] || '';
        const bM = /\bbegin="([^"]+)"/i.exec(attrs);
        const eM = /\bend="([^"]+)"/i.exec(attrs);
        const startMs = bM ? parseTtmlTimeMs(bM[1]) : 0;
        const endMs = eM ? parseTtmlTimeMs(eM[1]) : startMs + 3000;

        let translation = '';
        let romanization = '';
        const words = [];
        const spanRe = /<span\b([^>]*)>([\s\S]*?)<\/span>/gi;
        let sm;
        while ((sm = spanRe.exec(inner)) !== null) {
          const sa = sm[1] || '';
          const st = decodeXml((sm[2] || '').replace(/<[^>]+>/g, ''));
          if (/x-translation/i.test(sa)) {
            translation += st;
          } else if (/x-roman/i.test(sa)) {
            romanization += st;
          } else {
            const sb = /\bbegin="([^"]+)"/i.exec(sa);
            const se = /\bend="([^"]+)"/i.exec(sa);
            if (sb && st) {
              const ws = parseTtmlTimeMs(sb[1]);
              const we = se ? parseTtmlTimeMs(se[1]) : ws + 250;
              words.push({ text: st, startMs: ws, durationMs: Math.max(40, we - ws) });
            }
          }
        }
        const plainText = words.length
          ? words.map(function (w) { return w.text; }).join('')
          : decodeXml(inner.replace(/<span[^>]*x-(?:translation|roman)[\s\S]*?<\/span>/gi, '').replace(/<[^>]+>/g, '')).trim();
        if (!plainText) continue;
        lines.push({
          startMs: startMs,
          endMs: Math.max(endMs, startMs + 200),
          text: plainText,
          translation: translation.trim() || undefined,
          romanization: romanization.trim() || undefined,
          words: words.length ? words : undefined,
        });
      }
      if (lines.length < 3) return null;
      return { lines: lines, isWordSynced: lines.some(function (l) { return Boolean(l.words && l.words.length); }), source: 'amll-ttml' };
    }

    function kanaToRomaji(text) {
      let out = '';
      let hasKana = false;
      for (let i = 0; i < text.length; i += 1) {
        const ch = text[i];
        if (KANA_MAP[ch]) {
          hasKana = true;
          out += KANA_MAP[ch] + ' ';
        } else if (/[a-zA-Z0-9\s]/.test(ch)) {
          out += ch;
        }
      }
      return hasKana ? out.replace(/\s+/g, ' ').trim() : '';
    }

    async function fetchAmllForSong(song) {
      if (!prefs.enableAmllFetch || !song || !song.title) return null;
      const cacheKey = (song.title + '|' + (song.artist || '')).toLowerCase();
      if (ttmlCache.has(cacheKey)) return ttmlCache.get(cacheKey);
      try {
        // Lookup NetEase ID to query amll-ttml-db/ncm-lyrics/<id>.ttml
        const kw = song.title + (song.artist ? ' ' + song.artist : '');
        const sr = await ctx.http.request({
          url: 'https://music.163.com/api/search/get/web?type=1&limit=3&s=' + encodeURIComponent(kw),
          method: 'GET',
          headers: { Referer: 'https://music.163.com/' },
          timeoutMs: 4500,
        });
        const sj = JSON.parse((sr && sr.body) || '{}');
        const list = (sj && sj.result && sj.result.songs) || [];
        const base = String(prefs.mirrorBase || '').replace(/\/+$/, '');
        for (let i = 0; i < Math.min(2, list.length); i += 1) {
          const ncmId = list[i] && list[i].id;
          if (!ncmId) continue;
          const tr = await ctx.http.request({
            url: base + '/' + ncmId + '.ttml',
            method: 'GET',
            timeoutMs: 4500,
          });
          if (tr && tr.status === 200 && tr.body && tr.body.indexOf('<p') >= 0) {
            const parsed = parseTtmlToParsedLyrics(tr.body);
            if (parsed) {
              ttmlCache.set(cacheKey, parsed);
              stats.hits += 1;
              stats.lastHitSong = song.title;
              return parsed;
            }
          }
        }
      } catch (e) {}
      ttmlCache.set(cacheKey, null);
      return null;
    }

    ctx.registerLyricFilter(async function (lyrics, song) {
      let base = lyrics;
      if (prefs.enableAmllFetch && (!lyrics || !lyrics.isWordSynced || !lyrics.lines || lyrics.lines.length < 3)) {
        const amll = await fetchAmllForSong(song);
        if (amll && amll.lines && amll.lines.length >= 3) {
          base = amll;
        }
      }
      if (!base || !Array.isArray(base.lines)) return base;
      const nextLines = [];
      for (let i = 0; i < base.lines.length; i += 1) {
        const l = base.lines[i];
        if (prefs.stripCredits && i < 10 && CREDIT_RE.test(String(l.text || ''))) {
          stats.cleanedLines += 1;
          continue;
        }
        let roma = l.romanization;
        if (prefs.autoRomaji && !roma && /[\u3040-\u30ff]/.test(String(l.text || ''))) {
          const gen = kanaToRomaji(l.text);
          if (gen) roma = gen;
        }
        nextLines.push(roma !== l.romanization ? Object.assign({}, l, { romanization: roma }) : l);
      }
      return Object.assign({}, base, { lines: nextLines });
    });

    ctx.registerPanel({
      title: 'AMLL 逐字歌词增强',
      async render() {
        return {
          displayMode: 'sheet',
          sections: [
            {
              blocks: [
                {
                  type: 'notice',
                  tone: 'info',
                  text: '已命中 AMLL 逐字词 ' + stats.hits + ' 首 · 净化制作人员/版权行 ' + stats.cleanedLines + ' 行' + (stats.lastHitSong ? ' · 最近命中：' + stats.lastHitSong : ''),
                },
                {
                  type: 'toggle',
                  id: 'amllFetch',
                  label: '优先检索 AMLL-TTML 人工校对逐字歌词',
                  sub: '当原歌词非逐字或缺失时，自动拉取社区 TTML 逐字歌词与翻译',
                  value: prefs.enableAmllFetch,
                  action: 'toggleAmll',
                },
                {
                  type: 'toggle',
                  id: 'amllStrip',
                  label: '自动净化作词/作曲/版权声明行',
                  sub: '保持歌词主体纯净流畅，不被开头十行制作人员名单打断',
                  value: prefs.stripCredits,
                  action: 'toggleStrip',
                },
                {
                  type: 'toggle',
                  id: 'amllRomaji',
                  label: '日语假名自动补全罗马音',
                  sub: '原歌词缺少音译时自动为平假名/片假名生成轻量罗马音',
                  value: prefs.autoRomaji,
                  action: 'toggleRomaji',
                },
              ],
            },
          ],
        };
      },
      async onAction(action) {
        if (action === 'toggleAmll') prefs = Object.assign({}, prefs, { enableAmllFetch: !prefs.enableAmllFetch });
        if (action === 'toggleStrip') prefs = Object.assign({}, prefs, { stripCredits: !prefs.stripCredits });
        if (action === 'toggleRomaji') prefs = Object.assign({}, prefs, { autoRomaji: !prefs.autoRomaji });
        await ctx.storage.set(STORAGE_PREFS, prefs);
        ctx.ui.refreshPanel();
      },
    });
  },
});
