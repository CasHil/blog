// Stryker disable all: browser code (canvas and DOM), which node:test can't run, like the site's
// other browser code in scripts/vis and scripts/article. Its markup is tested in test/home.test.ts
// and its drawing in lint/figure-check.ts.
// The home page figure of "The brakes were the accelerator" (`figure: gate`): agent pull requests
// flowing into main. First every one waits for me: they pile up, and a bug that looks right slips
// through. Then the checks go first and bounce the broken ones, and I only see green pull requests
// and decide one thing, whether this is what we want. Plain canvas, no dependencies. With reduced
// motion it draws one still frame per mode. The figure publishes its layout as data attributes
// (gates, labels, clipped pills) so lint/figure-check.ts can check it in a browser.
{
  type Mode = 'hand' | 'checks'
  type GateId = 'human' | 'checks'
  interface Gate { id: GateId, title: string, sub: string, wait: number, pause: number }
  interface Label { text: string, x: number, y: number, align: 'left' | 'right' | 'center', font: string, color: string }
  interface Placed extends Label { x0: number, x1: number, y0: number, y1: number }
  interface Token {
    id: number, lane: number, x: number, y: number, vy: number, a: number, t: number, p?: number
    kind: 'ok' | 'bug' | 'off', state: 'go' | 'check' | 'pass' | 'back' | 'out'
    cleared: GateId[], gate?: GateId, by?: GateId
  }
  const BOLD = '700 12px Gabarito, system-ui, sans-serif', PLAIN = '500 12px Gabarito, system-ui, sans-serif'

  const GATES: Record<Mode, Gate[]> = {
    hand: [{ id: 'human', title: 'you', sub: 'reading every line', wait: 1300, pause: 200 }],
    checks: [
      { id: 'checks', title: 'tests · types · lint', sub: 'does it work?', wait: 260, pause: 0 },
      { id: 'human', title: 'you', sub: 'is this what we want?', wait: 320, pause: 80 },
    ],
  }
  const PW = 46, PH = 20, GAP = 54, ROW1 = 16, ROW2 = 32
  const SPEED = 150
  const extend = (t: Token, more: Partial<Token>): Token => Object.assign(t, more)

  class GateFigure {
    fig: HTMLElement
    canvas: HTMLCanvasElement
    ctx: CanvasRenderingContext2D
    buttons: HTMLElement[]
    out: Record<'merged' | 'bugs' | 'back', Element | null>
    still = matchMedia('(prefers-reduced-motion: reduce)').matches
    C: ReturnType<GateFigure['colours']>
    W = 0
    H = 0
    lanes: number[] = []
    mainX = 0
    gates: (Gate & { x: number })[] = []
    labels: Placed[] = []
    mode: Mode = 'hand'
    tokens: Token[] = []
    seq = 1
    count = { merged: 0, bugs: 0, back: 0 }
    spawnAt = 0
    humanFree = 0
    autoSwitch = this.still ? 0 : 6500
    started = 0
    clipped = 0
    last = 0
    visible = true

    constructor(fig: HTMLElement, canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D) {
      this.fig = fig
      this.canvas = canvas
      this.ctx = ctx
      this.buttons = [...fig.querySelectorAll<HTMLElement>('[data-mode]')]
      this.out = { merged: fig.querySelector('[data-count=merged]'), bugs: fig.querySelector('[data-count=bugs]'), back: fig.querySelector('[data-count=back]') }
      this.C = this.colours()
    }

    colours() {
      const css = getComputedStyle(this.fig)
      const v = (name: string, fallback: string) => css.getPropertyValue(name).trim() || fallback
      return { pr: v('--fig-pr', '#0a1d47'), prText: v('--fig-pr-text', '#ffffff'), main: v('--fig-main', '#0a1d47'), sun: v('--fig-gate', '#a9d8f5'), label: v('--fig-label', '#0a1d47'), muted: v('--fig-muted', '#3a4a6d'), bad: v('--fig-bad', '#b8322a'), line: v('--fig-line', 'rgba(10,29,71,0.18)') }
    }

    start() {
      this.buttons.forEach((b) => b.addEventListener('click', () => this.setMode(b.dataset.mode === 'checks' && this.mode === 'hand' ? 'checks' : 'hand', true)))
      this.size()
      addEventListener('resize', () => { this.size(); if (this.still) this.stillFrame() })
      document.fonts?.ready.then(() => { this.layout(); if (this.still) this.stillFrame() })
      this.setMode('hand')
      if (!this.still) this.play()
    }

    play() {
      new IntersectionObserver(([e]) => { this.visible = e.isIntersecting }).observe(this.canvas)
      document.addEventListener('visibilitychange', () => { this.last = 0 })
      const frame = (now: number) => {
        this.tick(now)
        requestAnimationFrame(frame)
      }
      requestAnimationFrame(frame)
    }

    tick(now: number) {
      if (!this.started) this.started = now
      if (this.visible && !document.hidden) {
        const dt = this.last ? Math.min(0.05, (now - this.last) / 1000) : 0
        this.step(now, dt); this.draw(now)
      }
      this.last = now
    }

    size() {
      const r = this.canvas.getBoundingClientRect()
      const dpr = Math.min(devicePixelRatio || 1, 2)
      this.W = r.width; this.H = r.height
      this.canvas.width = Math.round(this.W * dpr); this.canvas.height = Math.round(this.H * dpr)
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const n = this.H < 300 ? 4 : 5, top = 46, bottom = this.H - 26
      this.lanes = Array.from({ length: n }, (_, i) => top + (i + 0.5) * ((bottom - top) / n))
      this.mainX = this.W - 4
      this.layout()
    }

    layout() {
      const x = { checks: Math.round(this.W * 0.36), human: Math.round(this.W * 0.7) }
      this.gates = GATES[this.mode].map((g) => ({ ...g, x: x[g.id] }))
      const want: Label[] = [
        { text: 'main', x: this.W, y: ROW1, align: 'right', font: BOLD, color: this.C.label },
        { text: 'PRs from AI agents →', x: 0, y: this.H - 6, align: 'left', font: PLAIN, color: this.C.muted },
        ...this.gates.flatMap((g): Label[] => [
          { text: g.title, x: g.x, y: ROW1, align: 'center', font: BOLD, color: this.C.label },
          { text: g.sub, x: g.x, y: ROW2, align: 'center', font: PLAIN, color: this.C.muted },
        ]),
      ]
      this.labels = want.map((l) => this.box(l))
      for (const y of [ROW1, ROW2]) this.spread(this.labels.filter((l) => l.y === y).toSorted((a, b) => a.x0 - b.x0))
      this.fig.dataset.gates = this.gates.map((g) => g.id).join(',')
      this.fig.dataset.gateX = this.gates.map((g) => g.x).join(',')
      this.fig.dataset.size = `${Math.round(this.W)}x${Math.round(this.H)}`
      this.fig.dataset.labels = JSON.stringify(this.labels.map(({ text, x0, x1, y0, y1 }) => ({ text, x0: +x0.toFixed(1), x1: +x1.toFixed(1), y0: +y0.toFixed(1), y1: +y1.toFixed(1) })))
    }

    box(l: Label): Placed {
      this.ctx.font = l.font
      const m = this.ctx.measureText(l.text)
      const x0 = l.align === 'left' ? l.x : l.align === 'right' ? l.x - m.width : l.x - m.width / 2
      const y = Math.min(l.y, this.H - 1 - m.actualBoundingBoxDescent)
      return { ...l, y, x0, x1: x0 + m.width, y0: y - m.actualBoundingBoxAscent, y1: y + m.actualBoundingBoxDescent }
    }

    spread(row: Placed[]) {
      let edge = 0
      for (const l of row) { const dx = Math.max(0, edge - l.x0); l.x0 += dx; l.x1 += dx; edge = l.x1 + 10 }
      edge = this.W
      for (const l of row.toReversed()) { const dx = Math.min(0, edge - l.x1); l.x0 += dx; l.x1 += dx; edge = l.x0 - 10 }
    }

    setMode(m: Mode, fromUser = false) {
      this.mode = m
      if (fromUser) this.autoSwitch = 0
      this.buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === m)))
      this.fig.dataset.mode = m
      this.fig.querySelector('figcaption')?.replaceChildren(this.buttons.find((b) => b.dataset.mode === m)?.dataset.note ?? '')
      this.count = { merged: 0, bugs: 0, back: 0 }
      this.layout()
      for (const t of this.tokens) if (t.state === 'check' && !this.gates.some((g) => g.id === t.gate)) t.state = 'go'
      if (this.still) this.stillFrame()
    }

    spawn(now: number) {
      const free = this.lanes.map((y, i) => i).filter((i) => !this.tokens.some((t) => t.lane === i && t.x < PW * 1.5 + 8))
      if (!free.length) return
      const lane = free[Math.floor(Math.random() * free.length)]
      const r = this.mode === 'hand' && !this.count.bugs && !this.tokens.some((t) => t.kind === 'bug') ? 0 : Math.random()
      this.tokens.push({ id: this.seq++, lane, x: PW / 2 + 1, y: this.lanes[lane], vy: 0, kind: r < 0.22 ? 'bug' : r < 0.3 ? 'off' : 'ok', state: 'go', cleared: [], t: now, a: 0 })
    }

    nextGate(t: Token) {
      return this.gates.find((g) => !t.cleared.includes(g.id) && g.x > t.x)
    }

    limit(t: Token) {
      const g = this.nextGate(t)
      let stop = g ? g.x - PW / 2 - 6 : Infinity
      for (const o of this.tokens) if (o !== t && o.lane === t.lane && o.x > t.x && o.state !== 'back' && o.state !== 'out') stop = Math.min(stop, o.x - GAP)
      return stop
    }

    verdict(t: Token, g: Gate) {
      if (g.id === 'checks') return t.kind === 'bug'
      return t.kind === 'off' || (t.kind === 'bug' && this.count.bugs > 0 && Math.random() < 0.5)
    }

    arrive(t: Token, now: number) {
      const g = this.nextGate(t)
      if (!g || t.x < g.x - PW / 2 - 7) return
      if (g.id === 'human' && now < this.humanFree) return
      if (g.id === 'human') this.humanFree = now + g.wait + g.pause
      t.state = 'check'; t.gate = g.id; t.t = now
    }

    decide(t: Token, now: number) {
      const g = this.gates.find((x) => x.id === t.gate)
      if (!g || now - t.t < g.wait) return
      t.cleared.push(g.id); t.t = now
      if (this.verdict(t, g)) { t.state = 'back'; t.by = g.id; this.count.back++ }
      else t.state = this.nextGate(t) ? 'go' : 'pass'
    }

    step(now: number, dt: number) {
      if (now > this.spawnAt) { this.spawn(now); this.spawnAt = now + 420 }
      for (const t of this.tokens) this.move(t, now, dt)
      this.tokens = this.tokens.filter((t) => t.a > 0 || t.state === 'go')
      if (this.autoSwitch && now - this.started > this.autoSwitch) { this.autoSwitch = 0; this.setMode('checks') }
    }

    move(t: Token, now: number, dt: number) {
      switch (t.state) {
        case 'go': return this.travel(t, now, dt)
        case 'check': return this.decide(t, now)
        case 'pass': return this.merge(t, dt)
        case 'back':
          t.vy = Math.min(t.vy + 120 * dt, 40); t.y += t.vy * dt; t.x -= SPEED * dt * 0.4; t.a = Math.max(0, t.a - dt * 1.6)
          return
        case 'out': t.a = Math.max(0, t.a - dt * 3)
      }
    }

    travel(t: Token, now: number, dt: number) {
      t.a = Math.min(1, t.a + dt * 4)
      t.x = Math.min(t.x + SPEED * dt, this.limit(t))
      if (this.nextGate(t)) this.arrive(t, now)
      else t.state = 'pass'
    }

    merge(t: Token, dt: number) {
      t.a = Math.min(1, t.a + dt * 4)
      t.x += SPEED * dt * 1.4
      if (t.x < this.mainX - PW / 2 - 2) return
      t.state = 'out'
      this.count[t.kind === 'bug' ? 'bugs' : 'merged']++
    }

    look(t: Token) {
      if (t.state === 'back' && t.by === 'human' && t.kind === 'off') return { fill: this.C.muted, text: '↩ #' + t.id }
      if (t.state === 'back') return { fill: this.C.bad, text: '✕ bug' }
      if (t.kind === 'bug' && (t.state === 'pass' || t.state === 'out')) return { fill: this.C.bad, text: 'bug' }
      return { fill: this.C.pr, text: '#' + t.id }
    }

    pill(t: Token) {
      const x = t.x - PW / 2, y = t.y - PH / 2, { fill, text } = this.look(t)
      if (t.a > 0.5 && (x < -0.5 || x + PW > this.W + 0.5)) this.clipped++
      this.ctx.globalAlpha = t.a
      this.ctx.fillStyle = fill
      this.ctx.beginPath(); this.ctx.roundRect(x, y, PW, PH, PH / 2); this.ctx.fill()
      this.ctx.fillStyle = this.C.prText
      this.ctx.font = '700 11px Gabarito, system-ui, sans-serif'
      this.ctx.textAlign = 'center'; this.ctx.textBaseline = 'middle'
      this.ctx.fillText(text, t.x, t.y + 0.5)
      this.ctx.globalAlpha = 1
    }

    drawGates(now: number) {
      const top = this.lanes[0] - 18, height = this.lanes[this.lanes.length - 1] - this.lanes[0] + 36
      for (const g of this.gates) {
        const busy = this.tokens.some((t) => t.state === 'check' && t.gate === g.id)
        this.ctx.fillStyle = this.C.sun; this.ctx.globalAlpha = busy ? 1 : 0.75
        this.ctx.beginPath(); this.ctx.roundRect(g.x - 3, top, 6, height, 3); this.ctx.fill()
        this.ctx.globalAlpha = 1
      }
      this.ctx.strokeStyle = this.C.sun; this.ctx.lineWidth = 2
      for (const t of this.tokens) if (t.state === 'check') {
        const g = this.gates.find((x) => x.id === t.gate)
        if (!g) continue
        const p = Math.max(0.05, Math.min(1, t.p ?? (now - t.t) / g.wait))
        this.ctx.beginPath(); this.ctx.arc(g.x, t.y, 16, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2); this.ctx.stroke()
      }
    }

    draw(now: number) {
      this.ctx.clearRect(0, 0, this.W, this.H)
      this.ctx.strokeStyle = this.C.line; this.ctx.lineWidth = 1; this.ctx.setLineDash([2, 6])
      for (const y of this.lanes) { this.ctx.beginPath(); this.ctx.moveTo(0, y); this.ctx.lineTo(this.mainX, y); this.ctx.stroke() }
      this.ctx.setLineDash([])
      this.ctx.strokeStyle = this.C.main; this.ctx.lineWidth = 3
      this.ctx.beginPath(); this.ctx.moveTo(this.mainX, this.lanes[0] - 18); this.ctx.lineTo(this.mainX, this.lanes[this.lanes.length - 1] + 18); this.ctx.stroke()
      this.drawGates(now)
      this.ctx.textBaseline = 'alphabetic'; this.ctx.textAlign = 'left'
      for (const l of this.labels) { this.ctx.font = l.font; this.ctx.fillStyle = l.color; this.ctx.fillText(l.text, l.x0, l.y) }
      this.clipped = 0
      for (const t of this.tokens) this.pill(t)
      for (const k of ['merged', 'bugs', 'back'] as const) this.out[k]?.replaceChildren(String(this.count[k]))
    }

    T(id: number, lane: number, x: number, state: Token['state']): Token {
      return { id, lane, x, y: this.lanes[lane], vy: 0, t: 0, state, kind: 'ok', cleared: [], a: 1 }
    }

    stillHand() {
      const h = this.gates[0].x, front = h - PW / 2 - 7
      this.lanes.forEach((y, i) => {
        for (let k = 0; front - k * GAP - PW / 2 >= 2; k++) this.tokens.push(extend(this.T(20 + i * 5 + k, i, front - k * GAP, k === 0 && i === 1 ? 'check' : 'go'), { gate: 'human', p: 0.6 }))
      })
      this.tokens.push(extend(this.T(17, this.lanes.length - 1, (h + this.mainX) / 2 + 4, 'pass'), { kind: 'bug' }), this.T(16, 0, (h + this.mainX) / 2 + 4, 'pass'))
      this.count = { merged: 3, bugs: 1, back: 1 }
    }

    stillChecks() {
      const [c, h] = this.gates.map((g) => g.x), last = this.lanes.length - 1
      this.tokens.push(
        this.T(51, 0, PW / 2 + 12, 'go'), this.T(50, 2, c - PW / 2 - 7 - GAP, 'go'), extend(this.T(48, 1, c - PW / 2 - 7, 'check'), { gate: 'checks', p: 0.7 }),
        extend(this.T(46, last, c - 26, 'back'), { kind: 'bug', by: 'checks', y: this.lanes[last] + 14, a: 0.7 }),
        extend(this.T(45, 0, h - PW / 2 - 7, 'check'), { gate: 'human', p: 0.4 }), this.T(47, 2, (c + h) / 2, 'go'),
        extend(this.T(44, 1, h - 26, 'back'), { kind: 'off', by: 'human', y: this.lanes[1] + 14, a: 0.7 }),
        this.T(43, 2, (h + this.mainX) / 2 + 4, 'pass'), this.T(42, last, (h + this.mainX) / 2 + 4, 'pass'),
      )
      if (last > 3) this.tokens.push(this.T(49, 3, (c + h) / 2, 'go'))
      this.count = { merged: 14, bugs: 0, back: 5 }
    }

    stillFrame() {
      this.tokens = []
      if (this.mode === 'hand') this.stillHand(); else this.stillChecks()
      this.draw(performance.now())
      this.fig.dataset.clipped = String(this.clipped)
    }
  }

  const found = document.querySelector<HTMLElement>('.gate-fig')
  const canvas = found?.querySelector('canvas')
  const ctx = canvas?.getContext('2d')
  if (found && canvas && ctx) new GateFigure(found, canvas, ctx).start()
}
