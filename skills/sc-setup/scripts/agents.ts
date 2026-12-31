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

export function hasPluginRules(agent: Agent, base: string) {
  const directory = join(agents.agy, 'config/plugins')
  if (agent !== 'agy' || !existsSync(directory)) return false
  let output: string
  try {
    output = execFileSync('agy', ['plugin', 'list', '--json'], { cwd: home, encoding: 'utf8', timeout: 10000 })
  } catch (error) {
    if ((error as NodeJS.ErrnoException)?.code === 'ENOENT') return false
    throw error
  }
  const plugins: Plugin[] = JSON.parse(output)
  const plugin = plugins.find(p => p.name === 'sc-stack' && p.enabled && p.rules?.includes('AGENTS.md'))
  if (!plugin) return false
  if (!base) return true

  const file = join(plugin.path ?? join(directory, plugin.name), 'rules/AGENTS.md')
  if (!plugin.path && !existsSync(file)) {
    console.warn('sc-stack: agy 未提供插件路径，无法核对插件规则版本。')
  } else if (!existsSync(file) || readFileSync(file, 'utf8').trim() !== base) {
    throw new Error(`agy 插件规则与本地基础规则不一致，请先更新 sc-stack 插件或停用它。请检查 ${file}`)
  }
  return true
}
