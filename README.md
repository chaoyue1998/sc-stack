# sc-stack

大道至简，重剑无锋

## 安装

需要 Node.js 22.20 或更高版本。先用 Skills CLI 安装 `sc-setup`。

```sh
npx skills add chaoyue1998/sc-stack -g -a codex antigravity-cli -s sc-setup -y
```

首次接入时执行以下命令，或直接让 Agent 使用 `sc-setup` 应用[基础规则](skills/sc-setup/references/base.md)。

```sh
node ~/.agents/skills/sc-setup/scripts/setup.ts apply
```

默认检测 Codex 和 agy，在各自的全局 `AGENTS.md` 中维护一段规则。只接入一个工具可加 `--agents codex` 或 `--agents agy`。变更在新会话中生效。

需要 [PVE 宿主机规则](skills/pve/SKILL.md) 时单独安装。

```sh
npx skills add chaoyue1998/sc-stack -g -a codex antigravity-cli -s pve -y
```

### agy 原生插件

只用 agy 时也可以直接安装整包，包含基础规则和 PVE Skill，无需再执行 `apply`。

```sh
agy plugin install https://github.com/chaoyue1998/sc-stack
```

从 Skills CLI 切换到原生插件后，执行一次 `apply --agents agy` 可清理已有的托管区。插件由 agy 管理。

## 更新与管理基础规则

用 Skills CLI 全局安装后，`update` 会更新本仓库已安装的 Skills，并自动刷新已接入的规则。未接入或已卸载的目标不会被自动启用。

```sh
node ~/.agents/skills/sc-setup/scripts/setup.ts update
```

如果已单独执行 `npx skills update sc-setup -g -y`，再执行一次 `apply` 刷新规则。

| 操作 | 作用 |
| --- | --- |
| `status` | 检查本机规则、文件冲突和 PVE Skill 的安装情况 |
| `apply` | 应用已安装的规则，重复执行不会叠加 |
| `rollback` | 恢复上一次应用的规则正文，保留当前 Skill 版本 |
| `uninstall` | 移除托管区，保留用户原文和已安装的 Skills |

把命令末尾的 `update` 换成表中的操作即可。托管记录和上一版正文保存在 `~/.config/sc-stack/state.json`，支持 `XDG_CONFIG_HOME`。Codex 支持 `CODEX_HOME`。个人内容请放在托管区外。遇到托管区冲突、软链接或生效中的 Codex 全局覆盖文件时，先检查提示的路径。

## 本地开发

在仓库根目录运行 `npm run setup -- status` 查看状态。`npm ci` 后用 `npm run typecheck` 和 `npm test` 检查类型和端到端行为。测试仅操作临时用户目录。
