const NAMES = { google: 'Google', spotify: 'Spotify', youtube: 'YouTube Music', apple: 'Apple Music' };
const DEFAULTS = { token: '', buttons: Object.keys(NAMES), openIn: '', saveHistory: true };
const TEST_LIMIT = 10;
const $ = (id) => document.getElementById(id);
let songs = [];
let main = 'google';

$('notice').hidden = new URLSearchParams(location.search).get('notice') !== 'blocked';

function route() {
  const current = location.hash === '#settings' ? 'settings' : 'history';
  for (const id of ['history', 'settings']) $(id).hidden = id !== current;
  for (const link of document.querySelectorAll('nav a'))
    link.toggleAttribute('aria-current', link.hash === `#${current}`);
  scrollTo(0, 0);
}
addEventListener('hashchange', route);
route();

// History
async function load() {
  const { history, buttons } = await chrome.storage.local.get({ history: [], buttons: DEFAULTS.buttons });
  songs = history;
  main = buttons[0] || 'google';
  render();
}

function render() {
  const query = $('filter').value.trim().toLowerCase();
  const matches = songs.filter(({ track, page }) =>
    [track.title, track.artist, track.album, page.title].join(' ').toLowerCase().includes(query));
  $('songs').replaceChildren(...matches.map(row));
  $('clear').hidden = !songs.length;
  $('filter').hidden = !songs.length;
  $('empty').hidden = matches.length > 0;
  $('empty').textContent = songs.length
    ? 'No songs match that search.'
    : 'Songs you identify show up here. Open a tab that’s playing music and click the Overtone icon.';
}

function row({ id, at, track, page }) {
  const item = $('song').content.cloneNode(true);
  const find = (selector) => item.querySelector(selector);
  if (track.art) find('img').src = track.art;
  find('.title').textContent = track.title;
  find('.artist').textContent = track.artist;
  find('time').textContent = new Date(at).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  find('time').dateTime = new Date(at).toISOString();
  find('.google').href = track.links[main];
  find('.google').textContent = main === 'google' ? 'Search Google' : `Open in ${NAMES[main]}`;
  const heard = find('.heard');
  if (/^https?:/.test(page.url)) {
    heard.href = moment(page.url, page.position);
    heard.textContent = page.position == null ? page.title || page.url : `${clock(page.position)} in ${page.title || page.url}`;
  } else heard.remove();
  const remove = find('.remove');
  remove.ariaLabel = remove.title = `Remove ${track.title}`;
  remove.addEventListener('click', () => save(songs.filter((song) => song.id !== id)));
  return item;
}

// Link back to the exact moment on sites that support it.
function moment(url, position) {
  if (position == null) return url;
  const link = new URL(url);
  const host = link.hostname.replace(/^(www|m|music)\./, '');
  if (host === 'youtube.com' && link.pathname === '/watch') link.searchParams.set('t', `${position}s`);
  if (host === 'twitch.tv' && link.pathname.startsWith('/videos/')) link.searchParams.set('t', `${position}s`);
  if (host === 'vimeo.com') link.hash = `t=${position}s`;
  return link.href;
}

function clock(seconds) {
  const parts = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60];
  if (!parts[0]) parts.shift();
  return parts.map((n, i) => (i ? String(n).padStart(2, '0') : n)).join(':');
}

const save = (history) => chrome.storage.local.set({ history });
$('filter').addEventListener('input', render);
$('clear').addEventListener('click', (event) => {
  const button = event.currentTarget;
  if (button.dataset.sure) { save([]); button.textContent = 'Clear history'; delete button.dataset.sure; return; }
  button.dataset.sure = '1';
  button.textContent = 'Clear all songs?';
  setTimeout(() => { delete button.dataset.sure; button.textContent = 'Clear history'; }, 4000);
});
chrome.storage.onChanged.addListener((changes) => {
  if (changes.history || changes.buttons) load();
  if (changes.usage || changes.token) showUsage();
});
load();

// Settings
const boxes = [...document.querySelectorAll('#buttons input')];
chrome.storage.local.get(DEFAULTS).then((settings) => {
  $('token').value = settings.token;
  $('saveHistory').checked = settings.saveHistory;
  $('openIn').value = settings.openIn;
  for (const box of boxes) box.checked = settings.buttons.includes(box.value);
});
async function set(values) {
  await chrome.storage.local.set(values);
  $('saved').textContent = 'Saved';
  setTimeout(() => { $('saved').textContent = ''; }, 1500);
}
$('token').addEventListener('change', (event) => set({ token: event.target.value.trim() }));
$('saveHistory').addEventListener('change', (event) => set({ saveHistory: event.target.checked }));
$('openIn').addEventListener('change', (event) => set({ openIn: event.target.value }));
$('buttons').addEventListener('change', () => set({ buttons: boxes.filter((box) => box.checked).map((box) => box.value) }));

async function showUsage() {
  const { token, usage } = await chrome.storage.local.get({ token: '', usage: {} });
  const now = new Date().toLocaleDateString('sv');
  const { day = '', used = 0, month = 0, exhausted } = usage[token ? 'own' : 'test'] || {};
  const usedToday = day === now ? used : 0;
  if (token) {
    const usedMonth = day.slice(0, 7) === now.slice(0, 7) ? month : 0;
    $('usage').textContent = `${usedToday} used today, ${usedMonth} this month`;
    $('usageHint').textContent = 'Counted by Overtone on this device. The AudD dashboard shows what’s left on your plan.';
  } else {
    const left = day === now && exhausted ? 0 : Math.max(0, TEST_LIMIT - usedToday);
    $('usage').textContent = `${left} of ${TEST_LIMIT} lookups left today`;
    $('usageHint').textContent = 'Counted by Overtone on this device, so AudD may cut you off sooner.';
  }
}
showUsage();
$('shortcuts').addEventListener('click', () => chrome.tabs.create({ url: 'chrome://extensions/shortcuts' }));
chrome.commands.getAll().then(([command]) => {
  $('shortcut').textContent = command?.shortcut ? `Press ${command.shortcut} to start listening.` : 'Not set.';
});
