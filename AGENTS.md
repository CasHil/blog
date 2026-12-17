# Blog

My public blog at blog.cashil.dev (chosen on 17 December 2026 over agentic.cashil.dev, so it can hold other topics too; not live yet). Most posts are about building software with AI agents, grouped in the series "Agentic engineering". Every claim links to its source, posts that come from a talk have the slides, and a reading list collects articles I found worth reading. It's modelled on informatica.cashil.dev (`../informatica`). Everything is in English.

## Layout

| Path | What |
| --- | --- |
| `posts/<slug>/post.md` | The article. Frontmatter: `title`, `summary`, `date` (YYYY-MM-DD), `draft`, `series` (optional, a key of `series` in `site.json`), `ai` (required: `0`, `R`, `W` or `X`, see below), `tags` |
| `ai-badges/` | The four [0rwx.com](https://0rwx.com) badges (public domain, CC0), inlined so they follow the text colour |
| `posts/<slug>/sources.yaml` | Every source the post cites, by key (fields in the file's header) |
| `posts/<slug>/slides.md`, `components/`, `visuals.ts`, `style.css` | Optional Slidev deck in my brand (`../slidev-brand/theme`) |
| `reading-list.yaml` | The reading list, newest first, each item with a `category` (fields in the file's header) |
| `assets/me.jpg` | My photo on the home page (the same one as on cashil.dev, 320px) |
| `site.json` | Title, domain, author, the home page hook (`hero`: the headline and the line under it), licence (CC BY-NC-SA 4.0, as on informatica), the series (`agentic`: Agentic engineering), the source and reading-list categories, Cloudflare project `blog` |
| `scripts/posts.mjs` | Reads posts, sources and the reading list, and holds the source rules |
| `scripts/check.mjs` | `pnpm run check`: the source rules only |
| `scripts/site.mjs`, `site-deck.mjs`, `site.css` | `pnpm run site`: the site in `dist/site/` |
| `scripts/article-build.mjs`, `scripts/article/` | The interactive figures in posts: a deck component on a 980px stage scaled to the column, with Back and Next for its clicks (`@slidev/client` is swapped for `article/slidev-client.ts`) |
| `scripts/deck.mjs` | `pnpm run dev <slug>`: Slidev dev server for one deck |
| `scripts/publish.mjs` | `pnpm run deploy`: build from main and deploy to Cloudflare Pages (not `pnpm publish`, which is pnpm's own npm-publish command) |

## Sources: the rules

The point of this blog is that a reader can check everything. `pnpm run check` (and every site build) fails when:

- a post cites `[@key]` that isn't in its `sources.yaml`, or a source is never cited;
- a source has no author and title, no `url` or `where`, or a `url` without `accessed` (the date someone checked the claim against the source);
- a source or reading-list item has no `category`, or one that isn't in `site.json` (`categories.sources`: studies, articles, talks, books, docs, posts; `categories.reading`: topics). The post's sources are grouped by kind and keep their citation numbers; the reading list is grouped by topic, newest first in each group;
- a paragraph or list in a post states a number or a quote without citing anything. A block that is my own example or experience starts with `<!-- own -->` on its own line.

Give every source a `url` when one exists, even for a book or a report: readers should be able to click through. Cite with `[@key]`, or `[@a; @b]` for several. A quote that reached us through another page gets `via: <key of that page>`, and the site says "Quoted via". Say in `note:` when a source is weak (a preprint, a transcript, a write-up by someone else). Never cite my private notes or files: readers don't have them.

Slides aren't checked by the script. Every number or quote on a slide must also be in the post with its source; the site adds a last slide that points readers to the post's sources.

## AI labels

Every post says how much AI went into it, with the [0rwx.com](https://0rwx.com) levels (chosen by Casper on 17 December 2026): `0` hand made, `R` AI inspired, `W` AI collaboration, `X` AI made. The plain-words meaning of each is in `site.json` (`ai.levels`) and on the site's `/ai/` page. The check fails when a post has no `ai` or an unknown one. Pick honestly: a post an agent drafted and I edited is `W`, never `0` or `R`. The badge links to `/ai/`, and the post list shows the label.

## How a post looks

A post is a long essay in the style of [maevyn.codes/decoherence](https://maevyn.codes/decoherence): a serif reading column (Source Serif 4), the contents fixed beside it from 1200px, interactive figures with captions, pull quotes (`<p class="pull">…</p>`), numbered citations, and the slides and sources at the end. A figure is a deck visual from the post's `components/`:

```
::: vis Decoherence 3
step: One model: every screen reads from one store.
step: Half migrated: the same order exists twice.
step: One change has to happen in both places.
caption: Decoherence in a half-finished migration. An illustration [@maevyn].
:::
```

The number is the slide's `clicks`; `props:` takes the props the slide passes, as JSON. The check fails on an unknown component, a missing caption or a step count that doesn't match.

Before adding or changing a figure or a data slide, run the checklist in [prompts/storytelling-with-data.md](../../../prompts/storytelling-with-data.md#checklist-for-my-blog-figures-and-slides): one message as the caption, finished state visible before Start, numbers on the marks, illustrations marked as such.

## Writing a post

1. Follow [me/voice.md](../../../me/voice.md): it's published under my name. British spelling, colons not dashes, no semicolons, no "I think" or "probably".
2. Write `post.md` and `sources.yaml` together. Prefer the original source over a write-up of it; when only a write-up is reachable, add `via`.
3. Keep `draft: true` until I've read it or asked for it to go live. Drafts are left out of the production build and get a banner in previews.
4. A deck from a talk: copy it into the post folder and make it public. The speaker notes are stripped at build time, but the slides themselves must not show anything about my employer, our codebase or our team. The first post did this for [../agentic-engineering-talk](../agentic-engineering-talk/AGENTS.md): "our" became general, the two-of-everything slide lists generic cases, and the decoherence diagram uses orders instead of payments.
5. Check the slides: `node ../slidev-brand/scripts/slide-budget.mjs posts/<slug>/slides.md`.

## Building and publishing

```bash
cd tooling/projects/blog
pnpm install                                           # once
pnpm --dir ../slidev-brand/theme install --no-lockfile # once, for gsap
pnpm run check
pnpm run site --drafts       # preview build with drafts; --no-decks for a quick look
pnpm dlx serve dist/site     # or any static server
pnpm run deploy --preview    # deploy a preview (needs pnpm exec wrangler login once)
pnpm run deploy              # production, only from a clean main level with origin
```

Builds run on my machine, never in GitHub Actions or a Cloudflare build (the repo is private and the free minutes are spent). Decks are cached in `dist/deck-cache.json` and only rebuilt when the post folder, the theme or the lock file changed. Each deck is built with hash routing and one JavaScript bundle (`site-deck.mjs`, same as informatica), so a deck is about ten files.

The project uses pnpm (Casper, 17 December 2026), never npm: `pnpm-lock.yaml` is the lockfile, and `pnpm-workspace.yaml` allows the build scripts of esbuild and workerd (wrangler).

Deploying is a reversible step inside my own Cloudflare account, so an agent may run `pnpm run deploy` from my Mac once a post's PR is merged and I've asked for it. DNS stays with me. The Pages project `blog` exists since the first deploy; the custom domain is set up once:

1. Cloudflare dashboard, **Workers & Pages**, project **blog**, **Custom domains**, **Set up a custom domain**: enter `blog.cashil.dev`, **Continue**, then **Activate domain**. cashil.dev is a Cloudflare zone, so this adds the DNS record itself (`CNAME blog` to the project's `pages.dev` address). Don't add the CNAME by hand first: without the custom domain on the project it gives error 522 (Cloudflare Pages docs, checked 17 December 2026).
2. When it shows **Active**, merge cashil.dev's Blog link (CasHil/cashil.dev PR 76).
