// The header of every page: the name, then the navigation. On phones (under 640px) the links fold
// into a Menu button that opens them as a list under the header (Casper, 20 December 2026: the
// row of links was too small to read and tap). Without JavaScript the list simply stays open.
// Kept out of site.mjs so the tests can call it; the button's behaviour is in menu.js and is
// checked in a browser by lint/menu-check.mjs.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { root } from './posts.mjs'
import { esc } from './sources-list.mjs'

// Every page shows which section it belongs to (NN/g: "where am I?"): posts and series pages
// under Posts, the reading list under Reading list.
export const section = (path) => (path.startsWith('/reading/') ? '/reading/' : path === '/' || path.startsWith('/posts/') || path.startsWith('/series/') ? '/' : '')
const navLink = (href, label, path) => `<a href="${href}"${section(path) === href ? ' aria-current="page"' : ''}>${label}</a>`

// The three bars of the icon turn into a cross when the menu is open (site.css).
const ICON = '<span class="menu-icon" aria-hidden="true"><span></span><span></span><span></span></span>'

// menu.js without its comments, inlined after the header so the button works before the page has loaded.
const MENU_JS = readFileSync(join(root, 'scripts', 'menu.js'), 'utf8').replace(/^\s*\/\/.*\n/gm, '').trim()

export function siteHeader({ title, portfolio, path }) {
  return `<header class="top"><a class="brand" href="/">${esc(title)} <span class="brand-sub">Blog</span></a><button class="menu-btn" type="button" aria-expanded="false" aria-controls="site-nav">${ICON}<span class="menu-label">Menu</span></button><nav class="top-nav" id="site-nav" aria-label="Site">${navLink('/', 'Posts', path)}${navLink('/reading/', 'Reading list', path)}<a href="${esc(portfolio)}">Portfolio<span class="ext" aria-hidden="true">↗</span></a></nav></header>
<script>${MENU_JS}</script>`
}
