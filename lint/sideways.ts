import type { Browser, Page } from 'playwright-core'

declare global { interface Window { widestPage: { width: number, after: string, element: string }, lastAction: string } }

const FRACTION_OF_A_PIXEL = 0.5
const SMALL_PHONE = 320
const LARGE_PHONE = 412
const SMALL_PHONE_ENLARGED_TO_150 = 240
const LARGE_PHONE_ENLARGED_TO_150 = 275
export const SIDEWAYS_WIDTHS = [SMALL_PHONE_ENLARGED_TO_150, LARGE_PHONE_ENLARGED_TO_150, SMALL_PHONE, LARGE_PHONE]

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
  await tab.evaluate(async () => {
    for (const button of document.querySelectorAll<HTMLElement>('main button, .hero button, a[href^="#term-"], .menu-btn')) {
      window.lastAction = `pressing "${(button.innerText || button.getAttribute('aria-label') || button.className).trim()}"`
      button.scrollIntoView({ block: 'center', behavior: 'instant' })
      button.click()
      await new Promise((done) => setTimeout(done, 200))
    }
  })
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
