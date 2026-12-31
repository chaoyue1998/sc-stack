import { isUtf8 } from 'node:buffer'
import { chmodSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, unlinkSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

const marker = '<!-- sc-stack:'
const section = (body: string) => `${marker}start -->\n${body}\n${marker}end -->\n`

export type Entry = {
  path: string
  body: string
  previous?: string
  original: string | null
  separator: string
}

export type Change = { path: string, before: string | null, after: string | null }

export function read(path: string) {
  const info = lstatSync(path, { throwIfNoEntry: false })
  if (!info) return null
  if (!info.isFile()) throw new Error(`无法托管软链接或特殊文件 ${path}`)
  const data = readFileSync(path)
  if (!isUtf8(data)) throw new Error(`请先检查文件编码 ${path}`)
  return data.toString()
}

export function inspectFile(path: string, entry?: Entry) {
  if (entry && entry.path !== path) throw new Error(`原配置位于 ${entry.path}，请先在原环境卸载`)
  const before = read(path)
  const text = before ?? ''
  const parts = entry ? text.split(section(entry.body)) : [text, '']
  if (parts.length !== 2 || parts.join('').includes(marker)) {
    throw new Error(`托管区缺失、重复或被编辑，已停止操作 ${path}`)
  }
  return { path, before, prefix: parts[0], suffix: parts[1] }
}

type RuleFile = ReturnType<typeof inspectFile>

export function applyRule({ path, before, prefix, suffix }: RuleFile, old: Entry | undefined, body: string) {
  if (!body || body.includes(marker)) throw new Error('基础规则为空或含有保留标记')
  let entry: Entry
  if (old) {
    entry = { ...old, body, previous: old.body }
  } else {
    if (prefix.trim() === body) prefix = ''
    if (prefix.includes(body)) throw new Error(`文件中已嵌入相同的基础规则，请先检查 ${path}`)
    const separator = !prefix || /\r?\n\r?\n$/.test(prefix) ? '' : prefix.endsWith('\n') ? '\n' : '\n\n'
    entry = { path, body, original: prefix ? '' : before, separator }
    prefix += separator
  }
  const after = prefix + section(body) + suffix
  return { entry, change: { path, before, after } }
}

export function removeRule({ path, before, prefix, suffix }: RuleFile, { separator, original }: Entry): Change {
  if (!suffix && separator && prefix.endsWith(separator)) {
    prefix = prefix.slice(0, -separator.length)
  }
  const restored = prefix + (original ?? '') + suffix
  return { path, before, after: restored || original }
}

function save(path: string, value: string | null) {
  if (value === null) return unlinkSync(path)
  const folder = dirname(path)
  mkdirSync(folder, { recursive: true })
  const tmp = mkdtempSync(join(folder, '.sc-stack-'))
  try {
    const file = join(tmp, 'new')
    writeFileSync(file, value, { mode: 0o600 })
    const previous = lstatSync(path, { throwIfNoEntry: false })
    if (previous) chmodSync(file, previous.mode & 0o777)
    renameSync(file, path)
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
}

export function commit(changes: Change[]) {
  const done: Change[] = []
  try {
    for (const change of changes) {
      const { path, before, after } = change
      if (read(path) !== before) throw new Error(`文件在操作期间发生变化 ${path}`)
      save(path, after)
      done.push(change)
    }
  } catch (error) {
    for (const { path, before, after } of done.reverse()) {
      if (read(path) === after) save(path, before)
    }
    throw error
  }
}
