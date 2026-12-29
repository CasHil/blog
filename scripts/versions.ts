// Stryker disable all: tested in a browser, https://github.com/CasHil/blog/blob/main/lint/figure-check.ts
;(() => {
  const fig = document.currentScript?.previousElementSibling
  if (!(fig instanceof HTMLElement)) return
  const HOLD = 2200
  const [button] = fig.querySelectorAll<HTMLButtonElement>('[data-mode]')
  const NEXT = { old: ['new', 'Take the tip off'], new: ['old', 'Put the tip back'] } as const
  let auto = !matchMedia('(prefers-reduced-motion: reduce)').matches

  function show(mode: 'old' | 'new') {
    fig?.setAttribute('data-shown', mode)
    ;[button.dataset.mode, button.textContent] = NEXT[mode]
    for (const el of fig?.querySelectorAll<HTMLElement>('[data-old]') ?? []) el.textContent = el.dataset[mode] ?? ''
  }

  button.addEventListener('click', () => {
    auto = false
    show(button.dataset.mode === 'old' ? 'old' : 'new')
  })

  if (!auto) return
  show('old')
  const seen = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return
    seen.disconnect()
    setTimeout(() => { if (auto) show('new') }, HOLD)
  }, { threshold: 0.4 })
  seen.observe(fig)
})()
