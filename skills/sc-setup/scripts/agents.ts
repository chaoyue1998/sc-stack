import { homedir } from 'node:os'
import { join } from 'node:path'

type AgentPaths = {
  instructions: string
  skills: string
}

const home = homedir()
const sharedSkills = join(home, '.agents/skills')

export const agents = {
  codex: {
    instructions: join(process.env.CODEX_HOME || join(home, '.codex'), 'AGENTS.md'),
    skills: sharedSkills,
  },
  agy: {
    instructions: join(home, '.gemini/AGENTS.md'),
    skills: sharedSkills,
  },
} satisfies Record<string, AgentPaths>

export type Agent = keyof typeof agents
