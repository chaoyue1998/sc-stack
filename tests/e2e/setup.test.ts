import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test, type TestContext } from 'node:test'

const first = '示例规则 A'
const second = '示例规则 B'
const read = (file: string) => readFileSync(file, 'utf8')

function fixture(t: TestContext, customHome = false) {
  const home = mkdtempSync(join(tmpdir(), 'sc stack '))
  t.after(() => rmSync(home, { recursive: true, force: true }))
  const skill = join(home, '.agents/skills/sc-setup')
  cpSync(join(import.meta.dirname, '../../skills/sc-setup'), skill, { recursive: true, dereference: true })
  const base = join(skill, 'references/base.md')
  writeFileSync(base, first + '\n')
  const codexHome = join(home, customHome ? 'custom codex' : '.codex')
  const codex = join(codexHome, 'AGENTS.md')
  const agy = join(home, '.gemini/AGENTS.md')
  const env: NodeJS.ProcessEnv = { HOME: home, XDG_CONFIG_HOME: join(home, '.config'), PATH: join(home, 'bin') }
  if (customHome) env.CODEX_HOME = codexHome

  function run(ok: boolean, ...args: string[]) {
    const result = spawnSync(process.execPath, [join(skill, 'scripts/setup.ts'), ...args], {
      cwd: home, env, encoding: 'utf8', timeout: 15000,
    })
    assert.ifError(result.error)
    assert.equal(result.signal, null)
    assert.equal(result.status === 0, ok, [args.join(' '), result.stdout, result.stderr].join('\n'))
    return result.stdout
  }

  return {
    home, codex, agy, base,
    cli: (...args: string[]) => run(true, ...args),
    fails: (...args: string[]) => run(false, ...args),
  }
}

test('自动检测两个 Agent，重复应用不叠加，更新后可回滚并卸载', t => {
  const { codex, agy, base, cli } = fixture(t)
  const local = '个人约定\r\n保留原换行'
  mkdirSync(dirname(codex))
  mkdirSync(dirname(agy))
  writeFileSync(codex, local)
  cli('apply')
  cli('status')
  const initial = [read(codex), read(agy)]
  assert.ok(initial[0].includes(local))
  for (const text of initial) assert.equal(text.split(first).length, 2)
  cli('apply')
  assert.deepEqual([read(codex), read(agy)], initial)

  writeFileSync(base, second + '\n')
  cli('apply')
  for (const text of [read(codex), read(agy)]) {
    assert.ok(!text.includes(first))
    assert.equal(text.split(second).length, 2)
  }
  cli('rollback')
  assert.deepEqual([read(codex), read(agy)], initial)
  cli('uninstall')
  assert.equal(read(codex), local)
  assert.equal(existsSync(agy), false)
})

test('指定单个 Agent 时尊重 CODEX_HOME，卸载后还原原有空文件', t => {
  const { home, codex, agy, cli } = fixture(t, true)
  mkdirSync(dirname(codex))
  mkdirSync(dirname(agy))
  writeFileSync(codex, '')
  cli('apply', '--agents', 'codex')
  assert.ok(read(codex).includes(first))
  assert.equal(existsSync(join(home, '.codex/AGENTS.md')), false)
  assert.equal(existsSync(agy), false)
  cli('uninstall')
  assert.equal(read(codex), '')
})

test('连续回滚停留在上一版，仍可重新应用新版', t => {
  const { codex, base, cli } = fixture(t)
  cli('apply', '--agents', 'codex')
  const initial = read(codex)
  writeFileSync(base, second)
  cli('apply')
  const updated = read(codex)
  assert.ok(updated.includes(second))
  cli('rollback')
  assert.equal(read(codex), initial)
  cli('rollback')
  assert.equal(read(codex), initial)
  cli('apply')
  assert.equal(read(codex), updated)
})

