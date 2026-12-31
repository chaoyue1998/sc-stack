# sc-stack

简体中文 | [English](README.en.md)

**大道至简，重剑无锋，大巧不工。**

汲取五千年东方智慧，让 AI 编程助手以简驭繁，行止有度。

## 安装与更新

```sh
npx -y chaoyue1998/sc-stack
```

每次都安装或更新全部技能。[全局规则](skills/sc-setup/references/base.md)默认应用于检测到的 Codex 和 Antigravity CLI（`agy`），在新会话中生效。

只给一个工具应用规则时，每次都在命令末尾加 `--agents codex` 或 `--agents agy`。

## 按需加载的技能

- [sc-setup](skills/sc-setup/SKILL.md) 检查、应用、回滚或移除全局规则。
- [sc-review](skills/sc-review/SKILL.md) 审查暂存改动、提交和 PR，评估收益与回归风险。
- [sc-agent](skills/sc-agent/SKILL.md) 设计和优化 Agent 的提示词、上下文与工具调用，用真实任务评测效果。
- [sc-test](skills/sc-test/SKILL.md) 执行黑盒验收、集成测试和回归测试。
- [sc-perf](skills/sc-perf/SKILL.md) 定位性能瓶颈，用基准测试验证收益。
- [sc-ops](skills/sc-ops/SKILL.md) 管理生产服务器、宿主机、虚拟机和容器。
