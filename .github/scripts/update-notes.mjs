// Puts a release's notes in its latest.json, the file the app's updater reads:
// its "notes" are what the "A new version of fMess is available" dialog shows.
// The builds write latest.json while the release is a draft without notes, so
// this runs once they are written: by itself when the release is published or
// edited (.github/workflows/update-notes.yml), or by hand on the draft, so the
// dialog has them from the first minute:
//
//   node .github/scripts/update-notes.mjs v0.2.0
//
// The signatures cover the update archives, not this file.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

/// The dialog shows plain text and can't scroll, so a longer list ends with
/// where to read the rest.
const MOST = 8;

/// Not news: the draft's own text, thanks, and the Vietnamese half's title.
const SKIP = /^(See the assets below|Thanks\b|Cảm ơn|Cho người đóng góp|Tiếng Việt:?$)/i;

/// One line of Markdown as plain text, without issue numbers.
const plain = (text) =>
  text
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/\*\*|`/g, '')
    .replace(/\s*\b(Fixes|Closes) #\d+(, #\d+)*\.?/gi, '')
    .replace(/\s*\(#\d+(, #\d+)*\)/g, '')
    .trim();

/// Up to a full stop with a new sentence after it (not "e.g. this").
const firstSentence = (text) => text.match(/^.*?[.!?]\)?(?=\s+(\p{Lu}|\d|fMess))/u)?.[0] ?? text;

/// One language's notes: its headings, and the first sentence of each point.
function half(markdown, more) {
  const sections = [];
  let section;
  let contributors = false;
  const start = (title) => sections.push((section = { title, lines: [] }));
  for (const line of markdown.split('\n')) {
    const heading = line.match(/^#+\s+(.*)/);
    const point = line.match(/^[-*]\s+(.*)/);
    if (heading) {
      contributors = /contributors|người đóng góp/i.test(heading[1]);
      start(plain(heading[1]));
      continue;
    }
    const text = plain(point ? point[1] : line);
    if (contributors || !text || SKIP.test(text)) continue;
    if (!section) start('');
    section.lines.push(point ? `• ${firstSentence(text)}` : text);
  }

  // "And 1 more" would take the line that one point needs.
  const all = sections.reduce((sum, { lines }) => sum + lines.length, 0);
  let room = all === MOST + 1 ? all : MOST;
  let left = 0;
  const shown = [];
  for (const { title, lines } of sections) {
    const fit = lines.slice(0, room);
    room -= fit.length;
    left += lines.length - fit.length;
    if (fit.length) shown.push([title && `${title}:`, ...fit].filter(Boolean).join('\n'));
  }
  if (left) shown.push(more(left));
  return shown.join('\n\n');
}

/// The release's notes as the app reads them (notes_in in update.rs): English,
/// a line "---", then Vietnamese. Empty when the release says nothing yet; the
/// dialog then only names the versions.
export function appNotes(body) {
  const [english, vietnamese = ''] = body.replace(/\r\n/g, '\n').split(/\n-{3,}\n([^]*)/);
  return [
    half(english, (n) => `And ${n} more: fmess.app`),
    half(vietnamese, (n) => `Và ${n} điều nữa: fmess.app`),
  ]
    .filter(Boolean)
    .join('\n---\n');
}

function main(tag) {
  const repo = process.env.GITHUB_REPOSITORY ?? 'toanbku/fmess';
  const gh = (...args) => execFileSync('gh', args, { encoding: 'utf8' });
  const release = () => JSON.parse(gh('release', 'view', tag, '--repo', repo, '--json', 'body,assets'));
  const rename = (asset, name) => gh('api', '-X', 'PATCH', asset.apiUrl, '-f', `name=${name}`);
  const remove = (asset) => gh('api', '-X', 'DELETE', asset.apiUrl);

  const { body, assets } = release();
  const old = assets.find((asset) => asset.name === 'latest.json');
  if (!old) throw new Error(`${tag} has no latest.json`);
  const latest = JSON.parse(gh('api', '-H', 'Accept: application/octet-stream', old.apiUrl));
  const notes = appNotes(body);
  console.log(notes || '(no notes)');
  if (latest.notes === notes) {
    console.log(`\n${tag}'s latest.json has these notes already`);
    return;
  }

  // Uploaded beside the old file, then swapped by name: every installed fMess
  // looks for latest.json, so it is never gone for longer than a rename, and
  // a failed upload leaves the old one in place.
  const dir = mkdtempSync(join(tmpdir(), 'fmess-notes-'));
  try {
    const file = join(dir, 'latest.new.json');
    writeFileSync(file, JSON.stringify({ ...latest, notes }, null, 2));
    gh('release', 'upload', tag, file, '--clobber', '--repo', repo);
  } finally {
    rmSync(dir, { recursive: true });
  }
  const now = release().assets;
  const fresh = now.find((asset) => asset.name === 'latest.new.json');
  // Left by a run that stopped after the swap.
  const left = now.find((asset) => asset.name === 'latest.old.json');
  if (left) remove(left);
  rename(old, 'latest.old.json');
  try {
    rename(fresh, 'latest.json');
  } catch (err) {
    rename(old, 'latest.json');
    throw err;
  }
  remove(old);
  console.log(`\nPut in ${tag}'s latest.json`);
}

// Run, not imported by the test.
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const tag = process.argv[2];
  if (!tag) throw new Error('Usage: node .github/scripts/update-notes.mjs <tag>');
  main(tag);
}
