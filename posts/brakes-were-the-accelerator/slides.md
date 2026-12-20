---
theme: ../../slidev-brand/theme
title: The brakes were the accelerator
layout: cover
name: Casper Hildebrand
date: December 2026
---

# The brakes were the <Marker>accelerator</Marker>

Why the teams that go fastest with coding agents build their checks first.

<!--
STORY. One story any team that reviews agent PRs will recognise: agents write the first draft, and the same three review comments keep coming back. No numbers behind that: ask the room rather than claim it. Three acts (checks, review, CI), ending on the five-second moment: the brakes were the accelerator. Don't give that away here. The title sets up the expectation, speed, that the talk turns around.

Big idea: checks that stop bad work before a person looks are what let agents go fast unattended.

Promise (Stanton, "make me care"): in 35 minutes you'll know what the teams that went fastest did first, and you'll leave with three experiments for your own process. The talk works with any coding agent: nothing here depends on one tool.
-->

---
layout: statement
---

# Agent code looks right more often than it is right

<!--
WHAT IS. Agents write most of the first draft now. It compiles, it reads well, the tests are green. And then someone has to review it.

Simon Willison (Lenny's Podcast, November 2026): "The only one that's sort of fading away is the ability to sit down and type out the code." Typing went away. Checking did not.
-->

---
clicks: 3
---

# Three review comments you'll recognise from agent PRs

<CommentCards />

<!--
WHAT IS, made concrete. These are examples, not a measured top three: we have no numbers on how often each comes up. Ask the room before clicking: which comment do you type most? Then show these, one per click.

1. A comment that explains nothing and can't run. Lauren Tan's pstack even ships a "comment-sicko" agent that hunts them down.
2. A new dependency nobody asked for: the agent needed to format a date and pulled in a second date library. It compiles and the tests pass, and now there are two ways to do it: decoherence, the slide after next. WordPress.com's dashboard has a real lint rule for exactly this (act 2). The same goes for a refactor or a config change nobody asked for.
3. A test nobody needs: it repeats another test, checks a constant, or only checks the mock. Agents write a lot of tests, and more tests isn't better tests.

These three are the thread of the talk, as examples. Each one opens an act. They show up in every stack: web, mobile, backend.
-->

---
layout: stats
clicks: 1
---

# Across GitHub, four in ten PRs start with an agent

<div class="stat-pair">
<Stat :value="40" suffix="%" label="of PRs on GitHub began as an AI agent's draft, September 2026" count :at="1" />
<Waffle :filled="40" :at="1" />
</div>

<!--
BUT it isn't only us. GitHub Octoverse (28 October 2026): more than 40% of PRs started as an agent draft by September, up from 17% in March. 110 million agent-started PRs in that month alone.

Let them do the 2 + 2: if every team's agents write more code, where does it pile up? Pause.
-->

---
clicks: 3
---

# Agents write code faster than we can check it

<TrustGap />

<!--
Say: writing got fast, checking did not. The gap is code waiting for review.

BUT. It piles up in review. Anthropic, launching Code Review (9 March 2026): "Code output per Anthropic engineer has grown 200% in the last year", and "code review has become a bottleneck".

Even Matt Pocock, who teaches this for a living, said in April 2026: "I don't honestly know what the answer to this yet. I think we just need to be ready to be doing more code review."

Addy Osmani ("Software Factories, Light and Dark", July 2026): "Generation is a wide mouth; verification is the narrow neck." And: "Verification, not generation, is the real constraint." And: "Speeding up the mouth just deepens the pile at the neck."

The curves are an illustration, not data. The data is on the next slide.
-->

---
layout: quote
by: Kent Beck
---

Teams accumulate code faster than they accumulate trust.

<!--
Kent Beck ("Trust is the binding constraint", his newsletter, 30 October 2026). Read it slowly and pause. Trust is what review builds, and it's the part agents didn't speed up. The rest of the talk is about building trust faster: checks, cheap review, CI that can fail.
-->

---
layout: stats
clicks: 1
---

# Research confirms it: PRs take longer to merge

<div class="stat-pair">
<Stat :value="56" suffix="%" label="longer from PR to merge at companies using coding agents" count :at="1" />
<MergeBars />
</div>

<!--
Fiona Chen and James Stratton (Harvard working paper, version of 19 November 2026; 720,000 workers at 655 companies). Coding agents raised lines of code by 44%, but the effect on finished work (issues, epics) was small and only borderline significant. The review process got 1.99 days longer, 56% from PR to merge. More code, about the same amount shipped, and the queue sits in review.

It's a job-market paper, not peer reviewed. Older drafts quoted online use different numbers (718 companies, 49%); these are the current ones.
-->

---
clicks: 3
---

# Watching agents tires us more than coding did

<AttentionCost />

<!--
BUT the cost isn't only time; it's people. Bryan Bonnet, an engineer at Google ("Why Agentic Coding Feels More Draining Than Manual Coding", 3 December 2026), puts research on attention next to his own experience:

- Writing code by hand can become flow: one problem, small predictable results. Supervising agents keeps us in review mode all day, judging code we didn't write, which is harder than extending code we built.
- Every agent that finishes is an interruption we didn't choose, and each switch leaves attention behind on the last task.
- An answer that's 90% right feels like being one prompt away. It works like a near-miss on a slot machine and keeps us prompting.

Say the number: in METR's study (2025), experienced developers expected AI to make them 24% faster. They took 19% longer, and afterwards still thought they'd been 20% faster. One study of early-2025 tools, but it shows how far feeling fast and being fast can drift apart.

And it lands on review: Faros AI (2025, 1,255 teams) saw 98% more merged PRs and 91% more review time with high AI adoption.

His own caveat: it's a hypothesis built on research, not a study of engineers using agents. His tips fit the talk: fewer agents at once, review in batches, stop after 2–3 prompts and debug it yourself, and let checks catch what they can.
-->

---
layout: stats
clicks: 1
---

# Every agent PR also runs CI, so CI fills up

<div class="stat-pair">
<Stat :value="25" suffix="×" label="more CI jobs in six months at Anthropic, who make Claude" count :at="1" />
<CiBlocks :at="1" />
</div>

<!--
And every one of those PRs runs CI, ours included. Anthropic, "Agentic coding is straining CI" (September 2026): CI job volume up 25x in six months, the test suite up 10x, while headcount barely moved. Agents run overnight and at weekends, so CI never idles.

GitHub sees the same: 45.4 billion Actions jobs in the year to September 2026, up from 14 billion.
-->

---
clicks: 3
---

# Decoherence: two ways that don't fit make every change harder

<Decoherence />

<!--
BUT waiting is only one cost. Kristen Maevyn ("The Decoherence Trap", 14 October 2026) names a worse one: decoherence, "the accumulation of locally valid but mutually incompatible or redundant models within a system, such that the cost of change is dominated by translating among those models and preventing unintended side-effects." She calls it "by far, the worst form of tech debt."

Walk through it with a made-up frontend halfway through a state migration, one click each:
1. One model. Every screen reads its orders from one store. Easy to reason about: you know where the data lives.
2. Half migrated. The list and the overview already read from a new query cache; the detail screen still reads from the old store. The same order now exists twice. Which copy is right? Harder to reason about, and only someone who knows both systems can answer. Her words: it "requires far more expertise and skill than working with either system alone".
3. One change, "mark as shipped", now has to happen in both places: update the old store, invalidate the query, and translate between the two data shapes. Miss one and a screen shows old data. That's the cost of change "dominated by translating", plus the side effects.

Why it matters with agents: "Decoherence grows or shrinks only when changes are made to the system." Agents make changes fast, so they can grow it fast, and an agent copies whichever of the two ways it reads first. Under pressure it gets worse: experts "just stop earlier and do something they're pretty sure will work", which makes the next change harder still.

Her way out, which comes back at the end of the talk: finish the transition ("you would really want to complete the process"), or back out. Don't start the next one first.

The picture is an illustration, not a measurement.
-->

---

# Half-finished migrations leave two of everything

<ul class="rows">
<li><span>Fetching</span> Two HTTP clients</li>
<li><span>State</span> Old store and new cache</li>
<li><span>Styling</span> Two CSS systems</li>
<li><span>Tests</span> Two test runners</li>
</ul>

<!--
Say: built up over years, and agents copy whichever they read first.

Generic cases, common in any codebase a few years old. Each choice made sense when it was made. Until a migration is finished, every change has to know both ways, and an agent copies whichever one it happens to read first.

Data from CMU (He et al., MSR 2026, 806 projects that adopted Cursor): commits up 55% in the first month, gone after two months. Code complexity up 42%, and it stayed. That complexity was a main cause of the later slowdown.

And an analysis of 302,579 AI-authored commits (Liu et al., 2026): 9.1% introduced a quality issue, and 22.7% of those are still in the code. It differed per assistant, but every one of the five added some: this isn't about picking the right tool.
-->

---
layout: statement
---

# So how do we go faster without lowering quality?

<!--
THEREFORE we asked the question Andrej Karpathy asks (AI Engineer, May 2026): "How do you coordinate them to go faster without sacrificing your quality bar?" He defines agentic engineering as "preserving the quality bar" while agents do the work. This is the question of the talk.
-->

---
layout: statement
build: words
---

# The fastest teams first build <Marker>brakes</Marker>: checks that stop mistakes

<!--
THEREFORE. Matt Pocock's Software Factories course (November 2026) starts with brakes: shared language, review, codebase design, feedback loops. The accelerator only comes at the end. Without brakes you build what he calls a "slop cannon".

Lauren Tan: trust one agent before you run ten.

Three brakes follow, one for each comment: a check, a decision made earlier, and CI.
-->

---
clicks: 3
---

# Each comment needs a different brake

<CommentCards show-act />

<!--
The map of the talk. The comment a machine can check becomes a lint rule. The comment no machine can check needs a person's decision first, made once, and then a rule holds agents to it. The test we doubt we need goes to CI: mutation tests show whether it catches anything.
-->

---
layout: divider
---

# 1. Turn the rule into an automatic check

The comment: “Remove this comment, it doesn’t do anything.”

A lint rule can flag comments that only repeat the code.

---
clicks: 2
---

# A useless comment is a broken window: more follow

<BrokenWindows />

<!--
"Don't live with broken windows" is from The Pragmatic Programmer (Hunt and Thomas, 1999), after the broken windows theory: one broken window left unrepaired tells everyone nobody cares, and the rest follow. That's how a codebase rots.

With agents it goes faster. An agent learns our conventions from the code around it, so one non-executable comment left in becomes the pattern for the next ten. (That last part is my reading, not the book's.)

So fixing it in review once doesn't work. We need it to never get in.
-->

---
clicks: 2
---

# Put each rule where nobody has to remember it

<LayerLadder :stop="1" label="the rule from the review comment" stuck="Often still at the bottom: “update the changelog”" />

<!--
Lauren Tan's ladder, strongest first. A fix in a higher layer doesn't depend on anyone remembering it, human or agent. Prose is the weakest layer: her /no-prose turns every claim in AGENTS.md into a type, test or lint, and deletes the prose.

Dex Horthy on why prose fails: frontier models "could only follow about 150 to 200 instructions" (MLOps Community, March 2026). Every line in AGENTS.md spends that budget.

On the last click, the hollow dot shows a rule many teams still keep at the bottom: "update the changelog", which only works when someone remembers.

Our comment stops at the lint layer, one below types, and that is where the dot stops: a rule against new comments that don't carry information. Matt Pocock in office hours: "Code comments are a smell… lint against new comments and ratchet the rest down."
-->

---

# Every written rule becomes a check or gets deleted

<ul class="lead">
<li class="cross">Before: 420 lines of rules</li>
<li class="check">After: 111 lines of rules</li>
</ul>

<!--
Say: a team in Matt Pocock's course did this; the rest became checks or was cut. Agents overlook long text.

Boris Cherny's habit (Pragmatic Engineer, March 2026): every review comment went into a spreadsheet, and "anytime that a particular row had more than three or four instances I would write a lint rule for it." Now he asks Claude to write the lint rule on the PR itself. Agents write lint rules well.

Pocock's version, "Never write the same comment twice": in the Software Factories course they turned each rule in CODING_STANDARDS.md into a check or deleted it. 420 lines down to 111.

Keep the pre-commit hook under three seconds, so nobody, human or agent, skips it.
-->

---
clicks: 3
---

# Rules that can't be checks go in agent files

<Stagger>

- `AGENTS.md`: instructions every agent reads
- Skills: how-tos, like “write a migration”
- Subagents: helpers, like a test writer

</Stagger>

<!--
AGENTS.md is read by most coding agents today; skills (a SKILL.md per how-to) and subagents exist in most of them under slightly different names. Pocock's grill skills work as they are.

But these files are the weakest layer. Keep them short and move every rule that can be a check into a check.
-->

---
layout: divider
---

# 2. Decide early, so review is cheap

The comment: “Why a second date library?”

---

# No check can tell if a change was wanted

So a person decides once. Then a check holds every agent to it.

<div class="lint-rule">
<code>{ name: 'moment',<br>&nbsp;&nbsp;message: 'Please use date-fns instead of moment.' }</code>
</div>

<p class="caption">The WordPress.com dashboard's lint config</p>

<!--
BUT some comments can't move up a layer. A lint rule can't tell whether a new library, a config change or a refactor was wanted. That's a decision, and decisions need a human. THEREFORE the human decides early, once, and a machine enforces it from then on.

The real example: WordPress.com's new dashboard chose date-fns. The wider codebase still lists both date-fns and moment, so its lint config fails any dashboard import of moment, with the review comment as the error message. The agent reads that message before any person does. Link in the post's sources.
-->

---
layout: statement
---

# Building got cheap. Deciding <Marker>what and why</Marker> is our job

<!--
The human part moves to the start. Agents build fast, so the expensive mistake is no longer slow code: it's the wrong thing, built well. A second date library is a small version of that.

So we align on intent before the agent builds: what we want, why, and what must stay as it is. Then we stay critical of what actually got built, not only whether it works.

Lauren Tan (React Compiler team, now at xAI) on what verification is really for: checking "whether your agents really understand your intent and goals" (AI Engineer talk, November 2026). Addy Osmani (Google): engineers own the outer loop and give the verdict; "Someone must be able to explain exactly what changed, why it was safe, and what will happen if they're wrong."
-->

---
clicks: 2
---

# One short chat per step, and we review the plan

<ContextSessions />

<p class="caption">Bar length: how full the chat's memory is.</p>

<!--
Agree before the agent builds. Long sessions drift: Horthy's "dumb zone", where quality drops as the context fills. A session that starts saying "you're right to push back" is poisoned; start a new one.

Pocock's pipeline: grill, then a spec file, then tickets, each in a fresh session. A human reviews the spec, which is much shorter than the diff. The plan says what the change may add. If a new library isn't in it, the agent has no reason to add one, and a new line in package.json stands out.

This is also our answer to unclear tickets (the agent builds the wrong thing well) and big PRs (a spec cut into vertical-slice tickets gives small PRs, which get reviewed sooner).
-->

---
clicks: 3
---

# The agent must prove its change works

<Stagger>

- It runs the app: browser or simulator
- It shows before and after screenshots
- The proof goes in the PR description

</Stagger>

<!--
Say: ask for this in the agent's instructions; every current coding agent can run the app and take screenshots.

Simon Willison (August 2026): "Eyeballing every line of code has never been the most effective way to validate a change." Thorsten Ball (Amp): ask agents for "irrefutable proof". Lauren Tan: a passing build isn't proof.

Pocock's PR body: a summary, evidence before and after (the "before" must prove it was broken), and the merge risk.
-->

---
clicks: 3
illustration: the twelve problems and what each layer catches are made up
---

# A human only reviews what cheaper checks let through

<ReviewLayers />

<!--
The example has twelve problems. Any AI code reviewer fits the middle layer.

Pocock's three review layers: CPU, then tokens, then your brain. Quality goes up at every layer, so a human never reviews code the checks could have rejected.

Keep the coding standards in the reviewer's file, not the implementer's. Boris Cherny on why a second agent helps: multiple uncorrelated context windows catch what one misses.

The dot counts are an illustration.

Anthropic's stopping rule: an early review loop ran more than 50 rounds overnight; they cap it at three.
-->

---

# Some changes always need a human's yes

<ul class="lead">
<li class="check">Hard to undo: data, security, breaking changes</li>
<li class="check">Files we own, like package.json</li>
</ul>

<!--
Changes we can't undo are called one-way doors. Each PR says whether it's a one-way door (hard to revert) or a two-way door. Humans read every one-way door closely.

Some files are ours to decide: package.json, the README, shared config. Make that mechanical: put them in CODEOWNERS, so a change to them needs our approval. Package managers add a brake here too: since pnpm 11, a version less than a day old isn't installed by default, because malware on the registry is usually caught within hours (pnpm docs, in the post's sources).

This is not "stop reading the rest". Dex Horthy (March 2026): "Please please read the code. We tried not reading the code for like six months. Uh, it did not end well." Read everything, but read the one-way doors first and hardest.
-->

---
clicks: 3
---

# The AI reviewer gets its own rules file

<Stagger>

- Its own standards file, like `REVIEW.md`
- It reviews every PR before a person
- It fixes what's clear, flags the rest

</Stagger>

<!--
The middle layer, the one that costs tokens. Give the reviewer its own standards file, separate from the implementer's instructions, so it judges against the standard instead of repeating the coder's assumptions. Boris Cherny on why a second agent helps: uncorrelated context windows catch what one misses.

Run it automatically on every PR, and budget for it: AI review is billed per review or per token, whichever tool you use.
-->

---

# AI review comments tire us too, so keep them few

<ul class="rows">
<li><span>Repeated</span> Becomes a lint rule</li>
<li><span>Nitpicks</span> REVIEW.md says: skip</li>
<li><span>Clear fixes</span> The reviewer fixes, not us</li>
<li><span>Doubts</span> Only these reach us</li>
</ul>

<!--
The honest objection: reading whatever the AI reviewer decides to comment this time is tiring too. Bonnet (the Google paper) says it directly: AI review bots can take over mechanical checks, but noisy comments trade reading code for triaging alerts. And every comment lands as an interruption we didn't choose.

So treat the reviewer's comments as a cost, and push them down:
- A comment it makes again and again is a rule. Make it a lint rule (act 1) and it never shows up again. Pocock: never write, or read, the same comment twice.
- Say in REVIEW.md what it should not comment on: style the formatter owns, naming preferences, "consider adding a test" on test-only changes. Fewer, better comments.
- Pocock's rule for automated review: it should fix what it finds, not leave comments, and only pass up what it's unsure about.
- What's left for us are the doubts: comments a human has to decide.

Also: an AI reviewer doesn't give the same comments on every run, so treat them as suggestions. Resolving one without a reply is fine. And read them at a fixed moment, not as they come in (Bonnet: review in batches).
-->

---
layout: divider
---

# 3. Let CI show which tests we need

The comment: “Do we really need this test?”

---

# A test that catches nothing still turns CI green

So we break our code on purpose and rerun the tests. A test that never fails is one we don't need. This is called mutation testing.

<!--
BUT CI is green. Agents add tests generously: one that repeats another, one that asserts a constant (Pocock's example: MAX_RETRIES equals 3), one that only checks the mock. They run, they pass, coverage goes up. Whether we need them is a matter of opinion in review, and every one of them costs CI time.

THEREFORE mutation testing: a tool (Stryker for JS/TS, PIT for Java) flips a condition or removes a line and reruns the tests. A surviving mutant means no test noticed. That turns "do we need this test?" from an opinion into evidence: a test that never kills a mutant the others miss isn't earning its place. Pocock's course uses it to audit agent-written tests.

Full mutation runs are slow, so run them only on the changed files in the PR.

My own example: olaf-rs, a Rust port of Olaf that must print the same bytes as the C original. 63 recorded cases plus unit tests, all green. cargo-mutants on main.rs and processor.rs: 29 of 127 compiling mutants survived, eleven of them on the one line that decides whether to run in parallel.
-->

---
clicks: 2
illustration: the 48 and 6 tests are made up
---

# More checks slow CI, so run only affected tests

<TestSelect />

<!--
And every check we add costs CI time. Anthropic's answer to 25x more CI jobs was test impact analysis: one service records the results of every run, another uses that history to choose which tests run on each PR. They rebuilt it three times before it held, and they advise planning for about 25x load within two quarters.

My takeaway, not theirs: slow checks get skipped, by people and by agents. Keep CI fast enough that nobody wants to.

Flaky tests belong here too: a test that fails at random teaches everyone, people and agents, to press re-run instead of read. Quarantine it or fix it, never retry it silently.

The 48 and 6 are an illustration.
-->

---
layout: divider
---

# Now the accelerator: it only works because of the brakes

Automatic checks, cheap human review and CI that can fail. With those in place, agents can work without us.

---
clicks: 3
---

# A loop: the agent tries until our checks pass

<LoopDiagram check="Checks pass?" />

<!--
Peter Steinberger (June 2026): "You shouldn't be prompting coding agents anymore. You should be designing loops that prompt your agents."

A loop needs an end state and a judge. The judge is everything we just built: the lint rule, the tests that can fail, the fast CI. Without them, a loop just produces more of the comments we started with.

Horthy: control loops work because they're deterministic. Let agents loop on mechanical, well-tested work, not on whether we built the right thing.
-->

---

# Agents run the inner loop. We own the outer loop

<ul class="rows wide">
<li><span>Inner loop</span> Build until our checks pass</li>
<li><span>Outer loop</span> What, why, is it right?</li>
</ul>

<p class="caption">After Lauren Tan and Addy Osmani</p>

<!--
Lauren Tan's warning (AI Engineer, "All Code Is Slop (Except Mine)", November 2026): "if your inner coding loop produces slop, then automating that loop just produces more slop." So fix the inner loop first: that's the brakes. Only then build the outer loop around it, which for her means connecting the tools work comes from (Slack, Sentry, monitoring) and orchestrating agents.

The human side of the outer loop is intent: which work, why, and whether what came back is what we meant. Addy Osmani calls it owning the outer loop: the human gives the verdict and stays answerable for it. Peter Steinberger says the same: the agent runs the inner loop, he owns the outer one.

Her terms, not precise definitions: she doesn't define either loop exactly. The split of human and agent work is Osmani's framing.
-->

---

# Only loops with a solid check may run alone

“Dark”: nobody watches. “Lit”: a human stays in the loop.

<ul class="rows">
<li><span>Dark if</span> Cheap check agents can't cheat</li>
<li><span>Lit if</span> Only people can catch mistakes</li>
</ul>

<!--
Cheating means, for example, deleting the failing test.

Two words everyone uses now. A light factory runs its loops with humans in them. A dark factory is named after lights-out manufacturing: "the only things on the floor are machines and machines don't need light to see" (Addy Osmani, "Software Factories, Light and Dark", July 2026).

His point is that it isn't one switch for the whole factory. Each loop has its own. A loop can go dark "only if the check is cheap", runs often and is hard to fake. It stays lit "if a wrong answer is expensive and only a person can catch it". "The hard, skilled job is deciding where to put each switch."

So the brakes from the three acts are exactly what lets a switch go dark.
-->

---
clicks: 2
---

# A first dark loop could delete one comment a day

<Ratchet />

<!--
Say: it runs alone. We only merge its one small PR a day.

Pocock calls this a ratchet. The lint rule blocks new comments. A scheduled job opens a PR each day that fixes one old violation. The count only goes down.

This is where the brakes become the accelerator: the lint rule from act 1 is a cheap, unfakeable check, so this loop can go dark. Osmani uses the same example: a nightly job that makes one small lint fix. The staircase is an illustration.
-->

---
clicks: 3
---

# Any scheduler can run this loop

<Stagger>

- A nightly CI job starts the agent
- The agent fixes one old violation
- The baseline shows the count went down

</Stagger>

<!--
Say: no special product needed. A scheduled CI job that starts a coding agent headless is enough, and most agents and CI platforms now offer that out of the box.

Keep the loop in the repo, so it's versioned and reviewed like any other code. Give the agent only the permissions it needs to open a PR. Set a spend cap first: agent runs cost tokens and CI minutes.
-->

---
clicks: 3
---

# The goal: we approve, agents do the rest

<FactoryLine />

<!--
Say: this is not how we work today. We hand over one step at a time, safest first.

Pocock's five steps to merge. Flip them to dark one at a time, safest first. Approve and merge stay lit: they're our one-way doors, where a wrong answer is expensive. Only auto-merge two-way doors with a small blast radius.
-->

---

# Nobody agrees on unattended coding yet, so humans still merge

Amp, a coding-agent company, dropped mandatory review and bets on fixing mistakes fast.

Dex Horthy, who runs an AI agent company, stopped reading the code: “it did not end well.”

<!--
The live debate. Quinn Slack's team at Amp dropped mandatory code review and optimises for recovery time.

Dex Horthy tried skipping review: "Shipping unread code spells disaster within months." Pocock: dark factories don't work yet, because the codebase is shared state, and one bad change poisons every later agent. That's decoherence again.

Osmani's name for the risk: comprehension debt, "the widening gap between how much code exists and how much any human still understands". A dark factory "takes it on as fast as it can, with the tests green the whole way".
-->

---

# The risk if we skip the brakes: code nobody understands

Kristen Maevyn, decoherence essay: if agents can't repair it, we're locked in. Her way out: finish what is half done, like one of a team's “two of everything”.

<!--
The strongest counterargument, from the decoherence essay. If we let systems grow until only agents can maintain them, and the agents can't do the repair work, we're "locked into a development model that slowly degrades our systems no matter how much effort we put into fixing them". She calls it Decoherence Collapse, and she's more afraid of it than of superintelligence.

Her way out: "Decoherence only ever changes when the systems themselves change", so we can always stop and back out. But "if we improve it just enough to go back to our old patterns, we'll only be restarting the cycle." For a team: finish one migration before starting the next.

She's skeptical of AI in general ("we don't want the machine driving us, we want to be driving the machine"). Worth saying out loud: the brakes are how we stay the ones driving.
-->

---
layout: statement
build: words
---

# The brakes were the <Marker>accelerator</Marker>

<!--
THE FIVE-SECOND MOMENT. We went looking for speed. What made the frontier fast was the brakes: every check we build is one comment we never write again, and the same check is what lets an agent work without us watching.

And for us as people (Bonnet): every rule a check enforces is one thing our attention no longer has to check. The brakes make the work lighter, not only faster.
-->

---

# Next week, turn one comment into a check

<ul class="rows">
<li><span>Pick</span> The comment you write most</li>
<li><span>Check</span> A lint rule with a baseline</li>
<li><span>Clean up</span> One old case a day</li>
</ul>

<!--
WHAT COULD BE, made practical. One per act. Each gets an owner today and a look back in two weeks (Pocock: propose a small experiment, not a new process).

1. Checks: a lint rule that blocks new non-executable comments, plus a ratchet for the old ones (later as a scheduled agent job). AGENTS.md in the repos that don't have one yet. Also start a tally of repeated review comments, Boris-style.
2. Review: automatic AI review with its own REVIEW.md of standards, and package.json, docs and shared config added to CODEOWNERS.
3. CI: mutation tests on the changed files of a PR, starting on one module. Measure CI time first, so we know what we can afford.
-->

---
layout: statement
---

# Which review comment will you never write again?

<!--
Discussion, about 20 minutes. Prompts:

1. What's your fourth comment? Which review comment did you write this week that a check could have written?
2. Which CI step is slow or flaky enough that people skip it?
3. What should an agent prove before anyone looks at its PR?
4. Which of your "two of everything" would you finish first?

End by picking owners for the three experiments.
-->

---
layout: end
name: Casper Hildebrand
---

# Write each review comment <Marker>once</Marker>

<!--
Back to the opening: we went looking for speed and found brakes. A comment we turn into a check is one we never write again.
-->

---

# Words from this post

<ul class="rows wide">
<li><span>Agent</span> AI that writes and runs code</li>
<li><span>Brake</span> A check that stops bad work</li>
<li><span>Accelerator</span> Loops that run without us</li>
<li><span>Loop</span> Agent retries until checks pass</li>
</ul>

<!--
Appendix, for questions afterwards. Only words the slides introduced. Full list with sources in the glossary next to the deck (speaker only).
-->

---

# More words from this post

<ul class="rows wide">
<li><span>Dark loop</span> Runs with nobody watching</li>
<li><span>Lit loop</span> A human stays in it</li>
<li><span>Mutation test</span> Break code: do tests notice?</li>
<li><span>Decoherence</span> Many ways that don't fit together</li>
</ul>
