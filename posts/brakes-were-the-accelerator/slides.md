---
theme: ../../../slidev-brand/theme
title: The brakes were the accelerator
layout: cover
name: Casper Hildebrand
date: December 2026
---

# What's hot in <Marker>agentic</Marker> engineering

How the fastest teams build software with AI agents like Copilot.

<!--
STORY. The whole talk is one story about us: agents write our first draft, and three kinds of review comment keep coming back. No numbers behind that: it's what we recognise, so ask the room rather than claim it. It follows the PO's three topics (determinism, review, CI) and ends on the five-second moment: the brakes were the accelerator. Don't give that away here. The subtitle says what agentic engineering is and sets up the expectation, speed, that the talk turns around.

Promise (Stanton, "make me care"): in 35 minutes you'll know what the frontier is arguing about, and we'll leave with three experiments for our own process.

Sources: about twenty people between June and December 2026, Matt Pocock's Software Factories course and the claude-code-best-practice collection. Links in sources.md.
-->

---

# Nobody types code anymore. Now what?

<ul class="rows">
<li><span>Nov '25</span> Models handle most coding</li>
<li><span>Feb</span> Developers feel drained</li>
<li><span>Jul</span> Everyone builds “software factories”</li>
<li><span>Oct</span> The promised speed hasn't come</li>
</ul>

<p class="caption">Abridged from Matt Pocock, who teaches AI coding</p>

<!--
For everyone who doesn't follow the AI news: the year in one slide. Matt Pocock posted a month-by-month timeline in December 2026 (X post); this is the short version. Read it top to bottom, a few words each.

What he lists, in plain words:
- November 2025: a new generation of models (Claude Opus 4.5) arrives; by December most people agree models can handle about 95% of coding tasks.
- January: "Ralph loops" get popular: run the agent in a loop until the work is done. First attempts at orchestrating many agents.
- February: everyone feels worn out. Too many decisions, and worry about cognitive debt: code nobody understands. (The Bonnet slide comes back to this.)
- March: skills take off: processes packaged so anyone can share them.
- April: the best developers haven't written a line of code by hand in months.
- May to July: richer ways to review (HTML pages instead of diffs), hype about loops, and every conference talk becomes "here's my software factory".
- September: long-running "manager" agents that keep context and hand out work.
- October: the promised speed gains haven't shown up, and fully unattended "dark factories" still feel far away.
- November: a "no-slop" manifesto; reading the code still looks essential.

His TL;DR: no one is writing code anymore, and we're still figuring out what that means. Say it out loud; the headline is the short version. It sets up the talk: we went looking for speed, and the speed hasn't come by itself.
-->

---
layout: statement
---

# Agent code looks right more often than it is right

<!--
WHAT IS. Copilot writes most of our first draft now. It compiles, it reads well, the tests are green. And then we review it.

We noticed this ourselves already: in feedback this year, one of us wrote that with AI it's easy to produce a lot of work quickly, and that we as a team review too little. (Paraphrase it, no name.)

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
2. A file changed that the PR had nothing to do with. The README rewritten in a feature PR is one example; config, lockfiles and unrelated refactors are others.
3. A test nobody needs: it repeats another test, checks a constant, or only checks the mock. Agents write a lot of tests, and more tests isn't better tests.

These three are the thread of the talk, as examples. Each one opens an act. They show up in web, iOS and Android reviews alike, and QA sees the third one most.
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

BUT. It piles up in review. Boris Cherny (Claude Code), March 2026: code output per engineer at Anthropic up 200% that year, and review became the bottleneck, which is why they built Code Review.

Even Matt Pocock, who teaches this for a living, said in April 2026: "I don't honestly know what the answer to this yet. I think we just need to be ready to be doing more code review."

Addy Osmani ("Software Factories, Light and Dark", July 2026): "Generation is a wide mouth; verification is the narrow neck." And: "Verification, not generation, is the real constraint." And: "Speeding up the mouth just deepens the pile at the neck."

The curves are an illustration, not data. The data is on the next slide.
-->

---
layout: quote
by: Kent Beck, creator of extreme programming and TDD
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
<Stat :value="25" suffix="x" label="more CI jobs in six months at Anthropic, who make Claude" count :at="1" />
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

