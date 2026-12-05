# dsh-beichen-balance

一个用于 DeepSeek Harness（DSH）的中转站余额插件。它在侧边栏底部以独立一行显示 Beichen 中转站的余额、今日扣费、请求数与词元用量，点击可展开完整用量面板，并可在设置页自行配置 API Key。

插件已针对 Sub2API 部署的实测接口编写：请求由宿主（Host）半区发起，凭证不进入浏览器，上游站点无需开放 CORS。

---

## 功能特性

- **侧边栏精简视图**
  - 独立占一行，不与「Remote」等其他插件的底部动作挤在同一行。
  - 2×2 卡片布局：上排「余额 / 今日」，下排「请求 / 词元」，四项文字与数字样式一致，每项配有独立 SVG 图标。
  - 条件配色：余额低于 1 显示警示红；今日扣费 0–5 为默认色、5–10 为警示黄、超过 10 为警示红；词元按量级 K（绿）、M（黄）、B（红）区分。
- **完整用量面板**
  - 概览：余额、今日实际扣费、请求与词元、RPM / TPM、累计实际扣费、接口耗时，以及最近按日用量明细。
  - 设置：服务地址、用量路径、API Key、自动刷新间隔、低余额阈值、货币符号、请求超时，支持连接测试与即时查询。
- **安全的凭证处理**
  - API Key 仅保存在宿主侧，浏览器端只拿到打码提示，不接触明文凭证。
  - 设置页留空表示保持原值，可显式清除 Key。

详细设计、接口实测与字段映射见 [docs/DETAIL.md](docs/DETAIL.md)。

---

## 安装

1. 确认 `package.json` 中 `dsh.bundle.patch` 指向 `cordis.patch.yml`，且 `dsh.client.platform` 为 `web`。
2. 通过插件管理器安装本目录为 bundle，启用后重启 DSH。
3. 点击侧边栏底部余额小条打开面板。
4. 在「设置」页填入 `sk-…` 形式的 API Key，点击「测试连接」确认可用，再点击「保存并查询」。
   - 若留空 Key，宿主侧会尝试读取环境变量 `BEICHEN_API_KEY`。

---

## 配置

| 设置项 | 默认值 | 说明 |
| --- | --- | --- |
| 服务地址 | `https://api.beichenapi.com` | 可指向其他 Sub2API 部署 |
| 用量路径 | `/v1/usage` | 实测可用路径 |
| API Key | 空 | 自行填写，或留空读取环境变量 |
| 自动刷新间隔 | 120 秒 | 0 表示仅手动刷新 |
| 低余额提醒阈值 | 5 | 余额低于该值时显示警告色 |
| 货币符号 | `$` | 仅影响显示格式 |
| 请求超时 | 15000 ms | 上游请求超时时间 |

配置存储位置：

- 非敏感配置：插件数据目录下的 `beichen-balance.json`
- 凭证：插件数据目录下的 `beichen-balance.secrets.json`
- 可通过环境变量 `DSH_BEICHEN_DIR` 覆盖数据目录。

---

## 接口

上游接口：`GET https://api.beichenapi.com/v1/usage`，请求头 `Authorization: Bearer <Key>`。

宿主回环路由（仅供本机浏览器调用）：`/beichen-balance/api/{state,config,query,test}`。

---

## 验证

- `node --check lib/index.js` 与 `node --check lib/client.js` 均无语法错误。
- 宿主日志出现 `[beichen-balance] 已挂载 /beichen-balance/api`。
- `GET /beichen-balance/api/state` 返回 `ok: true`，且 `config.apiKeyHint` 为打码值。
- `POST /beichen-balance/api/query` 返回的余额与今日扣费，与直接请求上游 `/v1/usage` 一致。

---

## License

MIT
