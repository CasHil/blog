---
title: Rust didn't make it faster by itself
summary: An AI agent ported Olaf, a program that recognises music, from C to Rust, and it was no faster. What came after that made it faster than C, and let it pick one tune out of 12 hours of music.
date: 2026-12-20
series: agentic
ai: W
figure: race
tags: [rust, porting, benchmarks, olaf]
read: "1bbb7438ce"
---

There's music in this clip, under noise that's as loud as the music. Do you know the tune?

::: vis NoisyClip 0
caption: Ten seconds of music with noise added, played to Olaf's version for a small chip, before and after this project. Both times it had 12 hours of music to search [@olaf-clip].
:::

It's the Dance of the Sugar Plum Fairy, from Tchaikovsky's ballet The Nutcracker [@olaf-clip]. If you got it, you did better than a program called Olaf did before this project. It listened to all ten seconds and had no answer [@olaf-clip].

Now it does, after 3.6 seconds, and all it has to go on is a list of numbers small enough for a chip with 4 MB of storage. That chip version was made to know one recording, and here, still on a normal computer, it picks the right one out of 12 hours of music [@olaf-clip]. I wasn't even trying to do that at first. I wanted to see what Rust would do.

<!-- own -->
I kept reading about people who had an AI agent port their code to Rust and got something much faster. So I tried it on a program I knew: Joren Six wrote Olaf in C [@olaf], and I wrote my bachelor's thesis on it. In every case we recorded, the agent's port gave the same answer as the original, down to the last byte. It also took the same time.

<!-- own -->
But to compare those answers, the agent had built a set of checks, so now it could try one idea after another and see straight away which ones were any good. That made Olaf faster than it was in C. Then the agent built a second set, which counts how many clips Olaf gets right, and that's how it came to recognise the clip you played. The strangest step on the way there made it worse: Olaf went from 87% of the clips right to 79%, and the change stayed [@olaf-rs-climb].

## Hearing a tune in noise

Look at the picture of the clip again. Time runs from left to right, pitch goes up, and the brighter a spot, the louder that pitch is at that moment. The noise is a haze over everything, but the notes still poke out of it as bright lines.

