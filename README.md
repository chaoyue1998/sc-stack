# sc-stack

大道至简，重剑无锋

Skills CLI 负责安装和更新，Agent 根据任务选择 Skill。`sc-setup` 只管理 Codex 和 Antigravity CLI 的全局基础规则。

## 安装

需要 Node.js 22.20 或更高版本。以下命令安装 `sc-setup` 并应用[基础规则](skills/sc-setup/references/base.md)。

```sh
npx skills add chaoyue1998/sc-stack -g -a codex antigravity-cli -s sc-setup -y
node ~/.agents/skills/sc-setup/scripts/setup.ts apply
```

默认检测 Codex 和 agy。只启用一个工具时，在 `apply` 后加 `--agents codex` 或 `--agents agy`。变更在新会话中生效。

[PVE 宿主机规则](skills/pve/SKILL.md) 可独立安装。Agent 根据 Skill 描述按需加载。

```sh
npx skills add chaoyue1998/sc-stack -g -a codex antigravity-cli -s pve -y
```

### agy 原生插件

只用 agy 时，也可以直接安装整包。插件自带基础规则和 PVE Skill，无需执行 `apply`。

```sh
agy plugin install https://github.com/chaoyue1998/sc-stack
```

从 Skills CLI 切换到插件后，可执行一次 `apply --agents agy` 清理旧的托管区。原生插件由 agy 管理。

## 更新

用 Skills CLI 更新本仓库中已全局安装的 Skills。

```sh
npx skills update -g --source chaoyue1998/sc-stack -y
```

更新 Skill 不会改动全局 `AGENTS.md`。如果基础规则有变化，重新执行 `apply`，仅配置单个工具时沿用原来的 `--agents` 参数。

## 管理基础规则

```sh
node ~/.agents/skills/sc-setup/scripts/setup.ts status
```

| 操作 | 作用 |
| --- | --- |
| `status` | 查看规则接入状态、待应用变更和文件冲突 |
| `apply` | 应用本地规则，重复执行不会叠加 |
| `rollback` | 恢复上一次应用的正文，保留当前 Skill 版本 |
| `uninstall` | 移除托管区，保留用户原文和已安装的 Skills |

个人内容请放在托管区外。托管记录和上一版正文保存在 `~/.config/sc-stack/state.json`，支持 `XDG_CONFIG_HOME`。Codex 支持 `CODEX_HOME`。

