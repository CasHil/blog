import type { Browser, Page } from 'playwright-core'

declare global { interface Window { widestPage: { width: number, after: string, element: string }, lastAction: string } }

const FRACTION_OF_A_PIXEL = 0.5
const MOST_PRESSES = 150
const LONGEST_WAIT = 6000
const SMALL_PHONE = 320
const LARGE_PHONE = 412
const MEDIUM_PHONE_ENLARGED_TO_150 = 360 / 1.5
const LARGE_PHONE_ENLARGED_TO_150 = Math.round(LARGE_PHONE / 1.5)
export const SIDEWAYS_WIDTHS = [MEDIUM_PHONE_ENLARGED_TO_150, LARGE_PHONE_ENLARGED_TO_150, SMALL_PHONE, LARGE_PHONE]

function watchWidth(tolerance: number) {
  window.widestPage = { width: 0, after: '', element: '' }
  window.lastAction = 'loading'
  const look = () => {
    const width = Math.max(window.innerWidth, document.scrollingElement?.scrollWidth ?? 0)
    if (width > screen.width && width > window.widestPage.width) {
      const wide = [...document.body.querySelectorAll('*')].find((el) => el.getBoundingClientRect().right > screen.width + tolerance)
      window.widestPage = { width, after: window.lastAction, element: wide ? `${wide.tagName.toLowerCase()}.${wide.getAttribute('class') ?? ''}` : 'unknown' }
    }
    requestAnimationFrame(look)
  }
  requestAnimationFrame(look)
}

async function scrollThrough(tab: Page) {
  await tab.evaluate(async () => {
    window.lastAction = 'scrolling'
    for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight / 2) {
      window.scrollTo({ top: y, behavior: 'instant' })
      await new Promise((done) => setTimeout(done, 120))
    }
  })
}

async function pressEverything(tab: Page) {
  await tab.evaluate(async ({ mostPresses, longestWait }) => {
    const wait = (ms: number) => new Promise((done) => setTimeout(done, ms))
    const label = (button: HTMLElement) => (button.innerText || button.getAttribute('aria-label') || button.className).trim()
    const pressed = new Set<string>()
    const unpressed = () => {
      const seen = new Map<string, number>()
      return [...document.querySelectorAll<HTMLElement>('main button:enabled, .hero button:enabled, a[href^="#term-"], .menu-btn')]
        .filter((button) => button.checkVisibility())
        .map((button) => {
          const name = label(button)
          const nth = (seen.get(name) ?? 0) + 1
          seen.set(name, nth)
          return { button, name, key: `${name} ${nth}` }
        })
        .find(({ key }) => !pressed.has(key))
    }
    const pressAll = async () => {
      for (let next = unpressed(); next; next = unpressed()) {
        if (pressed.size === mostPresses) throw new Error(`still finding new buttons after ${mostPresses} presses, last "${next.name}"`)
        pressed.add(next.key)
        window.lastAction = `pressing "${next.name}"`
        next.button.scrollIntoView({ block: 'center', behavior: 'instant' })
        next.button.click()
        await wait(200)
      }
    }
    const disabledButtonsAreBack = async () => {
      for (let waited = 0; waited < longestWait && document.querySelector('main button:disabled'); waited += 200) await wait(200)
    }
    await pressAll()
    for (const audio of document.querySelectorAll('audio')) audio.dispatchEvent(new Event('ended'))
    await disabledButtonsAreBack()
    await pressAll()
    await disabledButtonsAreBack()
    await pressAll()
  }, { mostPresses: MOST_PRESSES, longestWait: LONGEST_WAIT })
}

export function sidewaysProblem(screenWidth: number, { width, after, element }: { width: number, after: string, element: string }) {
  return width > screenWidth ? [`a finger can slide the page ${width - screenWidth}px sideways after ${after} (widest: ${element})`] : []
}

export async function sidewaysProblems(browser: Browser, url: string, width: number) {
  const context = await browser.newContext({ viewport: { width, height: 760 }, isMobile: true, hasTouch: true })
  const tab = await context.newPage()
  await tab.route((to) => to.origin !== new URL(url).origin, (route) => route.abort())
  await tab.addInitScript(watchWidth, FRACTION_OF_A_PIXEL)
  await tab.goto(url, { waitUntil: 'load' })
  await tab.evaluate(() => document.fonts.ready)
  await scrollThrough(tab)
  await pressEverything(tab)
  const widest = await tab.evaluate(() => window.widestPage)
  await context.close()
  return sidewaysProblem(width, widest)
}
