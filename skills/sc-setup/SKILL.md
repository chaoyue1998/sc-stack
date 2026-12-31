---
name: sc-setup
description: 用户需要接入、检查、刷新、回滚或移除 sc-stack 全局基础规则时使用。
---

# SC Stack 基础规则

安装或更新整套技能时运行 `npx -y chaoyue1998/sc-stack`，命令会自动应用全局基础规则。

在本 Skill 目录下运行 `node scripts/setup.ts <操作>`。用户指定目标时，加上 `--agents <名称>`。用 `--help` 查看可选目标。

- `status` 检查规则来源和托管区冲突。
- `apply` 将本地[基础规则](references/base.md)写入全局 `AGENTS.md`。应用前确认目标 Agent 已安装 `sc-test`，供测试时按需加载。
- `rollback` 恢复上一次应用的规则正文。
- `uninstall` 移除托管区并保留用户原文。

发生冲突时保留用户改动并报告文件路径。变更后用 `status` 核对结果，提醒用户开启新会话。
