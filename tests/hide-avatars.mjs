// WhatsApp WDS two-tone silhouette avatars in 04-privacy.js:
// deterministic colors across names, gray fallback for empty names,
// person vs group glyphs, composite 2-image group collapsing/restoring,
// and Light/Dark palette updates.
// `node tests/hide-avatars.mjs`
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../src-tauri/src/inject/04-privacy.js', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const start = src.indexOf('  const AVATARS_HIDDEN =');
const end = src.indexOf('  setHideAvatars(Boolean(settings.hideAvatars));');
if (start < 0 || end < 0) throw new Error('Could not locate hideAvatars block in 04-privacy.js');
const block = src.slice(start, end);

class StyleMap {
  constructor() { this.map = new Map(); }
  setProperty(k, v) { this.map.set(k, v); }
  getPropertyValue(k) { return this.map.get(k) ?? ''; }
  removeProperty(k) { this.map.delete(k); }
}

class El {
  constructor(tag, attrs = {}, children = [], rect = { width: 48, height: 48 }) {
    this.tagName = tag.toUpperCase();
    this.attrs = new Map(Object.entries(attrs));
    this.style = new StyleMap();
    this.children = [];
    this.parentElement = null;
    this.rect = rect;
    this.textContent = '';
    this.classList = {
      _set: new Set(),
      contains: (c) => this.classList._set.has(c),
      add: (c) => this.classList._set.add(c),
      remove: (c) => this.classList._set.delete(c),
    };
    this.append(...children);
  }
  append(...kids) {
    for (const k of kids) {
      k.parentElement = this;
      this.children.push(k);
    }
  }
  getAttribute(k) { return this.attrs.get(k) ?? null; }
  hasAttribute(k) { return this.attrs.has(k); }
  setAttribute(k, v) { this.attrs.set(k, String(v)); }
  removeAttribute(k) { this.attrs.delete(k); }
  toggleAttribute(k, force) {
    const on = force === undefined ? !this.hasAttribute(k) : Boolean(force);
    on ? this.setAttribute(k, '') : this.removeAttribute(k);
    return on;
  }
  getBoundingClientRect() { return this.rect; }
  matches(sel) {
    if (sel.includes('img:not([src*="emoji.php"])') && this.tagName === 'IMG' && !(this.getAttribute('src') || '').includes('emoji.php')) return true;
    if (sel.includes('svg image') && this.tagName === 'IMAGE' && this.parentElement?.tagName === 'SVG') return true;
    if (sel === '[role="navigation"] [role="row"]' && this.getAttribute('role') === 'row') return true;
    if (sel === '[data-fmess-ui="chat-header"]' && this.getAttribute('data-fmess-ui') === 'chat-header') return true;
    if (sel === '[role="log"]' && this.getAttribute('role') === 'log') return true;
    if (sel === '[data-fmess-ui="details"]' && this.getAttribute('data-fmess-ui') === 'details') return true;
    if (sel.includes('[data-fmess-group-bg]') && this.hasAttribute('data-fmess-group-bg')) return true;
    if (sel === 'a[aria-current="page"]' && this.tagName === 'A' && this.getAttribute('aria-current') === 'page') return true;
    if (sel === 'a[role="link"] span[dir="auto"]' && this.tagName === 'SPAN' && this.getAttribute('dir') === 'auto') return true;
    if (sel === 'h1, h2, h3' && /^H[123]$/.test(this.tagName)) return true;
    if (sel === 'svg' && this.tagName === 'SVG') return true;
    if (sel === '[role="navigation"]' && this.getAttribute('role') === 'navigation') return true;
    return false;
  }
  closest(sel) {
    const inner = sel.startsWith(':is(') ? sel.slice(4, -1) : sel;
    const parts = inner.split(',').map((s) => s.trim());
    for (let el = this; el; el = el.parentElement) {
      if (parts.some((p) => el.matches(p))) return el;
    }
    return null;
  }
  querySelectorAll(sel) {
    const out = [];
    const walk = (node) => {
      for (const ch of node.children) {
        if (sel.includes('[data-fmess-avatar="initial"]') && (ch.getAttribute('data-fmess-avatar') === 'initial' || ch.getAttribute('data-fmess-avatar') === 'group-hidden')) out.push(ch);
        else if (sel === '[data-fmess-avatar]' && ch.hasAttribute('data-fmess-avatar')) out.push(ch);
        else if (sel === '[data-fmess-group-bg]' && ch.hasAttribute('data-fmess-group-bg')) out.push(ch);
        else if (sel.includes(':not([data-fmess-avatar])') && !ch.hasAttribute('data-fmess-avatar') && ch.matches('img:not([src*="emoji.php"]), svg image')) out.push(ch);
        else if (sel === 'img:not([src*="emoji.php"]), svg image' && ch.matches(sel)) out.push(ch);
        else if (sel === 'h1, h2, h3' && /^H[123]$/.test(ch.tagName)) out.push(ch);
        else if (sel === 'a[href*="/t/"]' && ch.tagName === 'A' && ch.getAttribute('href')?.includes('/t/')) out.push(ch);
        walk(ch);
      }
    };
    walk(this);
    return out;
  }
  querySelector(sel) {
    if (sel.includes('aria-current="page"')) {
      const walk = (n) => {
        for (const ch of n.children) {
          if (ch.tagName === 'A' && ch.getAttribute('aria-current') === 'page') return ch;
          const hit = walk(ch);
          if (hit) return hit;
        }
        return null;
      };
      return walk(this);
    }
    if (sel === '[data-fmess-group-bg]') {
      return this.querySelectorAll('[data-fmess-group-bg]')[0] ?? null;
    }
    if (sel === 'a[role="link"] span[dir="auto"]') {
      const walk = (n) => {
        for (const ch of n.children) {
          if (ch.matches(sel)) return ch;
          const hit = walk(ch);
          if (hit) return hit;
        }
        return null;
      };
      return walk(this);
    }
    return this.querySelectorAll(sel)[0] ?? null;
  }
}

