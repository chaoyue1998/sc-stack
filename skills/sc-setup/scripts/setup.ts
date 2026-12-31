import { homedir } from 'node:os'
import { isAbsolute, join } from 'node:path'
import { agents, detected, names, pluginRules, type Agent } from './agents.ts'
import { applyRule, commit, inspectFile, read, removeRule, type Change, type Entry } from './rules.ts'

export { names, read, commit }

const help = `node scripts/setup.ts <操作> [--agents <名称> ...]

可选目标  ${names.join('、')}

  status     检查规则来源、更新和冲突
  apply      应用或刷新全局规则
  rollback   恢复上一版托管规则
  uninstall  移除托管规则，保留个人内容和已安装的技能`

const config = process.env.XDG_CONFIG_HOME || join(homedir(), '.config')
const stateFile = join(config, 'sc-stack/state.json')
const baseFile = join(import.meta.dirname, '../references/base.md')
type State = Partial<Record<Agent, Entry>>
type Result = { agent: Agent, status: string, path?: string }

function saveRules(changes: Change[], results: Result[]) {
  commit(changes)
  for (const { agent, status, path } of results) console.log([agent, status, path].filter(Boolean).join('  '))
  if (changes.length) console.log('开启新会话后生效。')
}

function main(argv: string[], save: typeof saveRules) {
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
  const results: Result[] = []
  for (const agent of selected) {
    const directory = agents[agent]
    if (!isAbsolute(directory)) throw new Error(`请使用绝对路径 ${directory}`)
    const path = join(directory, 'AGENTS.md')
    const old = state[agent]
    const before = inspectFile(path, old)
    if (action === 'uninstall' && old) {
      changes.push(removeRule(old, before!))
      delete state[agent]
      results.push({ agent, status: '已移除托管区', path })
      continue
    }
    const override = join(directory, 'AGENTS.override.md')
    if (agent === 'codex' && read(override)?.trim()) throw new Error(`Codex 全局规则被覆盖，请检查 ${override}`)
    const native = pluginRules(agent, base)
    if (native) {
      if (action === 'apply' && old) {
        changes.push(removeRule(old, before!))
        delete state[agent]
      }
      let status = state[agent] ? '插件已启用，请执行 apply 清理重复规则' : '全局规则由插件加载'
      if (base && (old ? old.original : before)?.includes(base)) {
        status += '（原文件也有相同规则，已保留原文）'
      }
      results.push({ agent, status, path: state[agent] ? path : native.path })
      continue
    }

    let status = old ? (old.body === base ? '已接入' : '有可应用的更新') : '未接入'
    if (action === 'apply' || action === 'rollback') {
      const body = action === 'apply' ? base : old?.previous
      if (body === undefined) {
        status = '没有可回滚的托管版本'
      } else if (old?.body === body) {
        status = '全局规则未变'
      } else {
        const { entry, change } = applyRule(path, before, old, body)
        state[agent] = entry
        changes.push(change)
        if (action === 'rollback') {
          delete state[agent].previous
          status = '已回滚'
        } else {
          status = old ? '已更新全局规则' : '已应用全局规则'
        }
      }
    }
    results.push({ agent, status, path })
  }

  if (changes.length) {
    const after = Object.keys(state).length ? JSON.stringify(state, null, 2) + '\n' : null
    changes.push({ path: stateFile, before: original, after })
  }
  save(changes, results)
}

export function setup(argv: string[], save = saveRules) {
  try {
    process.umask(0o077)
    main(argv, save)
  } catch (error) {
    console.error('sc-stack:', error instanceof Error ? error.message : error)
    process.exitCode = 1
  }
}

if (import.meta.main) setup(process.argv.slice(2))
