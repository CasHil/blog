// Stryker disable all: tested in a browser, https://github.com/CasHil/blog/blob/main/lint/figure-check.ts
;(() => {
  const fig = document.currentScript?.previousElementSibling
  if (!(fig instanceof HTMLElement)) return
  const HOLD = 2200
  const [page] = fig.querySelectorAll('.order-page')
  const [wheel] = fig.querySelectorAll<HTMLElement>('.wheel')
  const [controls] = fig.querySelectorAll<HTMLElement>('.order-turn')
  const buttons = [...fig.querySelectorAll<HTMLButtonElement>('[data-step]')]
  let at = 1
  let auto = !matchMedia('(prefers-reduced-motion: reduce)').matches
  let from: number | undefined

  const rolls = [...fig.querySelectorAll('.roll')]

  function show(to: number) {
    at = Math.max(0, Math.min(wheel.children.length - 1, to))
    fig?.setAttribute('data-at', String(at))
    fig?.setAttribute('style', `--at:${at}`)
    for (const roll of rolls) [...roll.children].forEach((el, i) => el.setAttribute('aria-hidden', String(i !== at)))
    wheel.parentElement?.setAttribute('aria-label', `${wheel.previousSibling?.textContent?.slice(1)}${wheel.children[at].textContent}`)
    for (const b of buttons) b.setAttribute('aria-disabled', String(at === (b.dataset.step === '1' ? wheel.children.length - 1 : 0)))
  }

  function turn(step: number) {
    auto = false
    page.setAttribute('aria-live', 'polite')
    show(at + step)
  }

  for (const b of buttons) b.addEventListener('click', () => turn(Number(b.dataset.step)))
  controls.addEventListener('keydown', (e) => {
    const step = { ArrowUp: -1, ArrowDown: 1 }[e.key]
    if (!step) return
    e.preventDefault()
    turn(step)
  })

  wheel.addEventListener('pointerdown', (e) => {
    auto = false
    from = e.clientY
    wheel.setPointerCapture(e.pointerId)
    wheel.classList.add('is-held')
  })
  wheel.addEventListener('pointermove', (e) => {
    if (from !== undefined) wheel.style.setProperty('--drag', `${e.clientY - from}px`)
  })
  function letGo(e: PointerEvent) {
    if (from === undefined) return
    const moved = e.clientY - from
    const { top, height } = wheel.getBoundingClientRect()
    from = undefined
    wheel.classList.remove('is-held')
    wheel.style.removeProperty('--drag')
    turn(Math.abs(moved) < 6 ? Math.round((e.clientY - top) / height * 2 - 1) : Math.round(-moved / 48))
  }
  for (const end of ['pointerup', 'pointercancel'] as const) wheel.addEventListener(end, letGo)

  if (!auto) return
  show(0)
  const seen = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return
    seen.disconnect()
    setTimeout(() => { if (auto) show(1) }, HOLD)
  }, { threshold: 0.4 })
  seen.observe(fig)
})()
