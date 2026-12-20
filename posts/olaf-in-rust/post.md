---
title: Rust didn't make it faster by itself
summary: I had an agent port the audio fingerprinter from my bachelor thesis from C to Rust in a day, then let it hillclimb. A faithful port ran at C's speed, and every speedup came from what Rust made safe to change.
date: 2026-12-20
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
Five years later I came back to Olaf for a different reason. Rust has become a bit of a hype in the AI world, and I kept running into impressive numbers from people who had an agent port their code to it. Then I found rust-anything, a tool that "records what a program does, replays the same inputs against Rust and shows you where the two differ" [@rust-anything]. C is on its list of verified languages, so I wanted to see what would happen if I pointed it at code I knew well. It was my first experiment with rust-anything, and with Rust at all.

## The rule: same bytes out

<!-- own -->
I asked Claude Code, Anthropic's coding agent, to catch my old fork up with Olaf's main branch, port it to Rust and give me a clear before and after. Upstream had grown a lot since my thesis: on top of the C core there's now a desktop CLI in Zig, a browser build, ESP32 firmware and more. We started with the C core and its small command line tool, `olaf_c`, which is also the part my thesis used.

The one rule was that the port had to print exactly the same bytes as the C version. That's stricter than "gives the same answers", and it's what makes the comparison honest: if both programs do exactly the same work, any difference in time is the language and the code, not a changed algorithm. It also means an index built by one can be read by the other [@olaf-rs].

The agent recorded the C tool with rust-anything on 63 cases: every command, argument errors, missing and empty files, unicode paths, streaming from stdin. Every Rust build had to replay them with the same output and exit codes. On top of that, the benchmark script refuses to time anything until both tools print identical fingerprints and query results on the full test audio [@olaf-rs].

I give every speed in this post as time relative to the original: 0.5× takes half as long. The first straight port passed the replay, but it wasn't byte-identical, and it took 1.46× C's time. The agent had used a Rust FFT crate, and its last bits differed from Olaf's FFT, PFFFT. So it ported PFFFT exactly, down to the layout of its SSE vector lanes. The output became identical, at 1.3× C's time. Tuning the hot loops brought it to 0.99×, within 1% of C [@olaf-rs].

## "I thought Rust usually promised gains"

<!-- own -->
About half an hour after I'd asked, the first pull request was up: the same output as C, at the same speed. The binary was twice as big. I asked why it wasn't faster: "I thought Rust usually promised gains, and I often see impressive numbers online."

The answer is the main finding of this whole experiment. Rust's own homepage makes two promises: it's "blazingly fast and memory-efficient", and its type system and ownership model "guarantee memory-safety and thread-safety" [@rust-lang]. Fast here means as fast as C, not faster than C. Olaf's hot path is a hand-vectorised FFT and a peak filter, and the same instructions in the same order take the same time in either language. The rule I'd set, same bytes out, even forbids the compiler from reordering the floating point maths.

The impressive numbers online mostly come from somewhere else. rust-anything's own showcase has the Rust Prettier take 0.20 s where the original took 3.63 s, and its README says straight away that "most of that gain came from avoiding Node startup" [@rust-anything]. Porting from JavaScript or Python gets you away from a runtime. Porting from good C doesn't.

The binary was bigger for a duller reason: Rust links its standard library into every program, about 260 KiB, mostly for printing panic backtraces, while the C tool borrows the system's shared C library [@olaf-rs].

## What Rust did make cheap

The second promise is the one that paid off. Olaf's C tool runs on one thread, because sharing work between threads in C is where the nasty bugs live. In Rust the compiler refuses a data race, so the agent's next step was to fingerprint files on all cores while one thread writes the index in the original order. That cut indexing on four cores to 0.30× C's time, and the index stayed byte-identical [@olaf-rs-parallel].

