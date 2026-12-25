# Music Ext Lab

独立的第三方社区实验扩展源（兼容 `melune-registry/v1` 与 `melune-ext/v1` 协议），精简聚合为 **9 款旗舰分类扩展**，所有扩展均通过 ES2019 兼容门禁与 SHA-256 校验，仅供个人学习与功能测试。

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

## 收录扩展清单（精选 9 款 · 分组呈现）

### 音源引擎（`audio`）

| ID | 名称 | 版本 | 平台 | 简介 |
| --- | --- | --- | --- | --- |
| `melune-omni-sources` | 全源融合引擎 · Omni ⭐ | `v2.0.0` | android, ios, desktop | 十一大平台聚合直搜 · Apple Music 级海报热榜与链接解析 · 优先级矩阵诊断与官方网页登录 |

### 歌词与视觉（`lyrics`）

| ID | 名称 | 版本 | 平台 | 简介 |
| --- | --- | --- | --- | --- |
| `melune-amll-lyrics` | AMLL 逐字歌词增强 | `v1.0.0` | android, ios, desktop | AMLL 人工校对 TTML 逐字歌词 · 自动净化作词作曲版权行 · 日语罗马音辅助 |
| `melune-motion-cover` | 超清母版与动态封面 | `v1.0.0` | android, ios, desktop | 匹配 Apple Music 3000×3000 无压缩母版封面与专辑发行元数据 |
| `melune-multi-comments` | 多平台热评聚合 | `v1.0.0` | android, ios, desktop | 一首歌一键切换看网易云 / QQ 音乐 / 波点 / 酷我各平台高赞热评 |
| `melune-youtube-video` | YouTube 全站音轨 | `v1.0.0` | android, ios, desktop | YouTube 全站歌曲 / MV / 演唱会 / 公开播放列表 · 严格 M4A/AAC 四端直解 |

### 听歌工具（`tool`）

| ID | 名称 | 版本 | 平台 | 简介 |
| --- | --- | --- | --- | --- |
| `melune-song-download` | 歌曲下载 | `v1.2.0` | android, ios, desktop | 原声音质流式下载 · ID3v2/FLAC 封面歌词内嵌 · 双语 .lrc 与解灰联动 |
| `melune-radio-ambience` | 全球电台与专注白噪音 | `v1.0.0` | android, ios, desktop | 全球免费高清音乐电台（Lo-Fi / Jazz / Classical / J-Pop / 华语）· 一键直听与收藏 |

### 账号与服务（`account`）

| ID | 名称 | 版本 | 平台 | 简介 |
| --- | --- | --- | --- | --- |
| `melune-daily-checkin` | 每日签到 | `v1.2.2` | android, ios, desktop | 每天一键领畅听 VIP，遇风控按号自动熔断冷却 |
| `melune-team-vip` | 自动组队 | `v1.2.2` | android, ios, desktop | 开箱全自动建队匹配 3 人车队，遇风控按号自动熔断冷却 |

## 本地校验

```bash
node scripts/build-registry.mjs
node scripts/build-registry.mjs --check
```
