// Stryker disable all: browser code (DOM and timers), like scripts/hero.ts. Its markup is tested
// in test/home.test.ts and its behaviour in lint/figure-check.ts.
// The home page figure of "I asked for proof and got 21 screenshots" (`figure: takes`): two checks
// that pass on the new version, then the same two on the old version, where one of them passes too.
// It plays once when it comes into view, a click picks a side. With reduced motion, or without
// JavaScript, it shows the finished state. The words come from TAKES in scripts/home.ts.
;(() => {
  const fig = document.querySelector<HTMLElement>('.takes-fig')
  if (!fig) return
  const HOLD = 2200
  const buttons = [...fig.querySelectorAll<HTMLButtonElement>('[data-mode]')]
  let auto = !matchMedia('(prefers-reduced-motion: reduce)').matches

  function show(mode: string) {
    fig?.setAttribute('data-shown', mode)
    for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.mode === mode))
    for (const el of fig?.querySelectorAll<HTMLElement>('[data-new]') ?? []) el.textContent = el.dataset[mode] ?? ''
  }

  for (const b of buttons) b.addEventListener('click', () => { auto = false; show(b.dataset.mode ?? '') })
  if (!auto) return
  show('new')
  const seen = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return
    seen.disconnect()
    setTimeout(() => { if (auto) show('both') }, HOLD)
  }, { threshold: 0.4 })
  seen.observe(fig)
})()
