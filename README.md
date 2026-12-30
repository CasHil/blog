# blog.cashil.dev

The source of [my blog](https://blog.cashil.dev). I mostly write about building software with AI agents: what works, what goes wrong and what I changed because of it. There's also a [reading list](https://blog.cashil.dev/reading/) with articles I found worth your time.

Every claim in a post links to its source, so you can check it yourself. Each post also says [how much AI went into it](https://blog.cashil.dev/ai/).

## Run it

You need Node 22.18 or newer and [pnpm](https://pnpm.io).

```bash
git clone --recurse-submodules https://github.com/CasHil/blog && cd blog
pnpm install
pnpm --dir slidev-brand/theme install --no-lockfile
pnpm run site --drafts --no-decks   # build the site in dist/site, without the slides
pnpm dlx serve dist/site            # and open it
```

`pnpm run check` checks the sources, types and lint, and runs the tests. Leave out `--no-decks` to build the slides too.

## How a post is made

A post is a folder in `posts/`:

| File | What it's for |
| --- | --- |
| `post.md` | The text, with citations like `[@key]` |
| `sources.yaml` | Every source the post cites |
| `components/` | The animated figures, in Vue |
| `glossary.yaml` | Optional: words the post explains |
| `slides.md` | Optional: the slides of the talk it came from |

The build stops when a source is missing or a number has nothing to back it up. A pull request gets a preview, and merging it to `main` puts it live.

The details are in [AGENTS.md](AGENTS.md), which my coding agents read too.

## Licence

Text and slides are licensed under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). Quotes belong to the people quoted.

Spotted a mistake? [Open an issue](https://github.com/CasHil/blog/issues) and I'll fix it.
