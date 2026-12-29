# The clips

Real clips from [Doubletake](https://github.com/CasHil/doubletake), of the bill in its own [demo](https://github.com/CasHil/doubletake/tree/main/demo). `results.json` has what it said about each, and the commit it ran at.

- `tip`: the bill before and after the demo's change `tip`, with a check that already passes before it.
- `split`: before and after the demo's change `split`.
- `dark-letters`: after `split`, and after `split` with [dark-letters.patch](dark-letters.patch), which gives the amount the colour of ordinary text. The two close-ups are the pictures that Doubletake puts under the clip.

To film them again with a newer Doubletake (needs ffmpeg, takes two minutes), then look at them before you commit:

```sh
CHROMIUM_PATH=<path to Chromium> node posts/doubletake/proof/film.ts ../doubletake
```
