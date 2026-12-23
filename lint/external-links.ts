// External links for site-check.mjs: does each one still answer?
// A link to a host in BOT_BLOCKED that fails is a warning, not a dead link: those hosts put
// automated requests behind a bot challenge, so the check can't tell a dead page from a
// blocked request and a deploy shouldn't depend on getting through. The link is still
// tried and the warning printed. Add a host only when its pages open fine in a browser.

/** Hosts whose bot challenge makes automated checks fail at random. One line each: why, and since when. */
export const BOT_BLOCKED = [
  'peer.asee.org', // Cloudflare challenge on every automated request; the PDF got through 2 of 6 times (2026-12-18)
]

// 401/403/429/999 mean bot blocking, not a dead page.
const OK_EXTERNAL = new Set([401, 403, 429, 999])
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))

interface Options {
  fetch?: (url: string, init: RequestInit) => Promise<Pick<Response, 'ok' | 'status'>>
  sleep?: (ms: number) => Promise<void>
}

export function isBotBlocked(url: string) {
  const host = new URL(url).hostname
  return BOT_BLOCKED.some((h) => host === h || host.endsWith(`.${h}`))
}

// Why a request failed: the network's code (ENOTFOUND) when there is one, else the error's name.
function failure(e: unknown): string {
  if (!(e instanceof Error)) return String(e)
  return e.cause instanceof Error && 'code' in e.cause ? String(e.cause.code) : e.name
}

/** null when the link answers, otherwise why not (`HTTP 404`, `TimeoutError`, `HTTP 5xx`). */
export async function answers(url: string, { fetch = globalThis.fetch, sleep = wait }: Options = {}) {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      let r = await fetch(url, { method: 'HEAD', redirect: 'follow', signal: AbortSignal.timeout(15000) })
      if (r.status === 405 || r.status === 404) r = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(15000) })
      if (r.ok || OK_EXTERNAL.has(r.status)) return null
      if (r.status < 500) return `HTTP ${r.status}`
    } catch (e) {
      if (attempt === 2) return failure(e)
    }
    await sleep(2000 * (attempt + 1))
  }
  return 'HTTP 5xx'
}

/**
 * Checks every link in `external` (url -> page it was found on), eight at a time.
 * Returns `dead` (fails the run) and `warnings` (a BOT_BLOCKED host that didn't answer), as `<page> -> <url> (<why>)`.
 */
export async function checkExternal(external: Map<string, string>, options: Options = {}) {
  const dead: string[] = []
  const warnings: string[] = []
  const urls = [...external.keys()]
  for (let i = 0; i < urls.length; i += 8) {
    const batch = urls.slice(i, i + 8)
    const results = await Promise.all(batch.map((url) => answers(url, options)))
    batch.forEach((url, j) => {
      if (!results[j]) return
      const line = `${external.get(url)} -> ${url} (${results[j]})`
      ;(isBotBlocked(url) ? warnings : dead).push(line)
    })
  }
  return { dead, warnings }
}
