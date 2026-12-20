// Stand-in for '@slidev/client' in the article. The deck's visuals read the click count through
// useSlideContext() (via the brand theme's motion.ts), so this hands them the figure's step
// counter and tells them they're on the current slide, so they animate between steps. The figure
// can say it isn't on the slide for a moment (RENDER): the visual then jumps to a step instead
// of animating to it, which is how Next on the last step starts over without playing backwards.
import { inject, ref, type Ref } from 'vue'

export const STEP = Symbol('step')
export const RENDER = Symbol('render')

export function useSlideContext() {
  const $clicks = inject<Ref<number>>(STEP, ref(0))
  return {
    $clicks,
    $page: ref(1),
    $nav: ref({ currentPage: 1 }),
    $renderContext: inject<Ref<string>>(RENDER, ref('slide')),
    $frontmatter: {},
    $slidev: { nav: { currentPage: 1 } },
  }
}
