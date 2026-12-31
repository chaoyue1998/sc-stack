# sc-stack

大道至简，重剑无锋

## 安装

```sh
npx skills add chaoyue1998/sc-stack -g --skill sc-setup sc-test
```

- [sc-setup](skills/sc-setup/SKILL.md) 管理[全局基础规则](skills/sc-setup/references/base.md)，保留核心理念、开发规范和按需验证的判断。
- [sc-test](skills/sc-test/SKILL.md) 提供黑盒测试和验收规范。设计、编写或执行测试前加载，包括开发中途转入测试的情况。仅检查代码时无需加载。
- [sc-ops](skills/sc-ops/SKILL.md) 适用于生产服务器、宿主机（含 PVE）、虚拟机和容器运维，可用 `npx skills add chaoyue1998/sc-stack -g --skill sc-ops` 独立安装。

### agy 原生插件

Antigravity CLI 也支持直接安装整包。插件自带基础规则、`sc-test` 和 `sc-ops`，无需执行 `apply`。

```sh
agy plugin install https://github.com/chaoyue1998/sc-stack
```

从 Skills CLI 切换到插件后，可执行一次 `apply --agents agy` 清理旧的托管区。原生插件由 agy 管理。

## 更新

从旧版升级时，先运行上方安装命令补齐 `sc-test`，再执行 `apply`。如果装过 `pve`，先安装更名后的 `sc-ops`，再用 `npx skills remove pve -g` 移除旧技能。

后续用 Skills CLI 更新已全局安装的 Skills。

```sh
npx skills update -g --source chaoyue1998/sc-stack -y
```

更新技能不会改动全局 `AGENTS.md`。如果基础规则有变化，重新执行 `apply`，沿用原来的 `--agents` 参数。

## 管理基础规则

`apply` 默认自动检测本机的 Agent。要限定目标，先用 `--help` 查看可选名称，再用 `--agents <名称>` 指定。变更在新会话中生效。

```sh
node ~/.agents/skills/sc-setup/scripts/setup.ts --help
node ~/.agents/skills/sc-setup/scripts/setup.ts apply
node ~/.agents/skills/sc-setup/scripts/setup.ts status
```

| 操作 | 作用 |
| --- | --- |
| `status` | 查看规则接入状态、待应用变更和文件冲突 |
| `apply` | 应用本地规则，重复执行不会叠加 |
| `rollback` | 恢复上一次应用的正文，保留当前 Skill 版本 |
| `uninstall` | 移除托管区，保留用户原文和已安装的 Skills |

个人内容请放在托管区外。托管记录和上一版正文保存在 `~/.config/sc-stack/state.json`，支持 `XDG_CONFIG_HOME`。Codex 支持 `CODEX_HOME`。

