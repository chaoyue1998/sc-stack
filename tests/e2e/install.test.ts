import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'

test('npx 全局安装技能和开发规则，重复执行补回缺失技能并保留个人规则', (t) => {
  const home = mkdtempSync(join(tmpdir(), 'sc-stack-'))
  t.after(() => rmSync(home, { recursive: true, force: true }))

  const configs = ['.codex', '.gemini'].map((dir) => {
    const file = join(home, dir, 'AGENTS.md')
    const personal = `请保留我的 ${dir} 个人规则。`
    mkdirSync(join(home, dir))
    writeFileSync(file, personal)
    return { file, personal }
  })

  const skills = join(home, '.agents', 'skills')
  function install() {
    execFileSync('npx', ['-y', '.'], {
      cwd: join(import.meta.dirname, '../..'),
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

    const files = ['sc-setup', 'sc-test', 'sc-ops', 'sc-review', 'sc-agent', 'sc-perf'].map((name) => {
      const content = readFileSync(join(skills, name, 'SKILL.md'), 'utf8')
      assert.match(content, new RegExp(`^name: +['"]?${name}['"]? *$`, 'm'))
      return content
    })
    const evaluation = readFileSync(join(skills, 'sc-agent', 'references', 'evaluation.md'), 'utf8')
    assert.ok(evaluation.trim())
    const rules = configs.map(({ file, personal }) => {
      const content = readFileSync(file, 'utf8')
      assert.ok(content.includes(personal), file)
      assert.match(content, /\bsc-test\b/)
      return content
    })
    return { files, evaluation, rules }
  }

  const first = install()
  rmSync(join(skills, 'sc-test'), { recursive: true })
  assert.deepEqual(install(), first)
})
