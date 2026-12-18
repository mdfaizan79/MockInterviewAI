import { useMemo, useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { cx } from './cx'

const KEYWORD_LIST = [
  'const', 'let', 'var', 'function', 'return', 'if', 'else', 'for', 'while', 'class', 'new',
  'import', 'from', 'export', 'default', 'async', 'await', 'try', 'catch', 'finally', 'throw',
  'typeof', 'instanceof', 'extends', 'super', 'this', 'null', 'undefined', 'true', 'false',
  'in', 'of', 'do', 'switch', 'case', 'break', 'continue', 'public', 'private', 'static',
  'void', 'int', 'string', 'bool', 'def', 'elif', 'print', 'None', 'True', 'False', 'select',
  'from', 'where', 'print', 'func', 'package', 'type', 'struct', 'interface', 'map', 'range',
]

const TOKEN_PATTERN = new RegExp(
  [
    '(\\/\\/[^\\n]*|#[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/)',
    '("(?:[^"\\\\]|\\\\.)*"|\'(?:[^\'\\\\]|\\\\.)*\'|`(?:[^`\\\\]|\\\\.)*`)',
    '(\\b\\d+(?:\\.\\d+)?\\b)',
    `(\\b(?:${KEYWORD_LIST.map(word => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})\\b)`,
    '(\\b[A-Za-z_$][\\w$]*(?=\\s*\\())',
  ].join('|'),
  'g',
)

const escapeHtml = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

function renderTokens(code) {
  const nodes = []
  let cursor = 0
  let match
  TOKEN_PATTERN.lastIndex = 0
  while ((match = TOKEN_PATTERN.exec(code)) !== null) {
    if (match.index > cursor) nodes.push(escapeHtml(code.slice(cursor, match.index)))
    const [token, comment, string, number, keyword, fn] = match
    if (comment) nodes.push(<span key={match.index} className="text-slate-500 italic">{token}</span>)
    else if (string) nodes.push(<span key={match.index} className="text-lime-300">{token}</span>)
    else if (number) nodes.push(<span key={match.index} className="text-amber-300">{token}</span>)
    else if (keyword) nodes.push(<span key={match.index} className="text-violet-300">{token}</span>)
    else if (fn) nodes.push(<span key={match.index} className="text-cyan-300">{token}</span>)
    else nodes.push(escapeHtml(token))
    cursor = match.index + token.length
  }
  if (cursor < code.length) nodes.push(escapeHtml(code.slice(cursor)))
  return nodes
}

export default function CodeBlock({
  code = '',
  language = 'javascript',
  filename,
  className = '',
  showCopy = true,
  maxHeight = 'none',
}) {
  const [copied, setCopied] = useState(false)
  const tokens = useMemo(() => renderTokens(String(code)), [code])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch { /* clipboard may be blocked */ }
  }

  return (
    <div className={cx('group relative min-w-0 max-w-full overflow-hidden rounded-2xl border border-white/10 bg-[#070b14]', className)}>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-3 py-1.5 sm:px-3.5">
        <span className="flex min-w-0 items-center gap-1.5">
          <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-rose-400/70" />
          <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-amber-400/70" />
          <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-lime-400/70" />
          {filename && <span className="ml-1 min-w-0 truncate font-mono text-xs text-slate-400 sm:ml-2">{filename}</span>}
        </span>
        <span className="flex shrink-0 items-center gap-2">
          <span className="font-mono text-[11px] uppercase tracking-widest text-slate-500">{language}</span>
          {showCopy && (
            <button
              type="button"
              onClick={copy}
              className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-3 text-xs font-semibold text-slate-300 transition hover:bg-white/[0.09] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
              aria-label={copied ? 'Copied' : 'Copy code'}
            >
              {copied ? <Check className="h-3.5 w-3.5 text-lime-400" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          )}
        </span>
      </div>
      <pre
        className="max-w-full overflow-x-auto overscroll-x-contain p-3.5 font-mono text-[13px] leading-6 text-slate-200 sm:p-4 sm:text-sm"
        style={{ maxHeight }}
      >
        <code className="whitespace-pre">{tokens}</code>
      </pre>
    </div>
  )
}
