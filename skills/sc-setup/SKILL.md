---
name: sc-setup
description: 安装、更新 sc-stack 或接入、检查、刷新、回滚、移除其全局规则时使用。
---

# 全局规则管理

- `npx -y chaoyue1998/sc-stack` 安装或更新全部技能，为检测到的 Agent 应用[全局规则](references/base.md)。
- 单独管理规则时，在本技能目录运行 `node scripts/setup.ts <操作>`。
- 用户指定 Agent 时，在命令末尾加 `--agents <名称>`，仅限定规则范围。用 `--help` 查看可选目标。

## 规则操作

- `status` 检查规则来源、可用更新和托管区冲突。
- `apply` 将本地基础规则写入全局 `AGENTS.md`。执行前确认目标 Agent 已安装 `sc-test`。
- `rollback` 仅恢复上一版托管正文。无上一版或重复执行时保持不变。
- `uninstall` 移除托管区，保留用户原文和已安装的技能。

若 agy 通过原生插件加载规则，`apply` 只清理重复托管区。规则与本地不一致时，提示用户先更新或停用插件。

冲突时保留用户改动并报告文件路径。变更后用 `status` 核对结果，提醒用户开启新会话。
