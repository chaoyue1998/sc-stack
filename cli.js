#!/usr/bin/env node
import { spawnSync } from 'node:child_process'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { names } from './skills/sc-setup/scripts/agents.ts'

function run(script, ...args) {
  const result = spawnSync(process.execPath, [script, ...args], { cwd: import.meta.dirname, stdio: 'inherit' })
  if (result.error) throw result.error
  if (result.status !== 0) process.exit(result.status ?? 1)
}

const args = process.argv.slice(2)
const [flag, ...agents] = args
if (args.length && (flag !== '--agents' || !agents.length || agents.some(name => !names.includes(name)))) {
  console.log(`用法：npx -y chaoyue1998/sc-stack [--agents ${names.join(' ')}]`)
  process.exit(['-h', '--help'].includes(flag) ? 0 : 1)
}

const skills = fileURLToPath(import.meta.resolve('skills/bin/cli.mjs'))
run(skills, 'add', './skills', '-g', '-a', 'codex', 'antigravity-cli', '-s', '*', '-y')
run(join(homedir(), '.agents/skills/sc-setup/scripts/setup.ts'), 'apply', ...args)
