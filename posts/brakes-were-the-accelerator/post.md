---
title: The brakes were the accelerator
summary: Three mistakes that agents keep making, and the checks that find them before you do.
date: 2026-12-17
series: agentic
ai: W
figure: gate
draft: false
tags: [review, ci, loops, decoherence]
read: "72b5466649"
---

An agent made this small change to a web shop, and three things about it aren't right. Can you find them?

<!-- own -->
::: vis SpotThem 0
caption: I made up this shop and its pull requests.
:::

<!-- own -->
The checks found all three in about a millisecond. You needed a bit longer, and in a real review you'd have to type it all out too: “Remove this comment, it doesn't do anything.” “Why moment again? We're moving to date-fns.” “Do we really need this test?” The agent fixes all of it. But the next one starts without having seen your review, and makes the same three mistakes.

<!-- own -->
I was preparing a talk and wanted to know how to go faster with agents, so I read what people who work with them all day had to say. The ones I learned the most from kept talking about brakes: the things they'd built to stop their agents.

So I built some too. On my own website, the checks stopped at least 28 of the first 159 pull requests, for a mistake or for being too big to review [@cashil-dev-checks]. It sounds like that would slow everything down. But the more often a check could say no, the more I dared to leave to the agents, and in the repo with my notes and tools they now merge their own work.

## You can't read faster than an agent writes

By September 2026, more than 40% of the pull requests on GitHub started as an agent's draft, up from 17% in March [@octoverse]. A study of 655 companies found that coding agents brought 44% more code, but hardly any more finished work [@chen-stratton]. Meanwhile the pull requests sat waiting for longer.

::: vis MergeBars 1
caption: In one study of 655 companies, not yet peer reviewed, pull requests took 56% longer to merge once coding agents came in [@chen-stratton].
:::

<p class="pull">“Teams accumulate code faster than they accumulate trust.” <cite>Kent Beck [@beck-trust]</cite></p>

And more code has a price. Researchers at Carnegie Mellon followed 806 projects that started using Cursor, a code editor with an agent built in. In the first month the number of commits went up by 55%. Two months later that gain was gone, but the code had become 42% more complex, and it stayed that way [@he-cursor].

So reading faster won't save you, but there is something you can stop doing: writing those same three comments. The first two need a lint rule, a small program that reads the code and complains. The third usually needs a bit more, but all of it can run in CI, the server that checks every pull request.

<!-- own -->
::: vis CommentCards 3
props: {"showAct": true}
caption: Three common review comments, and the brake that makes each one unnecessary.
:::

## The comment that says nothing

`// get the date`, right above the line that gets the date. It's harmless, so it's tempting to let it go. But an agent learns how you work from the code around it, and with one of these in there, the next one looks like your style.

Boris Cherny, who created Claude Code, used to keep all of his review comments in a spreadsheet. Once a row had "more than three or four instances", he wrote a lint rule for it [@cherny-pe]. A lint rule can't tell a useless comment from a useful one, so mine refuses new ones altogether. That costs a useful one now and then, and in your project you might want to allow the ones that link to an issue.

The first thing most of us do instead is write it down, in the instructions we give the agent. That helps a bit. But Dex Horthy, who builds tools for coding agents, estimates that even the best models can only follow about 150 to 200 instructions [@horthy-mlops], and yours aren't the only ones in there. An agent can skip a sentence, but not a build that fails, as long as it isn't allowed to change the check.

::: vis LayerLadder 2
props: {"stop": 1, "label": "“no comments”", "stuck": "Stays with a person: “do we want this at all?”"}
caption: Move a rule up until a machine enforces it, and nobody has to remember it. The higher it sits, the harder it is to skip. AGENTS.md is the file with instructions for the agent. After Lauren Tan [@tan-slop].
:::

If you turn on a rule like that today, it will find hundreds of old mistakes, and nobody has a week to fix them all. Matt Pocock, who teaches developers to work with agents, has a neat answer: put every file that breaks the rule on a list of exceptions, and let an agent take one file off that list each day. Nothing new may go on the list, so "the check only ever gets stricter" [@pocock-ratchet].

<!-- own -->
I have a rule for myself now, too: the second time I correct an agent for the same thing, it has to come up with a check that would have caught it.

## The migration nobody finished

