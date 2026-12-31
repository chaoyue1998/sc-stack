import { isUtf8 } from 'node:buffer'
import { chmodSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, unlinkSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

const start = '<!-- sc-stack:start -->'
const end = '<!-- sc-stack:end -->'
const section = (body: string) => `${start}\n${body}\n${end}\n`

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
  const block = entry ? section(entry.body) : ''
  if (!text.includes(block) || text.replace(block, '').includes('<!-- sc-stack:')) {
    throw new Error(`托管区缺失、重复或被编辑，已停止操作 ${path}`)
  }
  return before
}

export function applyRule(path: string, before: string | null, old: Entry | undefined, body: string) {
  if (!body || body.includes('<!-- sc-stack:')) throw new Error('基础规则为空或含有保留标记')
  if (old) {
    const entry = { ...old, body, previous: old.body }
    const after = before!.replace(section(old.body), () => section(body))
    return { entry, change: { path, before, after } }
  }

  const text = before ?? ''
  const same = text.trim() === body
  if (!same && text.includes(body)) throw new Error(`文件中已嵌入相同的基础规则，请先检查 ${path}`)
  const original = same || !text ? before : ''
  const prefix = same ? '' : text
  const separator = !prefix || /\r?\n\r?\n$/.test(prefix) ? '' : prefix.endsWith('\n') ? '\n' : '\n\n'
  const entry = { path, body, original, separator }
  const after = prefix + separator + section(body)
  return { entry, change: { path, before, after } }
}

export function removeRule(entry: Entry, before: string): Change {
  let [prefix, suffix] = before.split(section(entry.body))
  if (!suffix && entry.separator && prefix.endsWith(entry.separator)) {
    prefix = prefix.slice(0, -entry.separator.length)
  }
  const restored = prefix + (entry.original ?? '') + suffix
  return { path: entry.path, before, after: restored || (entry.original === null ? null : '') }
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