test('保留用户在托管区外追加的内容', t => {
  const { codex, base, cli } = fixture(t)
  cli('apply', '--agents', 'codex')
  const extra = '用户后来补充的内容'
  writeFileSync(codex, read(codex) + '\n' + extra)
  writeFileSync(base, second)
  cli('apply')
  assert.ok(read(codex).includes(extra))
  assert.ok(read(codex).includes(second))
  cli('uninstall')
  assert.ok(read(codex).includes(extra))
  assert.ok(!read(codex).includes(second))
})

test('一个 Agent 的托管正文被改动时，检查、更新及卸载均报冲突并保留两端内容', t => {
  const { codex, agy, base, cli, fails } = fixture(t)
  cli('apply', '--agents', 'codex', 'agy')
  const before = read(codex)
  const edited = read(agy).replace(first, '手工修改')
  assert.ok(edited.includes('手工修改'))
  writeFileSync(agy, edited)
  writeFileSync(base, second)
  for (const action of ['status', 'apply', 'uninstall']) {
    fails(action)
    assert.equal(read(codex), before)
    assert.equal(read(agy), edited)
  }
})

test('Codex 全局覆盖文件生效时不写入无效的默认规则', t => {
  const { codex, fails } = fixture(t)
  const override = join(dirname(codex), 'AGENTS.override.md')
  mkdirSync(dirname(codex))
  writeFileSync(override, '现有覆盖规则')
  fails('apply', '--agents', 'codex')
  assert.equal(read(override), '现有覆盖规则')
  assert.equal(existsSync(codex), false)
})

function mockCommand(home: string, name: string, body: string) {
  mkdirSync(join(home, 'bin'), { recursive: true })
  writeFileSync(join(home, 'bin', name), '#!/bin/sh\n' + body + '\n', { mode: 0o755 })
}

test('自动检测忽略 PATH 中的同名目录，识别已有配置目录和可执行文件', t => {
  const { home, codex, agy, cli } = fixture(t)
  const directory = join(home, 'bin/codex')
  mkdirSync(directory, { recursive: true })
  mkdirSync(dirname(agy))
  cli('apply')
  assert.equal(existsSync(codex), false)
  assert.ok(read(agy).includes(first))
  rmSync(directory, { recursive: true })
  mockCommand(home, 'codex', 'exit 0')
  cli('apply')
  assert.ok(read(codex).includes(first))
})

test('外部更新后仅 apply 刷新两端，规则管理不调用 npx', t => {
  const { home, codex, agy, base, cli, fails } = fixture(t)
  mockCommand(home, 'npx', 'echo called > "$HOME/npx-called"')
  cli('apply', '--agents', 'codex', 'agy')
  const initial = [read(codex), read(agy)]
  writeFileSync(base, second)
  cli('status')
  assert.deepEqual([read(codex), read(agy)], initial)
  fails('update')
  assert.deepEqual([read(codex), read(agy)], initial)
  cli('apply')
  for (const text of [read(codex), read(agy)]) {
    assert.ok(text.includes(second))
    assert.ok(!text.includes(first))
  }
  cli('rollback')
  assert.deepEqual([read(codex), read(agy)], initial)
  assert.equal(read(base), second)
  assert.equal(existsSync(join(home, 'npx-called')), false)
})

test('启用 agy 原生插件后移除旧托管区，不再重复写入基础规则', t => {
  const { home, agy, cli } = fixture(t)
  const local = '用户原有规则'
  mkdirSync(dirname(agy))
  writeFileSync(agy, local)
  cli('apply', '--agents', 'agy')
  assert.ok(read(agy).includes(first))
  mkdirSync(join(home, '.gemini/config/plugins'), { recursive: true })
  const plugins = [{ name: 'sc-stack', enabled: true, rules: ['AGENTS.md'], skills: ['sc-ops'] }]
  mockCommand(home, 'agy', `echo '${JSON.stringify(plugins)}'`)
  cli('apply', '--agents', 'agy')
  assert.equal(read(agy), local)
  cli('apply', '--agents', 'agy')
  assert.equal(read(agy), local)
})