<!-- own -->
A shop doesn't end up with two date libraries because somebody wanted two. Somebody decided to move from `moment` to `date-fns`, moved half of the files, and then something more urgent came up. The old way still worked, so it stayed.

Now an agent has to show a date in that shop. It opens a file nearby to see how that's done here, and copies it. If that file never moved, you get moment again, and there's one more file to move. Kristen Maevyn calls this decoherence: every part of the code makes sense by itself, and together they no longer do. Her way out is to finish the move, or to go back [@maevyn].

Finishing takes a while, but you can stop it from growing today. The code of WordPress.com still has both libraries, but if you import `moment` in its new dashboard, the build stops with "Please use date-fns instead of moment." [@calypso-lint]. That's a review comment, written once, and the agent reads it before you ever see the pull request. The files that haven't moved yet go on the same kind of list as the comments.

## The test that's always green

`expect(remind(basket)).toBeDefined()` asks whether the function gave back anything at all. A reminder on the wrong day passes. So does one for the wrong basket. The test is green, and so are all the others, and that's how you end up trusting them.

A lint rule can catch this exact line, and the small one at the top of this post does. But most weak tests look fine, and you catch those by breaking the code on purpose. It's called mutation testing: a tool turns a `<` into a `>`, or deletes a line, and runs your tests again. If they all still pass, either the change didn't matter or your tests missed it.

I tried it on [my Rust port of Olaf](/posts/olaf-in-rust/), a program that recognises music. It replays 63 recorded cases on every pull request, and it was all green. Then a tool broke two of its files in 127 small ways, and 29 of those went unnoticed [@olaf-rs]. Eleven were in one line that only decides whether to use more than one core, so the answers stay the same and I'd leave those. But for the other 18 nothing told me that the code was broken, and I'd never have found those by looking at green ticks.

Breaking everything takes a while, so let the tool break only the code that changed [@stryker-incremental]. Slow checks add up once agents run them all day: Anthropic went to 25 times as many CI jobs in six months, and now runs only the tests that a change could break [@anthropic-ci].

No tool can tell you about a test that nobody thought of, though. For another post I took 24 changes that had to be repaired later, and [on 15 of them every check was green](/posts/doubletake/) [@doubletake-trial].

## What's left for you

With those checks in place, a pull request looks different by the time it reaches you. The agent has had your three comments already, from a machine, and dealt with them. So you can start with the question that no check can answer: is this what we meant?

<!-- own -->
::: vis LastQuestion 0
caption: The same shop, with the checks in place.
:::

Every check was green, and it still isn't what you agreed on. What to build is up to you, and the best time to decide is before there's any code. Matt Pocock lets the agent question him about an idea first, then they write a short plan, and only then does it start building [@pocock-skills]. Saying no to a line in a plan takes you a second. Saying no to a finished pull request means throwing the work away.

The small things the agent sorts out by itself, and that's what makes it fast. It can make a change, run the checks, read what's wrong and try again, ten times if it has to, while you do something else. Without the checks it would often stop after the first try, and you'd be the one to find the mistakes.

Do you still read the code, then? Dex Horthy tried it without, and warns against it: "Please please read the code. We tried not reading the code for like six months. Uh, it did not end well" [@horthy-mlops].

In my own projects I don't read it. They're small and have no customers, so I'm the only one who has to be happy with them. A pull request has been through all the checks by the time I open it, and if a second agent has reviewed it too, I don't have much to add. So I look at the proof: does it now do what I expected, and can I see that it does? If it's as good as I want it to be, I approve it.

::: vis ReviewLayers 3
caption: The cheap layers filter first, so a person only reviews what's left. After Matt Pocock [@pocock-pr]. The dots are an illustration.
:::

How much you leave to the agent depends on what a mistake costs [@osmani-factories]. The team behind Amp, a coding agent, has no mandatory code review at all, but their changes are small, go live within minutes, and anyone can roll one back [@amp]. In my notes a mistake costs little, so the agent may merge. But it can't change the checks, because the easiest way to pass a check is to switch it off.

## Start with one comment

<!-- own -->
You don't need a platform team for this. Look through the reviews you wrote this month and pick the comment you typed most often. Ask an agent to turn it into a lint rule, with a list of exceptions for the code you already have. Then take one file off that list every day, in a pull request you can read in a minute.

<!-- own -->
Next month you'll have a different comment at the top, and that one can go too.
