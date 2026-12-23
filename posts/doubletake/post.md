---
title: I asked for proof and got 21 screenshots
summary: One green tick on an agent's work would have been green even if the agent had done nothing. So I built Doubletake, which tries every check on the old version of a site too.
date: 2026-12-23
series: agentic
ai: W
figure: takes
tags: [review, proof, github-actions, doubletake]
---

<!-- own -->
When an agent opens a pull request on my website, the first thing I want to know is whether it does what I asked for. So last week I asked for proof with every change, and I got 21 screenshots: the pages of my site, light and dark, on a laptop and on a phone. What had changed was somewhere in there, and finding it was still my job.

What I wanted was much smaller. If a colleague sat next to me to show me their work, they'd open the page, click the button and say "look, now it does this". So the agent now writes down, in the pull request, what I should be able to see when it's done, in at most three checks. This one is about the row on my home page with my master's degrees, which had to become a link [@pr-master]:

```md
1. **The master's row opens the education page**
   Given /
   - When click "a teaching master"
   - Then see "Debugging the Divide"
```

The last line looks for the title of my thesis, which is on the education page. A script then plays those steps in a browser and films them, and I get a short clip for each check, with a green tick if it worked.

That was already a lot better than 21 screenshots, but one of the first pull requests showed me what was missing. It came back with three green ticks, and one of those only checked that my education page says "Delft University of Technology" [@pr-prerender]. It's nice to know that it's there, but it was there before the agent started. The tick would have been green even if the agent had done nothing at all.

So that evening I added one more rule: a check only counts when it fails on the old version and passes on the new one [@pr-rule].

::: vis TwoTakes 3
caption: Both checks pass on the new version. Only the second one fails on the old version, so only that one shows that something changed [@pr-prerender; @pr-master].
:::

The next morning a pull request was waiting on my phone. It was the small change from the example above, and in its clip the row gets a click and the education page opens. I'd made a small app where I swipe right to merge, so I did, and a few minutes later it was live [@pr-master].

That website got a hundred pull requests in five days, and more than half of them were for the tool that was supposed to make reviewing pull requests less work [@cashil-prs]. So I gave the tool its own repository and a name: Doubletake.

It's a free, open-source GitHub Action that puts the clips from before and after next to each other in the pull request, like [this one](https://github.com/CasHil/cashil.dev/pull/130#issuecomment-7952832762). If something has to keep working the way it did, you mark that check as `kept`, and it only has to pass on the new version. It can also compare the rest of your pages, so you notice it when something changes that nobody asked for. The app for your phone comes with it, if you want to swipe too [@doubletake].

A clip shows that something worked once, and it can't tell you whether it's built well, so keep your tests and your code review. Anyone who can push to your repository can also fake a clip, so don't use it to check people you don't trust [@doubletake-security]. This is version 0.1.1, and an update can still break your setup until 1.0 [@doubletake].

If you have a web app on GitHub and an agent that opens pull requests on it, try it on one of them. It takes one workflow file, and [the guide](https://github.com/CasHil/doubletake/blob/main/docs/pages/start.md) has the one to copy. The code is [on GitHub](https://github.com/CasHil/doubletake), and if something annoys you, open an issue.

Some changes shouldn't be visible at all. This week I changed something behind the scenes on my website, and there the proof was one line: 0 of 17 compared pages look different [@pr-none].
