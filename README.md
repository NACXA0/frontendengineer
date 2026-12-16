# frontendengineer

把 Penpot 设计稿转成可维护的 React 19 + Tailwind v4 代码。组件库默认 Radix UI（项目级，可节点覆盖），图标库默认 Lucide。frontendengineer 是一个 Penpot 插件：顶栏 **预览 | 编辑**；编辑态对齐 Webflow / Webstudio——左侧全高图标轨 **添加 | 页面 | 导航**，右侧样式/设置/交互；悬停预选、点击选中、边角拖拽。插件自身 UI 使用 Radix Themes + Lucide 图标，画布缩放用 interact.js。支持 Ctrl+Z / Ctrl+Shift+Z 撤回与前进，以及 A/P/Z 切换左栏。Alt+点击经 `vscode://` 跳转 IDE；不做插件内 Monaco。自定义库走适配器登记，不是任意 npm 自动生成。

## 仓库

| 包 | 路径 |
|---|---|
| `frontendengineer-core` | `packages/core` |
| `frontendengineer` CLI | `packages/cli` |
| `@frontendengineer/plugin` | `packages/plugin` |

规格：[docs/产品设计文档PRD.md](docs/产品设计文档PRD.md) · 条目：[docs/开发计划.md](docs/开发计划.md)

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
```

## 固定视口

手机 `375` / `390` / `414`，以及 `640` / `1024` / `1280` / `1440`。插件壳层用 rem / 百分比；设备宽度是命名常量。