const root = new El('html');
const nameSpan = new El('span', { dir: 'auto' });
nameSpan.textContent = 'Thanh Thư';
const personImg = new El('img', { src: 'https://scontent.example/p.jpg' }, [], { width: 48, height: 48 });
const personRow = new El('div', { role: 'row' }, [new El('a', { role: 'link', href: '/t/1' }, [personImg, nameSpan])]);

const groupNameSpan = new El('span', { dir: 'auto' });
groupNameSpan.textContent = 'IT Dept';
const gImg1 = new El('img', { src: 'https://scontent.example/g1.jpg' }, [], { width: 32, height: 32 });
const gImg2 = new El('img', { src: 'https://scontent.example/g2.jpg' }, [], { width: 32, height: 32 });
const groupBox = new El('div', {}, [gImg1, gImg2], { width: 52, height: 52 });
const rowSeenImg = new El('img', { src: 'https://scontent.example/rseen1.jpg', alt: 'An' }, [], { width: 16, height: 16 });
const rowSeenSvgImg = new El('image', { href: 'https://scontent.example/rseen2.jpg' }, [], { width: 16, height: 16 });
const rowSeenSvg = new El('svg', { 'aria-label': 'Bình' }, [rowSeenSvgImg], { width: 16, height: 16 });
const rowSeenWrap = new El('div', {}, [rowSeenImg, rowSeenSvg], { width: 34, height: 16 });
const groupRow = new El('div', { role: 'row' }, [new El('a', { role: 'link', href: '/t/2', 'aria-current': 'page' }, [groupBox, groupNameSpan, rowSeenWrap])]);

const nav = new El('div', { role: 'navigation' }, [personRow, groupRow]);
const seenImg = new El('img', { src: 'https://scontent.example/seen.jpg', alt: 'Seen' }, [], { width: 14, height: 14 });
const log = new El('div', { role: 'log' }, [seenImg]);

