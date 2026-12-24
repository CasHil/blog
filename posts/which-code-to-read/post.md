---
title: Which code do you still need to read?
summary: I don't read any code in my own projects. I'm still working out when that's a bad idea.
date: 2026-12-24
series: agentic
ai: W
figure: order
draft: false
tags: [review, risk, security]
read: "e5e2207c2f"
---

You ordered tea from a web shop. An AI agent, which writes code after you tell it what you want, has built a page where you can look up your order. Can it go live?

<!-- own -->
::: vis OrderLookup 0
caption: I made up this shop and the people in it. The code you see is the code that really runs.
:::

With your own order number the page works. With 1041, the number before yours, you get Noor's tea, name and address, and so on along the shelf. The code looks up the number and never checks who's asking. That mistake is so common that it has a name, broken access control, and it's at the top of OWASP's list of security risks for web apps [@owasp].

That bothers me, because trying it out is how I judge a change, and with your own number all you see is that it works. In my own projects agents write the code, and I don't read it. In two weeks, about 400 pull requests, which are proposed changes, were merged in my public projects [@my-pulls]. Some were tiny or automatic, but I still couldn't have read them all.

So should I have?

## Reading isn't a guarantee either

On this page, reading would have helped: it's three lines. But most changes are longer, and even people who are looking for mistakes miss a lot of them. In 2013, researchers at Berkeley hired 30 developers online to go through a small web app line by line and report every security hole they found. The app had seven that the researchers knew of. Nobody found more than five, the average was 2.33, and about 20% found none at all. Developers with more experience didn't do measurably better [@edmundson]. The app was new to them, so you might do better in your own project.

::: vis HolesFound 1
caption: The totals come from the study. Who found what is my own spread that fits them, because the study doesn't say. Cross-site scripting: an attacker's script runs in a visitor's browser. SQL injection: an attacker changes a database query. Request forgery: another site sends a request as if the visitor did it [@edmundson].
:::

And they'd been told to look for security holes. In an ordinary review nobody tells you there's something to find. Another study from 2013 sorted 570 review comments at Microsoft. The largest category, 29%, suggested ways to improve the code. Only 14% pointed out a defect, and just 5 of those were about security [@bacchelli-bird]. That doesn't say what the reviewers missed, but finding bugs was a small part of what they wrote down.

::: vis CommentPile 2
caption: Each dot is one of the 570 comments. The five red ones are the defects about security [@bacchelli-bird].
:::

Pieter Vandenheede, whose LinkedIn post got me thinking about this, says that "a human read it" was "never the guarantee we now make it out to be" [@vandenheede].

## The people I learn from don't agree

Robert C. Martin, who wrote the book Clean Code, has stopped: "My current strategy is to not read any of the code written by my agents" [@martin]. Simon Willison, who has written about coding agents for years, no longer reviews every line either, but he's uneasy about it: "if I haven't reviewed the code, is it really responsible for me to use this in production?" [@willison].

Dex Horthy builds tools for coding agents, and his own team stopped reading in July 2025. When something broke that the agent couldn't fix, they had to search through code they hadn't read for months. The third time that happened, they decided to rewrite it from scratch. Now he tells people to read the code, although he still hands small fixes straight to an agent [@horthy-factories].

## I don't want to be a review machine

I do care about the code. If you let it slide, every next change gets harder, for you and for your agents. Kent Beck said it more than twenty years ago: "Invest in the design of the system every day" [@beck-design]. But I don't believe you get there by reading every line. There's too much of it, and I don't look forward to a day of checking what a machine wrote. Sometimes the person who sends it to you hasn't read it either, and then you're the one who has to work out what it does.

<!-- own -->
So I split it up. Automatic checks look at the code: lint rules that refuse bad patterns, tests, and a limit on how big a change can be. What I look at is what the change does. In Dutch we have a word for making something easy to take in, *voorkauwen*, which means chewing it for someone first. That's what I want from an agent: show me what your change does, so I don't have to dig it out of the code.

That's why I made [Doubletake](/posts/doubletake/), which films an app before and after a change. The agent writes down what I should be able to do, and a browser does it. If something has to keep working, I can turn it into a test that stays in the project [@doubletake-keep]. So I watch it work once, and after that the test checks it.

<!-- own -->
But on the order page, that clip would have shown somebody finding their own order, and the test would have checked the same thing again and again. You could add a test that tries to open somebody else's order, for every page with personal details. That catches this mistake, but not the next kind that nobody has thought of.

## So which changes are risky?

You could read only the risky changes and trust the checks for the rest. Then you have to know which ones are risky, and I found three ways to decide that.

**Three questions.** Birgitta Böckeler of Thoughtworks looks at how likely it is that something goes wrong, how bad that would be, and how likely she is to notice. She still cares about the code "especially in cases with high impact and low detectability" [@bockeler]: when a mistake would hurt and is hard to spot.

**A list of places.** Her colleague Rachel Laycock wants an experienced person to look at big changes to how the system is put together, changes to who can get at what, and changes that could break a lot at once [@laycock]. You can write such a list down before there's any code, and a program can check whether a change touches it. The team behind Claude Code at Anthropic does this: a model rates how risky a change is, but the files that set up the automatic checks always need a person, whatever the rating [@claude-code-review].

**A risk score.** Meta lets a model estimate how risky a change is. If the score is low, and the fixed rules and an AI reviewer have no objections either, the change can go in without a person. More than 331,000 changes went in through that system, and they had to be undone about a third as often as other changes [@meta-radar]. But they were picked because they looked safe, so that doesn't prove the system reviews better than a person.

::: vis RiskList 0
caption: Six made-up changes to the tea shop, and a list like Laycock's. The fourth place is mine: switch it on.
:::

<!-- own -->
The questions only work if I realise that an order page shows people's addresses, and don't see it as a small page about tea. The list is safer, but only if I'd put personal details on it beforehand. And I don't know what a score would have made of this page.

## In my own projects, none of it

<!-- own -->
I don't read any of the code there. I put the work into the checks around the code, and into the way an agent shows me proof. For me that's enough, because I don't have any customers.

<!-- own -->
If I did have customers, I wouldn't stop reading yet. Then I'd have to know which changes are the risky ones, and I don't have a good answer to that. How do you decide which code you read?
