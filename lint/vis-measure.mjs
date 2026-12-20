// Runs in the page (tab.evaluate), so it uses nothing from outside its own body. Measures one
// figure: every element of the stage (shown or not, where, how opaque), the step it is on, where
// its buttons are, and what is wrong with its text right now. Sizes are in stage pixels (the
// 980px or 440px the figure was drawn for), not screen pixels.
export function measure() {
  const stage = document.querySelector('.vis-stage')
  const box = stage.getBoundingClientRect()
  const scale = box.width / stage.offsetWidth
  const r = (n) => Math.round(n * 10) / 10
  const local = (rect) => ({ left: (rect.left - box.left) / scale, top: (rect.top - box.top) / scale, right: (rect.right - box.left) / scale, bottom: (rect.bottom - box.top) / scale })
  const opacity = (el) => {
    let o = 1
    for (let e = el; e && e !== stage.parentElement; e = e.parentElement) {
      const cs = getComputedStyle(e)
      if (cs.display === 'none') return 0
      o *= Number(cs.opacity)
    }
    return getComputedStyle(el).visibility === 'hidden' ? 0 : o
  }
  const describe = (el) => (el.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 40) || `<${el.tagName.toLowerCase()} class="${el.getAttribute('class') ?? ''}">`

  // A line drawn by stroke() has a dash as long as itself; before the dash moves in, a round cap
  // still paints a dot of the line's width.
  const isDot = (el) => {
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
  const texts = []
  for (const el of stage.querySelectorAll('*')) {
    if (opacity(el) <= 0.05) continue
    for (const node of el.childNodes) {
      if (node.nodeType !== Node.TEXT_NODE || !node.textContent.trim()) continue
      const range = document.createRange()
      range.selectNodeContents(node)
      for (const rect of range.getClientRects()) if (rect.width && rect.height) texts.push({ el, text: node.textContent.trim().slice(0, 40), ...local(rect) })
    }
  }

  const problems = []
  // How far text keeps from the edge of its box. A line box is taller than its letters (the
  // space for accents and descenders), so up to 30% of it may stick out at the top or bottom.
  const inset = (t, b) => {
    const slack = 0.3 * (t.bottom - t.top)
    return Math.min(t.left - b.left, b.right - t.right, t.top - b.top + slack, b.bottom - t.bottom + slack)
  }
  const hasBox = (e) => {
    const cs = getComputedStyle(e)
    if (e instanceof SVGElement) return false
    return (cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && cs.backgroundColor !== 'transparent') || parseFloat(cs.borderLeftWidth) > 0 || /hidden|clip/.test(cs.overflow)
  }
  // The shape a piece of SVG text sits on: a rect or circle in the same <g>.
  const shapeOf = (el) => {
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
      let b = t.el
      while (b && b !== stage && !hasBox(b)) b = b.parentElement
      if (b && b !== stage && inset(t, local(b.getBoundingClientRect())) < 0) problems.push(`"${t.text}" sticks out of its box by ${r(-inset(t, local(b.getBoundingClientRect())))}px`)
    }
  }
  for (const [i, a] of texts.entries()) {
    for (const b of texts.slice(i + 1)) {
      if (a.el === b.el || a.el.contains(b.el) || b.el.contains(a.el)) continue
      const w = Math.min(a.right, b.right) - Math.max(a.left, b.left)
      const h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)
      if (w > 1 && h > 1) problems.push(`"${a.text}" and "${b.text}" overlap`)
    }
  }

  // Relative to the figure, so only a change inside the figure counts.
  const wrap = stage.closest('.vis-wrap')?.getBoundingClientRect() ?? box
  const rectOf = (sel) => {
    const b = document.querySelector(sel)?.getBoundingClientRect()
    return b ? [b.x - wrap.x, b.y - wrap.y, b.width, b.height].map(Math.round) : null
  }
  const count = [...document.querySelectorAll('.vis-count')].find((e) => e.checkVisibility({ visibilityProperty: true }))?.textContent ?? '0/0'
  return {
    step: Number(count.split('/')[0]),
    controls: { back: rectOf('.vis-btn:not(.fill)'), next: rectOf('.vis-btn.fill') },
    elements,
    problems: [...new Set(problems)],
  }
}
