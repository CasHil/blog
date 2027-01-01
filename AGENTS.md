# Blog

My public blog at blog.cashil.dev (live since 17 December 2026). Most posts are about building software with AI agents, grouped in the series "Agentic engineering". Every claim links to its source, posts that come from a talk have the slides, and a reading list collects articles I found worth reading. It's modelled on informatica.cashil.dev ([CasHil/informatica](https://github.com/CasHil/informatica)). Everything is in English.

## Layout

| Path | What |
| --- | --- |
| `posts/<slug>/post.md` | The article. Frontmatter: `title`, `summary`, `date` (YYYY-MM-DD), `draft`, `series` (optional, a key of `series` in `site.json`), `ai` (required: `0`, `R`, `W` or `X`, see below), `tags`, `figure` (required once published: an animation of the post's key idea on the home page, one of `HOME_FIGURES` in `scripts/posts.ts`, see [the key idea](#the-key-idea); the home page shows the latest three posts, each with its figure, the newest one in the band at the top) |
| `ai-badges/` | The four [0rwx.com](https://0rwx.com) badges (public domain, CC0), inlined so they follow the text colour |
| `posts/<slug>/sources.yaml` | Every source the post cites, by key (fields in the file's header) |
| `posts/<slug>/glossary.yaml` | Optional: the post's own words, each with one meaning, see [the glossary](#the-glossary) |
| `posts/<slug>/slides.md`, `components/`, `visuals.ts`, `style.css` | Optional Slidev deck in my brand (`slidev-brand/theme`; `slidev-brand` is a submodule of [CasHil/slidev-brand](https://github.com/CasHil/slidev-brand)) |
| `posts/<slug>/share.png` | Optional: the picture LinkedIn and chat apps show for a link to the post. `node lint/share-image.ts dist/site <slug>` draws it from the built home page: run it again when the title or the figure changes |
| `reading-list.yaml` | The reading list, newest first, each item with a `category` (fields in the file's header) |
| `books.yaml` | The books on the reading list, each with a drawing of its key idea (fields in the file's header) |
| `site.json` | Title, domain, author, the home page hook (`hero`: the headline and the line under it), licence (CC BY-NC-SA 4.0, as on informatica), the series (`agentic`: Agentic engineering), the source and reading-list categories, Cloudflare project `blog` |
| `tsconfig.json` | The type check of every script, check and test: `pnpm --dir lint run types` (in CI). Node runs the `.ts` files as they are, so there is no build step |
| `scripts/posts.ts` | Reads posts, sources and the reading list, and holds the source rules |
| `scripts/check.ts` | `pnpm run sources`, the first part of `pnpm run check`: the source rules, and a fresh read of every post (`scripts/fresh-read.ts`) |
| `scripts/site.ts`, `site-deck.ts`, `site.css` | `pnpm run site`: the site in `dist/site/` |
| `scripts/article-build.ts`, `scripts/article/` | The interactive figures in posts: a deck component on a 980px stage scaled to the column, played by itself, with a line per step to tap where that helps (`@slidev/client` is swapped for `article/slidev-client.ts`). Under 600px the stage is 440px with the class `vis-narrow`, and each figure needs its own phone layout (an unscoped `<style>` with `.vis-stage.vis-narrow` rules), or its text shrinks to unreadable |
| `scripts/home.ts`, `scripts/hero.ts`, `scripts/race.ts`, `scripts/versions.ts`, `scripts/dial.ts` | The home page: the hook and the latest post in the green band, then every other post on the white page, each with its key idea (its `figure:`: `hero.ts` draws the merge gate, `race.ts` the race between C and Rust, `versions.ts` the bill whose check still passes once the tip is off, `dial.ts` the order page whose ID you turn), tested in `test/`; the drawn figures are checked in Chromium by `lint/figure-check.ts` |
| `scripts/shell.ts` | The page around the content: the link preview tags, the fonts preloaded first (the serif only on posts), the skip link, and `404.html`, which Cloudflare Pages serves with status 404 for any unknown address, tested in `test/` |
| `scripts/menu.ts`, `scripts/menu-button.ts` | The header: the name and the links, which on phones (under 640px) fold into a Menu button that opens them over the whole screen, as on cashil.dev: large page names, a white tab from the edge of the green screen on the current one, the link to the portfolio apart at the bottom (Casper, 23 December 2026); without JavaScript they stay visible. Markup tested in `test/`, behaviour in a browser by `lint/menu-check.ts` (in CI) |
| `scripts/browser-script.ts` | Puts a browser script (`hero.ts`, `race.ts`, `versions.ts`, `dial.ts`, `menu-button.ts`, `glossary-card.ts`) into a page without its types |
| `scripts/prose.ts` | Typography and voice on every built page: curly quotes, a citation attached to the word before it, a pull quote's speaker in a `<cite>`, no semicolons, no filler words ("very", "just") outside a quote, no retired line (`RETIRED`), names spelled one way (Unix, Rust Anything). The build stops on any of them, and `pnpm run check` runs the word rules on source notes and slides. Other people's titles go in a `<cite>` and keep their own wording, tested in `test/` |
| `scripts/glossary.ts`, `scripts/glossary-html.ts`, `scripts/glossary-card.ts` | The words a post explains: their rules, the card for each word, and the browser script that opens it. Rules and HTML tested in `test/`, behaviour in a browser by `lint/glossary-check.ts` (in CI) |
| `scripts/reading.ts`, `scripts/icons.ts` | The reading list page: the books, then the articles by topic, and the drawings beside them. A new book needs a drawing of its key idea, and a new topic an icon. Tested in `test/` |
| `scripts/sources-list.ts` | HTML helpers and a post's sources list (in citation order) and title links, tested in `test/` |
| `scripts/reading-time.ts` | The reading time above a post's title, worked out from the built text on every build, never typed in: 238 words a minute, corrected for the length of the words (238 × 4.6 ÷ the text's mean word length), from [Brysbaert's meta-analysis of 190 studies](https://doi.org/10.1016/j.jml.2019.104047). Tested in `test/` |
| `scripts/deck-public.ts`, `scripts/deck/` | What a public deck changes from Slidev's speaker defaults: the post's title without " - Slidev", the site's favicon (inlined), no pen, recorder or presenter sync, and (the Slidev addon in `scripts/deck/`) the nav in a strip under the slide instead of over it, hidden inside the post's frame. Tested in `test/` |
| `scripts/deck.ts` | `pnpm run dev <slug>`: Slidev dev server for one deck |
| `scripts/preview-comment.ts` | The PR comment that links the changed posts on their preview (`preview.yml`), tested in `test/` |
| `scripts/publish.ts` | The fallback for `publish.yml`, from my own machine. `pnpm run deploy`: build from main, check it (no dead link, no overflowing slide: `lint/site-check.ts`) then upload to staging and list the pages that differ from the live site; `pnpm run deploy -- --promote` puts it live (not `pnpm publish`, which is pnpm's own npm-publish command) |

## Sources

The point of this blog is that a reader can check everything. `pnpm run check` (and every site build) enforces the source rules in `scripts/posts.ts`: every `[@key]` resolves and every source is cited, sources have author, title, `url` or `where`, `accessed` and a known `category`, a block that states a number or a quote cites something (an own example starts with `<!-- own -->`), and a number never rests only on sources marked `weak: true`. Its errors say what to fix.

Judgment calls: give every source a `url` when one exists, even for a book. A quote that reached us through another page gets `via: <key>`. Mark a source `weak: true` when it isn't the primary source or wasn't checked against it (a paraphrase, someone else's write-up, an automatic transcript), and say why in `note:`. Look for the primary source first: a number may not rest on a weak source alone. A preprint is a primary source: say in `note:` that it isn't peer reviewed. Never cite my private notes or files: readers don't have them.

Every number or quote on a slide must also be in the post with its source; the site adds a last slide that points readers to the post's sources. `pnpm run check` holds the deck to it (`scripts/slide-claims.ts`): a percentage, a multiple, money, a count with a unit or a quote of four words or more on a slide (in its text, a component's text or props) must appear in `post.md`. A slide whose numbers are made up says so with `illustration: <why>` in its frontmatter. Claims that aren't numbers or quotes, such as who someone is or what they argue, still need a person's eye.

## AI labels

Every post says how much AI went into it, with the [0rwx.com](https://0rwx.com) levels (chosen by Casper on 17 December 2026): `0` hand made, `R` AI inspired, `W` AI collaboration, `X` AI made. The plain-words meaning of each is in `site.json` (`ai.levels`) and on the site's `/ai/` page. `pnpm run check` fails on a missing or unknown `ai`. Pick honestly: a post an agent drafted and I edited is `W`, never `0` or `R`. The badge under a post's title links to `/ai/`; lists of posts show the date only.

## The opening

Every post opens with something the reader can do, before the first heading (Casper, 23 December 2026). `pnpm run check` fails on a published post without it. The Olaf post is the one to copy:

1. One or two sentences that ask the reader something they can try right away: "Do you know the tune?"
2. A figure where they try it, with the real thing (a real clip, a real button, checks that really run), next to how the program or the agent does.
3. Then the answer, what it has to do with the author, and a last line that the rest of the post answers.

## The key idea

Every post has an animation that shows its key idea without reading the post (Casper, 22 December 2026). It sits next to the post on the home page. `pnpm run check` fails on a published post without one, so draw it before `draft: false`: add it to `homeFigures` in `scripts/home.ts` and `HOME_FIGURES` in `scripts/posts.ts`, and give it a check in `lint/figure-check.ts`.

What the check can't see: it shows one idea, the reader can switch between before and after, it moves by itself when it comes into view, reduced motion gets a finished frame, any number in it is real and also in the post with its source, and it reads well on white and on deep green: the newest post's figure stands in the band, where `.band` in `site.css` swaps the colour variables.

## How a post looks

A post is a long essay in the style of [maevyn.codes/decoherence](https://maevyn.codes/decoherence): a serif reading column (Source Serif 4), the contents fixed beside it from 1200px, interactive figures with captions, pull quotes (`<p class="pull">…</p>`), numbered citations, and the slides and sources at the end. A figure is a deck visual from the post's `components/`:

```
::: vis Decoherence 3
buttons: each state is a different problem
step: One model: every screen reads from one store.
step: Half migrated: the same order exists twice.
step: One change has to happen in both places.
caption: Decoherence in a half-finished migration. An illustration [@maevyn].
:::
```

The number is the slide's `clicks`, and `buttons:` is optional (below); `props:` takes the props the slide passes, as JSON. The check fails on an unknown component, a missing caption or a step count that doesn't match. It also fails when a step or caption states a multiple or percentage the figure doesn't show (in its props, its component's text, or a `numbers:` line), and when a post that gives speeds as time relative to the original (0.64× C's time) also says "N× faster" or "N% slower" (`scripts/vis-numbers.ts`).

`lint/vis-check.ts` (`pnpm run check:figures` in `lint/`, after `pnpm run site --no-decks`, and in CI) plays every figure and every deck visual click by click on a fake clock, on a phone and a desktop, and fails on text that doesn't fit its pill or covers other text, step lines that move, an element that flashes up during a step change (a blip), and a figure that shows its last step before it plays. Its errors say what to fix; `--only <Name>` checks one, `--frames <dir>` saves every frame.

A caption says what the figure shows, never how or when it was measured. When a figure needs a note to be read right ("these steps come from a later run"), change the figure, for example to times relative to one baseline. Run details go in the source's `note:` in `sources.yaml`.

A figure in a post moves only when the movement is the explanation: time passing, one thing becoming another, or two things lining up. A table, a bar chart or a line that only grows into view gets 0 steps and stands there finished. Use real data where it exists. Colours in it are roughly 60% page, 30% deep green and its tints, 10% soft green. Text on soft green is deep green. Soft green fills an area, never a thin line on white: that is deep green. On deep green, what matters most is white. The values are in `scripts/deck/styles/colours.css` for figures and decks and at the top of `scripts/site.css` for the page.

A figure has no buttons by default: it waits at its start below the window, plays its steps once when it scrolls into view and stays finished, and its caption says what it shows. Graphs never need buttons. Add `buttons: <what the reader learns from stepping>` with a `step:` line per step only when stepping really adds something (Casper, 22 December 2026): the steps are then a numbered list under the figure that follows along, and tapping one plays it again. Never a counter such as 3/3, Back or Start over. The check fails on step lines without a reason, and the reason is there for the reviewer: it isn't shown on the site.

`lint/deck-check.ts` (`pnpm run check:deck` in `lint/`, after `pnpm run site`, and in CI) opens every built deck slide by slide at its last click, on a desktop, a phone in landscape and a phone, and fails on Slidev's defaults (the " - Slidev" title, its CDN favicon, a request to another host), speaker tools in the nav, the nav over the slide, a number written with the letter x instead of ×, and text outside the slide.

Before adding or changing a figure or a data slide, run the checklist in [prompts/storytelling-with-data.md](../../../prompts/storytelling-with-data.md#checklist-for-my-blog-figures-and-slides): one message as the caption, a start that already says something and a finished state that stays, numbers on the marks, illustrations marked as such.

## The glossary

A post that introduces its own words can have a `glossary.yaml` (`<id>: { term, means }`). `post.md` links each word once, where it's introduced: `[peaks](#term-peak)`. That word is highlighted from the start, and hovering or tapping it shows what it means on a card.

That is all of it. No list of the words, no button for one, no words that unlock, no motion in the text: Casper tried that on 22 December 2026 and it was overstimulating. Keep a meaning to one or two sentences, in the sense this post uses, and pick only words that come back later or that a developer may not know.

## Writing a post

1. Follow [me/voice.md](../../../me/voice.md): it's published under my name. British spelling, colons not dashes, no semicolons, no "I think" or "probably".
2. Write `post.md` and `sources.yaml` together. Prefer the original source over a write-up of it; when only a write-up is reachable, add `via`.
3. Keep `draft: true` until I've read it or asked for it to go live. Drafts are left out of the production build and get a banner in previews. Every PR that changes a post gets a link to read it, see below: give me that link when you ask me to read a post.
4. A deck from a talk: copy it into the post folder and make it public. The speaker notes are stripped at build time, but the slides themselves must not show anything about my employer, our codebase or our team. The first post did this for [../agentic-engineering-talk](../agentic-engineering-talk/AGENTS.md): "our" became general, the two-of-everything slide lists generic cases, and the decoherence diagram uses orders instead of payments.
5. Have someone who has never seen the post read it, and fix what they find: `node lint/fresh-read.ts dist/site <slug> <folder>` saves what they need, `--done <slug>` marks it as read. `pnpm run check` fails on a post without that, or one whose words changed since (`scripts/fresh-read.ts`).
6. Check the slides: `node slidev-brand/scripts/slide-budget.mjs posts/<slug>/slides.md`.

## Code

No code comments: change the code until it's clear without one. One may stay if it links to the docs, issue or RFC of something outside our code, is a licence header or instructs a tool. CI fails on new ones (`no-new-comments`); old ones go when you change that code.

## Building and publishing

```bash
git clone --recurse-submodules https://github.com/CasHil/blog && cd blog
pnpm install                                           # once
pnpm --dir slidev-brand/theme install --no-lockfile # once, for gsap
pnpm run check               # before every push: sources, types, lint and tests, as in CI. Only CI checks the built site
pnpm run site --drafts       # preview build with drafts; --no-decks for a quick look
pnpm dlx serve dist/site     # or any static server
pnpm run deploy --preview    # deploy a preview (needs pnpm exec wrangler login once)
# Merging to main publishes. The two below are the fallback from my own machine:
pnpm run deploy              # staging + before/after list, only from a clean main level with origin
pnpm run deploy -- --promote # the staged build goes live, after checking dist/changes/index.html
```

Every PR gets the cashil.dev proof in GitHub Actions (`.github/workflows/proof.yml`, the shared workflow in CasHil/cashil.dev): a preview on the Pages project as `pr-<n>`, a comment with the views that changed (main next to the PR) and a clip per criterion in the PR description. Those previews leave drafts out, and a draft doesn't block a PR (Casper, 20 December 2026): a PR that only changes a draft post writes `None: <slug> is a draft, visitors see nothing until it is published` under Criteria. The PR that publishes it plays its criteria. To read a post before it's live, `.github/workflows/preview.yml` builds every PR that changes a post with its drafts, on `https://draft-<n>.blog-dz9.pages.dev/posts/<slug>/`, and links it in a comment on the PR. The address stays the same after every push. For another open PR, run that workflow by hand with its number. The repo is public, so Actions minutes are free. `.github/workflows/checks.yml` runs the checks, the lint ratchet, the tests and the secret scan on every PR, and next to them the accessibility, figure and deck checks as a job each; `mutation.yml` runs mutation testing once a week and keeps what no test catches in one issue. Merging to `main` puts the blog live: `.github/workflows/publish.yml` builds it without drafts, checks it, uploads it and waits until the live site serves it. No machine of mine is needed, and running that workflow by hand puts `main` live again. Decks are cached in `dist/deck-cache.json` and only rebuilt when the post folder, the theme or the lock file changed. Each deck is built with hash routing and one JavaScript bundle (`site-deck.ts`, same as informatica), so a deck is about ten files.

The project uses pnpm (Casper, 17 December 2026), never npm: `pnpm-lock.yaml` is the lockfile, and `pnpm-workspace.yaml` allows the build scripts of esbuild and workerd (wrangler).

Merging is publishing, so an agent merges a change readers see only once I've asked for it to go live. `pnpm run deploy` from my Mac is the fallback for when GitHub Actions is down. DNS stays with me. The Pages project `blog` serves blog.cashil.dev.
