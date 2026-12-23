// Runs in the page (tab.evaluate), so it uses nothing from outside its own body. Measures one
// figure: every element of the stage (shown or not, where, how opaque), the step it is on, where
// its step lines are, and what is wrong with its text right now. Sizes are in stage pixels (the
// 980px or 440px the figure was drawn for), not screen pixels.
export function measure() {
  const stage = document.querySelector<HTMLElement>('.vis-stage')
  if (!stage) throw new Error('the page has no .vis-stage')
  const box = stage.getBoundingClientRect()
  const scale = box.width / stage.offsetWidth
  const r = (n: number) => Math.round(n * 10) / 10
  type Box = Pick<DOMRect, 'left' | 'top' | 'right' | 'bottom'>
  const local = (rect: DOMRect): Box => ({ left: (rect.left - box.left) / scale, top: (rect.top - box.top) / scale, right: (rect.right - box.left) / scale, bottom: (rect.bottom - box.top) / scale })
  const opacity = (el: Element) => {
    let o = 1
    for (let e: Element | null = el; e && e !== stage.parentElement; e = e.parentElement) {
      const cs = getComputedStyle(e)
      if (cs.display === 'none') return 0
      o *= Number(cs.opacity)
    }
    return getComputedStyle(el).visibility === 'hidden' ? 0 : o
  }
  const describe = (el: Element) => (el.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 40) || `<${el.tagName.toLowerCase()} class="${el.getAttribute('class') ?? ''}">`

  // A line drawn by stroke() has a dash as long as itself; before the dash moves in, a round cap
  // still paints a dot of the line's width.
  const isDot = (el: Element) => {
    if (!(el instanceof SVGGeometryElement)) return false
    const cs = getComputedStyle(el)
    if (cs.strokeLinecap !== 'round' || cs.strokeDasharray === 'none') return false
    const len = el.getTotalLength()
    const dash = parseFloat(cs.strokeDasharray)
    if (Math.abs(dash - len) > 1) return false
    const drawn = dash - parseFloat(cs.strokeDashoffset || '0')
    return drawn < 0.9 * parseFloat(cs.strokeWidth)
  }

  const elements = [...stage.querySelectorAll('*')].map((el) => {
    const rect = el.getBoundingClientRect()
    const o = rect.width > 0 && rect.height > 0 ? opacity(el) : 0
    const visible = o > 0.05
    return { visible, opacity: r(o), x: r(rect.x), y: r(rect.y), desc: describe(el), dot: visible && isDot(el) }
  })

  // Every visible piece of text with its box in stage pixels.
  const texts: (Box & { el: Element, text: string })[] = []
  for (const el of stage.querySelectorAll('*')) {
    if (opacity(el) <= 0.05) continue
    for (const node of el.childNodes) {
      const text = (node.textContent ?? '').trim()
      if (node.nodeType !== Node.TEXT_NODE || !text) continue
      const range = document.createRange()
      range.selectNodeContents(node)
      for (const rect of range.getClientRects()) if (rect.width && rect.height) texts.push({ el, text: text.slice(0, 40), ...local(rect) })
    }
  }

  const problems: string[] = []
  // How far text keeps from the edge of its box. A line box is taller than its letters (the
  // space for accents and descenders), so up to 30% of it may stick out at the top or bottom.
  const inset = (t: Box, b: Box) => {
    const slack = 0.3 * (t.bottom - t.top)
    return Math.min(t.left - b.left, b.right - t.right, t.top - b.top + slack, b.bottom - t.bottom + slack)
  }
  const hasBox = (e: Element) => {
    const cs = getComputedStyle(e)
    if (e instanceof SVGElement) return false
    return (cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && cs.backgroundColor !== 'transparent') || parseFloat(cs.borderLeftWidth) > 0 || /hidden|clip/.test(cs.overflow)
  }
  // The shape a piece of SVG text sits on: a rect or circle in the same <g>.
  const shapeOf = (el: Element) => {
    const g = el.closest('g')
    if (!g || !(el instanceof SVGElement)) return null
    const shape = [...g.children].find((c) => /^(rect|circle|ellipse)$/.test(c.tagName) && c !== el)
    return shape ? local(shape.getBoundingClientRect()) : null
  }
  for (const t of texts) {
    if (t.left < -1 || t.top < -1 || t.right > stage.offsetWidth + 1 || t.bottom > stage.offsetHeight + 1) problems.push(`"${t.text}" sticks out of the figure`)
    const shape = shapeOf(t.el)
    if (shape && inset(t, shape) < 4) problems.push(`"${t.text}" doesn't fit its shape (${r(inset(t, shape))}px from the edge, needs 4)`)
    if (!(t.el instanceof SVGElement)) {
      let b: Element | null = t.el
      while (b && b !== stage && !hasBox(b)) b = b.parentElement
      if (b && b !== stage && inset(t, local(b.getBoundingClientRect())) < 0) problems.push(`"${t.text}" sticks out of its box by ${r(-inset(t, local(b.getBoundingClientRect())))}px`)
    }
  }
  // Text that wraps inside a box drawn for one line: its lines leave the box no room above and below.
  const linesOf = new Map<Element, typeof texts>()
  for (const t of texts) if (!(t.el instanceof SVGElement)) linesOf.set(t.el, [...(linesOf.get(t.el) ?? []), t])
  for (const [el, ls] of linesOf) {
    const rows = new Set(ls.map((t) => Math.round(t.top))).size
    let b: Element | null = el
    while (b && b !== stage && !hasBox(b)) b = b.parentElement
    if (rows < 2 || !b || b === stage) continue
    const lineHeight = parseFloat(getComputedStyle(el).lineHeight) || 1.2 * parseFloat(getComputedStyle(el).fontSize)
    if (local(b.getBoundingClientRect()).bottom - local(b.getBoundingClientRect()).top < rows * lineHeight + 8) problems.push(`"${ls[0].text}" wraps onto ${rows} lines in a box made for one`)
  }
  for (const [i, a] of texts.entries()) {
    for (const b of texts.slice(i + 1)) {
      if (a.el === b.el || a.el.contains(b.el) || b.el.contains(a.el)) continue
      const w = Math.min(a.right, b.right) - Math.max(a.left, b.left)
      const h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)
      if (w > 1 && h > 1) problems.push(`"${a.text}" and "${b.text}" overlap`)
    }
  }

  // Lines and curves drawn as strokes: points every 3px along each, in stage pixels. Text must not
  // sit on one, and two straight lines must not cross (lines that only meet at an end may).
  const strokes = [...stage.querySelectorAll<SVGGeometryElement>('line, path, polyline')].filter((el) => opacity(el) > 0.05 && (el.tagName === 'line' || (getComputedStyle(el).stroke !== 'none' && getComputedStyle(el).fill === 'none')))
  interface Point { x: number, y: number }
  const pointsOf = (el: SVGGeometryElement) => {
    const m = el.getScreenCTM() ?? undefined
    const len = el.getTotalLength()
    const pts: Point[] = []
    for (let d = 0; d <= len; d += 3) {
      const p = el.getPointAtLength(d).matrixTransform(m)
      pts.push({ x: (p.x - box.left) / scale, y: (p.y - box.top) / scale })
    }
    return pts
  }
  // Text on its own pill or box covers the line under it; only bare text can sit on a line.
  const backed = (el: Element) => {
    if (el instanceof SVGElement) return shapeOf(el) !== null
    for (let b: Element | null = el; b && b !== stage; b = b.parentElement) if (hasBox(b)) return true
    return false
  }
  const strokeName = (el: Element) => `<${el.tagName} class="${el.getAttribute('class') ?? ''}">`
  for (const el of strokes) {
    const pts = pointsOf(el)
    const half = parseFloat(getComputedStyle(el).strokeWidth) / 2
    for (const t of texts.filter((x) => !backed(x.el))) {
      const hit = pts.some((p) => p.x > t.left - half && p.x < t.right + half && p.y > t.top + 0.25 * (t.bottom - t.top) - half && p.y < t.bottom - 0.2 * (t.bottom - t.top) + half)
      if (hit) problems.push(`"${t.text}" sits on a line (${strokeName(el)})`)
    }
  }
  const lines = strokes.filter((el) => el.tagName === 'line').map((el) => { const p = pointsOf(el); return { el, a: p[0], b: p[p.length - 1] } })
  const cross = (p: Point, q: Point, r: Point, s: Point) => {
    const d = (q.x - p.x) * (s.y - r.y) - (q.y - p.y) * (s.x - r.x)
    if (Math.abs(d) < 1e-9) return false
    const u = ((r.x - p.x) * (s.y - r.y) - (r.y - p.y) * (s.x - r.x)) / d
    const v = ((r.x - p.x) * (q.y - p.y) - (r.y - p.y) * (q.x - p.x)) / d
    const len1 = Math.hypot(q.x - p.x, q.y - p.y)
    const len2 = Math.hypot(s.x - r.x, s.y - r.y)
    const margin = (len: number) => 4 / len
    return u > margin(len1) && u < 1 - margin(len1) && v > margin(len2) && v < 1 - margin(len2)
  }
  for (const [i, l] of lines.entries()) {
    for (const m of lines.slice(i + 1)) if (cross(l.a, l.b, m.a, m.b)) problems.push(`${strokeName(l.el)} and ${strokeName(m.el)} cross`)
  }

  // Relative to the figure, so only a change inside the figure counts.
  const wrap = stage.closest('.vis-wrap')?.getBoundingClientRect() ?? box
  const rectOf = (el: Element) => {
    const b = el.getBoundingClientRect()
    return [b.x - wrap.x, b.y - wrap.y, b.width, b.height].map(Math.round)
  }
  return {
    step: Number(document.querySelector('.vis-wrap')?.getAttribute('data-step') ?? 0),
    controls: [...document.querySelectorAll('.vis-btn')].map(rectOf),
    elements,
    problems: [...new Set(problems)],
  }
}
