import { execFileSync } from 'node:child_process'
import { accessSync, constants, existsSync } from 'node:fs'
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
  if (existsSync(agents[agent])) return true
  return (process.env.PATH ?? '').split(delimiter).some(dir => {
    if (!isAbsolute(dir)) return false
    try {
      accessSync(join(dir, agent), constants.X_OK)
      return true
    } catch {
      return false
    }
  })
}

type Plugin = { name: string, enabled: boolean, rules?: string[] }

export function hasPluginRules(agent: Agent) {
  if (agent !== 'agy' || !existsSync(join(agents.agy, 'config/plugins'))) return false
  let output: string
  try {
    output = execFileSync('agy', ['plugin', 'list', '--json'], { cwd: home, encoding: 'utf8', timeout: 10000 })
  } catch (error) {
    if ((error as NodeJS.ErrnoException)?.code === 'ENOENT') return false
    throw error
  }
  const plugins: Plugin[] = JSON.parse(output)
  return plugins.some(p => p.name === 'sc-stack' && p.enabled && p.rules?.includes('AGENTS.md'))
}
