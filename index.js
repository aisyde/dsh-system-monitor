import os from 'node:os'
import { readFile, statfs } from 'node:fs/promises'

export const METRICS_PATH = '/api/local-system-monitor/metrics'

export const inject = ['connection']

let previousCpu
let activeSample

function readCpuTimes() {
  const cpus = os.cpus()
  let idle = 0
  let total = 0
  for (const cpu of cpus) {
    const times = cpu.times
    idle += times.idle
    total += times.user + times.nice + times.sys + times.idle + times.irq
  }
  return { idle, total, cores: cpus.length }
}

async function readMemory() {
  const total = os.totalmem()
  let available = os.freemem()
  if (process.platform === 'linux') {
    try {
      const info = await readFile('/proc/meminfo', 'utf8')
      const totalMatch = info.match(/^MemTotal:\s+(\d+) kB$/m)
      const availableMatch = info.match(/^MemAvailable:\s+(\d+) kB$/m)
      if (totalMatch && availableMatch) {
        const procTotal = Number(totalMatch[1]) * 1024
        available = Number(availableMatch[1]) * 1024
        return { used: Math.max(0, procTotal - available), total: procTotal, free: available }
      }
    } catch {
      // Non-Linux-compatible procfs implementations fall back to Node's OS values.
    }
  }
  return { used: Math.max(0, total - available), total, free: available }
}

async function readStorage() {
  const root = process.platform === 'win32' ? `${process.env.SystemDrive || 'C:'}\\` : '/'
  const stats = await statfs(root)
  const blockSize = Number(stats.bsize)
  const total = Number(stats.blocks) * blockSize
  // Available blocks exclude the filesystem's reserved pool, so used + free stays equal to total.
  const free = Number(stats.bavail) * blockSize
  const used = Math.max(0, total - free)
  return { used, total, free, mount: root }
}

async function collect() {
  const currentCpu = readCpuTimes()
  let usedPercent
  if (previousCpu && currentCpu.total > previousCpu.total) {
    // Later samples average over the time since the previous refresh.
    const totalDelta = currentCpu.total - previousCpu.total
    const idleDelta = currentCpu.idle - previousCpu.idle
    usedPercent = (1 - idleDelta / totalDelta) * 100
  } else {
    // The first sample has no earlier refresh to compare with, so use the average since boot.
    usedPercent = currentCpu.total > 0 ? (1 - currentCpu.idle / currentCpu.total) * 100 : 0
  }
  usedPercent = Math.min(100, Math.max(0, usedPercent))
  previousCpu = currentCpu

  const [memory, storage] = await Promise.all([readMemory(), readStorage()])
  const used = Math.round(usedPercent * 10) / 10
  return {
    timestamp: Date.now(),
    cpu: {
      used,
      total: 100,
      free: Math.round((100 - used) * 10) / 10,
      cores: currentCpu.cores,
    },
    memory,
    storage,
  }
}

/** Return one coherent system sample; concurrent callers share the same read. */
export function collectMetrics() {
  if (!activeSample) {
    activeSample = collect().finally(() => { activeSample = undefined })
  }
  return activeSample
}

async function serveMetrics() {
  try {
    const metrics = await collectMetrics()
    return new Response(JSON.stringify(metrics), {
      status: 200,
      headers: {
        'content-type': 'application/json; charset=utf-8',
        'cache-control': 'no-store',
        'x-content-type-options': 'nosniff',
      },
    })
  } catch {
    return new Response(JSON.stringify({ error: 'metrics-unavailable' }), {
      status: 503,
      headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
    })
  }
}

/** Host half: expose authenticated, owner-only system samples through DSH Connection. */
export function apply(ctx) {
  ctx.effect(() => ctx.connection.fetch.register({
    path: METRICS_PATH,
    methods: ['GET'],
    requestBody: 'buffered',
    fetch: serveMetrics,
  }), 'local-system-monitor: metrics route')
}
