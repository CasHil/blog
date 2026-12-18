# Lint ratchet for tooling/projects

Oxlint and jscpd over the code in `tooling/projects/blog` and `tooling/projects/informatica`: correctness and suspicious rules, complexity 10, nesting 3, 4 parameters, 60 lines per function, no `any`, no `!`, no `@ts-ignore`, and no copy-pasted block of 6+ lines. The same setup as cashil.dev's lint ratchet.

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
