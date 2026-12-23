// The deck's index.html after Slidev built it. Kept out of site.mjs so the tests can call it.
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

// Slidev hides its controls until the pointer is over them, so on a phone or in the embed nobody
// finds them. Keep them on screen, a little quieter until used.
const CONTROLS = '.slidev-slide-container>.absolute.bottom-0.left-0{opacity:.85!important}.slidev-slide-container>.absolute.bottom-0.left-0:hover,.slidev-slide-container>.absolute.bottom-0.left-0:focus-within{opacity:1!important}'
// Slidev's sync and settings menus are a button inside a button (axe nested-interactive) and do
// nothing for a reader of a static deck, so they're hidden with the divider before them. The slide total at half opacity was
// too faint (axe color-contrast).
const ACCESSIBLE = 'div:has(>button>button[title="Change sync settings"]),div:has(>button>button[title="More Options"]),.w-1px:has(+div>button>button[title="Change sync settings"]){display:none!important}nav .opacity-50{opacity:.8!important}'

// The app mounts in <main>, so the slides are in a landmark (axe landmark-one-main and region).
export function publicDeckIndex(html: string) {
  return html
    .replace('</head>', `<style>${CONTROLS}${ACCESSIBLE}</style>\n</head>`)
    .replace('<div id="app"></div>', '<main id="app"></main>')
}

export function rewriteDeckIndex(dir: string) {
  const index = join(dir, 'index.html')
  writeFileSync(index, publicDeckIndex(readFileSync(index, 'utf8')))
}
