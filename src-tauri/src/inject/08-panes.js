  // The panes can be resized, as in the old app: drag the edge between the
  // chat list and the chat, or between the chat and its details (the pane
  // with Search), and double-click it to go back to Facebook's widths. fMess
  // keeps the widths in its settings (localStorage didn't last: it came back
  // empty after a restart).
  //
  // Below COMPACT_BREAKPOINT, single-pane compact mode (modeled on tori's
  // responsive layout) prevents Messenger's off-screen list container from
  // leaving a blank column or pushing the conversation off the right edge.
  //
  // The list is the role="navigation" beside role="main". The details are the
  // second child of the row that holds the chat (CHAT_ROW, found from the
  // messages); Facebook adds and drops them in that row as they're opened
  // and closed, and the row stays, so its widths apply as soon as they open.
  const LIST_PANE = 'data-fmess-list';
  const CHAT_ROW = 'data-fmess-chat-row';
  const RESIZING = 'data-fmess-resizing';
  const COMPACT = 'data-fmess-compact';
  const COMPACT_DETAILS = 'data-fmess-compact-details';
  const DETAILS_OPEN = 'data-fmess-details';
  const COMPACT_BREAKPOINT = 780;
  // The chat keeps at least this much room.
  const MIN_CHAT_WIDTH = 360;
  const paneWidths = { ...settings.paneWidths };
  const paneSelectors = {
    list: `html[${CHATS}]:not([${COMPACT}]) [${LIST_PANE}]`,
    details: `html[${CHATS}]:not([${COMPACT}]) [${CHAT_ROW}] > :nth-child(2)`,
  };
  let compactView = null;
  const edgeStyle = document.createElement('style');
  edgeStyle.textContent = `
    [${LIST_PANE}], [${CHAT_ROW}] > :nth-child(2) { position: relative; }
    .fmess-pane-edge { position: absolute; top: 0; bottom: 0; width: 9px; z-index: 5; cursor: col-resize; touch-action: none; }
    /* Half over the chat: the list's own scroll bar is at its edge. */
    .fmess-pane-edge[data-pane="list"] { right: -6px; }
    /* Inside the details: the chat's scroll bar is at their edge. */
    .fmess-pane-edge[data-pane="details"] { left: 0; }
    .fmess-pane-edge::after {
      content: ''; position: absolute; top: 0; bottom: 0; width: 2px;
      background: var(--primary-button-background, #0866ff);
      opacity: 0; transition: opacity 0.15s;
    }
    .fmess-pane-edge[data-pane="list"]::after { left: 5px; }
    .fmess-pane-edge[data-pane="details"]::after { left: 0; }
    .fmess-pane-edge:hover::after { opacity: 0.6; transition-delay: 0.15s; }
    .fmess-pane-edge.dragging::after { opacity: 0.6; transition-delay: 0s; }
    html[${RESIZING}], html[${RESIZING}] * { cursor: col-resize !important; -webkit-user-select: none !important; user-select: none !important; }

    /* Compact single-pane mode for narrow windows (down to 420px). */
    html[${CHATS}][${COMPACT}] .fmess-pane-edge { display: none !important; }
    html[${CHATS}][${COMPACT}] [${LIST_PANE}],
    html[${CHATS}][${COMPACT}] [role="main"],
    html[${CHATS}][${COMPACT}] [${CHAT_ROW}] {
      min-width: 0 !important;
      max-width: 100% !important;
      box-sizing: border-box !important;
    }
    html[${CHATS}][${COMPACT}="chat"] [${LIST_PANE}] { display: none !important; }
    html[${CHATS}][${COMPACT}="chat"] [role="main"] {
      display: flex !important;
      flex: 1 1 100% !important;
      width: 100% !important;
      max-width: 100% !important;
      min-width: 0 !important;
      box-shadow: none !important;
      overflow-x: hidden !important;
    }
    html[${CHATS}][${COMPACT}="chat"] [${CHAT_ROW}] > :first-child {
      flex: 1 1 100% !important;
      width: 100% !important;
      max-width: 100% !important;
      min-width: 0 !important;
    }
    html[${CHATS}][${COMPACT}="list"] [role="main"] { display: none !important; }
    html[${CHATS}][${COMPACT}="list"] [${LIST_PANE}] {
      display: flex !important;
      flex: 1 1 100% !important;
      width: 100% !important;
      max-width: 100% !important;
      min-width: 0 !important;
      transform: none !important;
      translate: none !important;
      margin-left: 0 !important;
      left: 0 !important;
      position: relative !important;
      visibility: visible !important;
      opacity: 1 !important;
    }
    html[${CHATS}][${COMPACT}="list"] [${LIST_PANE}] > div {
      transform: none !important;
      translate: none !important;
      width: 100% !important;
      max-width: 100% !important;
      min-width: 0 !important;
    }
    html[${CHATS}][${COMPACT}="chat"][${COMPACT_DETAILS}] [${CHAT_ROW}] > :first-child {
      display: none !important;
    }
    html[${CHATS}][${COMPACT}="chat"][${COMPACT_DETAILS}] [${CHAT_ROW}] > :nth-child(2) {
      display: flex !important;
      flex: 1 1 100% !important;
      width: 100% !important;
      max-width: 100% !important;
      min-width: 0 !important;
      position: relative !important;
    }
    html[${CHATS}][${COMPACT}]:not([${MEDIA}]) :is([role="dialog"], [role="menu"], [role="listbox"]) {
      max-width: calc(100vw - 16px) !important;
      box-sizing: border-box !important;
    }
    .fmess-compact-back,
    .fmess-compact-details-back {
      display: none;
      align-items: center;
      justify-content: center;
      width: 36px;
      height: 36px;
      padding: 0;
      border: 0;
      border-radius: 50%;
      background: transparent;
      color: var(--mwp-header-button-color, var(--primary-icon, inherit));
      cursor: pointer;
      flex: 0 0 36px;
    }
    .fmess-compact-back:hover,
    .fmess-compact-details-back:hover {
      background: var(--hover-overlay, rgba(128, 128, 128, 0.15));
    }
    .fmess-compact-back svg,
    .fmess-compact-details-back svg {
      width: 22px;
      height: 22px;
    }
    html[${CHATS}][${COMPACT}="chat"] .fmess-compact-back {
      display: inline-flex;
      margin-right: 4px;
    }
    html[${CHATS}][${COMPACT}="chat"] .fmess-compact-back[hidden] {
      display: none !important;
    }
    html[${CHATS}][${COMPACT}="chat"][${COMPACT_DETAILS}] .fmess-compact-details-back {
      display: inline-flex;
      position: absolute;
      top: 14px;
      left: 12px;
      z-index: 6;
    }
  `;
  withRoot((root) => root.append(edgeStyle));
  const widthStyle = document.createElement('style');
  // A set width doesn't shrink with the window (it would stop following the
  // pointer near the limit); instead it is capped so the chat keeps its room,
  // and the details theirs (Facebook's minimum, 300) only when details is open.
  const paneCap = (pane) =>
    pane === 'list' && document.documentElement?.hasAttribute(DETAILS_OPEN)
      ? `calc(100% - ${MIN_CHAT_WIDTH + 300}px)`
      : `calc(100% - ${MIN_CHAT_WIDTH}px)`;
  const paneWidthRule = (pane, width) => {
    const base = `${paneSelectors[pane]} { flex: 0 0 ${width}px !important; width: ${width}px !important; max-width: calc(100% - ${MIN_CHAT_WIDTH}px) !important; }`;
    if (pane !== 'list') return base;
    return `${base}\nhtml[${CHATS}][${DETAILS_OPEN}]:not([${COMPACT}]) [${LIST_PANE}] { max-width: calc(100% - ${MIN_CHAT_WIDTH + 300}px) !important; }`;
  };
  const showPaneWidths = () => {
    widthStyle.textContent = Object.entries(paneWidths)
      .filter(([pane, width]) => paneSelectors[pane] && width > 0)
      .map(([pane, width]) => paneWidthRule(pane, width))
      .join('\n');
  };
  showPaneWidths();
  withRoot((root) => root.append(widthStyle));
  const savePaneWidths = () => {
    showPaneWidths();
    window.__TAURI_INTERNALS__?.invoke('set_pane_widths', { widths: paneWidths }).catch(() => {});
  };

  const BACK_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.42-1.41L7.83 13H20v-2Z"/></svg>';
  const backLabel = () => (typeof language !== 'undefined' && language === 'vi' ? 'Quay lại danh sách chat' : 'Back to chats');
  const compactBack = document.createElement('button');
  compactBack.type = 'button';
  compactBack.className = 'fmess-compact-back';
  compactBack.innerHTML = BACK_ICON;
  compactBack.addEventListener('click', (event) => {
    event.preventDefault();
    event.stopPropagation();
    compactView = 'list';
    syncCompact();
  });
  const compactDetailsBack = document.createElement('button');
  compactDetailsBack.type = 'button';
  compactDetailsBack.className = 'fmess-compact-details-back';
  compactDetailsBack.innerHTML = BACK_ICON;
  compactDetailsBack.addEventListener('click', (event) => {
    event.preventDefault();
    event.stopPropagation();
    document.querySelector('[data-fmess-ui="info"]')?.click();
    setTimeout(syncCompact, 60);
  });

  const nativeBackButton = (header) => {
    if (!header) return null;
    const title = header.querySelector('h1, h2, h3');
    const titleLeft = title?.getBoundingClientRect().left ?? Number.POSITIVE_INFINITY;
    for (const btn of header.querySelectorAll('[role="button"], a[role="link"]')) {
      if (btn === compactBack || btn.classList?.contains('fmess-compact-back')) continue;
      if (btn.querySelector('img, svg image')) continue;
      if (!btn.querySelector('svg')) continue;
      const box = btn.getBoundingClientRect();
      if (box.width <= 0 || box.height <= 0) continue;
      if (box.right <= titleLeft + 8) return btn;
    }
    return null;
  };
  // The header's first line: the box that holds both the name and the buttons.
  // The header itself stacks its lines (the chat's, then a pinned message), so
  // a button put straight into it would take a line of its own.
  const headerLine = (header) => {
    const title = header.querySelector('h1, h2, h3');
    let line = title && header.querySelector('[data-fmess-ui="info"], [data-fmess-ui="video-call"], [data-fmess-ui="audio-call"]');
    while (line && line !== header && !line.contains(title)) line = line.parentElement;
    return line || header;
  };
  const visibleOverlay = () =>
    [...document.querySelectorAll('[role="dialog"], [role="menu"], [role="listbox"]')].some((el) => {
      const box = el.getBoundingClientRect();
      if (box.width <= 1 || box.height <= 1) return false;
      const st = getComputedStyle(el);
      return st.display !== 'none' && st.visibility !== 'hidden';
    });
  // A chat just opened (clicked in the list, or from Search, a notification, a
  // shortcut: the address changes) has no messages for a moment: that is not
  // "no chat open". The pane shown stays until they are there.
  const OPENING_MS = 10000;
  let compactOpened = -Infinity;
  let compactThread = null;
  const openCompactChat = () => {
    compactView = 'chat';
    compactOpened = performance.now();
  };
  // Search's field is in the list: a narrow window showing a chat goes back to
  // the list first (Ctrl+K, a theme's search box).
  const showCompactList = () => {
    if (compactView !== 'chat') return;
    compactView = 'list';
    syncCompact();
  };
  const syncCompact = () => {
    const root = document.documentElement;
    if (!root) return;
    if (window.opener || !onChatsPage()) {
      root.removeAttribute(COMPACT);
      root.removeAttribute(COMPACT_DETAILS);
      root.removeAttribute(DETAILS_OPEN);
      compactBack.remove();
      compactDetailsBack.remove();
      compactView = null;
      return;
    }
    const thread = location.pathname.match(/\/t\/([^/]+)/)?.[1] ?? null;
    if (thread !== compactThread) {
      compactThread = thread;
      if (thread) openCompactChat();
    }
    const isCompact = window.innerWidth <= COMPACT_BREAKPOINT;
    if (!isCompact) {
      root.removeAttribute(COMPACT);
      root.removeAttribute(COMPACT_DETAILS);
      compactBack.hidden = true;
      compactDetailsBack.remove();
      return;
    }
    const main = document.querySelector('[role="main"]');
    const hasLog = Boolean(main?.querySelector('[role="log"]'));
    if (compactView !== 'list' && compactView !== 'chat') {
      compactView = hasLog ? 'chat' : 'list';
    }
    const opening = !hasLog && compactView === 'chat' && performance.now() - compactOpened < OPENING_MS;
    if (!hasLog && compactView === 'chat' && !opening) {
      compactView = 'list';
    }
    root.setAttribute(COMPACT, opening ? (root.getAttribute(COMPACT) ?? 'list') : compactView);
    const label = backLabel();
    compactBack.setAttribute('aria-label', label);
    compactBack.setAttribute('title', label);
    compactDetailsBack.setAttribute('aria-label', label);
    compactDetailsBack.setAttribute('title', label);

    const header = main?.querySelector('[data-fmess-ui="chat-header"]');
    if (compactView === 'chat' && header) {
      const hasNative = Boolean(nativeBackButton(header));
      compactBack.hidden = hasNative;
      const line = headerLine(header);
      if (!hasNative && compactBack.parentElement !== line) line.prepend(compactBack);
    } else {
      compactBack.hidden = true;
    }

    const row = chatRow();
    const log = main?.querySelector('[role="log"]');
    const details = row?.contains(log) && row.children.length > 1 ? row.children[1] : null;
    const showDetails = compactView === 'chat' && Boolean(details);
    root.toggleAttribute(COMPACT_DETAILS, showDetails);
    if (showDetails && details) {
      if (compactDetailsBack.parentElement !== details) details.prepend(compactDetailsBack);
    } else {
      compactDetailsBack.remove();
    }
  };

  const chatRow = () => document.querySelector(`[${CHAT_ROW}]`);
  const startPaneDrag = (event, edge) => {
    if (event.button !== 0 || document.documentElement.hasAttribute(COMPACT)) return;
    const pane = edge.dataset.pane;
    const el = edge.parentElement;
    if (!el) return;
    event.preventDefault();
    event.stopPropagation();
    try {
      edge.setPointerCapture(event.pointerId);
    } catch {}
    const startX = event.clientX;
    const startWidth = el.getBoundingClientRect().width;
    // The chat is the row's first child, or all of role="main" without details.
    const chat = chatRow()?.firstElementChild ?? document.querySelector('[role="main"]');
    const room = Math.max(0, (chat?.getBoundingClientRect().width ?? 0) - MIN_CHAT_WIDTH);
    const min = parseFloat(getComputedStyle(el).minWidth) || 0;
    const max = Math.max(min, startWidth + room);
    const direction = pane === 'details' ? -1 : 1;
    let width = startWidth;
    let frame = 0;
    document.documentElement.setAttribute(RESIZING, '');
    edge.classList.add('dragging');
    // While dragging, only the pane's own style changes, not a style sheet
    // (which would have the whole page's style worked out again each frame).
    const move = (moveEvent) => {
      width = Math.round(Math.min(max, Math.max(min, startWidth + direction * (moveEvent.clientX - startX))));
      frame ||= requestAnimationFrame(() => {
        frame = 0;
        el.style.setProperty('flex', `0 0 ${width}px`, 'important');
        el.style.setProperty('width', `${width}px`, 'important');
        el.style.setProperty('max-width', paneCap(pane), 'important');
      });
    };
    const end = () => {
      edge.removeEventListener('pointermove', move);
      edge.removeEventListener('lostpointercapture', end);
      cancelAnimationFrame(frame);
      document.documentElement.removeAttribute(RESIZING);
      edge.classList.remove('dragging');
      if (width !== startWidth) {
        paneWidths[pane] = width;
        savePaneWidths();
      }
      for (const prop of ['flex', 'width', 'max-width']) el.style.removeProperty(prop);
    };
    edge.addEventListener('pointermove', move);
    edge.addEventListener('lostpointercapture', end);
  };
  const paneEdge = (pane) => {
    const edge = document.createElement('div');
    edge.className = 'fmess-pane-edge';
    edge.dataset.pane = pane;
    edge.addEventListener('pointerdown', (event) => startPaneDrag(event, edge));
    edge.addEventListener('dblclick', (event) => {
      event.stopPropagation();
      paneWidths[pane] = null;
      savePaneWidths();
    });
    return edge;
  };
  const listEdge = paneEdge('list');
  const detailsEdge = paneEdge('details');
  // The row whose first child holds the messages and whose second is a pane
  // of its own (Facebook gives the details a minimum width).
  const findChatRow = (log, main) => {
    for (let el = log; el && el !== main; el = el.parentElement) {
      const row = el.parentElement;
      if (!row || row.children.length < 2 || row.firstElementChild !== el) continue;
      const details = el.nextElementSibling;
      const style = getComputedStyle(row);
      if (style.display === 'flex' && style.flexDirection === 'row' && parseFloat(getComputedStyle(details).minWidth) >= 200) return row;
    }
    return null;
  };
  let searchedLog = null;
  const syncPanes = () => {
    if (window.opener || !onChatsPage()) {
      syncCompact();
      return;
    }
    const main = document.querySelector('[role="main"]');
    const list = main?.parentElement?.querySelector(':scope > [role="navigation"]');
    if (list && !list.hasAttribute(LIST_PANE)) {
      document.querySelector(`[${LIST_PANE}]`)?.removeAttribute(LIST_PANE);
      list.setAttribute(LIST_PANE, '');
    }
    if (list && listEdge.parentElement !== list) list.append(listEdge);
    const log = main?.querySelector('[role="log"]');
    let row = chatRow();
    // Looked for until the details have been open once; finding the row
    // reads styles, so not every second: once per chat, then after a click
    // or a resize (either can open the details).
    if (log && !row?.contains(log) && log !== searchedLog) {
      searchedLog = log;
      const found = findChatRow(log, main);
      if (found) {
        row?.removeAttribute(CHAT_ROW);
        found.setAttribute(CHAT_ROW, '');
        row = found;
      }
    }
    const details = row?.contains(log) && row.children.length > 1 ? row.children[1] : null;
    document.documentElement?.toggleAttribute(DETAILS_OPEN, Boolean(details));
    if (details && detailsEdge.parentElement !== details) details.append(detailsEdge);
    else if (!details) detailsEdge.remove();
    markUi(main, list, log, details);
    syncCompact();
  };
  setInterval(syncPanes, 1000);
  // Keep initial [data-fmess-list] / header marks and compact mode immediate
  // without waiting for the first 1-second interval tick.
  let paneFrame = 0;
  const scheduleSyncPanes = () => {
    paneFrame ||= requestAnimationFrame(() => {
      paneFrame = 0;
      syncPanes();
    });
  };
  if (typeof MutationObserver !== 'undefined') {
    const paneObserver = new MutationObserver(() => {
      if (window.opener || !onChatsPage()) return;
      const list = document.querySelector(`[${LIST_PANE}]`);
      const header = document.querySelector('[data-fmess-ui="chat-header"]');
      if (!list?.isConnected || !header?.isConnected) scheduleSyncPanes();
    });
    withRoot((root) => paneObserver.observe(root, { childList: true, subtree: true }));
  }
  scheduleSyncPanes();
  if (document.readyState === 'loading' && document.addEventListener) {
    document.addEventListener('DOMContentLoaded', scheduleSyncPanes, { once: true });
  }
  // Opening a chat or its details is a click; look again once it has drawn.
  document.addEventListener(
    'click',
    (event) => {
      if (document.documentElement?.hasAttribute(COMPACT) && event.target instanceof Element) {
        const row = event.target.closest(`[${LIST_PANE}] [role="row"]`);
        if (row && !event.target.closest('[aria-haspopup="menu"]')) {
          openCompactChat();
          syncCompact();
        } else {
          const header = event.target.closest('[data-fmess-ui="chat-header"]');
          const back = header && nativeBackButton(header);
          if (back && (back === event.target || back.contains(event.target))) {
            compactView = 'list';
            syncCompact();
          }
        }
      }
      searchedLog = null;
      setTimeout(syncPanes, 50);
      setTimeout(syncPanes, 400);
    },
    { capture: true, passive: true },
  );
  document.addEventListener(
    'keydown',
    (event) => {
      const root = document.documentElement;
      if (!root?.hasAttribute(COMPACT) || event.defaultPrevented || event.isComposing) return;
      if (event.key !== 'Escape' || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      if (root.hasAttribute(MEDIA) || visibleOverlay()) return;
      if (root.hasAttribute(COMPACT_DETAILS)) {
        const info = document.querySelector('[data-fmess-ui="info"]');
        if (info) {
          event.preventDefault();
          event.stopPropagation();
          info.click();
          setTimeout(syncCompact, 60);
        }
        return;
      }
      if (compactView === 'chat' && !document.querySelector('[data-fmess-ui="edit-composer"]')) {
        const box = document.querySelector('[data-fmess-ui="composer"] [role="textbox"]');
        if (!box || !box.textContent.trim()) {
          event.preventDefault();
          event.stopPropagation();
          compactView = 'list';
          syncCompact();
        }
      }
    },
    true,
  );
  window.addEventListener(
    'resize',
    () => {
      searchedLog = null;
      syncPanes();
    },
    { passive: true },
  );
