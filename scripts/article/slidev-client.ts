// Stand-in for '@slidev/client' in the article. The deck's visuals read the click count through
// useSlideContext() (via the brand theme's motion.ts), so this hands them the figure's step
// counter and tells them they're on the current slide, so they animate between steps.
import { inject, ref, type Ref } from 'vue'

export const STEP = Symbol('step')

export function useSlideContext() {
  const $clicks = inject<Ref<number>>(STEP, ref(0))
  return {
    $clicks,
    $page: ref(1),
    $nav: ref({ currentPage: 1 }),
    $renderContext: ref('slide'),
    $frontmatter: {},
    $slidev: { nav: { currentPage: 1 } },
  }
}
