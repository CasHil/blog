---
title: Rust didn't make it faster by itself
summary: I had an agent port the audio fingerprinter from my bachelor thesis from C to Rust in one day. A faithful port ran at C's speed, and the speedup came from what Rust made safe to change.
date: 2026-12-18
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

The first straight port passed the replay, but it wasn't byte-identical, and it was 1.46× slower than C. The agent had used a Rust FFT crate, and its last bits differed from Olaf's FFT, PFFFT. So it ported PFFFT exactly, down to the layout of its SSE vector lanes. The output became identical, at 1.3× slower. Tuning the hot loops brought it to within 1% of C [@olaf-rs].

## "I thought Rust usually promised gains"

<!-- own -->
About half an hour after I'd asked, the first pull request was up: the same output as C, at the same speed. The binary was twice as big. I asked why it wasn't faster: "I thought Rust usually promised gains, and I often see impressive numbers online."

The answer is the main finding of this whole experiment. Rust's own homepage makes two promises: it's "blazingly fast and memory-efficient", and its type system and ownership model "guarantee memory-safety and thread-safety" [@rust-lang]. Fast here means as fast as C, not faster than C. Olaf's hot path is a hand-vectorised FFT and a peak filter, and the same instructions in the same order take the same time in either language. The rule I'd set, same bytes out, even forbids the compiler from reordering the floating point maths.

The impressive numbers online mostly come from somewhere else. rust-anything's own showcase has Prettier running 18× faster in Rust, and its README says straight away that "most of that gain came from avoiding Node startup" [@rust-anything]. Porting from JavaScript or Python gets you away from a runtime. Porting from good C doesn't.

The binary was bigger for a duller reason: Rust links its standard library into every program, about 260 KiB, mostly for printing panic backtraces, while the C tool borrows the system's shared C library [@olaf-rs].

## What Rust did make cheap

The second promise is the one that paid off. Olaf's C tool runs on one thread, because sharing work between threads in C is where the nasty bugs live. In Rust the compiler refuses a data race, so the agent's next step was to fingerprint files on all cores while one thread writes the index in the original order. That made indexing 3.4× faster than C on four cores, and the index stayed byte-identical [@olaf-rs].

After that came four smaller changes, measured one by one: a branch-free peak mask, a vectorised max filter for each of the two frequency bands, and a power spectrum loop the compiler can vectorise. Two of them only give the same bytes as C for normal numbers, so frames with a NaN or a negative zero fall back to the original code. Together they made one core about a third faster than C. Then `print` and `query` got the same parallel treatment [@olaf-rs].

::: vis RatioBars 3
props: {"max": 1.5, "steps": 3, "groups": [{"rows": [{"label": "C, olaf_c", "value": 1.0, "note": "340 ms", "kind": "orig"}, {"label": "Rust, straight port", "value": 1.46, "note": "bytes differ", "kind": "was"}, {"label": "Rust, FFT ported exactly", "value": 1.3, "kind": "was", "at": 1}, {"label": "Rust, hot loops tuned", "value": 0.99, "note": "338 ms", "kind": "rust", "at": 1}, {"label": "Rust, loops restructured", "value": 0.64, "note": "217 ms", "kind": "rust", "at": 2}, {"label": "Rust, 4 threads", "value": 0.18, "note": "61 ms", "kind": "rust", "at": 3}]}]}
step: A faithful port lands at C's speed, after the FFT is ported exactly.
step: Restructured loops make one core a third faster than C.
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

On one core, the Rust engine takes 0.68× C's time to fingerprint, and on four cores it indexes 4.8× faster. That lead holds from 12 minutes of audio up to 4 hours. The desktop CLI spends most of its time decoding audio in FFmpeg, so it gains less: 0.98× upstream's time on one thread and 1.8× faster on four. The Gabor presets, a slower and more robust way of fingerprinting in Olaf, are 4 to 7% slower in Rust [@olaf-rs-bench].

The first run of that benchmark had two bad results, and neither was Rust's fault. The desktop CLI was 18% slower on one thread, because the Rust build compiled FFmpeg with gcc while upstream compiles it with Zig's clang. I asked for whatever was most true to the original, so it now uses Zig's compiler too. The browser module was 1.9× slower, because WebAssembly without SIMD made one of the new max filter tables slow, so on that target it uses the ordered version instead [@olaf-rs-bench].

::: vis RatioBars 2
props: {"max": 2.0, "steps": 2, "groups": [{"title": "Desktop CLI: decode and index 16 tracks, 1 thread", "rows": [{"label": "Zig, upstream", "value": 1.0, "note": "1.21 s", "kind": "orig"}, {"label": "Rust, FFmpeg built by gcc", "value": 1.21, "note": "1.46 s", "kind": "was"}, {"label": "Rust, FFmpeg by Zig's clang", "value": 0.97, "note": "1.17 s", "kind": "rust", "at": 1}]}, {"title": "Browser module: match 12 min of audio in Node", "rows": [{"label": "C, olaf.wasm", "value": 1.0, "note": "405 ms", "kind": "orig"}, {"label": "Rust, new max filter", "value": 1.89, "note": "766 ms", "kind": "was"}, {"label": "Rust, ordered max filter", "value": 1.1, "note": "445 ms", "kind": "rust", "at": 2}]}]}
step: Same compiler for FFmpeg as upstream: the CLI goes from 1.21× to 0.97× upstream's time.
step: The old max filter on WebAssembly: the browser module goes from 1.89× to 1.10×.
caption: The two big gaps were a C compiler and a missing SIMD unit, not Rust. Median wall time against the original, outputs identical in every build [@olaf-rs-bench].
:::

The price is size. The engine binary is 2.7× bigger than C's and the browser module 2.5×, while memory use stays about the same [@olaf-rs-bench].

## Who did what

<!-- own -->
I didn't write a line of the Rust. Claude Code wrote all of it, the tests and the benchmark scripts too, in one day: I asked at half past ten in the morning, and I tagged the first release ten minutes before midnight, after 19 pull requests. My part was choosing the scope, asking why, and making the calls that changed what "true to the original" meant: keep LMDB, Olaf's database, in C so index files stay compatible, decode audio with the same FFmpeg source as upstream, and build it with the same compiler.

The evidence that the port is right is the automated comparison with the original, not a review of every line. That's the kind of evidence rust-anything is built for, and it's also why the repository calls itself an experiment and not a replacement for Olaf. Any bug in it is a bug in the port, not in Olaf [@olaf-rs].

<!-- own -->
Olaf is Joren Six's work, and so are the algorithms in the port: the spectral front end, the peak extraction, the fingerprints, the matching and the index layout. I wanted a more permissive licence at first, but Olaf is under the AGPL, and a translation of AGPL code is a derivative work, so olaf-rs is under the AGPL too, with the original copyright in every file. The parts it borrows from (PFFFT, C Algorithms, LMDB and Gaborator) keep their notices.

## Same answers, different speed

<!-- own -->
Because the output is byte-identical, the Rust port would find exactly the same songs in my movie clips as the C version did in 2021. One out of 134 by default, five after tuning. It would just find them faster.

<!-- own -->
That's the result I'd point other people to. A faithful Rust port of well-optimised C runs at C's speed, and that's what the language promises. The speedup came after the port, from changes Rust made safe enough to try: threads that the compiler checks, and loops rewritten for the vector units, with the original recordings there to say whether the bytes still match. So if you're tempted by the numbers online, ask first what you'd change once you're in Rust, because that's where the gain is.
