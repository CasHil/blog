# The clip that opens the Olaf post

Ten seconds of the finale of Rossini's William Tell Overture (1829), played by the United States Marine Band in June 2000 ([Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Gioachino_Rossini,_William_Tell_Overture_(military_band_version,_2000).ogg), public domain), from 14 seconds into the finale, where the gallop's tune starts. `noisy.mp3` has white noise added that is as loud as the music; `clean.mp3` is the same part without it. Both are cut, mixed to mono and resampled to 16 kHz.

To play it to both versions, use `rust/bench/embedded` in [olaf-rs](https://github.com/CasHil/olaf-rs), commit 94458eb, with a library of 12 hours:

1. Run `rust/bench/fetch_corpus.sh`, and add the finale, which starts at 7:30 in Commons' mp3 of the overture: `ffmpeg -ss 450 -i overture.mp3 -ac 1 -ar 16000 -f f32le ../corpus/raw/William_Tell_Overture_finale.raw`.
2. Turn the clip into the same format: `ffmpeg -i noisy.mp3 -ac 1 -ar 16000 -f f32le clip.raw`.
3. `olaf-embedded-bench ../corpus/raw 12 clip=clip.raw`, Olaf's own settings: no answer.
4. `olaf-embedded-bench ../corpus/raw 12 library clip=clip.raw`, the new settings: the right recording and place, first reported after 3.17 seconds of sound.

With 50 different noises over the same ten seconds, Olaf's own settings found it 38 times and the new settings all 50. This clip is one of the 12 that only the new settings recognise.

`peaks.json` holds the peaks (seconds, Hz) in the 65 of the clip's 308 fingerprints that agree on the same place in the recording, within one step of 16 ms.

## The dots in the second figure

`found.json` holds the real peaks of the first 30 seconds of the finale and of `noisy.mp3`, below 3.5 kHz, with the peaks that are in both and ten fingerprints of three of those peaks. Made with [olaf-rs](https://github.com/CasHil/olaf-rs), commit c581710:

1. Turn both into 16 kHz mono: `ffmpeg -i noisy.mp3 -ac 1 -ar 16000 -f f32le clip.raw`, and the same with `-t 30` for the recording.
2. In `rust/wasm-next`: `cargo run --release -p olaf-next --example bench -- peaks clip.raw clip.peaks`, and the same for the recording.
3. Here: `node match.ts song.peaks clip.peaks found.json`.
