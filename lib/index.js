/**
 * Beichen balance — Host half.
 *
 * Serves the browser half over same-origin HTTP. Every upstream request is
 * made from Node, so the GUI never needs CORS on api.beichenapi.com and the
 * credential never reaches the page:
 *
 *   GET  /beichen-balance/api/state   → masked config + last snapshot
 *   POST /beichen-balance/api/config  → persist a patch (apiKey tri-state)
 *   POST /beichen-balance/api/query   → query with the saved config
 *   POST /beichen-balance/api/test    → query with a candidate config, unsaved
 *
 * Only loopback callers are served: this route holds a credential.
 */
import { chmod, mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const name = 'beichen-balance';
export const inject = ['webServer'];

const PREFIX = '/beichen-balance/api';
const LOG_PREFIX = '[beichen-balance]';
const MAX_BODY_BYTES = 64 * 1024;
const CONFIG_FILE = 'beichen-balance.json';
const SECRETS_FILE = 'beichen-balance.secrets.json';

const DEFAULT_CONFIG = Object.freeze({
  baseUrl: 'https://api.beichenapi.com',
  path: '/v1/usage',
  intervalSec: 120,
  lowBalance: 5,
  currencySymbol: '$',
  timeoutMs: 15000,
});

class QueryError extends Error {
  constructor(code, message, hint = '', status = 0) {
    super(message);
    this.name = 'QueryError';
    this.code = code;
    this.hint = hint;
    this.status = status;
  }
}

function resolveDataDir() {
  const custom = typeof process.env.DSH_BEICHEN_DIR === 'string' ? process.env.DSH_BEICHEN_DIR.trim() : '';
  if (custom !== '') return custom;
  try {
    return join(dirname(fileURLToPath(import.meta.url)), '..', '.data');
  } catch {
    return join(process.cwd(), '.beichen-balance');
  }
}

function clampNumber(value, fallback, min, max) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function normalizeConfig(input = {}) {
  const baseUrl = typeof input.baseUrl === 'string' && input.baseUrl.trim() !== ''
    ? input.baseUrl.trim().replace(/\/+$/, '')
    : DEFAULT_CONFIG.baseUrl;
  let path = typeof input.path === 'string' && input.path.trim() !== '' ? input.path.trim() : DEFAULT_CONFIG.path;
  if (!path.startsWith('/')) path = `/${path}`;
  return {
    baseUrl,
    path,
    intervalSec: clampNumber(input.intervalSec, DEFAULT_CONFIG.intervalSec, 0, 86400),
    lowBalance: clampNumber(input.lowBalance, DEFAULT_CONFIG.lowBalance, 0, 1e9),
    timeoutMs: clampNumber(input.timeoutMs, DEFAULT_CONFIG.timeoutMs, 1000, 120000),
    currencySymbol: typeof input.currencySymbol === 'string' && input.currencySymbol !== '' ? input.currencySymbol : DEFAULT_CONFIG.currencySymbol,
  };
}

function maskKey(key) {
  const text = String(key || '');
  if (text.length <= 8) return text === '' ? '' : `${text.slice(0, 2)}****`;
  return `${text.slice(0, 4)}****${text.slice(-4)}`;
}

/** Config handed to the browser: no credential, only a masked hint. */
function publicConfig(store) {
  const config = store.full();
  return {
    ...config,
    hasApiKey: config.apiKey !== '',
    apiKeyHint: maskKey(config.apiKey),
    apiKey: undefined,
  };
}

async function readJson(path) {
  try {
    const text = await readFile(path, 'utf8');
    const parsed = JSON.parse(text);
    return parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch (error) {
    if (error?.code === 'ENOENT') return {};
    throw new Error(`读取 ${path} 失败：${error.message}`);
  }
}

async function atomicWriteJson(path, value) {
  const tmp = `${path}.${process.pid}.tmp`;
  await writeFile(tmp, `${JSON.stringify(value, null, 2)}\n`, { encoding: 'utf8', mode: 0o600 });
  await rename(tmp, path);
  try {
    await chmod(path, 0o600);
  } catch {
    // Windows has no POSIX mode bits; harmless.
  }
}

class ConfigStore {
  constructor(dir = resolveDataDir()) {
    this.dir = dir;
    this.configPath = join(dir, CONFIG_FILE);
    this.secretsPath = join(dir, SECRETS_FILE);
    this.loading = undefined;
    this.queue = Promise.resolve();
    this.config = normalizeConfig(DEFAULT_CONFIG);
    this.apiKey = '';
    this.loaded = false;
  }

  async load() {
    if (this.loaded) return this;
    if (this.loading === undefined) {
      this.loading = (async () => {
        await mkdir(this.dir, { recursive: true });
        const [saved, secrets] = await Promise.all([readJson(this.configPath), readJson(this.secretsPath)]);
        this.config = normalizeConfig({ ...DEFAULT_CONFIG, ...saved });
        const fromEnv = typeof process.env.BEICHEN_API_KEY === 'string' ? process.env.BEICHEN_API_KEY.trim() : '';
        // Explicit empty string in the secrets file means "cleared": do not fall back to env.
        this.apiKey = typeof secrets.apiKey === 'string' ? secrets.apiKey.trim() : fromEnv;
        this.loaded = true;
      })();
    }
    try {
      await this.loading;
    } finally {
      this.loading = undefined;
    }
    return this;
  }

  full() {
    return { ...this.config, apiKey: this.apiKey };
  }

  /** apiKey tri-state: absent → keep; any string (including '') → replace. */
  update(patch = {}) {
    const run = async () => {
      await this.load();
      const nextKey = typeof patch.apiKey === 'string' ? patch.apiKey.trim() : this.apiKey;
      const merged = normalizeConfig({ ...this.config, ...patch });
      this.config = merged;
      this.apiKey = nextKey;
      await atomicWriteJson(this.configPath, merged);
      await atomicWriteJson(this.secretsPath, { apiKey: nextKey });
      return this.full();
    };
    const chained = this.queue.then(run, run);
    this.queue = chained.then(() => undefined, () => undefined);
    return chained;
  }

  paths() {
    return { config: this.configPath, secrets: this.secretsPath };
  }
}

// ---------------------------------------------------------------- query logic

function toNumber(value) {
  if (value === undefined || value === null || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function pick(source, keys) {
  if (!source || typeof source !== 'object') return undefined;
  for (const key of keys) {
    const value = source[key];
    if (value !== undefined && value !== null && value !== '') return value;
  }
  return undefined;
}

function snapshotFrom(json, config, latencyMs) {
  const usage = json.usage && typeof json.usage === 'object' ? json.usage : {};
  const today = usage.today && typeof usage.today === 'object' ? usage.today : {};
  const total = usage.total && typeof usage.total === 'object' ? usage.total : {};
  const data = json.data && typeof json.data === 'object' ? json.data : {};
  const rawDays = Array.isArray(json.daily_usage) ? json.daily_usage : [];
  const days = rawDays.slice(-14).map((item) => ({
    date: item.date ?? '',
    cost: toNumber(item.cost),
    actual: toNumber(item.actual_cost),
    requests: toNumber(item.requests),
    tokens: toNumber(pick(item, ['total_tokens', 'tokens'])),
  }));
  const lastDay = days.length ? days[days.length - 1] : {};

  const balance = toNumber(pick(json, ['balance', 'remaining'])) ?? toNumber(pick(data, ['balance', 'remaining']));
  const remaining = toNumber(pick(json, ['remaining', 'balance'])) ?? balance;
  const todayActual = toNumber(pick(today, ['actual_cost', 'cost'])) ?? lastDay.actual ?? null;
  const todayCost = toNumber(today.cost) ?? lastDay.cost ?? null;

  return {
    at: new Date().toISOString(),
    balance,
    remaining,
    todayActual,
    todayCost,
    todayRequests: toNumber(pick(today, ['requests', 'total_requests'])) ?? lastDay.requests ?? null,
    todayTokens: toNumber(pick(today, ['total_tokens', 'tokens'])) ?? lastDay.tokens ?? null,
    totalActual: toNumber(pick(total, ['actual_cost', 'cost'])),
    rpm: toNumber(usage.rpm),
    tpm: toNumber(usage.tpm),
    planName: typeof json.planName === 'string' ? json.planName : '',
    mode: typeof json.mode === 'string' ? json.mode : '',
    unit: typeof json.unit === 'string' ? json.unit : 'USD',
    currencySymbol: config.currencySymbol,
    lowBalance: config.lowBalance,
    baseUrl: config.baseUrl,
    path: config.path,
    latencyMs,
    days,
  };
}

async function runQuery(config) {
  if (config.apiKey === '') {
    throw new QueryError(
      'config',
      '尚未填写 API Key',
      '到面板「设置」页填入 sk-… 凭证，留空时也会尝试读取本机环境变量 BEICHEN_API_KEY。',
    );
  }
  const base = String(config.baseUrl || '').replace(/\/+$/, '');
  const suffix = String(config.path || '/v1/usage');
  const url = `${base}${suffix.startsWith('/') ? suffix : `/${suffix}`}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), config.timeoutMs);
  const started = Date.now();
  let response;
  let text;
  try {
    response = await fetch(url, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        Accept: 'application/json',
        'User-Agent': 'dsh-beichen-balance/1.0',
      },
      signal: controller.signal,
    });
    text = await response.text();
  } catch (error) {
    if (error?.name === 'AbortError') {
      throw new QueryError('timeout', `上游请求超时（${config.timeoutMs}ms）`, '', 0);
    }
    throw new QueryError('network', `请求上游失败：${error?.message ?? String(error)}`, '', 0);
  } finally {
    clearTimeout(timer);
  }
  const latencyMs = Date.now() - started;

  let hint = '';
  try {
    const parsed = JSON.parse(text);
    hint = String(parsed.message ?? parsed.error ?? parsed.msg ?? '');
  } catch {
    // non-JSON error body — ignore
  }
  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      throw new QueryError('auth', `上游鉴权失败（HTTP ${response.status}）${hint ? `：${hint}` : ''}`, '检查 API Key 是否正确或已过期。', response.status);
    }
    throw new QueryError('upstream', `上游返回 HTTP ${response.status}${hint ? `：${hint}` : ''}`, '', response.status);
  }

  let json;
  try {
    json = JSON.parse(text);
  } catch {
    throw new QueryError('parse', '上游响应不是合法 JSON', text.slice(0, 160), response.status);
  }
  if (!json || typeof json !== 'object' || Array.isArray(json)) {
    throw new QueryError('parse', '上游响应格式异常：期望 JSON 对象', '', response.status);
  }
  return snapshotFrom(json, config, latencyMs);
}

async function queryWith(config) {
  try {
    const snapshot = await runQuery(config);
    return { ok: true, snapshot };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof QueryError
        ? { code: error.code, message: error.message, hint: error.hint, status: error.status }
        : { code: 'internal', message: error?.message ?? String(error), hint: '查看 DSH 日志中的 [beichen-balance] 行。', status: 0 },
    };
  }
}

// ------------------------------------------------------------------ HTTP glue

function sendJson(res, status, body) {
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
  });
  res.end(JSON.stringify(body));
}

function isLoopback(req) {
  const remote = req.socket?.remoteAddress ?? '';
  return remote === '127.0.0.1' || remote === '::1' || remote === '::ffff:127.0.0.1';
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => {
      data += chunk.toString('utf8');
      if (data.length > MAX_BODY_BYTES) {
        reject(new QueryError('config', '请求体过大', ''));
        req.destroy();
      }
    });
    req.on('end', () => resolve(data));
    req.on('error', reject);
  });
}

async function readJsonBody(req) {
  const text = await readBody(req);
  if (text.trim() === '') return {};
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch (error) {
    throw new QueryError('config', `请求体不是合法 JSON：${error.message}`, '');
  }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new QueryError('config', '请求体必须是 JSON 对象', '');
  }
  return parsed;
}

function configDiff(before, after) {
  const changed = [];
  const names = {
    baseUrl: '服务地址',
    path: '用量路径',
    intervalSec: '刷新间隔',
    lowBalance: '低余额阈值',
    currencySymbol: '货币符号',
    timeoutMs: '超时',
  };
  for (const key of Object.keys(names)) {
    if (String(before[key]) !== String(after[key])) changed.push(names[key]);
  }
  if (before.apiKey !== after.apiKey) changed.push('API Key');
  return changed;
}

// ----------------------------------------------------------------------- apply

export function apply(ctx) {
  const store = new ConfigStore();
  const last = { snapshot: null, error: null, at: null };

  const remember = (result) => {
    last.at = new Date().toISOString();
    if (result.ok) {
      last.snapshot = result.snapshot;
      last.error = null;
    } else {
      last.error = result.error;
    }
    return result;
  };

  const handler = async (req, res) => {
    if (!isLoopback(req)) {
      sendJson(res, 403, {
        ok: false,
        error: { code: 'forbidden', message: '仅允许本机访问', hint: '该接口持有凭证，不对外开放。', status: 403 },
      });
      return;
    }
    const url = new URL(req.url ?? '/', 'http://loopback');
    const raw = url.pathname;
    const stripped = raw.startsWith(PREFIX) ? raw.slice(PREFIX.length) : raw;
    const path = stripped.replace(/\/+$/, '') || '/';
    const method = (req.method ?? 'GET').toUpperCase();

    try {
      if (path === '/state' && method === 'GET') {
        await store.load();
        sendJson(res, 200, {
          ok: true,
          config: publicConfig(store),
          files: store.paths(),
          last,
          version: 1,
        });
        return;
      }

      if (path === '/config' && (method === 'POST' || method === 'PUT')) {
        const patch = await readJsonBody(req);
        const before = store.full();
        await store.update(patch);
        const after = store.full();
        console.log(`${LOG_PREFIX} 配置已更新：${configDiff(before, after).join('、') || '无变化'}`);
        sendJson(res, 200, { ok: true, config: publicConfig(store), changed: configDiff(before, after) });
        return;
      }

      if (path === '/query' && method === 'POST') {
        await store.load();
        const result = remember(await queryWith(store.full()));
        if (result.ok) {
          console.log(`${LOG_PREFIX} 查询成功：余额 ${result.snapshot.balance} ${result.snapshot.unit} · 今日实际扣费 ${result.snapshot.todayActual} · ${result.snapshot.latencyMs}ms`);
        } else {
          console.warn(`${LOG_PREFIX} 查询失败[${result.error.code}]：${result.error.message}`);
        }
        sendJson(res, 200, result);
        return;
      }

      if (path === '/test' && method === 'POST') {
        const body = await readJsonBody(req);
        await store.load();
        const candidate = { ...store.full(), ...(body.config && typeof body.config === 'object' ? body.config : {}) };
        const result = await queryWith(candidate);
        if (result.ok) console.log(`${LOG_PREFIX} 测试连接成功`);
        else console.warn(`${LOG_PREFIX} 测试连接失败[${result.error.code}]：${result.error.message}`);
        sendJson(res, 200, result);
        return;
      }

      sendJson(res, 404, {
        ok: false,
        error: { code: 'notfound', message: `未知接口 ${method} ${path}`, hint: '', status: 404 },
      });
    } catch (error) {
      console.warn(`${LOG_PREFIX} 请求处理失败：${error?.message ?? error}`);
      const info = error instanceof QueryError
        ? { code: error.code, message: error.message, hint: error.hint, status: error.status }
        : { code: 'internal', message: error?.message ?? String(error), hint: '', status: 0 };
      sendJson(res, 200, { ok: false, error: info });
    }
  };

  ctx.effect(() => ctx.webServer.register({ kind: 'prefix', path: PREFIX, handler }), 'beichen-balance: api routes');
  void store.load().catch((error) => {
    console.warn(`${LOG_PREFIX} 配置加载失败（将以默认配置运行）：${error.message}`);
  });
  console.log(`${LOG_PREFIX} 已挂载 ${PREFIX}（面板 id: beichen-balance）`);
}
