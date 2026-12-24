// Runs the part that turns a release's notes into the text of the app's
// update dialog (.github/scripts/update-notes.mjs) on notes written like
// fMess's. `node tests/update-notes.mjs`
import { appNotes } from '../.github/scripts/update-notes.mjs';

const results = [];
const check = (name, got, want) => {
  const ok = got === want;
  results.push(`${ok ? 'PASS' : 'FAIL'} ${name}${ok ? '' : `\n  got:  ${JSON.stringify(got)}\n  want: ${JSON.stringify(want)}`}`);
};

const release = `### New
- **Google Chat look**: Settings › Theme › Google Chat. Messenger stays underneath. (#50)
- **Keyboard shortcuts list**: Ctrl+/ (⌘/ on a Mac). Fixes #59. (#97)

### Fixed
- **Escape closes the photo viewer.** fMess mistook a button for another. Fixes #72. (#73, #74)
- Linux: the \`.deb\` brings the codecs, see [the guide](https://example.com/a). (#101)

### For contributors
- The probe runs on Windows too. (#79)

Thanks @someone for the look!

---

**Tiếng Việt:**

### Mới
- **Giao diện Google Chat**: vào Cài đặt › Theme. Bên dưới vẫn là Messenger.
- **Cho người đóng góp**: probe chạy được trên Windows.
- Cảm ơn @someone đã làm giao diện!
`;
const wanted = `New:
• Google Chat look: Settings › Theme › Google Chat.
• Keyboard shortcuts list: Ctrl+/ (⌘/ on a Mac).

Fixed:
• Escape closes the photo viewer.
• Linux: the .deb brings the codecs, see the guide.
---
Mới:
• Giao diện Google Chat: vào Cài đặt › Theme.`;
check('both languages, short and plain', appNotes(release), wanted);
check("the same with GitHub's line ends", appNotes(release.replace(/\n/g, '\r\n')), wanted);

check('a draft without notes says nothing', appNotes('See the assets below to download fMess for your system.'), '');
check('no text at all', appNotes(''), '');
check('English only', appNotes('- Faster'), '• Faster');
check('a sentence instead of a list', appNotes('Fixes a crash. Update soon.'), 'Fixes a crash. Update soon.');

const points = (n) => Array.from({ length: n }, (_, i) => `- Point ${i + 1}`).join('\n');
check('nine points all fit', appNotes(points(9)).split('\n').length, 9);
check(
  'more than that ends with where to read them',
  appNotes(`### New\n${points(7)}\n### Fixed\n${points(5)}`).split('\n').slice(-4).join('\n'),
  'Fixed:\n• Point 1\n\nAnd 4 more: fmess.app',
);

console.log(results.join('\n'));
process.exit(results.some((line) => line.startsWith('FAIL')) ? 1 : 0);
