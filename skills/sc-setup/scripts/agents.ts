import { execFileSync } from 'node:child_process'
import { accessSync, constants, existsSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { delimiter, isAbsolute, join } from 'node:path'

const home = homedir()
const sharedSkills = join(home, '.agents/skills')
const codex = process.env.CODEX_HOME || join(home, '.codex')
const gemini = join(home, '.gemini')

export const agents = {
  codex: {
    instructions: join(codex, 'AGENTS.md'),
    skills: sharedSkills,
    nativeSkills: [join(codex, 'skills')],
  },
  agy: {
    instructions: join(gemini, 'AGENTS.md'),
    skills: sharedSkills,
    nativeSkills: ['config/skills', 'antigravity-cli/skills', 'skills'].map(dir => join(gemini, dir)),
  },
}

export type Agent = keyof typeof agents
export const names = Object.keys(agents) as Agent[]

export function detected(agent: Agent) {
  if (existsSync(agent === 'codex' ? codex : gemini)) return true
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

type Plugin = { name: string, enabled: boolean, rules?: string[], skills?: string[] }

export function inspect(agent: Agent) {
  const target = agents[agent]
  if (!isAbsolute(target.instructions)) throw new Error(`请使用绝对路径 ${target.instructions}`)
  let plugin: Plugin | undefined
  if (agent === 'agy' && existsSync(join(gemini, 'config/plugins'))) {
    const output = execFileSync('agy', ['plugin', 'list', '--json'], { cwd: home, encoding: 'utf8', timeout: 10000 })
    plugin = (JSON.parse(output) as Plugin[]).find(p => p.name === 'sc-stack' && p.enabled)
  }
  const override = join(codex, 'AGENTS.override.md')
  return {
    override: agent === 'codex' && existsSync(override) && readFileSync(override, 'utf8').trim() ? override : null,
    native: !!plugin?.rules?.includes('AGENTS.md'),
    pve: plugin?.skills?.includes('pve') || [target.skills, ...target.nativeSkills]
      .some(dir => existsSync(join(dir, 'pve/SKILL.md'))),
  }
}
