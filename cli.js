#!/usr/bin/env node
import { execFileSync } from 'node:child_process'
import { accessSync, constants, cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, renameSync, rmSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

function install(changes, results, { read, commit }) {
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
  let refreshed = 0
  const done = []
  try {
    const stagedLock = join(stage, '.agents/.skill-lock.json')
    if (before !== null) cpSync(lock, stagedLock)
    const skills = fileURLToPath(import.meta.resolve('skills/bin/cli.mjs'))
    execFileSync(process.execPath, [skills, 'add', './skills', '-g', '-a', 'codex', 'antigravity-cli', '-s', '*', '-y', '--json'], {
      cwd: import.meta.dirname, stdio: 'pipe', env: { ...process.env, HOME: stage, XDG_STATE_HOME: '' },
    })
    const after = read(stagedLock)
    if (!after) throw new Error('技能安装记录缺失')

    const moves = []
    for (const name of names) {
      const source = join(stage, '.agents/skills', name)
      const target = join(root, name)
      if (!existsSync(join(source, 'SKILL.md'))) throw new Error(`未安装技能 ${name}`)
      if (existsSync(target)) {
        accessSync(target, constants.W_OK)
        if (existsSync(join(target, 'SKILL.md'))) refreshed++
        else if (readdirSync(target).length) throw new Error(`技能目录已被其他内容占用，请检查 ${target}`)
        moves.push([target, join(stage, name)])
      }
      moves.push([source, target])
    }
    for (const move of moves) {
      renameSync(...move)
      done.push(move)
    }
    commit([...changes, { path: lock, before, after }])
    done.length = 0
  } finally {
    for (const [from, to] of done.reverse()) renameSync(to, from)
    rmSync(stage, { recursive: true, force: true })
  }
  const added = names.length - refreshed
  const summary = [added && `已安装 ${added} 个`, refreshed && `已刷新 ${refreshed} 个`].filter(Boolean).join('，')
  console.log(`sc-stack\n\n  技能   ${summary}`)
  for (const { agent, status } of results) {
    const label = agent === 'codex' ? 'Codex' : agent
    console.log(`  ${label.padEnd(5)}  ${status}`)
  }
  console.log('\n开启新会话后生效。')
}

const temp = mkdtempSync(join(tmpdir(), 'sc-stack-'))
try {
  cpSync(join(import.meta.dirname, 'skills/sc-setup'), temp, { recursive: true })
  const rules = await import(pathToFileURL(join(temp, 'scripts/setup.ts')))
  const agents = rules.parseAgents(process.argv.slice(2))
  if (!agents) {
    console.log(`npx -y chaoyue1998/sc-stack [--agents <名称> ...]

安装或更新全部技能，默认给检测到的工具应用全局规则。
--agents  只限定全局规则的目标，可选 ${rules.names.join('、')}。`)
    process.exitCode = ['-h', '--help'].includes(process.argv[2]) ? 0 : 1
  } else {
    rules.setup('apply', agents, (changes, results) => install(changes, results, rules))
  }
} finally {
  rmSync(temp, { recursive: true, force: true })
}
