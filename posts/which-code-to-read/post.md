---
title: Which code do you still need to read?
summary: I don't read any code in my own projects. I'm still working out when that's a bad idea.
date: 2026-12-24
series: agentic
ai: W
figure: order
draft: false
tags: [review, risk, security]
read: "92fdc05b67"
---

You run a web shop that sells tea. You asked an AI agent for a page where customers can look up an order, and it wrote one. You've placed an order yourself to try it out. Can the page go live?

<!-- own -->
::: vis OrderLookup 0
caption: I made up this shop and the people in it. The code you see is the code that runs.
:::

With your own number the page works. With the number before it, you get somebody else's name and address, and so on along the shelf. The code finds the order and never checks who's asking. That's a form of broken access control, and it's number one on OWASP's list of security risks for web apps [@owasp].

That bothers me. I judge a change by trying it out, and if you only try your own number, everything looks fine. In my own projects agents write the code, and I don't read it. In two weeks, about 400 pull requests were merged in my public projects, small ones included [@my-pulls]. I couldn't have read them all.

I get away with that because I don't have any customers. But what if I did?

## Careful readers miss things too

On the order page, reading would have caught it, because the code is one short function. Most changes are longer, and people miss things even when they're looking for them. In 2013, researchers at Berkeley hired 30 developers online to go through a small web app line by line and report every security hole they could find. There were seven. Six of the developers found none of them, and nobody found more than five [@edmundson].

::: vis HolesFound 1
caption: Each person is one of the 30 developers, above the number of holes they found [@edmundson].
:::

More experience didn't measurably help. They'd never seen the app before, so in your own project you might do better [@edmundson]. But they'd also been told to look for security holes, and in an everyday review nobody asks you to.

Most comments in an everyday review aren't about mistakes. Another study from 2013 sorted 570 of them at Microsoft: 29% suggested ways to improve the code, 14% pointed out a defect, and five comments were about security [@bacchelli-bird].

::: vis CommentPile 2
caption: Each dot is one of the 570 comments. The five red ones are about security [@bacchelli-bird].
:::

## One stopped, one has doubts, one went back

Robert C. Martin, who wrote the book Clean Code, has stopped: "My current strategy is to not read any of the code written by my agents" [@martin]. Simon Willison, who writes about coding agents, doesn't review every line any more either, but he's uneasy about it: "if I haven't reviewed the code, is it really responsible for me to use this in production?" [@willison].

Dex Horthy builds tools for coding agents, and his team stopped reading their code in July 2025. When something broke that the agent couldn't fix, they had to search through code they hadn't read for months. The third time that happened, they decided to rewrite it from scratch. Now he tells people to read the code, and only hands small fixes straight to an agent [@horthy-factories].

## I don't want to be a review machine

I do care about the code. If you let it get messy, each change gets harder than the last, for you and for your agents. Kent Beck said it more than twenty years ago: "Invest in the design of the system every day" [@beck-design]. I agree, but I don't believe you get there by reading every line. There's too much of it, and sometimes the person who sends it to you hasn't read it either. Then you're the first one who has to work out what it does.

<!-- own -->
So I split it up. Machines look at the code: lint rules that refuse bad patterns, tests, a limit on how big a change can be, and an AI reviewer. I look at what the change does. In Dutch we'd say the agent has to *voorkauwen* it for me, which means chewing somebody's food for them: show me what your change does, so I don't have to dig it out of the code.

That's why I made [Doubletake](/posts/doubletake/). For the order page, the agent would write down two steps: look up order 1042, and see your tea. A browser follows those steps before and after the change, and I watch both clips next to each other. I can also keep the steps as a test, so the page keeps working after the next change [@doubletake-keep].

<!-- own -->
And I would have missed the mistake. The clip shows a customer finding their own tea, and the test passes every time. You could add a test that asks for somebody else's order, for every page with personal details. That catches this mistake, but not the next kind that nobody has thought of.

## So which changes are risky?

With customers, you could read only the risky changes and leave the rest to the checks. Then you have to know which ones are risky, and I found three ways to decide that.

**Ask three questions.** How likely is a mistake, how bad would it be, and how likely are you to notice it? Birgitta Böckeler of Thoughtworks asks these, and she still cares about the code "especially in cases with high impact and low detectability" [@bockeler]. The order page is one of those cases: it leaks people's addresses, and everything looks fine to you.

**Keep a list of places.** Her colleague Rachel Laycock wants an experienced person to look at big changes to the architecture, changes to who has access to what, and changes that could break a lot at once [@laycock]. You can write such a list before there's any code. If the places are files or folders, a program can check whether a change touches them. Whether a change could break a lot at once is harder to check.

**Let a model score it.** At Meta, a model estimates how risky a change is. If the score is low, and the fixed rules and an AI reviewer have no objections either, the change can go in without a person. More than 331,000 changes went in that way, and they had to be undone about a third as often as other changes [@meta-radar]. That sounds better than it is: only changes that looked safe went in, so you'd expect fewer of them to go wrong.

These also go together. The team behind Claude Code at Anthropic lets a model rate each change, but the files that set up the automatic checks always need a person, whatever the rating [@claude-code-review].

::: vis RiskList 0
caption: Six made-up changes to the tea shop, and a list like Laycock's. I added the fourth place, personal details.
:::

<!-- own -->
The order page slips past the list as long as personal details aren't on it. "Logins and permissions" doesn't stop it, because the agent didn't touch any code for permissions. That was the mistake: the check should have been there, and a list can only point at what's there. The three questions do catch it, but only if you ask them about a small page that shows somebody their tea.

## What I do now

<!-- own -->
In my own projects I read none of the code. I put the work into the checks around it, and into the way an agent shows me what it did. Without customers, that's enough for me.

<!-- own -->
With customers, I wouldn't stop reading yet. I'd first have to know which changes are the risky ones, and the order page shows how easily I'd get that wrong. How do you decide which code you read?
