// The on-page overlay. Lives in a closed shadow root and in the top layer, so page
// styles can't reach it and it also shows above fullscreen video.
(() => {
  if (globalThis.__overtone) return;

  const COLOURS = [[32, 78, 255], [112, 84, 255], [206, 128, 240]];
  const SVG = 'http://www.w3.org/2000/svg';
  const ICONS = {
    close: 'M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z',
    history: 'M13 3a9 9 0 0 0-9 9H1l3.89 3.89.07.14L9 12H6a7 7 0 1 1 2.05 4.95l-1.42 1.42A9 9 0 1 0 13 3zm-1 5v5l4.28 2.54.72-1.21-3.5-2.08V8z',
    search: 'M15.5 14h-.79l-.28-.27a6.5 6.5 0 1 0-.7.7l.27.28v.79l5 4.99L20.49 19zm-6 0a4.5 4.5 0 1 1 0-9 4.5 4.5 0 0 1 0 9z',
    settings: 'M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.488.488 0 0 0-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54a.484.484 0 0 0-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z',
    again: 'M12 5V1L7 6l5 5V7a6 6 0 1 1-6 6H4a8 8 0 1 0 8-8z',
    // Brand marks from Simple Icons (simpleicons.org), unmodified
    spotify: 'M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z',
    youtube: 'M12 0C5.376 0 0 5.376 0 12s5.376 12 12 12 12-5.376 12-12S18.624 0 12 0zm0 19.104c-3.924 0-7.104-3.18-7.104-7.104S8.076 4.896 12 4.896s7.104 3.18 7.104 7.104-3.18 7.104-7.104 7.104zm0-13.332c-3.432 0-6.228 2.796-6.228 6.228S8.568 18.228 12 18.228s6.228-2.796 6.228-6.228S15.432 5.772 12 5.772zM9.684 15.54V8.46L15.816 12l-6.132 3.54z',
    apple: 'M23.994 6.124a9.23 9.23 0 00-.24-2.19c-.317-1.31-1.062-2.31-2.18-3.043a5.022 5.022 0 00-1.877-.726 10.496 10.496 0 00-1.564-.15c-.04-.003-.083-.01-.124-.013H5.986c-.152.01-.303.017-.455.026-.747.043-1.49.123-2.193.4-1.336.53-2.3 1.452-2.865 2.78-.192.448-.292.925-.363 1.408-.056.392-.088.785-.1 1.18 0 .032-.007.062-.01.093v12.223c.01.14.017.283.027.424.05.815.154 1.624.497 2.373.65 1.42 1.738 2.353 3.234 2.801.42.127.856.187 1.293.228.555.053 1.11.06 1.667.06h11.03a12.5 12.5 0 001.57-.1c.822-.106 1.596-.35 2.295-.81a5.046 5.046 0 001.88-2.207c.186-.42.293-.87.37-1.324.113-.675.138-1.358.137-2.04-.002-3.8 0-7.595-.003-11.393zm-6.423 3.99v5.712c0 .417-.058.827-.244 1.206-.29.59-.76.962-1.388 1.14-.35.1-.706.157-1.07.173-.95.045-1.773-.6-1.943-1.536a1.88 1.88 0 011.038-2.022c.323-.16.67-.25 1.018-.324.378-.082.758-.153 1.134-.24.274-.063.457-.23.51-.516a.904.904 0 00.02-.193c0-1.815 0-3.63-.002-5.443a.725.725 0 00-.026-.185c-.04-.15-.15-.243-.304-.234-.16.01-.318.035-.475.066-.76.15-1.52.303-2.28.456l-2.325.47-1.374.278c-.016.003-.032.01-.048.013-.277.077-.377.203-.39.49-.002.042 0 .086 0 .13-.002 2.602 0 5.204-.003 7.805 0 .42-.047.836-.215 1.227-.278.64-.77 1.04-1.434 1.233-.35.1-.71.16-1.075.172-.96.036-1.755-.6-1.92-1.544-.14-.812.23-1.685 1.154-2.075.357-.15.73-.232 1.108-.31.287-.06.575-.116.86-.177.383-.083.583-.323.6-.714v-.15c0-2.96 0-5.922.002-8.882 0-.123.013-.25.042-.37.07-.285.273-.448.546-.518.255-.066.515-.112.774-.165.733-.15 1.466-.296 2.2-.444l2.27-.46c.67-.134 1.34-.27 2.01-.403.22-.043.442-.088.663-.106.31-.025.523.17.554.482.008.073.012.148.012.223.002 1.91.002 3.822 0 5.732z'
  };
  const SERVICES = { google: 'Search Google', spotify: 'Spotify', youtube: 'YouTube Music', apple: 'Apple Music' };
  const ERRORS = {
    silent: ['No sound from this tab', 'Press play, then try again.'],
    none: ['No match', 'Try again during a clearer part of the song.'],
    network: ['Couldn’t reach AudD', 'Check your connection and try again.'],
    token: ['AudD rejected your token', 'Check the token in settings.', 'settings'],
    quota: ['You’ve run out of lookups', 'Add your own AudD token in settings to keep going.', 'settings'],
    service: ['AudD couldn’t check this clip', 'Try again in a moment.'],
    capture: ['Couldn’t listen to this tab', 'Click the Overtone icon in the toolbar to try again.']
  };

  const CSS = `
    :host { all: initial; }
    * { box-sizing: border-box; margin: 0; }
    .root {
      --spring: linear(0, .009, .035 2.1%, .141 4.4%, .723 12.9%, .938 16.7%, 1.017, 1.077, 1.121, 1.149 24.3%, 1.159, 1.163, 1.161, 1.154 29.9%, 1.129 32.8%, 1.051 39.6%, 1.017 43.1%, .991, .977 51%, .974 53.8%, .975 57.1%, .997 69.8%, 1.003 76.9%, 1);
      --out: cubic-bezier(.2, 0, 0, 1);
      --seed: rgb(76 96 255);
      --surface: light-dark(oklch(from var(--seed) .965 min(c, .014) h), oklch(from var(--seed) .22 min(c, .022) h));
      --on: light-dark(oklch(from var(--seed) .2 min(c, .02) h), oklch(from var(--seed) .93 min(c, .012) h));
      --muted: light-dark(oklch(from var(--seed) .43 min(c, .025) h), oklch(from var(--seed) .8 min(c, .025) h));
      --primary: light-dark(oklch(from var(--seed) .46 min(c, .17) h), oklch(from var(--seed) .84 min(c, .1) h));
      --on-primary: light-dark(#fff, oklch(from var(--seed) .25 min(c, .08) h));
      --tonal: light-dark(oklch(from var(--seed) .9 min(c, .045) h), oklch(from var(--seed) .33 min(c, .05) h));
      color-scheme: light dark;
      position: fixed; inset: 0; overflow: hidden; pointer-events: none;
      font: 400 14px/20px "Google Sans Text", "Google Sans", Roboto, system-ui, sans-serif;
      -webkit-font-smoothing: antialiased;
    }
    .scrim {
      position: absolute; inset: 0; opacity: 0; transition: opacity .5s var(--out);
      background: radial-gradient(circle at 50% 50%, rgb(6 8 18 / .88), rgb(6 8 18 / .74));
    }
    .orb {
      position: absolute; left: 50%; top: 50%; width: min(620px, 118vmin); aspect-ratio: 1;
      translate: -50% -50%; scale: .35; opacity: 0;
      transition: scale .9s var(--spring), opacity .45s var(--out), top .7s var(--out);
    }
    canvas { display: block; width: 100%; height: 100%; }
    .bars {
      position: absolute; left: 50%; top: calc(50% - 26px); height: 72px; translate: -50% -50%;
      display: flex; align-items: center; gap: 7px; opacity: 0; transition: opacity .3s;
    }
    .bars i { width: 6px; height: 6px; border-radius: 3px; background: #fff; }
    .label {
      position: absolute; left: 24px; right: 24px; top: calc(50% + 40px); text-align: center;
      color: #fff; font-size: 18px; line-height: 26px; font-weight: 500; opacity: 0; transition: opacity .25s;
      text-shadow: 0 1px 12px rgb(0 0 0 / .45);
    }
    .left {
      position: absolute; left: 24px; right: 24px; top: calc(50% + 70px); text-align: center;
      color: rgb(255 255 255 / .82); opacity: 0; transition: opacity .25s; text-shadow: 0 1px 12px rgb(0 0 0 / .45);
    }
    .corner { position: absolute; top: 20px; opacity: 0; transition: opacity .3s; }
    .corner.left { left: 20px; } .corner.right { right: 20px; }
    button { font: inherit; border: 0; cursor: pointer; color: inherit; background: none; -webkit-tap-highlight-color: transparent; }
    button:focus-visible { outline: 3px solid var(--primary); outline-offset: 2px; }
    svg { width: 24px; height: 24px; fill: currentColor; display: block; flex: none; }
    .icon {
      width: 48px; height: 48px; border-radius: 24px; display: grid; place-items: center;
      transition: border-radius .3s var(--spring), background .2s;
    }
    .icon:hover { background: rgb(127 127 140 / .22); }
    .icon:active { border-radius: 14px; }
    .corner .icon { color: #fff; background: rgb(20 22 34 / .55); }
    .corner .icon:hover { background: rgb(60 64 84 / .8); }
    .corner .icon:focus-visible { outline-color: #fff; }

    .card {
      position: absolute; left: 50%; bottom: 32px; width: min(448px, calc(100vw - 32px));
      translate: -50% 0; transform: translateY(60px) scale(.86); opacity: 0; visibility: hidden;
      padding: 16px; border-radius: 28px; background: var(--surface); color: var(--on);
      box-shadow: 0 1px 3px rgb(0 0 0 / .3), 0 8px 28px rgb(0 0 0 / .28);
      transition: transform .7s var(--spring), opacity .25s, visibility 0s .3s;
    }
    .top { display: flex; gap: 16px; align-items: center; min-height: 96px; }
    .cover { width: 96px; height: 96px; border-radius: 16px; flex: none; background: var(--tonal); }
    .text { flex: 1; min-width: 0; }
    h2 {
      font-size: 22px; line-height: 28px; font-weight: 500; overflow-wrap: anywhere;
      display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden;
    }
    .by { font-size: 16px; line-height: 24px; }
    .from { color: var(--muted); }
    .by, .from { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .side { align-self: flex-start; display: flex; flex-direction: column; margin: -8px -8px 0 0; color: var(--muted); }
    .main {
      width: 100%; min-height: 56px; margin-top: 16px; border-radius: 28px; padding: 0 24px;
      display: flex; align-items: center; justify-content: center; gap: 10px;
      background: var(--primary); color: var(--on-primary); font-size: 16px; font-weight: 500;
      transition: border-radius .35s var(--spring), filter .2s;
    }
    .main:hover { filter: brightness(1.07); }
    .main:active { border-radius: 16px; }
    .apps { display: flex; gap: 4px; margin-top: 8px; }
    .apps button {
      flex: 1 1 auto; min-height: 48px; padding: 0 12px;
      display: flex; align-items: center; justify-content: center; gap: 8px; border-radius: 8px; background: var(--tonal); font-weight: 500; white-space: nowrap;
      transition: border-radius .35s var(--spring), filter .2s;
    }
    .apps button:first-child { border-radius: 22px 8px 8px 22px; }
    .apps button:last-child { border-radius: 8px 22px 22px 8px; }
    .apps button:only-child { border-radius: 24px; }
    .apps button:hover { filter: brightness(1.05); }
    .apps button:active { border-radius: 22px; }
    .apps svg { width: 18px; height: 18px; }
    @media (max-width: 479px) {
      .apps button { flex: 1 1 0; flex-direction: column; gap: 4px; min-height: 60px; padding: 8px 4px; font-size: 13px; line-height: 18px; }
    }
    .foot { display: flex; align-items: center; justify-content: space-between; min-height: 40px; margin: 8px -4px -8px 8px; color: var(--muted); }
    .foot .icon { width: 40px; height: 40px; }
    .foot svg { width: 20px; height: 20px; }
    [hidden] { display: none !important; }

    .root.live .scrim, .root.live .corner, .root.live .bars, .root.live .label, .root.live .left { opacity: 1; }
    .root.live .orb { opacity: 1; scale: 1; }
    .root.live .corner { pointer-events: auto; }
    .root.done .card { opacity: 1; visibility: visible; transform: none; pointer-events: auto; transition-delay: .08s, .08s, 0s; }
    .root.done .orb { top: calc(100% - 130px); scale: 1.02; opacity: .9; }
    .root.done.plain .orb { opacity: 0; }
    @media (prefers-reduced-motion: reduce) {
      .orb, .card, .icon, .main, .apps button { transition: opacity .2s; }
      .card { transform: none; }
    }
  `;

  function el(tag, props = {}, ...children) {
    const node = document.createElement(tag);
    const { on, aria, ...rest } = props;
    Object.assign(node, rest);
    for (const [name, value] of Object.entries(aria || {})) node.setAttribute(`aria-${name}`, value);
    if (on) node.addEventListener('click', (event) => { if (event.isTrusted) on(event); });
    node.append(...children);
    return node;
  }

  function icon(name) {
    const svg = document.createElementNS(SVG, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS(SVG, 'path');
    path.setAttribute('d', ICONS[name]);
    svg.append(path);
    return svg;
  }

  const iconButton = (name, label, on) =>
    el('button', { className: 'icon', type: 'button', title: label, aria: { label }, on }, icon(name));

  const tell = (msg) => chrome.runtime.sendMessage(msg).catch(() => {});

  class Overlay {
    toggle() {
      if (this.host?.isConnected && this.state === 'live') { this.close(); return null; }
      this.port?.disconnect();
      this.port = null;
      const position = playhead();
      this.mount();
      this.live();
      return { position };
    }

    mount() {
      if (this.host?.isConnected) return;
      this.host = document.createElement('overtone-overlay');
      const fixed = {
        position: 'fixed', inset: '0', width: '100vw', height: '100vh', 'max-width': 'none', 'max-height': 'none',
        margin: '0', padding: '0', border: '0', background: 'transparent', overflow: 'hidden', display: 'block',
        opacity: '1', filter: 'none', transform: 'none', 'pointer-events': 'none', 'z-index': '2147483647'
      };
      for (const [name, value] of Object.entries(fixed)) this.host.style.setProperty(name, value, 'important');

      const shadow = this.host.attachShadow({ mode: 'closed' });
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(CSS);
      shadow.adoptedStyleSheets = [sheet];

      this.canvas = el('canvas', { width: 420, height: 420 });
      this.bars = Array.from({ length: 7 }, () => el('i'));
      this.label = el('div', { className: 'label' });
      this.label.setAttribute('role', 'status');
      this.left = el('div', { className: 'left' });
      this.card = el('section', { className: 'card' });
      this.card.setAttribute('role', 'status');
      this.root = el('div', { className: 'root' },
        el('div', { className: 'scrim' }),
        el('div', { className: 'orb' }, this.canvas),
        el('div', { className: 'bars', aria: { hidden: 'true' } }, ...this.bars),
        this.label,
        this.left,
        el('div', { className: 'corner left' }, iconButton('close', 'Close', () => this.close())),
        el('div', { className: 'corner right' }, iconButton('history', 'History', () => { tell({ type: 'app' }); this.close(); })),
        this.card);
      shadow.append(this.root);

      // Don't let clicks on the overlay reach the page underneath.
      for (const type of ['click', 'dblclick', 'pointerdown', 'pointerup', 'mousedown', 'mouseup'])
        this.host.addEventListener(type, (event) => event.stopPropagation());
      this.onKey = (event) => {
        if (event.key !== 'Escape') return;
        event.stopPropagation();
        this.close();
      };
      window.addEventListener('keydown', this.onKey, true);

      document.documentElement.append(this.host);
      this.toTop = () => {
        try { this.host.hidePopover(); } catch {}
        try { this.host.popover = 'manual'; this.host.showPopover(); } catch {}
      };
      this.toTop();
      document.addEventListener('fullscreenchange', this.toTop);
      this.root.getBoundingClientRect(); // start transitions from the initial state
    }

    live() {
      this.state = 'live';
      this.mode = 'listening';
      this.levels = new Array(7).fill(0);
      this.shown = new Array(7).fill(0);
      this.energy = 0;
      this.colours = COLOURS.map((c) => [...c]);
      this.target = COLOURS;
      this.label.textContent = 'Listening…';
      this.left.textContent = '';
      this.quota = null;
      this.root.style.removeProperty('--seed');
      this.root.className = 'root live';
      this.stillUntil = Infinity;
      this.animate();
    }

    connect(sid, { buttons, left, used }) {
      if (this.state !== 'live') return false;
      this.buttons = Object.keys(SERVICES).filter((name) => buttons.includes(name));
      this.quota = { left, used };
      if (left != null) this.left.textContent = this.balance();
      const port = chrome.runtime.connect({ name: sid });
      this.port = port;
      port.onMessage.addListener((msg) => { if (this.port === port) this.receive(msg); });
      port.onDisconnect.addListener(() => {
        if (this.port !== port) return;
        this.port = null;
        if (this.state === 'live') this.fail('capture');
      });
      return true;
    }

    // "9 lookups left today" on the test token, "3 lookups used today" with your own.
    balance(spent = 0) {
      if (!this.quota) return '';
      const { left, used } = this.quota;
      const n = left == null ? used + spent : Math.max(0, left - spent);
      return `${n} ${n === 1 ? 'lookup' : 'lookups'} ${left == null ? 'used' : 'left'} today`;
    }

    receive(msg) {
      this.spent = msg.lookups || 0;
      if (msg.t === 'error' && msg.code === 'quota' && this.quota?.left != null) this.quota.left = 0;
      if (msg.t === 'levels') this.levels = msg.bands;
      if (msg.t === 'state') {
        this.mode = msg.state;
        this.label.textContent = { listening: 'Listening…', silent: 'Nothing playing yet. Press play', thinking: 'Finding your song…' }[msg.state];
      }
      if (msg.t === 'match') this.match(msg.track, msg.art);
      if (msg.t === 'none') this.fail('none');
      if (msg.t === 'error') this.fail(msg.code, msg.detail);
    }

    match(track, art) {
      if (art) {
        this.target = art.palette;
        this.root.style.setProperty('--seed', `rgb(${art.palette[0].join(' ')})`);
      }
      const [main, ...others] = this.buttons; // the first one shown is the big button
      const go = (link) => () => tell({ type: 'open', url: track.links[link] });
      this.show(
        el('div', { className: 'top' },
          art ? cover(art) : '',
          el('div', { className: 'text' },
            el('h2', { textContent: track.title }),
            el('div', { className: 'by', textContent: track.artist }),
            el('div', { className: 'from', textContent: [track.album, track.year].filter(Boolean).join(' · ') })),
          this.side(true)),
        main ? el('button', { className: 'main', type: 'button', on: go(main) }, icon(main === 'google' ? 'search' : main), main === 'google' ? SERVICES.google : `Open in ${SERVICES[main]}`) : '',
        others.length ? el('div', { className: 'apps' },
          ...others.map((name) => el('button', { type: 'button', on: go(name) }, icon(name), SERVICES[name]))) : '');
    }

    fail(code, detail) {
      const [title, hint, action] = ERRORS[code] || ERRORS.service;
      const main = action === 'settings'
        ? el('button', { className: 'main', type: 'button', textContent: 'Open settings', on: () => { tell({ type: 'app', hash: '#settings' }); this.close(); } })
        : el('button', { className: 'main', type: 'button', on: () => this.again() }, icon('again'), 'Try again');
      this.show(
        el('div', { className: 'top' },
          el('div', { className: 'text' }, el('h2', { textContent: title }), el('div', { textContent: detail || hint })),
          this.side(false)),
        main);
      this.root.classList.add('plain');
    }

    side(again) {
      return el('div', { className: 'side' },
        iconButton('close', 'Close', () => this.close()),
        again ? iconButton('again', 'Listen again', () => this.again()) : '');
    }

    show(...content) {
      this.state = 'done';
      const settings = iconButton('settings', 'Settings', () => tell({ type: 'app', hash: '#settings' }));
      this.card.replaceChildren(...content,
        el('div', { className: 'foot' }, el('span', { textContent: this.balance(this.spent) }), settings));
      this.root.className = 'root done';
      this.stillUntil = performance.now() + 6000; // then the halo rests
    }

    again() { tell({ type: 'restart' }); }

    close() {
      this.state = 'closed';
      this.port?.disconnect();
      this.port = null;
      window.removeEventListener('keydown', this.onKey, true);
      document.removeEventListener('fullscreenchange', this.toTop);
      const { host, root } = this;
      this.host = null;
      root.className = 'root';
      setTimeout(() => host.remove(), 450);
      this.stillUntil = performance.now() + 450;
    }

    animate() {
      if (this.frame) return;
      const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
      const context = this.canvas.getContext('2d');
      const tick = (now) => {
        if (now > this.stillUntil) { this.frame = 0; return; }
        this.frame = requestAnimationFrame(tick);
        this.draw(context.canvas === this.canvas ? context : this.canvas.getContext('2d'), now / 1000, calm);
      };
      this.frame = requestAnimationFrame(tick);
    }

    draw(context, time, calm) {
      const live = this.state === 'live';
      const mean = live ? this.levels.reduce((a, b) => a + b, 0) / 7 : 0.25;
      this.energy += (mean - this.energy) * 0.14;

      // Bars: quick to rise, slower to fall.
      this.bars.forEach((bar, i) => {
        let aim = this.levels[i];
        if (this.mode === 'thinking') aim = 0.35 + 0.3 * Math.sin(time * 6 - i * 0.75);
        if (this.mode === 'silent') aim = 0;
        const now = this.shown[i];
        this.shown[i] = now + (aim - now) * (aim > now ? 0.42 : 0.16);
        const shape = [0.55, 0.8, 1.1, 0.95, 1.15, 0.9, 0.7][i];
        bar.style.height = `${6 + Math.min(1, this.shown[i] ** 1.25 * shape * 1.15) * 66}px`;
      });

      // Glow: soft blobs drifting around the centre, swelling with the music.
      const { width: size } = context.canvas;
      const mid = size / 2;
      const drift = calm ? 0 : 1;
      context.clearRect(0, 0, size, size);
      [1, 2, 0].forEach((i) => { // main colour last, so it stays the core
        const colour = this.colours[i];
        for (let c = 0; c < 3; c++) colour[c] += (this.target[i][c] - colour[c]) * 0.05;
        const angle = time * (0.5 + i * 0.17) * drift + i * 2.1;
        const reach = size * (i === 0 ? 0.03 : 0.17 + this.energy * 0.05);
        const radius = size * ([0.36, 0.3, 0.27][i] + this.energy * 0.14 * (calm ? 0.3 : 1));
        const x = mid + Math.cos(angle) * reach;
        const y = mid + Math.sin(angle * 1.13) * reach;
        const rgb = colour.map(Math.round).join(' ');
        const glow = context.createRadialGradient(x, y, 0, x, y, radius);
        const strength = [0.95, 0.75, 0.7][i] * (this.mode === 'silent' && live ? 0.55 : 1);
        for (let s = 0; s <= 8; s++) {
          const falloff = (1 + Math.cos((s / 8) * Math.PI)) / 2;
          glow.addColorStop(s / 8, `rgb(${rgb} / ${(strength * falloff).toFixed(3)})`);
        }
        context.fillStyle = glow;
        context.fillRect(0, 0, size, size);
      });
    }
  }

  function cover({ size, pixels }) {
    const canvas = el('canvas', { className: 'cover', width: size, height: size });
    const bytes = Uint8ClampedArray.from(atob(pixels), (c) => c.charCodeAt(0));
    canvas.getContext('2d').putImageData(new ImageData(bytes, size, size), 0, 0);
    return canvas;
  }

  // Where the main video or audio is, so history can link back to this moment.
  function playhead() {
    const area = (m) => m.clientWidth * m.clientHeight;
    const [media] = [...document.querySelectorAll('video, audio')]
      .filter((m) => !m.paused && Number.isFinite(m.duration))
      .sort((a, b) => area(b) - area(a));
    return media ? Math.floor(media.currentTime) : null;
  }

  globalThis.__overtone = new Overlay();
})();
