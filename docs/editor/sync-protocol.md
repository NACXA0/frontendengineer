# 同步协议

- **回声抑制**：消息带 `origin`（`penpot` | `editor`）。接收方不回发自己的来源。
- **并发**：同字段后写者胜。多 Penpot 客户端以服务端时间为准；本机编辑器与 Penpot 冲突用本机时间。败方写入 `.frontendengineer/audits/sync.jsonl`（不入库，>5MB 轮转）。
- **提交粒度**：文本失焦/回车；类名面板完成；拖拽松手。输入过程只改本地预览。
- **所有权**：生成器只重写契约区域。
- **代码面板改契约字段**：来源 `editor`，提示「按代码更新设计」，确认前不用设计旧值覆盖。
- **断线**：未提交队列进 sessionStorage；恢复后用户确认再写出，不后台重放。
- **消息**：壳 / 编辑器 / 预览 `postMessage` 带握手 token 与 origin 白名单；预览 iframe `sandbox`。
- **标注备份**：`annotations.json` + `schemaVersion` 迁移。
