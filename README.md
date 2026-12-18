# DSH System Monitor / DSH 系统监控

一个轻量的 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)（DSH）插件：在右侧栏显示本机 CPU、内存和根文件系统存储的已用、总量、剩余及使用率趋势，并在输入框下方显示紧凑的三项百分比。

## 功能

- **右侧栏面板**：CPU / 内存 / 存储三张卡片，显示已用量、总量、剩余量。
- **环形进度**：每项资源的实时使用率。
- **趋势图**：最近 40 次采样曲线。
- **输入框状态行**：显示 `CPU 12% · 内存 50% · 存储 75%`，与 token 速度、缓存命中、上下文占比同一行；悬停查看完整数值，点击打开右侧栏面板。
- **移动端适配**：窄屏时资源百分比自动换到第二行，避免与原有统计重叠。
- **刷新间隔**：默认 60 秒，可选 1 / 3 / 5 / 10 / 30 / 60 / 120 / 300 秒，也可立即刷新。
- **共享轮询**：面板与输入框读数共用同一个采样器，不会重复请求。

## 数据来源

- CPU：`os.cpus()`；首次采样使用开机以来的平均占用率，之后按刷新间隔计算差值。
- 内存：Linux 优先读取 `/proc/meminfo` 的 `MemTotal` 与 `MemAvailable`，其他平台使用 `os.totalmem()` / `os.freemem()`。
- 存储：`statfs()` 统计根文件系统（Linux `/`，Windows 系统盘），不是所有挂载盘之和。
- 指标由 DSH Host 通过认证接口 `GET /api/local-system-monitor/metrics` 返回，仅在本机 Host 与浏览器之间传输。

## 安装

### 通过插件管理器

1. 将本目录放到本机任意位置。
2. 打开 DSH → 插件 → 添加插件，选择该目录；或让 Agent 执行 `plugin_manager install_bundle`，目标为该目录的绝对路径。
3. 如果插件在 DSH 升级前已被跳过，重启 DSH 后生效。

### 作为 profile 本地依赖

```json
{
  "dependencies": {
    "@local/dsh-system-monitor": "link:/path/to/dsh-system-monitor"
  },
  "dsh": {
    "profile": {
      "bundles": ["@local/dsh-system-monitor"]
    }
  }
}
```

## 使用

1. 打开右侧栏的指南/新建标签页，选择 **System monitor / 系统监控**。
2. 在面板顶部选择刷新间隔，或点击刷新按钮。
3. 输入框下方的资源读数会自动出现；点击可打开完整面板。

## 兼容性

- 不声明 `engines.dsh`，不限制 DSH 版本。
- 已在 DSH `0.3.0-alpha.1` 上通过 Host 指标接口冒烟测试。
- 无第三方运行时依赖，无需构建步骤。

## 目录结构

| 文件 | 作用 |
| --- | --- |
| `index.js` | Host 插件：注册认证指标接口，采集 CPU / 内存 / 存储 |
| `client.js` | 浏览器插件：右侧栏页签、输入框状态行、共享采样器与图表 |
| `cordis.patch.yml` | DSH 插件行声明 |
| `locale/zh.json` / `locale/en.json` | 插件标题与描述 |
| `icon.svg` | 插件图标 |

## License

MIT

---

# DSH System Monitor (English)

A lightweight DeepSeek Harness plugin that shows local CPU, memory, and root-filesystem storage usage in the right sidebar and a compact percentage reading in the composer stats row.

Features:

- Used / total / available values for CPU, memory, and storage, with ring gauges and a 40-sample trend chart.
- Composer pill `CPU 12% · Memory 50% · Storage 75%`, beside token speed, cache hit, and context usage; hover for exact values, click to open the dashboard.
- Mobile two-line layout: the resource reading moves to its own second line.
- Configurable refresh interval (1/3/5/10/30/60/120/300 seconds), default 60 seconds, plus manual refresh.
- One shared poller for the panel and the composer pill.

The metrics endpoint is authenticated by DSH Connection and stays between the local Host and the browser. Storage covers the root filesystem only.

Install by adding this directory as a local DSH plugin bundle, then restart DSH if it was skipped during an upgrade. Open the right-sidebar guide and choose **System monitor**.
