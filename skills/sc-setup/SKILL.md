---
name: sc-setup
description: 为 Codex 或 Antigravity CLI 接入、检查、更新、回滚或移除 sc-stack 基础规则。仅在用户管理 sc-stack 时使用。
---

# SC Stack

在本 Skill 目录下用 Node.js 22.20 或更高版本运行 `node scripts/setup.ts <操作>`。从其他目录调用时使用脚本的绝对路径。

- 查看接入情况时用 `status`。它分别报告基础规则和可选的 PVE Skill。
- 用户要初始化或应用[基础规则](references/base.md)时用 `apply`。首次默认检测本机 Codex 和 agy。只配置一个工具时加 `--agents codex` 或 `--agents agy`。
- 用户要求从 GitHub 更新时，全局 Skills CLI 安装可用 `update`。它仅更新本仓库已安装的 Skills，然后重新应用规则。本地开发版更新后运行 `apply`。
- 用户要恢复上一版规则正文时用 `rollback`。要移除托管区时用 `uninstall`，保留用户原文。两者都不会卸载 Skill 或更改原生插件。
- 完成后用 `status` 核对结果，提示用户开启新会话。发生冲突时告知具体路径，保留用户改动。

agy 已启用 sc-stack 原生插件时，由插件提供基础规则。PVE 需要单独选择安装或由原生插件提供。
