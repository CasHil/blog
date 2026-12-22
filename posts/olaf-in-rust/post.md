---
title: Rust didn't make it faster by itself
summary: An AI agent ported Olaf, an audio fingerprinter, from C to Rust, and it ran at C's speed. The gains came after that, from removing work and using every core, with a judge strict enough to let an agent change the code.
date: 2026-12-20
series: agentic
ai: W
figure: race
tags: [rust, porting, benchmarks, olaf]
---

<!-- own -->
I asked an AI agent to port a C program I know well to Rust. About half an hour later the first version was up. It printed exactly the same bytes as the original, and it took the same time to do it. I'd expected it to be faster.

<!-- own -->
Two days later it took about half of C's time on one core, still without a single byte of difference, and none of that came from the port itself. This post is about where it did come from, and about what let me leave an agent alone with code I hadn't read.

The program is Olaf, Joren Six's acoustic fingerprinting system: you give it a few seconds of audio and it tells you which recording they came from. It's small, written in C, and light enough to run on a microcontroller [@olaf; @olaf-joss]. I'd worked with it at university, so I knew roughly what it does and where it struggles.

## How a computer recognises a song

The trick Olaf uses is the one Shazam made famous [@wang-shazam]. It works in three steps [@olaf-joss].

First, it turns the sound into a picture of which pitches are loud at which moment, and keeps only the loudest points: the [peaks](#term-peak). Noise drowns the quiet parts of that picture, but the peaks mostly survive.

Second, it combines a few nearby peaks into a [fingerprint](#term-fingerprint): their pitches and the time between them, packed into one number. A song gives thousands of these numbers, and Olaf stores them in an [index](#term-index), each with the song it came from and when.

Third, to recognise a clip, it makes fingerprints of the clip in the same way and looks each one up. Most lookups find something by chance, scattered all over the index. But if the clip came from a song in the index, many of its fingerprints point to the same song at the same offset, all agreeing that the clip starts, say, 12 seconds in. That agreement is the match [@olaf-joss].

::: vis Fingerprint 3
step: Keep only the loudest points: peaks in time and pitch.
step: Three nearby peaks make one fingerprint, stored with the song and the time.
step: The clip's fingerprints agree on one offset, so the clip is that song, 12 seconds in.
caption: How Olaf names a clip: peaks, then fingerprints, then one offset that many fingerprints agree on. An illustration with made-up peaks [@olaf-joss].
:::

Two words come back later. [Recall](#term-recall) is the share of clips a system names correctly. A [false positive](#term-false-positive) is a clip of music that isn't in the index, named as something that is. A system that wants more recall can accept weaker agreement, but then it starts naming songs it never heard.

## Why Rust, and why this rule

<!-- own -->
I kept running into impressive numbers from people who had an agent port their code to Rust. Then I found Rust Anything, a tool that "records what a program does, replays the same inputs against Rust and shows you where the two differ" [@rust-anything]. C is on its list of verified languages, so I pointed it at code I knew well. It was my first experiment with Rust Anything, and with Rust at all.

<!-- own -->
I asked Claude Code, Anthropic's coding agent, to catch my old fork up with Olaf's main branch, port it to Rust and give me a clear before and after. We started with the C core and its small command line tool, `olaf_c`, the part I knew best.

The one rule was that the port had to print exactly the same bytes as the C version. That's stricter than "gives the same answers", and it's what makes the comparison honest: if both programs do exactly the same work, any difference in time is the language and the code, not a changed algorithm. It also means an index built by one can be read by the other [@olaf-rs].

The agent recorded the C tool with Rust Anything on 63 cases: every command, argument errors, missing and empty files, Unicode paths, streaming from stdin. Every Rust build had to replay them with the same output and exit codes. On top of that, the benchmark script refuses to time anything until both tools print identical fingerprints and query results on the full test audio [@olaf-rs].

I give every speed in this post as time relative to the original: 0.5× takes half as long. The first straight port passed the replay, but it wasn't [byte-identical](#term-byte-identical), and it took 1.46× C's time. The agent had used a Rust [FFT](#term-fft) crate, the maths that makes the picture of pitches, and its last bits differed from Olaf's own FFT, PFFFT. So it ported PFFFT exactly. The output became identical, at 1.3× C's time. Tuning the hot loops brought it to 0.99× [@olaf-rs; @olaf-rs-first].

## "I thought Rust usually promised gains"

<!-- own -->
So the first pull request had the same output as C, at the same speed. I asked why it wasn't faster: "I thought Rust usually promised gains, and I often see impressive numbers online."

Rust's own homepage makes two promises: it's "blazingly fast and memory-efficient", and its type system and ownership model "guarantee memory-safety and thread-safety" [@rust-lang]. Fast here means as fast as C, not faster than C. The same instructions in the same order take the same time in either language, and the rule I'd set, same bytes out, even forbids the compiler from reordering the floating point maths.

The impressive numbers online mostly come from somewhere else. Rust Anything's own showcase has the Rust Prettier take 0.20 s where the original took 3.63 s, and its README says straight away that "most of that gain came from avoiding Node startup" [@rust-anything]. Porting from JavaScript or Python gets you away from a runtime. Porting from good C doesn't.

## What Rust did make cheap

The second promise is the one that paid off first. Olaf's C tool runs on one thread. In Rust the compiler refuses a [data race](#term-data-race), so the agent's next step was to fingerprint files on all cores while one thread writes the index in the original order. That pull request was merged eight minutes after the first one. It cut indexing on four cores to 0.30× C's time, and the index stayed byte-identical [@olaf-rs-parallel; @olaf-rs-day].

You can do this in other languages too, and Olaf already does: its desktop CLI, written in Zig, indexes on several threads. Against that one, both on four threads, the port ends up at 0.52× the original's time instead of the 0.16× it reaches against the C tool [@olaf-rs-bench-2]. What Rust changed is how little it took to trust an agent with threads.

After that came four smaller changes, measured one by one, that let the processor handle several values in one instruction. Two of them only give the same bytes as C for normal numbers, so frames with a NaN or a negative zero fall back to the original code. Together they brought one core to 0.64× C's time [@olaf-rs].

::: vis RatioBars 3
props: {"max": 1.5, "steps": 3, "groups": [{"rows": [{"label": "C, olaf_c", "value": 1.0, "note": "340 ms", "kind": "orig"}, {"label": "Rust, straight port", "value": 1.46, "note": "bytes differ", "kind": "was"}, {"label": "Rust, FFT ported exactly", "value": 1.3, "kind": "was", "at": 1}, {"label": "Rust, hot loops tuned", "value": 0.99, "note": "338 ms", "kind": "rust", "at": 1}, {"label": "Rust, loops restructured", "value": 0.64, "note": "217 ms", "kind": "rust", "at": 2}, {"label": "Rust, 4 threads", "value": 0.18, "note": "61 ms", "kind": "rust", "at": 3}]}]}
step: A faithful port lands at C's speed, after the FFT is ported exactly.
step: Restructured loops bring one core to 0.64× C's time.
step: Four threads take it to 0.18× C's time.
caption: The port itself only matched C. The gains came from the two changes after it. Time to fingerprint 12 minutes of audio, relative to C, shorter is faster [@olaf-rs].
:::

<p class="pull">A faithful port ran at C's speed. The gains came from the changes after it [@olaf-rs].</p>

## The rest of Olaf, in a day

<!-- own -->
Upstream had grown a lot since I last used it: on top of the C core there's now a desktop CLI in Zig, a browser build, ESP32 firmware and more. I asked for one-to-one parity with all of it, with several agents working on different parts at the same time.

It became eight phases, and every one used the same trick as the first port: build the original, record what it does, and replay those recordings against the Rust build in CI. The ESP32 firmware runs in Espressif's emulator and prints the same serial output as the desktop build. The browser module only matched C bit for bit after the agent reproduced Zig's own sort, because it orders ties differently from Rust's. Upstream's own Zig test suite runs against the Rust CLI: 66 of its 68 tests pass, and the other two skip, as they do for upstream's own build on Linux [@olaf-rs-parity].

From the seventh pull request on, every one also ran [mutation tests](#term-mutation-test) on the lines it changed, which I wrote about in [my last post](/posts/brakes-were-the-accelerator/): the tool breaks the new code on purpose and checks that some test notices. They needed 12 machines at once to keep up with pull requests this big, and have since moved to a weekly run [@olaf-rs-ci; @olaf-rs-weekly].

With every phase merged, the agent benchmarked the whole thing against the original on one machine, comparing the outputs before every timing. Two results were bad, and neither was Rust's fault. The desktop CLI was slow because its audio decoder, FFmpeg, was compiled with a different C compiler than upstream uses. With the same compiler it matched the original. The browser module was slow because one of the new loops needs vector instructions that the module doesn't have. The old loop closed most of that gap, but at 1.10× it was still behind C [@olaf-rs-bench].

::: vis RatioBars 2
props: {"max": 2.0, "steps": 2, "groups": [{"title": "Desktop CLI: decode and index 16 tracks, 1 thread", "rows": [{"label": "Zig, upstream", "value": 1.0, "note": "1.21 s", "kind": "orig"}, {"label": "Rust, FFmpeg built by gcc", "value": 1.21, "note": "1.46 s", "kind": "was"}, {"label": "Rust, FFmpeg by Zig's clang", "value": 0.97, "note": "1.17 s", "kind": "rust", "at": 1}]}, {"title": "Browser module: match 12 min of audio in Node", "rows": [{"label": "C, olaf.wasm", "value": 1.0, "note": "405 ms", "kind": "orig"}, {"label": "Rust, new max filter", "value": 1.89, "note": "766 ms", "kind": "was"}, {"label": "Rust, ordered max filter", "value": 1.1, "note": "445 ms", "kind": "rust", "at": 2}]}]}
step: Same compiler for FFmpeg as upstream: the CLI goes from 1.21× to 0.97× upstream's time.
step: The old max filter on WebAssembly: the browser module goes from 1.89× to 1.10×.
caption: The two big gaps were a C compiler and a missing vector unit, not Rust. Median wall time against the original, outputs identical in every build [@olaf-rs-bench].
:::

That was the end of day one: 19 pull requests merged, about thirteen hours after I'd asked [@olaf-rs-day].

Typing speed doesn't explain that day. The agents never had to ask me what the program should do, because the original answers that question for any input you give it. The parts hardly touched each other, so the browser module, the [Gabor](#term-gabor) backend and the desktop CLI were all open at the same time [@olaf-rs-day]. And nothing waited for me to read tens of thousands of lines, because the recordings had already compared them with the original.

<!-- own -->
That's also the limit of the story. A port comes with its own answer key, and most work doesn't. For a new feature somebody still has to decide what right looks like before an agent can go this fast.

## Letting it climb

<!-- own -->
Two days later I asked a simple question: "How can we make this faster while still being byte-identical?" That turned into a way of working I'd call [agent hillclimbing](#term-hillclimbing), after the search method of the same name: from where you stand, take a step, keep it if it's higher, and repeat. For an agent, a step is one change to the code.

What makes that safe is the [judge](#term-judge), and here the judge had three parts: the byte-identical case suites decide whether a change is allowed at all, the mutation tests decide whether the tests would notice it breaking, and the benchmark decides whether it's worth keeping. My part was the direction, in one-line messages, some sent right before I went back to sleep.

The first round found peak picking at about half the time and the FFT at about a third. Most of the gain came from doing less: no copies of columns, a scan that stops at the first larger value, cached lookups, and no memory allocated per FFT. The engine went from 4.30 to 3.11 billion instructions for the same output. Gabor, a slower and more robust way of fingerprinting in Olaf and the one place Rust still lost to C, went from slightly behind C (1.04× to 1.07×) to well ahead of it (0.75× to 0.83×) [@olaf-rs-pr23; @olaf-rs-bench-2].

Nothing on that list needs Rust. You could do the same work in C, so these gains belong to the judge that let an agent try one idea after another, and not to the language.

The second round went after compiler tricks, and most of them were measured and dropped. Profile-guided optimisation and BOLT each took the time to 0.98× and needed a two-stage build. Building for newer CPUs only took it to 0.93×, but the program wouldn't start on older ones. So the agent compiled the two hottest loops twice, once for newer CPUs, and picks the right copy when the program starts. Halving the engine's size would have needed the nightly Rust compiler, and I chose to stay on stable. So size is the price that's left: the Rust engine is 619 KiB where C's is 230 [@olaf-rs-pr25; @olaf-rs-experiments; @olaf-rs-bench-2].

::: vis RatioBars 1
props: {"max": 1.5, "steps": 1, "groups": [{"title": "Engine: fingerprint 12 min of audio", "rows": [{"label": "C, olaf_c", "value": 1.0, "note": "392 ms", "kind": "orig"}, {"label": "Rust, day one", "value": 0.68, "kind": "was"}, {"label": "Rust, less work", "value": 0.54, "note": "211 ms", "kind": "rust", "at": 1}, {"label": "Rust, newer CPUs' loops", "value": 0.5, "kind": "rust", "at": 1}]}, {"title": "Gabor: index with gabor-pair", "rows": [{"label": "C", "value": 1.0, "note": "1.15 s", "kind": "orig"}, {"label": "Rust, day one", "value": 1.07, "kind": "was"}, {"label": "Rust, after the climb", "value": 0.75, "note": "868 ms", "kind": "rust", "at": 1}]}, {"title": "Browser module: match 12 min of audio live", "rows": [{"label": "C, olaf.wasm", "value": 1.0, "note": "509 ms", "kind": "orig"}, {"label": "Rust, day one", "value": 1.1, "kind": "was"}, {"label": "Rust, after the climb", "value": 0.91, "note": "464 ms", "kind": "rust", "at": 1}]}]}
numbers: 0.64, 0.92
caption: Removing work did most of it, with the same bytes out. Time on one core relative to the original. Day one's 0.68× comes from a later, fuller benchmark than the 0.64× above, and 0.50× is worked out: 0.54× with the 8% the newer CPUs' loops save [@olaf-rs-bench; @olaf-rs-bench-2; @olaf-rs-experiments].
:::

The judge had gaps of its own. Before the first round could merge, the mutation tests showed that nothing tested peak picking directly: the case suites only checked it through the whole pipeline. The agent added a test against a plain copy of C's algorithm, and removed a few lines no test could tell apart from a broken version, because nothing ever read what they wrote [@olaf-rs-pr23].

## Back to what Olaf was for

<!-- own -->
For the last climb I asked the agent to find Olaf's original purpose and see whether the speed and size gains could serve it better. The paper is clear about it: Olaf is meant to run on microcontrollers such as the ESP32, with "at least 250 kB memory" [@olaf-joss]. Upstream's ESP32 build holds one recording, at most 17.5 minutes long [@olaf-rs-embedded].

A speed goal has an obvious judge. This one needed a new one first. The agent built a benchmark: a library of 12 recordings padded to between 10 minutes and 24 hours, 360 ten-second clips that should match, played clean, with noise, under speech and through a small speaker in a room, and 192 clips of music that isn't in the library, which must not match. A change counted only if recall went up with no false alarms and the result still fit the chip [@olaf-rs-embedded].

The first thing it showed is why one recording was the limit: upstream's ESP32 settings make fingerprints from pairs of peaks, which give about 20 useful bits each. In a big library every lookup drowns in look-alikes: recall falls from 92% to 58% at 24 hours, and the matcher needs more memory than any ESP32 has. Fingerprints from three peaks, as Olaf's desktop mode uses, give about 34 bits, and recall is still 90% at 24 hours, with one false alarm [@olaf-rs-embedded; @olaf-rs-experiments].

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

Two moves surprised me. Cutting every peak above 3.5 kHz lost 7 points on its own, but it halved the index, and spending that space on twice as many fingerprints in the band that small speakers and microphones share won more than it cost. And the clip from the microphone can be fingerprinted more densely than the library, which costs no flash at all [@olaf-rs-experiments].

Then the climb hit a wall. Of 14 more changes, the ones that found more clips all did it by trusting weaker evidence, and that let unknown music through: accepting a match on 4 agreeing fingerprints instead of 5 bought 0.3 points and 3 false alarms. The rest lost recall, so the climb stopped there [@olaf-rs-experiments].

The end result: a 12-hour library fits in the 4 MB of flash on cheap ESP32 modules. It finds 92% of the noisy clips where upstream's settings find 73%, needs 152 KiB of memory instead of 733, and names none of the unknown clips. On a second set of clips that no setting was chosen with, it finds 89.7% and upstream's settings 66.4% [@olaf-rs-embedded].

All of this is opt-in, so the default output still matches C byte for byte. Going further meant changing the index format, and that lives in a separate experimental release. There, leaving out the fingerprints that many recordings share fits a whole day of music on a 4 MB board: 2.42 MB of flash and 70 KiB of memory, finding 85.8% of the clips. None of this has run on a real board yet: the memory is measured on the desktop build and the microphone is simulated [@olaf-rs-experiments].

## Who did what

<!-- own -->
I didn't write a line of the Rust. Claude Code wrote all of it, the tests and the benchmark scripts too. I chose the scope, asked why, and made the calls about what "true to the original" meant: keep LMDB, Olaf's database, in C so index files stay compatible, decode audio with the same FFmpeg source and compiler as upstream, stay on stable Rust, and keep anything that changes the output out of the exact release.

The evidence that the port is right is the automated comparison with the original, not a review of every line. That's why the repository calls itself an experiment and not a replacement for Olaf. The algorithms are Joren Six's work, any bug in the port is the port's own, and olaf-rs is under the same AGPL licence as Olaf [@olaf-rs].

## What this says beyond Olaf

Indexing the same 12 minutes of audio took the straight port 1.01× C's time. The current release takes 0.56× on one core and 0.16× on four [@olaf-rs-first; @olaf-rs-bench-2]. If you're tempted by the numbers online, ask what the original was paying for, a runtime or a slow startup, because good C pays for neither.

The bigger lesson is about the judge. An agent climbs whatever you measure, so the measure has to say everything you care about. Here that meant byte-identical recordings, mutation tests, false alarms next to recall, and clips no setting was tuned on. When the measure missed something, the climb found the gap: one idea gained 3 points on the tuning clips and lost 2 on the others, and the 12-hour library passed the benchmark but turned out not to fit the memory the firmware had set aside [@olaf-rs-experiments]. Most of my work was deciding what counted as better.

## Try it

<!-- own -->
The quickest way is in your browser, at [olaf.cashil.dev](https://olaf.cashil.dev), which runs the Rust port's browser module. You can watch it pick peaks and match a noisy clip, or play a song and let the Listen page follow it through your microphone, with the exact release, the experimental one, or both side by side [@olaf-demo].

<!-- own -->
There are two releases. olaf-rs 0.2.0 is the exact one: the whole port, byte for byte the same output as the original, with the speed climb and the opt-in ESP32 library settings [@olaf-rs-release]. olaf-next 0.2.0-next.1 is the experimental one, with the changed index format that fits a day of music on a 4 MB board [@olaf-next-release]. Neither has run on a real ESP32 yet, so that's my next step: a board, a microphone, and a judge that measures what it hears in a real room.
