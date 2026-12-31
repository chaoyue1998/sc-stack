---
name: sc-setup
description: 用户需要在 Codex 或 Antigravity CLI 中接入、检查、刷新、回滚或移除 sc-stack 全局基础规则时使用。
---

# SC Stack 基础规则

用 Node.js 22.20 或更高版本执行本 Skill 目录下的 `node scripts/setup.ts <操作>`。从其他目录调用时使用脚本的绝对路径。

- `status` 检查规则来源和托管区冲突。
- `apply` 将本地[基础规则](references/base.md)写入全局 `AGENTS.md`。默认检测 Codex 和 agy，只配置一个工具时加 `--agents codex` 或 `--agents agy`。
- `rollback` 恢复上一次应用的规则正文。
- `uninstall` 移除托管区并保留用户原文。

安装与更新交给 Skills CLI。启用 agy 原生插件时，由插件加载基础规则。发生冲突时保留用户改动并报告文件路径。变更后用 `status` 核对结果，提醒用户开启新会话。