Walk through it with our own state migration, one click each:
1. One model. Every screen reads its payments from the Redux store. Easy to reason about: you know where the data lives.
2. Half migrated. The list and the overview already read from TanStack Query; the detail screen still reads from Redux. The same payment now exists twice. Which copy is right? Harder to reason about, and only someone who knows both systems can answer. Her words: it "requires far more expertise and skill than working with either system alone".
3. One change, "mark a payment as paid", now has to happen in both places: dispatch for the saga, invalidate the query, and translate between Immutable and plain objects. Miss one and a screen shows old data. That's the cost of change "dominated by translating", plus the side effects.

Why it matters with agents: "Decoherence grows or shrinks only when changes are made to the system." Agents make changes fast, so they can grow it fast, and an agent copies whichever of the two ways it reads first. Under pressure it gets worse: experts "just stop earlier and do something they're pretty sure will work", which makes the next change harder still.

Her way out, which comes back at the end of the talk: finish the transition ("you would really want to complete the process"), or back out. Don't start the next one first.

The picture is an illustration of our situation, not a measurement.
-->

---

# Half-finished migrations leave two of everything

<ul class="rows">
<li><span>Fetching</span> Two HTTP clients</li>
<li><span>State</span> Old store and new cache</li>
<li><span>Styling</span> Two CSS systems</li>
<li><span>Types</span> TypeScript, half migrated</li>
</ul>

<!--
Say: built up over years, and agents copy whichever they read first.

Our own decoherence. Each choice made sense when it was made. State is the clearest case: our migration plan moves Redux, redux-saga and Immutable to TanStack Query and React context, and until it's done every change has to know both. Together, every change has to know both ways, and an agent copies whichever one it happens to read first.

Data from CMU (He et al., MSR 2026, 806 projects that adopted Cursor): commits up 55% in the first month, gone after two months. Code complexity up 42%, and it stayed. That complexity was a main cause of the later slowdown.

And an analysis of 302,579 AI-authored commits (Liu et al., 2026): 9.1% introduced a quality issue, and 22.7% of those are still in the code. Copilot had the lowest rate of the five assistants, 7.5%, so this isn't "our tool is bad". It's "every tool adds some".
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

Three brakes follow, one for each of our comments, and they match the three topics our PO asked about.
-->

---
clicks: 3
---

# Each comment needs a different brake

<CommentCards show-act />

<!--
The map of the talk. The comment you can check by machine goes to determinism. The comment no machine can check goes to review. The test we doubt we need goes to CI, which can show whether it catches anything.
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

<LayerLadder :stop="1" label="the rule from the review comment" stuck="Often still at the bottom: migrations run by hand" />

<!--
Lauren Tan's ladder, strongest first. A fix in a higher layer doesn't depend on anyone remembering it, human or agent. Prose is the weakest layer: her /no-prose turns every claim in AGENTS.md into a type, test or lint, and deletes the prose.

Dex Horthy on why prose fails: frontier models "could only follow about 150 to 200 instructions" (MLOps Community, March 2026). Every line in AGENTS.md spends that budget.

On the last click, the hollow dot shows what we still keep at the bottom: database migrations someone runs by hand on every environment. We know; it's on the list for when we make time. No need to dwell on it.

Our comment stops at the lint layer, one below types, and that is where the dot stops: a rule against new comments that don't carry information. Matt Pocock in office hours: "Code comments are a smell… lint against new comments and ratchet the rest down."
-->

---

# Every written rule becomes a check or gets deleted

<ul class="lead">
<li class="cross">Before: 420 lines of rules</li>
<li class="check">After: 111 lines of text</li>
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

# Rules that stay text go where Copilot reads them

<Stagger>

- `AGENTS.md`: instructions Copilot always reads
- `.github/skills`: how-tos, like “write a migration”
- `.github/agents`: helper agents, like a test writer

</Stagger>

<!--
All three are standard GitHub Copilot features.

