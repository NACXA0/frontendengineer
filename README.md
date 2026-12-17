# frontendengineer

把 Penpot 设计稿转成可维护的 React 19 + Tailwind v4 代码。组件库默认 Radix UI（项目级，可节点覆盖），图标库默认 Lucide。frontendengineer 是一个 Penpot 插件：顶栏 **预览 | 编辑**；编辑态视觉对齐 **Onlook Desktop**（顶栏、左轨 Files/Artifacts/Code、画布、底栏 Select/Pan/Frame/Text/Image/Artifact），本地 Sucrase 预览，不挂 AI Chat，不跑 Electron。Alt+点击经 `vscode://` 跳转 IDE；代码面板用 CodeMirror。自定义库走适配器登记，不是任意 npm 自动生成。

## 仓库

| 包 | 路径 |
|---|---|
| `frontendengineer-core` | `packages/core` |
| `frontendengineer` CLI | `packages/cli` |
| `@frontendengineer/plugin` | `packages/plugin` |
| `@frontendengineer/editor` | `packages/editor`（Onlook Desktop 布局，本地 Sucrase 预览） |

规格：[docs/产品设计文档PRD.md](docs/产品设计文档PRD.md)（v4.2）· 条目：[docs/开发计划.md](docs/开发计划.md) · 编辑器：[docs/editor/](docs/editor/)

`pluginData` 往返探针（动工门槛）：`npm run probe:plugin-data` → [docs/editor/plugin-data-support-matrix.md](docs/editor/plugin-data-support-matrix.md)。依赖漏洞扫描：`npm run scan:editor-vuln`（每季度）。

## 命令

Debian / Ubuntu 推荐用根目录交互脚本（解压安装包后也在同一目录执行，无需改路径）：

```bash
chmod +x START.sh
./START.sh
# 1 安装 / 自动更新（不编译；依赖 zip 内已构建 dist）
# 2 构建安装包（在此步编译前端）→ release/*.zip
# 3 【开发】本地预览（热重载）→ http://127.0.0.1:5177/
```

也可直接：

```bash
npm install && npm run build
npm test
npm run ui:dev
npx frontendengineer init
npx frontendengineer watch
npx frontendengineer annotations export
npx frontendengineer annotations restore
```

## 固定视口

手机 `375` / `390` / `414`，以及 `640` / `1024` / `1280` / `1440`。插件壳层用 rem / 百分比；设备宽度是命名常量。

## 可视化编辑器（v4.1）

嵌入 Onlook `v1-final`（Apache-2.0），**不使用 GrapesJS**，不跟 Electron `main`，不建云沙箱。预览在插件内用 Sucrase + import map；写盘仍走 CLI。契约字段双向同步；未标注节点可损并靠人工标注收窄差异。示例包：`fixtures/sample-kit/`。
