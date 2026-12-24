// Stryker disable all: browser code (DOM and animation frames), like scripts/hero.ts. Its markup is
// tested in test/home.test.ts and its behaviour in lint/figure-check.ts.
// The home page figure of "Rust didn't make it faster by itself" (`figure: race`): C and Rust index
// the same 12 minutes of audio, each in its measured time relative to C. First the
// straight port, which finishes together with C, then the port with work removed, then on four
// cores. It plays the three once when it comes into view and stops. A click picks one and replays
// it. With reduced motion it shows each one finished. The times come from RACE in scripts/home.ts.
;(() => {
  const fig = document.querySelector<HTMLElement>('.race-fig')
  if (!fig) return
  const C_RUNS = 3600, HOLD = 1800
  const buttons = [...fig.querySelectorAll<HTMLButtonElement>('[data-mode]')]
  const lanes = [...fig.querySelectorAll<HTMLElement>('.race-lane')]
  const result = fig.querySelector<HTMLElement>('.race-result')
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  const [rail] = fig.querySelectorAll<HTMLElement>('.race-rail')
  let mode = 0, clock = 0, last = 0, auto = true, visible = false, frame = 0

  const total = (lane: HTMLElement) => parseFloat(buttons[mode].dataset[lane.dataset.lane ?? ''] ?? '') * C_RUNS
  const longest = () => Math.max(...lanes.map(total))

  function draw() {
    for (const lane of lanes) {
      const ms = Math.min(clock, total(lane))
      const done = ms >= total(lane)
      lane.dataset.done = String(done)
      for (const bar of lane.querySelectorAll<HTMLElement>('.race-run')) bar.style.transform = `scaleX(${ms / total(lane)})`
      const time = lane.querySelector('.race-time')
      if (time) time.textContent = `${(ms / C_RUNS).toFixed(2)}×`
    }
    const stop = Number(buttons[mode].style.getPropertyValue('--at'))
    rail.style.setProperty('--run', String(Math.min(1, clock / total(lanes[1])) * stop))
    result?.classList.toggle('is-in', clock >= longest())
  }

  function start(next: number) {
    mode = next
    clock = still ? longest() : 0
    buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === mode)))
    const { cores, times, note } = buttons[mode].dataset
    fig?.setAttribute('data-cores', cores ?? '1')
    if (result) {
      const strong = document.createElement('b')
      strong.textContent = times ?? ''
      result.replaceChildren(strong, ` ${note}`)
    }
    draw()
    if (!still) run()
  }

  function tick(now: number) {
    frame = 0
    clock += last ? Math.min(50, now - last) : 0
    last = now
    draw()
    if (clock < longest() + (auto ? HOLD : 0)) return run()
    if (auto && mode < buttons.length - 1) return start(mode + 1)
    auto = false
  }

  function run() {
    if (!frame && visible) frame = requestAnimationFrame(tick)
  }

  buttons.forEach((b, i) => b.addEventListener('click', () => { auto = false; start(i) }))
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    last = 0
    if (!still) run()
  }, { threshold: 0.4 }).observe(fig)
  start(0)
})()
;(() => {
  const [rail] = document.querySelectorAll<HTMLElement>('.race-rail')
  const [knob] = document.querySelectorAll<HTMLElement>('.race-knob')
  if (!rail || !knob) return
  const stops = [...rail.querySelectorAll<HTMLButtonElement>('[data-mode]')]
  const along = (e: PointerEvent) => {
    const { left, width } = rail.getBoundingClientRect()
    return Math.max(0, Math.min(1, (e.clientX - left) / width))
  }
  knob.addEventListener('pointerdown', (e) => {
    knob.setPointerCapture(e.pointerId)
    rail.style.setProperty('--drag', String(along(e)))
  })
  knob.addEventListener('pointermove', (e) => {
    if (knob.hasPointerCapture(e.pointerId)) rail.style.setProperty('--drag', String(along(e)))
  })
  knob.addEventListener('pointerup', (e) => {
    rail.style.removeProperty('--drag')
    const gaps = stops.map((stop) => Math.abs(Number(stop.style.getPropertyValue('--at')) - along(e)))
    stops[gaps.indexOf(Math.min(...gaps))].click()
  })
  knob.addEventListener('pointercancel', () => rail.style.removeProperty('--drag'))
})()
