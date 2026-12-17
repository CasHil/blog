---
title: The brakes were the accelerator
summary: What the fastest teams building with AI agents did first in 2026, and why it made them faster.
date: 2026-12-17
series: agentic
draft: false
tags: [review, ci, loops, decoherence]
---

<!-- own -->
In December 2026 I gave a talk to my team about what's hot in agentic engineering. I read what about twenty people at the front of this field said between June and December, and I went in looking for speed. What I found was that the teams that went fastest started by building brakes. This post is that talk written out, with every claim linked to where it came from, and the slides are the ones I presented.

## Typing got cheap, checking didn't

Matt Pocock summed up the year in one line: nobody is writing code anymore, and we are still figuring out what that means [@pocock-timeline]. Simon Willison put it in a similar way: the skill that's fading is sitting down and typing out the code [@willison-lenny]. By September 2026, more than 40% of pull requests on GitHub started as an agent's draft, up from 17% in March [@octoverse].

::: vis Waffle 1
props: {"filled": 40, "at": 1}
step: Forty of every hundred pull requests began as an agent's draft.
caption: Pull requests on GitHub that started as an agent's draft, September 2026 [@octoverse].
:::

So where does all that code go? Into review. Boris Cherny said code output per engineer at Anthropic went up 200%, and that review became the bottleneck [@cherny-x]. Addy Osmani's version is the one I keep coming back to: "Generation is a wide mouth; verification is the narrow neck" [@osmani-factories]. Kent Beck said it shortest.

<p class="pull">“Teams accumulate code faster than they accumulate trust.” Kent Beck [@beck-trust]</p>

::: vis TrustGap 3
step: Code: agents write it fast.
step: Trust: review builds it slowly.
step: The gap: code waiting for someone to trust it.
caption: Kent Beck's point as a picture. The curves are an illustration, not data [@beck-trust].
:::

The research points the same way. Fiona Chen and James Stratton looked at 655 companies and found that coding agents raised lines of code by 44%, while the effect on finished work was small and only borderline significant. The time from pull request to merge grew by 56% [@chen-stratton]. Even Pocock, who teaches this for a living, said in April that we just need to be ready to do more code review [@pocock-apr].

::: vis MergeBars 1
step: With coding agents, the wait from pull request to merge is 56% longer.
caption: Time from pull request to merge, without and with coding agents, at 655 companies [@chen-stratton].
:::

## The cost isn't only time

Bryan Bonnet, an engineer at Google, wrote about why supervising agents drains more attention than writing code by hand. Reviewing code you didn't write is harder than extending code you built, every agent that finishes interrupts you at a moment you didn't choose, and an answer that's 90% right works like a near miss on a slot machine and keeps you prompting [@bonnet]. He frames it as a hypothesis built on research, which is fair, but the numbers he cites are hard to ignore. In METR's study, experienced developers expected AI to make them 24% faster, took 19% longer, and afterwards still believed they'd been 20% faster [@metr]. Faros AI saw 98% more merged pull requests and 91% more review time at teams with high AI adoption [@faros].

::: vis AttentionCost 3
step: Reviewing code you didn't write: every line is a question.
step: Agents finishing cut your focus into shorter and shorter blocks.
step: An answer that's 90% right feels like one more prompt away.
caption: Three reasons supervising agents drains attention, after Bryan Bonnet [@bonnet].
:::

Every one of those pull requests also runs CI. At Anthropic, CI jobs went up 25 times in six months and the test suite grew 10 times [@anthropic-ci]. GitHub ran 45.4 billion Actions jobs in the year to September 2026, up from 14 billion [@octoverse], and OpenAI saw CI load go up about ten times on some systems [@orosz-openai].

::: vis CiBlocks 1
step: Twenty-five CI jobs for every one, six months earlier.
caption: CI jobs at Anthropic, before and six months later [@anthropic-ci].
:::

## Decoherence: two ways that don't fit

There's a worse cost than waiting, and Kristen Maevyn gave it a name. Decoherence is "the accumulation of locally valid but mutually incompatible or redundant models within a system", and she calls it "by far, the worst form of tech debt" [@maevyn]. Think of a frontend halfway through moving its state from one library to another. Some screens read from the old store and some from the new cache, so the same data exists twice and every change has to happen in both places. That example is mine, but the warning is hers: "Decoherence grows or shrinks only when changes are made to the system" [@maevyn]. Agents make changes fast, so they can grow it fast, and an agent copies whichever of the two ways it reads first.

::: vis Decoherence 3
step: One model: every screen reads from one store, so you know where an order lives.
step: Half migrated: some screens read from a new cache. The same order exists twice. Which copy is right?
step: One change, "mark as shipped", now has to happen in both places and be translated between them. Miss one and a screen shows old data.
caption: Decoherence in a half-finished state migration, the way Kristen Maevyn defines it. An illustration, not a measurement [@maevyn].
:::

