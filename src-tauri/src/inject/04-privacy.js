  // Privacy (fMess Settings): don't let people see that you're typing.
  //
  // Messenger sends requests over the /ws/lightspeed WebSocket. A frame holds
  // parts: a type byte and a 2-byte stream id, then, except in the part that
  // closes a stream (0x0e), a 3-byte length and that many bytes; all little
  // endian. Each request has a stream of its own, and its data part (0x0d) is
  // two flag bytes and the request as JSON, nesting more JSON in strings.
  // Requests are edited rather than dropped, so every stream still gets its
  // answer and nothing is retried: typing (type 4, label "3") says
  // is_typing 0. Typing in encrypted chats goes to Messenger's worker instead
  // (sendChatStateFromComposer) and is edited on its way there.
  const privacy = { blockTyping: Boolean(settings.blockTyping), hideAvatars: false, redactMode: false };

  // Privacy (fMess Settings): people's pictures as WhatsApp WDS two-tone
  // silhouette avatars (modeled on tori's chat-avatars.js), for screens others
  // can see. A person's picture in the chat list, the chat's header, beside
  // messages and in the details becomes a soft coloured circle with a person
  // (or group) silhouette glyph whose colour follows the name and adapts to
  // Light/Dark mode; one whose name fMess can't tell (the small "seen"
  // pictures) uses the WDS gray pair. Composite two-image group avatars are
  // collapsed into a single round group silhouette. Pictures there are hidden
  // until fMess has looked at them, so a photo never shows for a moment;
  // those that aren't people's (photos sent) are let through.
  const AVATARS_HIDDEN = 'data-fmess-hide-avatars';
  const AVATAR = 'data-fmess-avatar';
  const AVATAR_GROUP = 'data-fmess-group-bg';
  const AVATAR_PLACES = ':is([role="navigation"] [role="row"], [data-fmess-ui="chat-header"], [role="log"], [data-fmess-ui="details"])';
  const AVATAR_SELECTOR = `${AVATAR_PLACES} :is(img:not([src*="emoji.php"]), svg image):not([${AVATAR}])`;
  // Exact WDS profile photo (surface, content) pairs from live WhatsApp Beta.
  const AVATAR_PALETTES = {
    light: [
      ['#FFDAE7', '#D42A66'], // pink
      ['#CAECFA', '#027EB5'], // sky-blue
      ['#FFF0D4', '#9D6C2C'], // yellow
      ['#E8E0FF', '#5E47DE'], // purple
      ['#CBF2EE', '#028377'], // teal
      ['#FEE2D8', '#C4532D'], // orange
      ['#D2E8FE', '#0063CB'], // cobalt
      ['#F4DED1', '#855538'], // brown
      ['#FBD8DC', '#B80531'], // red
      ['#D9FDD3', '#1B8755'], // green
    ],
    dark: [
      ['#36192A', '#FF72A1'], // pink
      ['#092C3D', '#53BDEB'], // sky-blue
      ['#362C1F', '#FFD279'], // yellow
      ['#242447', '#A791FF'], // purple
      ['#092D2F', '#42C7B8'], // teal
      ['#35221E', '#FC9775'], // orange
      ['#092642', '#53A6FD'], // cobalt
      ['#35271E', '#DBA685'], // brown
      ['#321622', '#FB5061'], // red
      ['#103529', '#25D366'], // green
    ],
  };
  const AVATAR_GRAY = {
    light: ['#EEEEEE', '#757778'],
    dark: ['#242626', '#BDBDBD'],
  };
  // Official WhatsApp Beta ic-group-filled path and matching WDS person glyph.
  const AVATAR_GLYPHS = {
    person:
      "<circle cx='12' cy='8' r='4'/><path d='M4 18.2c0-.66.18-1.26.52-1.78a3.2 3.2 0 0 1 1.32-1.2C7.66 14.37 9.75 14 12 14s4.34.37 6.16 1.22c.56.26 1.01.67 1.32 1.2.34.52.52 1.12.52 1.78v.8c0 .55-.2 1.02-.59 1.41-.39.4-.86.59-1.41.59H6c-.55 0-1.02-.2-1.41-.59A1.93 1.93 0 0 1 4 19v-.8Z'/>",
    group:
      "<path d='M1 17.2c0-.57.15-1.09.44-1.56a2.9 2.9 0 0 1 1.16-1.09 13.76 13.76 0 0 1 9.65-1.16c1.07.26 2.12.64 3.15 1.16.48.25.87.61 1.16 1.09.3.47.44 1 .44 1.56v.8c0 .55-.2 1.02-.59 1.41-.39.4-.86.59-1.41.59H3c-.55 0-1.02-.2-1.41-.59-.4-.39-.59-.86-.59-1.41v-.8ZM18.45 20a3.65 3.65 0 0 0 .55-2v-1a4 4 0 0 0-.61-2.11 5.4 5.4 0 0 0-1.74-1.74 12.61 12.61 0 0 1 4.5 1.4c.6.33 1.06.7 1.38 1.11.31.41.47.86.47 1.34v1c0 .55-.2 1.02-.59 1.41-.39.4-.86.59-1.41.59h-2.55ZM9 12a3.9 3.9 0 0 1-2.83-1.18A3.85 3.85 0 0 1 5 8c0-1.1.4-2.04 1.17-2.83A3.85 3.85 0 0 1 9 4c1.1 0 2.04.4 2.82 1.17A3.85 3.85 0 0 1 13 8c0 1.1-.4 2.04-1.18 2.82A3.85 3.85 0 0 1 9 12Zm10-4c0 1.1-.4 2.04-1.18 2.82a3.85 3.85 0 0 1-3.52 1.12 6.13 6.13 0 0 1-.7-.14A5.95 5.95 0 0 0 15 8a5.76 5.76 0 0 0-1.4-3.8c.23-.08.47-.14.7-.16.23-.03.47-.04.7-.04 1.1 0 2.04.4 2.82 1.17A3.85 3.85 0 0 1 19 8Z'/>",
  };
  const avatarStyle = document.createElement('style');
  avatarStyle.textContent = `
    html[${AVATARS_HIDDEN}] ${AVATAR_PLACES} :is(img:not([src*="emoji.php"]), svg image):not([${AVATAR}]) { visibility: hidden !important; }
    html[${AVATARS_HIDDEN}] [${AVATAR}="group-hidden"] { visibility: hidden !important; }
    html[${AVATARS_HIDDEN}] [${AVATAR_GROUP}] {
      position: relative !important;
      border-radius: 50% !important;
      overflow: hidden !important;
    }
    html[${AVATARS_HIDDEN}] [${AVATAR_GROUP}]::after {
      content: '';
      position: absolute;
      inset: 0;
      border-radius: 50%;
      background-image: var(--fmess-group-url);
      background-size: 100% 100%;
      background-position: center;
      background-repeat: no-repeat;
      pointer-events: none;
      z-index: 2;
    }
  `;
  withRoot((root) => root.append(avatarStyle));
  const isAvatarDark = () =>
    Boolean(document.documentElement?.hasAttribute('data-fmess-dark') || document.documentElement?.classList?.contains('__fb-dark-mode'));
  const avatarColorPair = (name, dark) => {
    const mode = dark ? 'dark' : 'light';
    const trimmed = String(name ?? '').trim();
    if (!trimmed) return AVATAR_GRAY[mode];
    const palette = AVATAR_PALETTES[mode];
    let hash = 0x811c9dc5;
    for (const c of trimmed) {
      hash ^= c.codePointAt(0);
      hash = Math.imul(hash, 0x01000193) >>> 0;
    }
    return palette[hash % palette.length];
  };
  const initialPictures = new Map();
  const initialPicture = (name, kind = 'person') => {
    const dark = isAvatarDark();
    const role = kind === 'group' ? 'group' : 'person';
    const [surface, content] = avatarColorPair(name, dark);
    const key = `${dark ? 'd' : 'l'}:${role}:${surface}:${content}`;
    if (!initialPictures.has(key)) {
      const transform = role === 'group' ? 'translate(9 9) scale(0.92)' : 'translate(10.5 10.5) scale(0.79)';
      const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'><circle cx='20' cy='20' r='20' fill='${surface}'/><g transform='${transform}' fill='${content}'>${AVATAR_GLYPHS[role]}</g></svg>`;
      initialPictures.set(key, `data:image/svg+xml,${encodeURIComponent(svg)}`);
    }
    return initialPictures.get(key);
  };
  const findGroupContainer = (picture, scope) => {
    if (picture.getBoundingClientRect().width <= 20) return null;
    let best = null;
    for (let el = picture.parentElement; el && el !== scope; el = el.parentElement) {
      const box = el.getBoundingClientRect();
      if (!box.width || box.width > 100 || box.height > 100 || Math.abs(box.width - box.height) > 6) continue;
      const imgs = el.querySelectorAll('img:not([src*="emoji.php"]), svg image');
      if (imgs.length >= 2) {
        best = el;
        // Stop at the first tight square container holding both overlapping avatars.
        if (box.width >= 32) break;
      }
    }
    return best;
  };
  const groupByThreadId = new Map();
  const groupLookups = new Set();
  // Asked before Messenger's modules (or the chat) were there: asked again
  // each second, for a minute.
  const groupsToAsk = new Map();
  const ASK_TIMES = 60;
  const threadIdFromHref = (href) => href?.match(/\/t\/(\d+)/)?.[1] ?? null;
  const checkThreadGroup = (id) => {
    if (!id || groupByThreadId.has(id) || groupLookups.has(id)) return;
    const askAgain = () => {
      const left = (groupsToAsk.get(id) ?? ASK_TIMES) - 1;
      groupsToAsk.set(id, left);
      if (left > 0) groupLookups.delete(id);
    };
    groupLookups.add(id);
    try {
      const req = typeof window !== 'undefined' && typeof window.require === 'function' ? window.require : null;
      const util = req?.('LSMessagingThreadTypeUtil');
      const ReQL = req?.('ReQL');
      const dbPromise = req?.('LSDatabaseSingleton')?.LSDatabaseSingleton;
      if (!util?.isGroup || !ReQL?.firstAsync || !dbPromise) return askAgain();
      Promise.resolve(dbPromise)
        .then((db) => {
          const v = BigInt(id);
          const key = [Number(v >> 32n), Number(v & 0xffffffffn)];
          return ReQL.firstAsync(ReQL.fromTableAscending(db.tables.threads).getKeyRange(key));
        })
        .then((thread) => {
          if (!thread) return askAgain();
          const isGroup = Boolean(util.isGroup(thread.threadType));
          groupByThreadId.set(id, isGroup);
          groupsToAsk.delete(id);
          if (isGroup) refreshSoon();
        })
        .catch(askAgain);
    } catch {
      askAgain();
    }
  };
  const isThreadGroup = (id) => {
    if (!id) return false;
    if (groupByThreadId.has(id)) return groupByThreadId.get(id);
    checkThreadGroup(id);
    return false;
  };
  const isActiveChatGroup = () => {
    const activeLink = document.querySelector('[role="navigation"] [role="row"] a[aria-current="page"]');
    if (activeLink?.querySelector(`[${AVATAR_GROUP}]`)) return true;
    const id = threadIdFromHref(activeLink?.getAttribute('href')) ?? (typeof location !== 'undefined' ? threadIdFromHref(location.pathname) : null);
    return isThreadGroup(id);
  };
  const isRowGroup = (row) => {
    if (!row) return false;
    const link = row.querySelector('a[href*="/t/"]');
    return isThreadGroup(threadIdFromHref(link?.getAttribute('href')));
  };
  // The name a picture stands for, from where it is; '' for WDS gray,
  // null for a picture that isn't a person's.
  const pictureName = (picture) => {
    const box = picture.getBoundingClientRect();
    if (!box.width || Math.abs(box.width - box.height) > 2 || box.width > 100) return box.width ? null : undefined;
    const row = picture.closest('[role="navigation"] [role="row"]');
    if (row) {
      if (box.width <= 20) return picture.closest('svg')?.getAttribute('aria-label') ?? picture.getAttribute('alt') ?? '';
      return picture.tagName === 'IMG' ? row.querySelector('a[role="link"] span[dir="auto"]')?.textContent ?? '' : picture.closest('svg')?.getAttribute('aria-label') ?? '';
    }
    const header = picture.closest('[data-fmess-ui="chat-header"]');
    if (header) return header.querySelector('h1, h2, h3')?.textContent ?? '';
    if (picture.closest('[role="log"]')) return box.width > 40 ? null : box.width > 20 ? picture.getAttribute('alt') ?? '' : '';
    return picture.closest('svg')?.getAttribute('aria-label') ?? picture.getAttribute('alt') ?? '';
  };
  const coverPicture = (picture) => {
    const scope = picture.closest(AVATAR_PLACES);
    const inLog = Boolean(picture.closest('[role="log"]'));
    if (scope && !inLog) {
      const groupBox = findGroupContainer(picture, scope);
      if (groupBox) {
        const name = pictureName(picture) ?? (scope.querySelector('a[role="link"] span[dir="auto"], h1, h2, h3')?.textContent ?? '');
        const url = initialPicture(name, 'group');
        groupBox.setAttribute(AVATAR_GROUP, '');
        groupBox.style.setProperty('--fmess-group-url', `url("${url}")`);
        for (const memberPic of groupBox.querySelectorAll('img:not([src*="emoji.php"]), svg image')) {
          memberPic.setAttribute(AVATAR, 'group-hidden');
        }
        return;
      }
    }
    const name = pictureName(picture);
    if (name === undefined) return;
    if (name === null) return picture.setAttribute(AVATAR, 'none');
    const box = picture.getBoundingClientRect();
    const row = picture.closest('[role="navigation"] [role="row"]');
    const inHeader = Boolean(picture.closest('[data-fmess-ui="chat-header"]'));
    const inDetails = Boolean(picture.closest('[data-fmess-ui="details"]'));
    const isGroupTarget =
      (inHeader && isActiveChatGroup()) ||
      (inDetails && box.width >= 56 && isActiveChatGroup()) ||
      (row && box.width >= 28 && isRowGroup(row));
    const kind = isGroupTarget ? 'group' : 'person';
    const url = initialPicture(name, kind);
    if (picture.tagName === 'IMG') picture.style.setProperty('content', `url("${url}")`, 'important');
    else {
      if (!picture.hasAttribute('data-fmess-href')) picture.setAttribute('data-fmess-href', picture.getAttribute('href') ?? picture.getAttribute('xlink:href') ?? '');
      picture.setAttribute('href', url);
    }
    picture.setAttribute(AVATAR, 'initial');
  };
  const uncoverPicture = (picture) => {
    if (picture.tagName === 'IMG') picture.style.removeProperty('content');
    else if (picture.hasAttribute('data-fmess-href')) {
      picture.setAttribute('href', picture.getAttribute('data-fmess-href'));
      picture.removeAttribute('data-fmess-href');
    }
    picture.removeAttribute(AVATAR);
  };
  const clearGroupContainers = (root = document) => {
    for (const box of root.querySelectorAll(`[${AVATAR_GROUP}]`)) {
      box.style.removeProperty('--fmess-group-url');
      box.removeAttribute(AVATAR_GROUP);
    }
  };
  const coverPicturesIn = (root) => {
    if (!privacy.hideAvatars) return;
    for (const picture of root.querySelectorAll(AVATAR_SELECTOR)) coverPicture(picture);
  };
  const refreshAllAvatars = () => {
    if (!privacy.hideAvatars) return;
    for (const picture of document.querySelectorAll(`[${AVATAR}="initial"], [${AVATAR}="group-hidden"]`)) {
      uncoverPicture(picture);
    }
    clearGroupContainers(document);
    coverPicturesIn(document);
  };
  let refreshFrame = 0;
  const refreshSoon = () => (refreshFrame ||= requestAnimationFrame(() => ((refreshFrame = 0), refreshAllAvatars())));
  // New pictures are looked at in the frame they arrive in; a picture not
  // laid out yet (no size) waits for the next look. Facebook may also give a
  // picture already looked at another source (or another person): it is
  // looked at again, and a picture's own source kept for when the switch is
  // turned off is the new one. (fMess's own silhouettes don't count.)
  let pictureFrame = 0;
  let lastAvatarDark = isAvatarDark();
  const avatarWatcher = new MutationObserver((records) => {
    for (const { type, target } of records) {
      if (type !== 'attributes' || !target.hasAttribute?.(AVATAR)) continue;
      const source = target.getAttribute('href') ?? target.getAttribute('src') ?? '';
      if (source.startsWith('data:image/svg+xml')) continue;
      if (target.hasAttribute('data-fmess-href')) target.setAttribute('data-fmess-href', source);
      target.removeAttribute(AVATAR);
    }
    pictureFrame ||= requestAnimationFrame(() => ((pictureFrame = 0), coverPicturesIn(document)));
  });
  // Light or dark is on the page's root alone: watching every element's class
  // would run on each hover.
  const syncAvatarMode = () => {
    const nowDark = isAvatarDark();
    if (nowDark === lastAvatarDark) return false;
    lastAvatarDark = nowDark;
    refreshAllAvatars();
    return true;
  };
  const avatarModeWatcher = new MutationObserver(syncAvatarMode);
  let avatarTimer = 0;
  const setHideAvatars = (hide) => {
    if (hide === privacy.hideAvatars) return;
    privacy.hideAvatars = hide;
    lastAvatarDark = isAvatarDark();
    withRoot((root) => root.toggleAttribute(AVATARS_HIDDEN, hide));
    avatarWatcher.disconnect();
    avatarModeWatcher.disconnect();
    clearInterval(avatarTimer);
    cancelAnimationFrame(pictureFrame);
    pictureFrame = 0;
    if (hide) {
      withRoot((root) => {
        avatarWatcher.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['src', 'href'] });
        avatarModeWatcher.observe(root, { attributes: true, attributeFilter: ['data-fmess-dark', 'class'] });
      });
      avatarTimer = setInterval(() => {
        for (const id of [...groupsToAsk.keys()]) checkThreadGroup(id);
        if (!syncAvatarMode()) coverPicturesIn(document);
      }, 1000);
      coverPicturesIn(document);
    } else {
      for (const picture of document.querySelectorAll(`[${AVATAR}]`)) uncoverPicture(picture);
      clearGroupContainers(document);
    }
  };
  setHideAvatars(Boolean(settings.hideAvatars));

  const REDACT = 'data-fmess-redact';
  const UNREDACT = 'data-fmess-unredact';
  const REDACT_ITEM = 'data-fmess-redact-item';
  const redactStyle = document.createElement('style');
  redactStyle.textContent = `
    /* Redact colors: light mode default, dark mode adapts to deep black and subdued media/avatars */
    html[${REDACT}] {
      --fmess-redact-pill: #484a4d;
      --fmess-redact-media: brightness(0.35);
      --fmess-redact-avatar: brightness(0.8);
      --fmess-avatar: linear-gradient(#666, #666) !important;
    }
    html[${REDACT}]:is([data-fmess-dark], .__fb-dark-mode) {
      --fmess-redact-pill: #000000;
      --fmess-redact-media: brightness(0.12);
      --fmess-redact-avatar: brightness(0.35);
      --fmess-avatar: linear-gradient(#2d2d2d, #2d2d2d) !important;
    }
    /* Redact contact names, snippet previews, message bubbles, pinned banners, search results, tooltips, and dialog messages with solid charcoal pills */
    html[${REDACT}] [role="navigation"] [role="row"] [dir="auto"],
    html[${REDACT}] [role="listbox"] [role="option"] [dir="auto"]:not(:has([dir="auto"])),
    html[${REDACT}] [data-fmess-ui="chat-header"] [dir="auto"]:not([role="button"] *),
    html[${REDACT}] [role="main"] :is([role="banner"], [data-fmess-ui="pinned-banner"]) :is([dir="auto"], span):not(:has([dir="auto"])):not(:has(span)):not([role="button"]):not([role="button"] *),
    html[${REDACT}] [role="main"] [role="log"] [dir="auto"]:not(:has([dir="auto"])),
    html[${REDACT}] [role="main"] [data-fmess-ui="details"] > div:first-child [dir="auto"]:not([role="button"] *):not([role="tab"] *):not([role="listitem"] *):not([${UNREDACT}]),
    html[${REDACT}] [${REDACT_ITEM}] [dir="auto"]:not(:has([dir="auto"])),
    html[${REDACT}] [role="dialog"] :is([role="article"], [role="listitem"], [dir="auto"], time):not([role="dialog"] h2 *):not([role="dialog"] [role="heading"] *):not([role="button"] *),
    html[${REDACT}] [role="tooltip"] {
      background: var(--fmess-redact-pill) !important;
      color: transparent !important;
      -webkit-text-fill-color: transparent !important;
      text-shadow: none !important;
      border-radius: 4px !important;
      box-decoration-break: clone !important;
      -webkit-box-decoration-break: clone !important;
      padding: 2px 4px !important;
      user-select: none !important;
    }
    /* Ensure all text descendants inside redacted containers have transparent fill so diacritics/spans never poke out */
    html[${REDACT}] :is(
      [role="navigation"] [role="row"],
      [role="listbox"] [role="option"],
      [role="main"] :is([role="banner"], [data-fmess-ui="pinned-banner"]),
      [role="main"] [role="log"],
      [data-fmess-ui="chat-header"],
      [${REDACT_ITEM}]
    ) [dir="auto"]:not([${UNREDACT}]) *,
    html[${REDACT}] [role="tooltip"] *,
    html[${REDACT}] [role="main"] [data-fmess-ui="details"] > div:first-child [dir="auto"]:not([role="button"] *):not([role="tab"] *):not([role="listitem"] *):not([${UNREDACT}]) *,
    html[${REDACT}] [role="dialog"] [dir="auto"]:not([role="dialog"] h2 *):not([role="dialog"] [role="heading"] *):not([role="button"] *) * {
      color: transparent !important;
      -webkit-text-fill-color: transparent !important;
      text-shadow: none !important;
    }
    /* Hide image emojis inside redacted text spans */
    html[${REDACT}] :is(
      [role="navigation"] [role="row"],
      [role="listbox"] [role="option"],
      [role="main"] :is([role="banner"], [data-fmess-ui="pinned-banner"]),
      [role="main"] [role="log"],
      [data-fmess-ui="chat-header"],
      [${REDACT_ITEM}]
    ) [dir="auto"]:not([${UNREDACT}]) img,
    html[${REDACT}] [role="main"] [data-fmess-ui="details"] > div:first-child [dir="auto"]:not([role="button"] *):not([role="tab"] *):not([role="listitem"] *):not([${UNREDACT}]) img,
    html[${REDACT}] [role="dialog"] [dir="auto"]:not([role="dialog"] h2 *):not([role="dialog"] [role="heading"] *):not([role="button"] *) img {
      opacity: 0 !important;
      visibility: hidden !important;
    }
    /* Redact message reactions attached to bubbles */
    html[${REDACT}] [role="main"] [role="log"] [role="button"]:is(:has(img[src*="emoji.php"]), [aria-label*="reaction" i], [aria-label*="cảm xúc" i]) {
      filter: grayscale(1) contrast(0) brightness(0.6) !important;
    }
    /* Exclude composer input and buttons so composition remains visible.
       Their colours stay Messenger's or the theme's: a forced "inherit" took
       the page's black, and the buttons went dark on a dark chat. */
    html[${REDACT}] :is([role="textbox"], [role="textbox"] *, input, textarea, [data-fmess-ui="composer"], [data-fmess-ui="composer"] *) {
      -webkit-text-fill-color: initial !important;
      user-select: auto !important;
    }
    /* Specifically preserve Profile, Notifications/Mute, and Search action buttons and labels in details sidebar */
    html[${REDACT}] [${UNREDACT}],
    html[${REDACT}] [${UNREDACT}] * {
      background: transparent !important;
      color: var(--primary-text, inherit) !important;
      -webkit-text-fill-color: currentColor !important;
      user-select: auto !important;
    }
    /* Redact media (photos, videos, lightbox viewer, previews) synchronously on DOM insertion without route delay */
    html[${REDACT}] :is(img:not([src*="emoji.php"]), video) {
      filter: contrast(0) var(--fmess-redact-media) !important;
      user-select: none !important;
    }
    /* Redact avatars: flat gray circle without entropy (higher specificity overrides general media rule) */
    html[${REDACT}] #fmess-account,
    html[${REDACT}] :is([role="navigation"] [role="row"], [role="listbox"] [role="option"], [data-fmess-ui="chat-header"], [role="log"], [data-fmess-ui="details"] > div:first-child, [${REDACT_ITEM}], [role="dialog"], [role="complementary"]) :is(img:not([src*="emoji.php"]), svg image, [role="img"]:not([aria-label*="emoji"])) {
      filter: grayscale(1) contrast(0) var(--fmess-redact-avatar) !important;
    }
  `;
  // In the page only while redacting: its :has() rules cost WebKit a look at
  // the chat each time Messenger adds messages, even with the mode off.

  let accountName = null;
  const setAccountName = (name) => {
    accountName = name;
    withRoot((root) => root.setAttribute('data-fmess-name', privacy.redactMode ? '' : name));
  };
  const syncAccountName = (root) => {
    if (!root) return;
    if (privacy.redactMode) {
      const current = root.getAttribute('data-fmess-name');
      if (current) {
        accountName = current;
        root.setAttribute('data-fmess-name', '');
      }
    } else if (accountName !== null) {
      if (root.hasAttribute('data-fmess-name')) root.setAttribute('data-fmess-name', accountName);
      accountName = null;
    }
  };

  const updateRedactions = (root = document) => {
    if (!privacy.redactMode) return;
    syncAccountName(root.documentElement ?? (typeof document !== 'undefined' ? document.documentElement : null));
    const details = root.querySelector?.('[data-fmess-ui="details"]');
    if (details) {
      const hasSearchInput = Boolean(details.querySelector('input'));
      for (const btn of details.querySelectorAll('[role="button"]')) {
        const isSearchResult = hasSearchInput && !btn.hasAttribute('aria-expanded') && Boolean(btn.querySelector('h3[dir="auto"], h3 [dir="auto"]'));
        if (isSearchResult) {
          if (!btn.hasAttribute(REDACT_ITEM)) btn.setAttribute(REDACT_ITEM, '');
        } else if (btn.hasAttribute(REDACT_ITEM)) {
          btn.removeAttribute(REDACT_ITEM);
        }
      }
    }
    const detailsTop = root.querySelector?.('[data-fmess-ui="details"] > div:first-child');
    if (detailsTop) {
      // Action buttons (Profile, Mute, Search) are icon-only buttons with adjacent text labels in the top header
      for (const btn of detailsTop.querySelectorAll('[role="button"]:not([aria-expanded])')) {
        if (btn.querySelector('[dir="auto"]')) continue;
        const label = btn.parentElement?.querySelector('[dir="auto"]');
        if (label && !label.closest(`[${REDACT_ITEM}]`) && !label.hasAttribute(UNREDACT)) label.setAttribute(UNREDACT, '');
      }
      for (const span of detailsTop.querySelectorAll('[dir="auto"]')) {
        if (span.closest(`[${REDACT_ITEM}]`)) continue;
        const text = span.textContent?.trim().toLowerCase();
        if (['profile', 'trang cá nhân', 'notifications', 'thông báo', 'mute', 'tắt thông báo', 'search', 'tìm kiếm'].includes(text) && !span.hasAttribute(UNREDACT)) {
          span.setAttribute(UNREDACT, '');
        }
      }
    }
    const main = root.querySelector?.('[role="main"]') ?? (typeof document !== 'undefined' ? document.querySelector('[role="main"]') : null);
    if (main) {
      const header = main.querySelector('[data-fmess-ui="chat-header"]');
      const log = main.querySelector('[role="log"]');
      if (header && log) {
        let curr = log;
        while (curr && curr !== header.parentElement && curr !== main) {
          let prev = curr.previousElementSibling;
          while (prev) {
            if (!prev.contains(header) && prev !== header) {
              if (!prev.hasAttribute('data-fmess-ui')) {
                prev.setAttribute('data-fmess-ui', 'pinned-banner');
              }
            }
            prev = prev.previousElementSibling;
          }
          curr = curr.parentElement;
        }
        let next = header.nextElementSibling;
        while (next && !next.contains(log)) {
          if (!next.hasAttribute('data-fmess-ui')) {
            next.setAttribute('data-fmess-ui', 'pinned-banner');
          }
          next = next.nextElementSibling;
        }
      }
    }
  };

  let redactFrame = 0;
  const redactWatcher = new MutationObserver(() => {
    redactFrame ||= requestAnimationFrame(() => ((redactFrame = 0), updateRedactions(document)));
  });

  const setRedactMode = (enabled) => {
    if (enabled === privacy.redactMode) return;
    privacy.redactMode = enabled;
    withRoot((root) => {
      root.toggleAttribute(REDACT, enabled);
      syncAccountName(root);
      if (enabled) root.append(redactStyle);
      else redactStyle.remove();
    });
    redactWatcher.disconnect();
    cancelAnimationFrame(redactFrame);
    redactFrame = 0;
    if (enabled) {
      withRoot((root) => redactWatcher.observe(root, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['data-fmess-ui'] }));
      updateRedactions(document);
    } else {
      for (const el of document.querySelectorAll(`[${UNREDACT}]`)) {
        el.removeAttribute(UNREDACT);
      }
      for (const el of document.querySelectorAll(`[${REDACT_ITEM}]`)) {
        el.removeAttribute(REDACT_ITEM);
      }
      for (const el of document.querySelectorAll('[data-fmess-ui="pinned-banner"]')) {
        el.removeAttribute('data-fmess-ui');
      }
    }
  };
  setRedactMode(Boolean(settings.redactMode));

  const currentUserId = () => {
    try {
      return window.require('CurrentUserInitialData').USER_ID || null;
    } catch {
      return null;
    }
  };
  const parseJson = (text) => {
    try {
      return JSON.parse(text);
    } catch {
      return null;
    }
  };
  // Edits the JSON object in text with edit(value), which returns true when it
  // changed something; null when nothing changed. Ids are 64-bit numbers, so
  // only JSON that a parse and stringify give back unchanged is edited.
  const editJson = (text, edit) => {
    const value = parseJson(text);
    if (!value || typeof value !== 'object' || JSON.stringify(value) !== text) return null;
    return edit(value) ? JSON.stringify(value) : null;
  };
  // Same for object[key], which may hold the JSON as a string.
  const editNested = (object, key, edit) => {
    const value = object?.[key];
    if (value && typeof value === 'object') return edit(value);
    const edited = typeof value === 'string' ? editJson(value, edit) : null;
    if (edited === null) return false;
    object[key] = edited;
    return true;
  };

  const TYPING_LABEL = '3';
  const editRequest = (request) => {
    if (request.type === 4 && privacy.blockTyping) {
      return editNested(
        request,
        'payload',
        (update) =>
          update.label === TYPING_LABEL &&
          editNested(update, 'payload', (typing) => {
            if (!typing.is_typing) return false;
            typing.is_typing = 0;
            return true;
          }),
      );
    }
    return false;
  };
  const PART_DATA = 0x0d;
  const PART_CLOSE = 0x0e;
  // The frame with its requests edited, or null when nothing changed.
  const editFrame = (bytes) => {
    const parts = [];
    let edited = false;
    for (let pos = 0; pos < bytes.length; ) {
      if (bytes[pos] === PART_CLOSE) {
        parts.push(bytes.subarray(pos, pos + 3));
        pos += 3;
        continue;
      }
      if (pos + 6 > bytes.length) return null;
      const end = pos + 6 + (bytes[pos + 3] | (bytes[pos + 4] << 8) | (bytes[pos + 5] << 16));
      if (end > bytes.length) return null;
      let part = bytes.subarray(pos, end);
      const json = bytes[pos] === PART_DATA && end > pos + 8 ? new TextDecoder().decode(bytes.subarray(pos + 8, end)) : null;
      const request = json && editJson(json, editRequest);
      if (request) {
        const encoded = new TextEncoder().encode(request);
        const length = encoded.length + 2;
        part = new Uint8Array(8 + encoded.length);
        part.set(bytes.subarray(pos, pos + 3));
        part.set([length & 0xff, (length >> 8) & 0xff, length >> 16], 3);
        part.set(bytes.subarray(pos + 6, pos + 8), 6);
        part.set(encoded, 8);
        edited = true;
      }
      parts.push(part);
      pos = end;
    }
    if (!edited) return null;
    const frame = new Uint8Array(parts.reduce((size, part) => size + part.length, 0));
    parts.reduce((offset, part) => (frame.set(part, offset), offset + part.length), 0);
    return frame;
  };
  const nativeSend = WebSocket.prototype.send;
  WebSocket.prototype.send = function (data) {
    const bytes =
      !privacy.blockTyping || !String(this.url).includes('/ws/lightspeed')
        ? null
        : data instanceof ArrayBuffer
          ? new Uint8Array(data)
          : ArrayBuffer.isView(data)
            ? new Uint8Array(data.buffer, data.byteOffset, data.byteLength)
            : null;
    return nativeSend.call(this, (bytes && editFrame(bytes)) || data);
  };
  // Requests to the worker are batches: [{type: 'request', content: {name, arg}}].
  const CHAT_STATE = 'sendChatStateFromComposer';
  const CHAT_IDLE = 'idle';
  const nativePostMessage = MessagePort.prototype.postMessage;
  MessagePort.prototype.postMessage = function (message, ...rest) {
    if (privacy.blockTyping && Array.isArray(message) && message.some((item) => item?.content?.name === CHAT_STATE)) {
      // Seen so far: typing and idle. Anything but idle shows the dots.
      message = message.map((item) =>
        item?.content?.name === CHAT_STATE && item.content.arg?.state !== CHAT_IDLE
          ? { ...item, content: { ...item.content, arg: { ...item.content.arg, state: CHAT_IDLE } } }
          : item,
      );
    }
    return nativePostMessage.call(this, message, ...rest);
  };

