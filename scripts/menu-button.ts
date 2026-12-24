// Stryker disable all: browser code (DOM events), which node:test can't run. lint/menu-check.ts
// tests it in a browser.
;(() => {
  const header = document.querySelector('.top')
  const button = header?.querySelector<HTMLElement>('.menu-btn')
  const label = button?.querySelector('.menu-label')
  if (!header || !button || !label) return
  const isOpen = () => button.getAttribute('aria-expanded') === 'true'
  const set = (open: boolean) => {
    header.classList.toggle('is-open', open)
    button.setAttribute('aria-expanded', String(open))
    label.textContent = open ? 'Close' : 'Menu'
  }
  header.classList.add('has-menu')
  button.addEventListener('click', () => set(!isOpen()))
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !isOpen()) return
    set(false)
    button.focus()
  })
  const names = [...header.querySelectorAll<HTMLElement>('.top-nav a:has(.menu-name)')]
  const here = names.find((link) => link.hasAttribute('aria-current'))
  const mark = (page: HTMLElement | undefined) => {
    for (const link of names) link.toggleAttribute('data-tapped', link === page && page !== here)
    for (const link of names) link.removeAttribute('aria-current')
    page?.setAttribute('aria-current', 'page')
  }
  for (const link of names) link.addEventListener('click', (e) => {
    if (isOpen() && e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) mark(link)
  })
  header.addEventListener('focusout', (e) => {
    const next = (e as FocusEvent).relatedTarget
    if (next instanceof Node && !header.contains(next)) set(false)
  })
  const slideOnlyInView = (e: PageSwapEvent | PageRevealEvent) => {
    if (header.getBoundingClientRect().bottom <= 0) e.viewTransition?.skipTransition()
  }
  addEventListener('pageswap', slideOnlyInView)
  addEventListener('pagereveal', slideOnlyInView)
  addEventListener('pageshow', () => {
    set(false)
    mark(here)
  })
})()
