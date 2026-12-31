---
name: sc-setup
description: 在用户询问如何组织 SC Stack 的个人规则、设备档案或适配 Codex 和 Antigravity CLI 时，说明配置结构及各自的作用域。
---

# SC Stack

当前为架构预览。根据 [配置类型](scripts/stack.ts) 和 [Agent 路径](scripts/agents.ts) 解释配置归属。

- `always` 和 `manual` 保存常驻、手动规则的名称列表。`auto` 按名称保存触发描述。正文约定放在个人仓库的 `rules/<名称>.md`。
- `devices` 按目标设备名称保存别名列表，档案放在 `devices/<名称>.md`。区分运行 Agent 的电脑和实际操作的目标设备。
- `Profile` 选择本机需要的规则、设备与 Skills。共用的公开规则入口为 [base.md](references/base.md)。
- 个人仓库与公开包分离。当前版本只提供结构说明，尚无写入全局配置或跨设备同步的命令。
