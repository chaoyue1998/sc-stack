# sc-stack

一份可独立分发的 Agent Skills 仓库，面向 macOS 和 Linux 上的 Codex 与 Antigravity CLI。

内置[基础规则](skills/sc-setup/references/base.md)，涵盖开发约定、黑盒测试和验收要求。只需维护这一份文件，`rules/AGENTS.md` 通过相对软链接引用它。

启用 agy 原生插件后，基础规则随插件加载。用 Skills CLI 安装时，`sc-setup` 会附带这份规则供查阅。安装不会改写现有全局配置，跨设备自动同步尚未实现。

[PVE 宿主机规则](skills/pve/SKILL.md) 作为独立的 `pve` Skill 按需加载，适用于宿主机运维及通过 PVE 管理虚拟机和 LXC 容器的任务。

## 目录

```text
sc-stack/
├── plugin.json                    agy 原生插件清单
├── rules/AGENTS.md                指向同一份 base.md
└── skills/
    ├── pve/
    │   └── SKILL.md               PVE 宿主机规则
    └── sc-setup/
        ├── SKILL.md               标准 Skill 入口
        ├── agents/openai.yaml     Codex 展示信息
        ├── references/base.md     公开常驻规则的唯一来源
        └── scripts/
            ├── stack.ts           个人配置与本机选择的类型
            └── agents.ts          Agent 路径映射
```

每个 Skill 自带运行所需的文件，允许只安装其中一个。新增能力直接放到 `skills/<名称>/SKILL.md`，需要时再添加参考文档和脚本。适配新工具时先补充 [路径映射](skills/sc-setup/scripts/agents.ts)。

## 配置边界

公开仓库分发通用能力。个人配置计划由独立的私有 Git 仓库管理，每台设备选择自己的 Profile。登录凭据和密钥留在本机。

| 个人仓库中的约定路径 | 用途 |
| --- | --- |
| `stack.json` | 声明规则名称、触发描述与目标设备别名 |
| `rules/AGENTS.md` | 个人常驻规则 |
| `rules/<名称>.md` | 按模式加载的规则正文 |
| `devices/<名称>.md` | 目标设备档案，包括通过 SSH 操作的远端 |
| `skills/<名称>/SKILL.md` | 私有技能 |
| `profiles/<名称>.json` | 选择本机启用的规则、设备和技能 |

[Stack 类型](skills/sc-setup/scripts/stack.ts) 描述三种加载意图。`always` 常驻，`auto` 由任务触发，`manual` 由用户点名。设备档案跟随操作目标，和任务类型独立匹配。具体加载与同步机制留待后续实现。

## 分发和检查

两种入口共用同一组 Skills，按需选择一种。

**Codex 和 Antigravity CLI 共用**，通过 Skills CLI 全局安装。

```sh
npx skills add chaoyue1998/sc-stack -g -a codex antigravity-cli
```

**Antigravity 原生插件**，通过 agy 安装。

```sh
agy plugin install https://github.com/chaoyue1998/sc-stack
```

本地开发时，可在仓库根目录用 `.` 替换命令中的仓库名或 URL。

在仓库根目录检查类型和插件清单，不安装到 Agent。

```sh
npm ci
npm run typecheck
agy plugin validate --strict .
```
