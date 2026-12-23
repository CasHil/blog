---
title: Rust didn't make it faster by itself
summary: An AI agent ported Olaf, a program that recognises music, from C to Rust, and it was no faster. The changes after that made it faster than C, and small enough to fit 12 hours of music on a small chip.
date: 2026-12-20
series: agentic
ai: W
figure: race
tags: [rust, porting, benchmarks, olaf]
read: "a42711a307"
---

<!-- own -->
One of the best changes in this project made the program worse.

It's a program that recognises music. Before the change it got 87% of the test clips right, and after it 79%. The change stayed [@olaf-rs-climb].

The score wasn't the only thing that counted. I wanted 12 hours of music to fit on a small chip, the ESP32, with 4 MB of storage and, in the end, 192 KiB of memory for it. The original program for that chip knows one recording. With its settings, 12 hours of music gave 73% and needed almost four times that memory. By the end it got 92% right within those limits, measured on a normal computer so far and not on the chip itself, and the change that made it worse is part of how it got there [@olaf-rs-embedded; @olaf-rs-climb].

<!-- own -->
An AI agent tried the changes. I set the goal and what counted as better, and that decided which ones stayed. The project started smaller, with a rewrite from C to Rust that wasn't any faster.

The program is Olaf, Joren Six's music recogniser: you give it a few seconds of audio and it tells you which recording they came from. It's small, written in C, and light enough to run on a microcontroller [@olaf; @olaf-joss]. I wrote my bachelor's thesis on it.

## How a computer recognises a song

The trick Olaf uses is the one Shazam made famous [@wang-shazam]. It works in three steps [@olaf-joss].

