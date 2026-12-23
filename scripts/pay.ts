// Stryker disable all: browser code (DOM and timers), like scripts/hero.ts. Its markup is tested
// in test/home.test.ts and its behaviour in lint/figure-check.ts.
// The home page figure of "The test passed. Nobody could pay." (`figure: pay`): a press on Pay in the
// old shop, then in the new one, where a glow covers the button. It plays once when it comes into
// view, a click picks a version. With reduced motion, or without JavaScript, it shows the new shop.
// The words come from PAY in scripts/home.ts.
;(() => {
  const fig = document.querySelector<HTMLElement>('.pay-fig')
  if (!fig) return
  const HOLD = 2200
  const buttons = [...fig.querySelectorAll<HTMLButtonElement>('[data-mode]')]
  let auto = !matchMedia('(prefers-reduced-motion: reduce)').matches

  function show(mode: string) {
    fig?.setAttribute('data-shown', mode)
    for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.mode === mode))
    for (const el of fig?.querySelectorAll<HTMLElement>('[data-old]') ?? []) el.textContent = el.dataset[mode] ?? ''
  }

  for (const b of buttons) b.addEventListener('click', () => { auto = false; show(b.dataset.mode ?? '') })
  if (!auto) return
  show('old')
  const seen = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return
    seen.disconnect()
    setTimeout(() => { if (auto) show('new') }, HOLD)
  }, { threshold: 0.4 })
  seen.observe(fig)
})()
