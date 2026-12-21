---
title: Rust didn't make it faster by itself
summary: I had an agent port the audio fingerprinter from my bachelor thesis from C to Rust, then let it climb. A faithful port ran at C's speed. The gains came from what Rust made safe to change, and from a judge strict enough to let agents change it.
date: 2026-12-21
series: agentic
ai: W
draft: true
tags: [rust, porting, benchmarks, olaf]
---

<!-- own -->
In 2021 I spent my bachelor thesis trying to get a piece of software to recognise the songs in films. The software was Olaf, Joren Six's acoustic fingerprinting system: you give it a few seconds of audio and it tells you which recording they came from. It's small, written in C, and light enough to run on a microcontroller [@olaf; @olaf-joss].

On real movie clips, with music under dialogue and sound effects, Olaf's default setup got 1 song right and missed 133. After I tuned its parameters it got 5 right, 3 wrong, and still missed 126 [@thesis]. For movie music, that was the honest answer to my research question.

::: vis ThesisDots 2
step: The default setup found 1 of the 134 songs.
step: Tuned, it found 5, named 3 wrongly and still missed 126.
caption: In my 2021 thesis, Olaf found 1 of 134 songs in movie clips, and 5 after tuning. One dot per clip [@thesis].
:::

<!-- own -->
Five years later I came back to Olaf, and this post is what happened over the four days after that: an AI agent ported all of it to Rust, made it faster than the original without changing a single byte of its output, and then used the speed and space it won to make Olaf better at the job it was built for. Along the way I learned more about where speedups come from than about Rust.

## How a computer recognises a song

You don't need to know any audio processing to follow the rest, but it helps to know what Olaf does. The trick it uses is the one Shazam made famous [@wang-shazam]. It works in three steps [@olaf-joss].

First, it turns the sound into a picture of which pitches are loud at which moment, and keeps only the loudest points: the peaks. Background noise changes the quiet parts of that picture a lot, but the peaks of the music mostly survive.

Second, it combines a few nearby peaks into a fingerprint: their pitches and the time between them, packed into one number. One peak on its own says little, but a particular shape of three peaks is rare. A song gives thousands of these numbers, and Olaf stores them in an index, each with the song it came from and when.

Third, to recognise a clip, it makes fingerprints of the clip in the same way and looks each one up. Most lookups find something by chance, scattered all over the index. But if the clip came from a song in the index, many of its fingerprints point to the same song at the same offset, all agreeing that the clip starts, say, 12 seconds in. That agreement is the match [@olaf-joss].

::: vis Fingerprint 3
step: Keep only the loudest points: peaks in time and pitch.
step: Three nearby peaks make one fingerprint, stored with the song and the time.
step: The clip's fingerprints agree on one offset, so the clip is that song, 12 seconds in.
caption: How Olaf names a clip: peaks, then fingerprints, then one offset that many fingerprints agree on. An illustration with made-up peaks [@olaf-joss].
:::

Two words come back later. Recall is the share of clips a system names correctly. A false alarm is a clip of music that isn't in the index, named as something that is. A system that wants more recall can accept weaker agreement, but then it starts naming songs it never heard.

## Why Rust, and why this rule

<!-- own -->
Rust has become a bit of a hype in the AI world, and I kept running into impressive numbers from people who had an agent port their code to it. Then I found Rust Anything, a tool that "records what a program does, replays the same inputs against Rust and shows you where the two differ" [@rust-anything]. C is on its list of verified languages, so I wanted to see what would happen if I pointed it at code I knew well. It was my first experiment with Rust Anything, and with Rust at all.

<!-- own -->
I asked Claude Code, Anthropic's coding agent, to catch my old fork up with Olaf's main branch, port it to Rust and give me a clear before and after. Upstream had grown a lot since my thesis: on top of the C core there's now a desktop CLI in Zig, a browser build, ESP32 firmware and more. We started with the C core and its small command line tool, `olaf_c`, which is also the part my thesis used.

