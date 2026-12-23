---
title: If you want to learn, you need the friction
summary: AI makes my work more fun, because I care about results. But when I want to learn something, I'd rather find the answer myself, like I had to with a puzzle on a plane.
date: 2026-12-22
ai: W
draft: true
figure: maze
tags: [learning, education, advent-of-code]
read: "335845fb1a"
---

<!-- own -->
I did day 5 of this year's Advent of Code, a yearly series of programming puzzles, on a plane without any AI. The puzzle gives you a microwave with a few odd buttons, such as one that multiplies the number on the screen by 9, and asks which numbers you can reach [@aoc-day5]. I started by trying combinations of three buttons, and only then did I realise it's a graph: every number is a node, and pressing a button takes you to the next one. A breadth-first search tries everything one press away, then two, and so on, until there are no new numbers left. I had a lot of fun with it.

<!-- own -->
With internet I would have asked Claude, the AI assistant I use, sooner. On the earlier days I did, and I caught myself reaching for the easy way out. On the plane there wasn't one, so I got the friction instead: trying something, seeing it wasn't enough, and trying again.

## I'm in it for the results

A LinkedIn post by Erica Stockwell-Alpert, about spending a day debugging by hand instead of asking Claude, hit a nerve. Every step towards the answer was a small discovery: "I felt my brain light up" [@stockwell-alpert]. An answer from Claude is quicker, but it comes without that moment. Stockwell-Alpert still uses Claude, but not for the work they're an expert in.

<!-- own -->
For me it's different. I played a lot of games as a kid and wanted to know how computers work, and that's how I got into programming. The programming itself was never the point: what gives me a kick is the result. These days AI agents write most of my code: I describe a change, and they edit the files. Checking their work was hard, so I built [Doubletake](https://github.com/CasHil/doubletake), a tool that films an app before and after each change. Claude wrote most of that too, and seeing it all come together was an aha moment. AI makes my work more fun.

<!-- own -->
At the same time, it does feel like the puzzles are being taken away from us, and I worry about what that does to people who are still learning.

## Copying the answers

<!-- own -->
In high school we copied our Latin and Greek translations from a website and our maths answers from the book. The homework was done, but we didn't learn much from it, because you learn from the process.

With AI, that shortcut exists for almost any homework. In a study with nearly 1,000 high school students, the ones who practised maths with a standard chatbot did 48% better on the practice problems than students without AI. Then the chatbot was taken away for the exam, and they scored 17% lower than the students who never had one [@bastani].

Another group had a chatbot that gave hints instead of answers. In practice they did 127% better than the students without AI, and on the exam they scored about the same [@bastani; @wharton]. So the hints didn't raise their grades, but they did prevent the damage.

<!-- own -->
If I use AI while learning, I want it to be a mentor: one that helps me get to the solution, without giving it away.

## Work and learning

<!-- own -->
At work it's fine to care about results, so I'll keep letting agents write the code. When I want to learn something, I need the friction. With Claude on that plane I'd have had the answer sooner, but I wouldn't have seen for myself that it was a graph.
