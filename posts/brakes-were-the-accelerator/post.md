---
title: The brakes were the accelerator
summary: Why my agents can merge their own pull requests, and the checks that stop the bad ones.
date: 2026-12-17
series: agentic
ai: W
figure: gate
draft: false
tags: [review, ci, loops, decoherence]
read: "ff94f7e0ed"
---

<!-- own -->
My agents are allowed to merge their own pull requests into my home repo, which holds my notes and the code behind this blog. That only works because of what stops them. A merge gate refuses any pull request whose checks aren't green, and any pull request that changes the checks themselves: those I merge by hand. The gate is what lets me hand over the merge button at all.

<!-- own -->
I didn't start there. Before a talk to my team I read what the people at the front of agentic engineering had been saying, and I went in looking for ways to go faster. What I kept finding was that the people I learned the most from had built brakes first: checks that stop bad work before a person spends any attention on it.

## Typing got cheap, checking didn't

By September 2026, more than 40% of pull requests on GitHub started as an agent's draft, up from 17% in March [@octoverse]. All that code goes to review. Anthropic says code output per engineer there grew 200% in a year, and that "code review has become a bottleneck" [@anthropic-code-review]. Fiona Chen and James Stratton looked at 655 companies and found that coding agents raised lines of code by 44%, while the effect on finished work was small and only borderline significant, and the time from pull request to merge grew by 56% [@chen-stratton].

::: vis MergeBars 1
caption: In one study of 655 companies, not yet peer reviewed, pull requests took 56% longer to merge once coding agents came in [@chen-stratton].
:::

<p class="pull">“Teams accumulate code faster than they accumulate trust.” <cite>Kent Beck [@beck-trust]</cite></p>

The code that gets through costs you later. Researchers at Carnegie Mellon followed 806 projects that adopted Cursor, a code editor with an AI agent built in: commits went up 55% in the first month and the gain was gone after two months, while code complexity went up 42% and stayed there [@he-cursor]. Kristen Maevyn has a word for one kind of mess: decoherence [@maevyn]. One codebase ends up with two ways of doing the same thing, and each works fine by itself. Picture a frontend halfway through moving its state to a new library, where every change has to be made twice, once the old way and once the new way. Agents make that worse in a predictable way: they copy whichever of the two patterns they read first.

So reviewing harder doesn't scale. There's more code to read, and it's already waiting longer.

## Three comments, three brakes

<!-- own -->
These three comments come back again and again on agents' pull requests:

<!-- own -->
1. "Remove this comment, it doesn't do anything."
2. "Why a second date library?"
3. "Do we really need this test?"

<!-- own -->
Each of them comes back next week, because the agent that reads your next ticket never saw your last review. Each one needs a different brake: a check for the first, a decision made earlier for the second, and evidence from CI, the checks that run on every pull request, for the third.

<!-- own -->
::: vis CommentCards 3
props: {"showAct": true}
caption: Three common review comments, and the brake that makes each one unnecessary.
:::

## A comment you write twice becomes a check

One useless comment leads to more, because an agent learns your conventions from the code around it and copies them. Fixing it in review once doesn't help: it has to be stopped before it's merged.

Lauren Tan ranks the places a correction can live from strongest to weakest: the code itself, through its architecture, types, lint rules and tests, then verification, and only then prose such as agent instructions [@tan-slop]. Below all of that sits a rule nobody wrote down, which works only while someone remembers it. Instructions sit low for a reason: Dex Horthy, who builds tools for coding agents, estimates that the best models can only follow about 150 to 200 instructions [@horthy-mlops], so every line in your instructions file spends that budget, and the agent can still skip it.

::: vis LayerLadder 2
props: {"stop": 1, "label": "the rule from the review comment", "stuck": "Often still at the bottom: \u201cupdate the changelog\u201d"}
caption: Move a rule up until a machine enforces it, and nobody has to remember it. Where a correction can live, strongest first, adapted from Lauren Tan [@tan-slop].
:::

Boris Cherny, who created Claude Code, kept every review comment in a spreadsheet, and when a row had "more than three or four instances" he wrote a lint rule for it [@cherny-pe]. Matt Pocock, who teaches TypeScript and working with agents, calls it "never write the same comment twice" [@pocock-pr]. A mistake a linter can spot gets a lint rule and not another line in the coding standards, "because a check can fail and a sentence in a standards file can't" [@pocock-retro].

A new rule usually meets hundreds of old violations, and that's where Pocock's ratchet comes in: the files that break the rule go on an exception list, and a daily job takes one file off it, fixes it and opens a small pull request, so "the check only ever gets stricter" [@pocock-ratchet]. The same trick handles decoherence. A rule that forbids new imports of the old store stops agents from copying the old pattern, and the ratchet finishes the migration one file at a time. That's Kristen Maevyn's way out too: finish the transition, or back out of it. If agents turn out unable to do that repair work, she warns, we're "locked into a development model that slowly degrades our systems" [@maevyn].