The one rule was that the port had to print exactly the same bytes as the C version. That's stricter than "gives the same answers", and it's what makes the comparison honest: if both programs do exactly the same work, any difference in time is the language and the code, not a changed algorithm. It also means an index built by one can be read by the other [@olaf-rs].

The agent recorded the C tool with Rust Anything on 63 cases: every command, argument errors, missing and empty files, Unicode paths, streaming from stdin. Every Rust build had to replay them with the same output and exit codes. On top of that, the benchmark script refuses to time anything until both tools print identical fingerprints and query results on the full test audio [@olaf-rs].

I give every speed in this post as time relative to the original: 0.5× takes half as long. The first straight port passed the replay, but it wasn't byte-identical, and it took 1.46× C's time. The agent had used a Rust FFT crate, the maths that makes the picture of pitches, and its last bits differed from Olaf's own FFT, PFFFT. So it ported PFFFT exactly. The output became identical, at 1.3× C's time. Tuning the hot loops brought it to 0.99×, within 1% of C [@olaf-rs].

## "I thought Rust usually promised gains"

<!-- own -->
About half an hour after I'd asked, the first pull request was up: the same output as C, at the same speed. I asked why it wasn't faster: "I thought Rust usually promised gains, and I often see impressive numbers online."

The answer is the first finding of this experiment. Rust's own homepage makes two promises: it's "blazingly fast and memory-efficient", and its type system and ownership model "guarantee memory-safety and thread-safety" [@rust-lang]. Fast here means as fast as C, not faster than C. The same instructions in the same order take the same time in either language, and the rule I'd set, same bytes out, even forbids the compiler from reordering the floating point maths.

The impressive numbers online mostly come from somewhere else. Rust Anything's own showcase has the Rust Prettier take 0.20 s where the original took 3.63 s, and its README says straight away that "most of that gain came from avoiding Node startup" [@rust-anything]. Porting from JavaScript or Python gets you away from a runtime. Porting from good C doesn't.

## What Rust did make cheap

The second promise is the one that paid off. Olaf's C tool runs on one thread, because sharing work between threads in C is where the nasty bugs live. In Rust the compiler refuses a data race, so the agent's next step was to fingerprint files on all cores while one thread writes the index in the original order. That cut indexing on four cores to 0.30× C's time, and the index stayed byte-identical [@olaf-rs-parallel].

After that came four smaller changes, measured one by one, that let the processor handle several values in one instruction. Two of them only give the same bytes as C for normal numbers, so frames with a NaN or a negative zero fall back to the original code. Together they brought one core to 0.64× C's time [@olaf-rs].

::: vis RatioBars 3
props: {"max": 1.5, "steps": 3, "groups": [{"rows": [{"label": "C, olaf_c", "value": 1.0, "note": "340 ms", "kind": "orig"}, {"label": "Rust, straight port", "value": 1.46, "note": "bytes differ", "kind": "was"}, {"label": "Rust, FFT ported exactly", "value": 1.3, "kind": "was", "at": 1}, {"label": "Rust, hot loops tuned", "value": 0.99, "note": "338 ms", "kind": "rust", "at": 1}, {"label": "Rust, loops restructured", "value": 0.64, "note": "217 ms", "kind": "rust", "at": 2}, {"label": "Rust, 4 threads", "value": 0.18, "note": "61 ms", "kind": "rust", "at": 3}]}]}
step: A faithful port lands at C's speed, after the FFT is ported exactly.
step: Restructured loops bring one core to 0.64× C's time.
step: Four threads take it to 0.18× C's time.
caption: Rust matched C until the port started changing things C made hard. Time to fingerprint 12 minutes of audio, relative to C, shorter is faster [@olaf-rs].
:::

<p class="pull">A faithful port ran at C's speed. The gains came from the changes the port made easier [@olaf-rs].</p>

## Then the rest of Olaf

<!-- own -->
At this point I had the part of Olaf that I knew, and a question: could the port replace all of it, including on the ESP32 microcontrollers Olaf was built for? So I asked for one-to-one parity with the original, with several agents working on different parts at the same time.

