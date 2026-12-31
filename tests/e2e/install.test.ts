import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { chmodSync, cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, dirname, join } from 'node:path'
import { test, type TestContext } from 'node:test'

const root = join(import.meta.dirname, '../..')
const source = join(root, 'skills')
const names = readdirSync(source, { withFileTypes: true })
  .filter(entry => entry.isDirectory())
  .map(entry => entry.name)
const files = readdirSync(source, { recursive: true, encoding: 'utf8' })
  .filter(path => statSync(join(source, path)).isFile())
  .map(path => ({ path, content: readFileSync(join(source, path)) }))
const base = readFileSync(join(source, 'sc-setup/references/base.md'), 'utf8').trimEnd()

function fixture(t: TestContext, packaged = false) {
  const home = mkdtempSync(join(tmpdir(), 'sc-stack-'))
  t.after(() => rmSync(home, { recursive: true, force: true }))
  const cwd = packaged ? join(home, 'npm/node_modules/sc-stack') : root
  if (packaged) {
    for (const path of ['package.json', 'cli.js', 'skills']) {
      cpSync(join(root, path), join(cwd, path), { recursive: true })
    }
    symlinkSync(join(root, 'node_modules'), join(home, 'node_modules'), 'dir')
  }

  function config(dir: string) {
    const file = join(home, dir, 'AGENTS.md')
    const personal = `请保留我的 ${dir} 个人规则。`
    mkdirSync(join(home, dir))
    writeFileSync(file, personal)
    return { file, personal }
  }

  const skills = join(home, '.agents', 'skills')
  const configHome = join(home, '.config')
  function install(...args: string[]) {
    const stdout = execFileSync('npx', ['-y', '.', ...args], {
      cwd,
      encoding: 'utf8',
      env: {
        PATH: process.env.PATH,
        HOME: home,
        XDG_CONFIG_HOME: configHome,
        CODEX_HOME: join(home, '.codex'),
        DISABLE_TELEMETRY: '1',
        npm_config_cache: join(home, '.npm'),
        npm_config_offline: 'true',
      },
      timeout: 30_000,
    })

    for (const name of names) {
      const content = readFileSync(join(skills, name, 'SKILL.md'), 'utf8')
      assert.match(content, new RegExp(`^name: +['"]?${name}['"]? *$`, 'm'))
    }
    for (const { path, content } of files) {
      assert.deepEqual(readFileSync(join(skills, path)), content, path)
    }
    return stdout
  }

  return { configHome, skills, codex: config('.codex'), agy: config('.gemini'), install }
}

function applied({ file, personal }: { file: string, personal: string }) {
  const content = readFileSync(file, 'utf8')
  assert.ok(content.includes(personal), file)
  assert.ok(base && content.includes(base), file)
  return content
}

test('npx 全局安装技能和开发规则，重复执行补回缺失技能并保留个人规则', t => {
  const { skills, codex, agy, install } = fixture(t)
  install()
  const first = [applied(codex), applied(agy)]
  rmSync(join(skills, names[0]), { recursive: true })
  install()
  assert.deepEqual([applied(codex), applied(agy)], first)
})

test('npx --agents codex 仅更新 Codex 规则，保留 Antigravity 规则原文', t => {
  const { codex, agy, install } = fixture(t)
  install('--agents', 'codex')
  applied(codex)
  assert.equal(readFileSync(agy.file, 'utf8'), agy.personal)
})

test('npx 首次安装和仅刷新 Codex 时分别显示技能和规则结果', t => {
  const { codex, agy, install } = fixture(t)
  const initial = install()
  const rules = [applied(codex), applied(agy)]
  const refresh = install('--agents', 'codex')
  assert.deepEqual([applied(codex), applied(agy)], rules)
  assert.deepEqual({ initial, refresh }, {
    initial: `sc-stack

  技能   已安装 ${names.length} 个
  Codex  已应用全局规则
  agy    已应用全局规则

开启新会话后生效。
`,
    refresh: `sc-stack

  技能   已刷新 ${names.length} 个
  Codex  全局规则未变

开启新会话后生效。
`,
  })
})

test('npx 从 node_modules 中的实际包目录安装技能和规则', t => {
  const { codex, agy, install } = fixture(t, true)
  install()
  applied(codex)
  applied(agy)
})

test('npx 遇到 Codex 覆盖规则时退出失败，保留已有技能和两端个人规则', t => {
  const { skills, codex, agy, install } = fixture(t)
  const override = join(dirname(codex.file), 'AGENTS.override.md')
  const skill = join(skills, 'sc-test/SKILL.md')
  const previous = '---\nname: sc-test\ndescription: 旧版测试技能\n---\n'
  mkdirSync(dirname(skill), { recursive: true })
  writeFileSync(skill, previous)
  writeFileSync(override, '现有覆盖规则')
  assert.throws(() => install('--agents', 'codex', 'agy'),
    error => error instanceof Error && 'status' in error && Number(error.status) > 0)
  assert.equal(readFileSync(skill, 'utf8'), previous)
  assert.deepEqual(readdirSync(skills), ['sc-test'])
  assert.equal(readFileSync(override, 'utf8'), '现有覆盖规则')
  for (const { file, personal } of [codex, agy]) assert.equal(readFileSync(file, 'utf8'), personal)
})

function existingSkill(skills: string, dir: string) {
  const skill = join(skills, dir, 'SKILL.md')
  const previous = `---\nname: ${basename(dir)}\ndescription: 个人技能\n---\n`
  mkdirSync(dirname(skill), { recursive: true })
  writeFileSync(skill, previous)
  return { skill, previous }
}

function assertFailedInstall({ skills, codex, agy, install }: ReturnType<typeof fixture>, dir: string) {
  const { skill, previous } = existingSkill(skills, dir)
  const before = readdirSync(skills, { recursive: true })
  assert.throws(() => install('--agents', 'codex'),
    error => error instanceof Error && 'status' in error && Number(error.status) > 0)
  assert.deepEqual(readdirSync(skills, { recursive: true }), before)
  assert.equal(readFileSync(skill, 'utf8'), previous)
  for (const { file, personal } of [codex, agy]) assert.equal(readFileSync(file, 'utf8'), personal)
}

test('npx 遇到只读配置目录时退出失败，保留已有技能和规则', { skip: !process.getuid?.() }, t => {
  const setup = fixture(t)
  mkdirSync(setup.configHome, { mode: 0o555 })
  try {
    assertFailedInstall(setup, 'sc-test')
  } finally {
    chmodSync(setup.configHome, 0o755)
  }
})

test('npx 遇到同名技能分类目录时退出失败，保留个人子技能和规则', t => {
  assertFailedInstall(fixture(t), 'sc-test/nested')
})

test('npx 遇到只读旧技能时退出失败，其余技能和规则保持不变', { skip: !process.getuid?.() }, t => {
  const setup = fixture(t)
  const locked = existingSkill(setup.skills, 'sc-test')
  const personal = existingSkill(setup.skills, 'personal-skill')
  chmodSync(locked.skill, 0o444)
  chmodSync(dirname(locked.skill), 0o555)
  try {
    assertFailedInstall(setup, 'sc-review')
    for (const { skill, previous } of [locked, personal]) assert.equal(readFileSync(skill, 'utf8'), previous)
  } finally {
    chmodSync(dirname(locked.skill), 0o755)
    chmodSync(locked.skill, 0o644)
  }
})