const headerImg = new El('img', { src: 'https://scontent.example/h.jpg' }, [], { width: 40, height: 40 });
const headerTitle = new El('h2');
headerTitle.textContent = 'IT Dept';
const header = new El('div', { 'data-fmess-ui': 'chat-header' }, [headerImg, headerTitle]);
const detailsHeroImg = new El('img', { src: 'https://scontent.example/dhero.jpg', alt: 'IT Dept' }, [], { width: 80, height: 80 });
const detailsMemberImg = new El('img', { src: 'https://scontent.example/dmem.jpg', alt: 'Chi' }, [], { width: 36, height: 36 });
const details = new El('div', { 'data-fmess-ui': 'details' }, [detailsHeroImg, detailsMemberImg]);

root.append(nav, log, header, details);

const doc = {
  documentElement: root,
  createElement: (t) => new El(t),
  querySelector: (s) => root.querySelector(s),
  querySelectorAll: (s) => root.querySelectorAll(s),
};
let lastObserver = null;
class FakeObserver {
  constructor(cb) { this.cb = cb; lastObserver = this; }
  observe() {}
  disconnect() {}
}
const privacy = { hideAvatars: false };
const withRoot = (fn) => fn(root);
let tick = null;
const factory = new Function(
  'document', 'MutationObserver', 'requestAnimationFrame', 'cancelAnimationFrame',
  'setInterval', 'clearInterval', 'privacy', 'withRoot',
  `${block}\nreturn { initialPicture, avatarColorPair, setHideAvatars, refreshAllAvatars };`,
);
const api = factory(doc, FakeObserver, (cb) => (cb(), 1), () => {}, (cb) => ((tick = cb), 1), () => {}, privacy, withRoot);

const decode = (url) => decodeURIComponent(url.replace(/^data:image\/svg\+xml,/, ''));
const results = [];
const check = (name, ok, detail) => results.push(`${ok ? 'PASS' : 'FAIL'} ${name}${ok ? '' : `: ${JSON.stringify(detail)}`}`);

// 1. Light palette & deterministic color pair
const p1a = api.avatarColorPair('Alice', false);
const p1b = api.avatarColorPair('Alice', false);
check('color pair deterministic for same name', JSON.stringify(p1a) === JSON.stringify(p1b), [p1a, p1b]);
check('empty name uses WDS light gray', JSON.stringify(api.avatarColorPair('', false)) === JSON.stringify(['#EEEEEE', '#757778']), api.avatarColorPair('', false));
check('empty name uses WDS dark gray', JSON.stringify(api.avatarColorPair('', true)) === JSON.stringify(['#242626', '#BDBDBD']), api.avatarColorPair('', true));

// 2. Person vs Group SVG glyphs
const personSvg = decode(api.initialPicture('Alice', 'person'));
const groupSvg = decode(api.initialPicture('IT Dept', 'group'));
check('person SVG uses circle+person glyph without text letter', personSvg.includes('<circle') && !personSvg.includes('<text'), personSvg);
check('group SVG uses ic-group-filled path', groupSvg.includes('M1 17.2c0-.57'), groupSvg);