After that came four smaller changes, measured one by one: a branch-free peak mask, a vectorised max filter for each of the two frequency bands, and a power spectrum loop the compiler can vectorise. Two of them only give the same bytes as C for normal numbers, so frames with a NaN or a negative zero fall back to the original code. Together they brought one core to 0.64× C's time. Then `print` and `query` got the same parallel treatment [@olaf-rs].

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
At this point I had the part of Olaf that I knew, and a question: could the port replace all of it, including on the ESP32 microcontrollers Olaf was built for? So I asked for one-to-one parity with the original, and later for the phases to run in parallel, so several agents worked on them at the same time.

The agent split it into eight phases, and every one used the same trick as the first port: build the original, record what it does, and replay those recordings against the Rust build in CI [@olaf-rs-parity]. A few of the checks were more interesting than I expected:

1. The ESP32-C3 firmware runs in Espressif's emulator and prints the same serial output as the desktop build. The classic ESP32 and the Wi-Fi microphone can't run in the emulator, so they're still waiting for a test on a real board [@olaf-rs-parity].
2. The browser module only matched C bit for bit after the agent reproduced Zig's own `qsort`, because it orders tied results differently from Rust's sort [@olaf-rs-parity].
3. The terminal browser of upstream's CLI crashes in a folder with about a thousand entries. The port lists them, which is the one difference on purpose [@olaf-rs-parity].
4. Upstream's own Zig test suite runs against the Rust CLI in CI: 66 of its 68 tests pass, and the other two skip, as they do for upstream's own build on Linux [@olaf-rs-parity].

Checking that much got expensive. Every pull request runs mutation tests on the lines it changes, which I wrote about in [my last post](/posts/brakes-were-the-accelerator/), and on pull requests this big they kept timing out. The fix was to split them over 12 runners and reuse earlier results, so only mutants that were missed or timed out run again [@olaf-rs-ci].

## The full benchmark

With every phase merged, the agent ran a full benchmark of the end result against the original: the C engine, upstream's Zig desktop CLI and the C browser module, on the same machine, with the outputs compared before every timing [@olaf-rs-bench].

In this run, the Rust engine takes 0.68× C's time to fingerprint on one core, and indexes in 0.21× C's time on four. That lead holds from 12 minutes of audio up to 4 hours. The desktop CLI spends most of its time decoding audio in FFmpeg, so it gains less: about upstream's time on one thread, and 0.54× on four. The Gabor presets, a slower and more robust way of fingerprinting in Olaf, take 1.04 to 1.07× C's time [@olaf-rs-bench].

The first run of that benchmark had two bad results, and neither was Rust's fault. The desktop CLI took 1.21× upstream's time on one thread, because the Rust build compiled FFmpeg with gcc while upstream compiles it with Zig's clang. I asked for whatever was most true to the original, so it now uses Zig's compiler too. The browser module took 1.89× C's time, because WebAssembly without SIMD made one of the new max filter tables slow, so on that target it uses the ordered version instead [@olaf-rs-bench].

::: vis RatioBars 2
props: {"max": 2.0, "steps": 2, "groups": [{"title": "Desktop CLI: decode and index 16 tracks, 1 thread", "rows": [{"label": "Zig, upstream", "value": 1.0, "note": "1.21 s", "kind": "orig"}, {"label": "Rust, FFmpeg built by gcc", "value": 1.21, "note": "1.46 s", "kind": "was"}, {"label": "Rust, FFmpeg by Zig's clang", "value": 0.97, "note": "1.17 s", "kind": "rust", "at": 1}]}, {"title": "Browser module: match 12 min of audio in Node", "rows": [{"label": "C, olaf.wasm", "value": 1.0, "note": "405 ms", "kind": "orig"}, {"label": "Rust, new max filter", "value": 1.89, "note": "766 ms", "kind": "was"}, {"label": "Rust, ordered max filter", "value": 1.1, "note": "445 ms", "kind": "rust", "at": 2}]}]}
step: Same compiler for FFmpeg as upstream: the CLI goes from 1.21× to 0.97× upstream's time.
step: The old max filter on WebAssembly: the browser module goes from 1.89× to 1.10×.
caption: The two big gaps were a C compiler and a missing SIMD unit, not Rust. Median wall time against the original, outputs identical in every build [@olaf-rs-bench].
:::