The data backs this up. Researchers at Carnegie Mellon studied 806 projects that adopted Cursor: commits went up 55% in the first month and the gain was gone after two months, while code complexity went up 42% and stayed there [@he-cursor]. An analysis of 302,579 AI-authored commits found that 9.1% introduced a quality issue, and 22.7% of those issues were still in the code later. Copilot had the lowest rate of the five assistants, at 7.5%, so this isn't about one bad tool [@liu-commits].

## So how do you go faster without lowering quality?

Andrej Karpathy asked exactly this: "How do you coordinate them to go faster without sacrificing your quality bar?" [@karpathy]. The answer I kept finding is that the fastest teams build brakes first. Pocock's Software Factories course spends its first workshops on brakes (shared language, review, codebase design and feedback loops), and only then gets to the factory. Without the brakes, he says, you build a "slop cannon" [@pocock-course]. Lauren Tan says the same in fewer words: trust one agent before you run many in parallel [@tan-trust].

I used three review comments to make this concrete, because anyone who reviews agent pull requests will know them:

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
caption: The same three comments, again and again, and the brake that answers each one.
:::

## 1. Turn the rule into an automatic check

A useless comment left in the code is a broken window. *The Pragmatic Programmer* warned against living with broken windows back in 1999 [@pragprog], and with agents it goes faster, because an agent learns your conventions from the code around it. One useless comment left in becomes the pattern for the next ten. Fixing it in review once doesn't help: it has to never get in.

::: vis BrokenWindows 2
step: One useless comment stays in.
step: The next agent copies it, and the rest follow.
caption: Broken windows, after The Pragmatic Programmer [@pragprog]. The spreading is my reading of what agents do.
:::

Lauren Tan ranks the places a correction can live from strongest to weakest: architecture and types, then lint rules and tests, then agent instructions, and last a human remembering it [@tan-trust]. Her `/no-prose` command turns every claim in an AGENTS.md file into a type, a test or a lint rule, and deletes the prose [@tan-noprose]. Prose is weak for a good reason: Dex Horthy says frontier models can only follow about 150 to 200 instructions [@horthy-mlops], and every line in your instructions file spends that budget.

::: vis LayerLadder 2
props: {"stop": 1, "label": "the rule from the review comment", "stuck": "Often still at the bottom: \u201cupdate the changelog\u201d"}
step: A rule starts as something a person has to remember.
step: As a lint rule, CI enforces it and nobody has to remember it.
caption: Where a correction can live, strongest first, after Lauren Tan [@tan-trust].
:::

Boris Cherny kept every review comment in a spreadsheet, and when a row had "more than three or four instances" he wrote a lint rule for it [@cherny-pe]. Pocock calls it "never write the same comment twice" [@pocock-pr]. In his course, every rule in the coding standards file became a check or got deleted, and the file went from about 420 lines to 111 [@pocock-course]. What does stay text goes where your agent reads it: for Copilot that's AGENTS.md, instruction files, skills and custom agents [@gh-cheatsheet]. Keep those files short and audit them now and then, because they are the weakest layer [@osmani-audit].

## 2. Review what no check can catch

No lint rule can tell you whether a change was wanted. That's a decision, and decisions need a human, so the trick is making the human part cheap and early.

Building got cheap, so the expensive mistake is now the wrong thing, built well. Lauren Tan says verification is really about checking "whether your agents really understand your intent and goals" [@tan-slop], and Osmani puts it as "Engineers own the outer loop" [@osmani-outer]. So agree on what and why before the agent builds anything. Horthy warns that "A larger context window does not mean a smarter model" [@horthy-pe], and quality drops as a session fills up. Pocock's answer is a short chat per step: grill the idea, write a spec, cut it into tickets, each in a fresh session [@pocock-skills]. You review the plan, which is much shorter than the diff, and the plan says which files may change. An unexpected file then stands out right away.

::: vis ContextSessions 2
step: One long chat fills up past the point where quality drops.
step: A short chat per step, each handing a file to the next, stays clear of it.
caption: Context filling up in one long session against one session per step [@horthy-pe; @pocock-skills]. Bar length is how full the chat's memory is.
:::

Then make the agent prove its work before you look. Willison: "Eyeballing every line of code has never been the most effective way to validate a change to a piece of software" [@willison-review]. Thorsten Ball asks agents for "irrefutable proof" [@ball-105], and Willison has agents record video demos of their changes [@willison-video].

Review in layers, cheapest first: automated checks cost CPU, an AI reviewer costs tokens, and a human costs attention, so a human should only see what the cheaper layers let through [@pocock-pr]. A second agent helps because it brings an uncorrelated context window [@cherny-x], but cap the rounds: an early review loop at Anthropic ran more than 50 rounds overnight [@anthropic-ci]. Copilot code review can be that middle layer, and it reads a REVIEW.md from the pull request's branch, so the reviewer gets its own standards [@gh-code-review]. Its new Adaptive and Max effort levels cost money per review, so check the pricing first [@gh-cr-dec15]. And keep its comments few: Bonnet points out that noisy review bots swap reading code for triaging alerts [@bonnet]. A comment it makes twice is a lint rule waiting to happen.

