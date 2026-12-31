# sc-stack

**大道至简，重剑无锋，大巧不工。**

来自于五千年东方文明的智慧，让 AI 编程助手以简驭繁，行止有度。

## 安装与更新

首次安装和后续更新使用同一条命令。

```sh
npx -y chaoyue1998/sc-stack
```

命令会安装或更新全部技能，并为检测到的 Codex 和 Antigravity CLI（`agy`）应用[全局规则](skills/sc-setup/references/base.md)。开启新会话后生效。

只想给一个工具配置全局规则时，安装和更新都要在命令末尾加上 `--agents codex` 或 `--agents agy`。技能仍会全部安装。

## 使用

直接描述任务，助手会按需加载技能。也可以在请求中点名技能。

| 技能 | 可以这样说 |
| --- | --- |
| [sc-review](skills/sc-review/SKILL.md) · 代码审查 | 审查暂存区的改动，按影响大小列出回归风险，先别改代码。 |
| [sc-test](skills/sc-test/SKILL.md) · 黑盒测试与验收 | 给导出功能补一条回归测试，核对下载文件里的列名和数据。 |
| [sc-perf](skills/sc-perf/SKILL.md) · 性能分析与优化 | 查清订单列表为什么加载慢，用同一批订单比较优化前后的耗时。 |
| [sc-agent](skills/sc-agent/SKILL.md) · AI Agent 设计与评测 | 分析这几次失败记录，找出 Agent 重复调用工具的原因。 |
| [sc-ops](skills/sc-ops/SKILL.md) · 服务器运维 | 检查 PVE 上这台容器为什么连不上网，先不要修改配置。 |
| [sc-setup](skills/sc-setup/SKILL.md) · 全局规则管理 | 检查 Codex 正在使用哪份规则，有没有需要更新的内容。 |

需要回滚或移除全局规则时，告诉助手使用 `sc-setup` 并指定目标工具。已安装的技能会保留。
