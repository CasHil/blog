---
title: The test passed. Nobody could pay.
summary: Press the Pay button in this small tea shop, then look at its test. You won't agree on whether it works.
date: 2026-12-23
series: agentic
ai: W
figure: pay
tags: [review, proof, testing, doubletake]
---

Here's a small tea shop. Go ahead, buy the tea.

::: vis BuyTea 0
caption: I made this shop for this post, and the button is real [@demo].
:::

Nothing happens, and you can press it as often as you like. Now look at its test, written with Testing Library, which does the same as you did: it finds the button, clicks it and looks for the thank-you.

```ts
await user.click(page.getByRole('button', { name: 'Pay €17' }))
assert.ok(page.getByText('Thank you for your order'))
```

This test passed before the last change to the shop, and it still passes now [@demo]. So who's right, you or the test?

You are. The last change was a soft glow at the bottom, to make the page a bit warmer. It's see-through, so you'd never notice that it lies on top of the button.

::: vis Layers 2
caption: The shop from the side. The glow covers the button, so it catches every press.
:::

The test couldn't notice it either. It runs in jsdom, a browser without a screen, which "does not do any layout or rendering" [@jsdom]. Nothing ever lies on top of anything in there, so the click always arrives. And if you used your keyboard, you did get your tea, because Enter goes straight to the button.

<p class="pull">“Program testing can be used to show the presence of bugs, but never to show their absence!” <cite>Edsger Dijkstra [@dijkstra]</cite></p>

Dijkstra wrote that in 1969, and he wanted programs built so that you can prove they're correct [@dijkstra]. I wouldn't know how to prove a tea shop, but I can do what you did and press the button.

<!-- own -->
That works for one button. I let agents work on my website though, and they open pull requests faster than I want to click through them. So last week I asked for proof with every change, and I got 21 screenshots: every page, light and dark, on a laptop and on a phone. The broken tea shop would have looked perfect in all of them.

<!-- own -->
What I wanted was what a colleague would do. If they sat next to me to show me their work, they'd open the page, click the button and say "look, now it does this". So now the agent writes down what I should be able to do when it's done, and a real browser does it and films it:

```md
1. **You can still pay**
   Given /
   - When click "Pay €17"
   - Then see "Thank you for your order"
```

The agent and I can both read that, and a browser can play it. The words aren't mine: Given, When and Then come from Dan North, who worked them out with the analyst Chris Matts. Around that time Eric Evans published Domain-Driven Design, about the one language a whole team should share, and North saw that this was what they were making too: a language for what the software should do [@north].

A shared language still leaves you with the hard part. As a student, Fred Brooks spent a summer building a small database at a missile company. For weeks he showed his client a new report every morning, and every morning the client said it was fine, it was what he'd asked for, but could Brooks change one more thing? That frustrated him, until he realised that this was the most useful part of his work: helping the client decide what he wanted. In The Design of Design he puts it like this [@brooks]:

<p class="pull">“The hardest part of design is deciding what to design.” <cite>Fred Brooks [@brooks]</cite></p>

With an agent I'm the client, and I had to work out what I wanted too. One of the first pull requests came back with three green ticks, and one of those only checked that my education page says "Delft University of Technology" [@pr-prerender]. It did, but it already said that before the agent started. The tick would have been green even if the agent had done nothing at all.

So that evening I added a rule: a check for something new has to fail on the old version first [@pr-rule]. And for every page a change touches, there's a second question: what has to keep working? For a glow on a checkout, that's an easy one to answer. Here's that check on both tea shops:

::: vis TwoShops 2
caption: The same check on both versions, played in a real browser. In the new shop it gives up after five seconds [@demo].
:::

You see at once that something broke, and which change broke it. It isn't magic: a browser test with Playwright would have caught it too, because Playwright checks whether something else would catch the click [@playwright], and it's what plays these clips. If you have that test, keep it. But no tool can play a check that nobody thought of, so that question is the part I want to answer myself, and I can do that from my phone while the browser does the clicking.

That became [Doubletake](https://github.com/CasHil/doubletake), a free, open-source GitHub Action. It plays the checks in a pull request on the old and the new version and puts the clips next to each other, like [this one](https://github.com/CasHil/cashil.dev/pull/130#issuecomment-7952832762). Something that has to keep working, like the Pay button, you mark as `kept`, and then it only has to work on the new version [@doubletake].

A clip shows that something worked once, so keep your tests and your code review. And anyone who can push to your repository can fake one, so don't use it to check people you don't trust [@doubletake-security]. If you have a web app on GitHub and an agent that opens pull requests on it, [the guide](https://github.com/CasHil/doubletake/blob/main/docs/pages/start.md) has the one workflow file you need.

As for the tea shop, the fix is one line of CSS: `pointer-events: none` on the glow, so a press goes straight through it. The test still passes, as it always did, and now the button works too.

::: vis BuyTea 0
props: {"fixed": true}
caption: The same shop with the fix. Go on, buy the tea.
:::