First, it turns the sound into a picture of which pitches are loud at which moment, and keeps only the loudest points: the [peaks](#term-peak). Noise drowns the quiet parts of that picture, but the peaks mostly survive.

Second, it combines a few nearby peaks into a [fingerprint](#term-fingerprint): their pitches and the time between them, packed into one number. A song gives thousands of these numbers, and Olaf stores them in an [index](#term-index), each with the song it came from and when.

Third, to recognise a clip, it makes fingerprints of the clip in the same way and looks each one up. Most lookups find something by chance, scattered all over the index. But if the clip came from a song in the index, many of its fingerprints point to the same song at the same offset, the same distance into the song, all agreeing that the clip starts, say, 12 seconds in. That agreement is the match [@olaf-joss].

::: vis Fingerprint 3
buttons: each stage builds on the one before
step: Keep only the loudest points: peaks in time and pitch.
step: Three nearby peaks make one fingerprint, stored with the song and the time.
step: The clip's fingerprints agree on one offset, so the clip is that song, 12 seconds in.
caption: How Olaf names a clip: peaks, then fingerprints, then one offset that many fingerprints agree on. An illustration with made-up peaks [@olaf-joss].
:::

All of that costs time and space. The agent went after the time first, and then the space.

## One rule: the same bytes

<!-- own -->
I kept running into impressive numbers from people who had an agent port their code to Rust. Then I found Rust Anything, a tool that "records what a program does, replays the same inputs against Rust and shows you where the two differ" [@rust-anything]. C is on its list of verified languages, so I pointed it at code I knew well. It was my first experiment with Rust Anything, and with Rust at all.

<!-- own -->
I asked Claude Code, Anthropic's coding agent, to do the port, with Rust Anything checking it. It started with the part of Olaf I knew best: the C core and its small command line tool.

The one rule was that the port had to print exactly the same bytes as the C version. That's stricter than "gives the same answers", and it's what makes the comparison honest: a program that's faster because it gives a slightly different answer doesn't count [@olaf-rs].

The rule is also something a computer can check, so I didn't have to. The agent recorded what the C tool does in 63 cases, from ordinary commands to missing and empty files, and every Rust build had to replay them with the same output. The benchmark refuses to time anything until both tools agree on the full test audio [@olaf-rs].

::: vis SameBytes 3
caption: The original is the answer key. A Rust version that prints a single different byte is rejected before anyone looks at its speed. An illustration with made-up bytes.
:::

The rule caught something straight away. The first attempt used an existing Rust library for the [FFT](#term-fft), the maths that turns sound into that picture of pitches. Its last digits differed from those of the library Olaf uses, so the output wasn't [byte-identical](#term-byte-identical). The agent ported Olaf's own library instead, digit for digit. Now the bytes were the same, but it was slower than C. Tuning the loops that take the most time brought it level, and that became the first pull request [@olaf-rs].

## The same speed as C

<!-- own -->
Every speed here is time relative to the original: 0.5× takes half as long. The first pull request took 1.01× C's time to index the test audio [@olaf-rs-first]. That's against C the way Olaf builds it, with modest compiler settings. With the same strong settings as Rust, C is quicker, and the port takes 1.22× its time [@olaf-rs-tuned]. I asked the agent why there was no gain, when so many Rust ports report a big one.

Rust's own homepage calls it "blazingly fast and memory-efficient" [@rust-lang]. Fast here means about as fast as C, not faster than C. A port done line by line does the same work, so there was no reason to expect a big difference.

The big gains those other ports report mostly come from somewhere else. Rust Anything's own showcase has the Rust version of Prettier, a code formatter, take 0.20 s where the original took 3.63 s, and its README says straight away that "most of that gain came from avoiding Node startup" [@rust-anything]. Porting from JavaScript or Python gets you away from a runtime. Porting from good C doesn't.

## Every core at once

Olaf's C tool uses one core. Using more is where programs in C get risky, because two threads can touch the same memory at the same time: a [data race](#term-data-race). The compiler refuses ordinary Rust code that does that, so I could let the agent try. Its next pull request made fingerprints on all four cores while one thread wrote the index in the original order, and it was merged eight minutes after the first. Indexing went to 0.30× C's time, and the index stayed byte-identical [@olaf-rs-parallel; @olaf-rs-day].

::: vis OrderedWriter 2
caption: The cores finish in any order, and one writer puts the recordings back in the original one. That's why four cores give the same index as one. An illustration.
:::

You can use several cores in other languages too, and Olaf's own desktop version, written in Zig, already does [@olaf-rs-bench-2]. What Rust adds is a compiler that checks the agent's work on exactly the kind of mistake that tests often miss.

After that came four smaller changes that let the processor handle several values in one instruction. It's like adding up four separate pairs of numbers in one go instead of one after the other: every sum is still the same. Together they brought a single core to 0.72× C's time [@olaf-rs-bench].

## The rest of Olaf, in a day

<!-- own -->
Then I asked for everything else in Olaf: the desktop version, the browser version, the firmware for a small chip. Several agents worked on different parts at the same time.

Every part used the same trick as the first one: build the original, record what it does, and replay those recordings against the Rust version [@olaf-rs-parity]. By the end of the day 19 pull requests were merged, about thirteen hours after the first one was opened [@olaf-rs-day]. The agents never had to ask me what the program should do, because they could run the original and see.

The recordings only help if they'd catch a mistake, so the agent checked the tests as well. A [mutation test](#term-mutation-test) breaks the new code on purpose and checks that some test notices, which I wrote about in [my last post](/posts/brakes-were-the-accelerator/) [@olaf-rs-ci].

<!-- own -->
That's also the limit of this story. A port comes with its own answer key, and most work doesn't. For a new feature somebody still has to decide what right looks like before an agent can go this fast.

## Doing less work

<!-- own -->
Two days later I asked a simple question: "How can we make this faster while still being byte-identical?" That turned into a way of working I'd call [agent hillclimbing](#term-hillclimbing), after the search method of the same name: from where you stand, take a step, keep it if it's higher, and repeat. For an agent, a step is one change to the code.

Checks make that safe. The recorded cases show whether the output is still byte-identical, the mutation tests show whether the tests would notice if the new code broke, and the benchmark shows whether the change is worth keeping. My part was the direction, in one-line messages.

::: vis Experiments 5
caption: Every change gets the same two questions: is the output still the same, and is it worth keeping? Time is relative to the build before the change [@olaf-rs-experiments; @olaf-rs-pr25].
:::

The agent measured first. Finding the peaks took about half of the time, and the FFT about a third, so that's where it looked. The biggest gain came from skipping work nobody needs. To decide whether a point is a peak, for example, Olaf compared it with everything around it. Now it stops at the first neighbour that's louder, because one is enough to know the answer [@olaf-rs-pr23].

The two questions threw out good-looking ideas too. Processors have an instruction that multiplies and adds in one step, but it rounds the last digit differently, so it was out before anyone timed it. A build for newer processors only was faster, but it crashes on older ones. Putting two versions of the busiest loops in the program, and choosing one when it starts, gave about the same gain without that problem [@olaf-rs-experiments; @olaf-rs-pr25].

::: vis RatioBars 4
props: {"max": 1.5, "steps": 4, "groups": [{"rows": [{"label": "C, the original", "value": 1.0, "kind": "orig"}, {"label": "The Rust port", "value": 1.01, "kind": "rust", "at": 1}, {"label": "+ several values at once", "value": 0.72, "kind": "rust", "at": 2}, {"label": "+ skip work", "value": 0.56, "kind": "rust", "at": 3}, {"label": "+ four cores", "value": 0.16, "kind": "rust", "at": 4}]}]}
caption: The port itself only matched C. Every gain came from a change made after it, with the same bytes out each time. Time to index 12 minutes of audio, with C built the way Olaf builds it [@olaf-rs-first; @olaf-rs-bench; @olaf-rs-bench-2].
:::

Skipping work brought Olaf to 0.56× C's time on one core and 0.16× on four, and the two versions of the busiest loops came on top of that [@olaf-rs-bench-2; @olaf-rs-pr25].

You could do the same work in C. Rust made it safer to let an agent use every core, but most of these gains come from having checks that let it try one idea after another.

Against C with the same strong compiler settings, the current version takes 0.64× its time, where the first port took 1.22× [@olaf-rs-tuned]. So the port alone gained nothing, and in the fairest comparison it was slower. The work after it is what paid off.

## Twelve hours of music on a small chip

<!-- own -->
Then I asked the agent to find out what Olaf was made for, and whether we could make it better at that. Joren Six's paper is clear about it: Olaf is meant to run on microcontrollers such as the ESP32, with "at least 250 kB memory" [@olaf-joss]. The version of Olaf for that chip knows one recording of at most 17.5 minutes [@olaf-rs-embedded]. I wanted it to know a whole library.

The chip gives you two budgets. Storage holds the index, and the cheapest modules have 4 MB of it. Memory holds the songs Olaf is still considering while it listens. The firmware set aside 128 KiB for that. The final version needs 152 KiB, so the agent went looking in the firmware and found room for 192 KiB. That's the limit I use here [@olaf-rs-embedded]. There's no real board in this yet: the benchmark runs the chip's version of the program on a normal computer and measures what it would need. Speed isn't the problem, because by the agent's estimate a second of sound takes the chip about 0.03 seconds [@olaf-rs-embedded].

This time "the same bytes" couldn't be the rule, because the goal was a different answer. So the agent built a new check first: a library of up to 24 hours of audio, and 360 ten-second clips to recognise, some clean, others with simulated noise, speech or a small speaker in a room. The share it names correctly is the [recall](#term-recall). Another 192 clips are of music that isn't in the library, and naming one of those is a [false positive](#term-false-positive) [@olaf-rs-embedded]. You need both numbers, because a program that always guesses would look great on the first one.

### The problem: too many look-alikes

Then the agent gave Olaf's own settings more and more music.

::: vis LibraryGrows 1
caption: With Olaf's own settings for the chip, a bigger library means fewer clips recognised, and far more memory than the 192 KiB there is. Recall on 360 ten-second clips [@olaf-rs-embedded].
:::

Those settings make a fingerprint from two peaks instead of three, which leaves room for about a million different fingerprints [@olaf-rs-embedded]. For one song that's plenty. In 12 hours of music the same fingerprint turns up in many places, so every lookup returns dozens of places that only look right. Olaf has to follow all of them in memory, and the right one is hard to find among them. That's no fault of Olaf's: these settings were made for one recording, and I was giving them 12 hours.

So the agent went back to trying one change at a time, now on a 12-hour library. There was one difference: a step could lose recall if it made room for a better one [@olaf-rs-climb]. It took four moves.

### 1. Make more fingerprints, and better ones

If fingerprints look too much alike, put more in them. With three peaks there are billions of different ones, so look-alikes become rare. The agent also kept nearly twice as many fingerprints for every moment of music, which gives a clip more chances to match. Recall went up to 94%, but Olaf also named 8 of the 192 clips it couldn't know. Asking for five fingerprints that agree, instead of four, brought that down to 1, and recall to 93% [@olaf-rs-climb; @olaf-rs-experiments].

But it no longer fitted on the chip: it needed 5.9 MB of storage and 366 KiB of memory [@olaf-rs-climb].

### 2. Give some back to make it fit

So the next move gave up recall on purpose. Olaf now forgets a song after 4 seconds without a new matching fingerprint instead of 9, which saves memory. And the library stores only half of its fingerprints, which saves storage. Recall dropped to 85%, but the last false positive was gone and everything fitted: 3.1 MB and 109 KiB [@olaf-rs-climb].

### 3. Spend the space where it counts

Recall was back at 87%, after two small changes to the matching, when the agent tried the change that made the score worse. Small speakers and microphones lose much of the high pitches, so the agent threw away every peak above 3.5 kHz. On its own it was a loss: recall fell from 87% to 79%. But the index was half the size, and that space could hold twice as many fingerprints from the pitches that do come through. Recall went to 90%, in less storage than before [@olaf-rs-climb].

### 4. Take more fingerprints from the clip

Only the library takes up storage. The clip you're listening to doesn't, so Olaf can look at it more closely without making the index any bigger. Olaf looks at music in short slices, and the library keeps up to 40 fingerprints for each. If you make only the 40 clearest for the same slice of a noisy clip, noise has pushed some of the right ones off the list. If you make 90, more of the right ones are still on it. So the clip now gets up to 90 for each slice, and recall went to 92%. The price is memory, because more fingerprints find more songs to consider. Packing that list tighter brought it back to 152 KiB, inside the limit, and the index takes 2.9 MB, so there's about 1 MB of storage left for the program itself [@olaf-rs-climb].

::: vis Moves 4
caption: Move 1 recognises far more clips but doesn't fit the chip. Move 2 gives up recall to fit, and moves 3 and 4 win it back without going over. 12 hours of music, dashed lines are the chip's limits, false positives out of 192 clips [@olaf-rs-climb].
:::

None of the 14 settings the agent tried after that helped. The ones that found more clips did it by being less strict about what counts as a match, and that brought the false positives back. The rest lost recall, so it stopped there [@olaf-rs-experiments].

::: vis LibraryGrows 2
props: {"after": true}
numbers: 92
caption: After the climb, recall stays at 92% up to 12 hours of music, in memory the chip has. At 24 hours it needs more than the chip can give [@olaf-rs-embedded].
:::

A later, experimental version does fit 24 hours, in 2.42 MB of storage and 70 KiB of memory, by leaving out the fingerprints that many songs share. The price is recall: 85.8% of the clips, against 90% for the version above [@olaf-rs-experiments; @olaf-rs-embedded].

Settings tuned on 360 clips can end up fitting only those clips, so the agent also made a second set that it left alone while it chose these settings. On those, with 12 hours of music, Olaf now recognises 89.7%, with no false positives, where Olaf's own settings get 66.4%, with one false positive [@olaf-rs-embedded]. The next step is a real board with a real microphone.

## What you can use in your own project

If you want an agent to make your program faster or smaller, this is what I'd copy.

1. **Write down what right means before you start.** For the port that was a recording of the original. For a web API it could be a set of real requests with their responses. For the chip it was a benchmark that didn't exist yet, so building it was the first job.
2. **Change one thing at a time and measure it.** The four moves were made of smaller steps, each measured on its own, so the agent knew which one helped.
3. **Skip work before you speed it up.** In the second round, doing less gave more than every compiler setting the agent tried.
4. **Never measure one number alone.** An agent works towards the number you give it. Recall alone rewards guessing, so it needs false positives next to it, and the limits of the chip.
5. **Let a step lose if it makes room for a bigger win.** Throwing away the high pitches was a loss, until the space it freed went to something better.
6. **Keep some test data apart.** Later the agent tried a new way to choose which fingerprints to store. It gained 3 points on the clips it tuned on and lost 2 on the second set, so it was dropped [@olaf-rs-experiments]. Every decision like that makes the second set a bit less independent, so the next big change needs a new one.
7. **Compare the result with where it has to run.** The benchmark said the 12-hour library was a success. Only a look at the firmware showed that it needed more than the 128 KiB set aside there, and the agent had to find the rest [@olaf-rs-experiments; @olaf-rs-embedded].

## Who did what

<!-- own -->
I didn't write a line of the Rust. Claude Code wrote all of it, the tests and the benchmark scripts too. I chose the scope, asked why, and decided what had to stay true to the original.

The evidence that the port is right is the automated comparison with the original, not a review of every line. That's why the repository calls itself an experiment and not a replacement for Olaf. The algorithms are Joren Six's work, any bug in the port is mine, and olaf-rs is under the same AGPL licence as Olaf [@olaf-rs].

## Try it

<!-- own -->
The quickest way is in your browser, at [olaf.cashil.dev](https://olaf.cashil.dev), which runs the Rust port's browser module. You can watch it pick peaks and match a noisy clip, or play a song and let the Listen page follow it through your microphone, with the exact release, the experimental one, or both side by side [@olaf-demo].

<!-- own -->
There are two releases. olaf-rs 0.2.0 is the exact one: byte for byte the same output as the original, with the settings for a library on a chip as an option [@olaf-rs-release]. olaf-next 0.2.0-next.1 is the experimental one, with a different way of storing the index [@olaf-next-release]. That's the one that fits a whole day of music on the chip.
