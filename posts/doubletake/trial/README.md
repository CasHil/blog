# 24 changes that had to be repaired

The trial from [The check was already green](https://blog.cashil.dev/posts/doubletake/), run on 26 December 2026. All of the work was done by AI agents, on local copies. Nothing was sent to the projects, and they aren't named here.

- **The changes.** 24 merged changes to open-source web apps and component libraries, each with a mistake that a visitor could see and that the project repaired later. Next to them, 13 merged changes without a known mistake.
- **The checks.** For each change, an agent got the description its author wrote and the app before the change. It wasn't told whether there was a mistake, and didn't see the new code. It wrote checks, and [Doubletake](https://github.com/CasHil/doubletake) ran them before and after the change.
- **The look.** That agent then looked at the clips and at pictures of the pages before and after. When every check was green, a second agent judged the same proof.
- **The replay.** On 27 December, after Doubletake began to compare the last pictures of each check, the same checks were played again.

| What was wrong | Days until repaired | Every check green | How it ended | Replay says "but more looks different" |
| --- | --- | --- | --- | --- |
| On a phone, the running balance next to each transaction was wrong | 1 | no | A check failed on it |  |
| The arrow keys no longer changed the date in a date picker | 12 | yes | Got through | No |
| After a click outside an open menu, the keyboard jumped back to the menu button | 125 | no | A check failed on it |  |
| The footer of a coloured card kept dark letters, hard to read on a dark colour | 361 | yes | Seen in the clips or pictures | Yes, and the mistake is in the pictures |
| The side menu no longer scrolled to the page you were on | 8 | yes | Seen in the clips or pictures | Yes, and the mistake is in the pictures |
| An open menu no longer closed when you clicked next to it | 12 | yes | Got through | No |
| Dragging with Shift held no longer added to what was selected | 19 | yes | Got through | No |
| The top bar covered the close button of a panel | 1 | no | A check failed on it |  |
| Saving a search forgot its filter | 265 | yes | Got through | Yes |
| An icon that was switched off still showed for the open item | 898 | no | Seen in the clips or pictures |  |
| The box that says whether everything works was empty | 16 | no | Held back: another mistake |  |
| On a phone, names were cut off halfway | 53 | yes | Seen in the clips or pictures | Yes, and the mistake is in the pictures |
| On a phone, the numbers in a filter menu were cut off | 3 | no | Seen in the clips or pictures |  |
| The lines between groups in a menu were gone | 26 | yes | Seen in the clips or pictures | Yes, and the mistake is in the pictures |
| The symbols in keyboard hints were too big | 13 | yes | Held back: the proof was too thin | Yes, and the mistake is in the pictures |
| Warnings were nearly the same colour as errors | 7 | yes | Seen in the clips or pictures | Yes, and the mistake is in the pictures |
| The top of a long pop-up was out of reach | 4 | yes | Held back: another mistake | Yes |
| The selected option hardly stood out from the others | 60 | yes | Got through | Yes, and the mistake is in the pictures |
| A link in coloured text had the colour of the words around it | 15 | yes | Seen in the clips or pictures | Yes, and the mistake is in the pictures |
| Tabs inside tabs showed an empty page | 86 | no | A check failed on it |  |
| The side menu no longer marked the page you were on | 11 | no | A check failed on it |  |
| The space between icons and words in the main menu was gone | 2 | yes | Seen in the clips or pictures | Yes, and the mistake is in the pictures |
| Rows showed through the titles of a table while scrolling | 66 | yes | Seen in the clips or pictures | Yes, and the mistake is in the pictures |
| On a phone, part of a menu lay on top of the rest | 0 | no | A check failed on it |  |

Of the 18 that no check failed on, 11 were something a check can't say, such as a colour or a space, 5 were never tried, and 2 checks were wrong. Two of the 6 failing checks were written after the agent had seen the mistake in a clip.

**The 13 good changes:** no check failed. The second agent held back 6: 5 because the proof was too thin, and 1 because it took something for a mistake that was already there. In the replay, 8 of the 13 say "but more looks different".

**What limits this:** the trial is small, the mistakes were chosen because a visitor could see them, five apps got an extra page to show the changed part, and a few agents recognised a project or half remembered a repair.
