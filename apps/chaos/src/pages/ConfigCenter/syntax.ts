import type { ConfigFormat } from '@/services'

export type SyntaxTokenKind =
  | 'plain'
  | 'comment'
  | 'section'
  | 'key'
  | 'string'
  | 'number'
  | 'boolean'
  | 'punctuation'

export interface SyntaxToken {
  kind: SyntaxTokenKind
  text: string
}

const KNOWN_FORMATS = new Set<string>(['toml', 'yaml', 'json', 'properties', 'xml', 'html', 'text'])

export function inferConfigFormat(dataId: string, explicitType?: string): ConfigFormat {
  const normalized = (explicitType ?? '').trim().toLowerCase()
  if (normalized === 'yml') return 'yaml'
  if (normalized && normalized !== 'text' && KNOWN_FORMATS.has(normalized)) {
    return normalized as ConfigFormat
  }

  const lower = dataId.trim().toLowerCase()
  if (lower.endsWith('.toml')) return 'toml'
  if (lower.endsWith('.yaml') || lower.endsWith('.yml')) return 'yaml'
  if (lower.endsWith('.json')) return 'json'
  if (lower.endsWith('.properties') || lower.endsWith('.env') || lower.endsWith('.ini')) {
    return 'properties'
  }
  if (lower.endsWith('.xml')) return 'xml'
  if (lower.endsWith('.html') || lower.endsWith('.htm')) return 'html'

  if (normalized && KNOWN_FORMATS.has(normalized)) {
    return normalized as ConfigFormat
  }
  return 'text'
}

export function formatLabel(format: ConfigFormat | string): string {
  const normalized = format.toLowerCase()
  if (normalized === 'properties') return 'PROP'
  if (normalized === 'text') return 'TEXT'
  return normalized.toUpperCase()
}

function splitInlineComment(raw: string, marker: '#' | '//'): [string, string] {
  let quote: '"' | "'" | null = null
  let escaped = false
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i]
    if (escaped) {
      escaped = false
      continue
    }
    if (ch === '\\' && quote === '"') {
      escaped = true
      continue
    }
    if (quote) {
      if (ch === quote) quote = null
      continue
    }
    if (ch === '"' || ch === "'") {
      quote = ch
      continue
    }
    if (marker === '#' && ch === '#') {
      return [raw.slice(0, i), raw.slice(i)]
    }
    if (marker === '//' && ch === '/' && raw[i + 1] === '/') {
      return [raw.slice(0, i), raw.slice(i)]
    }
  }
  return [raw, '']
}

function tokenizeScalarValue(value: string): SyntaxToken[] {
  const tokens: SyntaxToken[] = []
  let rest = value

  const leadMatch = /^(\s+)/.exec(rest)
  if (leadMatch) {
    tokens.push({ kind: 'plain', text: leadMatch[1]! })
    rest = rest.slice(leadMatch[1]!.length)
  }
  if (!rest) return tokens

  const trimmed = rest.trimEnd()
  const trailing = rest.slice(trimmed.length)

  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"') && trimmed.length >= 2) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'") && trimmed.length >= 2)
  ) {
    tokens.push({ kind: 'string', text: trimmed })
  } else if (/^(?:true|false|null|nil|~)$/i.test(trimmed)) {
    tokens.push({ kind: 'boolean', text: trimmed })
  } else if (
    /^-?(?:0x[0-9a-fA-F_]+|\d[\d_]*(?:\.\d[\d_]*)?(?:[eE][+-]?\d+)?)(?:ms|s|m|h|d)?$/.test(trimmed)
  ) {
    tokens.push({ kind: 'number', text: trimmed })
  } else if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    tokens.push(...tokenizeInlineCollection(trimmed))
  } else {
    tokens.push({ kind: 'string', text: trimmed })
  }

  if (trailing) {
    tokens.push({ kind: 'plain', text: trailing })
  }
  return tokens
}