The agent split it into eight phases, and every one used the same trick as the first port: build the original, record what it does, and replay those recordings against the Rust build in CI. The ESP32 firmware runs in Espressif's emulator and prints the same serial output as the desktop build. The browser module only matched C bit for bit after the agent reproduced Zig's own sort, because it orders ties differently from Rust's. Upstream's own Zig test suite runs against the Rust CLI: 66 of its 68 tests pass, and the other two skip, as they do for upstream's own build on Linux [@olaf-rs-parity].

Every pull request also runs mutation tests on the lines it changes, which I wrote about in [my last post](/posts/brakes-were-the-accelerator/): the tool breaks the new code on purpose and checks that some test notices. On pull requests this big they kept timing out, so they now run on 12 machines at once and reuse earlier results [@olaf-rs-ci].

With every phase merged, the agent benchmarked the whole thing against the original on one machine, comparing the outputs before every timing. Two results were bad, and neither was Rust's fault. The desktop CLI took 1.21× upstream's time, because the Rust build compiled its audio decoder, FFmpeg, with a different C compiler than upstream does. The browser module took 1.89× C's time, because one of the new loops was slow in a browser without vector instructions. Same compiler, and the old loop in the browser, and both were back at the original's time [@olaf-rs-bench].

::: vis RatioBars 2
props: {"max": 2.0, "steps": 2, "groups": [{"title": "Desktop CLI: decode and index 16 tracks, 1 thread", "rows": [{"label": "Zig, upstream", "value": 1.0, "note": "1.21 s", "kind": "orig"}, {"label": "Rust, FFmpeg built by gcc", "value": 1.21, "note": "1.46 s", "kind": "was"}, {"label": "Rust, FFmpeg by Zig's clang", "value": 0.97, "note": "1.17 s", "kind": "rust", "at": 1}]}, {"title": "Browser module: match 12 min of audio in Node", "rows": [{"label": "C, olaf.wasm", "value": 1.0, "note": "405 ms", "kind": "orig"}, {"label": "Rust, new max filter", "value": 1.89, "note": "766 ms", "kind": "was"}, {"label": "Rust, ordered max filter", "value": 1.1, "note": "445 ms", "kind": "rust", "at": 2}]}]}
step: Same compiler for FFmpeg as upstream: the CLI goes from 1.21× to 0.97× upstream's time.
step: The old max filter on WebAssembly: the browser module goes from 1.89× to 1.10×.
caption: The two big gaps were a C compiler and a missing vector unit, not Rust. Median wall time against the original, outputs identical in every build [@olaf-rs-bench].
:::

<!-- own -->
That was the end of day one, about thirteen hours after I'd asked, and 19 pull requests in.

## Letting it climb

<!-- own -->
Two days later I asked a simple question: "How can we make this faster while still being byte-identical?" That turned into a way of working I'd call agent hillclimbing, after the search method of the same name: from where you stand, take a step, keep it if it's higher, and repeat.

For an agent, a step is one change to the code. It profiles, tries a change, measures it, and keeps it or throws it away. What makes that safe is the judge, and here the judge had three parts: the byte-identical case suites decide whether a change is allowed at all, the mutation tests decide whether the tests would notice it breaking, and the benchmark decides whether it's worth keeping. My part was the direction, in one-line messages, some sent right before I went back to sleep, and the calls that only I could make.

The first round found peak picking at about half the time and the FFT at about a third. Most of the gain came from doing less: no copies of columns, a scan that stops at the first larger value, cached lookups, and no memory allocated per FFT. The engine went from 4.30 to 3.11 billion instructions for the same output. Gabor, a slower and more robust way of fingerprinting in Olaf and the one place Rust still lost to C, went from 1.04 to 1.07× C's time to 0.75 to 0.83× [@olaf-rs-pr23; @olaf-rs-bench-2].

The second round went after compiler tricks, and most of them were measured and dropped. Profile-guided optimisation and BOLT each took the time to 0.98× and needed a two-stage build. Building for newer CPUs only took it to 0.93×, but the program wouldn't start on older ones. So the agent compiled the two hottest loops twice, once for newer CPUs, and picks the right copy when the program starts. Halving the engine's size would have needed the nightly Rust compiler, and that was my call: I chose to stay on stable [@olaf-rs-pr25; @olaf-rs-experiments].

