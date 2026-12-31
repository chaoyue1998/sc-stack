import { homedir } from 'node:os'
import { isAbsolute, join } from 'node:path'
import { agents, detected, hasPluginRules, names, type Agent } from './agents.ts'
import { applyRule, commit, inspectFile, read, removeRule, type Change, type Entry } from './rules.ts'

export { names, read, commit }

const help = `node setup.ts <操作> [--agents <名称> ...]

可选目标  ${names.join('、')}

  status     查看基础规则的接入状态
  apply      接入或刷新基础规则
  rollback   恢复上一次应用的规则正文
  uninstall  移除托管区，保留用户内容和已安装的 Skills`

const config = process.env.XDG_CONFIG_HOME || join(homedir(), '.config')
const stateFile = join(config, 'sc-stack/state.json')
const baseFile = join(import.meta.dirname, '../references/base.md')
type State = Partial<Record<Agent, Entry>>

function main(argv: string[], save: typeof commit) {
  const [action = 'status', flag, ...args] = argv
  if (action === '-h' || action === '--help') return console.log(help)
  if (!['status', 'apply', 'rollback', 'uninstall'].includes(action)
    || (flag !== undefined && (flag !== '--agents' || !args.length))
    || args.some(arg => !Object.hasOwn(agents, arg))) throw new Error(help)

  if (!isAbsolute(config)) throw new Error('XDG_CONFIG_HOME 必须是绝对路径')
  const original = read(stateFile)
  const state: State = JSON.parse(original ?? '{}')
  const managedOnly = action === 'uninstall' || action === 'rollback'
  const selected = names.filter(key => {
    if (args.length && !args.includes(key)) return false
    if (managedOnly) return !!state[key]
    return args.length > 0 || !!state[key] || detected(key)
  })
  if (!selected.length) {
    if (managedOnly) return console.log('没有已托管的规则。')
    throw new Error(`未检测到 Agent，请用 --agents 指定 ${names.join(' 或 ')}`)
  }
  const base = managedOnly ? '' : read(baseFile)?.trim()
  if (base === undefined) throw new Error(`找不到基础规则 ${baseFile}`)

  const changes: Change[] = []
  const messages: string[] = []
  for (const agent of selected) {
    const directory = agents[agent]
    if (!isAbsolute(directory)) throw new Error(`请使用绝对路径 ${directory}`)
    const path = join(directory, 'AGENTS.md')
    const old = state[agent]
    const before = inspectFile(path, old)
    if (action === 'uninstall' && old) {
      changes.push(removeRule(old, before!))
      delete state[agent]
      messages.push(`${agent}  已移除托管区  ${path}`)
      continue
    }
    const override = join(directory, 'AGENTS.override.md')
    if (agent === 'codex' && read(override)?.trim()) throw new Error(`Codex 全局规则被覆盖，请检查 ${override}`)
    const native = hasPluginRules(agent, base)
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
        if (action === 'rollback') delete state[agent].previous
        changes.push(change)
        status = action === 'apply' ? '已应用' : '已回滚'
      }
    }
    if (native && base && (old ? old.original : before)?.includes(base)) {
      status += '（原文件也有相同规则，已保留原文）'
    }
    messages.push(`${agent}  ${status}  ${path}`)
  }

  if (changes.length) {
    const after = Object.keys(state).length ? JSON.stringify(state, null, 2) + '\n' : null
    changes.push({ path: stateFile, before: original, after })
  }
  save(changes)
  console.log(messages.join('\n'))
  if (changes.length) console.log('请在新会话中使用变更。')
}

export function setup(argv: string[], save = commit) {
  try {
    process.umask(0o077)
    main(argv, save)
  } catch (error) {
    console.error('sc-stack:', error instanceof Error ? error.message : error)
    process.exitCode = 1
  }
}

if (import.meta.main) setup(process.argv.slice(2))