For us in Copilot: it reads AGENTS.md, .github/copilot-instructions.md and path-specific .github/instructions/*.instructions.md. Skills (SKILL.md) load when relevant; Pocock's grill skills work as they are. Custom agents can be shared org-wide from a .github repo.

But these files are the weakest layer. Keep them short and move every rule that can be a check into a check. Prompt files (.prompt.md) only work in the IDEs.

Source: docs.github.com customization cheat sheet.
-->

---
layout: divider
---

# 2. Review what no check can catch

The comment: “Why is this file in this PR?”

---

# No check can tell if a change was wanted

That is a decision, and decisions need a human. So we make the human's part cheap and early.

<!--
BUT some comments can't move up a layer. A lint rule can't tell a wanted change from an unwanted one, whether it's the README, a config file or a refactor nobody asked for. That's a decision, and decisions need a human. THEREFORE we make the human's part cheap and early.
-->

---
layout: statement
---

# Building got cheap. Deciding <Marker>what and why</Marker> is our job

<!--
The human part moves to the start. Agents build fast, so the expensive mistake is no longer slow code: it's the wrong thing, built well. A wrong README change is a small version of that.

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

Pocock's pipeline: grill, then a spec file, then tickets, each in a fresh session. A human reviews the spec, which is much shorter than the diff. The plan says which files may change. If the README isn't in it, the agent has no reason to touch it, and an unexpected file in the diff stands out.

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
Say: we ask for this in our instructions, and Copilot does it.

Simon Willison (August 2026): "Eyeballing every line of code has never been the most effective way to validate a change." Thorsten Ball (Amp): ask agents for "irrefutable proof". Lauren Tan: a passing build isn't proof.

Pocock's PR body: a summary, evidence before and after (the "before" must prove it was broken), and the merge risk.
-->

---
clicks: 3
---

# A human only reviews what cheaper checks let through

<ReviewLayers />

<!--
The example has twelve problems. The AI reviewer is Copilot code review.

Pocock's three review layers: CPU, then tokens, then your brain. Quality goes up at every layer, so a human never reviews code the checks could have rejected.

Keep the coding standards in the reviewer's file, not the implementer's. Boris Cherny on why a second agent helps: multiple uncorrelated context windows catch what one misses.

The dot counts are an illustration.

Anthropic's stopping rule: an early review loop ran more than 50 rounds overnight; they cap it at three.
-->

---

# Some changes always need a human's yes

<ul class="lead">
<li class="check">Hard to undo: data, security, breaking changes</li>
<li class="check">Files we own, like the README</li>
</ul>

<!--
Changes we can't undo are called one-way doors. Each PR says whether it's a one-way door (hard to revert) or a two-way door. Humans read every one-way door closely.

Some files are ours to decide: the README, other docs, shared config. Make that mechanical: put them in CODEOWNERS, so a change to them needs our approval. The comment turns into a required reviewer.

This is not "stop reading the rest". Dex Horthy (March 2026): "Please please read the code. We tried not reading the code for like six months. Uh, it did not end well." Read everything, but read the one-way doors first and hardest.
-->

---
clicks: 3
---

# Copilot code review can be our AI reviewer

<Stagger>

- It reads its own rules file, `REVIEW.md`
- It reviews every PR automatically
- It applies its fixes in one click

</Stagger>

<!--
The middle layer, the one that costs tokens. Copilot code review reads AGENTS.md, CLAUDE.md and REVIEW.md from the PR's head branch, so the reviewer gets its own standards file, separate from the implementer.

Turn on automatic review in a ruleset. "Fix with Copilot" hands a comment to the cloud agent.

New on 15 December: Adaptive and Max effort. The changelog lists prices per review of roughly $0.25, $1.50 and $10, but it was a holiday-discount post, so check current pricing before we budget.
-->

---

# AI review comments tire us too, so keep them few

<ul class="rows">
<li><span>Repeated</span> Becomes a lint rule</li>
<li><span>Nitpicks</span> REVIEW.md says: skip</li>
<li><span>Clear fixes</span> Copilot fixes, not us</li>
<li><span>Doubts</span> Only these reach us</li>
</ul>

<!--
The honest objection: reading whatever Copilot decides to comment this time is tiring too. Bonnet (the Google paper) says it directly: AI review bots can take over mechanical checks, but noisy comments trade reading code for triaging alerts. And every comment lands as an interruption we didn't choose.

So treat the reviewer's comments as a cost, and push them down:
- A comment it makes again and again is a rule. Make it a lint rule (act 1) and it never shows up again. Pocock: never write, or read, the same comment twice.
- Say in REVIEW.md what it should not comment on: style the formatter owns, naming preferences, "consider adding a test" on test-only changes. Fewer, better comments.
- Pocock's rule for automated review: it should fix what it finds, not leave comments, and only pass up what it's unsure about. In Copilot: "Fix with Copilot", and Agent Merge can work through review comments on its own.
- What's left for us are the doubts: comments a human has to decide.

Also: Copilot doesn't give the same comments on every run, so treat them as suggestions. Resolving one without a reply is fine. And read them at a fixed moment, not as they come in (Bonnet: review in batches).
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
-->

---
clicks: 2
---

# More checks slow CI, so run only affected tests

<TestSelect />

<!--
And every check we add costs CI time. Anthropic's answer to 25x more CI jobs was test impact analysis: one service records the results of every run, another uses that history to choose which tests run on each PR. They rebuilt it three times before it held, and they advise planning for about 25x load within two quarters.

My takeaway, not theirs: slow checks get skipped, by people and by agents. Keep CI fast enough that nobody wants to.

Flaky tests belong here too: a test that fails at random teaches everyone, people and agents, to press re-run instead of read. Quarantine it or fix it, never retry it silently.

The 48 and 6 are an illustration.

If someone asks about CI and Copilot's own PRs: A brake GitHub built in. The Copilot cloud agent (renamed from "coding agent" on 1 April 2026) checks its work with CodeQL, the Advisory Database and secret scanning. Our Actions workflows only run on its PRs after someone with write access clicks "Approve and run workflows". GitHub advises against turning that off.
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

<p class="caption">Lauren Tan, React Compiler team, now at xAI</p>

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

# GitHub has features that could run this loop

<Stagger>

- Automations: Copilot on a schedule
- Agentic workflows: an agent inside Actions
- Agent Merge: fixes what blocks a PR

</Stagger>

<!--
Say: we could switch these on. They cost AI credits, so budget first.

- Copilot Automations: the cloud agent runs on a schedule or event, with spend caps. They live outside the repo, so they aren't versioned.
- GitHub Agentic Workflows (gh aw): a Markdown file compiles to an Actions workflow, and the agent can only write through declared "safe outputs". The versioned option, a natural home for the ratchet. I've only seen its GA announcement in search results, so check its status for our org.
- Agent Merge (15 December): watches a PR and fixes failing Actions, conflicts and review comments. Not a merge queue.

Cost: Copilot bills AI Credits per token since 1 June, and these also use Actions minutes. Set budgets first.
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

Kristen Maevyn, who wrote the decoherence essay: agents can't repair it either. Her way out: finish what is half done. For a team: finish one of its “two of everything”.

<!--
The strongest counterargument, from the decoherence essay. If we let systems grow until only agents can maintain them, and the agents can't do the repair work, we're "locked into a development model that slowly degrades our systems no matter how much effort we put into fixing them". She calls it Decoherence Collapse, and she's more afraid of it than of superintelligence.

Her way out: "Decoherence only ever changes when the systems themselves change", so we can always stop and back out. But "if we improve it just enough to go back to our old patterns, we'll only be restarting the cycle." For us: finish the TypeScript migration before starting the next one.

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

# Three experiments to try in two weeks

<ul class="rows">
<li><span>Checks</span> Comment lint rule, then daily cleanup</li>
<li><span>Review</span> REVIEW.md standards, file owners</li>
<li><span>CI</span> Mutation tests on changed files</li>
</ul>

<!--
WHAT COULD BE, made practical. One per act. Each gets an owner today and a look back in two weeks (Pocock: propose a small experiment, not a new process).

1. Determinism: a lint rule that blocks new non-executable comments, plus a ratchet for the old ones (later as an agentic workflow). AGENTS.md in the repos that don't have one yet. Also start a tally of repeated review comments, Boris-style.
2. Review: we already have automatic Copilot review and CODEOWNERS, so tighten them: a REVIEW.md with our standards for the reviewer, and the README, docs and shared config added to CODEOWNERS.
3. CI: mutation tests on the changed files of a PR, starting on one module. Measure CI time first, so we know what we can afford.
-->

---
layout: statement
---

# Which review comment will you never write again?

<!--
Discussion, about 20 minutes. Prompts:

1. What's our fourth comment? Which review comment did we write this week that a check could have written? Mobile and QA: what's yours?
2. Which CI step is slow or flaky enough that we skip it?
3. What should an agent prove before we look at its PR?
4. Which of our "two of everything" do we finish first?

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
<li><span>Mutation test</span> Break code; do tests notice?</li>
<li><span>Decoherence</span> Many ways that don't fit together</li>
</ul>
