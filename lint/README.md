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

`figure-check.mjs <dist-dir>` opens the built home page in Chromium at 360, 390 and 1366 px with reduced motion and reads the layout the merge gate figure (`scripts/hero.js`) publishes on `.gate-fig`: with the checks first there are two gates, the human one after the checks, and in both modes no label overlaps another or leaves the canvas and no pill is cut off. It also plays every step of the race figure (`scripts/race.ts`): each ends on its measured times inside the figure, and on four cores Rust finishes while C still runs. The rules are in `gate-figure.mjs` and `race-figure.ts`, tested in `test/`. CI runs it on every PR (`.github/workflows/checks.yml`).

## Steps that fail at random

Four deploys on 18 December 2026 stopped on a step that passed when run again: a slide that took over 30 s to load in `site-check.mjs`, a screenshot that timed out in `site-compare.mjs`, and a Cloudflare upload that dropped its connection. Each of those is now tried once more (`retry.mjs`), with a warning. A screenshot that fails twice puts the page under "Not compared" in the before/after report instead of stopping it. `site-check.mjs` opens 4 decks at a time instead of 6.

For a while after an upload, Cloudflare serves a mix of old and new files. On 22 December 2026 the before/after list showed 1 changed page instead of 7 because of that. So `wait-served.ts` first waits until staging serves every built file as built, three times in a row, and stops the deploy after 5 minutes if it doesn't.

`site-compare.mjs` skips the screenshot of a page whose HTML (apart from Cloudflare's injected script) and every file it loads from the site are byte for byte the same on staging and live (`same-page.mjs`). That removes pages from the list that only differed by animation or font timing.

## Accessibility on phones

`a11y-check.mjs <dist-dir>` opens every page of a built site at 320, 360, 390 and 1280 px wide, with reduced motion, and fails on any axe-core violation (WCAG 2.0 to 2.2 A and AA, plus best practices) and on what axe doesn't check (`a11y-rules.mjs`, tested in `test/a11y-rules.test.mjs`): a header link or button under 44 x 44 px (every navigation link on a phone), text under 16 px on a phone, a page that scrolls sideways (320 px is a 1280 px screen at 400 % zoom), an element Tab reaches without a focus ring or with a different ring from the rest, a first Tab stop that isn't a skip link to `#main`, a site without `404.html`, anything that still moves with reduced motion, and link text like "here" or "read more". Slidev decks get axe and the sideways check only. The blog's CI runs it on the build with drafts (`.github/workflows/checks.yml`); locally, `CHROMIUM_PATH` points it at a Chrome or Chromium.

## Phone menu

`menu-check.mjs <dist-dir>` opens every page with the site header at 320, 360 and 390 px as a phone and at 1280 px, and fails when the links aren't folded behind a Menu button of at least 48 x 48 px beside the name, when pressing it doesn't set `aria-expanded`, say Close and show every link as a row of 48 px or more with 18 px text that pushes the page down, when the current page isn't bold with a 4 px sunflower bar, when Tab doesn't go from the button to the first link, when Escape doesn't close it and put focus back on the button, when following a link leaves it open, when the icon animates with reduced motion or for over 200 ms, when the page scrolls sideways, when the links are hidden without JavaScript, or when the button shows on a wide screen. The blog's CI runs it on the build with drafts (`.github/workflows/checks.yml`).

## Typography and voice

`prose-check.mjs <dist-dir>` runs the rules in `scripts/prose.mjs` on every built page but the decks: curly quotes, a citation attached to the word before it, a pull quote's speaker in a `<cite>`, no semicolons, no filler words outside a quote, names spelled one way. The blog's CI runs it on the build with drafts.

## Figures, click by click

`vis-check.mjs` opens every figure of a built site on a page of its own (a post's ::: vis blocks with their step lines, and the deck visuals that are only on a slide, from `vis-figures.mjs`), installs Playwright's fake clock and plays it: Back to step 0, Next to the end, and Next once more. At every settled step it fails on text that sticks out of its pill, box or the figure, text over text, and Back and Next buttons that moved. During every change it samples each frame (60 per second) and fails on an element that shows although it is hidden before and after, and on a line with round caps that shows as a dot before it has length. Next on the last step must show step 0 at once. Post figures run at 390px (the 440px stage) and 1280px; deck-only ones at 1280px, where the stage is the deck's own 980px. It caught the dot on "Agents write code faster than we can check it", the backwards replay and the overflowing pill on the decoherence slide (20 December 2026). `pnpm run check:figures` after `pnpm run site --no-decks`; `CHROMIUM_PATH` points it at a local Chromium.

It also fails on bare text (no pill or box of its own) that sits on a drawn line, two straight lines that cross, text that wraps inside a box made for one line. Those caught the label on the curve of "Agents write code faster than we can check it", the crossing lines of the decoherence slide (20 December 2026).

Every figure gets Back and Next in this check, so each step can be measured. A post figure without `buttons:` is also opened as a reader sees it: it must show no buttons and play from step 0 to its last step by itself.

## Decks, slide by slide

`deck-check.mjs` opens every deck of a built site (`pnpm run site`, with decks) the way a reader does: at 1366×768 every slide at its last click, a phone in landscape and a phone on the first and last slide, and the first slide in a frame like the post's. It fails on a tab title with " - Slidev" or different from the post's, a favicon that isn't the site's own, a request to another host, a speaker tool in the nav (pen, recorder, sync, exporter, and Presenter view on a phone), the nav over the slide, a number written with x instead of ×, text outside the slide, and Slidev's nav inside the post's frame. The rules are in `deck-rules.mjs`, tested in `test/deck-rules.test.mjs`. `pnpm run check:deck`.


## Glossary

`glossary-check.ts <dist-dir>` opens every post with a glossary at 390, 1100, 1200 and 1440 px and fails when a word shows before the reader got to it, when scrolling past a word doesn't unlock it or a reload locks it again, when the end leaves a word locked, when the panel opens on hover, under the pointer, or doesn't close with a second click, when anything opens by itself, covers the text on a wide screen or doesn't close with Escape, when the list beside the text (from 1200 px) or behind the button misses a meaning or the newest one is out of view, when a word opens more than its own meaning, when hovering doesn't show it on a card beside the word or leaving doesn't close it, when the phone button shows while scrolling down or stays hidden while scrolling up, when a post isn't marked "Read" on the home page after half a minute at its end (or is before that), and when the glossary isn't complete without JavaScript. The blog's CI runs it after the menu check.
