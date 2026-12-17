// Build the JavaScript for the figures in the articles: one small entry (scripts/article/) plus a
// chunk per deck visual, loaded only by the posts that use it. Called by scripts/site.mjs.
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { root } from './posts.mjs'

const require = createRequire(join(root, 'package.json'))

// posts: [{ slug, map }]; out: dist/site/vis. Returns { js, css } site paths, or null when no
// post has components.
export async function buildArticleVis(posts, out) {
  const work = join(root, 'dist', 'vis-src')
  rmSync(work, { recursive: true, force: true })
  mkdirSync(work, { recursive: true })
  const lines = []
  for (const p of posts) {
    const dir = join(p.map, 'components')
    if (!existsSync(dir)) continue
    const style = existsSync(join(p.map, 'style.css')) ? `import ${JSON.stringify(join(p.map, 'style.css'))}\n` : ''
    for (const f of readdirSync(dir).filter((n) => n.endsWith('.vue'))) {
      const name = f.slice(0, -4)
      const file = join(work, `${p.slug}--${name}.ts`)
      writeFileSync(file, `// @ts-nocheck\n${style}export { default } from ${JSON.stringify(join(dir, f))}\n`)
      lines.push(`  ${JSON.stringify(`${p.slug}/${name}`)}: () => import(${JSON.stringify(file)}),`)
    }
  }
  if (!lines.length) return null
  writeFileSync(join(work, 'register.ts'), `export default {\n${lines.join('\n')}\n}\n`)

  const { build } = await import(pathToFileURL(require.resolve('vite')))
  const vue = (await import(pathToFileURL(require.resolve('@vitejs/plugin-vue')))).default
  rmSync(out, { recursive: true, force: true })
  await build({
    configFile: false,
    root: join(root, 'scripts', 'article'),
    base: '/vis/',
    logLevel: 'warn',
    plugins: [vue(), { name: 'vis-register', resolveId: (id) => (id === 'virtual:vis-register' ? join(work, 'register.ts') : null) }],
    resolve: {
      alias: [{ find: /^@slidev\/client$/, replacement: join(root, 'scripts', 'article', 'slidev-client.ts') }],
      dedupe: ['vue'],
    },
    define: { __VUE_OPTIONS_API__: 'true', __VUE_PROD_DEVTOOLS__: 'false', __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: 'false' },
    build: { outDir: out, emptyOutDir: true, manifest: true, assetsDir: 'assets', chunkSizeWarningLimit: 2000, rollupOptions: { input: join(root, 'scripts', 'article', 'main.ts') } },
  })
  const manifest = JSON.parse(readFileSync(join(out, '.vite', 'manifest.json'), 'utf8'))
  const entry = Object.values(manifest).find((m) => m.isEntry)
  rmSync(join(out, '.vite'), { recursive: true, force: true })
  return { js: `/vis/${entry.file}`, css: (entry.css ?? []).map((c) => `/vis/${c}`) }
}
