---
title: The test passed. Nobody could pay.
summary: A small tea shop, a test that passes, and a bug you'll find with one click.
date: 2026-12-23
series: agentic
ai: W
figure: pay
tags: [review, proof, testing, doubletake]
read: "c5286e33a1"
---

Here's a small tea shop. See if you can buy the tea.

::: vis BuyTea 0
caption: I made this shop for this post, and the button is real [@demo].
:::

Click or tap Pay, and nothing happens. Now look at its test, written with Testing Library, a popular tool for testing web pages. It does the same as you did: it finds the button, clicks it and looks for the thank-you.

```ts
await user.click(screen.getByRole('button', { name: 'Pay €17' }))
assert.ok(screen.getByText('Thank you for your order'))
```

This test passed before the last change to the shop, and it still passes now [@demo]. So who's right, you or the test?

You are. The last change was a soft glow at the bottom, to make the page a bit warmer. You can see the glow, but not that it lies on top of the button.

::: vis Layers 2
caption: The shop pulled apart into its layers. The glow lies over the button, so it catches every press.
:::

The test couldn't notice it either. It runs in jsdom, which imitates a browser in Node.js but "does not do any layout or rendering" [@jsdom]. Nothing ever lies on top of anything in there, so the click always reaches the button. In a real browser the glow gets the click, so with a mouse or a finger nobody can pay. Only the keyboard still works: you can move to the button with Tab and press Enter.

<p class="pull">“Program testing can be used to show the presence of bugs, but never to show their absence!” <cite>Edsger Dijkstra [@dijkstra]</cite></p>

Dijkstra wrote that in 1969, and he wanted programs built so that you can prove they're correct [@dijkstra]. I can't do that with a website, and pressing the button is only one more test. But here it's the one that was missing.

<!-- own -->
Pressing it yourself is fine for one button. On my own website, though, AI agents write the code. I tell an agent what I want, and it changes the code and opens a pull request. The pull requests come in faster than I can try them all by hand. So last week I asked for proof with every change, and I got 21 screenshots: the pages of my site, light and dark, on a laptop and on a phone. The broken tea shop would have looked perfect in all of them.

<!-- own -->
What I wanted was what a colleague would do. If they sat next to me to show me their work, they'd open the page, click the button and say "look, now it does this". So now the agent writes down in the pull request what I should be able to do when it's done, and a real browser does it and films it:

```md
1. **You can still pay**
   Given / (phone)
   - When click "Pay €17"
   - Then see "Thank you for your order"
```

The `/` is the home page, `(phone)` is the size of the screen, and the wording is fixed so that a program can read it: where you start, what you do and what you should see then. The agent and I can both read that, and a browser can run it. Given, When and Then come from behaviour-driven development, which Dan North came up with. He wanted one language that everyone on a project could share, an idea he also found in Eric Evans's book Domain-Driven Design [@north].

A shared language still leaves you with the hard part: what to write in it. As a student, Fred Brooks built a small database for a client who asked for one more change every morning, for weeks. It frustrated him, until he realised that helping the client decide what he wanted was the most useful part of his work. He tells that story in his book The Design of Design, to explain one line:

<p class="pull">“The hardest part of design is deciding what to design.” <cite>Fred Brooks [@brooks]</cite></p>

With an agent I'm the client, and I had to work out what I wanted too. One of the first pull requests came back with three green ticks, and one of those only checked that my education page says "Delft University of Technology" [@pr-prerender]. It did, but it had said that all along. The tick would have been green even if the agent had done nothing at all.

That evening I split the checks in two [@pr-rule]. Say an agent adds a field for discount codes. A check for that field has to fail on the old version and work on the new one, or it proves nothing. Paying is the other kind: it already worked, and it has to keep working, whatever the change is about.

I turned all of this into a small tool, Doubletake. It runs the checks, which it calls criteria, on the old and the new version, and puts the result in a comment under the pull request. This is what it says about the change that added the glow:

::: vis ProofComment 1
caption: Doubletake's comment and clips from a real run on the shop before and after the glow, without the line that names the commits. With the glow, the browser gave up after five seconds [@demo].
:::

The error only says that the click didn't work within five seconds, not why. But you do see that paying broke, and in which pull request. Paying already worked and has to keep working, so it's fine that this check passes on the old shop. You tell Doubletake so by writing `(phone, kept)` instead of `(phone)`, and then it only plays the check on the new version [@doubletake]. I left out `kept` here, so you can see both clips.

A test with Playwright, which controls a real browser, would have caught it too: it checks whether something else would catch the click [@playwright]. If you have that test, keep it. But no tool can run a check that nobody thought of, and Doubletake can't either. For something as small as a glow, an agent may well forget the Pay button. So the agent writes the first version of the checks, I decide whether they're the right ones and whether one is missing, and the browser does the clicking.

[Doubletake](https://github.com/CasHil/doubletake) is free and open source. It works on GitHub and runs the checks with Playwright on every pull request [@doubletake]. When a change does what it should, the comment looks like [this one, on a pull request for my own site](https://github.com/CasHil/cashil.dev/pull/130#issuecomment-7952832762).

To try it on your own web app, you add one GitHub Actions file and fill in the commands that build and start your app: [the Doubletake guide](https://github.com/CasHil/doubletake/blob/main/docs/pages/start.md) has it. You don't need an agent for this, because you can write the checks yourself too.

A check belongs to one pull request. Once that's merged, the check never runs again, so if a change next month breaks the Pay button, it won't notice. That's why the few things that would hurt most when they break, like paying, also need a test in a real browser that stays in the project and runs on every pull request. Since version 0.2.0, Doubletake can turn a check into that test for you [@doubletake-keep]. Most other checks, like whether a new sentence is on the page, have done their job once the change is merged.

Keep your code review too: a clip shows that something worked, not that the code is good. And anyone who can push to your repository can fake a clip, so don't use it to check people you don't trust [@doubletake-security].

As for the tea shop, the fix is one line of CSS: `pointer-events: none` on the glow, so a press goes straight through it. The test still passes, as it always did, and now the button works too.

::: vis BuyTea 0
props: {"fixed": true}
caption: The same shop with the fix. This time you can buy the tea.
:::