function tokenizeInlineCollection(text: string): SyntaxToken[] {
  const tokens: SyntaxToken[] = []
  const pattern =
    /("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b(?:true|false|null)\b|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|[[\]{},:=])/g
  let lastIndex = 0
  for (const match of text.matchAll(pattern)) {
    const idx = match.index ?? 0
    if (idx > lastIndex) {
      tokens.push({ kind: 'plain', text: text.slice(lastIndex, idx) })
    }
    const piece = match[0]
    if (piece.startsWith('"') || piece.startsWith("'")) {
      tokens.push({ kind: 'string', text: piece })
    } else if (/^(?:true|false|null)$/.test(piece)) {
      tokens.push({ kind: 'boolean', text: piece })
    } else if (/^-?\d/.test(piece)) {
      tokens.push({ kind: 'number', text: piece })
    } else {
      tokens.push({ kind: 'punctuation', text: piece })
    }
    lastIndex = idx + piece.length
  }
  if (lastIndex < text.length) {
    tokens.push({ kind: 'plain', text: text.slice(lastIndex) })
  }
  return tokens
}

function tokenizeTomlLine(line: string): SyntaxToken[] {
  if (/^\s*#/.test(line)) {
    return [{ kind: 'comment', text: line }]
  }
  const [body, comment] = splitInlineComment(line, '#')
  const tokens: SyntaxToken[] = []

  const sectionMatch = /^(\s*)(\[{1,2}[^\]]+\]{1,2})(\s*)$/.exec(body)
  if (sectionMatch) {
    if (sectionMatch[1]) tokens.push({ kind: 'plain', text: sectionMatch[1] })
    tokens.push({ kind: 'section', text: sectionMatch[2]! })
    if (sectionMatch[3]) tokens.push({ kind: 'plain', text: sectionMatch[3] })
  } else {
    const kvMatch = /^(\s*)([A-Za-z0-9_.-]+|"[^"]+"|'[^']+')(\s*=\s*)(.*)$/.exec(body)
    if (kvMatch) {
      if (kvMatch[1]) tokens.push({ kind: 'plain', text: kvMatch[1] })
      tokens.push({ kind: 'key', text: kvMatch[2]! })
      tokens.push({ kind: 'punctuation', text: kvMatch[3]! })
      tokens.push(...tokenizeScalarValue(kvMatch[4] ?? ''))
    } else if (body) {
      tokens.push(...tokenizeInlineCollection(body))
    }
  }

  if (comment) tokens.push({ kind: 'comment', text: comment })
  return tokens
}

