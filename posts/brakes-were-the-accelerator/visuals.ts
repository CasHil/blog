/**
 * Shared helpers for this deck's story visuals. Motion comes from the brand theme, so every
 * visual is click-synced and lands on the same state when you step back or jump to a slide.
 */
export { enter, pop, countTo, useClickTimeline, EASE } from '../../slidev-brand/theme/composables/motion'

type Tl = gsap.core.Timeline

/** Draw an SVG stroke from start to end. */
export function stroke(tl: Tl, el: SVGGeometryElement | undefined, t: number, duration = 0.7) {
  if (!el) return
  const len = el.getTotalLength()
  el.style.strokeDasharray = `${len} ${len}`
  // Hidden until the line is as long as it is wide: before that, a round line cap paints a bare
  // dot at the start (and a fully offset dash shows its caps and arrowhead at the end points).
  tl.fromTo(el, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.001 }, t + duration * visibleFrom(len, el))
  tl.fromTo(el, { strokeDashoffset: len }, { strokeDashoffset: 0, duration, ease: 'power2.inOut' }, t)
}

/** The share of a stroke's draw time after which the drawn part is longer than the line is wide. */
function visibleFrom(len: number, el: SVGGeometryElement) {
  const width = parseFloat(getComputedStyle(el).strokeWidth) || 1
  const share = Math.min(1, width / len)
  // power2.inOut (a cubic: 4p³, then mirrored), solved for the time at which it reaches `share`.
  return share <= 0.5 ? Math.cbrt(share / 4) : 1 - Math.cbrt((1 - share) / 4)
}

/** Fade from one element to another in the same spot (a label or a state that changes). */
export function swap(tl: Tl, from: Element | Element[], to: Element | Element[], t: number) {
  const duration = 0.3
  tl.fromTo(from, { autoAlpha: 1 }, { autoAlpha: 0, duration }, t)
  tl.fromTo(to, { autoAlpha: 0 }, { autoAlpha: 1, duration }, t + 0.05)
}
