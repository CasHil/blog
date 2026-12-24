// Stryker disable all: tested in a browser, https://github.com/CasHil/blog/blob/main/lint/figure-check.ts
;(() => {
  const fig = document.currentScript?.previousElementSibling
  if (!(fig instanceof HTMLElement)) return
  const HOLD = 2200
  const [handle] = fig.querySelectorAll<HTMLButtonElement>('[data-mode]')
  const [glow] = fig.querySelectorAll<HTMLElement>('.pay-glow')
  const [pay] = fig.querySelectorAll<HTMLButtonElement>('.pay-button')
  const [thanks] = fig.querySelectorAll<HTMLElement>('.pay-thanks')
  const NEXT = { old: ['new', 'Put the glow back'], new: ['old', 'Pull this glow off'] } as const
  let auto = !matchMedia('(prefers-reduced-motion: reduce)').matches
  let from: number | undefined
  let dragged = false

  function show(mode: 'old' | 'new') {
    fig?.setAttribute('data-shown', mode)
    ;[handle.dataset.mode, handle.textContent] = NEXT[mode]
    thanks.textContent = ''
    for (const el of fig?.querySelectorAll<HTMLElement>('[data-old]') ?? []) el.textContent = el.dataset[mode] ?? ''
  }
  function flip() {
    auto = false
    show(handle.dataset.mode === 'old' ? 'old' : 'new')
  }

  pay.addEventListener('click', () => { auto = false })
  handle.addEventListener('click', () => {
    if (!dragged) flip()
    dragged = false
  })
  handle.addEventListener('pointerdown', (e) => {
    auto = false
    dragged = false
    from = e.clientY
    handle.setPointerCapture(e.pointerId)
  })
  handle.addEventListener('pointermove', (e) => {
    if (from === undefined) return
    const moved = e.clientY - from
    dragged ||= Math.abs(moved) > 6
    if (dragged) glow.style.setProperty('--drag', `${moved}px`)
  })
  function letGo(e: PointerEvent) {
    const moved = e.clientY - (from ?? e.clientY)
    from = undefined
    glow.style.removeProperty('--drag')
    if (dragged && moved * (handle.dataset.mode === 'old' ? 1 : -1) > 30) flip()
  }
  handle.addEventListener('pointerup', letGo)
  handle.addEventListener('pointercancel', letGo)

  if (!auto) return
  show('old')
  const seen = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return
    seen.disconnect()
    setTimeout(() => {
      if (!auto) return
      show('new')
      setTimeout(() => fig.dispatchEvent(new Event('covered')), 900)
    }, HOLD)
  }, { threshold: 0.4 })
  seen.observe(fig)
})()
;(() => {
  const [shop] = document.querySelectorAll<HTMLElement>('.pay-shop')
  const [pay] = document.querySelectorAll<HTMLButtonElement>('.pay-button')
  const [thanks] = document.querySelectorAll<HTMLElement>('.pay-thanks')
  const [press] = document.querySelectorAll<HTMLElement>('.pay-press')
  if (!shop) return
  pay.addEventListener('click', () => {
    if (shop.parentElement?.dataset.shown === 'old') thanks.textContent = 'Thank you for your order'
  })
  function show(x: number, y: number) {
    press.style.translate = `${x}px ${y}px`
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) press.animate({ opacity: [0, 1, 1, 0], scale: [2, 1, 1.3, 1] }, 900)
  }
  shop.addEventListener('click', (e) => {
    if (!(e.target instanceof HTMLElement) || !e.target.matches('.pay-glow')) return
    const { left, top } = shop.getBoundingClientRect()
    show(e.clientX - left, e.clientY - top)
  })
  shop.parentElement?.addEventListener('covered', () => show(shop.clientWidth * 0.76, pay.offsetTop + pay.offsetHeight / 2))
})()