<!-- own -->
I now run my own repos this way. The second time I make the same correction, the agent has to propose a check that catches the mistake next time. The lint setup for this blog keeps a baseline of every existing finding, fails a pull request that adds one, and only lets the baseline go down.

## Decide early, so review is cheap

No lint rule can tell whether a change was wanted. That's a decision only a person can make, but it doesn't have to be made at the end, reading a diff. Make it before the agent starts, and a machine can hold the agent to it.

Pocock settles what and why before the agent builds anything: grill the idea, write a spec, cut it into tickets, each in a fresh session [@pocock-skills]. You review the plan, which is much shorter than the diff. A second date library is the costly kind of mistake: it compiles, the tests pass, and now the codebase has two ways to format a date, which is decoherence again. WordPress.com's new dashboard chose date-fns, and its lint config fails any import of moment with "Please use date-fns instead of moment." [@calypso-lint]. The rest of the codebase still lists both libraries, so the rule is what keeps new code on one. Its message is the review comment, written once, and the agent reads it before you do.

Package managers have started building brakes like this in. Since pnpm 11, a package version that's less than a day old isn't installed by default, because malware on the registry is usually found and pulled within hours [@pnpm-11; @pnpm-supply-chain]. That helps with agents too, when they reach for the newest version.

Then the agent proves its work before you look. Simon Willison, a developer who writes a lot about working with AI: "Eyeballing every line of code has never been the most effective way to validate a change to a piece of software" [@willison-review]. Thorsten Ball, who works on the coding agent Amp, asks agents for "irrefutable proof" [@ball-105], and Willison has them record video demos of their changes [@willison-video]. But a check only proves the change if it fails without it. On my own site, each pull request lists its acceptance criteria, which CI plays in a browser on the preview, and then plays again on the live site: a criterion that already passes there fails the build with "Already holds on main", because it says nothing about this change [@cashil-dev-proof].

Review works best in layers, cheapest first: checks cost CPU, an AI reviewer costs tokens, and a person costs attention, so a person only sees what the cheaper layers let through [@pocock-pr]. Cap the AI rounds, though: an early review loop at Anthropic ran more than 50 rounds overnight [@anthropic-ci].

::: vis ReviewLayers 3
caption: The cheap layers filter first, so a person only reviews what's left. After Matt Pocock [@pocock-pr]. The dots are an illustration.
:::

None of this means you stop reading. Horthy: "Please please read the code. We tried not reading the code for like six months. Uh, it did not end well" [@horthy-mlops]. It means the code you read has already passed everything a machine can check, against a plan you already agreed with.

## Let CI show which tests you need

Agents write a lot of tests, and a test that catches nothing still turns CI green. Mutation testing gives you evidence for "do we need this test?": a tool such as StrykerJS changes the code on purpose, flipping a condition or deleting a line, and reruns the tests. A change that no test notices often points at a missing test. A test that catches none of the changes is worth a second look, because it may be checking nothing. It takes time, so StrykerJS has an incremental mode that only tests the code that changed [@stryker-incremental].

A green suite can hide a lot. My Rust port of Joren Six's audio fingerprinting tool Olaf has to print exactly the same bytes as the C original, and every pull request replays 63 cases recorded from the C version, plus the unit tests. All of it passes. When cargo-mutants broke `main.rs` and `processor.rs` in 127 small ways that still compiled, 29 went unnoticed, among them eleven variants of the one line that decides whether to run in parallel [@olaf-rs]. That line changes the speed and not the output, so I wouldn't write a test for it. The other 18 are the ones to look at.

Every check costs CI time, and slow checks get skipped, by people and by agents. Anthropic ran 25 times as many CI jobs after six months, and their answer was test impact analysis: use the history of every run to pick the tests a pull request needs [@anthropic-ci].

## Then the accelerator

With those brakes in place, an agent can keep going without you, and that's the accelerator. It works in a loop: it makes a change, runs the checks and goes again until they pass. You read the result, not every step. A loop needs an end state, a stopping condition, and a judge that isn't the agent grading its own work [@osmani-practical]. The judge is everything above: the lint rules, the tests that can fail, and CI fast enough to run on every attempt. Without a judge like that, the loop only makes bad code faster. In my home repo the loop ends at the merge gate: if the checks are green and the pull request doesn't touch the checks, the agent merges it.

Addy Osmani's test for when a loop can run unwatched: its check is cheap, runs often and is hard to fake, and when a wrong answer is expensive, a person stays in it [@osmani-factories]. The ratchet comes close, because a lint rule is cheap and runs every time. It does need one more rule: the agent can't pass by switching the lint rule off.

Nobody agrees yet on how far to take this. Amp has no mandatory code review: its changes are small, go live within minutes, and anyone can roll one back [@amp], while Horthy tried skipping review and wrote that "Shipping unread code spells disaster within months" [@horthy-pe].

## A good place to start

<!-- own -->
If you want to start next week, this is the order I'd do it in:

<!-- own -->
1. Pick the review comment you wrote most often this month.
2. Turn it into a lint rule, with a baseline for the existing cases so it only fails on new ones.
3. Let a daily job fix one old case at a time, in a pull request small enough to review in a minute.
