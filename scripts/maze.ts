// Stryker disable all: browser code (DOM and animation frames), like scripts/race.ts. Its markup is
// tested in test/home.test.mjs and its behaviour in lint/figure-check.mjs.
// The home page figure of "If you want to learn, you need the friction" (`figure: maze`): one puzzle
// solved twice. Asking jumps straight from the question to the answer. Working it out searches
// step by step, so every place on the way lights up before the answer does. It plays both once
// when it comes into view and stops. A click picks one and replays it. With reduced motion it shows
// each one finished. The graph and its steps come from MAZE in scripts/home.mjs.
const mazeStep = (el: SVGElement) => Number(el.dataset.step)
;(() => {
  const fig = document.querySelector<HTMLElement>('.maze-fig')
  const result = fig?.querySelector<HTMLElement>('.maze-result')
  if (!fig || !result) return
  const STEP = 520, PAUSE = 2200
  const buttons = [...fig.querySelectorAll<HTMLButtonElement>('[data-mode]')]
  const parts = [...fig.querySelectorAll<SVGElement>('[data-step]')]
  const goal = Math.max(...parts.map(mazeStep))
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  let auto = !still, timer = 0

  // Asking takes one step: only the question and the answer light up.
  const lit = (el: SVGElement, mode: string, step: number) =>
    mode === 'work' ? mazeStep(el) <= step : mazeStep(el) === 0 || (step > 0 && el.matches('.maze-goal'))

  function show(mode: string, step: number) {
    const done = step >= (mode === 'work' ? goal : 1)
    parts.forEach((el) => el.classList.toggle('is-lit', lit(el, mode, step)))
    fig?.setAttribute('data-done', String(done))
    if (!done) timer = window.setTimeout(show, STEP, mode, step + 1)
    else if (auto && mode === 'ask') timer = window.setTimeout(start, PAUSE, 'work')
  }

  function start(mode: string) {
    clearTimeout(timer)
    fig?.setAttribute('data-mode', mode)
    for (const b of buttons) {
      b.setAttribute('aria-pressed', String(b.dataset.mode === mode))
      if (b.dataset.mode === mode && result) result.textContent = b.dataset.note ?? ''
    }
    show(mode, still ? goal : 0)
  }

  buttons.forEach((b) => b.addEventListener('click', () => { auto = false; start(b.dataset.mode ?? 'ask') }))
  if (still) return start('ask')
  const seen = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return
    seen.disconnect()
    if (auto) start('ask')
  }, { threshold: 0.4 })
  seen.observe(fig)
})()
