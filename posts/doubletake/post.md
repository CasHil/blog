---
title: The test passed. Nobody could pay.
summary: A small tea shop, a test that passes, and a bug you'll find with one click.
date: 2026-12-23
series: agentic
ai: W
figure: pay
tags: [review, proof, testing, doubletake]
read: "2b2dd6d3bd"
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

The test couldn't notice it either. It runs in jsdom, which imitates a browser in Node.js but "does not do any layout or rendering" [@jsdom]. Nothing ever lies on top of anything in there, so the click always reaches the button. The Enter key does too, so with a keyboard you can still pay. With a mouse or a finger, nobody can.

<p class="pull">“Program testing can be used to show the presence of bugs, but never to show their absence!” <cite>Edsger Dijkstra [@dijkstra]</cite></p>

Dijkstra wrote that in 1969, and he wanted programs built so that you can prove they're correct [@dijkstra]. I can't do that with a website, and pressing the button is only one more test. But here it's the one that was missing.

<!-- own -->
That works for one button. But I also let AI agents write code for my own website. I tell one what I want, it makes the change and proposes it as a pull request, and they do that faster than I want to click through them. So last week I asked for proof with every change, and I got 21 screenshots: the pages of my site, light and dark, on a laptop and on a phone. The broken tea shop would have looked perfect in all of them.

<!-- own -->
What I wanted was what a colleague would do. If they sat next to me to show me their work, they'd open the page, click the button and say "look, now it does this". So now the agent writes down what I should be able to do when it's done, and a real browser does it and films it:

```md
1. **You can still pay**
   Given / (phone)
   - When click "Pay €17"
   - Then see "Thank you for your order"
```

The `/` is the home page, `(phone)` is the size of the screen, and the wording is fixed so that a program can read it: where you start, what you do and what you should see then. The agent and I can both read that, and a browser can play it. Given, When and Then come from Dan North, who wanted a language that everyone on a project could share, an idea he also found in Eric Evans's Domain-Driven Design [@north].

A shared language still leaves you with the hard part: what to write in it. Fred Brooks learned that as a student, when he built a small database for a client who asked for one more change every morning, for weeks. It frustrated him, until he realised that this was the most useful part of his work: helping the client decide what he wanted. He tells that story in his book The Design of Design [@brooks], to explain one line:

<p class="pull">“The hardest part of design is deciding what to design.” <cite>Fred Brooks [@brooks]</cite></p>

With an agent I'm the client, and I had to work out what I wanted too. One of the first pull requests came back with three green ticks, and one of those only checked that my education page says "Delft University of Technology" [@pr-prerender]. It did, but it already said that before the agent started. So it showed that nothing had broken there, but it told me nothing about the change. The tick would have been green even if the agent had done nothing at all.

That evening I split the checks in two [@pr-rule]. Say an agent adds a field for discount codes. A check for that field has to fail on the old version and work on the new one, or it proves nothing. Paying is the other kind: it already worked, and it has to keep working, whatever the change is about. I turned all of this into a small tool, Doubletake. It plays the checks, which it calls criteria, on the old and the new version, and puts the result in a comment under the pull request. This is what it says about the new tea shop:

::: vis ProofComment 1
caption: Doubletake's comment and clips from a real run on both shops, without the line that names the commits. In the new shop, the browser gave up after five seconds [@demo].
:::

You see at once that something broke, and in which pull request. A test with Playwright, which controls a real browser, would have caught it too: it checks whether something else would catch the click [@playwright]. If you have that test, keep it. But no tool can play a check that nobody thought of. So the agent writes the first version of the checks, I decide whether they're the right ones, and the browser does the clicking.

[Doubletake](https://github.com/CasHil/doubletake) is free and open source, runs on GitHub for every pull request and uses Playwright too. When a change does what it should, the comment looks like [this one on my own site](https://github.com/CasHil/cashil.dev/pull/130#issuecomment-7952832762). If something has to keep working, like the Pay button, you can mark its check as `kept`, and then only the new version has to pass [@doubletake].

A clip shows that something worked once, so keep your tests and your code review. And anyone who can push to your repository can fake a clip, so don't use it to check people you don't trust [@doubletake-security]. If you have a web app on GitHub and an agent that opens pull requests on it, [the Doubletake guide](https://github.com/CasHil/doubletake/blob/main/docs/pages/start.md) has the one workflow file you need.

As for the tea shop, the fix is one line of CSS: `pointer-events: none` on the glow, so a press goes straight through it. The test still passes, as it always did, and now the button works too.

::: vis BuyTea 0
props: {"fixed": true}
caption: The same shop with the fix. This time you can buy the tea.
:::
