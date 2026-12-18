---
title: The brakes were the accelerator
summary: What the fastest teams building with AI agents did first in 2026, and why it made them faster.
date: 2026-12-17
series: agentic
ai: W
draft: false
tags: [review, ci, loops, decoherence]
---

<!-- own -->
My agents are allowed to merge their own pull requests into my notes repo, and that only works because of what stops them. A merge gate refuses any pull request whose checks aren't green, and any pull request that changes the checks themselves: those I merge by hand. The gate is what lets me hand over the merge button at all, and that trade is what this post is about.

<!-- own -->
The day before, I gave a talk to my team about where agentic engineering is heading. I read what the people at the front of the field said in the second half of 2026, and I went in looking for ways to go faster. What I kept finding was that the teams that went fastest started by building brakes.

## Typing got cheap, checking didn't

By September 2026, more than 40% of pull requests on GitHub started as an agent's draft, up from 17% in March [@octoverse]. All that code has to go somewhere, and it goes to review. Boris Cherny said code output per engineer at Anthropic went up 200%, and that review became the bottleneck [@cherny-x].

<p class="pull">“Teams accumulate code faster than they accumulate trust.” Kent Beck [@beck-trust]</p>

Fiona Chen and James Stratton looked at 655 companies and found that coding agents raised lines of code by 44%, while the effect on finished work was small and only borderline significant. The time from pull request to merge grew by 56% [@chen-stratton].

::: vis MergeBars 1
step: With coding agents, the wait from pull request to merge is 56% longer.
caption: With coding agents, pull requests wait 56% longer to merge. Time from pull request to merge at 655 companies [@chen-stratton].
:::

Waiting isn't the worst of it. Kristen Maevyn calls decoherence "by far, the worst form of tech debt": "the accumulation of locally valid but mutually incompatible or redundant models within a system" [@maevyn]. Think of a frontend halfway through moving its state from one library to another. Some screens read from the old store and some from the new cache, so the same data exists twice and every change has to happen in both places. That example is mine, but the warning is hers: "Decoherence grows or shrinks only when changes are made to the system" [@maevyn]. Agents make changes fast, and an agent copies whichever of the two ways it reads first.

::: vis Decoherence 3
step: One model: every screen reads from one store, so you know where an order lives.
step: Half migrated: some screens read from a new cache. The same order exists twice. Which copy is right?
step: One change, "mark as shipped", now has to happen in both places and be translated between them. Miss one and a screen shows old data.
caption: Half a migration means two copies of the truth, and every change has to land in both. Kristen Maevyn's decoherence as an illustration, not a measurement [@maevyn].
:::

Researchers at Carnegie Mellon saw the same thing in 806 projects that adopted Cursor: commits went up 55% in the first month and the gain was gone after two months, while code complexity went up 42% and stayed there [@he-cursor].

## Brakes first

Andrej Karpathy put the question well: "How do you coordinate them to go faster without sacrificing your quality bar?" [@karpathy]. Matt Pocock's answer in his Software Factories course is to build the brakes before the factory: shared language, review, codebase design and feedback loops. Without them, he says, you build a "slop cannon" [@pocock-course].

To make that concrete in my talk, I used three review comments that anyone who reviews agent pull requests will know:

<!-- own -->
1. "Remove this comment, it doesn't do anything."
2. "Why is this file in this PR?"
3. "Do we really need this test?"

Each one needs a different brake.

<!-- own -->
::: vis CommentCards 3
props: {"showAct": true}
step: "Remove this comment": a machine can check this one.
step: "Why is this file in this PR?": only a person can decide this one.
step: "Do we really need this test?": CI can show the answer.
caption: Each of the three comments needs a different brake: a check, a person or CI.
:::

## A rule you repeat becomes a check

A useless comment doesn't stay alone for long, because an agent learns your conventions from the code around it and copies them. Fixing it in review once doesn't help: it has to never get in.

Lauren Tan ranks the places a correction can live from strongest to weakest: architecture and types, then lint rules and tests, then agent instructions, and last a human remembering it [@tan-trust]. Prose sits low for a good reason: Dex Horthy says frontier models can only follow about 150 to 200 instructions [@horthy-mlops], so every line in your instructions file spends that budget.

::: vis LayerLadder 2
props: {"stop": 1, "label": "the rule from the review comment", "stuck": "Often still at the bottom: \u201cupdate the changelog\u201d"}
step: A rule starts as something a person has to remember.
step: As a lint rule, CI enforces it and nobody has to remember it.
caption: Move a rule up until a machine enforces it, and nobody has to remember it. Where a correction can live, strongest first, after Lauren Tan [@tan-trust].
:::