::: vis RatioBars 1
props: {"max": 1.5, "steps": 1, "groups": [{"title": "Engine: fingerprint 12 min of audio", "rows": [{"label": "C, olaf_c", "value": 1.0, "note": "392 ms", "kind": "orig"}, {"label": "Rust, day one", "value": 0.68, "kind": "was"}, {"label": "Rust, less work", "value": 0.54, "note": "211 ms", "kind": "rust", "at": 1}, {"label": "Rust, newer CPUs' loops", "value": 0.5, "kind": "rust", "at": 1}]}, {"title": "Gabor: index with gabor-pair", "rows": [{"label": "C", "value": 1.0, "note": "1.15 s", "kind": "orig"}, {"label": "Rust, day one", "value": 1.07, "kind": "was"}, {"label": "Rust, after the climb", "value": 0.75, "note": "868 ms", "kind": "rust", "at": 1}]}, {"title": "Browser module: match 12 min of audio live", "rows": [{"label": "C, olaf.wasm", "value": 1.0, "note": "509 ms", "kind": "orig"}, {"label": "Rust, day one", "value": 1.1, "kind": "was"}, {"label": "Rust, after the climb", "value": 0.91, "note": "464 ms", "kind": "rust", "at": 1}]}]}
caption: Removing work did most of it, and the copy of two loops for newer CPUs did the rest, with the same bytes out. Time on one core relative to the original [@olaf-rs-bench; @olaf-rs-bench-2; @olaf-rs-experiments].
:::

The judge earned its keep too. Before the first round could merge, the mutation tests showed that nothing tested peak picking directly: the case suites only checked it through the whole pipeline. The agent added a test against a plain copy of C's algorithm, and removed a few lines no test could tell apart from a broken version, because nothing ever read what they wrote [@olaf-rs-pr23].

## Back to what Olaf was for

<!-- own -->
For the last climb I asked the agent to find Olaf's original purpose and see whether the speed and size gains could serve it better. The paper is clear about it: Olaf is meant to run on microcontrollers such as the ESP32, with "at least 250 kB memory" [@olaf-joss]. Upstream's ESP32 build holds one recording, at most 17.5 minutes long [@olaf-rs-embedded].

A speed goal has an obvious judge. This one needed a new one first. The agent built a benchmark: a library of 12 recordings padded to between 10 minutes and 24 hours, 360 ten-second clips that should match, played clean, with noise, under speech and through a small speaker in a room, and 192 clips of music that isn't in the library, which must not match. A change counted only if recall went up with no false alarms and the result still fit the chip [@olaf-rs-embedded].

The first thing it showed is why one recording was the limit. Upstream's ESP32 settings make fingerprints from pairs of peaks, which give about 20 useful bits each. That's plenty for one song. In a big library every lookup drowns in look-alikes: recall falls from 92% to 58% at 24 hours, and the matcher needs more memory than any ESP32 has. Fingerprints from three peaks, as Olaf's desktop mode uses, give about 34 bits, and recall stays flat [@olaf-rs-experiments].

::: vis PairsVsLibrary 2
numbers: 92.2
step: Upstream's pairs lose recall as the library grows, and need ever more memory.
step: The port's library settings stay at 92.2% up to 12 hours, in a fraction of the memory.
caption: Fingerprints from three peaks keep finding clips as the library grows, where pairs drown in look-alikes. Recall on 360 noisy 10-second clips, and the memory the matcher needs [@olaf-rs-embedded].
:::

To hold many recordings at all, the port got a packed index of 3 to 4.5 bytes per fingerprint instead of 8, which for one recording returns exactly what upstream's index does. Then the agent climbed the settings one at a time on the 12-hour library [@olaf-rs-embedded; @olaf-rs-experiments].