test('agy 原生插件正文不一致时检查和应用均报冲突，一致后才清理托管区', t => {
  const { home, agy, base, cli, fails } = fixture(t)
  const local = '用户原有规则'
  mkdirSync(dirname(agy))
  writeFileSync(agy, local)
  cli('apply', '--agents', 'agy')
  const managed = read(agy)
  assert.ok(managed.includes(first))
  const path = join(home, '.gemini/config/plugins/sc-stack')
  const rule = join(path, 'rules/AGENTS.md')
  mkdirSync(dirname(rule), { recursive: true })
  writeFileSync(rule, first)
  const plugins = [{ name: 'sc-stack', enabled: true, rules: ['AGENTS.md'], path }]
  mockCommand(home, 'agy', `echo '${JSON.stringify(plugins)}'`)
  writeFileSync(base, second)
  for (const action of ['status', 'apply']) {
    fails(action, '--agents', 'agy')
    assert.equal(read(agy), managed)
    assert.equal(read(rule), first)
  }
  writeFileSync(rule, second)
  cli('apply', '--agents', 'agy')
  const status = cli('status', '--agents', 'agy')
  assert.equal(read(agy), local)
  assert.equal(read(rule), second)
  assert.equal(status, `agy  全局规则由插件加载  ${rule}\n`)
})

test('已有完整基础正文时不重复注入，卸载还原原文', t => {
  const { base, codex, cli } = fixture(t)
  const original = read(base)
  mkdirSync(dirname(codex))
  writeFileSync(codex, original)
  cli('apply', '--agents', 'codex')
  assert.equal(read(codex).split(first).length, 2)
  cli('uninstall')
  assert.equal(read(codex), original)
})

test('外部更新和 status 不会接入新目标或重新启用已卸载的规则', t => {
  const { codex, agy, base, cli } = fixture(t)
  mkdirSync(dirname(codex))
  mkdirSync(dirname(agy))
  writeFileSync(base, second)
  cli('status')
  assert.equal(read(base).trim(), second)
  assert.equal(existsSync(codex), false)
  assert.equal(existsSync(agy), false)
  cli('apply', '--agents', 'codex')
  assert.ok(read(codex).includes(second))
  cli('uninstall')
  writeFileSync(base, first)
  cli('status')
  assert.equal(existsSync(codex), false)
  assert.equal(existsSync(agy), false)
})

test('卸载 agy 客户端后仍能清理规则', t => {
  const { home, codex, agy, cli } = fixture(t)
  cli('apply', '--agents', 'codex', 'agy')
  mkdirSync(join(home, '.gemini/config/plugins'), { recursive: true })
  cli('uninstall')
  assert.equal(existsSync(codex), false)
  assert.equal(existsSync(agy), false)
})

test('缺失 agy 客户端但残留插件目录时，status 和 apply 均可正常完成', t => {
  const { home, codex, agy, cli } = fixture(t)
  mkdirSync(dirname(codex))
  mkdirSync(join(home, '.gemini/config/plugins'), { recursive: true })
  cli('status')
  cli('apply')
  for (const text of [read(codex), read(agy)]) {
    assert.equal(text.split(first).length, 2)
  }
  cli('status')
})

test('保留内容与托管区之间保持单个空行分隔，卸载后逐字节还原', t => {
  for (const original of ['个人约定\n', '个人约定\n\n']) {
    const { codex, cli } = fixture(t)
    mkdirSync(dirname(codex))
    writeFileSync(codex, original)
    cli('apply', '--agents', 'codex')
    const applied = read(codex)
    assert.match(applied, /^个人约定\n\n[^\r\n]/)
    assert.equal(applied.split(first).length, 2)
    cli('uninstall')
    assert.equal(read(codex), original)
  }
})
