# sc-stack

简体中文 | [English](README.en.md)

**大道至简，重剑无锋，大巧不工。**

来自于五千年东方文明的智慧，让 AI 编程助手以简驭繁，行止有度。

## 安装与更新

首次安装和后续更新使用同一条命令。

```sh
npx -y chaoyue1998/sc-stack
```

命令会安装或更新全部技能，并为检测到的 Codex 和 Antigravity CLI（`agy`）应用[全局规则](skills/sc-setup/references/base.md)。开启新会话后生效。

只想给一个工具配置全局规则时，安装和更新都要在命令末尾加上 `--agents codex` 或 `--agents agy`。技能仍会全部安装。

## 按需加载的技能

- [sc-setup](skills/sc-setup/SKILL.md) 管理全局规则，支持检查、回滚和移除。
- [sc-review](skills/sc-review/SKILL.md) 审查暂存区、提交和 PR，评估改动收益与回归风险。
- [sc-agent](skills/sc-agent/SKILL.md) 用于开发和优化 AI Agent 的提示词、上下文、工具调用与任务评测。
- [sc-test](skills/sc-test/SKILL.md) 用于黑盒验收、集成测试和回归测试。
- [sc-perf](skills/sc-perf/SKILL.md) 定位性能瓶颈，通过基准测试验证优化收益。
- [sc-ops](skills/sc-ops/SKILL.md) 用于生产服务器、宿主机、虚拟机和容器的运维。
