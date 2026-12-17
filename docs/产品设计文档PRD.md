# PRD v4.1：frontendengineer（前端工程师）—— Penpot 设计转代码插件
**版本**：v4.2 | **日期**：2026-12-17 | **形态**：Penpot 插件(壳) + 嵌入式 Onlook Desktop（`main` 视觉布局）编辑器 + `frontendengineer-core` npm 编译器库(核) + `frontendengineer` CLI(工作区 / 本机守护进程 / MCP) + 可选本机 API
**开发模式**：全 AI 开发，不含人工排期。需求以可机器验证的验收标准表述。本文是唯一规格。
---
## 0. 文档约定
- 「必须 / 禁止」为阻断性需求，验收失败即打回。「应该 / 建议」为非阻断。
- **时延**用 P95，样本为重复运行同一固定夹具。「比率、准确率、召回率、通过率」用固定样本集上的 `命中数 / 总数`，禁止用 P95 丢掉最差 5% 的文件。
- 阈值放在 `fixtures/profile.default.json`。验收始终加载这份剖面。用户改自己的配置不改变验收结果，也不要求发版。
- 生成器输入先做规范化投影：键名排序，去掉 `author`、`updatedBy`、`updatedAt`、`roundTripCount`。同一 IR + 同一剖面 + 同一适配器，输出逐字节相同。
- **v4.0 相对 v3.0**：① 仲裁、预分类、槽位、识别、override、边界条件并入正文；② 写明插件与 CLI 的本机 WebSocket；③ 导出前执行写盘策略，手改默认跳过；④ IR 覆盖文本、组件实例、变体与外置资源；⑤ 指标拆开口径；⑥ 自检改为审计，视觉分不阻挡落盘；⑦ 代码只出 React 19 + Tailwind v4，组件库与图标库人工切换，默认 Radix UI 与 Lucide；⑧ 按三刀交付。
- **v4.1**：曾对齐 Onlook 浏览器 `v1-final`；**已作废**，由 v4.2 取代。
- **v4.2 相对 v4.1（编辑器换轨到 Desktop）**：嵌入编辑器**视觉对齐** [onlook-dev/onlook](https://github.com/onlook-dev/onlook) **`main`**（`apps/studio` 桌面布局：顶栏、左轨 Files/Artifacts/Code/Help、画布、底栏工具、右侧 Project Chat），宿主仍是 Penpot 插件内浏览器 SPA。预览用本地 Sucrase + import map + Tailwind JIT，写盘走 CLI。不打包 Electron；不自建云沙箱；Chat 的 agent 后端为 stub。旧 Webflow 风格编辑主壳与 v1-final 对齐壳已移除。
---
## 0.1 嵌入编辑器（v4.2 · Desktop）
**来源**：从 Onlook `main`（commit `0c2c8fa4722daaaf94b5a889d73c31d179ef8f09`）复制桌面 renderer 参考切片（rail / canvas toolbar / topbar / theme / i18n / chat chips）到 `packages/editor/vendor/studio`，Apache-2.0。运行时在 `packages/editor/src/desktop/`。清单见 `packages/editor/VENDORED.md`。

**产品目标**：打开插件后的头几分钟走完三段——在 Penpot 看懂该标什么、看见一次转换变成了什么、在编辑器改一个已标注组件并写回。

**主界面（对齐桌面 + Chat 元素上下文）**：
- 顶栏：项目 / 分支示意、Design|Preview、**中|EN**、Chat 开关、撤销重做。
- 左轨：Files（设计对象 + 页面）、Artifacts、Code（CodeMirror）、Help。
- 画布：平移缩放；Frame（本地预览 iframe）；Text / Image / Artifact 对象可拖入或绘制并移动。
- 底栏：Select / Pan / New Browser / Text / Image / Artifact；「本地预览就绪」状态灯（不启 Electron 子进程）。
- **右侧 Project Chat**：在 Frame 内点选带 `data-fe-id` 的渲染元素 → `ElementEvidence` 作为 prompt 上下文芯片（ElementChips）；内联气泡与面板共享 chips；Shift 多选；Escape 清除。Agent/Claude 未接时为本地 stub（回显上下文）。

**人物与主界面**：
- 设计师：质量报告、props 检查器、「去标注」；覆盖手改与删除孤儿需二次确认。
- 工程师：新鲜度、变更集、「以设计为准 / 以代码为准」；同样二次确认。
- 状态文案只用信息 / 警告 / 阻断三级；壳文案走中英字典。

**空状态**：无标注→「先标注一个组件」+ 打开示例；注册表空→「登记第一个组件」；CLI 未连→说明本机监听并显示未保存条数。

**转换后默认主视图**：分级质量报告（可忽略 / 建议标注 / 阻断），每项可「去标注」，并显示建议条数收敛。

**新鲜度徽章**（每契约文件）：已同步、设计已变、代码已变（仅契约外手改）、待裁决、孤儿、组件库过期。

**变更集**：会话结束前展示 diff 与建议提交说明；用户确认后执行或复制命令；禁止自动提交。

**预览**：Sucrase 转译 TSX；import map 指向预打包 react 与已登记组件；相对 import 递归；未登记 npm 包标灰并指出失败行；位图/SVG 小于 32KB 内联否则 `public/`；加载设计 web 字体，缺失用声明替代栈；iframe `sandbox` + 握手 token。保真范围不含路由、数据请求、未登记包。hover / 深色变体仅代码侧。

**同步协议**：`origin` 回声抑制；后写者胜；Penpot 多客户端用服务端时间；提交粒度（失焦/面板完成/松手）；生成器只拥有契约区域；代码面板改契约字段走「按代码更新设计」；断线队列 sessionStorage，重连用户确认；审计 `.frontendengineer/audits/sync.jsonl` 不入库且超过 5MB 轮转。详见 `docs/editor/sync-protocol.md`。

**标注**：存在主组件 `pluginData`（`schemaVersion`）；实例与 `.map()` 只读；槽位名 `slot:<名称>`；`annotations.json` 备份/恢复；Registry 版本漂移标组件库过期（话术是迁移，不是「值不合法」）。

**触发**：Penpot 变更（当前无形状订阅则拉取）、标注升格（只再生受影响契约区域）、手动再生、CLI 回执；300ms 去抖。见 `docs/editor/trigger-matrix.md`。

**首次旅程**：十条路径见 `docs/editor/golden-path.md`；示例包 `fixtures/sample-kit/`。

**性能**：首帧可交互小于 3 秒；改类名到重绘小于 200 毫秒；单文件 500 节点不整页重载。见 `docs/editor/perf-budget.md`。

**产品度量**（本机 `.frontendengineer/metrics.json`，默认不上报）：首次写回完成率、标注覆盖率、损失收敛率、往返零 diff 率、周活跃编辑次数。

**明确不做**：GrapesJS；打包 Electron / agent-host（Chat 仅 stub，不连 Claude/Codex）；云沙箱；合并三套撤销栈；未标注节点自由建站；Webflow 风格编辑主壳；Onlook 浏览器 `v1` 对齐壳。
---
## 1. 产品定位与哲学
**一句话**：把 Penpot 设计稿转成结构正确、可维护、响应式的 React 19 + Tailwind v4 代码。组件库和图标库由人在项目里切换，默认 Radix UI 与 Lucide。显式布局直接转译；自由画布上的聚类推断必须可确认、可撤销。组件级抽象经 MCP 交给用户已有的 AI 编码代理。
**三条哲学(不得违背)**：
1. **约定优先于推断**。显式属性能够判定的事项，禁止用几何启发式覆盖。
2. **人工确认廉价**。确认按类别批量完成；自动应用的结果可单次撤销；确认写入注册表后不再询问。
3. **永不静默覆盖**。转换、同步、导出、切换组件库，都不得在没有明确选择的情况下改写或删除用户已有文件。
**非目标**：不承诺像素级一致，损失写入审计。不做通用代码编辑器，插件内代码视图只读。不内置 LLM，不在插件依赖中加入 LLM SDK。不绕开 CSS Box Model（禁止 `foreignObject` 直通、禁止把官方 HTML 字符串塞进 React）。不根据画布检测结果改写 `uiLibrary` 或 `iconLibrary`。不用视觉相似度决定代码能否落盘。
---
## 2. 用户与指标
| 角色 | 诉求 |
|---|---|
| P0 设计师 | 不手写组件；用批量确认和槽位选择导出可预览页面 |
| P1 设计系统负责人 | 自己指定组件库与图标库；画布用了别的库时得到提示 |
| P2 工程使用者 | 得到可合并的 React 19 + Tailwind v4；手改不会被静默覆盖 |

产品名是 frontendengineer。角色表不使用「前端工程师」这个词。

| 指标 | 口径 | 第一刀 | 成熟期 |
|---|---|---|---|
| L1 属性命中率 | 样本集中 (节点, 属性) 与 §7.3 映射一致的比例 | ≥99% | 100% |
| 规则导出时延 | ≤500 形状，P95，不含视觉自检 | ≤10s | ≤5s |
| 生成器幂等 | 同一输入连续两次，逐字节相同 | 100% | 100% |
| 手改保留 | `sourceOfTruth=code` 或工作区已发散的文件，再导出后字节不变 | 100% | 100% |
| 生成物 lint | 第一刀样本集上 ESLint + typescript-eslint + jsx-a11y 通过的文件比例 | ≥95% | ≥98% |
| 到达点击数 | 从插件首页到导出、到审计、到设置，脚本化路径的点击数 | 导出 ≤1 | 三项均 ≤2 |
| L2 一次通过率 | 第二刀样本集上，推断结果被确认队列接受的节点比例 | 不做 | ≥80%，成熟 ≥92% |
| 通道成功率 | 模拟 MCP 客户端 list→read→resolve，路径合法且指纹一致 | 不做 | ≥99% |
| 产物接受率 | 固定任务样本上，结构门禁通过的比例 | 只记入审计，不设门禁 | 同左 |
| 库提示 | 第三刀样本集，信号级准确率 / 错库召回 / 误报 | 不做 | ≥95% / ≥90% / ≤5% |

点击口径：一批类别确认算 1 次点击。一个节点至多进入一次确认。脚本任务「100 个节点完成导出」的点击预算：第二刀 ≤15，成熟期 ≤8。
---
## 3. 交付切片
规格一次写全。实现按刀验收，后一刀不得破坏前一刀的夹具。

| 刀 | 纳入 | 明确不做 |
|---|---|---|
| 第一刀 | IR；adapter；L0 已有绑定、L1 Flex/Grid、L4 显式装饰；自由画布按显式 rect 做 absolute 并记 `inference-deferred`；本机守护进程；写盘策略；只读预览；审计 JSON；注释协议；React 19 + Tailwind v4 一种输出；离线 zip | 聚类推断的自动应用、确认队列、槽位、识别建议、override diff、MCP、HTTP API、库检测、SSIM、插件内编辑代码 |
| 第二刀 | §5.2 置信函数与确认队列；预分类；槽位与 G8 三选一；识别引擎；override 与事实源面板 | 用模型输出质量做发布门禁 |
| 第三刀 | stdio MCP；任务文件；resolve 的指纹校验与路径白名单；库检测与人工确认后的图标替换；反向通道；SSIM 写入审计 | 默认开启 HTTP；未经确认的换库；视觉分不达标就拒绝落盘 |

实现条目、本刀不做边界与「怎样算做完」见 [开发计划.md](./开发计划.md)（编号 `P1-01` 起，与本文 §23 验收一一对应）。计划与本文冲突时，先改本文，再改开发计划。

---
## 4. 总体架构
```
Penpot 插件
  plugin.ts(≤300 行) + adapter：形状树 → IR，Penpot API 只出现在这里
  UI：模拟器(看) / 只读代码·确认·绑定(改决策) / 调试器(查)
        │  ws://127.0.0.1:<port>/v1   首帧 hello 携带令牌
frontendengineer CLI watch
  唯一写盘方：写盘策略、registry、pending、audits
  第三刀附加：stdio MCP、可选本机 HTTP
        │  只消费 IR
frontendengineer-core
  预分类 → 仲裁 → 绑定 → React+Tailwind 生成 → 源映射
        │
用户的 AI 编码代理(第三刀，MCP 客户端)
```
**硬性约束**：
- A-C1：`frontendengineer-core` 零处 `@penpot/*` import。CI 失败即构建失败。
- A-C2：Penpot API 只允许出现在 adapter。CI 用 AST 检查。
- A-C3：守护进程、MCP、HTTP 都不可用时，规则管线仍能在插件内跑完，并提供 zip 导出。
- A-C4：插件依赖与源码中禁止 LLM SDK，禁止插件发起 LLM 网络调用。
- A-C5：插件禁止直接写用户源码目录。落盘只由 CLI 执行。守护进程只监听 `127.0.0.1`。
### 4.1 插件与 CLI 的通道
`frontendengineer watch` 只绑定 `127.0.0.1`，端口优先用配置 `daemon.port`，`0` 表示由系统分配。启动后写 `.frontendengineer/daemon.json`（权限 `0600`，`init` 把它放进 `.gitignore`）：
```json
{ "protocol": 1, "port": 17321, "token": "<64 hex>", "pid": 0 }
```
权限不是 `0600` 时进程拒绝启动。令牌不写入可提交的 config。
连接是 WebSocket `ws://127.0.0.1:<port>/v1`。首帧必须是 `{ "type":"hello", "protocol":1, "token":"…", "client":"plugin" }`。令牌错误关闭码 `4401`，协议版本不是 1 关闭码 `4409`，插件显示「需要升级 CLI」，规则管线仍可用。之后的帧为 `{ "v":1, "id":"…", "type":"…", "payload":{} }`。
帧类型：`ping` / `pong`、`registry.get`、`registry.changed`(服务端推送)、`export.run`、`export.decision`、`task.updated`(第三刀)。
配对：向导展示 `npx frontendengineer watch`，用户粘贴令牌。Chromium 在已授权目录里直接读 `daemon.json`，第二次打开零粘贴。远程机器上的 CLI 由用户自己做 SSH 本地转发，插件仍然只连 `127.0.0.1`。CLI 不监听公网地址。
断线：插件用内存中的上一份 registry 继续预览与生成；导出改为下载 zip。重连后 CLI 补推 `registry.changed`。
---
## 5. 核心流程
### F-A 转换与导出
打开插件 → 读 `frontendengineer.config.json`。已配对则拉取 registry。未配对走 §10 的三步向导。
扫描当前页 → adapter 产出 IR → 仲裁。
- 第一刀：L0 / L1 / L4 按规则输出。其余父级用子节点显式 `rect` 生成 absolute，审计码 `inference-deferred`。
- 第二刀起：L2 置信 ≥0.85 自动应用并标记「自动」，可单键撤销；0.50–0.85 进确认队列；<0.50 记 L3，输出仍是 absolute + 审计码 `low-confidence-absolute`。官方 `generateMarkup` 只放进审计作对照，禁止进入生成文件。
导出请求发给 CLI。CLI 生成规范化结果，再执行 §12.2 写盘策略，并写 `.frontendengineer/audits/<id>.json`。
失败：形状树读取失败则保留上一份 IR 并提示重试。registry 损坏条目隔离，其余继续。用户取消则保留草稿，下次打开提示恢复。
### F-B 槽位挂载(第二刀)
1. 选中重叠组 → 三选一：轮播 / 错误堆叠 / 保留原样。
2. 选「轮播」则匹配内置槽位套件的 Carousel。图片按内容哈希挂到槽位，列出确认（可调序、移除、替换）。
3. 确认写入 `slotBindings`。
4. 导出把 `slot:*` 子节点序列化成 props，例如 `images`，输出真实组件。
挂载样本集上槽位内容与画布资源一致率 100%。从选中到确认 ≤4 次点击。未做三选一之前，禁止输出 Carousel。
### F-C override 与事实源(第二刀)
绑定时写快照哈希树。`selectionchange` 后 300ms，只哈希当前选中节点及其子孙。导出前对涉及文件做全量比对，放在 Worker，不占用上面的 300ms 路径。
契约内(槽位内容、`editableProps`)静默映射为 props。契约外(锁定区、结构增删、位置移动 >4px)显示「N 处越界」；diff 按路径排序，逐条 `属性: 旧值 → 新值`，每条选择「以设计为准」或「以代码为准」，写入 `sourceOfTruth`。500 个选中子孙内，面板出结果 ≤500ms。
撤回 = 按主组件重建该实例，操作前二次确认。`roundTripCount > 2` 时提示锁定一侧。`roundTripCount` 不进入生成器输入。
### F-D 组件任务(第三刀)
框选或「注册选中项」(≤3 次点击) → 写 `.frontendengineer/pending/<id>.json`。文件含 IR 投影、置信、三区建议、`@frontendengineer` 注释、资源 id。不含图片字节。规范化 JSON >64KB 则失败码 `task-too-large`，禁止压缩图片来硬塞。
AI 代理经 MCP：`list_pending_tasks` → `read_task` → 把代码写到 aliases 内 → `resolve_task`。CLI 校验通过后写 registry，推送插件。从 resolve 被接受，到徽标出现，P95 ≤2s，不含模型时间。
失败：默认 7 天未处理则提示回收。`codePath` 不在 aliases 内则拒绝。同一组件已有未完成任务则提示复用。指纹与当前画布不一致则 `canvas-drift`，不写绑定。
### F-E 库检测(第三刀)
打开文件或切页时，Worker 按每批 ≤200 个形状扫描。对照的是 config 里人工选定的库，结果分三档：一致则静默；像别的库则警告；选中项在代码侧没有组件则列入「无对应」清单，供 F-D 使用。检测不写 `uiLibrary`。
### F-F 反向通道(第三刀)
描述写入任务文件，由用户的 AI 代理生成组件。插件只在沙箱里渲染已经落盘的代码，再把 DOM 逐形状建回 Penpot。注册 Main Component 之前必须有一次人工确认。
### F-G 识别(第二刀)
四级信号取 max。≥0.9 强建议，0.6–0.9 疑似，<0.6 不显示。确认一次后写成 L0，`confidence=1`，`source:"user"`。
### F-H 同步
CLI 发现 registry 或已绑定源码变化后推送，插件 ≤2s 内更新。需要裁决时打开 §12.2 的面板。守护进程崩溃只影响同步与任务，插件预览与 zip 导出仍在。
---
## 6. 界面
主界面用顶栏 Tab 切换 **预览 | 编辑**（交互参考微信开发者工具 / Webstudio）：同一设备框；「预览」为干净渲染（无描边、无箱标签）；「编辑」为可视化箱式调整 + 侧栏 **大纲 | 组件**。预览 DOM 带 `data-fe-file` / `data-fe-line`；编辑态 Alt+点击或「在编辑器中打开」用 `vscode://file/…:line` 跳转 IDE（Locator / click-to-component 同思路）。**禁止**插件内 Monaco / 可写代码缓冲区（A-C5）；落地代码只在用户 IDE 中改。
**组件库**：项目默认 `uiLibrary` 保留；节点可设 `libraryOverride`（须已登记适配器）。画布检测只提示，禁止写回默认库。任意 `npm i` 的 UI 包不能自动成为生成器；成熟期可导入「适配器包」（manifest + 打印规则），自研目录经 aliases / MCP 接入。
第一刀：导出、预览|编辑 Tab、大纲/组件侧栏、源码跳转、箱式同步、审计提示、三步向导。第二刀：确认队列、槽位、Diff、叠加对照。第三刀：任务与库一致性（浮层 / 抽屉）。
```
┌────────────────────────────────┬──────────────┐
│ [预览|编辑] 视口 · 连接 · 同步 · 导出        │
├────────────────────────────────┼──────────────┤
│ 设备框舞台                       │ [大纲|组件]  │
│ 预览：干净 HTML                  │ 大纲=箱树    │
│ 编辑：可选中箱 / Alt→IDE         │ 组件=绑定/库 │
│                                  │ 覆盖+布局+打开│
└────────────────────────────────┴──────────────┘
```
**每人必须感知**：设计师看当前设备与箱体选中态、与画布是否已同步、未确认项；工程使用者看导出与连接状态；双方同一时间只突出「已连接 / 断线可 zip / 正在导出」之一。
壳层尺寸只用 `rem` / `em` / 百分比（设备视口宽度是命名常量，不是壳层样式）：顶栏 `2.5rem`；箱式面板宽 `16rem`；字号 `0.75rem` / `0.875rem`；圆角 `0.375rem`；徽标 `0.5rem`。对比度 ≥4.5:1。布局可记忆。跟随 Penpot 明暗。
固定视口（命名常量）：手机 `375` / `390` / `414`，平板与桌面 `640` / `1024` / `1280` / `1440`。缩放 50–400% 步进 25%。导出在顶栏右侧，是首页唯一主按钮。
| 交互 | 规格 |
|---|---|
| 选中箱体与高亮 | ≤100ms；同步写回 Penpot ≤300ms |
| 确认队列 | 单条 1 次点击；批内全选 ≤2 次（叠在预览上） |
| 叠加对照 | 设计稿 50% 透明，差异描边，1 次点击开关 |
| 徽标 | `0.5rem` 圆点，悬停 300ms 出说明 |
| 快捷键 | 导出 `Cmd/Ctrl+Enter`；命令面板 `Cmd/Ctrl+K`；可重配 |
| 空态与长任务 | 预览必有空态；首帧反馈 ≤100ms；>3s 显示进度与可取消 |
| 确认疲劳 | 连续 10 批全通过→可关的自动应用；面板写明「本次自动 N 项」 |
同屏主操作 ≤3 个。术语首现配 1 句人话。键盘可达，焦点可见。撤销历史最多 20 步。批量操作有进度并可取消。
---
## 7. FR-1 五级仲裁
| 层 | 触发 | 输出 | 刀 |
|---|---|---|---|
| L0 | registry 命中(人工、识别确认、任务回写) | 组件 + props。任务回写 `source:"mcp-task"`，`confidence=1` | 绑定本身第一刀；识别与任务在后续刀 |
| L1 | IR 中 layout 已是 flex 或 grid | §7.3 逐属性转译 | 第一刀 |
| L2 | 自由画布，置信 ≥0.50 | flex 或 absolute 提案 + 确认或自动应用 | 第二刀 |
| L3 | 置信 <0.50，或第一刀尚未启用推断 | 显式 rect 的 absolute + 审计。官方 markup 只进审计 | 第一刀即有 absolute；置信分档第二刀 |
| L4 | 显式布尔、遮罩，或旋转与布尔/遮罩同时存在 | SVG 或位图，不拆成 div | 第一刀 |
### 7.1 显式优先
预分类与仲裁先读 `rotation`、`boolOp`、`mask`、渐变结构、`hidden`、`locked`、`stroke`、文本 runs、组件实例与变体。这些字段有值时，禁止再靠对齐或间距改判。
人工升降级写入 registry 的 `level`。下次转换读 registry，不再询问。
### 7.2 置信函数(第二刀)
只对「没有 L0、不是 L1、不是 L4」的父级计算。常数来自默认剖面：对齐容差 2px，等距方差 4px²，放宽方差 16px²，交叠比 0.15，自动应用 0.85，进队列 0.50。
对同一父级的直接子节点：
- `maxOverlap` = 两两交集面积 / 较小者面积 的最大值。
- `aligned` = 交叉轴起点都落在中位数 ±2px 内。主轴取子节点间距方差更小的那一轴；两轴都失败则不视为 flex。
- `gapVar` = 主轴相邻间距(px)的方差。
判定顺序：
1. `maxOverlap > 0.15`：提案 `absolute`。`c = 0.55 + 0.45 * min(1, (maxOverlap - 0.15) / 0.35)`。15% 时 c=0.55，50% 时 c=1。
2. 否则 `aligned` 且 `gapVar ≤ 4`：提案 `flex`，gap 取中位数，c=0.95。
3. 否则 `aligned` 且 `gapVar ≤ 16`：提案 `flex`，c=0.70。
4. 否则 `aligned`：提案 `flex`，c=0.45。
5. 否则：提案 `absolute`，c=0.35。
`c ≥ 0.85` 自动应用；`0.50 ≤ c < 0.85` 进队列；`c < 0.50` 为 L3。交叠规则优先于 flex 规则。
聚类用的 ±2px 只决定「像不像一排」。写成 Tailwind 时另用 ≤1px 去吸附间距刻度。两步分开记在审计里，避免先被看成 gap、又被记成刻度外却没有说明。
### 7.3 L1 属性映射
adapter 把 Penpot 字段收成下面的 IR，core 只读 IR。命中率的分母就是这张表里的属性。

| IR | 条件 | Tailwind v4 |
|---|---|---|
| `layout.type=flex` + `direction` | row / column 及 reverse | `flex flex-row`、`flex-col`、`flex-row-reverse`、`flex-col-reverse` |
| `gap.row` / `gap.column` | 与间距刻度差 ≤1px | `gap-*` 或 `gap-x-*` / `gap-y-*`；否则 `gap-[Npx]` 并记刻度外 |
| `alignItems` / `justifyContent` / `alignContent` | start、center、end、stretch、space-* | `items-*`、`justify-*`、`content-*` |
| `padding` | 四边；差 ≤1px 吸附 | `p-*` / `px` / `py` / `pt` 等；否则任意值并记刻度外 |
| `wrap` | true | `flex-wrap` |
| `layout.type=grid` + tracks | px、fr、auto、% | `grid` + `grid-cols-[…]` / `grid-rows-[…]`；等分 fr 可用 `grid-cols-N` |
| `sizing width/height mode=fix` | 数值 | `w-[Npx]` / `h-[Npx]`，≤1px 可吸附间距或尺寸刻度 |
| `mode=hug` | | `w-fit` / `h-fit` |
| `mode=fill` 且父级是 row | | `flex-1 min-w-0` |
| `mode=fill` 且父级是 column | | `flex-1 min-h-0` |
| `mode=fill` 且父级是 grid | | `w-full` / `h-full` |
| `min*` / `max*` | 有值才输出 | `min-w-*`、`max-w-*`、`min-h-*`、`max-h-*` |
| `layout.type=absolute` 或子级 absolute | 相对父内容框的 top/left | `absolute` + `top-[Npx]` + `left-[Npx]` |
| `constraints` | left / right / center / scale，纵向同理 | left+right 或 top+bottom 用 `inset-x-0` / `left`+`right` 加宽度拉伸；居中用 `left-1/2 -translate-x-1/2`（纵向同理） |
| 颜色填充 | 有 token | 背景或文字用 `var(--…)`，禁止十六进制、rgb、hsl 字面量 |
| 纯色无 token | | 生成到 `@theme` 的新变量再引用，仍然禁止字面量 |
| 渐变 | 显式色标 | `bg-[linear-gradient(…)]`，色标走变量 |
| 圆角、描边、不透明度 | 显式值 | `rounded-*`、`border`、`opacity-*`；对不齐刻度则任意值 + 审计 |
| 文本 | 见 §8 与 IR `text` | `text-*`、`font-*`、`leading-*`、`text-left/center/right/justify` |
| 隐藏 | `hidden=true` 或透明度 0 | 不输出可见节点；registry 保留 |

网格单元格的行距、列距用 IR 的 `grid.cells`，禁止靠子节点坐标反推单元格。
---
## 8. FR-2 预分类(第二刀；显式分支第一刀就生效)
按顺序命中，命中即停：

| 顺序 | 信号 | 分类 | 输出 |
|---|---|---|---|
| 1 | 槽位注册命中 | 结构化组件 | 组件 + 槽位 props |
| 2 | 库组件名编辑距离 ≤2 | 库组件 | L0 建议，不自动绑定 |
| 3 | 边长 ∈{16,20,24,32}±2px，且单色，且矢量哈希命中 | 图标 | `<Icon name=…/>`，库为当前 `iconLibrary` |
| 4 | 名称或结构含 btn / input / switch | HTML 语义 | 原生标签 + 可访问名 |
| 5 | 大面积位图填充，且名称含 img / photo | 照片 | `<img>` + 资源 URL |
| 6 | 显式布尔、遮罩、异形 | 装饰 | L4 SVG |
| 7 | 都不命中 | 保留 | 内联 SVG 或独立资源 |

- 批量确认的文案按类别给出，例如「N 个疑似图标：全部转换 / 挑出例外」。
- 矢量哈希低于剖面阈值时禁止自动替换，只给建议。
- 结果写入 `classification`。同一指纹不再询问。
- 图标索引同时含 Lucide 与 Remix。两库都命中时采用 `iconLibrary` 指向的那个名字。另一库的命中只进入 FR-13 的提示。
- 默认 Penpot 名（`Rectangle`、`Ellipse`、`Frame`、`Group`、`Path`、`Image` 加可选数字）不得当作可访问名称或图标名。
---
## 9. FR-3 槽位(第二刀)
| 区 | 画布 | 导出 |
|---|---|---|
| 槽位区，子容器名前缀 `slot:` | 可换内容 | 序列化为 props |
| 可编辑参数区，白名单 `editableProps` | 可改 | 映射为 props |
| 锁定区 | 保护提示 | 任何改动都是契约外偏离 |

注册对象字段：`componentId`、`codeTarget`、`slots[{name, childPrefix, accepts, min, max}]`、`editableProps`、`lockedPaths`。
从实例子树读取槽位内容。换图后再次导出即反映新资源，不再单独做一次「应用」。
Penpot 若缺少 `createInstance`，分发走 Assets 导入引导，首次 ≤3 步。AI 只能给出消歧建议，禁止直接改画布结构。
首发 5 个内置槽位套件：

| 组件 | 槽位 | 可编辑参数 | 原语 |
|---|---|---|---|
| Carousel | `images` | 无 Radix 对应项；`loop` 布尔 | 套件自身组件 |
| Card Grid | `items` | `columns` | 套件自身布局 |
| Tab Bar | 每个 tab 的内容 | `orientation`、`defaultValue` | `@radix-ui/react-tabs` |
| Media Hero | `media`、`heading` | 无 | 套件自身组件 |
| Form Field | 无子槽，值来自属性 | `required`、`disabled`、`label` | `@radix-ui/react-label` + 原生 input |

`uiLibrary=none` 时，Tab Bar 与 Form Field 改用原生 `div` / `label` / `input`，角色与属性保持一致，不引用 Radix。
---
## 10. FR-4 注册表与工作区
```json
{
  "schemaVersion": 1,
  "shapes": {
    "<id>": {
      "fingerprint": "sha256:…",
      "level": "L1",
      "classification": "icon",
      "codeBinding": { "path": "src/components/Hero.tsx", "exportName": "Hero" },
      "slotBindings": {},
      "sourceOfTruth": "design",
      "snapshotHashTree": {},
      "roundTripCount": 0,
      "author": "",
      "updatedBy": "",
      "updatedAt": ""
    }
  },
  "components": {},
  "libraries": { "detected": [], "notes": [] }
}
```
指纹是规范化投影的 sha256：类型、相对父级四舍五入到 1px 的 rect、子节点类型序列、变体 props、文本哈希。定位用 id 加指纹。id 变了而指纹相同，则回捞绑定。复制画板夹具上的回捞率 ≥90%。
`author`、`updatedBy`、`updatedAt`、`roundTripCount` 只留在 registry，不进入生成器。
损坏条目移入 `quarantine`，导出跳过这些 id 并写审计。schema 不符的文件，CLI 退出码非 0，插件改用上一份成功读取的副本。
Git：`shapes` 以 id 为键。不同 id 可以由 Git 普通合并。同一 id 冲突时，CLI 隔离该 id，其他节点继续导出，面板列出被隔离的 id。禁止自动挑选冲突的一侧。
**三步向导**（无 config 时）：① 目录，或复制 `npx frontendengineer watch`；② 组件库单选 Radix UI(默认) / 无，图标库单选 Lucide(默认) / Remix；③ 保存。Chromium 下全程 ≤3 次点击。第 ② 步默认已选中，用户按「下一步」即视为确认过默认值。
**config**（可提交）：
```json
{
  "schemaVersion": 1,
  "aliases": { "components": "src/components" },
  "registry": ".frontendengineer/registry.json",
  "uiLibrary": "radix",
  "iconLibrary": "lucide",
  "adapters": { "radix": { "enabled": true }, "none": { "enabled": true } },
  "fontsDir": "fonts",
  "daemon": { "port": 0 }
}
```
`uiLibrary` 是**项目默认库**，只允许 `radix` 或 `none`。节点 registry 可设 `libraryOverride`（同样须为已登记且 enabled 的适配器）；未设置则继承默认。`iconLibrary` 只允许 `lucide` 或 `remix`。其他值：CLI 失败码 `unknown-adapter`，零文件写入。内置适配器靠发版 core 扩展；成熟期可导入适配器包写入 `adapters`，禁止把任意 npm UI 包当作生成器。检测结果不能写入 `uiLibrary` / `iconLibrary`。
切换库之后，已有文件保持不动，直到下一次导出走写盘策略。
**init 写入的 gitignore**：`.frontendengineer/daemon.json`、`.frontendengineer/pending/`、`.frontendengineer/audits/`。registry 与 config 可提交。
通道职责：所有浏览器都用 §4.1 的守护进程。File System Access 只用于 Chromium 读取令牌和减少粘贴，不是第二条写盘路径。zip 是断线兜底。
---
## 11. FR-5 识别引擎(第二刀)
综合置信度 = 下列信号的最大值。
| 信号 | 规则 | 置信 |
|---|---|---|
| 名称 | 编辑距离 ≤2 | 0.95 |
| 结构指纹 | 子元素数量、类型、尺寸，加上 Variants props | 0.8 |
| token | 颜色与间距 token 一致 | 0.7 |
| 矢量感知哈希 | Hamming ≤10 | 0.6 |
输出是建议。确认一次后缓存为 L0，之后免识别。≥0.9 强建议，0.6–0.9 疑似，<0.6 不显示。
库的 `previewHash` 随库版本变化；名称信号不随哈希刷新而失效。FR-13 复用这四个信号，对照的是当前选定适配器，而不是去改适配器。
---
## 12. FR-6 事实源与写盘
### 12.1 契约 diff(第二刀)
即 F-C。选区比对防抖 300ms。导出前全量比对。锁定区改动在夹具上 100% 出现越界条目。
### 12.2 写盘策略(第一刀，CLI 独占)
对每个将要写入的路径：
1. 文件不存在：写入生成结果。
2. `sourceOfTruth=code`：跳过，审计「保留代码」。磁盘字节必须与导出前相同。
3. `sourceOfTruth=design`：仅当磁盘内容等于上次导出哈希时写入。不相等则进入冲突。
4. 未设置：磁盘等于上次哈希，或磁盘已经等于本次生成结果，则写入或保持。否则进入冲突。
冲突的默认动作是跳过。面板按文件给出「以设计为准 / 以代码为准 / 跳过」。用户选定之前禁止写入。选择「以代码为准」会把该文件的 `sourceOfTruth` 设为 `code`。
删除不在本次生成清单里的用户文件之前，必须列出路径并再次确认。
生成器幂等指规范化输出字节相同。写盘策略是其后的另一步，两者都要测。
---
## 13. FR-7 AI 三轨
插件内零 LLM。模型调用只发生在用户自己的编码代理里。

| 轨 | 范围 | 机制 | 默认 |
|---|---|---|---|
| 注释 | 代码里看不出的置信、损失、意图、shapeId↔行号 | 行注释前缀 `@frontendengineer:` | 恒开 |
| MCP | 任务领取与回写；Chat 画布上下文交接 | `frontendengineer mcp`，stdio，无监听端口 | 用户打开。Chat「代理应用」一键复制 Cursor / OpenCode / Claude Code / Codex / VS Code 片段（`mcp --print-config`），≤2 次点击。插件**不**内置 LLM API、**不**spawn Claude/Codex harness（那是 Electron Onlook Agent）；对齐 main 的 outside-agent MCP 路径 |
| HTTP | 与 MCP 同名的工具 | 仅 `127.0.0.1`，Bearer 令牌与 daemon 相同，令牌放在 `Authorization` 头，禁止放进 URL | 关闭。显式打开时面板写明「只在本机、带令牌」 |

- 工具最多 8 个，两条传输同一份名单：`list_pending_tasks`、`read_task`、`resolve_task`、`read_registry`、`write_binding`、`report_audit`。禁止一边增删。
- `resolve_task` 的落盘条件只有：`codePath` 在 aliases 内、registry schema 合法、任务指纹与当前 IR 一致、生成文件通过依赖白名单与 TypeScript 解析。视觉自检不参与该条件。
- 通道成功率是产品指标。产物接受率只写审计。禁止插件为了「回炉」去调用模型。用户的代理可以自己改完再 resolve。
- 显示「已连接」之前，必须有一次成功的 `tools/list`。
- 注释与 MCP 的数据留在本机。HTTP 关闭时规则管线完整可用。MCP 进程崩溃只降级任务通道。
- 路径必须落在 `.frontendengineer/` 或 aliases 之内。`..` 与符号链接逃逸在夹具上拒绝率 100%。
- 领取任务使用文件锁。第二条领取得到 `task-claimed`。锁超过 30 分钟允许重新领取。
---
## 14. FR-8 反向通道(第三刀)
输入是任务文件里已经由外部代理写好的组件，插件不生成这段代码。
沙箱 iframe：不授予 `allow-same-origin`，有 CSP，网络白名单只含本机静态资源。遍历 DOM 逐个建成 Penpot 形状。禁止 `foreignObject` 直通。遇到已知的 SVG 嵌套缺陷时走 adapter 里注明 issue 编号的绕行，并在审计里写明绕行。
快照式结果禁止标成「可编辑」。多个状态建成并列 Variants。按当前选中断点渲染，DPR 2。变成正式 Main Component 之前有一次确认。
---
## 15. FR-9 测量与自检
视口基准 1440，断点 640 / 1024 / 1280，DPR 2，根字号 16px。
交互预览在插件 iframe。记入审计的测量在 CLI 的无头 Chromium 中进行，版本钉在工具链里。字体来自 Penpot 文件内嵌字体或 `fontsDir`。缺字体时跳过文本区域的视觉对比，报告字体名，禁止把缺字造成的宽度差算进分数。
视觉分使用分块 SSIM，**通过条件是平均 SSIM ≥ 0.90**（与完全相同的距离 ≤0.10）。SSIM 从第三刀开始写入审计，不在第一刀的 10 秒导出预算内。单视口 SSIM 的 P95 ≤30s。SSIM < 0.90 时徽标为「视觉差异」，文件仍然按写盘策略落盘。
结构审计，只警告，不因此拒绝落盘：
- **DOM 深度**：从该文件根元素算起的元素嵌套 >8 时警告。
- **包装层**：生成器为了单个设计节点额外套的组件 ≤3。这是生成器约束，与 DOM 深度不是同一个数。
- absolute 节点占该文件节点数 >30% 时警告（L1 夹具不应触发；第一刀的自由画布允许触发，码为 `inference-deferred`）。
---
## 16. FR-10 响应式(第二刀)
节点可标注断点行为：`hidden` / `wrap` / `stretch` / `stack`。导出为 Tailwind v4 响应类，覆盖固定视口：手机 `375` / `390` / `414`，以及 `640` / `1024` / `1280` / `1440`（例如 `max-[375px]:`、`max-[640px]:`）。验收时在上述视口真实重渲染，类名与标注一致。不另写 CSS Modules 或独立 media-query 文件。
Penpot 若缺少断点 API，标注存在插件 registry 里，并在风险表跟踪上游。
---
## 17. FR-11 导出与审计
**代码格式只有一种**：TypeScript + React 19 自动运行时 + Tailwind v4。模拟器里的 HTML 是这份代码的预览，不是第二种交付物。禁止 CSS Modules 输出，禁止把页面导出成独立 HTML 文件作为产品结果。
审计同时有人读的摘要和 JSON。JSON 至少含：层级占比、置信分布、降级与损失、a11y、未确认项、刻度外值、写盘跳过、未决冲突、字体缺失。第二刀起加上越界 diff。第三刀起加上库一致性、任务通道、SSIM。
源映射：
```json
{ "file": "src/components/Hero.tsx", "shapeId": "n1", "start": { "line": 10, "column": 2 }, "end": { "line": 18, "column": 4 } }
```
每个来自形状的 JSX 元素都有一条。夹具上 shapeId→区间与区间→shapeId 都可查，覆盖率 100%。
---
## 18. FR-12 代码约定
锁定项：React 19 自动 JSX 运行时、TypeScript 严格模式、Tailwind v4。禁止 `import React from "react"`。允许 `import type { … } from "react"`。
人工切换，写入 config，默认如下：

| 项 | 默认 | 可切换为 | 谁来改 |
|---|---|---|---|
| 组件库 `uiLibrary` | `radix`（项目默认） | `none`；节点可 `libraryOverride` | 人，在向导/设置/组件面板 |
| 图标库 `iconLibrary` | `lucide` | `remix` | 人，在向导或设置里 |

| 规则 | 阻断行为 |
|---|---|
| 颜色 | 只引用 `@theme` 变量。生成文件中出现 hex / rgb / hsl 字面量即失败 |
| 间距与尺寸 | 与刻度差 ≤1px 则用刻度类；否则任意值，并出现在刻度外清单 |
| 组件形态 | 函数组件；props 有类型；有变体时用 `class-variance-authority`；禁止 `any` |
| Radix | `uiLibrary=radix` 时，对应原语透传 `aria-*` 与 `data-*`。`none` 时禁止 import `@radix-ui/*` |
| 图标 | 只允许 import 当前 `iconLibrary` 对应的包 |
| 白名单 | `react`、`class-variance-authority`、当前 UI 包、当前图标包。类名来自 Tailwind，不因此 import 一个运行时。名单外的 import 生成失败 |
| lint | ESLint + typescript-eslint + jsx-a11y。第一刀样本集通过率 ≥95%。禁止生成 `eslint-disable` |
| a11y | 正文对比度 <4.5:1 要报出；字号 ≥24px 或加粗 ≥18.66px 时阈值 3:1。交互元素要有可访问名。信息图片要有 alt。渐变上无法取色时结果是「无法判定」，禁止记成通过 |

已知映射随包版本更新：Radix 的 `asChild`、`orientation`、`defaultValue`、`disabled`；Lucide / Remix 名称与矢量哈希。
---
## 19. FR-13 库检测(第三刀)
检测回答「画布看起来像什么」，不回答「把项目改成那个库」。
| 信号 | 用途 | 置信 |
|---|---|---|
| 库名前缀，如 `lib/` | 直接认库 | 0.95 |
| 8 个色板样本 + 间距刻度 | 区分 Radix 系、Material、Ant | 0.8 |
| 结构与 props 组合 | 认变体 | 0.7 |
shadcn 的指纹视为与 `radix` 兼容：当前库已是 Radix 时不报警。Material、Ant 以及其他无适配器的库只报警，文案写明「当前输出是 Radix / 无组件库，没有该库的生成器」。
图标：项目是 Lucide 而画布哈希命中 Remix（或相反）时，提示「N 处不在当前图标库」，动作是「转换」或「保留」。转换前必须再确认一次。只转换两库都有映射的图标；没有映射的必须保留，夹具上误转换数为 0。有映射样本的转换准确率 ≥97%。
选中或拖入后 1s 内给出提示。导出前再全检一次。提示是 toast 加调试器里的库一致性页。禁止自动替换。
样本集至少 10 个文件、40 条已标注信号。准确率 ≥95%，错库召回 ≥90%，误报率 ≤5%。
---
## 20. 非功能
| 类别 | 要求 |
|---|---|
| 性能 | ≤500 形状的规则导出 P95 ≤10s（不含 SSIM）。≤5000 形状 ≤30s，在 core 的 Worker 中计算。主线程单次阻塞 ≤50ms。选区哈希只覆盖选中子树。MCP 工具本地 P95 ≤50ms。resolve 到徽标 P95 ≤2s |
| 可靠 | 断线可预览可 zip。registry 损坏条目隔离率 100%。守护进程或 MCP 崩溃后插件不白屏 |
| 安全 | 沙箱按 §14。路径逃逸拒绝率 100%。daemon 与 HTTP 只在回环地址且必须带令牌。HTTP 默认关闭 |
| 确定 | 规范化生成逐字节相同。写盘策略单独测试 |
| 兼容 | Penpot 发版后 7 天内跑完 adapter 冒烟，覆盖 A-C2 |
| 隐私 | 注释、MCP、registry 不外发。HTTP 打开时面板写明数据停在本机。诊断日志可在本地查看 |
---
## 21. 工程门禁
生成文件：零 `any`，零 `eslint-disable`，PascalCase 组件，一文件一个主组件，目录落在 aliases。包装层 ≤3。DOM 深度只警告。
core 行覆盖 ≥85%，这是工程门禁，不能代替样本集。仲裁函数、L1 映射、写盘策略有快照测试，全部入库。6 个 MCP 工具都有契约测试。
---
## 22. 边界条件
| ID | 条件 | 处理 | 刀 |
|---|---|---|---|
| G1 | `rotation` 规范化到 ±180° 后绝对值 >0.01° | 不参与 flex 聚类。输出旋转类或 `rotate-[Ndeg]`。若同时有布尔或遮罩，整组 L4 | 第一刀 |
| G2 | `boolOp` 非空 | L4 SVG，禁止拆成 div | 第一刀 |
| G3 | 文本有多个 style run | 一个父元素内多个 `span`，禁止拆成绝对定位碎块 | 第一刀 |
| G4 | 显式 overflow | hidden → `overflow-hidden`；scroll 或 auto → `overflow-auto`。未设置则不猜测裁切 | 第一刀 |
| G5 | 填充是渐变 | CSS 渐变，色标走变量。禁止压成纯色 | 第一刀 |
| G6 | 显式 hidden 或透明度 0 | 不输出可见节点；registry 保留；审计一条 | 第一刀 |
| G7 | 子 rect 完全在父内容框外 | 仍导出，审计 `out-of-parent`，用显式坐标。禁止丢弃 | 第一刀 |
| G8 | 兄弟交叠且没有槽位绑定 | 第二刀起三选一。第一刀按 G7/L3 的 absolute 叠放，审计 `overlap-unresolved`，禁止直接输出 Carousel | 第一刀保守，第二刀三选一 |
| G9 | 边长不在图标档，但有矢量数据 | 仍做哈希。禁止只因细就判成装饰 | 第二刀 |
| G10 | 实例相对主组件的 override | 走 §12 | 第二刀 |
| S1 | registry 存在哪 | 工作区文件 + 断线 zip。可提交 | 第一刀 |
| S2 | 形状 id 变化 | id + 指纹回捞 | 第一刀 |
| S3 | Penpot API 变化 | 只改 adapter；发版冒烟 | 第一刀 |
| S4 | 磁盘与设计不一致 | §12.2，默认跳过 | 第一刀 |
| S8 | 连续确认造成疲劳 | 批量 + 可关闭的自动应用 | 第二刀 |
| N1 | MCP 或 WS 协议不是 1 | 拒绝该连接并提示升级；规则管线仍在 | 第一刀起 WS，第三刀起 MCP |
| N2 | 任务生成后画布又改了 | resolve 比对指纹，不一致则 `canvas-drift` | 第三刀 |
| N3 | 两个客户端领同一任务 | 文件锁，`task-claimed` | 第三刀 |
| N4 | 图标或 Radix 映射表版本变化 | 映射表带版本号；版本变化后识别缓存失效并重扫 | 第二刀 |
---
## 23. 验收夹具
夹具目录 `fixtures/`。验收命令加载 `fixtures/profile.default.json`。

**第一刀**
1. 断网，且不启动 MCP 与 HTTP：L0、L1、L4 夹具导出成功，审计 JSON 含损失码；自由画布夹具的审计含 `inference-deferred`。
2. 同一 IR 连续生成两次，字节相同。
3. `sourceOfTruth=code` 的文件再导出，字节不变。磁盘相对上次哈希已变化且未裁决时，零写入。
4. L1 夹具对照 §7.3，属性命中率 ≥99%。
5. 生成文件检索 hex / rgb / hsl 为 0。
6. 白名单外 import 的生成结果为失败，不落盘。
7. `daemon.json` 权限不是 `0600` 时 watch 拒绝启动。错误令牌收到关闭码 `4401`。
8. 路径含 `..` 的 resolve 或写绑定在第三刀夹具上拒绝率 100%（第一刀先对 CLI 写盘路径做同一测试）。
9. lint 通过率 ≥95%。a11y 检查器对下列 20 条判定必须全部正确：`low-contrast-text`、`low-contrast-large-text`、`outline-none-without-focus`、`button-no-name`、`img-missing-alt`、`input-no-label`、`icon-button-no-name`、`placeholder-only`、`empty-link`、`positive-tabindex`、`heading-skip`、`duplicate-id`、`aria-hidden-focusable`、`button-in-button`、`select-no-name`、`link-no-name`、`table-header-missing`、`role-button-no-keyboard`、`svg-no-title` 报出缺陷；`gradient-contrast-unknown` 报「无法判定」，不得报成通过。对照样本 `large-text-3to1` 在比值 ≥3 时不得报错。
10. 复制画板夹具指纹回捞 ≥90%。
11. 源映射双向覆盖率 100%。
12. 导出到达点击数 ≤1。

**第二刀**：置信函数对剖面常数的单测与 §7.2 逐行一致。G8 在做出选择前不产生 Carousel。Carousel 三图夹具的 `images` 长度为 3 且 URL 一致。锁定区改动 100% 进越界列表。100 节点脚本任务点击 ≤15。
**第三刀**：模拟客户端走完 list→read→resolve，合法路径 ≤2s 出现徽标；非法路径、错误指纹、第二客户端抢领，分别得到拒绝、`canvas-drift`、`task-claimed`。库样本 ≥40 条信号，达到 §19 的比率。有映射图标转换 ≥97%，无映射图标转换数为 0。SSIM 夹具写出分数；分数 <0.90 的文件仍然存在于磁盘。
---
## 24. 依赖与风险
| 项 | 处理 |
|---|---|
| 缺少 `createInstance` | Assets 引导导入槽位套件 |
| 缺少 `resetOverride` | 按主组件重建，二次确认 |
| 缺少断点模型 | 断点行为记在 registry，FR-10 仍输出 Tailwind 变体 |
| `findShapes`、`board.width`、SVG 嵌套等已知缺陷 | 绕行只写在 adapter，注释写上 issue 编号 |
| File System Access 只有 Chromium | 令牌粘贴与守护进程覆盖全部浏览器 |
| 模型输出不稳定 | 结构门禁由产品负责；视觉与风格只审计 |
| MCP 协议变化快 | 只认 protocol 1；工具名单冻结在 6 个，上限 8 个 |
| npm 包名 | 2026-12-16 `frontendengineer` 与 `frontendengineer-core` 均未发布。若日后被占用，包名加 scope，产品名不变 |
---
## 25. 命名
**产品名：frontendengineer**（意为「前端工程师」）。插件、库、CLI、配置、注释与文档都用这个名字。
| 对象 | 标识 |
|---|---|
| 编译器库 | `frontendengineer-core` |
| CLI | `npx frontendengineer`（`init`、`watch`、`mcp`） |
| 配置 | `frontendengineer.config.json` |
| 工作区 | `.frontendengineer/` |
| 注释 | `@frontendengineer:` |
| MCP 资源 | `frontendengineer://registry`、`frontendengineer://tasks/{id}`、`frontendengineer://audit/{id}` |
| 槽位组件 | 内置槽位套件 |
| 本机端口文件 | `.frontendengineer/daemon.json`（不提交） |
正文里的产品名写 `frontendengineer`。角色写「工程使用者」。
---
**收尾**：v4.0 是一份可以照着实现的规格。第一刀交付「显式 Flex/Grid 变成可重复的 React 19 + Tailwind v4，并且再导出不会盖掉手改」。推断、槽位和 MCP 在后两刀补上。组件库始终由人切换，默认 Radix UI。
