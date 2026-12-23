// Compact single-pane responsive mode in 08-panes.js:
// breakpoint toggle, row click list -> chat, back button & Escape chat -> list,
// details drawer open/close, and restoration above breakpoint.
// `node tests/responsive.mjs`
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../src-tauri/src/inject/08-panes.js', import.meta.url), 'utf8').replace(/\r\n/g, '\n');

class El {
  constructor(tag, attrs = {}, children = [], rect = { width: 0, height: 0, left: 0, right: 0 }) {
    this.tagName = tag.toUpperCase();
    this.attrs = new Map(Object.entries(attrs));
    this.children = [];
    this.parentElement = null;
    this.rect = rect;
    this.dataset = {};
    this.hidden = false;
    this.textContent = '';
    this.listeners = new Map();
    this.style = {
      map: new Map(),
      setProperty: (k, v) => this.style.map.set(k, v),
      removeProperty: (k) => this.style.map.delete(k),
    };
    this.classList = {
      _set: new Set(),
      add: (c) => this.classList._set.add(c),
      remove: (c) => this.classList._set.delete(c),
      contains: (c) => this.classList._set.has(c),
    };
    this.append(...children);
  }
  append(...kids) {
    for (const k of kids) {
      k.parentElement = this;
      this.children.push(k);
    }
  }
  prepend(k) {
    k.parentElement = this;
    this.children.unshift(k);
  }
  remove() {
    if (!this.parentElement) return;
    this.parentElement.children = this.parentElement.children.filter((c) => c !== this);
    this.parentElement = null;
  }
  contains(target) {
    for (let el = target; el; el = el.parentElement) if (el === this) return true;
    return false;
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
  addEventListener(type, fn) {
    if (!this.listeners.has(type)) this.listeners.set(type, []);
    this.listeners.get(type).push(fn);
  }
  removeEventListener() {}
  dispatch(type, event = {}) {
    event.target ??= this;
    event.preventDefault ??= () => { event.defaultPrevented = true; };
    event.stopPropagation ??= () => {};
    for (const fn of this.listeners.get(type) ?? []) fn(event);
  }
  click() {
    this.dispatch('click', { target: this });
  }
  matches(sel) {
    if (sel.includes('[data-fmess-list] [role="row"]')) return this.getAttribute('role') === 'row' && Boolean(this.parentElement?.hasAttribute('data-fmess-list'));
    if (sel === '[data-fmess-ui="chat-header"]') return this.getAttribute('data-fmess-ui') === 'chat-header';
    if (sel === '[aria-haspopup="menu"]') return this.getAttribute('aria-haspopup') === 'menu';
    if (sel === '[data-fmess-ui="info"]') return this.getAttribute('data-fmess-ui') === 'info';
    if (sel === '[role="main"]') return this.getAttribute('role') === 'main';
    if (sel === '[role="log"]') return this.getAttribute('role') === 'log';
    if (sel === 'h1, h2, h3') return /^H[123]$/.test(this.tagName);
    if (sel === 'svg') return this.tagName === 'SVG';
    if (sel === 'img, svg image') return this.tagName === 'IMG' || this.tagName === 'IMAGE';
    if (sel === '[role="button"], a[role="link"]') return this.getAttribute('role') === 'button' || (this.tagName === 'A' && this.getAttribute('role') === 'link');
    return false;
  }
  closest(sel) {
    for (let el = this; el; el = el.parentElement) if (el.matches(sel)) return el;
    return null;
  }
  querySelectorAll(sel) {
    const out = [];
    const walk = (n) => {
      for (const ch of n.children) {
        if (sel === '[role="dialog"], [role="menu"], [role="listbox"]' && ['dialog', 'menu', 'listbox'].includes(ch.getAttribute('role'))) out.push(ch);
        else if (sel === '[role="button"], a[role="link"]' && ch.matches(sel)) out.push(ch);
        walk(ch);
      }
    };
    walk(this);
    return out;
  }
  querySelector(sel) {
    const walk = (n) => {
      for (const ch of n.children) {
        if (sel.startsWith('[data-fmess-ui="info"], ') && ['info', 'video-call', 'audio-call'].includes(ch.getAttribute('data-fmess-ui'))) return ch;
        if (sel === '[data-fmess-chat-row]' && ch.hasAttribute('data-fmess-chat-row')) return ch;
        if (sel === '[data-fmess-list]' && ch.hasAttribute('data-fmess-list')) return ch;
        if (sel === '[role="main"]' && ch.getAttribute('role') === 'main') return ch;
        if (sel === '[role="log"]' && ch.getAttribute('role') === 'log') return ch;
        if (sel === '[data-fmess-ui="chat-header"]' && ch.getAttribute('data-fmess-ui') === 'chat-header') return ch;
        if (sel === '[data-fmess-ui="info"]' && ch.getAttribute('data-fmess-ui') === 'info') return ch;
        if (sel === '[data-fmess-ui="edit-composer"]' && ch.getAttribute('data-fmess-ui') === 'edit-composer') return ch;
        if (sel === '[data-fmess-ui="composer"] [role="textbox"]' && ch.getAttribute('role') === 'textbox') return ch;
        if (sel === 'h1, h2, h3' && /^H[123]$/.test(ch.tagName)) return ch;
        if (sel === 'svg' && ch.tagName === 'SVG') return ch;
        if (sel === 'img, svg image' && ch.matches(sel)) return ch;
        if (sel === ':scope > [role="navigation"]' && ch.getAttribute('role') === 'navigation') return ch;
        const hit = walk(ch);
        if (hit) return hit;
      }
      return null;
    };
    return walk(this);
  }
}

const root = new El('html');
const row1 = new El('div', { role: 'row' });
const nav = new El('div', { role: 'navigation', 'data-fmess-list': '' }, [row1]);
const title = new El('h2', {}, [], { width: 120, height: 24, left: 60, right: 180 });
let detailsOpen = false;
const infoBtn = new El('div', { role: 'button', 'data-fmess-ui': 'info' });
infoBtn.addEventListener('click', () => {
  detailsOpen = !detailsOpen;
  if (detailsOpen) chatRowEl.append(detailsPane);
  else detailsPane.remove();
});
// As Messenger's: the name and the buttons on one line, a pinned message under it.
const headerLine = new El('div', {}, [new El('div', {}, [title]), new El('div', {}, [infoBtn])]);
const header = new El('div', { 'data-fmess-ui': 'chat-header' }, [new El('div', {}, [headerLine]), new El('div')]);
const log = new El('div', { role: 'log' });
const detailsPane = new El('div', { 'data-fmess-ui': 'details' });
const chatPane = new El('div', {}, [header, log]);
const chatRowEl = new El('div', { 'data-fmess-chat-row': '' }, [chatPane]);
const main = new El('div', { role: 'main' }, [chatRowEl]);
const shell = new El('div', {}, [nav, main]);
root.append(shell);

const address = { pathname: '/messages/t/1' };
let clock = 0;
const docListeners = new Map();
const winListeners = new Map();
const doc = {
  documentElement: root,
  createElement: (t) => new El(t),
  querySelector: (s) => root.querySelector(s),
  querySelectorAll: (s) => root.querySelectorAll(s),
  addEventListener: (t, fn) => { if (!docListeners.has(t)) docListeners.set(t, []); docListeners.get(t).push(fn); },
};
const win = {
  innerWidth: 900,
  opener: null,
  addEventListener: (t, fn) => { if (!winListeners.has(t)) winListeners.set(t, []); winListeners.get(t).push(fn); },
};
const dispatchDoc = (t, ev) => {
  ev.preventDefault ??= () => { ev.defaultPrevented = true; };
  ev.stopPropagation ??= () => {};
  for (const fn of docListeners.get(t) ?? []) fn(ev);
};
const dispatchWin = (t) => { for (const fn of winListeners.get(t) ?? []) fn(); };

new Function(
  'document', 'window', 'Element', 'getComputedStyle', 'setInterval', 'setTimeout',
  'requestAnimationFrame', 'cancelAnimationFrame', 'settings', 'CHATS', 'MEDIA', 'language',
  'withRoot', 'onChatsPage', 'markUi', 'location', 'performance',
  `${src}\nwindow.showCompactList = showCompactList;`,
)(
  doc, win, El,
  () => ({ display: 'flex', flexDirection: 'row', minWidth: '300px', visibility: 'visible' }),
  () => 1, (fn) => (fn(), 1), (fn) => (fn(), 1), () => {},
  { paneWidths: { list: 380, details: null } },
  'data-fmess-chats', 'data-fmess-media', 'en',
  (fn) => fn(root), () => true, () => {}, address, { now: () => clock },
);

const results = [];
const check = (name, ok, detail) => results.push(`${ok ? 'PASS' : 'FAIL'} ${name}${ok ? '' : `: ${JSON.stringify(detail)}`}`);

// 1. Desktop width -> no compact attribute
check('desktop 900px has no data-fmess-compact', !root.hasAttribute('data-fmess-compact'), root.getAttribute('data-fmess-compact'));

// 2. Resize to narrow (430px) with open chat log -> compact chat view + injected back button
win.innerWidth = 430;
dispatchWin('resize');
check('narrow 430px enters compact chat view', root.getAttribute('data-fmess-compact') === 'chat', root.getAttribute('data-fmess-compact'));
const backBtn = headerLine.children.find((c) => c.className === 'fmess-compact-back');
check('the back button is first on the name\'s line', headerLine.children[0] === backBtn && Boolean(backBtn), header.children.map((c) => c.className));
check('compact back button injected when no native back button', Boolean(backBtn) && !backBtn.hidden, backBtn?.hidden);

// 3. Click back button -> switches to list view
backBtn.click();
check('back button switches to list view', root.getAttribute('data-fmess-compact') === 'list', root.getAttribute('data-fmess-compact'));

// 4. Click row -> switches back to chat view
dispatchDoc('click', { target: row1 });
check('row click switches to chat view', root.getAttribute('data-fmess-compact') === 'chat', root.getAttribute('data-fmess-compact'));

// 5. Open details -> data-fmess-compact-details set, Escape closes details first
infoBtn.click();
dispatchDoc('click', { target: infoBtn });
check('details open sets compact-details', root.hasAttribute('data-fmess-compact-details'), null);
dispatchDoc('keydown', { key: 'Escape' });
check('Escape closes details before leaving chat', !root.hasAttribute('data-fmess-compact-details') && root.getAttribute('data-fmess-compact') === 'chat', [root.hasAttribute('data-fmess-compact-details'), root.getAttribute('data-fmess-compact')]);

// 6. Escape again with empty composer -> goes back to list view
dispatchDoc('keydown', { key: 'Escape' });
check('second Escape returns to list view', root.getAttribute('data-fmess-compact') === 'list', root.getAttribute('data-fmess-compact'));

// 7. Resize back to desktop -> removes compact attributes
win.innerWidth = 900;
dispatchWin('resize');
check('resize to 900px clears compact mode', !root.hasAttribute('data-fmess-compact') && !root.hasAttribute('data-fmess-compact-details'), root.getAttribute('data-fmess-compact'));

// 8. Desktop details-open flag & details-aware list max-width cap
const widthStyleEl = root.children.find((c) => c.tagName === 'STYLE' && c.textContent.includes('flex: 0 0 380px'));
check('list cap uses -360px by default and -660px when details is open', Boolean(widthStyleEl) && widthStyleEl.textContent.includes('calc(100% - 360px)') && widthStyleEl.textContent.includes('[data-fmess-details]:not([data-fmess-compact]) [data-fmess-list] { max-width: calc(100% - 660px)'), widthStyleEl?.textContent);
check('desktop mode has no data-fmess-details when details is closed', !root.hasAttribute('data-fmess-details'), root.getAttribute('data-fmess-details'));
infoBtn.click();
dispatchDoc('click', { target: infoBtn });
check('desktop mode sets data-fmess-details when details opens', root.hasAttribute('data-fmess-details'), root.getAttribute('data-fmess-details'));
infoBtn.click();
dispatchDoc('click', { target: infoBtn });
check('desktop mode clears data-fmess-details when details closes', !root.hasAttribute('data-fmess-details'), root.getAttribute('data-fmess-details'));

// 9. No chat open yet: the first click opens it, though its messages come later
const view = () => root.getAttribute('data-fmess-compact');
const noChat = () => { log.remove(); address.pathname = '/messages/'; clock += 60000; win.innerWidth = 430; dispatchWin('resize'); };
noChat();
check('no chat open shows the list', view() === 'list', view());
dispatchDoc('click', { target: row1 });
check('the list stays until the messages are there', view() === 'list', view());
address.pathname = '/messages/t/2';
clock += 300;
chatPane.append(log);
dispatchWin('resize');
check('one click opens the chat once they are', view() === 'chat', view());

// 10. A chat opened without a click in the list (Search, a notification)
backBtn.click();
address.pathname = '/messages/t/3';
dispatchWin('resize');
check('a chat opened from elsewhere shows', view() === 'chat', view());

// Search (Ctrl+K, a theme's search box) from a chat: its field is in the list
win.showCompactList();
check('searching from a chat shows the list', view() === 'list', view());
dispatchDoc('click', { target: row1 });

// 11. Another chat: its messages gone for a moment doesn't go back to the list
log.remove();
address.pathname = '/messages/t/4';
dispatchWin('resize');
check('changing chats keeps the chat pane', view() === 'chat', view());
clock += 11000;
dispatchWin('resize');
check('a chat that never loads gives the list back', view() === 'list', view());

console.log(results.join('\n'));
if (results.some((r) => r.startsWith('FAIL'))) process.exit(1);
