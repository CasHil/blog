import MarkdownIt from 'markdown-it'

const CODE_BLOCK = /<pre>[\s\S]*?<\/pre>/g
const CALL = /(?<=\w)\(/g

export const breakAfterCalls = (html: string) => html.replace(CODE_BLOCK, (block) => block.replace(CALL, '(<wbr>'))

const { escapeHtml } = new MarkdownIt().utils
const INDENT_AND_LIST_MARK = /^\s*(?:(?:-|\d+\.)\s+)?/

const codeLine = (line: string) => {
  const hang = INDENT_AND_LIST_MARK.exec(line)?.[0].length ?? 0
  return `<span class="code-line" style="--hang: ${hang}ch">${escapeHtml(line)}\n</span>`
}

export function codeBlock(code: string, language: string): string {
  const lines = code.replace(/\n$/, '').split('\n').map(codeLine).join('')
  const languageClass = language === '' ? '' : ` class="language-${escapeHtml(language)}"`
  return `<pre><code${languageClass}>${lines}</code></pre>\n`
}
