// Pieces of the page around the content (page() in site.ts): the fonts to load first, the skip
// link and the page for an address that doesn't exist. Kept out of site.ts so the tests can call
// them (site.ts builds the whole site when imported).
import { esc } from './sources-list.ts'

const preload = (name: string) => `<link rel="preload" href="/fonts/${name}.woff2" as="font" type="font/woff2" crossorigin>`

// The heading face on every page, and on a post the serif of its text too: without it the column
// reflowed when the serif arrived (layout shift 0.053 at 390px on a slow connection, 0.000 with
// it, December 2026). Other pages have no serif, so they don't load it.
export const fontPreloads = (path: string) => [preload('bricolage-grotesque-800'), ...(path.startsWith('/posts/') ? [preload('source-serif-4-400')] : [])].join('\n')

// The first stop for Tab: past the header, straight to the page's own text (WCAG 2.4.1).
export const SKIP_LINK = '<a class="skip" href="#main">Skip to the text</a>'

// What LinkedIn and chat apps show for a link: title, description and, for a post with a share.png
// (lint/share-image.ts draws it), a large picture. The addresses must be absolute.
export interface Preview { title: string, description: string, url: string, image?: string }
export const linkPreview = ({ title, description, url, image }: Preview) => [
  ['og:type', url.includes('/posts/') ? 'article' : 'website'], ['og:title', title], ['og:description', description], ['og:url', url],
  ...(image ? [['og:image', image], ['og:image:width', '1200'], ['og:image:height', '630']] : []),
].map(([property, content]) => `<meta property="${property}" content="${esc(content)}">`).join('\n') + (image ? '\n<meta name="twitter:card" content="summary_large_image">' : '')

// Cloudflare Pages serves 404.html, with status 404, for every address it has no file for.
// Without one it answered with the home page and a 200.
export const NOT_FOUND = '/404.html'
export const notFound = (config: { title: string }) => ({
  title: `Page not found · ${config.title}`,
  description: '',
  path: NOT_FOUND,
  head: '<meta name="robots" content="noindex">\n',
  content: `<section class="intro-panel">
<h1>This page doesn't exist</h1>
<p class="lead">The link may be old, or the address may have a typo.</p>
<div class="actions"><a class="button fill" href="/">Go to the posts</a></div>
</section>`,
})