::: vis ReviewLayers 3
step: Checks catch what a machine can.
step: An AI reviewer catches more, for tokens.
step: A person only sees what's left.
caption: Review layers, cheapest first, after Matt Pocock [@pocock-pr]. The dots are an illustration.
:::

Some changes always need a human's yes: anything hard to undo, like data, security and breaking changes, and files a person owns, like the README. That isn't permission to stop reading the rest. Horthy: "Please please read the code. We tried not reading the code for like six months. Uh, it did not end well" [@horthy-mlops].

## 3. Let CI show which tests you need

Agents write a lot of tests, and a test that catches nothing still turns CI green. Mutation testing turns "do we need this test?" from an opinion into evidence: a tool such as StrykerJS changes the code on purpose and reruns the tests, and a change that no test notices points at a weak test. Pocock's course runs it only on the diff, because full runs are slow [@pocock-course].

Every check costs CI time, though. Anthropic's answer to 25 times more CI jobs was test impact analysis: use the history of every run to choose which tests to run on each pull request. They rebuilt it three times before it held [@anthropic-ci]. Slow checks get skipped, by people and by agents, so keeping CI fast is part of the brake. GitHub's own cloud agent already runs CodeQL, the Advisory Database and secret scanning on its work [@gh-cloud-security].

::: vis TestSelect 2
step: A change runs the whole suite.
step: Only the tests the change can touch run, picked from earlier runs.
caption: Test impact analysis, the way Anthropic describes it [@anthropic-ci]. The number of tests is an illustration.
:::

## Now the accelerator

Peter Steinberger: "You shouldn't be prompting coding agents anymore. You should be designing loops that prompt your agents" [@steinberger-loops]. A loop needs an end state, a stopping condition, and a judge that isn't the agent grading itself [@osmani-practical]. The judge is everything above: the lint rule, the tests that can fail, the fast CI. Horthy's point in the loops debate is that loops work when they're deterministic [@loops-debate], and Tan's warning is the flip side: "if your inner coding loop produces slop, then automating that loop just produces more slop" [@tan-slop]. The agent runs the inner loop, and you own the outer one [@latent-space].

::: vis LoopDiagram 3
props: {"check": "Checks pass?"}
step: The agent acts and adjusts, in a circle.
step: A check it can't fake sits inside the loop.
step: The way out: done, or a round limit reached.
caption: A loop that's safe to leave alone [@osmani-practical].
:::

Osmani's light and dark factories make this practical. A dark factory is named after lights-out manufacturing, but he argues each loop has its own switch: it can go dark only when its check is cheap, runs often and is hard to fake, and it stays lit when a wrong answer is expensive and only a person can catch it [@osmani-factories]. A good first dark loop is Pocock's ratchet: a lint rule blocks new violations, and a daily job opens a small pull request that fixes one old one, so the count only goes down [@pocock-course]. On GitHub, Copilot Automations [@gh-automations], Agentic Workflows [@gh-aw] and Agent Merge [@gh-agent-merge] could each run a loop like that, billed in AI credits [@gh-billing].

::: vis FactoryLine 3
step: The safest step goes to an agent first.
step: Then the next one.
step: Approving and merging stay with a person.
caption: Handing the steps to merge to agents one at a time, safest first, after Matt Pocock [@pocock-course].
:::

::: vis Ratchet 2
step: Every day, one fewer.
step: New ones are blocked, so the line never goes up.
caption: Matt Pocock's ratchet [@pocock-course]. The staircase is an illustration.
:::

Nobody agrees yet on how far to take this. Amp dropped mandatory code review and optimises for fixing mistakes fast [@amp]. Horthy tried skipping review and wrote that "Shipping unread code spells disaster within months" [@horthy-pe]. Osmani calls the risk comprehension debt, "the widening gap between how much code exists and how much any human still understands" [@osmani-factories], and Maevyn warns of systems that only agents can maintain and agents can't repair. Her way out is to finish the transition you started before you begin the next one [@maevyn].

## The brakes were the accelerator

<!-- own -->
<p class="pull">The brakes were the accelerator.</p>

I went looking for speed. What made the frontier fast was the brakes: every check you build is one comment you never write again, and the same check is what lets an agent work without you watching. It also makes the work lighter, because every rule a check enforces is one thing your attention no longer has to hold.

So my three experiments are small, one per brake. Write a lint rule against comments that don't carry information, with a daily ratchet for the old ones. Give your AI reviewer its own REVIEW.md, and put the files people own in CODEOWNERS. Run mutation tests on the changed files of a pull request, starting with one module, and measure CI time first so you know what you can afford.

Which review comment will you never write again?
