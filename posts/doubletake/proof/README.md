# The clips

Real clips from [Doubletake](https://github.com/CasHil/doubletake), of the bill in its own [demo](https://github.com/CasHil/doubletake/tree/main/demo). `results.json` has what it said about each, and the commit it ran at.

- `tip`: the bill before and after the demo's change `tip`, with a check that already passes before it.
- `split`: before and after the demo's change `split`.
- `dark-letters`: after `split`, and after `split` with [dark-letters.patch](dark-letters.patch), which gives the amount the colour of ordinary text. The two close-ups are the pictures that Doubletake puts under the clip.

A test (`test/doubletake-clips.test.ts`) fails when the Doubletake that is online films differently, or when `film.ts` or the patch changed. Then film them again with the commit that the test names (needs ffmpeg, takes two minutes):

```sh
CHROMIUM_PATH=<path to Chromium> node posts/doubletake/proof/film.ts ../doubletake
```

Before you commit, look at the clips in the post, on a phone and a desktop:

- The light green markers on the `tip` clip and the heights of the clips are fixed numbers in `components/clips.ts`.
- `sources.yaml` links to the clips at a commit: move it to the one with the new clips, and merge with a merge commit.
