// Runs the unread count for the Dock and the taskbar (countUnreadChats) against
// a fake copy of Messenger's chats and a fake list: the number is the same
// however many rows the list has loaded (#98). `node tests/unread-count.mjs`
import { readdirSync, readFileSync } from 'node:fs';

// The page script's parts, joined in file-name order as build.rs does.
// Windows checkouts may have CRLF line ends.
const parts = new URL('../src-tauri/src/inject/', import.meta.url);
const src = readdirSync(parts)
  .filter((name) => name.endsWith('.js'))
  .sort()
  .map((name) => readFileSync(new URL(name, parts), 'utf8'))
  .join('')
  .replace(/\r\n/g, '\n');
const counting = src.match(/  const isMutedChat = [\s\S]*?\n  const countUnreadChats = async[\s\S]*?\n  };\n/)[0];

const NOW = 1_000_000;
// Chats, newest first: { id, unread, muted, folder }. `loaded`: how many rows the list has.
function world(chats, { loaded = chats.length, broken = false, noIndex = false } = {}) {
  const w = { chats, loaded };
  const row = (chat) => ({ getAttribute: () => `/messages/t/${chat.id}/`, chat });
  const record = (chat) => ({ ...chat, muteExpireTimeMs: chat.muted ?? 0 });
  const query = (rows) => ({ rows, take: (n) => query(rows.slice(0, n)) });
  const threads = {
    index: (name) => {
      if (noIndex || name !== 'parentThreadKeyLastActivityTimestampMs') throw new Error(`no index ${name}`);
      return { index: name };
    },
  };
  const env = {
    loadModules: async () => {
      if (broken) throw new Error('could not load');
    },
    window: {
      require: (name) =>
        ({
          ReQL: {
            firstAsync: async (q) => q.rows[0],
            toArrayAsync: async (q) => q.rows,
            fromTableAscending: () => ({ getKeyRange: (id) => query(w.chats.filter((c) => c.id === id).map(record)) }),
            fromTableDescending: () => ({ getKeyRange: (folder) => query(w.chats.filter((c) => (c.folder ?? '0') === folder).map(record)) }),
          },
          LSDatabaseSingleton: { LSDatabaseSingleton: Promise.resolve({ tables: { threads } }) },
          MWPIsThreadUnread: { isThreadUnreadForViewer: (chat) => Boolean(chat.unread) },
        })[name],
    },
    int64: (value) => BigInt(value ?? 0),
    int64Key: (id) => String(id),
    serverNow: () => NOW,
    chatLinks: () => w.chats.filter((c) => !c.folder).slice(0, w.loaded).map(row),
    // The row's own text, used when Messenger's copy can't be read.
    isUnreadChat: (r) => Boolean(r.chat.unread),
  };
  w.count = new Function(...Object.keys(env), `${counting}return countUnreadChats;`)(...Object.values(env));
  return w;
}
const many = (n, unread) => Array.from({ length: n }, (_, i) => ({ id: String(100 + i), unread: unread.includes(i) }));

const results = [];
const check = (name, got, wanted) => results.push(`${got === wanted ? 'PASS' : 'FAIL'} ${name}${got === wanted ? '' : `: ${got}, not ${wanted}`}`);

{
  // The same chats, the list as different themes and windows load it.
  const chats = many(100, [1, 4, 12, 17, 30, 80]);
  for (const loaded of [0, 9, 14, 21, 60]) check(`${loaded} rows loaded`, await world(chats, { loaded }).count(), 4);
}
check('the 20th chat counts, the 21st does not', await world(many(40, [19, 20])).count(), 1);
{
  const chats = many(5, [0, 1, 2, 3]);
  chats[1].muted = -1;
  chats[2].muted = NOW + 1000;
  chats[3].muted = NOW - 1000;
  check('muted chats are left out, one whose mute ended is not', await world(chats).count(), 2);
}
check('requests and other folders are left out', await world([{ id: '1', unread: true }, { id: '2', unread: true, folder: '-1' }]).count(), 1);
check('no index: the list is counted, its newest 20', await world(many(40, [2, 5, 25]), { noIndex: true }).count(), 2);
check("Messenger's copy can't be read: the list's own marks", await world(many(40, [2, 5, 25]), { broken: true }).count(), 2);
check('nothing synced yet', await world([]).count(), 0);

console.log(results.join('\n'));
process.exit(results.some((line) => line.startsWith('FAIL')) ? 1 : 0);
