import { execFileSync } from 'node:child_process'
import { accessSync, constants, existsSync, readFileSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { delimiter, isAbsolute, join } from 'node:path'

const home = homedir()
export const agents = {
  codex: process.env.CODEX_HOME || join(home, '.codex'),
  agy: join(home, '.gemini'),
}

export type Agent = keyof typeof agents
export const names = Object.keys(agents) as Agent[]

export function detected(agent: Agent) {
  if (statSync(agents[agent], { throwIfNoEntry: false })?.isDirectory()) return true
  return (process.env.PATH ?? '').split(delimiter).some(dir => {
    if (!isAbsolute(dir)) return false
    const file = join(dir, agent)
    try {
      accessSync(file, constants.X_OK)
      return statSync(file).isFile()
    } catch {
      return false
    }
  })
}

type Plugin = { name: string, enabled: boolean, rules?: string[], path?: string }

export function checkRuleSource(agent: Agent, base: string) {
  if (agent === 'codex') {
    const override = join(agents.codex, 'AGENTS.override.md')
    if (statSync(override, { throwIfNoEntry: false })?.isFile() && readFileSync(override, 'utf8').trim()) {
      throw new Error(`Codex 全局规则被覆盖，请检查 ${override}`)
    }
    return
  }

  const directory = join(agents.agy, 'config/plugins')
  if (!existsSync(directory)) return
  let output: string
  try {
    output = execFileSync('agy', ['plugin', 'list', '--json'], { cwd: home, encoding: 'utf8', timeout: 10000 })
  } catch (error) {
    if ((error as NodeJS.ErrnoException)?.code === 'ENOENT') return
    throw error
  }
  const plugins: Plugin[] = JSON.parse(output)
  const plugin = plugins.find(p => p.name === 'sc-stack' && p.enabled && p.rules?.includes('AGENTS.md'))
  if (!plugin) return

  const path = join(plugin.path ?? join(directory, plugin.name), 'rules/AGENTS.md')
  const found = existsSync(path)
  if (!plugin.path && !found) {
    if (base) console.warn('sc-stack: agy 未提供插件路径，无法核对插件规则版本。')
    return { path: undefined }
  }
  if (base && (!found || readFileSync(path, 'utf8').trim() !== base)) {
    throw new Error(`agy 插件规则与本地基础规则不一致，请先更新 sc-stack 插件或停用它。请检查 ${path}`)
  }
  return { path }
}
