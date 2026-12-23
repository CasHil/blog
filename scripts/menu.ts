// The header of every page: the name, then the navigation. On phones (under 640px) the links fold
// into a Menu button that opens them as a list under the header (Casper, 20 December 2026: the
// row of links was too small to read and tap). Without JavaScript the list simply stays open.
// Kept out of site.ts so the tests can call it; the button's behaviour is in menu-button.ts and is
// checked in a browser by lint/menu-check.mjs.
import { browserScript } from './browser-script.ts'
import { esc } from './sources-list.ts'

// Every page shows which section it belongs to (NN/g: "where am I?"): posts and series pages
// under Posts, the reading list under Reading list.
export const section = (path: string) => (path.startsWith('/reading/') ? '/reading/' : path === '/' || path.startsWith('/posts/') || path.startsWith('/series/') ? '/' : '')
const navLink = (href: string, label: string, path: string) => `<a href="${href}"${section(path) === href ? ' aria-current="page"' : ''}>${label}</a>`

// The three bars of the icon turn into a cross when the menu is open (site.css).
const ICON = '<span class="menu-icon" aria-hidden="true"><span></span><span></span><span></span></span>'

// menu-button.ts without its comments, inlined after the header so the button works before the page has loaded.
const MENU_JS = browserScript('menu-button.ts').replace(/^\s*\/\/.*\n/gm, '')

export function siteHeader({ title, portfolio, path }: { title: string, portfolio: string, path: string }) {
  return `<header class="top"><a class="brand" href="/">${esc(title)} <span class="brand-sub">Blog</span></a><button class="menu-btn" type="button" aria-expanded="false" aria-controls="site-nav">${ICON}<span class="menu-label">Menu</span></button><nav class="top-nav" id="site-nav" aria-label="Site">${navLink('/', 'Posts', path)}${navLink('/reading/', 'Reading list', path)}<a href="${esc(portfolio)}">Portfolio<span class="ext" aria-hidden="true">↗</span></a></nav></header>
<script>${MENU_JS}</script>`
}
