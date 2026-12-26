import type { ConfigFormat } from '@/services'

export type DiffLineKind = 'context' | 'add' | 'remove'

export interface DiffLine {
  kind: DiffLineKind
  oldLine: number | null
  newLine: number | null
  text: string
}

export interface DiffResult {
  lines: DiffLine[]
  added: number
  removed: number
  hasChanges: boolean
}

const MAX_LCS_CELLS = 250_000

function splitLines(text: string): string[] {
  if (text === '') return []
  return text.replace(/\r\n/g, '\n').split('\n')
}

/**
 * Computes a clean line-by-line unified diff between `before` and `after`.
 * Uses exact LCS DP for typical configuration files and falls back to a linear
 * prefix/suffix diff for very large files to keep the UI responsive.
 */
export function computeLineDiff(before: string, after: string): DiffResult {
  const oldLines = splitLines(before)
  const newLines = splitLines(after)

  let start = 0
  while (
    start < oldLines.length &&
    start < newLines.length &&
    oldLines[start] === newLines[start]
  ) {
    start++
  }

  let oldEnd = oldLines.length - 1
  let newEnd = newLines.length - 1
  while (oldEnd >= start && newEnd >= start && oldLines[oldEnd] === newLines[newEnd]) {
    oldEnd--
    newEnd--
  }

  const lines: DiffLine[] = []
  for (let i = 0; i < start; i++) {
    lines.push({ kind: 'context', oldLine: i + 1, newLine: i + 1, text: oldLines[i] ?? '' })
  }

  const midOld = oldLines.slice(start, oldEnd + 1)
  const midNew = newLines.slice(start, newEnd + 1)
  let added = 0
  let removed = 0

  if (midOld.length * midNew.length <= MAX_LCS_CELLS) {
    const m = midOld.length
    const n = midNew.length
    const dp: Int32Array[] = Array.from({ length: m + 1 }, () => new Int32Array(n + 1))

    for (let i = m - 1; i >= 0; i--) {
      for (let j = n - 1; j >= 0; j--) {
        if (midOld[i] === midNew[j]) {
          dp[i]![j] = (dp[i + 1]?.[j + 1] ?? 0) + 1
        } else {
          dp[i]![j] = Math.max(dp[i + 1]?.[j] ?? 0, dp[i]?.[j + 1] ?? 0)
        }
      }
    }

    let i = 0
    let j = 0
    while (i < m && j < n) {
      if (midOld[i] === midNew[j]) {
        lines.push({
          kind: 'context',
          oldLine: start + i + 1,
          newLine: start + j + 1,
          text: midOld[i] ?? '',
        })
        i++
        j++
      } else if ((dp[i + 1]?.[j] ?? 0) >= (dp[i]?.[j + 1] ?? 0)) {
        lines.push({
          kind: 'remove',
          oldLine: start + i + 1,
          newLine: null,
          text: midOld[i] ?? '',
        })
        removed++
        i++
      } else {
        lines.push({
          kind: 'add',
          oldLine: null,
          newLine: start + j + 1,
          text: midNew[j] ?? '',
        })
        added++
        j++
      }
    }

    while (i < m) {
      lines.push({
        kind: 'remove',
        oldLine: start + i + 1,
        newLine: null,
        text: midOld[i] ?? '',
      })
      removed++
      i++
    }

    while (j < n) {
      lines.push({
        kind: 'add',
        oldLine: null,
        newLine: start + j + 1,
        text: midNew[j] ?? '',
      })
      added++
      j++
    }
  } else {
    for (let i = 0; i < midOld.length; i++) {
      lines.push({
        kind: 'remove',
        oldLine: start + i + 1,
        newLine: null,
        text: midOld[i] ?? '',
      })
      removed++
    }
    for (let j = 0; j < midNew.length; j++) {
      lines.push({
        kind: 'add',
        oldLine: null,
        newLine: start + j + 1,
        text: midNew[j] ?? '',
      })
      added++
    }
  }

  for (let i = oldEnd + 1, j = newEnd + 1; i < oldLines.length && j < newLines.length; i++, j++) {
    lines.push({ kind: 'context', oldLine: i + 1, newLine: j + 1, text: oldLines[i] ?? '' })
  }

  return {
    lines,
    added,
    removed,
    hasChanges: added > 0 || removed > 0,
  }
}

export interface SyntaxCheckResult {
  valid: boolean
  severity: 'ok' | 'warning' | 'error'
  message: string
}

export function validateConfigSyntax(
  content: string,
  format: ConfigFormat | string
): SyntaxCheckResult {
  const normalized = format.toLowerCase()
  if (!content.trim()) {
    return { valid: true, severity: 'ok', message: '空内容' }
  }

  if (normalized === 'json') {
    try {
      JSON.parse(content)
      return { valid: true, severity: 'ok', message: 'JSON 语法校验通过' }
    } catch (error) {
      return {
        valid: false,
        severity: 'error',
        message: error instanceof Error ? `JSON 语法错误：${error.message}` : 'JSON 语法无效',
      }
    }
  }

  if (normalized === 'yaml') {
    const lines = content.replace(/\r\n/g, '\n').split('\n')
    const tabLine = lines.findIndex(line => /^\s*\t/.test(line))
    if (tabLine >= 0) {
      return {
        valid: false,
        severity: 'warning',
        message: `第 ${tabLine + 1} 行包含 Tab 缩进，YAML 建议使用空格缩进`,
      }
    }
    return { valid: true, severity: 'ok', message: 'YAML 基本缩进检查通过' }
  }

  if (normalized === 'toml') {
    const lines = content.replace(/\r\n/g, '\n').split('\n')
    for (let i = 0; i < lines.length; i++) {
      const trimmed = (lines[i] ?? '').trim()
      if (!trimmed || trimmed.startsWith('#')) continue
      if (trimmed.startsWith('[')) {
        if (!trimmed.endsWith(']')) {
          return {
            valid: false,
            severity: 'warning',
            message: `第 ${i + 1} 行表头括号未闭合`,
          }
        }
        continue
      }
      if (
        !trimmed.includes('=') &&
        !trimmed.startsWith('"') &&
        !trimmed.startsWith("'") &&
        !trimmed.endsWith(',')
      ) {
        return {
          valid: false,
          severity: 'warning',
          message: `第 ${i + 1} 行可能缺少 "=" 赋值符`,
        }
      }
    }
    return { valid: true, severity: 'ok', message: 'TOML 基础结构检查通过' }
  }

  return { valid: true, severity: 'ok', message: `${normalized.toUpperCase()} 格式就绪` }
}
