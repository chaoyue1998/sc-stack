import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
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

function fixture(t: TestContext) {
  const home = mkdtempSync(join(tmpdir(), 'sc-stack-'))
  t.after(() => rmSync(home, { recursive: true, force: true }))

  function config(dir: string) {
    const file = join(home, dir, 'AGENTS.md')
    const personal = `请保留我的 ${dir} 个人规则。`
    mkdirSync(join(home, dir))
    writeFileSync(file, personal)
    return { file, personal }
  }

  const skills = join(home, '.agents', 'skills')
  function install(...args: string[]) {
    execFileSync('npx', ['-y', '.', ...args], {
      cwd: root,
      env: {
        PATH: process.env.PATH,
        HOME: home,
        XDG_CONFIG_HOME: join(home, '.config'),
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
  }

  return { skills, codex: config('.codex'), agy: config('.gemini'), install }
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
