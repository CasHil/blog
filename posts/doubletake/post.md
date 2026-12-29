---
title: The check was already green
summary: An agent says it added a tip to the bill, and its check agrees. There is no tip. How I fixed that check, and what happened when I tried the fix on 24 changes that had gone wrong.
date: 2026-12-29
series: agentic
ai: W
figure: pay
tags: [review, proof, testing, doubletake]
---

<!-- own -->
An agent had to add a 10% tip to this bill. It says it's done, and its check passed. Can you find the tip?

<!-- own -->
::: vis FindTheTip 0
caption: I made up this bill, but the check really looks for “€8”.
:::

<!-- own -->
There isn't one. A tip of 10% would be €8, so the check looks for “€8” on the page, and €80 starts with exactly that. The agent hadn't changed a thing, and the check was green.

<!-- own -->
It's easy to laugh at, but I've had one of these myself. AI agents write the code of my website, and one of their first pull requests came with three green checks. One of them had confirmed that my education page says “Delft University of Technology” [@pr-prerender]. It did, but it had said that all along. The check would have passed on an empty pull request.

<!-- own -->
So I made a rule for my agents that catches both, and built a tool around it. That got rid of the empty checks. Then I tried it on 24 changes from other people's projects, each with a real mistake in it that was only found after merging, and the checks caught six [@trial].

## It has to fail first

The rule is to run every new check twice: on the app before the change, and on the app after it. It has to fail on the old one and pass on the new one [@pr-rule].

Here's the bill again. This time the agent did add the tip, but it kept the same check.

::: vis BillClip 1
props: {"name": "tip"}
caption: The same check on both versions of the bill. The ring shows where it finds “€8” [@clips].
:::

It's green twice, so it can't tell you whether anything was added. The tool refuses it, because it “Already holds on the base branch, so it doesn't show this change” [@clips]. If the check looks for €88, the new total, it fails on the old bill and passes on the new one, and then it does say something.

You may know this from test-driven development, where you see a test fail before you write the code. SWE-bench, a benchmark for coding agents, works like this too. Some of its tests have to fail before the fix and pass after it, and others have to pass both times, to show that nothing else broke [@swe-bench].

You need that second kind as well. Whatever you add to the bill, it still has to show the total. That check is green before the change and should be, as long as somebody says beforehand that it's there to guard something old.

## Look, now it does this

<!-- own -->
A check that fails first is still only a line of text with a tick. I had already asked my agents for more than that, and got 21 screenshots: the pages of my site, light and dark, on a laptop and on a phone. A button that does nothing looks perfect in all of them.

<!-- own -->
A colleague would do it differently. They'd open the page, click the button and say “look, now it does this”. So the agent writes that down, before it writes any code. If it does that afterwards, it describes what it built, and not what I asked for.

```md
1. **Splitting the bill shows what each person pays**
   Given /
   - When type "4" into "How many people?"
   - And click "Split the bill"
   - Then see "€20 each"
```

The `/` is the home page. You can read the rest, and so can a program: it opens a real browser, does what it says on the old and the new version, and films both.

::: vis BillClip 1
props: {"name": "split"}
caption: The old bill has no field for the number of people, so the check stops there. On the new one it gets to “€20 each” [@clips].
:::

<!-- own -->
That tool is Doubletake. It's free and open source, and it puts a clip like this under every pull request on GitHub [@doubletake]. I look at the clip on my phone and know what I'm about to merge.

## 24 changes that went wrong

<!-- own -->
A bill that I made up myself doesn't prove much. So I had agents look for real mistakes: 24 changes to open-source web apps and components that somebody had approved and merged, and that had to be repaired later. The quickest repair came the same day, and the slowest after two and a half years. Other agents then wrote checks for those changes. They got the description and the old code, and nobody told them what was wrong [@trial].

On 15 of the 24, every single check was green [@trial].

<p class="pull">“Program testing can be used to show the presence of bugs, but never to show their absence!” <cite>Edsger Dijkstra [@dijkstra]</cite></p>

In a few cases nobody had thought of the thing that broke. A date picker no longer listened to the arrow keys, for example, and the check had picked its date with the mouse. But most of the mistakes were things that these checks can't say at all, because they look for words [@trial]. In one project the letters at the bottom of a card had become almost as dark as the card itself. All the words were still there.

This is that mistake, on the bill:

::: vis BillClip 1
props: {"name": "dark-letters"}
caption: The check looks for “€20 each” and finds it, on both versions [@clips].
:::

You don't need a check for that one. You saw it before the bar turned green.

The agents saw it too. They had looked at the clips and at pictures of the pages, and that's how they stopped 10 more changes, after every check had missed the mistake [@trial].

::: vis Trial 4
caption: How each of the 24 changes ended. The checks caught 6, and looking caught 10 more [@trial].
:::

They also looked at 13 changes that were fine. No check failed on those, but the agents sent six of them back: five because the proof didn't convince them, and one for something that had been like that before the change [@trial]. So looking finds more, and it costs more too.

## A green tick with a question mark

<!-- own -->
On those 15 changes, the headline of Doubletake's comment said that every check had passed. That was true, and it was the wrong thing to say. The mistake was often right there in the pictures, and the headline gave you no reason to look at them.

So Doubletake now compares the two versions at the end of a check. If every check passes and something looks different that no check is about, the headline says “but more looks different”, with a close-up of the place [@doubletake]. It says that about the bill with the dark letters.

I had the 15 changes played again. It now says it on 12 of them, and on 10 the mistake itself is in the pictures. It also says it on 8 of the 13 good changes, because something did change there, on purpose [@trial]. So it doesn't block anything. It only tells you that the green ticks aren't the whole story this time.

That leaves three it says nothing about: the arrow keys, a menu that stayed open when you clicked next to it, and dragging with Shift held down [@trial]. Nobody tried those, so there was nothing to see.

## For your own project

You can do most of this without my tool, or any tool.

1. **Run a new check on the old version first.** If it passes there, it says nothing about the change. For a test, that means running it once on the main branch.
2. **Say which checks guard something old.** They're allowed to be green from the start, and all the others aren't.
3. **Write the check before the code.** Then it's about what you asked for. It's also the cheapest moment to notice that you meant something else.
4. **Look at the result as well.** A check tells you that the words are there. Whether anyone can read them takes a pair of eyes.
5. **Keep the few that matter most.** A check like these runs for one pull request. For something like paying, you want a test that stays in the project and runs every time. Doubletake can turn a check into one, for Playwright, a tool that controls a real browser [@doubletake-keep].

If you'd like to see it on a real pull request, here's [one that passes](https://github.com/cashil-dev/doubletake-demo/pull/1) and [one that's refused](https://github.com/cashil-dev/doubletake-demo/pull/2), both for this bill. Setting it up for your own web app takes [one file](https://doubletake.cashil.dev). A clip shows that something works, and not that the code is good, so keep your other checks. And anyone who can push to your repository can fake a clip, so only use it with people you trust [@doubletake-security].

<!-- own -->
As for the agent at the top, its check is one character short. With “€88” instead of “€8” it fails, and then the agent finds out that it still has a tip to add.
