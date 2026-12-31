# sc-stack

[简体中文](README.md) | English

**The Way is simple. A heavy sword needs no sharp edge. True mastery looks effortless.**

Drawing on 5,000 years of Eastern wisdom, sc-stack helps AI coding assistants solve complex problems with simplicity and restraint.

## Install and update

Use the same command to install or update sc-stack.

```sh
npx -y chaoyue1998/sc-stack
```

The command installs or updates all skills. It checks for Codex and Antigravity CLI (`agy`) and applies the [global rules](skills/sc-setup/references/base.md) to each tool it finds. Start a new session for the changes to take effect.

To apply the rules to just one tool, append `--agents codex` or `--agents agy` each time you install or update. Either option still installs or updates all skills.

## Skills loaded on demand

- [sc-setup](skills/sc-setup/SKILL.md) — Check the status of global rules, roll them back, or remove them.
- [sc-review](skills/sc-review/SKILL.md) — Review staged changes, commits, and pull requests to weigh the benefits against the risk of regressions.
- [sc-agent](skills/sc-agent/SKILL.md) — Design and refine prompts, context management, tool use, and task evaluations for AI agents.
- [sc-test](skills/sc-test/SKILL.md) — Run black-box acceptance tests, integration tests, and regression tests.
- [sc-perf](skills/sc-perf/SKILL.md) — Find performance bottlenecks and use benchmarks to measure improvements.
- [sc-ops](skills/sc-ops/SKILL.md) — Manage production servers, hosts, virtual machines, and containers.
