// The list of keyboard shortcuts (Ctrl+/ or ⌘/, #59): what opens and closes
// it, and that the page gets no keys while it is open.
// `node tests/shortcuts-help.mjs`
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../src-tauri/src/inject/13-shortcuts.js', import.meta.url), 'utf8').replace(/\r\n/g, '\n');

function world(platform, opener = null) {
  const byId = (el, id) => (el.id === id ? el : el.children.map((child) => byId(child, id)).find(Boolean));
  const document = { activeElement: null };
  class El {
    constructor(tag) {
      Object.assign(this, { tag, id: '', children: [], attrs: {}, listeners: {}, textContent: '', isConnected: true });
    }
    append(...children) {
      for (const child of children) (child.parent = this), this.children.push(child);
    }
    remove() {
      if (this.parent) this.parent.children = this.parent.children.filter((child) => child !== this);
    }
    setAttribute(name, value) {
      this.attrs[name] = value;
    }
    addEventListener(type, listener) {
      (this.listeners[type] ??= []).push(listener);
    }
    focus() {
      document.activeElement = this;
    }
  }
  const composer = new El('composer');
  composer.focus();
  const documentElement = new El('html');
  const body = new El('body');
  documentElement.append(body);
  Object.assign(document, {
    documentElement,
    body,
    createElement: (tag) => new El(tag),
    getElementById: (id) => byId(documentElement, id) ?? null,
    querySelector: () => null,
    querySelectorAll: () => [],
  });
  const listeners = [];
  const window = { opener, addEventListener: (type, listener) => type === 'keydown' && listeners.push(listener) };
  new Function('window', 'document', 'navigator', 'say', 'onChatsPage', 'isViewerOpen', 'invoke', 'location', src)(
    window, document, { platform }, (en) => en, () => true, () => false, () => Promise.resolve(), { pathname: '/messages/' },
  );
  // Returns whether the page would have got the key.
  const press = (key, mods = {}) => {
    let stopped = false;
    const event = { key, code: '', isTrusted: true, ...mods, preventDefault() {}, stopPropagation() {}, stopImmediatePropagation: () => (stopped = true) };
    for (const listener of listeners) if (!stopped) listener(event);
    return !stopped;
  };
  const help = () => document.getElementById('fmess-shortcuts');
  const text = (el = help()) => [el.textContent, ...el.children.map((child) => text(child))].join(' ');
  return { press, help, text, document, composer, window };
}

const results = [];
const check = (name, ok, detail) => results.push(`${ok ? 'PASS' : 'FAIL'} ${name}${ok ? '' : `: ${JSON.stringify(detail)}`}`);
const ctrl = { ctrlKey: true };

{
  const w = world('Win32');
  w.press('Control', ctrl);
  check('Ctrl alone opens nothing', !w.help());
  w.press('/', ctrl);
  check('Ctrl+/ opens it', Boolean(w.help()));
  check('Windows: Ctrl and F11, no ⌘', /Ctrl/.test(w.text()) && /F11/.test(w.text()) && !/⌘/.test(w.text()), w.text());
  check('typing stays out of the page', !w.press('a') && Boolean(w.help()));
  w.press('Control', ctrl);
  check('Ctrl alone leaves it open', Boolean(w.help()));
  w.press('/', ctrl);
  check('Ctrl+/ again closes it', !w.help());
  check('the cursor is back in the message box', w.document.activeElement === w.composer);
}
{
  const w = world('Win32');
  w.press('?', { ctrlKey: true, shiftKey: true });
  check('Ctrl+Shift+/ opens it', Boolean(w.help()));
  check('Escape closes it, and the page gets no Escape', !w.press('Escape') && !w.help());
  check('the next Escape is the page\'s', w.press('Escape'));
  w.press('/', ctrl);
  w.press('/', { ...ctrl, repeat: true });
  check('holding the keys down doesn\'t flicker it', Boolean(w.help()));
  const help = w.help();
  help.listeners.click[0]({ target: help.children[0] });
  check('a click on the list leaves it', Boolean(w.help()));
  help.listeners.click[0]({ target: help });
  check('a click beside it closes it', !w.help());
}
{
  const w = world('MacIntel');
  w.press('/', ctrl);
  check('macOS: not Ctrl+/', !w.help());
  w.press('/', { metaKey: true });
  check('macOS: ⌘/, with ⌘ in the list', /⌘/.test(w.text()) && !/F11/.test(w.text()));
  w.window.__fmessShortcut('help');
  check('the Help menu closes it too', !w.help());
}
{
  const w = world('Win32', {});
  w.press('/', ctrl);
  check('not in call windows', !w.help());
}

console.log(results.join('\n'));
if (results.some((r) => r.startsWith('FAIL'))) process.exit(1);