function tokenizeYamlLine(line: string): SyntaxToken[] {
  if (/^\s*#/.test(line)) {
    return [{ kind: 'comment', text: line }]
  }
  if (/^\s*(?:---|\.\.\.)\s*$/.test(line)) {
    return [{ kind: 'section', text: line }]
  }

  const [body, comment] = splitInlineComment(line, '#')
  const tokens: SyntaxToken[] = []

  const kvMatch = /^(\s*(?:-\s+)?)([^:#\s][^:#]*?)(\s*:\s*)(.*)$/.exec(body)
  if (kvMatch) {
    if (kvMatch[1]) {
      const dashIdx = kvMatch[1].indexOf('-')
      if (dashIdx >= 0) {
        if (dashIdx > 0) tokens.push({ kind: 'plain', text: kvMatch[1].slice(0, dashIdx) })
        tokens.push({ kind: 'punctuation', text: '-' })
        if (dashIdx + 1 < kvMatch[1].length) {
          tokens.push({ kind: 'plain', text: kvMatch[1].slice(dashIdx + 1) })
        }
      } else {
        tokens.push({ kind: 'plain', text: kvMatch[1] })
      }
    }
    tokens.push({ kind: 'key', text: kvMatch[2]! })
    tokens.push({ kind: 'punctuation', text: kvMatch[3]! })
    if (kvMatch[4]) {
      tokens.push(...tokenizeScalarValue(kvMatch[4]))
    }
  } else {
    const listItemMatch = /^(\s*)(-\s+)(.*)$/.exec(body)
    if (listItemMatch) {
      if (listItemMatch[1]) tokens.push({ kind: 'plain', text: listItemMatch[1] })
      tokens.push({ kind: 'punctuation', text: listItemMatch[2]! })
      tokens.push(...tokenizeScalarValue(listItemMatch[3] ?? ''))
    } else if (body) {
      tokens.push({ kind: 'plain', text: body })
    }
  }

  if (comment) tokens.push({ kind: 'comment', text: comment })
  return tokens
}

function tokenizeJsonLine(line: string): SyntaxToken[] {
  const tokens: SyntaxToken[] = []
  const pattern =
    /("(?:\\.|[^"\\])*"\s*:|"(?:\\.|[^"\\])*"|\b(?:true|false|null)\b|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|[{}[\],:])/g
  let lastIndex = 0

  for (const match of line.matchAll(pattern)) {
    const idx = match.index ?? 0
    if (idx > lastIndex) {
      tokens.push({ kind: 'plain', text: line.slice(lastIndex, idx) })
    }
    const piece = match[0]
    if (piece.endsWith(':') && piece.startsWith('"')) {
      const colonIdx = piece.lastIndexOf(':')
      tokens.push({ kind: 'key', text: piece.slice(0, colonIdx) })
      tokens.push({ kind: 'punctuation', text: piece.slice(colonIdx) })
    } else if (piece.startsWith('"')) {
      tokens.push({ kind: 'string', text: piece })
    } else if (/^(?:true|false|null)$/.test(piece)) {
      tokens.push({ kind: 'boolean', text: piece })
    } else if (/^-?\d/.test(piece)) {
      tokens.push({ kind: 'number', text: piece })
    } else {
      tokens.push({ kind: 'punctuation', text: piece })
    }
    lastIndex = idx + piece.length
  }

  if (lastIndex < line.length) {
    tokens.push({ kind: 'plain', text: line.slice(lastIndex) })
  }
  return tokens
}

function tokenizePropertiesLine(line: string): SyntaxToken[] {
  if (/^\s*[#!]/.test(line)) {
    return [{ kind: 'comment', text: line }]
  }
  const kvMatch = /^(\s*)([^=:\s][^=:]*)(\s*[=:]\s*)(.*)$/.exec(line)
  if (!kvMatch) {
    return [{ kind: 'plain', text: line }]
  }
  const tokens: SyntaxToken[] = []
  if (kvMatch[1]) tokens.push({ kind: 'plain', text: kvMatch[1] })
  tokens.push({ kind: 'key', text: kvMatch[2]! })
  tokens.push({ kind: 'punctuation', text: kvMatch[3]! })
  tokens.push(...tokenizeScalarValue(kvMatch[4] ?? ''))
  return tokens
}

function tokenizeMarkupLine(line: string): SyntaxToken[] {
  if (/^\s*<!--.*-->\s*$/.test(line)) {
    return [{ kind: 'comment', text: line }]
  }
  const tokens: SyntaxToken[] = []
  const pattern =
    /(<!--[\s\S]*?-->|<\/?[A-Za-z0-9:_-]+|\s+[A-Za-z0-9:_-]+(?==)|"[^"]*"|'[^']*'|\/?>)/g
  let lastIndex = 0
  for (const match of line.matchAll(pattern)) {
    const idx = match.index ?? 0
    if (idx > lastIndex) {
      tokens.push({ kind: 'plain', text: line.slice(lastIndex, idx) })
    }
    const piece = match[0]
    if (piece.startsWith('<!--')) {
      tokens.push({ kind: 'comment', text: piece })
    } else if (piece.startsWith('<')) {
      tokens.push({ kind: 'section', text: piece })
    } else if (piece.startsWith('"') || piece.startsWith("'")) {
      tokens.push({ kind: 'string', text: piece })
    } else if (piece === '>' || piece === '/>') {
      tokens.push({ kind: 'punctuation', text: piece })
    } else {
      tokens.push({ kind: 'key', text: piece })
    }
    lastIndex = idx + piece.length
  }
  if (lastIndex < line.length) {
    tokens.push({ kind: 'plain', text: line.slice(lastIndex) })
  }
  return tokens
}

export function tokenizeConfigLine(line: string, format: ConfigFormat | string): SyntaxToken[] {
  if (line === '') return [{ kind: 'plain', text: '' }]
  switch (format.toLowerCase()) {
    case 'toml':
      return tokenizeTomlLine(line)
    case 'yaml':
    case 'yml':
      return tokenizeYamlLine(line)
    case 'json':
      return tokenizeJsonLine(line)
    case 'properties':
      return tokenizePropertiesLine(line)
    case 'xml':
    case 'html':
      return tokenizeMarkupLine(line)
    default:
      return [{ kind: 'plain', text: line }]
  }
}
