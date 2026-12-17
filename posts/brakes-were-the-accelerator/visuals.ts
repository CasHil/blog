/**
 * Shared helpers for this deck's story visuals. Motion comes from the brand theme, so every
 * visual is click-synced and lands on the same state when you step back or jump to a slide.
 */
export { enter, pop, countTo, useClickTimeline, EASE } from '../../../slidev-brand/theme/composables/motion'

type Tl = gsap.core.Timeline

/** Draw an SVG stroke from start to end. */
export function stroke(tl: Tl, el: SVGGeometryElement | undefined, t: number, duration = 0.7) {
  if (!el) return
  const len = el.getTotalLength()
  el.style.strokeDasharray = `${len} ${len}`
  // Hidden until it starts drawing: a fully offset dash still shows its round line caps
  // and any arrowhead marker, which gave away the end points before the click.
  tl.fromTo(el, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.01 }, t)
  tl.fromTo(el, { strokeDashoffset: len }, { strokeDashoffset: 0, duration, ease: 'power2.inOut' }, t)
}

/** Fade from one element to another in the same spot (a label or a state that changes). */
export function swap(tl: Tl, from: Element | Element[], to: Element | Element[], t: number, duration = 0.3) {
  tl.fromTo(from, { autoAlpha: 1 }, { autoAlpha: 0, duration }, t)
  tl.fromTo(to, { autoAlpha: 0 }, { autoAlpha: 1, duration }, t + 0.05)
}
