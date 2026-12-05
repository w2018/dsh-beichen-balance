/**
 * Beichen balance — client (browser) half.
 *
 * A `window.__ModuleLoader__.load` browser module (no build step, no JSX):
 *  · `sidebar.footer.action` — a compact balance chip at the sidebar foot
 *  · `main` (key beichen-balance) — the balance / usage panel with settings
 *
 * All data comes from the host half over same-origin HTTP, so the credential
 * stays on the host and the upstream site needs no CORS headers.
 */
window.__ModuleLoader__.load({
  id: 'dsh-beichen-balance',
  factory: (require) => {
    var module = { exports: {} };
    var exports = module.exports;
    var React = require('react');
    var h = React.createElement;

    var PANEL_ID = 'beichen-balance';
    var API = '/beichen-balance/api';
    var LABEL = '中转站余额';

    var CSS = `
.bal-root{height:100%;overflow:auto;padding:calc(var(--dsh-frame-top-clearance,0px) + 18px) 26px 96px;color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-base);font-size:13px;line-height:1.55;box-sizing:border-box}
.bal-root *{box-sizing:border-box}
.bal-head{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:14px}
.bal-title{font-size:17px;font-weight:600;letter-spacing:.01em}
.bal-sub{color:var(--dsw-alias-label-tertiary);font-size:12px}
.bal-spacer{flex:1}
.bal-btn{appearance:none;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);border-radius:8px;padding:5px 12px;font-size:12px;cursor:pointer;font-family:inherit;transition:background .12s ease}
.bal-btn:hover:not(:disabled){background:var(--dsw-alias-bg-layer-2)}
.bal-btn:disabled{opacity:.5;cursor:not-allowed}
.bal-btn-primary{background:var(--dsw-alias-brand-primary);border-color:transparent;color:#fff}
.bal-btn-primary:hover:not(:disabled){filter:brightness(1.08)}
.bal-tabs{display:flex;gap:4px;border-bottom:1px solid var(--dsw-alias-border-l1);margin-bottom:16px}
.bal-tab{appearance:none;background:none;border:none;border-bottom:2px solid transparent;color:var(--dsw-alias-label-secondary);padding:7px 12px;font-size:13px;cursor:pointer;font-family:inherit}
.bal-tab[data-active="true"]{color:var(--dsw-alias-brand-primary);border-bottom-color:var(--dsw-alias-brand-primary);font-weight:600}
.bal-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px}
.bal-card{background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l1);border-radius:10px;padding:14px 16px}
.bal-card-wide{grid-column:1/-1}
.bal-label{color:var(--dsw-alias-label-tertiary);font-size:11px;text-transform:uppercase;letter-spacing:.08em;margin-bottom:6px}
.bal-value{font-size:26px;font-weight:600;font-variant-numeric:tabular-nums}
.bal-value-sm{font-size:15px;font-weight:600;font-variant-numeric:tabular-nums}
.bal-hint{color:var(--dsw-alias-label-tertiary);font-size:11px;margin-top:4px;word-break:break-all}
.bal-row{display:flex;justify-content:space-between;gap:12px;padding:4px 0;border-bottom:1px dashed var(--dsw-alias-border-l1)}
.bal-row:last-child{border-bottom:none}
.bal-row-key{color:var(--dsw-alias-label-secondary)}
.bal-row-val{font-variant-numeric:tabular-nums;text-align:right;word-break:break-all}
.bal-banner{border-radius:9px;padding:10px 13px;margin-bottom:14px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-1);font-size:12px}
.bal-banner[data-tone="error"]{border-color:var(--dsw-alias-state-error-primary);color:var(--dsw-alias-state-error-primary)}
.bal-banner[data-tone="warn"]{border-color:var(--dsw-alias-state-warn-primary);color:var(--dsw-alias-state-warn-primary)}
.bal-banner[data-tone="ok"]{border-color:var(--dsw-alias-state-success-primary);color:var(--dsw-alias-state-success-primary)}
.bal-banner b{display:block;margin-bottom:2px}
.bal-form{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px}
.bal-field{display:flex;flex-direction:column;gap:5px}
.bal-field>span{color:var(--dsw-alias-label-secondary);font-size:12px}
.bal-field>em{color:var(--dsw-alias-label-tertiary);font-size:11px;font-style:normal}
.bal-input,.bal-select{width:100%;background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l2);color:var(--dsw-alias-label-primary);border-radius:8px;padding:7px 10px;font-size:12.5px;font-family:inherit;outline:none}
.bal-input:focus,.bal-select:focus{border-color:var(--dsw-alias-brand-primary)}
.bal-fieldset{border:1px solid var(--dsw-alias-border-l1);border-radius:10px;padding:14px 16px;margin:0 0 14px}
.bal-fieldset>legend{padding:0 6px;color:var(--dsw-alias-label-tertiary);font-size:11px;letter-spacing:.08em;text-transform:uppercase}
.bal-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:14px}
.bal-chip{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--dsw-alias-border-l1);border-radius:99px;padding:2px 9px;font-size:11px;color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-bg-layer-1)}
.bal-dot{width:7px;height:7px;border-radius:99px;background:var(--dsw-alias-state-idle-primary);display:inline-block;flex:none}
.bal-dot[data-state="ok"]{background:var(--dsw-alias-state-success-primary)}
.bal-dot[data-state="error"]{background:var(--dsw-alias-state-error-primary)}
.bal-dot[data-state="warn"]{background:var(--dsw-alias-state-warn-primary)}
.bal-table{width:100%;border-collapse:collapse;font-size:12.5px;table-layout:fixed}
.bal-table col.c-date{width:26%}
.bal-table col.c-money{width:20%}
.bal-table col.c-num{width:17%}
.bal-table th{text-align:left;color:var(--dsw-alias-label-tertiary);font-weight:500;font-size:11px;text-transform:uppercase;letter-spacing:.06em;padding:6px 8px;border-bottom:1px solid var(--dsw-alias-border-l2)}
.bal-table th.num,.bal-table td.num{text-align:right}
.bal-table td{padding:6px 8px;border-bottom:1px solid var(--dsw-alias-border-l1);font-variant-numeric:tabular-nums;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.wtg9ga_footerActions{flex-wrap:wrap!important;row-gap:2px}
.bal-footwrap{flex:0 0 100%;min-width:0;display:flex;align-items:center;gap:6px;padding:2px 0}
.bal-footchip{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:12px;row-gap:5px;align-items:center;flex:1;min-width:0;appearance:none;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary);border-radius:8px;padding:6px 10px;font-size:12px;font-family:inherit;cursor:pointer;transition:background .12s ease}
.bal-footchip:hover{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary)}
.bal-pair{display:flex;align-items:center;gap:5px;white-space:nowrap;min-width:0}
.bal-ico{width:12px;height:12px;flex:none;color:var(--dsw-alias-label-tertiary)}
.bal-footchip .v{font-variant-numeric:tabular-nums;font-weight:600;color:var(--dsw-alias-label-primary)}
.bal-footchip .v.bal-warn{color:var(--dsw-alias-state-warn-primary)}
.bal-footchip .v.bal-alert{color:var(--dsw-alias-state-error-primary)}
.bal-footchip .v.tok-k{color:var(--dsw-alias-state-success-primary)}
.bal-footchip .v.tok-m{color:var(--dsw-alias-state-warn-primary)}
.bal-footchip .v.tok-b{color:var(--dsw-alias-state-error-primary)}
.bal-empty{color:var(--dsw-alias-label-tertiary);font-size:12px;padding:18px 0;text-align:center}
`;

    function installStyles() {
      var el = document.createElement('style');
      el.setAttribute('data-dsh-plugin', PANEL_ID);
      el.textContent = CSS;
      document.head.appendChild(el);
      return function disposeStyles() {
        el.remove();
      };
    }

    // ---------------------------------------------------------------- helpers

    function money(value, symbol) {
      if (value === undefined || value === null || value === '') return '—';
      var n = Number(value);
      if (!Number.isFinite(n)) return '—';
      var sign = n < 0 ? '-' : '';
      var size = Math.abs(n);
      if (size >= 1000) return sign + (symbol || '$') + size.toFixed(0);
      if (size > 0 && size < 0.01) {
        var decimals = Math.min(6, Math.max(3, Math.ceil(-Math.log10(size)) + 1));
        return sign + (symbol || '$') + String(Number(size.toFixed(decimals)));
      }
      return sign + (symbol || '$') + size.toFixed(2);
    }

    function compactNumber(value) {
      var n = Number(value);
      if (!Number.isFinite(n)) return '—';
      if (Math.abs(n) >= 1e9) return (n / 1e9).toFixed(2) + 'B';
      if (Math.abs(n) >= 1e6) return (n / 1e6).toFixed(2) + 'M';
      if (Math.abs(n) >= 1e3) return (n / 1e3).toFixed(1) + 'K';
      return String(Math.round(n * 100) / 100);
    }

    function tokenUnit(value) {
      var n = Number(value);
      if (!Number.isFinite(n)) return '';
      var a = Math.abs(n);
      if (a >= 1e9) return 'b';
      if (a >= 1e6) return 'm';
      if (a >= 1e3) return 'k';
      return '';
    }

    function clockText(iso) {
      if (!iso) return '';
      var date = new Date(iso);
      if (Number.isNaN(date.getTime())) return '';
      var pad = function (n) { return String(n).padStart(2, '0'); };
      return pad(date.getHours()) + ':' + pad(date.getMinutes()) + ':' + pad(date.getSeconds());
    }

    function balanceText(snapshot) {
      if (!snapshot) return '—';
      var value = snapshot.balance;
      if (value === undefined || value === null) value = snapshot.remaining;
      return money(value, snapshot.currencySymbol);
    }

    function statusOf(state) {
      if (state.error) return 'error';
      if (state.snapshot) {
        var balance = state.snapshot.balance;
        var threshold = state.snapshot.lowBalance;
        if (Number.isFinite(balance) && Number.isFinite(threshold) && balance < threshold) return 'warn';
        return 'ok';
      }
      return 'idle';
    }

    function useStoreValue(store) {
      var bump = React.useState(0)[1];
      React.useEffect(function () {
        return store.subscribe(function () {
          bump(function (n) { return n + 1; });
        });
      }, [store]);
      return store.get();
    }

    // ------------------------------------------------------------------ store

    function createStore() {
      var state = {
        config: null,
        snapshot: null,
        error: null,
        files: null,
        phase: 'loading',
        busy: false,
        toast: null,
        queriedAt: null,
        attemptedAt: null,
      };
      var listeners = new Set();
      var scheduler = null;

      function emit() {
        listeners.forEach(function (listener) { listener(); });
      }

      function set(patch) {
        state = Object.assign({}, state, patch);
        emit();
      }

      function request(path, init) {
        return fetch(API + path, Object.assign({ headers: { 'content-type': 'application/json' } }, init)).then(
          function (response) {
            if (response.status === 403) {
              throw Object.assign(new Error('仅允许本机访问该接口'), { code: 'forbidden', hint: '请在本机浏览器里打开这个页面。' });
            }
            if (response.status === 404) {
              throw Object.assign(new Error('宿主路由未加载'), { code: 'notfound', hint: '插件半区没挂上：确认 dsh-beichen-balance 已启用，然后重启 DSH。' });
            }
            return response.json().catch(function () {
              throw Object.assign(new Error('响应不是 JSON'), { code: 'parse', hint: '' });
            });
          },
          function (error) {
            throw Object.assign(new Error('无法连接宿主接口：' + (error && error.message ? error.message : error)), { code: 'network', hint: '' });
          },
        );
      }

      function applyResult(result) {
        if (result && result.ok) {
          set({ snapshot: result.snapshot, error: null, phase: 'ready', queriedAt: new Date().toISOString() });
          return result;
        }
        var error = (result && result.error) || { code: 'internal', message: '未知错误', hint: '' };
        set({ error: error, phase: 'error' });
        return result;
      }

      function failure(error) {
        var info = { code: error.code || 'internal', message: error.message || String(error), hint: error.hint || '' };
        set({ error: info, phase: 'error', busy: false });
        return { ok: false, error: info };
      }

      var store = {
        get: function () { return state; },
        subscribe: function (listener) {
          listeners.add(listener);
          return function () { listeners.delete(listener); };
        },

        load: function () {
          return request('/state', { method: 'GET' })
            .then(function (body) {
              if (!body || body.ok !== true) throw Object.assign(new Error('状态接口返回异常'), { code: 'internal', hint: '' });
              var last = body.last || {};
              set({
                config: body.config,
                files: body.files || null,
                snapshot: last.snapshot || null,
                error: last.error || null,
                phase: last.snapshot ? 'ready' : 'idle',
                queriedAt: last.snapshot ? last.snapshot.at : null,
              });
              return body;
            })
            .catch(function (error) { return failure(error); });
        },

        query: function () {
          set({ busy: true, attemptedAt: new Date().toISOString() });
          return request('/query', { method: 'POST', body: JSON.stringify({}) })
            .then(function (result) { var out = applyResult(result); set({ busy: false }); return out; })
            .catch(function (error) { return failure(error); });
        },

        save: function (patch, options) {
          set({ busy: true });
          return request('/config', { method: 'POST', body: JSON.stringify(patch) })
            .then(function (result) {
              if (!result || result.ok !== true) throw Object.assign(new Error((result && result.error && result.error.message) || '保存失败'), { code: 'internal', hint: '' });
              set({
                config: result.config,
                busy: false,
                toast: (result.changed && result.changed.length ? '已保存：' + result.changed.join('、') : '已保存') +
                  (options && options.then === 'query' ? '，正在查询…' : ''),
              });
              return result;
            })
            .catch(function (error) { return failure(error); });
        },

        test: function (candidate) {
          return request('/test', { method: 'POST', body: JSON.stringify({ config: candidate }) });
        },

        clearToast: function () { set({ toast: null }); },

        start: function () {
          if (scheduler !== null) return function () {};
          var first = true;
          var tick = function () {
            var current = state;
            if (first) {
              first = false;
              store.load().then(function () { return store.query(); });
            } else if (current.config && current.config.intervalSec > 0) {
              var stamp = current.attemptedAt || current.queriedAt;
              var last = stamp ? Date.parse(stamp) : 0;
              var wait = Math.max(current.config.intervalSec, 15) * 1000;
              if (!Number.isFinite(last) || Date.now() - last >= wait) store.query();
            }
          };
          tick();
          var id = window.setInterval(tick, 5000);
          scheduler = id;
          return function () {
            window.clearInterval(id);
            scheduler = null;
          };
        },
      };
      return store;
    }

    // ------------------------------------------------------------- components

    /** Small inline SVG icon, drawn with a 24x24 viewBox and currentColor. */
    function ChipIcon(props) {
      return h(
        'svg',
        {
          className: 'bal-ico',
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 2,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': 'true',
        },
        props.children,
      );
    }

    /** The sidebar-foot chip: forced onto its own line, click opens panel. */
    function UsageChip(props) {
      var state = useStoreValue(props.store);
      var snap = state.snapshot;
      var text = snap
        ? balanceText(snap)
        : state.error
          ? (state.error.code === 'config' ? '未配置' : '查询失败')
          : '读取中';
      var today = snap ? money(snap.todayActual, snap.currencySymbol) : '—';
      var req = snap ? compactNumber(snap.todayRequests) : '—';
      var tok = snap ? compactNumber(snap.todayTokens) : '—';
      var balanceNum = snap ? Number(snap.balance !== undefined && snap.balance !== null ? snap.balance : snap.remaining) : NaN;
      var todayNum = snap ? Number(snap.todayActual) : NaN;
      var balanceAlert = Number.isFinite(balanceNum) && balanceNum < 1;
      var todayClass = !Number.isFinite(todayNum)
        ? 'v'
        : todayNum > 10
          ? 'v bal-alert'
          : todayNum > 5
            ? 'v bal-warn'
            : 'v';
      return h(
        'div',
        { className: 'bal-footwrap' },
        h(
          'button',
          { className: 'bal-footchip', type: 'button', title: '中转站余额 · 点击查看详情', onClick: props.open },
          h(
            'span',
            { className: 'bal-pair' },
            h(ChipIcon, null, h('path', { d: 'M3 7h18v12H3z' }), h('path', { d: 'M16 11h3' }), h('path', { d: 'M6 7V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v2' })),
            h('span', null, '余额'),
            h('span', { className: balanceAlert ? 'v bal-alert' : 'v' }, text),
          ),
          h(
            'span',
            { className: 'bal-pair' },
            h(ChipIcon, null, h('rect', { x: 3, y: 5, width: 18, height: 16, rx: 2 }), h('path', { d: 'M8 3v4M16 3v4M3 10h18' }), h('path', { d: 'M8 15h3' })),
            h('span', null, '今日'),
            h('span', { className: todayClass }, today),
          ),
          h(
            'span',
            { className: 'bal-pair' },
            h(ChipIcon, null, h('path', { d: 'M4 12h4l3-8 4 16 3-8h2' })),
            h('span', null, '请求'),
            h('span', { className: 'v' }, req),
          ),
          h(
            'span',
            { className: 'bal-pair' },
            h(ChipIcon, null, h('ellipse', { cx: 12, cy: 5, rx: 8, ry: 3 }), h('path', { d: 'M4 5v7c0 1.7 3.6 3 8 3s8-1.3 8-3V5' }), h('path', { d: 'M4 12v7c0 1.7 3.6 3 8 3s8-1.3 8-3v-7' })),
            h('span', null, '词元'),
            h('span', { className: 'v' + (tokenUnit(snap ? snap.todayTokens : null) ? ' tok-' + tokenUnit(snap ? snap.todayTokens : null) : '') }, tok),
          ),
        ),
      );
    }

    function Row(props) {
      return h(
        'div',
        { className: 'bal-row' },
        h('span', { className: 'bal-row-key' }, props.label),
        h('span', { className: 'bal-row-val' }, props.value),
      );
    }

    function Field(props) {
      return h(
        'label',
        { className: 'bal-field' },
        h('span', null, props.label),
        props.children,
        props.hint ? h('em', null, props.hint) : null,
      );
    }

    function OverviewTab(props) {
      var snapshot = props.snapshot;
      var currency = snapshot.currencySymbol;
      var low = Number.isFinite(snapshot.lowBalance) && snapshot.balance !== null && snapshot.balance < snapshot.lowBalance;
      return h(
        'div',
        null,
        low ? h('div', { className: 'bal-banner', 'data-tone': 'warn' }, h('b', null, '余额偏低'), '当前余额低于提醒阈值 ' + money(snapshot.lowBalance, currency) + '。') : null,
        h(
          'div',
          { className: 'bal-grid' },
          h(
            'div',
            { className: 'bal-card' },
            h('div', { className: 'bal-label' }, '账户余额'),
            h('div', { className: 'bal-value' }, balanceText(snapshot)),
            h('div', { className: 'bal-hint' }, (snapshot.unit || 'USD') + ' · ' + (snapshot.planName || '钱包余额')),
          ),
          h(
            'div',
            { className: 'bal-card' },
            h('div', { className: 'bal-label' }, '今日实际扣费'),
            h('div', { className: 'bal-value' }, money(snapshot.todayActual, currency)),
            h('div', { className: 'bal-hint' }, '账单原价 ' + money(snapshot.todayCost, currency)),
          ),
          h(
            'div',
            { className: 'bal-card' },
            h('div', { className: 'bal-label' }, '今日请求 / Tokens'),
            h('div', { className: 'bal-value-sm' }, compactNumber(snapshot.todayRequests) + ' 次'),
            h('div', { className: 'bal-hint' }, compactNumber(snapshot.todayTokens) + ' tokens'),
          ),
          h(
            'div',
            { className: 'bal-card' },
            h('div', { className: 'bal-label' }, '运行状态'),
            h(Row, { label: 'RPM / TPM', value: compactNumber(snapshot.rpm) + ' / ' + compactNumber(snapshot.tpm) }),
            h(Row, { label: '累计实际扣费', value: money(snapshot.totalActual, currency) }),
            h(Row, { label: '接口耗时', value: (snapshot.latencyMs === null ? '—' : snapshot.latencyMs + ' ms') }),
          ),
          h(
            'div',
            { className: 'bal-card bal-card-wide' },
            h('div', { className: 'bal-label' }, '最近用量（按日）'),
            snapshot.days && snapshot.days.length
              ? h(
                  'table',
                  { className: 'bal-table' },
                  h('colgroup', null, h('col', { className: 'c-date' }), h('col', { className: 'c-money' }), h('col', { className: 'c-money' }), h('col', { className: 'c-num' }), h('col', { className: 'c-num' })),
                  h('thead', null, h('tr', null, h('th', null, '日期'), h('th', { className: 'num' }, '实际扣费'), h('th', { className: 'num' }, '账单原价'), h('th', { className: 'num' }, '请求'), h('th', { className: 'num' }, 'Tokens'))),
                  h(
                    'tbody',
                    null,
                    snapshot.days.slice().reverse().map(function (day, index) {
                      return h(
                        'tr',
                        { key: index },
                        h('td', null, day.date || '—'),
                        h('td', { className: 'num' }, money(day.actual, currency)),
                        h('td', { className: 'num' }, money(day.cost, currency)),
                        h('td', { className: 'num' }, compactNumber(day.requests)),
                        h('td', { className: 'num' }, compactNumber(day.tokens)),
                      );
                    }),
                  ),
                )
              : h('div', { className: 'bal-empty' }, '上游未返回按日用量'),
          ),
        ),
      );
    }

    function SettingsTab(props) {
      var state = props.state;
      var config = state.config || {};
      var seed = function () {
        return {
          baseUrl: config.baseUrl || '',
          path: config.path || '',
          apiKey: '',
          intervalSec: config.intervalSec === undefined ? 120 : config.intervalSec,
          lowBalance: config.lowBalance === undefined ? 5 : config.lowBalance,
          currencySymbol: config.currencySymbol || '$',
          timeoutMs: config.timeoutMs === undefined ? 15000 : config.timeoutMs,
        };
      };
      var draftState = React.useState(seed);
      var draft = draftState[0];
      var setDraft = draftState[1];
      var probeState = React.useState(null);
      var probe = probeState[0];
      var setProbe = probeState[1];
      var testingState = React.useState(false);
      var testing = testingState[0];
      var setTesting = testingState[1];

      React.useEffect(function () {
        setDraft(seed());
      }, [state.config]);

      var change = function (key) {
        return function (event) {
          var value = event.target.type === 'checkbox' ? event.target.checked : event.target.value;
          setDraft(function (previous) { return Object.assign({}, previous, { [key]: value }); });
        };
      };

      var toPatch = function (extra) {
        var patch = {
          baseUrl: draft.baseUrl,
          path: draft.path,
          intervalSec: Number(draft.intervalSec),
          lowBalance: Number(draft.lowBalance),
          currencySymbol: draft.currencySymbol,
          timeoutMs: Number(draft.timeoutMs),
        };
        if (draft.apiKey !== '') patch.apiKey = draft.apiKey;
        if (extra && extra.apiKey !== undefined) patch.apiKey = extra.apiKey;
        return patch;
      };

      var save = function (event) {
        if (event) event.preventDefault();
        setProbe(null);
        props.store.save(toPatch(), { then: 'query' }).then(function (result) {
          if (result && result.ok) {
            setDraft(function (previous) { return Object.assign({}, previous, { apiKey: '' }); });
            props.store.query();
          }
        });
      };

      var test = function () {
        setTesting(true);
        setProbe(null);
        props.store.test(toPatch()).then(function (result) {
          setTesting(false);
          setProbe(result && result.ok
            ? { tone: 'ok', title: '连接成功', detail: '余额 ' + balanceText(result.snapshot) + ' · 今日实际扣费 ' + money(result.snapshot.todayActual, result.snapshot.currencySymbol) + ' · ' + result.snapshot.latencyMs + 'ms' }
            : { tone: 'error', title: '连接失败', detail: ((result && result.error && result.error.message) || '未知错误') + (((result && result.error && result.error.hint) || '') ? ' —— ' + result.error.hint : '') });
        });
      };

      var clearKey = function () {
        props.store.save({ apiKey: '' }, {}).then(function () {
          props.store.query();
        });
      };

      return h(
        'form',
        { onSubmit: save },
        probe ? h('div', { className: 'bal-banner', 'data-tone': probe.tone }, h('b', null, probe.title), probe.detail) : null,
        h(
          'fieldset',
          { className: 'bal-fieldset' },
          h('legend', null, '查询接口'),
          h(
            'div',
            { className: 'bal-form' },
            h(
              Field,
              { label: '服务地址', hint: '留空用默认 https://api.beichenapi.com。' },
              h('input', { className: 'bal-input', value: draft.baseUrl, onChange: change('baseUrl'), placeholder: 'https://api.beichenapi.com', spellCheck: false }),
            ),
            h(
              Field,
              { label: '用量路径', hint: '该部署实测为 GET /v1/usage。' },
              h('input', { className: 'bal-input', value: draft.path, onChange: change('path'), placeholder: '/v1/usage', spellCheck: false }),
            ),
            h(
              Field,
              {
                label: 'API Key',
                hint: config.hasApiKey ? '已保存：' + config.apiKeyHint + '（留空则保持不变）' : '尚未保存。留空时 Host 会尝试读取环境变量 BEICHEN_API_KEY。',
              },
              h('input', { className: 'bal-input', type: 'password', value: draft.apiKey, onChange: change('apiKey'), placeholder: config.hasApiKey ? config.apiKeyHint : 'sk-…', autoComplete: 'off' }),
            ),
          ),
        ),
        h(
          'fieldset',
          { className: 'bal-fieldset' },
          h('legend', null, '刷新与显示'),
          h(
            'div',
            { className: 'bal-form' },
            h(Field, { label: '自动刷新间隔（秒）', hint: '0 = 只手动刷新。' }, h('input', { className: 'bal-input', type: 'number', min: 0, value: draft.intervalSec, onChange: change('intervalSec') })),
            h(Field, { label: '低余额提醒阈值' }, h('input', { className: 'bal-input', type: 'number', step: '0.01', value: draft.lowBalance, onChange: change('lowBalance') })),
            h(Field, { label: '货币符号' }, h('input', { className: 'bal-input', value: draft.currencySymbol, onChange: change('currencySymbol') })),
            h(Field, { label: '超时（毫秒）' }, h('input', { className: 'bal-input', type: 'number', min: 1000, value: draft.timeoutMs, onChange: change('timeoutMs') })),
          ),
        ),
        h(
          'div',
          { className: 'bal-actions' },
          h('button', { className: 'bal-btn bal-btn-primary', type: 'submit', disabled: state.busy }, '保存并查询'),
          h('button', { className: 'bal-btn', type: 'button', disabled: testing, onClick: test }, testing ? '测试中…' : '测试连接（不保存）'),
          h('button', { className: 'bal-btn', type: 'button', onClick: clearKey }, '清除 Key'),
        ),
        state.files
          ? h('div', { className: 'bal-hint', style: { marginTop: 12 } }, '配置文件：' + state.files.config + ' · 凭证文件：' + state.files.secrets)
          : null,
      );
    }

    function UsagePanel(props) {
      var state = useStoreValue(props.store);
      var tabState = React.useState('overview');
      var tab = tabState[0];
      var setTab = tabState[1];
      var snapshot = state.snapshot;

      React.useEffect(function () {
        if (!state.toast) return undefined;
        var id = window.setTimeout(function () { props.store.clearToast(); }, 2600);
        return function () { window.clearTimeout(id); };
      }, [state.toast]);

      return h(
        'div',
        { className: 'bal-root' },
        h(
          'div',
          { className: 'bal-head' },
          h('span', { className: 'bal-title' }, LABEL),
          h('i', { className: 'bal-dot', 'data-state': statusOf(state) }),
          snapshot ? h('span', { className: 'bal-sub' }, snapshot.baseUrl + snapshot.path + ' · ' + clockText(state.queriedAt)) : h('span', { className: 'bal-sub' }, '尚未查询'),
          h('span', { className: 'bal-spacer' }),
          snapshot ? h('span', { className: 'bal-chip' }, '余额 ' + balanceText(snapshot)) : null,
          h('button', { className: 'bal-btn', type: 'button', disabled: state.busy, onClick: function () { props.store.query(); } }, state.busy ? '查询中…' : '刷新'),
        ),
        state.toast ? h('div', { className: 'bal-banner', 'data-tone': 'ok' }, state.toast) : null,
        state.error
          ? h(
              'div',
              { className: 'bal-banner', 'data-tone': 'error' },
              h('b', null, '查询失败（' + state.error.code + '）：' + state.error.message),
              state.error.hint || '',
            )
          : null,
        h(
          'div',
          { className: 'bal-tabs' },
          [['overview', '概览'], ['settings', '设置']].map(function (pair) {
            return h('button', { key: pair[0], type: 'button', className: 'bal-tab', 'data-active': String(tab === pair[0]), onClick: function () { setTab(pair[0]); } }, pair[1]);
          }),
        ),
        tab === 'settings'
          ? h(SettingsTab, { store: props.store, state: state })
          : !snapshot
            ? h('div', { className: 'bal-empty' }, state.phase === 'loading' ? '正在读取配置…' : '还没有数据：点「刷新」，或到「设置」填写 API Key。')
            : h(OverviewTab, { snapshot: snapshot }),
      );
    }

    // ------------------------------------------------------------------ apply

    var inject = ['slots', 'layout'];

    function apply(ctx) {
      var store = createStore();
      var openPanel = function () {
        var go = function () {
          var layout = ctx.get('layout');
          if (!layout || typeof layout.selectPanel !== 'function') return false;
          layout.selectPanel(PANEL_ID);
          return true;
        };
        try {
          go();
        } catch (error) {
          window.setTimeout(function () {
            try {
              go();
            } catch (ignored) {
              // still unregistered: the sidebar row itself works once mounted
            }
          }, 150);
        }
      };

      ctx.effect(function () { return installStyles(); }, 'beichen-balance: styles');
      ctx.effect(function () { return store.start(); }, 'beichen-balance: poller');

      ctx.effect(function () {
        return ctx.slots.inject('sidebar.footer.action', function () {
          return ctx.slots.register(
            {
              name: 'sidebar.footer.action',
              id: PANEL_ID,
              order: 40,
              label: LABEL,
              inject: function () { return { store: store, open: openPanel }; },
            },
            UsageChip,
          );
        });
      }, 'beichen-balance: sidebar balance chip');

      ctx.effect(function () {
        return ctx.slots.inject('main', function () {
          return ctx.slots.register(
            {
              name: 'main',
              key: PANEL_ID,
              locale: undefined,
              inject: function () { return { store: store }; },
            },
            UsagePanel,
          );
        });
      }, 'beichen-balance: main panel');
    }

    exports.name = 'beichen-balance-client';
    exports.inject = inject;
    exports.apply = apply;
    return module.exports;
  },
});
