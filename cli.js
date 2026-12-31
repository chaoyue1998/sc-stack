#!/usr/bin/env node
import { execFileSync } from 'node:child_process'
import { accessSync, constants, cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, renameSync, rmSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

function install(changes, { read, commit }) {
  const agents = join(homedir(), '.agents')
  const root = join(agents, 'skills')
  const stateHome = process.env.XDG_STATE_HOME
  const lock = stateHome ? join(stateHome, 'skills/.skill-lock.json') : join(agents, '.skill-lock.json')
  const before = read(lock)
  const names = readdirSync(join(import.meta.dirname, 'skills'), { withFileTypes: true })
    .filter(entry => entry.isDirectory())
    .map(entry => entry.name)

  mkdirSync(root, { recursive: true })
  const stage = mkdtempSync(join(root, '.sc-stack-'))
  const moves = []
  function move(from, to) {
    renameSync(from, to)
    moves.push([from, to])
  }

  try {
    const stagedLock = join(stage, '.agents/.skill-lock.json')
    if (before !== null) cpSync(lock, stagedLock)
    const skills = fileURLToPath(import.meta.resolve('skills/bin/cli.mjs'))
    execFileSync(process.execPath, [skills, 'add', './skills', '-g', '-a', 'codex', 'antigravity-cli', '-s', '*', '-y', '--json'], {
      cwd: import.meta.dirname, stdio: 'pipe', env: { ...process.env, HOME: stage, XDG_STATE_HOME: '' },
    })
    const after = read(stagedLock)
    if (!after) throw new Error('技能安装记录缺失')
    const stagedSkills = join(stage, '.agents/skills')
    for (const name of names) {
      if (!existsSync(join(stagedSkills, name, 'SKILL.md'))) throw new Error(`未安装技能 ${name}`)
      const dir = join(root, name)
      if (!existsSync(dir)) continue
      accessSync(dir, constants.W_OK)
      if (!existsSync(join(dir, 'SKILL.md')) && readdirSync(dir).length) {
        throw new Error(`技能目录已被其他内容占用，请检查 ${dir}`)
      }
    }
    for (const name of names) {
      const target = join(root, name)
      if (existsSync(target)) move(target, join(stage, name))
      move(join(stagedSkills, name), target)
    }
    commit([...changes, { path: lock, before, after }])
    moves.length = 0
  } finally {
    for (const [from, to] of moves.reverse()) renameSync(to, from)
    rmSync(stage, { recursive: true, force: true })
  }
  console.log(`已安装 ${names.length} 个技能。`)
}

const temp = mkdtempSync(join(tmpdir(), 'sc-stack-'))
try {
  cpSync(join(import.meta.dirname, 'skills/sc-setup'), temp, { recursive: true })
  const rules = await import(pathToFileURL(join(temp, 'scripts/setup.ts')))
  const args = process.argv.slice(2)
  const [flag, ...agents] = args
  if (args.length && (flag !== '--agents' || !agents.length || agents.some(name => !rules.names.includes(name)))) {
    console.log(`用法：npx -y chaoyue1998/sc-stack [--agents ${rules.names.join(' ')}]`)
    process.exitCode = ['-h', '--help'].includes(flag) ? 0 : 1
  } else {
    rules.setup(['apply', ...args], changes => install(changes, rules))
  }
} finally {
  rmSync(temp, { recursive: true, force: true })
}
