  // Keyboard shortcuts in the spirit of the old desktop app (it showed
  // "Search (⌘K)"). Selectors avoid aria-labels, which Facebook translates.
  const isMac = /Mac/.test(navigator.platform);
  const isVisible = (el) => {
    if (!el) return false;
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  };
  const chatLinks = () =>
    [...document.querySelectorAll('[role="grid"] [role="row"] a[href*="/messages/"]')].filter(isVisible);
  const shortcuts = {
    search() {
      showCompactList();
      const inputs = [...document.querySelectorAll('input[type="search"]')];
      // A theme may fold the chat list's field away until it is used (see the
      // search box below).
      const input = inputs.find(isVisible) ?? inputs.find((el) => el.closest('[role="navigation"]'));
      input?.focus();
      input?.select();
    },
    newMessage() {
      document.querySelector('a[href="/messages/new/"]')?.click();
    },
    openChat(index) {
      chatLinks()[index]?.click();
    },
    moveChat(step) {
      const links = chatLinks();
      const current = links.findIndex((link) => new URL(link.href).pathname === location.pathname);
      links[Math.max(0, Math.min(links.length - 1, current + step))]?.click();
    },
  };
  // The list of shortcuts (Ctrl+/, ⌘/, or Help on macOS; #59): Windows and
  // Linux have no menu bar to find them in. Closed by the same keys, Escape, ×
  // or a click beside it. Colours of its own: themes change Messenger's.
  const HELP = 'fmess-shortcuts';
  const helpRows = () => {
    const primary = isMac ? '⌘' : 'Ctrl';
    const shift = isMac ? '⇧' : 'Shift';
    const tab = [isMac ? '⌃' : 'Ctrl', 'Tab'];
    return [
      [say('Search chats', 'Tìm kiếm đoạn chat'), [primary, 'K']],
      [say('New message', 'Tin nhắn mới'), [primary, 'N']],
      [say('Open the 1st … 9th chat', 'Mở đoạn chat thứ 1 … 9'), [primary, '1 … 9']],
      [say('Next chat', 'Đoạn chat tiếp theo'), tab],
      [say('Previous chat', 'Đoạn chat trước'), [tab[0], shift, 'Tab']],
      [say('Back to the chat list', 'Về danh sách chat'), [primary, shift, 'H']],
      [say('Reload', 'Tải lại'), [primary, 'R']],
      [say('Zoom in / out / actual size', 'Phóng to / thu nhỏ / mặc định'), [primary, '+  −  0']],
      ...(isMac ? [] : [[say('Full screen', 'Toàn màn hình'), ['F11']]]),
      [say('Settings', 'Cài đặt'), [primary, ',']],
      [say('This list', 'Bảng phím tắt này'), [primary, '/']],
    ];
  };
  const helpStyle = document.createElement('style');
  helpStyle.textContent = `
    #${HELP} { position: fixed; inset: 0; z-index: 2147483646; display: flex; align-items: center; justify-content: center; padding: 16px; box-sizing: border-box; background: rgba(0, 0, 0, 0.45); color: #1c1e21; font: 14px/20px system-ui, -apple-system, "Segoe UI", sans-serif; }
    #${HELP} > div { width: 420px; max-width: 100%; max-height: 100%; overflow: auto; box-sizing: border-box; padding: 16px 20px; border-radius: 12px; background: #fff; box-shadow: 0 12px 40px rgba(0, 0, 0, 0.35); outline: none; }
    #${HELP} header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 6px; }
    #${HELP} h2 { margin: 0; font-size: 17px; font-weight: 600; color: inherit; }
    #${HELP} button { width: 28px; height: 28px; padding: 0; border: 0; border-radius: 50%; background: transparent; color: inherit; font-size: 18px; line-height: 28px; cursor: pointer; }
    #${HELP} button:hover { background: rgba(128, 128, 128, 0.2); }
    #${HELP} dl { margin: 0; }
    #${HELP} dl > div { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 6px 0; }
    /* Facebook gives dt and dd dark colours of its own. */
    #${HELP} dt, #${HELP} dd { margin: 0; color: inherit; }
    #${HELP} dd { display: flex; flex: none; gap: 4px; }
    #${HELP} kbd { min-width: 14px; padding: 1px 7px; border: 1px solid rgba(128, 128, 128, 0.4); border-radius: 5px; background: rgba(128, 128, 128, 0.12); color: inherit; font: inherit; font-size: 12px; text-align: center; white-space: pre; }
    html[data-fmess-dark] #${HELP} { color: #e4e6eb; }
    html[data-fmess-dark] #${HELP} > div { background: #242526; }
  `;
  let helpFrom = null;
  const closeHelp = () => {
    const help = document.getElementById(HELP);
    if (!help) return false;
    help.remove();
    helpStyle.remove();
    // Back to where the cursor was, as if the list had never been there.
    if (helpFrom?.isConnected) helpFrom.focus?.();
    helpFrom = null;
    return true;
  };
  const make = (tag, text, ...children) => {
    const el = document.createElement(tag);
    if (text) el.textContent = text;
    el.append(...children);
    return el;
  };
  const toggleHelp = () => {
    if (closeHelp() || window.opener || !document.body) return;
    helpFrom = document.activeElement;
    const close = make('button', '×');
    close.type = 'button';
    close.setAttribute('aria-label', say('Close', 'Đóng'));
    const title = make('h2', say('Keyboard shortcuts', 'Phím tắt'));
    title.id = `${HELP}-title`;
    const rows = helpRows().map(([what, keys]) => make('div', '', make('dt', what), make('dd', '', ...keys.map((key) => make('kbd', key)))));
    const card = make('div', '', make('header', '', title, close), make('dl', '', ...rows));
    card.tabIndex = -1;
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-modal', 'true');
    card.setAttribute('aria-labelledby', title.id);
    const help = make('div', '', card);
    help.id = HELP;
    help.addEventListener('click', (event) => (event.target === help || event.target === close) && closeHelp());
    document.documentElement.append(helpStyle);
    document.body.append(help);
    card.focus();
  };
  // First of fMess's key listeners: while the list is open it has the keyboard.
  window.addEventListener(
    'keydown',
    (event) => {
      const primary = isMac ? event.metaKey && !event.ctrlKey : event.ctrlKey && !event.metaKey;
      // By the key's character: "/" is Shift+7 on some keyboards, and Slash's place another key.
      const asks = primary && !event.altKey && (event.key === '/' || event.key === '?');
      const open = Boolean(document.getElementById(HELP));
      if (!asks && !open) return;
      // ⌘ or Ctrl on its own is the start of a shortcut, maybe the one that closes the list.
      if (['Control', 'Meta', 'Shift', 'Alt'].includes(event.key)) return;
      if (asks) {
        if (window.opener) return;
        if (!event.repeat) toggleHelp();
      } else if (event.key === 'Escape') closeHelp();
      else if (event.key === 'Tab') document.querySelector(`#${HELP} button`)?.focus();
      else if (event.key === 'Enter' || event.key === ' ' || event.key.startsWith('Arrow') || event.key.startsWith('Page')) {
        // The × and scrolling the list keep these; the page doesn't get them.
        event.stopImmediatePropagation();
        return;
      } else return void (event.ctrlKey || event.metaKey ? closeHelp() : event.stopImmediatePropagation());
      event.preventDefault();
      event.stopImmediatePropagation();
    },
    true,
  );
  // Also called from fMess's menu bar on macOS.
  window.__fmessShortcut = (name, arg) => (name === 'help' ? toggleHelp() : onChatsPage() && shortcuts[name]?.(arg));
  // The menu bar's shortcuts (menu.rs), by key, with Ctrl.
  const MENU_KEYS = {
    Comma: 'settings',
    Equal: 'zoom-in',
    NumpadAdd: 'zoom-in',
    Minus: 'zoom-out',
    NumpadSubtract: 'zoom-out',
    Digit0: 'zoom-reset',
    Numpad0: 'zoom-reset',
    KeyR: 'reload',
    BracketLeft: 'back',
    BracketRight: 'forward',
  };
  // With Ctrl+Shift (Ctrl+Shift+= is Ctrl++ on most keyboards).
  const MENU_SHIFT_KEYS = { KeyH: 'messages', Equal: 'zoom-in' };
  // Messenger keeps a 0x0 hidden role="dialog" in the DOM at baseline.
  const hasVisibleOverlay = () =>
    [...document.querySelectorAll('[role="dialog"], [role="menu"], [role="listbox"]')].some(isVisible);
  const findComposer = (startTextbox) => {
    const boxes = startTextbox
      ? [startTextbox]
      : [...document.querySelectorAll('[role="main"] [role="textbox"][contenteditable="true"]')].filter(isVisible);
    for (const textbox of boxes) {
      const main = textbox.closest('[role="main"]');
      if (!main) continue;
      const region = textbox.closest('[role="region"]');
      const log = main.querySelector('[role="log"]');
      if (region && main.contains(region) && (!log || !region.contains(log))) return { region, textbox };
    }
    return null;
  };
  const canRestoreFocus = (active, container) =>
    !active ||
    active === document.body ||
    active === document.documentElement ||
    container?.contains(active) ||
    Boolean(
      active.closest?.('[role="main"]') &&
        active.matches?.('[data-scope="messages_table"], [role="row"], [role="gridcell"], [role="grid"], [role="log"]'),
    );
  let stopPickerFocusGuard = null;
  // Escape cancels a voice clip being recorded or replayed, or discards an
  // active reply from the composer. Pictures, dialogs, menus, and popups keep
  // Escape for themselves.
  window.addEventListener(
    'keydown',
    (event) => {
      if (
        event.key !== 'Escape' ||
        !event.isTrusted ||
        event.ctrlKey ||
        event.altKey ||
        event.metaKey ||
        event.shiftKey ||
        event.repeat ||
        event.isComposing ||
        event.keyCode === 229 ||
        event.defaultPrevented
      )
        return;
      if (isViewerOpen()) return;
      if (hasVisibleOverlay()) {
        const composer = findComposer();
        const trigger = composer?.region.querySelector('[role="button"][aria-expanded="true"]');
        if (trigger && typeof requestAnimationFrame === 'function') {
          const { textbox } = composer;
          const openActive = document.activeElement;
          const fromOverlay = Boolean(openActive?.closest?.('[role="dialog"], [role="menu"]'));
          stopPickerFocusGuard?.();
          const deadline = Date.now() + 250;
          let rafId = 0;
          let timer = 0;
          let stopped = false;
          let watchingBounce = false;
          const stop = () => {
            if (stopped) return;
            stopped = true;
            if (rafId && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(rafId);
            rafId = 0;
            clearTimeout(timer);
            window.removeEventListener('focusin', onFocusIn, true);
            window.removeEventListener('pointerdown', stop, true);
            window.removeEventListener('keydown', onKeyDown, true);
            if (stopPickerFocusGuard === stop) stopPickerFocusGuard = null;
          };
          const onKeyDown = (e) => {
            if (watchingBounce || e.key !== 'Escape') stop();
          };
          const onFocusIn = (e) => {
            if (e.target !== trigger) return;
            stop();
            if (!hasVisibleOverlay() && textbox.isConnected && isVisible(textbox)) textbox.focus();
          };
          const watchTriggerBounce = () => {
            watchingBounce = true;
            window.addEventListener('focusin', onFocusIn, true);
            timer = setTimeout(stop, 150);
          };
          const restoreFocus = () => {
            rafId = 0;
            if (stopped) return;
            if (hasVisibleOverlay() || (trigger.isConnected && trigger.getAttribute('aria-expanded') === 'true')) {
              if (Date.now() < deadline) rafId = requestAnimationFrame(restoreFocus);
              else stop();
              return;
            }
            if (!textbox.isConnected || !isVisible(textbox)) {
              stop();
              return;
            }
            const active = document.activeElement;
            if (textbox.contains(active)) {
              watchTriggerBounce();
              return;
            }
            if ((fromOverlay && active === openActive) || !isVisible(active) || canRestoreFocus(active, trigger)) {
              textbox.focus();
              watchTriggerBounce();
            } else {
              stop();
            }
          };
          stopPickerFocusGuard = stop;
          window.addEventListener('pointerdown', stop, true);
          window.addEventListener('keydown', onKeyDown, true);
          rafId = requestAnimationFrame(restoreFocus);
        }
        return;
      }
      const cancel = [...document.querySelectorAll('[data-fmess-ui="record-cancel"]')].find(isVisible);
      if (cancel) {
        event.preventDefault();
        event.stopPropagation();
        cancel.click();
        return;
      }
      const activeTextbox = document.activeElement?.closest?.('[role="textbox"][contenteditable="true"]');
      const composer = activeTextbox && findComposer(activeTextbox);
      if (!composer) return;
      const { region, textbox } = composer;
      if (textbox.getAttribute('aria-expanded') === 'true' || textbox.getAttribute('aria-activedescendant')) return;
      const bar = region.previousElementSibling;
      if (!isVisible(bar)) return;
      const title = bar.querySelector('h3')?.parentElement;
      if (!title || title === bar || title.parentElement === bar) return;
      const closeBtn = [...bar.querySelectorAll('[role="button"]')].filter(isVisible).at(-1);
      if (!closeBtn) return;
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      closeBtn.click();
      const keepFocus = () => {
        if (!textbox.isConnected || textbox.contains(document.activeElement)) return;
        if (canRestoreFocus(document.activeElement, bar)) textbox.focus();
      };
      keepFocus();
      if (typeof requestAnimationFrame === 'function') requestAnimationFrame(keepFocus);
    },
    true,
  );
  window.addEventListener(
    'keydown',
    (event) => {
      if (!isMac && !event.ctrlKey && !event.altKey && !event.metaKey && !event.shiftKey && event.code === 'F11') {
        event.preventDefault();
        event.stopPropagation();
        invoke('menu_shortcut', { id: 'toggle-fullscreen' }).catch(() => {});
        return;
      }
      const primary = isMac ? event.metaKey : event.ctrlKey;
      let action = null;
      if (primary && !event.shiftKey && !event.altKey && event.code === 'KeyK') action = ['search'];
      else if (primary && !event.shiftKey && !event.altKey && event.code === 'KeyN') action = ['newMessage'];
      else if (primary && !event.shiftKey && !event.altKey && /^Digit[1-9]$/.test(event.code))
        action = ['openChat', Number(event.code.slice(5)) - 1];
      else if (primary && event.shiftKey && event.code === 'BracketRight') action = ['moveChat', 1];
      else if (primary && event.shiftKey && event.code === 'BracketLeft') action = ['moveChat', -1];
      else if (event.ctrlKey && event.code === 'Tab') action = ['moveChat', event.shiftKey ? -1 : 1];
      if (!action && !isMac && event.ctrlKey && !event.altKey && !event.metaKey) {
        // Windows and Linux have no menu bar, so its shortcuts start here.
        const menu = event.shiftKey ? MENU_SHIFT_KEYS[event.code] : MENU_KEYS[event.code];
        if (menu) {
          event.preventDefault();
          event.stopPropagation();
          invoke('menu_shortcut', { id: menu }).catch(() => {});
          return;
        }
      }
      if (!action || !onChatsPage()) return;
      event.preventDefault();
      event.stopPropagation();
      shortcuts[action[0]](action[1]);
    },
    true,
  );

