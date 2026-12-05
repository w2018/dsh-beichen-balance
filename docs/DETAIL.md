# 中转站余额（Beichen Balance）

在 DSH 侧边栏底部**单独占一行**显示 Beichen 中转站的 **余额 / 今日扣费 / 请求数 / Tokens**（卡片样式，不与 Remote 等其他插件的底部动作挤在同一行）；点开是完整用量面板，设置页可自行填写 API Key。

## 数据来源

实测该部署的兼容接口与常见 OpenAI 计费接口不同：

| 路径 | 实测结果 |
| --- | --- |
| `GET /v1/usage`（`Authorization: Bearer sk-…`） | **200**，返回余额、今日用量、按日明细 |
| `GET /v1/dashboard/billing/subscription` | 404 `404 page not found` |
| `GET /v1/dashboard/billing/usage` | 404 `404 page not found` |
| 去掉 `/v1` 的 `/dashboard/billing/*` | 返回 Sub2API 前端 HTML，不是 JSON API |
| `/api/v1/*` 用户/管理员接口 | 用 sk- key 返回 401 `INVALID_TOKEN` |

响应示例（裸 JSON 对象）：

```json
{
  "balance": 5.73846617,
  "remaining": 5.73846617,
  "unit": "USD",
  "planName": "钱包余额",
  "mode": "unrestricted",
  "daily_usage": [
    { "date": "2026-12-05", "cost": 7.93592768, "actual_cost": 0.793592768, "requests": 241, "total_tokens": 33522592 }
  ],
  "usage": {
    "today": { "actual_cost": 0.793592768, "cost": 7.93592768, "requests": 241, "total_tokens": 33522592 },
    "total": { "actual_cost": 2.868210888 },
    "rpm": 0,
    "tpm": 35800
  }
}
```

字段映射：`balance` / `remaining` → 余额；`usage.today.actual_cost` → 今日实际扣费；`usage.today.cost` → 账单原价；`usage.today.requests` / `total_tokens` → 今日请求与 tokens；`daily_usage` → 最近按日明细。

## 架构

- **Host 半区**（`lib/index.js`）：注册回环专用 HTTP 路由 `/beichen-balance/api/{state,config,query,test}`，由 Node 发上游请求，凭证不进浏览器，上游站点也无需开 CORS。
- **Client 半区**（`lib/client.js`）：`sidebar.footer.action` 精简小条 + `main` 面板（`beichen-balance`）。
- 配置保存在插件目录 `.data/beichen-balance.json`，凭证单独保存在 `.data/beichen-balance.secrets.json`（浏览器只拿到打码后的 Key 提示，如 `sk-****…****`）。可用环境变量 `DSH_BEICHEN_DIR` 覆盖数据目录。
- Key 优先级：设置页填写的值 > 环境变量 `BEICHEN_API_KEY`。设置页「留空保持不变」，点「清除 Key」写入空串（不再回退环境变量）。

## 设置项

| 项 | 默认 | 说明 |
| --- | --- | --- |
| 服务地址 | `https://api.beichenapi.com` | 可指向其他 Sub2API 部署 |
| 用量路径 | `/v1/usage` | 实测可用路径 |
| API Key | 空 | 自行填写，或留空读环境变量 |
| 自动刷新间隔 | 120 秒 | 0 表示只手动刷新 |
| 低余额提醒阈值 | 5 | 余额低于该值小条/面板显示警告色 |
| 货币符号 | `$` | 仅影响显示 |
| 超时 | 15000 ms | 上游请求超时 |

## 安装

1. 确认 `package.json` 中 `dsh.bundle.patch` 指向 `cordis.patch.yml`，`dsh.client.platform` 为 `web`。
2. 用插件管理器安装本地目录 `D:\Harness_Work\beichen-api`（或经随行脚本），启用后重启 DSH。
3. 打开侧边栏底部余额小条 → 面板「设置」页填 Key → 「测试连接」→「保存并查询」。

## 验证

- `node --check lib/index.js`、`node --check lib/client.js` 应无语法错误。
- Host 日志出现 `[beichen-balance] 已挂载 /beichen-balance/api`。
- `GET /beichen-balance/api/state` 返回 `ok:true`，`config.apiKeyHint` 为打码值。
- `POST /beichen-balance/api/query` 返回余额与今日扣费，与直接 `curl` 上游 `/v1/usage` 一致。
