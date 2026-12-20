# Lint ratchet for tooling/projects

Oxlint and jscpd over the code in the repo root and `tooling/projects/informatica`: correctness and suspicious rules, complexity 10, nesting 3, 4 parameters, 60 lines per function, no `any`, no `!`, no `@ts-ignore`, and no copy-pasted block of 6+ lines. The same setup as cashil.dev's lint ratchet.

Today's findings (mostly lesson components copied between lessons) are counted per file and rule in `baseline.json`. A file may never gain findings; when it loses some, lower the baseline. CI runs it when that code changes and fails when `baseline.json` goes up.

```sh
cd tooling/lint
pnpm install
pnpm run ratchet               # check
pnpm run ratchet -- --update   # after fixing findings: lower baseline.json and commit it
```

A finding names its fix. Never raise the baseline to get green; the config files and `ratchet.mjs` are doors in `tooling/scripts/merge_gate.py`, so Casper merges changes to them.

## Site check before a deploy

`site-check.mjs` checks a built site for dead links and slide overflow before the blog or informatica goes to staging. A few hosts put every automated request behind a bot challenge, so a link to them fails at random even though the page opens fine in a browser. Those hosts are in `BOT_BLOCKED` in `external-links.mjs`, one line each with the reason and the date: their links are still tried, and a failure is printed as a warning instead of failing the deploy. Add a host only after opening the page in a browser. Tests: `node --test "test/**/*.test.mjs"` in this folder.

## Home page figure

`figure-check.mjs <dist-dir>` opens the built home page in Chromium at 360, 390 and 1366 px with reduced motion and reads the layout the merge gate figure (`scripts/hero.js`) publishes on `.gate-fig`: with the checks first there are two gates, the human one after the checks, and in both modes no label overlaps another or leaves the canvas and no pill is cut off. The rules are in `gate-figure.mjs`, tested in `test/`. CI runs it on every PR (`.github/workflows/checks.yml`).

## Steps that fail at random

Four deploys on 18 December 2026 stopped on a step that passed when run again: a slide that took over 30 s to load in `site-check.mjs`, a screenshot that timed out in `site-compare.mjs`, and a Cloudflare upload that dropped its connection. Each of those is now tried once more (`retry.mjs`), with a warning. A screenshot that fails twice puts the page under "Not compared" in the before/after report instead of stopping it. `site-check.mjs` opens 4 decks at a time instead of 6.

`site-compare.mjs` skips the screenshot of a page whose HTML (apart from Cloudflare's injected script) and every file it loads from the site are byte for byte the same on staging and live (`same-page.mjs`). That removes pages from the list that only differed by animation or font timing.
