# The clip that opens the Olaf post

Ten seconds of Tchaikovsky's Dance of the Sugar Plum Fairy, played by Kevin MacLeod ([Free Music Archive](https://freemusicarchive.org/music/Kevin_MacLeod/Classical_Sampler/Dance_of_the_Sugar_Plum_Fairy), [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)), from 14.4 seconds in. `noisy.mp3` has white noise added that is as loud as the music; `clean.mp3` is the same part without it. Both are changed from the original: cut, mixed to mono and resampled to 16 kHz.

It is clip 237 of the benchmark `rust/bench/embedded` in [olaf-rs](https://github.com/CasHil/olaf-rs), commit 3869480, with a library of 12 hours:

- `olaf-embedded-bench ../corpus/raw 12`, Olaf's own settings: no answer.
- `olaf-embedded-bench ../corpus/raw 12 library`, the new settings: the right recording and place, first reported after 3.55 seconds of sound.

`peaks.json` holds the peaks (seconds, Hz) in the 28 of the clip's 290 fingerprints that agree on the same place in the recording, within one step of 16 ms.

## The dots in the second figure

`found.json` holds the real peaks of the first 30 seconds of the recording and of `noisy.mp3`, below 3.5 kHz, with the peaks that are in both and ten fingerprints of three of those peaks. Made with [olaf-rs](https://github.com/CasHil/olaf-rs), commit c581710:

1. Turn both into 16 kHz mono: `ffmpeg -i noisy.mp3 -ac 1 -ar 16000 -f f32le clip.raw`, and the same with `-t 30` for the recording.
2. In `rust/wasm-next`: `cargo run --release -p olaf-next --example bench -- peaks clip.raw clip.peaks`, and the same for the recording.
3. Here: `node match.ts song.peaks clip.peaks found.json`.