Boris Cherny kept every review comment in a spreadsheet, and when a row had "more than three or four instances" he wrote a lint rule for it [@cherny-pe]. Pocock calls it "never write the same comment twice", and in his course every rule in the coding standards file became a check or got deleted, which took the file from about 420 lines to 111 [@pocock-pr; @pocock-course].

<!-- own -->
I now run my own repos this way. The second time I make the same correction, the agent has to propose a check that makes it for me. A todo written as a checkbox in my notes fails the build, and on this blog a paragraph that states a number or a quote without a source fails it too, which is why every figure in this post links to where it came from.

## A person reviews what no check can catch

No lint rule can tell you whether a change was wanted. That's a decision, so the trick is making the human part cheap and early. Lauren Tan says verification is really about checking "whether your agents really understand your intent and goals" [@tan-slop]. Pocock agrees on what and why before the agent builds anything, with a short chat per step: grill the idea, write a spec, cut it into tickets, each in a fresh session [@pocock-skills]. That matters because "A larger context window does not mean a smarter model" [@horthy-pe]. You review the plan, which is much shorter than the diff, and the plan says which files may change, so an unexpected file stands out right away.

Then the agent proves its work before you look. Simon Willison: "Eyeballing every line of code has never been the most effective way to validate a change to a piece of software" [@willison-review]. Thorsten Ball asks agents for "irrefutable proof" [@ball-105], and Willison has them record video demos of their changes [@willison-video]. For anything people see in my own repos, the pull request has to show a preview or screenshots, and I look at those before the code.

Review works best in layers, cheapest first: automated checks cost CPU, an AI reviewer costs tokens, and a human costs attention, so a person should only see what the cheaper layers let through [@pocock-pr]. Cap the AI rounds, though: an early review loop at Anthropic ran more than 50 rounds overnight [@anthropic-ci].

::: vis ReviewLayers 3
step: Checks catch what a machine can.
step: An AI reviewer catches more, for tokens.
step: A person only sees what's left.
caption: The cheap layers filter first, so a person only reviews what's left. After Matt Pocock [@pocock-pr]. The dots are an illustration.
:::

None of this is permission to stop reading. Horthy: "Please please read the code. We tried not reading the code for like six months. Uh, it did not end well" [@horthy-mlops].

## Let CI show which tests you need

Agents write a lot of tests, and a test that catches nothing still turns CI green. Mutation testing turns "do we need this test?" from an opinion into evidence: a tool such as StrykerJS changes the code on purpose and reruns the tests, and a change that no test notices points at a weak test. Pocock runs it only on the diff, because full runs are slow [@pocock-course].

Every check costs CI time, and slow checks get skipped, by people and by agents. Anthropic's CI jobs went up 25 times in six months, and their answer was test impact analysis: use the history of every run to pick which tests a pull request needs. They rebuilt it three times before it held [@anthropic-ci].

## Then the accelerator

Peter Steinberger: "You shouldn't be prompting coding agents anymore. You should be designing loops that prompt your agents" [@steinberger-loops]. A loop needs an end state, a stopping condition, and a judge that isn't the agent grading itself [@osmani-practical]. That judge is everything above: the lint rule, the tests that can fail, the fast CI. Without it, as Tan puts it, "if your inner coding loop produces slop, then automating that loop just produces more slop" [@tan-slop].

::: vis LoopDiagram 3
props: {"check": "Checks pass?"}
step: The agent acts and adjusts, in a circle.
step: A check it can't fake sits inside the loop.
step: The way out: done, or a round limit reached.
caption: A loop is safe to leave alone when a check it can't fake decides when it's done [@osmani-practical].
:::

Addy Osmani argues each loop can only run unwatched when its check is cheap, runs often and is hard to fake, and it should stay with a person when a wrong answer is expensive [@osmani-factories]. A good first loop is Pocock's ratchet: a lint rule blocks new violations, and a daily job opens a small pull request that fixes one old one, so the count only goes down [@pocock-course].

Nobody agrees yet on how far to take this. Amp dropped mandatory code review and optimises for fixing mistakes fast [@amp], while Horthy tried skipping review and wrote that "Shipping unread code spells disaster within months" [@horthy-pe].

## The brakes were the accelerator

<!-- own -->
I went looking for speed and found brakes. Every check you build is one comment you never write again, and the same check is what lets an agent work without you watching. The merge gate from the start of this post is the same idea at the end of the line: because the checks can't be skipped and the agents can't change them, I can let the agents merge. So if you try one thing after reading this, pick the review comment you write most often, turn it into a lint rule, and let a daily job fix the old cases one small pull request at a time.