The price was size. The engine binary was 2.7× bigger than C's and the browser module 2.5×, while memory use stayed about the same [@olaf-rs-bench].

## Two days later: letting it climb

<!-- own -->
Two days later I asked a simple question: "How can we make this faster while still being byte-identical?" That turned into a way of working I'd call agent hillclimbing. I set the direction in one-line messages, some of them sent just before I went back to sleep, and threads of agents ran in parallel. Each one profiled, tried a change, measured it, and kept it or dropped it. The byte-identical case suites decided whether a change was allowed at all, and the benchmark decided whether it was worth keeping.

The first round profiled the engine and found peak picking at about half the time and the FFT at about a third. Peak picking now compares eight frequency bins at once, the max filter skips work whose result can't change, and the FFT's input window slides forward without copying samples: 28% fewer instructions for the same output. Gabor, the one place Rust had lost to C, allocated memory on every inverse FFT and had two multiply loops the compiler couldn't vectorise. Fixing those took it from 1.04 to 1.07× C's time to 0.75 to 0.83× [@olaf-rs-pr23; @olaf-rs-bench-2].

::: vis RatioBars 1
props: {"max": 1.5, "steps": 1, "groups": [{"title": "Engine: fingerprint 12 min of audio", "rows": [{"label": "C, olaf_c", "value": 1.0, "note": "392 ms", "kind": "orig"}, {"label": "Rust, day one", "value": 0.68, "kind": "was"}, {"label": "Rust, after the climb", "value": 0.54, "note": "211 ms", "kind": "rust", "at": 1}]}, {"title": "Gabor: index with gabor-pair", "rows": [{"label": "C", "value": 1.0, "note": "1.15 s", "kind": "orig"}, {"label": "Rust, day one", "value": 1.07, "kind": "was"}, {"label": "Rust, after the climb", "value": 0.75, "note": "868 ms", "kind": "rust", "at": 1}]}, {"title": "Browser module: match 12 min of audio live", "rows": [{"label": "C, olaf.wasm", "value": 1.0, "note": "509 ms", "kind": "orig"}, {"label": "Rust, day one", "value": 1.1, "kind": "was"}, {"label": "Rust, after the climb", "value": 0.91, "note": "464 ms", "kind": "rust", "at": 1}]}]}
step: After the climb, the engine, Gabor and the browser module all beat the original.
caption: The second round made Rust faster than the original everywhere it was slower, with the same bytes out. Time on one core relative to the original [@olaf-rs-bench; @olaf-rs-bench-2].
:::

The next round went after build tricks: profile-guided optimisation, BOLT, building for newer CPUs only, and a smaller standard library. Most of them were measured and dropped. PGO and BOLT each saved about 2%, not worth a two-stage build. Building for newer CPUs saved 7%, but the binary wouldn't run on older ones, so the agent compiled the two hottest loops twice and picks the AVX2 copy at run time instead, for about 8%. wasm-opt shrank the browser module from 152 to 116 KB. Halving the engine binary would have needed nightly Rust, and that was my call to make: I chose to stay on stable [@olaf-rs-pr25].

The guard caught something too. Before the first round could merge, the mutation tests in CI showed that nothing tested peak picking directly: the case suites only checked it through the whole pipeline. The agent added a test that runs the peak picker against a plain bin-by-bin copy of C's algorithm, and removed a few lines no test could tell apart from a broken version, because nothing ever read what they wrote [@olaf-rs-pr23].

## Back to what Olaf was for

