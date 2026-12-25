// Coordinates a session: overlay in the page <-> recorder in the offscreen document.
const DEFAULTS = { token: '', autoOpen: false, saveHistory: true };
const HISTORY_LIMIT = 500;

// Keep the API token out of reach of anything running inside web pages.
chrome.storage.local.setAccessLevel({ accessLevel: 'TRUSTED_CONTEXTS' });

chrome.action.onClicked.addListener((tab) => listen(tab));

chrome.runtime.onMessage.addListener((msg, sender) => {
  if (sender.id !== chrome.runtime.id || msg.target === 'offscreen') return;
  if (msg.type === 'restart' && sender.tab) listen(sender.tab);
  if (msg.type === 'app') openTab(chrome.runtime.getURL(`src/app.html${msg.hash || ''}`), sender.tab);
  if (msg.type === 'open' && /^https:\/\//.test(msg.url)) openTab(msg.url, sender.tab);
  if (msg.type === 'matched') onMatched(msg.track, msg.page);
});

async function listen(tab) {
  const sid = crypto.randomUUID();
  let page;
  try {
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['src/overlay.js'] });
    page = await inPage(tab.id, (id) => globalThis.__overtone.toggle(id), sid);
  } catch {
    // chrome:// pages, the Web Store and similar don't allow overlays.
    return openTab(chrome.runtime.getURL('src/app.html?notice=blocked'), tab);
  }
  if (!page) return; // The click closed a running session.

  try {
    const { token, autoOpen } = await chrome.storage.local.get(DEFAULTS);
    await ensureOffscreen();
    await chrome.runtime.sendMessage({ target: 'offscreen', type: 'reset' });
    const streamId = await chrome.tabCapture.getMediaStreamId({ targetTabId: tab.id });
    await chrome.runtime.sendMessage({
      target: 'offscreen', type: 'start', sid, streamId, token: token || 'test',
      page: {
        tabId: tab.id, url: tab.url || '', title: tab.title || '',
        position: page.position, incognito: tab.incognito, autoOpen
      }
    });
    const connected = await inPage(tab.id, (id) => globalThis.__overtone.connect(id), sid);
    if (!connected) await chrome.runtime.sendMessage({ target: 'offscreen', type: 'reset' }); // closed meanwhile
  } catch (error) {
    console.warn('Overtone could not start', error);
    inPage(tab.id, () => globalThis.__overtone.fail('capture')).catch(() => {});
  }
}

async function inPage(tabId, func, ...args) {
  const [{ result }] = await chrome.scripting.executeScript({ target: { tabId }, func, args });
  return result;
}

let creating;
async function ensureOffscreen() {
  if (await chrome.offscreen.hasDocument()) return;
  creating ??= chrome.offscreen.createDocument({
    url: 'src/offscreen.html',
    reasons: ['USER_MEDIA'],
    justification: 'Listens to the current tab to identify the song.'
  }).finally(() => { creating = undefined; });
  await creating;
}

async function onMatched(track, page) {
  const { saveHistory } = await chrome.storage.local.get(DEFAULTS);
  if (saveHistory && !page.incognito) {
    const { history = [] } = await chrome.storage.local.get('history');
    history.unshift({
      id: crypto.randomUUID(), at: Date.now(), track,
      page: { url: page.url, title: page.title, position: page.position }
    });
    await chrome.storage.local.set({ history: history.slice(0, HISTORY_LIMIT) });
  }
  if (page.autoOpen) {
    const tab = await chrome.tabs.get(page.tabId).catch(() => undefined);
    openTab(track.links.google, tab);
  }
}

function openTab(url, near) {
  return chrome.tabs.create({ url, ...(near && { index: near.index + 1, windowId: near.windowId }) });
}
