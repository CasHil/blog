// Stryker disable all: browser code (DOM events), which node:test can't run. lint/menu-check.mjs
// tests it in a browser: the button opens and closes the list, Escape closes it and puts focus
// back on the button, following a link closes it.
// The phone menu of the header (menu.mjs). The class has-menu hides the links behind the button,
// so a page without JavaScript keeps them visible. The label says what a press does next.
;(() => {
  const header = document.querySelector('.top')
  const button = header?.querySelector('.menu-btn')
  if (!button) return
  const label = button.querySelector('.menu-label')
  const isOpen = () => button.getAttribute('aria-expanded') === 'true'
  const set = (open) => {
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
  for (const link of header.querySelectorAll('.top-nav a')) link.addEventListener('click', () => set(false))
  // Back from the next page: the browser may restore this page as it was left, menu open.
  addEventListener('pageshow', () => set(false))
})()