::: vis HillClimb 4
step: Triplets, then more fingerprints: false alarms, until at least 5 must agree.
step: Two trades: some recall for less memory, then for less flash.
step: Peaks only up to 3.5 kHz halve the index, and the freed flash buys recall back.
step: Denser queries reach 92.2%, and a leaner table brings the memory back down.
numbers: 72.5, 92.2
caption: Recall climbed from 72.5% to 92.2%, and each dip bought fewer false alarms, less memory or less flash. The benchmark itself was fixed once, between the sixth and seventh rows [@olaf-rs-experiments].
:::

Two moves surprised me. Cutting every peak above 3.5 kHz lost 7 points on its own, but it halved the index, and spending that space on twice as many fingerprints in the band that small speakers and microphones share won more than it cost. And the clip from the microphone doesn't have to be fingerprinted like the library: a dense query against a lean index got most of what a dense index would [@olaf-rs-experiments].

Then the climb hit a wall. From the final settings the agent measured 14 more changes. The ones that found more clips all did it by trusting weaker evidence, fewer agreeing fingerprints or coarser ones, and that let unknown music through: accepting a match on 4 agreeing fingerprints instead of 5 bought 0.3 points and 3 false alarms. The rest lost recall. That's the false alarm from the start of this post, and the climb stopped there [@olaf-rs-experiments].

The end result: a 12-hour library fits in the 4 MB of flash on cheap ESP32 modules. It finds 92% of the noisy clips where upstream's settings find 73%, needs 152 KiB of memory instead of 733, and names none of the unknown clips. On a second set of clips that no setting was chosen with, it finds 89.7% and upstream's settings 66.4% [@olaf-rs-embedded].

Everything about it is opt-in, and with the default settings every output still matches C byte for byte. Going further meant changing the index format, so that lives in a separate experimental release, not in the exact one. There, leaving out the fingerprints that many recordings share fits a whole day of music on a 4 MB board: 2.42 MB of flash and 70 KiB of memory, finding 85.8% of the clips. None of this has run on a real board yet: the memory is measured on the desktop build and the microphone is simulated [@olaf-rs-experiments].

## Who did what

<!-- own -->
I didn't write a line of the Rust. Claude Code wrote all of it, the tests and the benchmark scripts too. My part was choosing the scope, asking why, and making the calls that changed what "true to the original" meant: keep LMDB, Olaf's database, in C so index files stay compatible, decode audio with the same FFmpeg source and compiler as upstream, stay on stable Rust, and keep anything that changes the output out of the exact release.

The evidence that the port is right is the automated comparison with the original, not a review of every line. That's the kind of evidence Rust Anything is built for, and it's also why the repository calls itself an experiment and not a replacement for Olaf. Any bug in it is a bug in the port, not in Olaf [@olaf-rs].

<!-- own -->
Olaf is Joren Six's work, and so are the algorithms in the port. Olaf is under the AGPL, and a translation of AGPL code is a derivative work, so olaf-rs is under the AGPL too, with the original copyright in every file.

## What this says beyond Olaf

<!-- own -->
A faithful Rust port of well-optimised C runs at C's speed, and that's what the language promises. If you're tempted by the numbers online, ask what the original was paying for, a runtime or a slow startup, because good C pays for neither.

The gains came after the port, and none of them came from the language alone. They came from changes that Rust made safe enough to try, threads the compiler checks, and from removing work. Compiler tricks were the last few percent, and most of them cost something I wasn't willing to pay.

The bigger lesson is about the judge. An agent climbs whatever you measure, quickly and without getting bored, so the measure has to say everything you care about. Here that meant byte-identical recordings, mutation tests, false alarms next to recall, and clips no setting was tuned on. When the measure missed something, the climb found the gap: one idea gained 3 points on the tuning clips and lost 2 on the others, and the 12-hour library passed the benchmark but didn't fit the firmware's memory until someone compared the two [@olaf-rs-experiments]. Most of my work was deciding what counted as better.

<!-- own -->
And my movie clips? With the default settings the output is byte-identical, so the port finds exactly the same songs the C version did in 2021: one out of 134, five after tuning, only sooner. The library settings find far more of the clips in the new benchmark, but those are songs with noise, not songs under dialogue. Whether they'd find the music in films is the question I'd ask next, and this time I'd build the judge first.
