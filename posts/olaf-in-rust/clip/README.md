# The clip that opens the Olaf post

Ten seconds of Tchaikovsky's Dance of the Sugar Plum Fairy, played by Kevin MacLeod ([Free Music Archive](https://freemusicarchive.org/music/Kevin_MacLeod/Classical_Sampler/Dance_of_the_Sugar_Plum_Fairy), [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)), from 14.4 seconds in. `noisy.mp3` has white noise added that is as loud as the music; `clean.mp3` is the same part without it. Both are changed from the original: cut, mixed to mono and resampled to 16 kHz.

It is clip 237 of the benchmark `rust/bench/embedded` in [olaf-rs](https://github.com/CasHil/olaf-rs), commit 3869480, with a library of 12 hours:

- `olaf-embedded-bench ../corpus/raw 12`, Olaf's own settings: no answer.
- `olaf-embedded-bench ../corpus/raw 12 library`, the new settings: the right recording and place, first reported after 3.55 seconds of sound.

`peaks.json` holds the peaks (seconds, Hz) in the 28 of the clip's 290 fingerprints that agree on the same place in the recording, within one step of 16 ms.
