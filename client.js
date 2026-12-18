window.__ModuleLoader__.load({
  id: '@local/dsh-system-monitor',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useSyncExternalStore } = React
    const ID = '@local/dsh-system-monitor'
    const KIND = 'local-system-monitor'
    const NS = 'systemMonitor'
    const STORAGE_KEY = 'dsh.system-monitor.refresh-seconds'
    const INTERVALS = [1, 3, 5, 10, 30, 60, 120, 300]
    const MAX_SAMPLES = 40

    const zh = {
      title: '系统监控',
      description: '查看本机资源使用情况和最近趋势',
      refresh: '立即刷新',
      refreshing: '正在刷新…',
      interval: '刷新间隔',
      seconds: '{seconds} 秒',
      updated: '更新于 {time}',
      waiting: '正在读取本机数据…',
      failed: '数据读取失败',
      retry: '重试',
      memory: '内存',
      cpu: 'CPU',
      storage: '存储',
      used: '已用',
      total: '总量',
      free: '剩余',
      cores: '{count} 个逻辑核心',
      root: '根文件系统 {path}',
      trend: '{title}使用率趋势',
      samples: '最近 {count} 次采样',
      usage: '{title}使用率 {value}%',
      invalid: '服务返回了无效数据',
      automatic: '自动刷新',
    }
    const en = {
      title: 'System monitor',
      description: 'Local resource usage and recent trends',
      refresh: 'Refresh now',
      refreshing: 'Refreshing…',
      interval: 'Refresh interval',
      seconds: '{seconds} s',
      updated: 'Updated at {time}',
      waiting: 'Reading local metrics…',
      failed: 'Could not read metrics',
      retry: 'Retry',
      memory: 'Memory',
      cpu: 'CPU',
      storage: 'Storage',
      used: 'Used',
      total: 'Total',
      free: 'Available',
      cores: '{count} logical cores',
      root: 'Root filesystem {path}',
      trend: '{title} usage trend',
      samples: 'Last {count} samples',
      usage: '{title} usage {value}%',
      invalid: 'The server returned invalid data',
      automatic: 'Automatic refresh',
    }

    function MonitorArtwork({ size = 20, className }) {
      return h('svg', {
        width: size, height: size, viewBox: '0 0 24 24', fill: 'none', className,
        'aria-hidden': 'true',
      },
      h('rect', { x: 3, y: 4, width: 18, height: 14, rx: 2.5, stroke: 'currentColor', strokeWidth: 1.7 }),
      h('path', {
        d: 'M6 14l3-3 3 2 4-6 2 2', stroke: 'currentColor', strokeWidth: 1.7,
        strokeLinecap: 'round', strokeLinejoin: 'round',
      }),
      h('path', { d: 'M9 21h6M12 18v3', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round' }))
    }

    function MetricIcon({ type }) {
      const common = {
        width: 17, height: 17, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': 'true',
        stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round',
      }
      if (type === 'cpu') {
        return h('svg', common,
          h('rect', { x: 6, y: 6, width: 12, height: 12, rx: 2 }),
          h('rect', { x: 9, y: 9, width: 6, height: 6, rx: 1 }),
          h('path', { d: 'M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4' }))
      }
      if (type === 'storage') {
        return h('svg', common,
          h('ellipse', { cx: 12, cy: 5.5, rx: 8, ry: 3 }),
          h('path', { d: 'M4 5.5v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6M4 11.5v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6' }))
      }
      return h('svg', common,
        h('rect', { x: 3, y: 7, width: 18, height: 10, rx: 2 }),
        h('path', { d: 'M7 7V4h3v3M14 7V4h3v3M7 17v3h3v-3M14 17v3h3v-3M7 11h2M11 11h2M15 11h2' }))
    }

    function RefreshIcon({ spinning }) {
      return h('svg', {
        width: 16, height: 16, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': 'true',
        className: spinning ? 'sm-spin' : undefined,
      },
      h('path', {
        d: 'M20 6v5h-5M4 18v-5h5M6.1 8.2A7 7 0 0118.7 7L20 11M4 13l1.3 4a7 7 0 0012.6-1.2',
        stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round',
      }))
    }

    function formatBytes(value) {
      if (!Number.isFinite(value)) return '—'
      const units = ['B', 'KB', 'MB', 'GB', 'TB', 'PB']
      let amount = Math.max(0, value)
      let unit = 0
      while (amount >= 1024 && unit < units.length - 1) {
        amount /= 1024
        unit += 1
      }
      const digits = unit === 0 || amount >= 100 ? 0 : amount >= 10 ? 1 : 2
      return `${amount.toFixed(digits)} ${units[unit]}`
    }

    function formatValue(type, value) {
      return type === 'cpu' ? `${value.toFixed(1)}%` : formatBytes(value)
    }

    function percentage(metric) {
      if (!metric || !Number.isFinite(metric.total) || metric.total <= 0) return 0
      return Math.min(100, Math.max(0, metric.used / metric.total * 100))
    }

    function Gauge({ title, value }) {
      const radius = 25
      const circumference = 2 * Math.PI * radius
      const rounded = Math.round(value)
      return h('svg', {
        className: 'sm-gauge', viewBox: '0 0 64 64', role: 'img',
        'aria-label': `${title} ${rounded}%`,
      },
      h('circle', {
        cx: 32, cy: 32, r: radius, fill: 'none',
        stroke: 'var(--dsw-alias-border-l2)', strokeWidth: 6,
      }),
      h('circle', {
        cx: 32, cy: 32, r: radius, fill: 'none', stroke: 'var(--sm-accent)', strokeWidth: 6,
        strokeLinecap: 'round', strokeDasharray: circumference,
        strokeDashoffset: circumference * (1 - value / 100), transform: 'rotate(-90 32 32)',
        className: 'sm-gauge-progress',
      }),
      h('text', { x: 32, y: 34, textAnchor: 'middle', className: 'sm-gauge-number' }, `${rounded}%`))
    }

    function Trend({ title, values, t }) {
      let points = values.map((raw, index) => {
        const value = Math.min(100, Math.max(0, raw))
        const x = values.length === 1 ? 0 : index / (values.length - 1) * 240
        return { x, y: 38 - value / 100 * 32 }
      })
      if (points.length === 1) points = [points[0], { x: 240, y: points[0].y }]
      const line = points.map((point, index) => `${index === 0 ? 'M' : 'L'}${point.x.toFixed(2)},${point.y.toFixed(2)}`).join(' ')
      const area = points.length ? `${line} L240,42 L0,42 Z` : ''
      const last = points[points.length - 1]
      return h('div', { className: 'sm-trend' },
        h('div', { className: 'sm-trend-labels', 'aria-hidden': 'true' }, h('span', null, '100%'), h('span', null, '0')),
        h('svg', {
          viewBox: '0 0 240 44', className: 'sm-trend-chart', role: 'img',
          'aria-label': t('trend', { title }), preserveAspectRatio: 'none',
        },
        h('path', { d: 'M0 6H240M0 22H240M0 38H240', className: 'sm-grid', vectorEffect: 'non-scaling-stroke' }),
        area && h('path', { d: area, fill: 'var(--sm-accent)', opacity: 0.08 }),
        line && h('path', {
          d: line, fill: 'none', stroke: 'var(--sm-accent)', strokeWidth: 1.8,
          strokeLinecap: 'round', strokeLinejoin: 'round', vectorEffect: 'non-scaling-stroke',
        }),
        last && h('circle', { cx: last.x, cy: last.y, r: 2.4, fill: 'var(--sm-accent)' })))
    }

    function MetricCard({ type, title, metric, history, detail, t }) {
      const usedPercent = percentage(metric)
      const accent = usedPercent >= 95
        ? 'var(--dsw-alias-state-error-primary)'
        : usedPercent >= 85
          ? 'var(--dsw-alias-state-warn-primary)'
          : type === 'storage' ? 'var(--dsw-alias-state-success-primary)' : 'var(--dsw-alias-brand-primary)'
      const rows = [
        ['used', t('used'), metric.used],
        ['total', t('total'), metric.total],
        ['free', t('free'), metric.free],
      ]
      return h('section', { className: 'sm-card', style: { '--sm-accent': accent }, 'aria-label': title },
        h('header', { className: 'sm-card-header' },
          h('span', { className: 'sm-card-icon' }, h(MetricIcon, { type })),
          h('h3', null, title),
          h('span', { className: 'sm-card-detail', title: detail }, detail)),
        h('div', { className: 'sm-overview' },
          h(Gauge, { title, value: usedPercent }),
          h('dl', { className: 'sm-values' }, rows.flatMap(([key, label, value]) => [
            h('div', { className: 'sm-value-row', key },
              h('dt', null, label),
              h('dd', null, formatValue(type, value))),
          ]))),
        h(Trend, { title, values: history, t }))
    }

    function validMetric(metric) {
      return metric && ['used', 'total', 'free'].every(key => Number.isFinite(metric[key]) && metric[key] >= 0)
    }

    function loadInterval() {
      try {
        const stored = Number(localStorage.getItem(STORAGE_KEY))
        return INTERVALS.includes(stored) ? stored : 60
      } catch {
        return 60
      }
    }

    async function requestMetrics(signal) {
      const url = new URL('api/local-system-monitor/metrics', document.baseURI)
      const carrier = globalThis.__DSH_TRANSPORT__?.fetch
      const init = {
        method: 'GET', signal, credentials: 'include', cache: 'no-store',
        headers: { accept: 'application/json' },
      }
      const response = carrier ? await carrier(url, init) : await fetch(url, init)
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      const mediaType = response.headers.get('content-type') ?? ''
      if (!mediaType.includes('application/json')) throw new Error('Metrics endpoint did not return JSON')
      const value = await response.json()
      if (!value || !validMetric(value.cpu) || !validMetric(value.memory) || !validMetric(value.storage)) {
        throw new Error('Invalid metrics response')
      }
      return value
    }

    /**
     * One poller shared by the composer pill and the sidebar dashboard, so both
     * read the same sample and the Host is asked once per interval.
     */
    function createMetricsStore() {
      let state = {
        snapshot: null,
        history: [],
        pending: true,
        error: null,
        interval: loadInterval(),
      }
      const listeners = new Set()
      let timer
      let controller
      let started = false

      const emit = () => { for (const listener of listeners) listener() }
      const patch = (next) => {
        state = { ...state, ...next }
        emit()
      }

      const fetchNow = async (force = false) => {
        // A slow response must not be aborted and restarted by every tick at short intervals.
        if (!force && controller !== undefined) return
        controller?.abort()
        const current = new AbortController()
        controller = current
        patch({ pending: true })
        try {
          const value = await requestMetrics(current.signal)
          if (current.signal.aborted) return
          patch({
            snapshot: value,
            error: null,
            history: [...state.history, {
              timestamp: value.timestamp,
              cpu: percentage(value.cpu),
              memory: percentage(value.memory),
              storage: percentage(value.storage),
            }].slice(-MAX_SAMPLES),
          })
        } catch (reason) {
          if (current.signal.aborted) return
          patch({ error: reason instanceof Error ? reason.message : String(reason) })
        } finally {
          if (controller === current) {
            controller = undefined
            if (!current.signal.aborted) patch({ pending: false })
          }
        }
      }

      const schedule = () => {
        if (timer !== undefined) clearTimeout(timer)
        timer = setTimeout(() => {
          timer = undefined
          void fetchNow(false)
          schedule()
        }, state.interval * 1000)
      }

      const start = () => {
        if (started) return
        started = true
        // Defer the first emit out of React's subscription call.
        queueMicrotask(() => { if (started) void fetchNow(true) })
        schedule()
      }

      const stop = () => {
        if (!started) return
        started = false
        clearTimeout(timer)
        timer = undefined
        controller?.abort()
        controller = undefined
      }

      return {
        getSnapshot: () => state,
        subscribe(listener) {
          listeners.add(listener)
          start()
          return () => {
            listeners.delete(listener)
            if (listeners.size === 0) stop()
          }
        },
        refresh() { void fetchNow(true) },
        setInterval(value) {
          if (!INTERVALS.includes(value)) return
          patch({ interval: value })
          try { localStorage.setItem(STORAGE_KEY, String(value)) } catch { /* Storage may be disabled. */ }
          if (started) schedule()
        },
      }
    }

    const metricsStore = createMetricsStore()

    function useMetrics() {
      return useSyncExternalStore(metricsStore.subscribe, metricsStore.getSnapshot)
    }

    const styles = `
      .sm-root { box-sizing: border-box; width: 100%; min-width: 0; padding: 12px; color: var(--dsw-alias-label-primary); font: inherit; }
      .sm-root *, .sm-root *::before, .sm-root *::after { box-sizing: border-box; }
      .sm-heading { display: flex; align-items: center; gap: 9px; margin-bottom: 12px; }
      .sm-heading-mark { display: grid; place-items: center; width: 32px; height: 32px; flex: 0 0 auto; border-radius: 9px; color: var(--dsw-alias-brand-primary); background: var(--dsw-alias-bg-layer-2); }
      .sm-heading-copy { min-width: 0; flex: 1; }
      .sm-heading h2 { margin: 0; font-size: 15px; line-height: 20px; font-weight: 600; }
      .sm-heading p { margin: 1px 0 0; color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 15px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .sm-refresh { display: grid; place-items: center; width: 30px; height: 30px; flex: 0 0 auto; padding: 0; border: 1px solid var(--dsw-alias-border-l1); border-radius: 8px; color: var(--dsw-alias-label-secondary); background: var(--dsw-alias-bg-layer-1); cursor: pointer; }
      .sm-refresh:hover { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-layer-2); }
      .sm-refresh:disabled { cursor: default; opacity: .65; }
      .sm-refresh:focus-visible, .sm-select:focus-visible, .sm-retry:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }
      .sm-toolbar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px 8px; margin-bottom: 12px; padding: 8px 10px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 9px; background: var(--dsw-alias-bg-layer-1); }
      .sm-interval { display: flex; align-items: center; gap: 8px; color: var(--dsw-alias-label-secondary); font-size: 12px; }
      .sm-select { min-width: 76px; height: 26px; padding: 0 22px 0 8px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 6px; color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-layer-2); font: inherit; font-size: 12px; cursor: pointer; }
      .sm-auto { display: inline-flex; align-items: center; gap: 5px; color: var(--dsw-alias-label-secondary); font-size: 11px; white-space: nowrap; }
      .sm-status-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--dsw-alias-state-success-primary); }
      .sm-cards { display: grid; gap: 10px; }
      .sm-card { min-width: 0; padding: 11px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 11px; background: var(--dsw-alias-bg-layer-1); }
      .sm-card-header { display: flex; align-items: center; min-width: 0; gap: 7px; margin-bottom: 9px; }
      .sm-card-icon { display: grid; place-items: center; color: var(--sm-accent); }
      .sm-card-header h3 { margin: 0; font-size: 13px; line-height: 18px; font-weight: 600; }
      .sm-card-detail { min-width: 0; margin-left: auto; color: var(--dsw-alias-label-secondary); font-size: 10px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .sm-overview { display: grid; grid-template-columns: 70px minmax(0, 1fr); align-items: center; gap: 12px; }
      .sm-gauge { display: block; width: 68px; height: 68px; overflow: visible; }
      .sm-gauge-progress { transition: stroke-dashoffset .35s ease; }
      .sm-gauge-number { fill: var(--dsw-alias-label-primary); font-size: 13px; font-weight: 650; font-variant-numeric: tabular-nums; }
      .sm-values { min-width: 0; margin: 0; }
      .sm-value-row { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; min-height: 22px; }
      .sm-value-row dt { color: var(--dsw-alias-label-secondary); font-size: 11px; }
      .sm-value-row dd { min-width: 0; margin: 0; font-size: 12px; font-weight: 550; font-variant-numeric: tabular-nums; white-space: nowrap; }
      .sm-trend { position: relative; height: 46px; margin: 10px 0 0 18px; }
      .sm-trend-chart { display: block; width: 100%; height: 44px; overflow: visible; }
      .sm-grid { fill: none; stroke: var(--dsw-alias-border-l1); stroke-width: 1; stroke-dasharray: 3 4; }
      .sm-trend-labels { position: absolute; right: calc(100% + 4px); top: 1px; bottom: 5px; display: flex; flex-direction: column; justify-content: space-between; color: var(--dsw-alias-label-secondary); font-size: 8px; line-height: 1; }
      .sm-footer { display: flex; justify-content: space-between; gap: 8px; margin-top: 11px; color: var(--dsw-alias-label-secondary); font-size: 10px; line-height: 14px; }
      .sm-loading { display: flex; align-items: center; justify-content: center; gap: 8px; min-height: 180px; color: var(--dsw-alias-label-secondary); font-size: 12px; }
      .sm-error { display: flex; align-items: flex-start; gap: 8px; margin-bottom: 10px; padding: 9px 10px; border: 1px solid var(--dsw-alias-state-error-primary); border-radius: 8px; color: var(--dsw-alias-state-error-primary); background: var(--dsw-alias-bg-layer-1); font-size: 11px; line-height: 16px; }
      .sm-error-text { min-width: 0; flex: 1; overflow-wrap: anywhere; }
      .sm-retry { flex: 0 0 auto; padding: 1px 6px; border: 1px solid currentColor; border-radius: 5px; color: inherit; background: transparent; font: inherit; cursor: pointer; }
      .sm-spin { animation: sm-rotate .9s linear infinite; }
      @keyframes sm-rotate { to { transform: rotate(360deg); } }
      @media (prefers-reduced-motion: reduce) { .sm-spin { animation: none; } .sm-gauge-progress { transition: none; } }
    `

    return {
      inject: ['slots', 'locale', 'sidebarRightTabs', 'sidebarRight'],
      apply(ctx) {
        const t = ctx.locale.bind(NS)

        function MonitorBody() {
          const { interval, snapshot, history, pending, error } = useMetrics()

          const changeInterval = (event) => {
            metricsStore.setInterval(Number(event.target.value))
          }

          const updated = snapshot
            ? new Date(snapshot.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
            : null

          return h('div', { className: 'sm-root', 'data-system-monitor': 'true' },
            h('style', null, styles),
            h('header', { className: 'sm-heading' },
              h('span', { className: 'sm-heading-mark' }, h(MonitorArtwork, { size: 20 })),
              h('div', { className: 'sm-heading-copy' },
                h('h2', null, t('title')),
                h('p', null, t('description'))),
              h('button', {
                type: 'button', className: 'sm-refresh', onClick: () => { metricsStore.refresh() },
                disabled: pending, title: pending ? t('refreshing') : t('refresh'),
                'aria-label': pending ? t('refreshing') : t('refresh'),
              }, h(RefreshIcon, { spinning: pending }))),
            h('div', { className: 'sm-toolbar' },
              h('label', { className: 'sm-interval' },
                h('span', null, t('interval')),
                h('select', { className: 'sm-select', value: interval, onChange: changeInterval, 'aria-label': t('interval') },
                  INTERVALS.map(seconds => h('option', { key: seconds, value: seconds }, t('seconds', { seconds }))))),
              h('span', { className: 'sm-auto' }, h('span', { className: 'sm-status-dot' }), t('automatic'))),
            error && h('div', { className: 'sm-error', role: 'alert' },
              h('span', { className: 'sm-error-text' }, `${t('failed')}: ${error}`),
              h('button', { type: 'button', className: 'sm-retry', onClick: () => { metricsStore.refresh() } }, t('retry'))),
            !snapshot && pending
              ? h('div', { className: 'sm-loading', role: 'status' }, h(RefreshIcon, { spinning: true }), t('waiting'))
              : snapshot && h(React.Fragment, null,
                h('div', { className: 'sm-cards' },
                  h(MetricCard, {
                    type: 'cpu', title: t('cpu'), metric: snapshot.cpu,
                    history: history.map(item => item.cpu), detail: t('cores', { count: snapshot.cpu.cores || 0 }), t,
                  }),
                  h(MetricCard, {
                    type: 'memory', title: t('memory'), metric: snapshot.memory,
                    history: history.map(item => item.memory), detail: 'RAM', t,
                  }),
                  h(MetricCard, {
                    type: 'storage', title: t('storage'), metric: snapshot.storage,
                    history: history.map(item => item.storage), detail: t('root', { path: snapshot.storage.mount || '/' }), t,
                  })),
                h('footer', { className: 'sm-footer' },
                  h('span', null, updated ? t('updated', { time: updated }) : ''),
                  h('span', null, t('samples', { count: history.length })))))
        }

        const dockPillStyle = {
          display: 'inline-flex',
          alignItems: 'center',
          gap: 5,
          minWidth: 0,
          maxWidth: '100%',
          boxSizing: 'border-box',
          padding: '1px 8px',
          border: 'none',
          margin: 0,
          appearance: 'none',
          borderRadius: 'var(--dsw-radius-sm)',
          background: 'transparent',
          color: 'var(--dsw-alias-label-tertiary)',
          fontFamily: 'inherit',
          fontSize: 'calc(var(--dsh-content-font-size-secondary, 13px) - 1px)',
          lineHeight: 'calc(20px + var(--dsh-content-font-delta-secondary, 0px))',
          fontVariantNumeric: 'tabular-nums',
          whiteSpace: 'nowrap',
          cursor: 'pointer',
        }
        const dockLabelStyle = { minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' }

        // The composer dock is a single no-wrap flex row owned by the host. On a
        // narrow viewport, let it wrap and give this reading a full second row,
        // while the host's context meter (the only non-stat span) stays first.
        // The slot renderer wraps entries in a display:contents element, so the
        // pill is matched as a descendant rather than a direct dock child.
        const dockResponsiveStyles = `
          @media (max-width: 768px) {
            [data-composer-dock]:has([data-system-monitor="pill"]) { flex-wrap: wrap; column-gap: 4px; row-gap: 2px; }
            [data-composer-dock]:has([data-system-monitor="pill"]) > span:last-child:not([data-composer-stat]) { order: 2; }
            [data-composer-dock] [data-system-monitor="pill"] { order: 3; flex: 0 0 100%; justify-content: center; }
          }
        `

        /** Compact CPU/memory/storage percentages beside the composer's token readings. */
        function ResourcePill({ t, openPanel }) {
          const { snapshot, error } = useMetrics()
          const cpu = snapshot === null ? null : Math.round(percentage(snapshot.cpu))
          const memory = snapshot === null ? null : Math.round(percentage(snapshot.memory))
          const storage = snapshot === null ? null : Math.round(percentage(snapshot.storage))
          const reading = snapshot === null
            ? `${t('cpu')} — · ${t('memory')} — · ${t('storage')} —`
            : `${t('cpu')} ${cpu}% · ${t('memory')} ${memory}% · ${t('storage')} ${storage}%`
          const details = snapshot === null
            ? (error === null ? t('waiting') : `${t('failed')}: ${error}`)
            : [
                `${t('cpu')}: ${t('used')} ${snapshot.cpu.used.toFixed(1)}% · ${t('total')} 100% · ${t('free')} ${snapshot.cpu.free.toFixed(1)}%`,
                `${t('memory')}: ${t('used')} ${formatBytes(snapshot.memory.used)} · ${t('total')} ${formatBytes(snapshot.memory.total)} · ${t('free')} ${formatBytes(snapshot.memory.free)}`,
                `${t('storage')}: ${t('used')} ${formatBytes(snapshot.storage.used)} · ${t('total')} ${formatBytes(snapshot.storage.total)} · ${t('free')} ${formatBytes(snapshot.storage.free)}`,
              ].join('\n')
          return h(React.Fragment, null,
            h('style', null, dockResponsiveStyles),
            h('button', {
              type: 'button', style: dockPillStyle, title: details,
              'aria-label': details, onClick: openPanel,
              'data-composer-stat': 'system-resources', 'data-system-monitor': 'pill',
            },
            h(MonitorArtwork, { size: 14 }),
            h('span', { style: dockLabelStyle }, reading)))
        }

        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'local-system-monitor: dictionaries')
        ctx.effect(() => ctx.sidebarRightTabs.register({
          id: ID,
          kind: KIND,
          priority: 'extension',
          title: () => t('title'),
          guide: [{
            id: 'overview', order: 5, title: () => t('title'),
            description: () => t('description'), icon: MonitorArtwork,
          }],
        }), 'local-system-monitor: right-sidebar entry')
        ctx.effect(() => ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register(
          { name: 'sidebar.right.pane.tab', key: ID, locale: NS }, MonitorBody,
        )), 'local-system-monitor: dashboard')
        ctx.effect(() => ctx.slots.inject('conversation.composer.dock', () => ctx.slots.register({
          name: 'conversation.composer.dock', id: 'system-resources', order: 2, locale: NS,
          inject: () => ({ openPanel: () => ctx.sidebarRight.openTab(KIND) }),
        }, ResourcePill)), 'local-system-monitor: composer pill')
      },
    }
  },
})
