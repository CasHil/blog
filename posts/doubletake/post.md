---
title: The check was already green
summary: An agent says it added a tip to the bill, and its check agrees. What that check missed, and what 24 real mistakes taught me about green ticks.
date: 2026-12-29
series: agentic
ai: W
figure: pay
tags: [review, proof, testing, doubletake]
read: "0543012bc2"
---

<!-- own -->
Say you asked an AI agent, a program that writes code for you, to add a 10% tip to this bill. It says it's done, and its check passed. Can you find the tip?

<!-- own -->
::: vis FindTheTip 0
caption: I made up this bill and the check.
:::

<!-- own -->
Have a good look before you read on. The check made no mistake: what it looks for is on that page.

<!-- own -->
There is no tip. One of 10% would be €8, so the check looks for “€8” on the page, and €80 starts with exactly that. The agent hadn't changed a thing, and the check was green.

<!-- own -->
It's easy to laugh at, but I've had one of these myself. AI agents write the code of my website, and one of their first pull requests came with three green checks. One of them had confirmed that my education page says “Delft University of Technology” [@pr-prerender]. It did, but it had said that all along. The check would have passed on an empty pull request.

<!-- own -->
So I made a rule for my agents, and built a tool around it. An empty check like these two no longer gets through. Then I tried it on 24 changes from other people's projects, each with a real mistake in it that was only found after merging, and the checks caught six [@trial].

## It has to fail first

The rule is to run every new check twice: on the app before the change, and on the app after it. It has to fail on the old one and pass on the new one [@pr-rule].

Here's the bill again. This time the agent did add the tip, but it kept the same check.

::: vis BillClip 1
props: {"name": "tip"}
caption: The same check on the old bill and on the new one. The marker shows where it finds “€8” [@clips].
:::

It's green twice, so it can't tell you whether anything was added. Doubletake, the tool I built, refuses it: “Already holds on the base branch, so it doesn't show this change” [@clips]. The base branch is the version before the change. If the check looks for €88, the new total, it fails on the old bill and passes on the new one, and then it does say something. You could also make it match the whole amount. But for that you have to spot the problem first, and running the check twice shows it to you.

You may know this from test-driven development, where you see a test fail before you write the code. SWE-bench, a benchmark for coding agents, works like this too. Some of its tests have to fail before the fix and pass after it, and others have to pass both times, to show that nothing else broke [@swe-bench].

You need that second kind as well. Adding a tip shouldn't make the pasta disappear, for example. A check for the pasta is green before the change, and that's fine, as long as you say beforehand that it guards something old.

## Look, now it does this

<!-- own -->
Even then, all you get is a tick. I'd asked my agents for screenshots before, and got 21 of them: my site in light and dark, on a laptop and on a phone. A button that does nothing looks perfect in all of them.

<!-- own -->
A colleague would do it differently. They'd open the page, click the button and say “look, now it does this”. So the agent writes that down, before it writes any code. If it does that afterwards, it describes what it built, and not what I asked for.

This is what it writes for splitting the bill. The `/` is the home page:

```md
1. Everyone sees what to pay
   Given /
   - type "4" into "How many people?"
   - click "Split the bill"
   - see "€20 each"
```

You can read that, and so can a program. It opens a real browser, does these steps on the old and the new version, and films both.

::: vis BillClip 1
props: {"name": "split"}
caption: The old bill has no field for the number of people, so the check stops there. On the new one it gets to “€20 each” [@clips].
:::

<!-- own -->
The last step matters most. A check that only looks for the new button would fail on the old bill too, and pass on a new one that says everyone owes €320.

<!-- own -->
Doubletake is free and open source. Once you've set it up, it puts a clip like this under each of your pull requests on GitHub [@doubletake]. I watch it on my phone before I merge.

## 24 changes that went wrong

<!-- own -->
A bill that I made up myself doesn't prove much. So I had agents look for real mistakes: 24 changes to open-source web apps and components that somebody had approved and merged, and that had to be repaired later. The quickest repair came the same day, and the slowest after two and a half years. Other agents then wrote checks for those changes. They got the description and the old code, and they weren't told that anything was wrong [@trial].

On 6 of the 24, a check failed on the mistake. On 3, a check failed on something else. On the other 15, every single check was green [@trial].

In a few cases nobody had thought of the thing that broke. A date picker no longer listened to the arrow keys, for example, and the check had picked its date with the mouse. But most of the mistakes were things that a check like this can't catch [@trial]. It can click and type, but in the end it looks for words on the page. In one project the letters at the bottom of a card had become almost as dark as the card itself. All the words were still there.

This is that mistake, on the bill:

::: vis BillClip 1
props: {"name": "dark-letters"}
caption: This check guards something old, so it may be green on both. It looks for “€20 each” and finds it [@clips].
:::

You don't need a check to see that one. In the trial, the agents that wrote the checks also got the clips, and pictures of the pages before and after. When every check was green, another agent reviewed them too. By looking they stopped 10 changes with a mistake that no check had failed on, the one with the dark letters among them [@trial].

::: vis Trial 4
caption: How each of the 24 changes ended [@trial].
:::

Looking isn't free, though. I mixed in 13 changes that were fine. No check failed on those, but the agents still sent six of them back [@trial].

## When green isn't the whole story

<!-- own -->
Above the clips, Doubletake puts one line with the result. For a change like that one, it used to say that every check had passed. That was true, but it gave you no reason to look at the pictures.

So Doubletake now also compares how the two versions end up looking [@doubletake]. This is what it says about the bill with the dark letters:

::: vis MoreLooksDifferent 0
caption: A criterion is what Doubletake calls a check. The boxes show where the two versions differ [@clips].
:::

Comparing pictures like that isn't new, it's called visual regression testing. But here it only has to answer one question: is there something the checks didn't tell you?

I had the 15 changes with only green checks played again. Now 12 of them get that line, although the close-ups don't always show the mistake itself. It's a friendly test, because those 15 are the reason I built it. And 8 of the 13 good changes get it too, because something did change there, on purpose [@trial]. So it can't tell you whether a change is good or bad, and it doesn't block anything. It tells you where to look.

The others stay silent, like the date picker with its arrow keys [@trial]. No check had tried what broke there, so there was nothing to see.

## For your own project

You can do most of this without my tool, or any tool.

1. **Run a new check on the old version first.** If it passes there, it says nothing about the change. For a test, that means copying it to the main branch and running it there once. Read why it fails, too: a missing file doesn't count.
2. **Say which checks guard something old.** Those may be green from the start, and the others may not.
3. **Write the check before the code.** Then it's about what you asked for. It's also the cheapest moment to notice that you meant something else.
4. **Look at the result as well.** A check tells you that the words are there, and not that the page looks right. Some of that you can automate too: a contrast checker would have caught the dark letters.
5. **Turn the most important checks into tests.** A check like these runs for one pull request. For something like paying, you want a test that stays in the project and runs every time. Doubletake can turn a check into one, for Playwright, a tool that controls a real browser [@doubletake-keep].

<!-- own -->
If you'd like to see it on a real pull request, here's [one that passes](https://github.com/cashil-dev/doubletake-demo/pull/1) and [one that's refused](https://github.com/cashil-dev/doubletake-demo/pull/2), both for this bill. Setting it up for your own web app takes [one file](https://doubletake.cashil.dev).

It has two limits you should know about. A clip shows that something works, and not that the code is good, so keep your other checks. And anyone who can push to your repository can fake a clip, so only use it with people you trust [@doubletake-security].

<!-- own -->
And the agent at the top? Its check is one character short. With “€88” instead of “€8” it fails, and then the agent finds out that it still has a tip to add.
