import { execFileSync } from 'node:child_process'
import { existsSync, realpathSync } from 'node:fs'
import { homedir } from 'node:os'
import { isAbsolute, join } from 'node:path'
import { agents, detected, inspect, names, type Agent } from './agents.ts'
import { applyRule, commit, inspectFile, read, removeRule, type Change, type Entry } from './rules.ts'

const help = `node setup.ts <操作> [--agents codex agy]

  status     查看基础规则与 PVE Skill 状态
  apply      接入或刷新基础规则
  update     通过 Skills CLI 更新已安装的 sc-stack Skills 并刷新规则
  rollback   恢复上一次应用的规则正文
  uninstall  移除托管区，保留用户内容和已安装的 Skills`

const config = process.env.XDG_CONFIG_HOME || join(homedir(), '.config')
const stateFile = join(config, 'sc-stack/state.json')
const baseFile = join(import.meta.dirname, '../references/base.md')
type State = Partial<Record<Agent, Entry>>

function update(selected: Agent[]) {
  const script = join(agents.codex.skills, 'sc-setup/scripts/setup.ts')
  if (!existsSync(script) || realpathSync(script) !== realpathSync(import.meta.filename)) {
    throw new Error('update 仅适用于全局安装的 sc-setup。本地仓库更新后请执行 apply。')
  }
  execFileSync('npx', ['--yes', 'skills', 'update', '-g', '--source', 'chaoyue1998/sc-stack', '-y'], {
    cwd: homedir(), stdio: 'inherit',
  })
  if (!selected.length) return console.log('未托管任何 Agent，仅更新 Skills。')
  execFileSync(process.execPath, [script, 'apply', '--agents', ...selected], { cwd: homedir(), stdio: 'inherit' })
}

function main() {
  const [action = 'status', flag, ...args] = process.argv.slice(2)
  if (action === '-h' || action === '--help') return console.log(help)
  if (!['status', 'apply', 'update', 'rollback', 'uninstall'].includes(action)
    || (flag !== undefined && (flag !== '--agents' || !args.length))
    || args.some(arg => !Object.hasOwn(agents, arg))) throw new Error(help)

  if (!isAbsolute(config)) throw new Error('XDG_CONFIG_HOME 必须是绝对路径')
  const original = read(stateFile)
  const state: State = JSON.parse(original ?? '{}')
  const selected = names.filter(key => {
    if (args.length && !args.includes(key)) return false
    if (action === 'update' || action === 'uninstall' || action === 'rollback') return !!state[key]
    return args.length > 0 || !!state[key] || detected(key)
  })
  if (!selected.length) {
    if (action === 'update') return update([])
    if (action === 'uninstall' || action === 'rollback') return console.log('没有已托管的规则。')
    throw new Error('未检测到 Agent，请用 --agents 指定 codex 或 agy')
  }
  const base = action === 'uninstall' ? '' : read(baseFile)?.trim()
  if (base === undefined) throw new Error(`找不到基础规则 ${baseFile}`)

  const changes: Change[] = []
  const messages: string[] = []
  for (const agent of selected) {
    const path = agents[agent].instructions
    const old = state[agent]
    const before = inspectFile(path, old)
    if (action === 'uninstall' && old) {
      changes.push(removeRule(old, before!))
      delete state[agent]
      messages.push(`${agent}  已移除托管区  ${path}`)
      continue
    }
    const { override, native, pve } = inspect(agent)
    if (override) throw new Error(`Codex 全局规则被覆盖，请检查 ${override}`)
    let status = old ? (old.body === base ? '已接入' : '有可应用的更新') : '未接入'

    if (action === 'apply' && native && old) {
      changes.push(removeRule(old, before!))
      delete state[agent]
      status = '由 agy 插件加载'
    } else if (native) {
      status = old ? '插件已启用，请执行 apply 清理重复规则' : '由 agy 插件加载'
    } else if (action === 'apply' || action === 'rollback') {
      const body = action === 'apply' ? base : old?.previous
      if (body === undefined) {
        status = '没有可回滚的托管版本'
      } else if (old?.body !== body) {
        const { entry, change } = applyRule(path, before, old, body)
        state[agent] = entry
        changes.push(change)
        status = action === 'apply' ? '已应用' : '已回滚'
      }
    }
    if (native && base && (old ? old.original : before)?.includes(base)) {
      status += '（原文件也有相同规则，已保留原文）'
    }
    messages.push(`${agent}  ${status}  ${path}  PVE ${pve ? '已安装' : '未安装（可选）'}`)
  }

  if (action === 'update') return update(selected)
  if (changes.length) {
    const after = Object.keys(state).length ? JSON.stringify(state, null, 2) + '\n' : null
    changes.push({ path: stateFile, before: original, after })
    commit(changes)
  }
  console.log(messages.join('\n'))
  if (changes.length) console.log('请在新会话中使用变更。')
}

try {
  process.umask(0o077)
  main()
} catch (error) {
  console.error('sc-stack:', error instanceof Error ? error.message : error)
  process.exitCode = 1
}
