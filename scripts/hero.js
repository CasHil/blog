// Stryker disable all: browser code (canvas and DOM), which node:test can't run, like the site's
// other browser code in scripts/vis and scripts/article. Its markup is tested in test/home.test.mjs.
// The home page figure of "The brakes were the accelerator" (`figure: gate`): agent pull requests flowing into main. First every one waits for me
// and they pile up; then the checks decide, the bad ones bounce and the rest merge on their own.
// That is the argument of "The brakes were the accelerator" in ten seconds. A bad PR looks the
// same as a good one until something checks it, because agent code looks right far more often
// than it is right. Plain canvas, no dependencies. With reduced motion it draws one still frame.
;(() => {
  const fig = document.querySelector('.gate-fig')
  if (!fig) return
  const canvas = fig.querySelector('canvas')
  const ctx = canvas.getContext('2d')
  const buttons = [...fig.querySelectorAll('[data-mode]')]
  const out = { merged: fig.querySelector('[data-count=merged]'), bugs: fig.querySelector('[data-count=bugs]'), back: fig.querySelector('[data-count=back]') }
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  const css = getComputedStyle(fig)
  // Colours come from the page (scripts/site.css, .gate-fig), so the figure follows the theme.
  const v = (name, fallback) => css.getPropertyValue(name).trim() || fallback
  const C = { pr: v('--fig-pr', '#1f1d52'), prText: v('--fig-pr-text', '#fbf7ec'), main: v('--fig-main', '#1f1d52'), sun: v('--fig-gate', '#f2b705'), label: v('--fig-label', '#1f1d52'), muted: v('--fig-muted', '#5f5d84'), bad: v('--fig-bad', '#c0392b'), line: v('--fig-line', 'rgba(31,29,82,0.18)') }

  let W = 0, H = 0, lanes = [], gateX = 0, mainX = 0
  function size() {
    const r = canvas.getBoundingClientRect()
    const dpr = Math.min(devicePixelRatio || 1, 2)
    W = r.width; H = r.height
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    const n = H < 300 ? 4 : 5
    lanes = Array.from({ length: n }, (_, i) => 34 + (i + 0.5) * ((H - 52) / n))
    gateX = Math.round(W * 0.6); mainX = W - 18
  }

  const PW = 46, PH = 20, GAP = 54
  let mode = 'hand', tokens = [], seq = 1, count = { merged: 0, bugs: 0, back: 0 }
  let spawnAt = 0, handFree = 0, autoSwitch = still ? 0 : 6500, started = 0

  function setMode(m, fromUser) {
    mode = m
    if (fromUser) autoSwitch = 0
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === m)))
    fig.dataset.mode = m
    if (still) stillFrame()
  }
  buttons.forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode, true)))

  function spawn(now) {
    const free = lanes.map((y, i) => i).filter((i) => !tokens.some((t) => t.lane === i && t.x < PW + 8))
    if (!free.length) return
    const lane = free[Math.floor(Math.random() * free.length)]
    tokens.push({ id: seq++, lane, x: -PW, y: lanes[lane], vy: 0, bad: Math.random() < 0.22, state: 'go', t: now, a: 1 })
  }

  // How far a token may travel this frame: up to the gate, or up to the token in front of it.
  function limit(tok) {
    if (tok.state !== 'go') return Infinity
    let stop = gateX - PW / 2 - 6
    for (const o of tokens) if (o !== tok && o.lane === tok.lane && o.x > tok.x && o.state !== 'out') stop = Math.min(stop, o.x - GAP)
    return stop
  }

  function step(now, dt) {
    if (now > spawnAt) { spawn(now); spawnAt = now + (mode === 'hand' ? 420 : 380) }
    const speed = 150 * dt
    for (const t of tokens) {
      if (t.state === 'go') {
        t.x = Math.min(t.x + speed, limit(t))
        const atGate = t.x >= gateX - PW / 2 - 7
        if (atGate) {
          if (mode === 'checks') { t.state = 'check'; t.t = now }
          else if (now >= handFree) { t.state = 'check'; t.t = now; handFree = now + 1500 }
        }
      } else if (t.state === 'check') {
        const wait = mode === 'checks' ? 260 : 1300
        if (now - t.t > wait) {
          // By hand you miss some: a bad PR that looks right gets through one time in two.
          const caught = t.bad && (mode === 'checks' || Math.random() < 0.5)
          t.state = caught ? 'back' : 'pass'; t.t = now; t.seen = t.bad
          if (caught) count.back++
        }
      } else if (t.state === 'pass') {
        t.x += speed * 1.4
        if (t.x >= mainX - PW / 2) { t.state = 'out'; t.t = now; count[t.bad ? 'bugs' : 'merged']++ }
      } else if (t.state === 'back') {
        t.vy += 900 * dt; t.y += t.vy * dt; t.x -= speed * 0.3; t.a = Math.max(0, t.a - dt * 1.4)
        if (t.a === 0) t.state = 'gone'
      } else if (t.state === 'out') {
        t.a = Math.max(0, t.a - dt * 3)
        if (t.a === 0) t.state = 'gone'
      }
    }
    tokens = tokens.filter((t) => t.state !== 'gone')
    if (autoSwitch && now - started > autoSwitch) { autoSwitch = 0; setMode('checks') }
  }

  function pill(t) {
    const x = t.x - PW / 2, y = t.y - PH / 2
    const shown = t.state === 'back' || (t.seen && t.state !== 'go' && t.state !== 'check')
    ctx.globalAlpha = t.a
    ctx.fillStyle = shown ? C.bad : C.pr
    ctx.beginPath(); ctx.roundRect(x, y, PW, PH, PH / 2); ctx.fill()
    ctx.fillStyle = C.prText
    ctx.font = '700 11px Figtree, system-ui, sans-serif'
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    ctx.fillText(shown ? (t.state === 'back' ? '✕ #' + t.id : 'bug') : 'PR #' + t.id, t.x, t.y + 0.5)
    ctx.globalAlpha = 1
  }

  function draw(now) {
    ctx.clearRect(0, 0, W, H)
    // lanes
    ctx.strokeStyle = C.line; ctx.lineWidth = 1; ctx.setLineDash([2, 6])
    for (const y of lanes) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(mainX, y); ctx.stroke() }
    ctx.setLineDash([])
    // main
    ctx.strokeStyle = C.main; ctx.lineWidth = 3
    ctx.beginPath(); ctx.moveTo(mainX, lanes[0] - 16); ctx.lineTo(mainX, lanes[lanes.length - 1] + 16); ctx.stroke()
    // the gate: me, or the checks
    const busy = tokens.some((t) => t.state === 'check')
    ctx.fillStyle = C.sun
    ctx.globalAlpha = busy ? 1 : 0.75
    ctx.beginPath(); ctx.roundRect(gateX - 3, lanes[0] - 18, 6, lanes[lanes.length - 1] - lanes[0] + 36, 3); ctx.fill()
    ctx.globalAlpha = 1
    ctx.font = '700 12px Figtree, system-ui, sans-serif'; ctx.textBaseline = 'alphabetic'
    ctx.fillStyle = C.label; ctx.textAlign = 'center'
    ctx.fillText(mode === 'hand' ? 'you, reviewing' : 'tests · types · lint', gateX, 18)
    ctx.fillStyle = C.muted; ctx.textAlign = 'left'
    ctx.fillText('PRs from AI agents →', 0, 18)
    ctx.fillStyle = C.label; ctx.textAlign = 'right'
    ctx.fillText('main', mainX + 4, 18)
    // a check in progress gets a ring
    for (const t of tokens) if (t.state === 'check') {
      const p = Math.min(1, (now - t.t) / (mode === 'checks' ? 260 : 1300))
      ctx.strokeStyle = C.sun; ctx.lineWidth = 2
      ctx.beginPath(); ctx.arc(gateX, t.y, 16, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2); ctx.stroke()
    }
    for (const t of tokens) pill(t)
    out.merged.textContent = count.merged
    out.bugs.textContent = count.bugs
    out.back.textContent = count.back
  }

  // One still frame for reduced motion: the moment the argument is clearest in each mode.
  function stillFrame() {
    tokens = []; count = mode === 'hand' ? { merged: 3, bugs: 1, back: 1 } : { merged: 14, bugs: 0, back: 5 }
    lanes.forEach((y, i) => {
      if (mode === 'hand') for (let k = 0; k < 3 + (i % 2); k++) tokens.push({ id: 20 + i * 4 + k, lane: i, x: gateX - PW / 2 - 7 - k * GAP, y, state: k === 0 && i === 1 ? 'check' : 'go', t: performance.now() - 600, a: 1 })
      else tokens.push({ id: 40 + i, lane: i, x: gateX + 60 + (i % 3) * 70, y, state: 'pass', a: 1 }, { id: 30 + i, lane: i, x: gateX - 120 - (i % 2) * 90, y, state: 'go', a: 1 })
    })
    if (mode === 'checks') tokens.push({ id: 29, lane: 2, x: gateX - 20, y: lanes[2] + 40, state: 'back', seen: true, bad: true, a: 0.6 })
    draw(performance.now())
  }

  size()
  addEventListener('resize', () => { size(); if (still) stillFrame() })
  setMode('hand')
  if (still) { stillFrame(); return }

  let last = 0, visible = true
  new IntersectionObserver(([e]) => { visible = e.isIntersecting }).observe(canvas)
  document.addEventListener('visibilitychange', () => { last = 0 })
  function frame(now) {
    if (!started) started = now
    if (visible && !document.hidden) {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0
      step(now, dt); draw(now)
    }
    last = now
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
})()
