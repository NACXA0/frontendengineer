# pluginData 支持矩阵

生成时间：2026-12-17T09:11:36.412Z
模式：`memory`
Penpot 版本：`unknown`
部署形态：`ci`
总结果：**全部通过**

| 场景 | 结果 | 原因 | 备注 |
|---|---|---|---|
| ordinary-shape | ✅ | — | plain frame accepts pluginData |
| batch-write | ✅ | — | 20 shapes sequential write/read |
| main-component | ✅ | — | annotation lives on main |
| instance-inherits | ✅ | — | instance must not store annotation; inherits from main |
| library-component | ✅ | — | library main component pluginData round-trip (memory) |
| file-copy | ✅ | — | copied shape retains pluginData payload; new id is not treated as delete |
| schemaVersion | ✅ | — | annotations carry schemaVersion |

## 最低版本

- 内存探针：不依赖 Penpot 版本，用于 CI。
- 实机探针：在目标 Penpot（官方云或自托管）上用插件注入 `__FE_PROBE_SHAPES__` 后重跑：
  ```bash
  node scripts/plugin-data-probe.mjs --mode=live --penpot-version=<ver> --deploy=cloud|self-hosted
  ```
- 任一场景读不回写入值时，**禁止**启动标注体系与编辑器复制后续工作。

## 标注字段

标注 JSON 必须含 `schemaVersion`（当前为 1）。字段演进只加迁移函数。
