// Mounts every deck visual in an article. A figure is <figure class="vis" data-vis="<slug>/<Name>"
// data-steps="3" data-buttons data-props="{...}" data-labels="[...]"> with an empty .vis-mount inside
// (scripts/site.ts writes them from the ::: vis blocks in post.md).
import { createApp, h } from 'vue'
import '../../slidev-brand/theme/styles/tokens.css'
import '../deck/styles/colours.css'
import './article.css'
import VisFigure from './VisFigure.vue'
import register from 'virtual:vis-register'

for (const fig of document.querySelectorAll<HTMLElement>('figure.vis')) {
  const mount = fig.querySelector<HTMLElement>('.vis-mount')
  const load = register[fig.dataset.vis ?? '']
  if (!mount || !load) continue
  load().then((mod: { default: object }) => {
    createApp({
      render: () => h(VisFigure, {
        comp: mod.default,
        attrs: JSON.parse(fig.dataset.props || '{}'),
        steps: Number(fig.dataset.steps || 0),
        buttons: 'buttons' in fig.dataset,
        labels: JSON.parse(fig.dataset.labels || '[]'),
      }),
    }).mount(mount)
  }).catch((e: unknown) => {
    mount.textContent = 'This figure could not load. Try reloading the page.'
    console.error(e)
  })
}
