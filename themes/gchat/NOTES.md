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

Messages (own messages in a space of one, light and dark):

| Part | Google Chat |
|---|---|
| Your bubble | #d3e3fd / #0842a0; 14/20 text, 8/12 padding, 20px corners, 4px on your side inside a group; 640 wide at most, 2px between |
| Under the pointer | 8% of the primary over the bubble |
| Only emoji | 32px pictures in the same bubble |
| Links | the primary colour, underlined |
| Hover actions | two cards 4px apart, 36 tall, 28px buttons: three emoji (12 4 4 12 corners), the actions (4 12 12 4); 34 above the bubble |
| Reaction | 32 tall, 8px corners, 1px line; yours #e9eef6 / #282a2c with the count in the primary colour |
| Quoted message | in the bubble: the card's colour in a 2px line of the bubble's, 12/500 name, 14/20 grey words |

## Kept different

- The three quick reactions are 👍 😆 ❤️: Chat's are 👍 😂 🙏, but Messenger's picker has no 😂 or 🙏, so a
  click on them would do nothing.
- The hover actions of your wide messages stay at the right; Chat puts them at the bubble's left.
- Messenger draws a quoted message above the reply, not in it, and gives no mark for a reaction of yours.
- Chat writes the time over each group of messages; Messenger has only its date lines.

- Messenger's side panel pictures, Thread chip and status pill are pictures: nothing behind them.
- Under 640, and with the details open under 1120, the side panel is hidden (Chat's › does that) so the
  chat keeps its room.
- Editing happens in Messenger's box at the bottom; Chat edits in the message.
- Who has seen a chat sits on the row's second line; Chat's list doesn't show it.

## Speed

No `:has()` in a part of a selector that isn't its last inside a chat row: three such rules took
scrolling from 60 to 27 frames a second. Rows set a flag (`--gc-read: 1`) and
`@container style(--gc-read: 1)` styles what is inside. The same goes for `[data-scope="messages_table"]:has(…) > …`.
