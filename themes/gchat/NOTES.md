# Google Chat theme

The theme is `src-tauri/themes/gchat.css`, edited by hand (no source or build step, like Zalo's).
It came from #12 by @Hlong-Dev, cut down to the look in #50.

## Measured on chat.google.com (2026-12-23)

Colours are Chat's GM3 tokens: `--gm3-sys-color-*` on `:root`, dark under `.Pc6wn, [data-theme="dark"]`
(adding that class to `body` shows dark in the page only, nothing is saved).

The window's steps, read with the page in a same-origin `<iframe>` of each width (Chrome's window
can't be made that small while it is full screen):

| Window width | What changes |
|---|---|
| 961 and up | status pill with its word, 102×48, 204 from the right |
| 960 and under | status pill is the dot and ▾: 52×48, 202 from the right |
| 820 and up | search starts at 320; nav 250 wide |
| 819 and under | search starts at 202; nav folded to 88, New chat 56×56 at (16, 66) |
| 638 and under | search is its icon alone, 304 from the right |
| 599 and under | band 56 instead of 64; everything in it 4px up, and 4px nearer the right |
| about 479 and under | the logo without "Chat" |

Band, from the right: picture 32 at 18, apps 24 at 70, settings 24 at 114, help 24 at 158.
Folded nav: ▾ at y 140, Home's pill 44×28 at (20, 162), Mentions 20 at (33, 194), Starred 20 at (33, 222).

## Kept different

- Messenger's side panel pictures, Thread chip and status pill are pictures: nothing behind them.
- Under 640, and with the details open under 1120, the side panel is hidden (Chat's › does that) so the
  chat keeps its room.
- Editing happens in Messenger's box at the bottom; Chat edits in the message.
- Who has seen a chat sits on the row's second line; Chat's list doesn't show it.

## Speed

No `:has()` in a part of a selector that isn't its last inside a chat row: three such rules took
scrolling from 60 to 27 frames a second. Rows set a flag (`--gc-read: 1`) and
`@container style(--gc-read: 1)` styles what is inside.
