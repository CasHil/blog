// Stryker disable all: browser code (canvas and DOM), which node:test can't run, like the site's
// other browser code in scripts/vis and scripts/article. Its markup is tested in test/home.test.ts
// and its drawing in lint/figure-check.ts.
// The home page figure of "The brakes were the accelerator" (`figure: gate`): agent pull requests
// flowing into main. First every one waits for me: they pile up, and a bug that looks right slips
// through. Then the checks go first and bounce the broken ones, and I only see green pull requests
// and decide one thing, whether this is what we want. Plain canvas, no dependencies. With reduced
// motion it draws one still frame per mode. The figure publishes its layout as data attributes
// (gates, labels, clipped pills) so lint/figure-check.ts can check it in a browser.
;(() => {
  const found = document.querySelector<HTMLElement>('.gate-fig')
  const drawing = found?.querySelector('canvas')
  const context = drawing?.getContext('2d')
  if (!found || !drawing || !context) return
  // Named again with their type: the functions below don't know that the check above passed.
  const fig: HTMLElement = found, canvas: HTMLCanvasElement = drawing, ctx: CanvasRenderingContext2D = context
  type Mode = 'hand' | 'checks'
  type GateId = 'human' | 'checks'
  interface Gate { id: GateId, title: string, sub: string, wait: number, pause: number }
  interface Label { text: string, x: number, y: number, align: 'left' | 'right' | 'center', font: string, color: string }
  interface Placed extends Label { x0: number, x1: number, y0: number, y1: number }
  // One pull request: where it is (x, y, falling at vy), how visible (a), since when it's in this
  // state (t), and in a still frame how far its check is (p).
  interface Token {
    id: number, lane: number, x: number, y: number, vy: number, a: number, t: number, p?: number
    kind: 'ok' | 'bug' | 'off', state: 'go' | 'check' | 'pass' | 'back' | 'out'
    cleared: GateId[], gate?: GateId, by?: GateId
  }
  const buttons = [...fig.querySelectorAll<HTMLElement>('[data-mode]')]
  const out = { merged: fig.querySelector('[data-count=merged]'), bugs: fig.querySelector('[data-count=bugs]'), back: fig.querySelector('[data-count=back]') }
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  const css = getComputedStyle(fig)
  // Colours come from the page (scripts/site.css, .gate-fig), so the figure follows the theme.
  const v = (name: string, fallback: string) => css.getPropertyValue(name).trim() || fallback
  const C = { pr: v('--fig-pr', '#1f1d52'), prText: v('--fig-pr-text', '#fbf7ec'), main: v('--fig-main', '#1f1d52'), sun: v('--fig-gate', '#f2b705'), label: v('--fig-label', '#1f1d52'), muted: v('--fig-muted', '#5f5d84'), bad: v('--fig-bad', '#c0392b'), line: v('--fig-line', 'rgba(31,29,82,0.18)') }
  const BOLD = '700 12px Figtree, system-ui, sans-serif', PLAIN = '500 12px Figtree, system-ui, sans-serif'

  // Two gates. The checks are machines: every PR is checked at once, in a quarter of a second.
  // You are one person: one PR at a time. Reading every line takes long; deciding whether a green
  // PR is what we want, with the checks already done, is quick.
  const GATES: Record<Mode, Gate[]> = {
    hand: [{ id: 'human', title: 'you', sub: 'reading every line', wait: 1300, pause: 200 }],
    checks: [
      { id: 'checks', title: 'tests · types · lint', sub: 'does it work?', wait: 260, pause: 0 },
      { id: 'human', title: 'you', sub: 'is this what we want?', wait: 320, pause: 80 },
    ],
  }
  const PW = 46, PH = 20, GAP = 54, ROW1 = 16, ROW2 = 32

  let W = 0, H = 0, lanes: number[] = [], mainX = 0, gates: (Gate & { x: number })[] = [], labels: Placed[] = []
  let mode: Mode = 'hand', tokens: Token[] = [], seq = 1, count = { merged: 0, bugs: 0, back: 0 }
  let spawnAt = 0, humanFree = 0, autoSwitch = still ? 0 : 6500, started = 0, clipped = 0

  function size() {
    const r = canvas.getBoundingClientRect()
    const dpr = Math.min(devicePixelRatio || 1, 2)
    W = r.width; H = r.height
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    const n = H < 300 ? 4 : 5, top = 46, bottom = H - 26
    lanes = Array.from({ length: n }, (_, i) => top + (i + 0.5) * ((bottom - top) / n))
    mainX = W - 4
    layout()
  }

  // Where the gates stand and where their labels go. The human gate stands in the same place in
  // both modes; the checks come in before it. Labels are measured, kept inside the canvas and
  // pushed apart when they would touch; the one at the bottom is lifted until its arrow fits.
  function layout() {
    const x = { checks: Math.round(W * 0.36), human: Math.round(W * 0.7) }
    gates = GATES[mode].map((g) => ({ ...g, x: x[g.id] }))
    const want: Label[] = [
      { text: 'main', x: W, y: ROW1, align: 'right', font: BOLD, color: C.label },
      { text: 'PRs from AI agents →', x: 0, y: H - 6, align: 'left', font: PLAIN, color: C.muted },
      ...gates.flatMap((g): Label[] => [
        { text: g.title, x: g.x, y: ROW1, align: 'center', font: BOLD, color: C.label },
        { text: g.sub, x: g.x, y: ROW2, align: 'center', font: PLAIN, color: C.muted },
      ]),
    ]
    labels = want.map(box)
    for (const y of [ROW1, ROW2]) spread(labels.filter((l) => l.y === y).toSorted((a, b) => a.x0 - b.x0))
    fig.dataset.gates = gates.map((g) => g.id).join(',')
    fig.dataset.gateX = gates.map((g) => g.x).join(',')
    fig.dataset.size = `${Math.round(W)}x${Math.round(H)}`
    fig.dataset.labels = JSON.stringify(labels.map(({ text, x0, x1, y0, y1 }) => ({ text, x0: +x0.toFixed(1), x1: +x1.toFixed(1), y0: +y0.toFixed(1), y1: +y1.toFixed(1) })))
  }

  function box(l: Label): Placed {
    ctx.font = l.font
    const m = ctx.measureText(l.text)
    const x0 = l.align === 'left' ? l.x : l.align === 'right' ? l.x - m.width : l.x - m.width / 2
    const y = Math.min(l.y, H - 1 - m.actualBoundingBoxDescent)
    return { ...l, y, x0, x1: x0 + m.width, y0: y - m.actualBoundingBoxAscent, y1: y + m.actualBoundingBoxDescent }
  }

  // One row of labels, left to right: keep each inside the canvas, at least 10px from the one before.
  function spread(row: Placed[]) {
    let edge = 0
    for (const l of row) { const dx = Math.max(0, edge - l.x0); l.x0 += dx; l.x1 += dx; edge = l.x1 + 10 }
    edge = W
    for (const l of row.toReversed()) { const dx = Math.min(0, edge - l.x1); l.x0 += dx; l.x1 += dx; edge = l.x0 - 10 }
  }

  function setMode(m: Mode, fromUser = false) {
    mode = m
    if (fromUser) autoSwitch = 0
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === m)))
    fig.dataset.mode = m
    fig.querySelector('figcaption')?.replaceChildren(buttons.find((b) => b.dataset.mode === m)?.dataset.note ?? '')
    count = { merged: 0, bugs: 0, back: 0 }
    layout()
    for (const t of tokens) if (t.state === 'check' && !gates.some((g) => g.id === t.gate)) t.state = 'go'
    if (still) stillFrame()
  }
  buttons.forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode === 'checks' && mode === 'hand' ? 'checks' : 'hand', true)))

  // A PR is fine, has a bug that looks right, or works but isn't what we wanted.
  function spawn(now: number) {
    const free = lanes.map((y, i) => i).filter((i) => !tokens.some((t) => t.lane === i && t.x < PW * 1.5 + 8))
    if (!free.length) return
    const lane = free[Math.floor(Math.random() * free.length)]
    const r = mode === 'hand' && !count.bugs && !tokens.some((t) => t.kind === 'bug') ? 0 : Math.random()
    tokens.push({ id: seq++, lane, x: PW / 2 + 1, y: lanes[lane], vy: 0, kind: r < 0.22 ? 'bug' : r < 0.3 ? 'off' : 'ok', state: 'go', cleared: [], t: now, a: 0 })
  }

  const nextGate = (t: Token) => gates.find((g) => !t.cleared.includes(g.id) && g.x > t.x)

  // How far a token may travel this frame: up to its next gate, or up to the token in front of it.
  function limit(t: Token) {
    const g = nextGate(t)
    let stop = g ? g.x - PW / 2 - 6 : Infinity
    for (const o of tokens) if (o !== t && o.lane === t.lane && o.x > t.x && o.state !== 'back' && o.state !== 'out') stop = Math.min(stop, o.x - GAP)
    return stop
  }

  // What a gate decides. The checks bounce every bug. You catch what isn't wanted, and when you
  // read every line yourself, half the bugs that look right.
  function verdict(t: Token, g: Gate) {
    if (g.id === 'checks') return t.kind === 'bug'
    return t.kind === 'off' || (t.kind === 'bug' && count.bugs > 0 && Math.random() < 0.5)
  }

  function arrive(t: Token, now: number) {
    const g = nextGate(t)
    if (!g || t.x < g.x - PW / 2 - 7) return
    if (g.id === 'human' && now < humanFree) return
    if (g.id === 'human') humanFree = now + g.wait + g.pause
    t.state = 'check'; t.gate = g.id; t.t = now
  }

  function decide(t: Token, now: number) {
    const g = gates.find((x) => x.id === t.gate)
    if (!g || now - t.t < g.wait) return
    t.cleared.push(g.id); t.t = now
    if (verdict(t, g)) { t.state = 'back'; t.by = g.id; count.back++ }
    else t.state = nextGate(t) ? 'go' : 'pass'
  }

  function step(now: number, dt: number) {
    if (now > spawnAt) { spawn(now); spawnAt = now + 420 }
    const speed = 150 * dt
    for (const t of tokens) {
      if (t.state === 'go') {
        t.a = Math.min(1, t.a + dt * 4)
        t.x = Math.min(t.x + speed, limit(t))
        if (!nextGate(t)) t.state = 'pass'
        else arrive(t, now)
      } else if (t.state === 'check') decide(t, now)
      else if (t.state === 'pass') {
        t.a = Math.min(1, t.a + dt * 4)
        t.x += speed * 1.4
        if (t.x >= mainX - PW / 2 - 2) { t.state = 'out'; count[t.kind === 'bug' ? 'bugs' : 'merged']++ }
      } else if (t.state === 'back') {
        t.vy = Math.min(t.vy + 120 * dt, 40); t.y += t.vy * dt; t.x -= speed * 0.4; t.a = Math.max(0, t.a - dt * 1.6)
      } else if (t.state === 'out') t.a = Math.max(0, t.a - dt * 3)
    }
    tokens = tokens.filter((t) => t.a > 0 || t.state === 'go')
    if (autoSwitch && now - started > autoSwitch) { autoSwitch = 0; setMode('checks') }
  }

  // A bug the checks or you bounced is red with a cross; one that got into main is red and says
  // so. A PR you sent back because it isn't what we want is muted, with a return arrow.
  function look(t: Token) {
    if (t.state === 'back' && t.by === 'human' && t.kind === 'off') return { fill: C.muted, text: '↩ #' + t.id }
    if (t.state === 'back') return { fill: C.bad, text: '✕ bug' }
    if (t.kind === 'bug' && (t.state === 'pass' || t.state === 'out')) return { fill: C.bad, text: 'bug' }
    return { fill: C.pr, text: '#' + t.id }
  }

  function pill(t: Token) {
    const x = t.x - PW / 2, y = t.y - PH / 2, { fill, text } = look(t)
    if (t.a > 0.5 && (x < -0.5 || x + PW > W + 0.5)) clipped++
    ctx.globalAlpha = t.a
    ctx.fillStyle = fill
    ctx.beginPath(); ctx.roundRect(x, y, PW, PH, PH / 2); ctx.fill()
    ctx.fillStyle = C.prText
    ctx.font = '700 11px Figtree, system-ui, sans-serif'
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    ctx.fillText(text, t.x, t.y + 0.5)
    ctx.globalAlpha = 1
  }

  function drawGates(now: number) {
    const top = lanes[0] - 18, height = lanes[lanes.length - 1] - lanes[0] + 36
    for (const g of gates) {
      const busy = tokens.some((t) => t.state === 'check' && t.gate === g.id)
      ctx.fillStyle = C.sun; ctx.globalAlpha = busy ? 1 : 0.75
      ctx.beginPath(); ctx.roundRect(g.x - 3, top, 6, height, 3); ctx.fill()
      ctx.globalAlpha = 1
    }
    // A check in progress gets a ring that fills up.
    ctx.strokeStyle = C.sun; ctx.lineWidth = 2
    for (const t of tokens) if (t.state === 'check') {
      const g = gates.find((x) => x.id === t.gate)
      if (!g) continue
      const p = Math.max(0.05, Math.min(1, t.p ?? (now - t.t) / g.wait))
      ctx.beginPath(); ctx.arc(g.x, t.y, 16, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2); ctx.stroke()
    }
  }

  function draw(now: number) {
    ctx.clearRect(0, 0, W, H)
    ctx.strokeStyle = C.line; ctx.lineWidth = 1; ctx.setLineDash([2, 6])
    for (const y of lanes) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(mainX, y); ctx.stroke() }
    ctx.setLineDash([])
    ctx.strokeStyle = C.main; ctx.lineWidth = 3
    ctx.beginPath(); ctx.moveTo(mainX, lanes[0] - 18); ctx.lineTo(mainX, lanes[lanes.length - 1] + 18); ctx.stroke()
    drawGates(now)
    ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left'
    for (const l of labels) { ctx.font = l.font; ctx.fillStyle = l.color; ctx.fillText(l.text, l.x0, l.y) }
    clipped = 0
    for (const t of tokens) pill(t)
    for (const k of ['merged', 'bugs', 'back'] as const) out[k]?.replaceChildren(String(count[k]))
  }

  // One still frame per mode for reduced motion, the moment each mode is clearest. By hand: a
  // queue in every lane, one PR being read, and a bug that got into main. Checks first: a bug
  // bounced by the checks, green PRs on their way to you, one you send back, the rest merging.
  const T = (id: number, lane: number, x: number, state: Token['state']): Token => ({ id, lane, x, y: lanes[lane], vy: 0, t: 0, state, kind: 'ok', cleared: [], a: 1 })
  const extend = (t: Token, more: Partial<Token>): Token => Object.assign(t, more)
  function stillHand() {
    const h = gates[0].x, front = h - PW / 2 - 7
    lanes.forEach((y, i) => {
      for (let k = 0; front - k * GAP - PW / 2 >= 2; k++) tokens.push(extend(T(20 + i * 5 + k, i, front - k * GAP, k === 0 && i === 1 ? 'check' : 'go'), { gate: 'human', p: 0.6 }))
    })
    tokens.push(extend(T(17, lanes.length - 1, (h + mainX) / 2 + 4, 'pass'), { kind: 'bug' }), T(16, 0, (h + mainX) / 2 + 4, 'pass'))
    count = { merged: 3, bugs: 1, back: 1 }
  }
  function stillChecks() {
    const [c, h] = gates.map((g) => g.x), last = lanes.length - 1
    tokens.push(
      T(51, 0, PW / 2 + 12, 'go'), T(50, 2, c - PW / 2 - 7 - GAP, 'go'), extend(T(48, 1, c - PW / 2 - 7, 'check'), { gate: 'checks', p: 0.7 }),
      extend(T(46, last, c - 26, 'back'), { kind: 'bug', by: 'checks', y: lanes[last] + 14, a: 0.7 }),
      extend(T(45, 0, h - PW / 2 - 7, 'check'), { gate: 'human', p: 0.4 }), T(47, 2, (c + h) / 2, 'go'),
      extend(T(44, 1, h - 26, 'back'), { kind: 'off', by: 'human', y: lanes[1] + 14, a: 0.7 }),
      T(43, 2, (h + mainX) / 2 + 4, 'pass'), T(42, last, (h + mainX) / 2 + 4, 'pass'),
    )
    if (last > 3) tokens.push(T(49, 3, (c + h) / 2, 'go'))
    count = { merged: 14, bugs: 0, back: 5 }
  }
  function stillFrame() {
    tokens = []
    if (mode === 'hand') stillHand(); else stillChecks()
    draw(performance.now())
    fig.dataset.clipped = String(clipped)
  }

  size()
  addEventListener('resize', () => { size(); if (still) stillFrame() })
  // Labels are measured: measure again once Figtree has loaded.
  document.fonts?.ready.then(() => { layout(); if (still) stillFrame() })
  setMode('hand')
  if (still) return

  let last = 0, visible = true
  new IntersectionObserver(([e]) => { visible = e.isIntersecting }).observe(canvas)
  document.addEventListener('visibilitychange', () => { last = 0 })
  function frame(now: number) {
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
