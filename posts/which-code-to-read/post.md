---
title: Which code do you still need to read?
summary: I don't read any code in my own projects. I'm still working out when that's a bad idea.
date: 2026-12-24
series: agentic
ai: W
figure: order
draft: false
tags: [review, risk, security]
read: "891c41c998"
---

You run a web shop that sells tea. You asked an AI agent for a page where customers can look up an order, and it wrote one. You've placed an order yourself to try it out. Can the page go live?

<!-- own -->
::: vis OrderLookup 0
caption: I made up this shop and the people in it. The code behind the button is the code that runs.
:::

With your own number the page works. With the number before it, you get somebody else's name and address, and the same goes for every other parcel. The code finds the order and never checks who's asking. That's a form of broken access control, and it's number one on OWASP's list of security risks for web apps [@owasp].

That bothers me. I judge a change by trying it out. I'd have tried my own number, and everything would have looked fine. In my own projects agents write the code, and I don't read it. In two weeks, about 400 pull requests were merged in my public projects, small automatic ones included [@my-pulls]. I couldn't have read them all.

I get away with that because I don't have any customers. But what if I did?

## Careful readers miss things too

On the order page you had a good chance of spotting the missing check by reading, because the code is one short function. Most changes are longer, and people miss things even when they're looking for them. In 2013, researchers at Berkeley hired 30 developers online to go through a small web app line by line and report every security hole they could find. There were seven. Six of the developers found none of them, and nobody found more than five [@edmundson].

::: vis HolesFound 1
caption: The 30 developers, by how many of the seven holes they found [@edmundson].
:::

More experience made no measurable difference in this small group. The developers had never seen the app before, so in your own project you might do better [@edmundson]. But they'd also been told to look for security holes, and in an everyday review nobody asks you to.

Most comments in an everyday review aren't about mistakes. Another study from 2013 sorted 570 of them at Microsoft, and only 14% pointed out a defect [@bacchelli-bird]. The study doesn't say how many mistakes the reviewers missed.

::: vis CommentPile 2
caption: Each dot is one of the 570 comments. The five red ones are about security [@bacchelli-bird].
:::

## Three developers, three answers

Robert C. Martin, who wrote the book Clean Code, has stopped: "My current strategy is to not read any of the code written by my agents" [@martin]. Simon Willison, who writes about coding agents, doesn't review every line any more either, but he's uneasy about it: "if I haven't reviewed the code, is it really responsible for me to use this in production?" [@willison].

Dex Horthy builds tools for coding agents, and his team stopped reading their code in July 2025. When something broke that the agent couldn't fix, they had to search through code they hadn't read for months. The third time that happened, they decided to rewrite it from scratch. Now he tells people to read the code [@horthy-factories].

## I don't want to be a review machine

I do care about the code. If you let it get messy, each change gets harder than the last, for you and for your agents. Kent Beck said it more than twenty years ago: "Invest in the design of the system every day" [@beck-design]. I agree, but I don't believe you get there by reading every line. There's too much of it, and sometimes the person who sends it to you hasn't read it either. Then you're the first person to work out what it does.

<!-- own -->
So I split the work in two. Machines check the code: lint rules that refuse patterns I don't want, tests, a limit on how big a change can be, and a second AI that reviews the code. I check what the change does. The agent has to show me that, so I don't have to dig it out of the code. In Dutch we call that *voorkauwen*: chewing somebody's food for them.

That's why I made [Doubletake](/posts/doubletake/), a tool that films an app before and after a change. For the order page, the agent would write down two steps: look up order 1042, and see your tea. A browser follows those steps in the old and the new version, and I watch both clips next to each other. With a new page like this one, the old clip only shows an error. I can also keep the steps as a test, so the page keeps working after the next change [@doubletake-keep].

<!-- own -->
Even then, I would have missed the mistake. The clip shows a customer finding their own tea, and the test passes every time. The AI reviewer does read the code, so it could catch this one, but it can miss things too. You could add a test that tries to open somebody else's order, or only ever look up an order together with the customer it belongs to. The test finds this mistake, and the lookup rules it out. Neither helps with the next mistake, the one nobody has thought of yet.

## So which changes are risky?

With customers, you could read only the risky changes and leave the rest to the checks. Then you have to know which ones are risky, and I found three ways to decide that.

**Ask three questions.** How likely is a mistake, how bad would it be, and how likely are you to notice it? Birgitta Böckeler of Thoughtworks asks these, and she still cares about the code "especially in cases with high impact and low detectability" [@bockeler]. The order page is one of those cases: it leaks people's addresses, and everything looks fine to you.

**Keep a list of places.** Her colleague Rachel Laycock wants an experienced person to look at big changes to the architecture, changes to who has access to what, and changes that could break a lot at once [@laycock]. You can write such a list before there's any code. If the places are files or folders, a program can check whether a change touches them. Whether a change could break a lot at once is harder to check.

<!-- own -->
Laycock would want somebody to read the order page, because it should decide who gets to see an order. But a program that looks for permission code won't flag it. The page has no permission code, and that's exactly what's wrong with it. You can tell the program which data is personal, though, and have it flag every change that shows an address. So the list has to name the data you want to protect, and not only the code that protects it.

::: vis RiskList 0
caption: Six made-up changes to the tea shop. The first three places come from Laycock's list, and I added the fourth.
:::

**Let a model score it.** At Meta, a model estimates how risky a change is. A change with a low score can go in without a person, if the fixed rules and an AI reviewer have no objections either. Those changes had to be undone about a third as often as other changes [@meta-radar]. That sounds better than it is: only changes that looked safe went in, so you'd expect fewer of them to go wrong.

You can combine the list and the score. The team behind Claude Code at Anthropic lets a model rate each change, but the files that set up the automatic checks always need a person, whatever the rating [@claude-code-review].

## What I do now

<!-- own -->
In my own projects I put the work into the checks around the code, and into the way an agent shows me what it did. Without customers, that's enough for me.

<!-- own -->
With customers, it wouldn't be. I'd start with that list of places, and read every change that touches the data I can't afford to leak. The order page shows how easily I'd miss a risky change. How do you decide which code you read?
