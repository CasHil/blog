// Before a screenshot: is a page on staging byte for byte the page that is live? Then it
// can't look different, and site-compare.mjs skips it. Without this, animations and font
// timing put pages on the before/after list that didn't change (66 of them on
// 18 December 2026, for a one-character fix).
// "The same" means the HTML and every file of the site that the page loads (stylesheets,
// scripts, images, fonts): a change to site.css leaves the HTML alone but changes the page.

// Cloudflare adds a challenge script to every live response; it isn't part of the build.
const INJECTED = /<script>\(function\(\)\{function c\(\)\{var b=a\.contentDocument.*?<\/script>/gs

export const stripInjected = (html: string) => html.replace(INJECTED, '')

/** The paths of the files on the page's own site that it loads (src= and <link href=). */
export function assetsOf(html: string, pageUrl: string) {
  const { origin } = new URL(pageUrl)
  const refs = [
    ...[...html.matchAll(/\ssrc="([^"]+)"/g)].map((m) => m[1]),
    ...[...html.matchAll(/<link\b[^>]*\shref="([^"]+)"/g)].map((m) => m[1]),
  ]
  const paths = new Set<string>()
  for (const ref of refs) {
    try {
      const url = new URL(ref.replaceAll('&amp;', '&'), pageUrl)
      if (url.origin === origin) paths.add(url.pathname + url.search)
    } catch { /* not a URL: the screenshot decides */ }
  }
  return [...paths].sort()
}

type Fetch = (url: string) => Promise<Pick<Response, 'ok' | 'text' | 'arrayBuffer'>>

async function body(fetch: Fetch, url: string) {
  const r = await fetch(url)
  return r.ok ? r.text() : null
}

async function bytes(fetch: Fetch, url: string) {
  const r = await fetch(url)
  return r.ok ? Buffer.from(await r.arrayBuffer()) : null
}

/** Whether a page is there. Only a 404 means it isn't: any other failure, such as a bot check (403), says nothing about it. */
export function pageExists(status: number | undefined) {
  if (status === 404) return false
  if (status !== undefined && status >= 200 && status < 300) return true
  throw new Error(`the server answered ${status ?? 'nothing'}`)
}

interface SamePage { path: string, built: string, live: string, fetch?: Fetch, cache?: Map<string, Promise<boolean>> }

/**
 * True when `path` on `built` and on `live` have the same HTML (apart from Cloudflare's script)
 * and load the same files with the same content. Any failed request means false: the
 * screenshot decides. `cache` (a Map) keeps each file's comparison for the next page.
 */
export async function samePage({ path, built, live, fetch = globalThis.fetch, cache = new Map() }: SamePage) {
  try {
    const [after, before] = await Promise.all([body(fetch, built + path), body(fetch, live + path)])
    if (after === null || before === null || stripInjected(after) !== stripInjected(before)) return false
    for (const asset of assetsOf(after, built + path)) {
      if (!cache.has(asset)) cache.set(asset, Promise.all([bytes(fetch, built + asset), bytes(fetch, live + asset)]).then(([a, b]) => a !== null && b !== null && a.equals(b)))
      if (!(await cache.get(asset))) return false
    }
    return true
  } catch {
    return false
  }
}