// 3. Apply hideAvatars on DOM
api.setHideAvatars(true);
const personContent = personImg.style.getPropertyValue('content');
check('person row img covered with SVG', personContent.includes('data:image/svg+xml,'), personContent);
check('composite group box marked with group-bg', groupBox.hasAttribute('data-fmess-group-bg'), null);
check('composite group member imgs hidden', gImg1.getAttribute('data-fmess-avatar') === 'group-hidden' && gImg2.getAttribute('data-fmess-avatar') === 'group-hidden', [gImg1.getAttribute('data-fmess-avatar'), gImg2.getAttribute('data-fmess-avatar')]);
check('group box SVG uses group glyph', decode(groupBox.style.getPropertyValue('--fmess-group-url').replace(/^url\("|"\)$/g, '')).includes('M1 17.2c0-.57'), null);
check('active group chat header img also gets group glyph', decode(headerImg.style.getPropertyValue('content').replace(/^url\("|"\)$/g, '')).includes('M1 17.2c0-.57'), headerImg.style.getPropertyValue('content'));
check('seen receipt (14px) uses light gray WDS pair', decode(seenImg.style.getPropertyValue('content').replace(/^url\("|"\)$/g, '')).includes('#EEEEEE'), null);
const rowSeen1Svg = decode(rowSeenImg.style.getPropertyValue('content').replace(/^url\("|"\)$/g, ''));
const rowSeen2Svg = decode(rowSeenSvgImg.getAttribute('href') ?? '');
check('row seen-by wrapper is not collapsed as group avatar', !rowSeenWrap.hasAttribute('data-fmess-group-bg'), null);
check('row seen-by imgs keep person silhouette (not group)', rowSeenImg.getAttribute('data-fmess-avatar') === 'initial' && rowSeenSvgImg.getAttribute('data-fmess-avatar') === 'initial' && rowSeen1Svg.includes('<circle') && !rowSeen1Svg.includes('M1 17.2c0-.57') && rowSeen2Svg.includes('<circle') && !rowSeen2Svg.includes('M1 17.2c0-.57'), [rowSeenImg.getAttribute('data-fmess-avatar'), rowSeenSvgImg.getAttribute('data-fmess-avatar')]);
const detailsHeroSvg = decode(detailsHeroImg.style.getPropertyValue('content').replace(/^url\("|"\)$/g, ''));
const detailsMemberSvg = decode(detailsMemberImg.style.getPropertyValue('content').replace(/^url\("|"\)$/g, ''));
check('details group hero (80px) gets group glyph', detailsHeroSvg.includes('M1 17.2c0-.57'), null);
check('details member (36px) gets person glyph', detailsMemberSvg.includes('<circle') && !detailsMemberSvg.includes('M1 17.2c0-.57'), null);

// 4. Switch to dark mode -> refreshes palette
root.setAttribute('data-fmess-dark', '');
api.refreshAllAvatars();
check('dark mode updates seen receipt to dark gray WDS pair', decode(seenImg.style.getPropertyValue('content').replace(/^url\("|"\)$/g, '')).includes('#242626'), null);
check('dark mode updates person avatar away from light colour', personImg.style.getPropertyValue('content') !== personContent, null);

// 5. Disable hideAvatars -> clean restoration
api.setHideAvatars(false);
check('uncover clears person inline content', personImg.style.getPropertyValue('content') === '', personImg.style.getPropertyValue('content'));
check('uncover clears group container marker', !groupBox.hasAttribute('data-fmess-group-bg'), null);
check('uncover clears group hidden attrs', !gImg1.hasAttribute('data-fmess-avatar') && !gImg2.hasAttribute('data-fmess-avatar'), null);

// 6. A group with one picture, asked about before Messenger's modules are there
const soloImg = new El('img', { src: 'https://scontent.example/solo.jpg' }, [], { width: 48, height: 48 });
const soloName = new El('span', { dir: 'auto' });
soloName.textContent = 'Lớp 12A';
nav.append(new El('div', { role: 'row' }, [new El('a', { role: 'link', href: '/t/3' }, [soloImg, soloName])]));
const soloIsGroup = () => decode(soloImg.style.getPropertyValue('content').replace(/^url\("|"\)$/g, '')).includes('M1 17.2c0-.57');
api.setHideAvatars(true);
check('a group not known yet shows as a person', !soloIsGroup(), null);
const modules = {
  LSMessagingThreadTypeUtil: { isGroup: (type) => type === 'group' },
  ReQL: { fromTableAscending: () => ({ getKeyRange: (key) => key }), firstAsync: async ([, id]) => ({ threadType: id === 3 ? 'group' : 'person' }) },
  LSDatabaseSingleton: { LSDatabaseSingleton: Promise.resolve({ tables: { threads: {} } }) },
};
globalThis.window = { require: (name) => modules[name] };
tick();
await new Promise((resolve) => setTimeout(resolve, 20));
check('it is asked again once the modules are there', soloIsGroup(), null);

console.log(results.join('\n'));
if (results.some((r) => r.startsWith('FAIL'))) process.exit(1);
