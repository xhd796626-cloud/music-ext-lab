# Music Ext Lab

独立的第三方社区实验扩展源（兼容 `melune-registry/v1` 与 `melune-ext/v1` 协议，全面适配 **MELUNE v3.0** 与 **v2.9**），聚合收录 **5 款零重叠核心扩展**，所有扩展均通过 ES2019 兼容门禁与 SHA-256 强制校验，仅供个人学习与功能测试。

## 订阅地址

在客户端「扩展插件 -> 扩展源管理 -> 添加第三方源」中粘贴以下任一地址或直接填写 `xhd796626-cloud/music-ext-lab` 即可订阅：

- **通用全量源（jsDelivr CDN 推荐）**：
  `https://cdn.jsdelivr.net/gh/xhd796626-cloud/music-ext-lab@main/melune-registry.json`
- **通用全量源（GitHub Raw 备用）**：
  `https://raw.githubusercontent.com/xhd796626-cloud/music-ext-lab/main/melune-registry.json`
- **桌面端扩展源（jsDelivr CDN）**：
  `https://cdn.jsdelivr.net/gh/xhd796626-cloud/music-ext-lab@main/melune-desktop-registry.json`
- **一键订阅 Deep Link**：
  `melune://add-source?url=https%3A%2F%2Fcdn.jsdelivr.net%2Fgh%2Fxhd796626-cloud%2Fmusic-ext-lab%40main%2Fmelune-registry.json`

## 收录扩展清单（精选 5 款 · MELUNE v3 全面适配）

### 音源引擎（`audio`）

| ID | 名称 | 版本 | 平台 | 简介 |
| --- | --- | --- | --- | --- |
| `melune-omni-sources` | 全源融合引擎 · Omni ⭐ | `v2.4.0` | android, ios, desktop | 多平台原生扫码与官方网页登录 · 跨平台云歌单与万能链接导入 · 后台静默无版权解灰与候选源换源 |
| `melune-lx-source-adapter` | 自定音源 | `v2.1.0` | android, ios, desktop | 纯空壳通用适配层（兼容 LX v2 / MusicFree / HTTP API），支持自定义脚本导入、音频解析、全局搜索与歌词直出（零内置源） |

### 听歌工具（`utility`）

| ID | 名称 | 版本 | 平台 | 简介 |
| --- | --- | --- | --- | --- |
| `melune-song-download` | 歌曲下载 | `v1.3.0` | android, ios, desktop | 原声音质流式下载 · ID3v2/FLAC 封面歌词内嵌 · 双语 `.lrc` · 跨插件解灰联动与目录直达 |

### 账号与服务（`account`）

| ID | 名称 | 版本 | 平台 | 简介 |
| --- | --- | --- | --- | --- |
| `melune-daily-checkin` | 每日签到 | `v1.3.0` | android, ios, desktop | 适配 v3 宿主签到接口，一键领畅听 VIP 与月度云端打卡同步，遇风控按号自动熔断冷却 |
| `melune-team-vip` | 自动组队 | `v1.3.0` | android, ios, desktop | 开箱全自动建队匹配 3 人车队与多账号状态展示，遇风控按号自动熔断冷却 |

## 本地校验

```bash
node scripts/build-registry.mjs
node scripts/build-registry.mjs --check
```
