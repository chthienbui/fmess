// Runs the part that puts the theme in the page (20-theme) against a fake
// page: once at the start, last in the page, and again only when the theme
// itself changed. `node tests/theme-apply.mjs`
import { readFileSync } from 'node:fs';

// Windows checkouts may have CRLF line ends.
const part = readFileSync(new URL('../src-tauri/src/inject/20-theme.js', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const code = part.slice(0, part.lastIndexOf('})();'));

function page(settings) {
  const w = { applied: 0, observers: [], listeners: {}, fonts: 0 };
  class El {
    constructor(tag) {
      this.tag = tag;
      this.children = [];
    }
    get isConnected() {
      return Boolean(this.parent);
    }
    set textContent(text) {
      this.text = text;
    }
    get textContent() {
      return this.text ?? '';
    }
    append(el) {
      el.remove();
      el.parent = this;
      this.children.push(el);
      if (el.id === 'fmess-theme') w.applied += 1;
      if (el.id === 'fmess-font') w.fonts += 1;
      for (const [target, run] of [...w.observers]) if (target === this) run();
    }
    remove() {
      if (this.parent) this.parent.children = this.parent.children.filter((child) => child !== this);
      this.parent = null;
    }
  }
  const root = new El('html');
  const document = {
    documentElement: root,
    get body() {
      return root.children.find((el) => el.tag === 'body') ?? null;
    },
    styleSheets: [{ cssRules: [{ selectorText: '.__fb-light-mode', style: Object.assign(Array.from({ length: 101 }, (_, i) => `--c${i}`), { getPropertyValue: () => '#fff' }) }] }],
    createElement: (tag) => new El(tag),
    getElementById: (id) => root.children.find((el) => el.id === id) ?? null,
    querySelectorAll: () => [],
  };
  const window = { addEventListener: (type, run) => (w.listeners[type] ??= []).push(run) };
  const env = {
    window,
    document,
    MutationObserver: class {
      constructor(run) {
        this.run = run;
      }
      observe(target) {
        w.observers.push((this.entry = [target, this.run]));
      }
      disconnect() {
        w.observers = w.observers.filter((entry) => entry !== this.entry);
      }
    },
    sessionStorage: { setItem() {} },
    settings,
    CHATS: 'data-chats',
    quickReactions: {},
    windowButtons: {},
    withRoot: (use) => use(root),
    scheduleSearchSync: () => {},
    privacy: {},
    setHideAvatars() {},
    setRedactMode() {},
    setSpellCheck() {},
    applyPinnedSettings() {},
  };
  new Function(...Object.keys(env), `let language; ${code}`)(...Object.values(env));
  w.send = (next) => window.__fmessApplySettings(next);
  w.parse = () => {
    root.append(new El('head'));
    root.append(new El('body'));
  };
  w.load = () => w.listeners.load?.forEach((run) => run());
  w.theme = () => document.getElementById('fmess-theme')?.textContent ?? null;
  w.order = () => root.children.map((el) => el.id ?? el.tag).join(' ');
  return w;
}

const results = [];
const check = (name, ok, detail) => results.push(`${ok ? 'PASS' : 'FAIL'} ${name}${ok ? '' : `: ${JSON.stringify(detail)}`}`);
const zalo = { css: 'a { color: blue }', light: false };
const teams = { css: 'a { color: purple }', light: false };

{
  const w = page({ theme: zalo });
  check('nothing before the page has its body', w.applied === 0, w.applied);
  w.parse();
  w.load();
  w.send({ spellCheck: true });
  check('a page load reads the theme once', w.applied === 1, w.applied);
  check('it is last in the page', w.order() === 'head body fmess-theme', w.order());
  w.send({ hideAvatars: true, lang: 'vi' });
  check('another setting leaves it alone', w.applied === 1 && w.theme().includes('blue'), w.applied);
  w.send({ theme: { ...zalo } });
  check('the same theme sent again too', w.applied === 1, w.applied);
  w.send({ theme: teams });
  check('another theme takes its place', w.applied === 2 && w.theme().includes('purple') && !w.theme().includes('blue'), w.theme());
  w.send({ theme: null });
  check('no theme: it goes', w.theme() === null, w.theme());
}
{
  // Settings changed the theme since the window opened, and the page reloads.
  const w = page({ theme: zalo });
  w.send({ theme: teams });
  w.parse();
  check('a theme sent before the body: only that one goes in', w.applied === 1 && w.theme().includes('purple'), [w.applied, w.theme()]);
}
{
  const w = page({ theme: { ...zalo, light: true } });
  w.parse();
  w.load();
  check("a light theme is put in again with Facebook's light colours", w.applied === 2 && w.theme().includes('--c0: #fff'), w.applied);
}
{
  const w = page({ font: 'Inter', fontFaces: [] });
  w.parse();
  w.send({ spellCheck: true });
  check('a font not sent stays', w.fonts === 1 && w.order().includes('fmess-font'), w.order());
  w.send({ font: null, fontFaces: [] });
  check('a font taken away goes', !w.order().includes('fmess-font'), w.order());
}

console.log(results.join('\n'));
process.exit(results.some((line) => line.startsWith('FAIL')) ? 1 : 0);
