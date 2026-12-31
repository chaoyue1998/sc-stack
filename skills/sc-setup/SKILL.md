---
name: sc-setup
description: 安装或更新 sc-stack，或接入、检查、刷新、回滚、移除其全局基础规则时使用。
---

# SC Stack 基础规则

安装或更新整套技能时运行 `npx -y chaoyue1998/sc-stack`，同时为检测到的 Agent 应用全局基础规则。

单独管理规则时，在本技能目录下运行 `node scripts/setup.ts <操作>`。

用户指定 Agent 时，在相应命令末尾加上 `--agents <名称>`，仅限定规则的管理范围。用 `--help` 查看可选目标。

- `status` 检查规则来源和托管区冲突。
- `apply` 将本地[基础规则](references/base.md)写入全局 `AGENTS.md`。若 agy 已通过插件加载规则，则仅清理重复的托管区。
- `rollback` 仅恢复上一次应用的托管规则正文。
- `uninstall` 移除托管区，保留用户原文和已安装的技能。

执行 `apply` 前确认目标 Agent 已安装 `sc-test`，供测试时按需加载。

发生冲突时保留用户改动并报告文件路径。变更后用 `status` 核对结果，提醒用户开启新会话。
