# sc-stack

[简体中文](README.md) | English

**The Way is simple. A heavy sword needs no sharp edge. True mastery looks effortless.**

Drawing on 5,000 years of Eastern wisdom, sc-stack guides AI coding assistants toward simple, measured solutions.

## Install and update

```sh
npx -y chaoyue1998/sc-stack
```

Each run installs or updates all skills. By default, sc-stack applies the [global rules](skills/sc-setup/references/base.md) to Codex and Antigravity CLI (`agy`) when detected. Start a new session for the rules to take effect.

To apply rules to one tool only, append `--agents codex` or `--agents agy` every time you run the command.

## On-demand skills

- [sc-setup](skills/sc-setup/SKILL.md) — Check, apply, roll back, or remove global rules.
- [sc-review](skills/sc-review/SKILL.md) — Review staged changes, commits, and PRs for benefits and regression risks.
- [sc-agent](skills/sc-agent/SKILL.md) — Design and refine agent prompts, context, and tool use. Evaluate them on real tasks.
- [sc-test](skills/sc-test/SKILL.md) — Run black-box acceptance, integration, and regression tests.
- [sc-perf](skills/sc-perf/SKILL.md) — Find bottlenecks and measure gains with benchmarks.
- [sc-ops](skills/sc-ops/SKILL.md) — Manage production servers, hosts, virtual machines, and containers.