<!-- own -->
For the last climb I asked the agent to find Olaf's original purpose and see whether the speed and size gains could serve it better. The paper is clear about it: Olaf is meant to run on microcontrollers such as the ESP32, with "at least 250 kB memory" [@olaf-joss]. Upstream's embedded build compiles one recording into the firmware, at most 17.5 minutes long, at 8 bytes per fingerprint [@olaf-rs-embedded].

The agent built a benchmark first: a library padded to 10 minutes up to 24 hours with altered copies of the recordings, 360 noisy ten-second clips that should match and 192 that shouldn't. Then it climbed one setting at a time on the 12-hour library, keeping a change only when recall went up with no false alarms and within the ESP32's memory. One step looked great at 92.8% recall until it started naming 1.6% of the wrong clips, so the next step traded a little recall back to get to zero [@olaf-rs-embedded].

::: vis HillClimb 5
step: Triplets instead of pairs: more recall, a sixth of the memory.
step: More fingerprints per frame: best recall, but false alarms.
step: At least 5 matching fingerprints: no more false alarms.
step: Keep candidates for 4 seconds instead of 9: back under the RAM budget.
step: Store fewer fingerprints per frame, so 12 hours fit in 4 MB of flash.
caption: Climbing one setting at a time on a 12-hour library, a step stayed only with no false alarms and within the ESP32's memory. The climb ran before a fix to the benchmark, so its numbers differ a little from the final results [@olaf-rs-embedded].
:::

With the packed index at 3 to 4.5 bytes per fingerprint, a 12-hour library fits in the 4 MB flash of the cheapest ESP32 modules. It finds 85% of the noisy clips where upstream's settings find 73%, uses 109 KiB of memory instead of 733 KiB, and names none of the wrong clips. Everything about it is opt-in, and with the default settings every output still matches C byte for byte. None of it has run on a real board yet: the memory is measured on the desktop build and the microphone is simulated [@olaf-rs-embedded].

## Who did what

<!-- own -->
I didn't write a line of the Rust. Claude Code wrote all of it, the tests and the benchmark scripts too. The port itself took one day: I asked at half past ten in the morning, and I tagged the first release ten minutes before midnight, after 19 pull requests. The climb two days later added three more. My part was choosing the scope, asking why, and making the calls that changed what "true to the original" meant: keep LMDB, Olaf's database, in C so index files stay compatible, decode audio with the same FFmpeg source as upstream, build it with the same compiler, and stay on stable Rust.

The evidence that the port is right is the automated comparison with the original, not a review of every line. That's the kind of evidence rust-anything is built for, and it's also why the repository calls itself an experiment and not a replacement for Olaf. Any bug in it is a bug in the port, not in Olaf [@olaf-rs].

<!-- own -->
Olaf is Joren Six's work, and so are the algorithms in the port: the spectral front end, the peak extraction, the fingerprints, the matching and the index layout. I wanted a more permissive licence at first, but Olaf is under the AGPL, and a translation of AGPL code is a derivative work, so olaf-rs is under the AGPL too, with the original copyright in every file. The parts it borrows from (PFFFT, C Algorithms, LMDB and Gaborator) keep their notices.

## Same answers, different speed

<!-- own -->
With the default settings the output is byte-identical, so the Rust port would find exactly the same songs in my movie clips as the C version did in 2021. One out of 134 by default, five after tuning. It would just find them faster.

<!-- own -->
That's the result I'd point other people to. A faithful Rust port of well-optimised C runs at C's speed, and that's what the language promises. The speedup came after the port, from changes Rust made safe enough to try: threads that the compiler checks, and loops rewritten for the vector units, with the original recordings there to say whether the bytes still match. The climb showed the same thing twice over: every gain came from changing the code, never from the language alone, and the recordings are what made it safe to let agents change it while I slept. So if you're tempted by the numbers online, ask first what you'd change once you're in Rust, and what will tell you the bytes still match, because that's where the gain is.
