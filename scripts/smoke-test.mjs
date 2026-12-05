// Local smoke test for the Host half. Not part of the published bundle.
import { rm } from 'node:fs/promises';
import { apply, name } from '../lib/index.js';

let route = null;
const ctx = {
  webServer: { register: (r) => { route = r; return () => {}; } },
  effect: (fn) => fn(),
};

apply(ctx);
if (!route) throw new Error('route not registered');

function call(method, path, body) {
  const text = body === undefined ? '' : JSON.stringify(body);
  const req = {
    method,
    url: path,
    socket: { remoteAddress: '127.0.0.1' },
    on(event, cb) {
      if (event === 'data') {
        if (text) cb(Buffer.from(text));
      } else if (event === 'end') {
        setImmediate(cb);
      }
    },
  };
  let status = 0;
  let payload = '';
  const res = {
    writeHead(code) { status = code; },
    end(chunk) { payload = chunk; },
  };
  return Promise.resolve(route.handler(req, res)).then(() => ({
    status,
    body: JSON.parse(payload),
  }));
}

const results = [];
try {
  const state = await call('GET', '/beichen-balance/api/state');
  results.push(['state', state.status, state.body.ok, state.body.config?.hasApiKey, state.body.config?.apiKeyHint]);

  const query = await call('POST', '/beichen-balance/api/query', {});
  const snap = query.body.snapshot;
  results.push(['query', query.status, query.body.ok, snap?.balance, snap?.remaining, snap?.todayActual, snap?.todayRequests, snap?.latencyMs]);

  const bad = await call('GET', '/beichen-balance/api/nope');
  results.push(['unknown', bad.status, bad.body.error?.code]);
} finally {
  await rm(new URL('../.data/', import.meta.url), { recursive: true, force: true });
}

console.log(JSON.stringify({ plugin: name, results }, null, 2));
