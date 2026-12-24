// Stryker disable all: browser code (DOM and timers), like scripts/hero.ts. Its markup is tested
// in test/home.test.ts and its behaviour in lint/figure-check.ts.
;(() => {
  const fig = document.currentScript?.previousElementSibling
  if (!(fig instanceof HTMLElement)) return
  const HOLD = 2200
  const buttons = [...fig.querySelectorAll<HTMLButtonElement>('[data-mode]')]
  const [first, last] = buttons.map((b) => b.dataset.mode ?? '')
  let auto = !matchMedia('(prefers-reduced-motion: reduce)').matches

  function show(mode: string) {
    fig?.setAttribute('data-shown', mode)
    for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.mode === mode))
    for (const el of fig?.querySelectorAll<HTMLElement>(`[data-${first}]`) ?? []) el.textContent = el.dataset[mode] ?? ''
  }

  for (const b of buttons) b.addEventListener('click', () => { auto = false; show(b.dataset.mode ?? '') })
  if (!auto) return
  show(first)
  const seen = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return
    seen.disconnect()
    setTimeout(() => { if (auto) show(last) }, HOLD)
  }, { threshold: 0.4 })
  seen.observe(fig)
})()