Olaf uses that, with the trick that Shazam made famous [@wang-shazam]. It ignores the haze and keeps only the loudest points, the [peaks](#term-peak). A quiet detail drowns in noise, but a peak mostly survives. Then it takes a few peaks that are close together and packs their pitches, and the time between them, into one number: a [fingerprint](#term-fingerprint) [@olaf-joss]. The yellow circles in the clip are peaks from fingerprints that matched the recording.

A song gives thousands of those numbers, and Olaf keeps them all in an [index](#term-index), each with its song and the moment it came from. When you play it a clip, it looks up every fingerprint in there. Most of them turn up somewhere by chance, all over the place. But if the song is in there, a lot of them agree: this is the Sugar Plum Fairy, and you're 14 seconds in [@olaf-joss; @olaf-clip].

::: vis Fingerprint 3
buttons: each stage builds on the one before
step: Keep only the loudest points: peaks in time and pitch.
step: Three nearby peaks make one fingerprint, stored with the song and the time.
step: The clip's fingerprints agree on one offset, so the clip is that song, 12 seconds in.
caption: How Olaf names a clip: peaks, then fingerprints, then one moment in the song that many fingerprints agree on. Olaf normally uses three peaks for a fingerprint, and its version for a chip uses two. An illustration with made-up peaks [@olaf-joss].
:::

## The same bytes, or it doesn't count

<!-- own -->
For the port I used Claude Code, Anthropic's coding agent, together with Rust Anything, a tool that "records what a program does, replays the same inputs against Rust and shows you where the two differ" [@rust-anything]. It was my first experiment with Rust, so I wanted one rule that a computer could check: the port has to print exactly the same bytes as the C version.

It's a strict rule, but it's easy to be fast if your answer may be a little bit different. So the agent first recorded what the C program does in 63 cases, from ordinary commands to missing and empty files, and every version in Rust had to replay all of them. The benchmark doesn't time anything until both programs agree on all of the test audio [@olaf-rs].

::: vis SameBytes 3
caption: The original is the answer key. A Rust version that prints a single different byte is rejected before anyone looks at its speed. An illustration with made-up bytes.
:::

It caught something straight away. To find the pitches in a sound you need a fast Fourier transform, or [FFT](#term-fft), and the agent had picked an existing Rust library for it. But its last digits were different from the ones in C, so the output wasn't [byte-identical](#term-byte-identical). The agent ported Olaf's own FFT instead, digit for digit. Now every byte was right, and the program was slower than C. After some tuning of the code that runs most often, the two took the same time [@olaf-rs].

## As fast as C is what you get

From here on I compare every time with the original in C, so 0.5× takes half as long. That first port took 1.01× C's time [@olaf-rs-first]. And that was against C the way Olaf builds it, with modest compiler settings. Give C the same strong settings as Rust and C is quicker, and the port takes 1.14× its time [@olaf-rs-tuned].

<!-- own -->
So I asked the agent where my big gain was, the one everybody else seemed to get.

The language calls itself "blazingly fast" on its homepage [@rust-lang], and it is, but so is C. A port that does the same work line by line takes about the same time. The big numbers come from leaving something else behind: Rust Anything shows off a version of Prettier, a code formatter, that takes 0.20 s instead of 3.63 s, and says right there that "most of that gain came from avoiding Node startup" [@rust-anything]. Olaf was already in C, so there was nothing like that to leave behind.

But the rule was still there, and it works for more than a port. If a change alters a byte, it's out. If it doesn't, you only have to ask whether it's faster, and whether that's worth the extra code.

## Then it could try anything

The first idea was to use every core of the processor. In C that's risky, because two threads can write to the same memory at the same time: a [data race](#term-data-race), a mistake that can stay hidden for a long time. Rust's compiler refuses ordinary code that does it, so here the language did help: I could let the agent try. Four cores now make fingerprints while one thread writes them down in the original order. It was merged eight minutes after the port, at 0.30× C's time, and the index was still the same to the last byte [@olaf-rs-parallel; @olaf-rs-day].

::: vis OrderedWriter 2
caption: The cores finish in any order, and one writer puts the recordings back in the original one. That's why four cores give the same index as one. An illustration.
:::

After that came a few changes that let one core handle several numbers in one instruction, like adding up four sums at once instead of one after the other [@olaf-rs-bench].

The other parts of Olaf went the same way, by the same trick: build the original, record it, replay it. By the end of that day 19 pull requests were merged, among them the desktop version, the browser version and the firmware for the chip [@olaf-rs-day; @olaf-rs-parity]. The agents never had to ask what the program should do, because they could run the original and see.

<!-- own -->
Two days later I asked: "How can we make this faster while still being byte-identical?" The agent measured first, and then went looking for work that nobody needs. To decide whether a point is a peak, for example, Olaf compared it with everything around it. But if one neighbour is louder, you already know it isn't one, so now it stops there [@olaf-rs-pr23].

This is [agent hillclimbing](#term-hillclimbing): take a step, keep it if you're higher than before, and go again.

::: vis Experiments 5
caption: Every change gets the same two questions: is the output still the same, and is it worth keeping? Here the time is relative to the build before the change, and not to C [@olaf-rs-experiments; @olaf-rs-pr25].
:::

The steps that failed show best why you want the checks. Processors have an instruction that multiplies and adds in one go, which sounds like free speed. It rounds the last digit differently, so it was out before anyone had timed it. Another version was faster, but it crashed on older processors. Now the program holds two versions of its busiest loops and picks one when it starts [@olaf-rs-experiments; @olaf-rs-pr25].

Skipping work brought Olaf to 0.56× C's time on one core, and 0.16× on four, where C only uses one [@olaf-rs-bench-2]. The two versions of the loops aren't in those numbers: they came later, and take 0.92× the time of the build before them [@olaf-rs-pr25].

<!-- own -->
Later rounds found more of the same. I had the agent port the core of Olaf to Blood too, a new language that calls itself "stupidly fast" [@blood]. After tuning, it was faster than the Rust version, partly because its FFT no longer copied numbers back and forth. With the same change in Rust, the two were equally fast [@olaf-blood]. With everything together, Olaf now takes 0.45× C's time on one core [@olaf-rs-tuned].

::: vis RatioBars 4
props: {"max": 1.5, "steps": 4, "groups": [{"rows": [{"label": "C, the original", "value": 1.0, "kind": "orig"}, {"label": "The Rust port", "value": 1.01, "kind": "rust", "at": 1}, {"label": "+ several values at once", "value": 0.72, "kind": "rust", "at": 2}, {"label": "+ skip work", "value": 0.56, "kind": "rust", "at": 3}, {"label": "+ faster loops", "value": 0.45, "kind": "rust", "at": 4}]}]}
caption: The port itself only matched C. Every gain came from a change made after it, with the same bytes out each time. Time to index 12 minutes of audio on one core, with C built the way Olaf builds it [@olaf-rs-first; @olaf-rs-bench; @olaf-rs-bench-2; @olaf-rs-tuned].
:::

You could make every one of these changes in C too. And against C with the same strong settings, the version we have now takes 0.51× its time, where the port took 1.14× [@olaf-rs-tuned].

The last round went to a slower mode of Olaf, which can also recognise music that was sped up or slowed down [@olaf-v4]. With the same settings for both, Rust and C were tied there [@olaf-rs-tuned-before]. Then the agent noticed that it worked out pitches nothing ever read. Leaving those out, with a few smaller changes, brought it to 0.49× C's time or less, still with the same bytes [@olaf-rs-gabor; @olaf-rs-tuned].

## Twelve hours of music on a 4 MB chip

<!-- own -->
Speed was never what made Olaf special, though. Joren Six made it for tiny computers such as the ESP32, a chip with "at least 250 kB memory" [@olaf-joss]. Olaf's version for that chip knows one recording, of at most 17.5 minutes [@olaf-rs-embedded]. I asked the agent whether it could know a whole music collection.

A chip like that gives you two budgets. The index has to fit in storage, and the cheapest modules have 4 MB. The songs Olaf is still considering while it listens have to fit in memory, and the agent found room for 192 KiB in the firmware [@olaf-rs-embedded].

I haven't run this on a real board yet. The numbers below come from a normal computer that ran the chip's version and measured what it would need. The chip's own program has only run in an emulator, with an index of 16 recordings, and gave the same answers there [@olaf-rs-esp32].

"The same bytes" was no use any more, because now I wanted a different answer. So before it changed anything, the agent built a new check: 360 clips of ten seconds, some clean, others with noise, speech or the sound of a small speaker in a room added to them. How many of those Olaf gets right is its [recall](#term-recall). Then there are 192 clips of music it doesn't have, and naming one of those is a [false positive](#term-false-positive) [@olaf-rs-embedded]. You need those too, or a program can guess whenever it isn't sure and lose nothing by it.

And then it kept adding music: 12 real recordings first, and after that faster, slower and backwards copies of them, up to 24 hours [@olaf-rs-embedded].

::: vis LibraryGrows 1
caption: With Olaf's own settings for the chip, a bigger library means fewer clips recognised, and far more memory than the 192 KiB there is. Recall on 360 ten-second clips [@olaf-rs-embedded].
:::

With one song, these settings are fine. They make a fingerprint from two peaks, which gives about a million different ones [@olaf-rs-embedded]. But 12 hours of music has so many fingerprints that the same one turns up in dozens of places, and Olaf has to remember all of those while it listens. The right song gets buried under songs that only look like it.

## The change that made it worse

So the agent started with better fingerprints. With three peaks instead of two there are billions of them, and look-alikes become rare. It also kept nearly twice as many for every second of music. Recall went from 73% to 93%, and that would have been the end of the story if it had fitted. It needed 5.9 MB of storage and 366 KiB of memory, far more than the chip has [@olaf-rs-climb].

So the next step was to give some of that back. Olaf now forgets a song after 4 seconds without a match instead of 9, and stores only half of the fingerprints. It fitted with room to spare, but recall was down to 85% [@olaf-rs-climb].

Two small changes later it was at 87%, and the agent tried something odd. A small speaker loses most of the high pitches anyway, so it threw away every peak above 3.5 kHz. That cost 8 points: Olaf now got only 79% of the clips right [@olaf-rs-climb].

In the rounds for speed, that would have been the end of it. But the index was only half as big now. The agent filled the space with twice as many fingerprints from the lower pitches, the ones that do make it through a small speaker, and recall went to 90% in less storage than before [@olaf-rs-climb]. Strict hillclimbing would have thrown that first step away.

The last step was free, at least in storage. Only the music in the index has to be stored, and the clip you're listening to doesn't. So Olaf can take many more fingerprints from the clip, and some of the right ones that the noise had pushed off the list are back on it. That took recall to 92%, and after some packing the memory still fitted, with 152 KiB [@olaf-rs-climb].

::: vis Moves 4
numbers: 79 90
caption: Move 1 recognises far more clips but doesn't fit the chip. Move 2 gives up recall to fit, and moves 3 and 4 win it back without going over. Move 3 dipped to 79% on its way to 90%. 12 hours of music, dashed lines are the chip's limits, false positives out of 192 clips [@olaf-rs-climb].
:::

Clips like the one at the top, with noise as loud as the music, went from 60% to 93% [@olaf-rs-embedded]. The agent tried 14 more settings, and none of them helped, so it stopped there [@olaf-rs-experiments].

If you tune on the same 360 clips for long enough, you get a program that's good at 360 clips. So the agent kept a second set apart, and chose none of these settings with it. On those clips Olaf's own settings get 66.4% right, and the new ones 89.7% [@olaf-rs-embedded].

::: vis LibraryGrows 2
props: {"after": true}
numbers: 92
caption: With the new settings, recall stays at 92% up to 12 hours of music, in memory the chip has. At 24 hours it needs more than the chip can give [@olaf-rs-embedded].
:::

After that the chip's version went through the same rounds as the one for a computer: change something, compare the bytes, count the work. With one recording to look for, a second of sound took the ESP32 11 million instructions, and now it takes 3.2 million for the same answer [@olaf-rs-esp32]. How long that takes is something only a real board can tell.

## For your own project

<!-- own -->
Claude Code wrote all of the Rust. My part was deciding what had to stay true and what counted as better, and that works for any program you want to make faster or smaller.

1. **The check comes first.** For the port, that was a recording of the original. For a web API it could be a set of real requests with their responses. For the chip it didn't exist yet, so that was the first job.
2. **One number is never enough.** An agent works towards the number you give it. If that's only recall, a wrong guess costs nothing, so I'd put false positives next to it.
3. **A change may lose if it makes room for a bigger win.** If every step has to be better than the last one, you never find out what the space was good for.
4. **Some test data stays apart.** In a later experiment, a new way to choose fingerprints gained 3 points on the clips it was tuned on, and lost 2 on the set that was kept apart [@olaf-rs-experiments]. Without that second set it would have looked like a win.

A port is the easy case, because the original already has all the answers. For a new feature somebody still has to decide what right looks like, and no agent can record that for you.

## Try it on your own music

<!-- own -->
Olaf runs in your browser at [olaf.cashil.dev](https://olaf.cashil.dev). You can play it a song through your microphone and watch it pick out the peaks [@olaf-demo].

The code is on GitHub as [olaf-rs](https://github.com/CasHil/olaf-rs), under the same AGPL licence as Olaf. Version 0.2.0 gives the same bytes as the original, and has the settings for a big library as an option [@olaf-rs-release]. The faster FFT, the work on the slower mode and the lighter version for the chip came after it: they're in the code, but not in a release yet [@olaf-rs-tuned; @olaf-rs-esp32]. There's also an experimental version that fits 24 hours of music on the chip, for a few points of recall [@olaf-next-release; @olaf-rs-experiments]. The repository calls itself an experiment, because what shows that the port is right is the comparison with the original, and not a review of every line [@olaf-rs]. The algorithms are Joren Six's work, and any bug in the port is mine.
