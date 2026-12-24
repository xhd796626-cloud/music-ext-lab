# Music Ext Lab

独立的第三方社区实验扩展源（兼容 `melune-registry/v1` 与 `melune-ext/v1` 协议），所有扩展均通过 ES2019 兼容门禁与 SHA-256 校验，仅供个人学习与功能测试。

## 订阅地址

在客户端「扩展插件 -> 扩展源管理 -> 添加第三方源」中粘贴以下任一地址即可订阅：

- **通用全量源（jsDelivr CDN 推荐）**：
  `https://cdn.jsdelivr.net/gh/xhd796626-cloud/music-ext-lab@main/melune-registry.json`
- **通用全量源（GitHub Raw 备用）**：
  `https://raw.githubusercontent.com/xhd796626-cloud/music-ext-lab/main/melune-registry.json`
- **桌面端扩展源（jsDelivr CDN）**：
  `https://cdn.jsdelivr.net/gh/xhd796626-cloud/music-ext-lab@main/melune-desktop-registry.json`
- **一键订阅 Deep Link**：
  `melune://add-source?url=https%3A%2F%2Fcdn.jsdelivr.net%2Fgh%2Fxhd796626-cloud%2Fmusic-ext-lab%40main%2Fmelune-registry.json`

## 收录扩展清单（共 21 款）

| ID | 名称 | 版本 | 平台 | 简介 |
| --- | --- | --- | --- | --- |
| `melune-omni-sources` | 全源融合引擎 · Omni | `v1.0.0` | android, ios, desktop | 十一大平台聚合直搜 · 自定义优先级瀑布流解灰 · 万能链接解析与本地全源歌单 |
| `melune-amll-lyrics` | AMLL 逐字歌词增强 | `v1.0.0` | android, ios, desktop | AMLL 人工校对 TTML 逐字歌词 · 自动净化作词作曲版权行 · 日语罗马音辅助 |
| `melune-apple-music` | Apple Music 换区源 | `v1.0.0` | android, ios, desktop | 国/港/台/日/美/英多区服秒切 · Apple Music 榜单与全库搜索 · 跨源精准出声 |
| `melune-bilibili-audio` | B站音源 | `v1.1.0` | android, ios, desktop | 免代理无广告提取高码率 DASH 音轨 · 多P分集/收藏夹一键存弥音本地歌单 |
| `melune-bodian-music` | 波点音乐源 | `v1.0.0` | android, ios, desktop | 酷我系完整免费曲库 · MD5 签名直连 · 无损 FLAC / 320k 与一键存本地歌单 |
| `melune-daily-checkin` | 每日签到 | `v1.2.2` | android, ios, desktop | 每天一键领畅听 VIP，遇风控按号自动熔断冷却 |
| `melune-kuwo-music` | 酷我音乐源 | `v1.0.0` | android, ios, desktop | 酷我全库直搜与多档直链 · 热榜歌单免登录直听 · 支持一键存本地歌单 |
| `melune-migu-music` | 咪咕音乐源 | `v1.0.0` | android, ios, desktop | 中国移动咪咕全库直搜 · 补齐热门周杰伦版权 · 防虚标真实音质取流 |
| `melune-motion-cover` | 超清母版与动态封面 | `v1.0.0` | android, ios, desktop | 匹配 Apple Music 3000×3000 无压缩母版封面与专辑发行元数据 |
| `melune-multi-comments` | 多平台热评聚合 | `v1.0.0` | android, ios, desktop | 一首歌一键切换看网易云 / QQ 音乐 / 波点 / 酷我各平台高赞热评 |
| `melune-netease-cloud` | 网易云源 | `v1.7.0` | android, ios, desktop | 官方网页安全登录（防 -462 风控）· 免登录热榜/链接直读 · 多档防试听回退与一键存弥音本地歌单 |
| `melune-qishui-music` | 汽水音乐 | `v1.5.0` | android, ios, desktop | 免登录分享链接直解（零风控）· 抖音热榜 · 一键存弥音本地全源歌单 |
| `melune-qq-music` | QQ音乐 | `v1.5.0` | android, ios, desktop | 微信 / QQ 扫码 + 官方网页安全登录 · 多节点 CDN 播流与一键存弥音本地歌单 |
| `melune-radio-ambience` | 全球电台与专注白噪音 | `v1.0.0` | android, ios, desktop | 全球免费高清音乐电台（Lo-Fi / Jazz / Classical / J-Pop / 华语）· 一键直听与收藏 |
| `melune-smart-unblock` | 音源解灰 | `v2.1.1` | android, ios, desktop | 直连多通道解灰 · 联动已装网易云/QQ 源 · 酷狗异版/酷我/咪咕/B站防试听校验 |
| `melune-song-download` | 歌曲下载 | `v1.2.0` | android, ios, desktop | 原声音质流式下载 · ID3v2/FLAC 封面歌词内嵌 · 双语 .lrc 与解灰联动 |
| `melune-spotify-catalog` | Spotify 目录源 | `v1.0.0` | android, ios, desktop | Spotify 全球曲库与公开歌单直读 · 一键写入本地歌单并联动其他源播放 |
| `melune-team-vip` | 自动组队 | `v1.2.2` | android, ios, desktop | 开箱全自动建队匹配 3 人车队，遇风控按号自动熔断冷却 |
| `melune-yingxia-unblock` | 映匣六通道换源 | `v1.0.0` | android, ios, desktop | 六通道跨源聚合解灰 · 先认同一录音再按咪咕/念心/VKeys/GD/星海/HYW 取流 |
| `melune-youtube-music` | YouTube 音源 | `v1.1.0` | android, ios, desktop | 免登录直搜全球曲库与灰歌兜底 · 严格 M4A/AAC · 一键存弥音本地歌单 |
| `melune-youtube-video` | YouTube 全站音轨 | `v1.0.0` | android, ios, desktop | YouTube 全站歌曲 / MV / 演唱会 / 公开播放列表 · 严格 M4A/AAC 四端直解 |

## 本地校验

```bash
node scripts/build-registry.mjs
node scripts/build-registry.mjs --check
```
