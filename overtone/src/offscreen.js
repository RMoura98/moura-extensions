// Records the tab, streams live levels to the overlay and asks AudD what's playing.
const API = 'https://api.audd.io/';
const ATTEMPTS = [6, 12];     // seconds of sound collected before each lookup
const SILENCE = 0.0008;       // RMS below this counts as silence
const SILENT_HINT = 2.5;      // seconds of silence before telling the user
const SILENT_LIMIT = 45;      // seconds of silence before giving up
const BANDS = [60, 160, 320, 640, 1300, 2600, 5200, 11000];

let session = null;
let idle;

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (msg.target !== 'offscreen' || sender.id !== chrome.runtime.id) return;
  if (msg.type === 'reset') { clearTimeout(idle); session?.stop('replaced'); reply(true); return; }
  if (msg.type === 'start') {
    clearTimeout(idle);
    session = new Session(msg);
    session.start().then(() => reply(true), (error) => {
      console.warn(error);
      session.finish({ t: 'error', code: 'capture' });
      reply(true);
    });
    return true;
  }
});

chrome.runtime.onConnect.addListener((port) => {
  if (session && port.name === session.sid) session.attach(port);
  else port.disconnect();
});

class Session {
  constructor({ sid, streamId, token, page }) {
    Object.assign(this, { sid, streamId, token, page });
    this.blocks = [];
    this.samples = 0;
    this.silent = 0;
    this.attempt = 0;
    this.queue = [];
    this.abort = new AbortController();
  }

  async start() {
    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: { mandatory: { chromeMediaSource: 'tab', chromeMediaSourceId: this.streamId } }
    });
    this.context = new AudioContext();
    await this.context.audioWorklet.addModule('worklet.js');
    if (this.done) return this.release();
    const source = this.context.createMediaStreamSource(this.stream);
    source.connect(this.context.destination); // capturing mutes the tab, so play it back
    this.analyser = new AnalyserNode(this.context, { fftSize: 2048, smoothingTimeConstant: 0.55 });
    this.bins = new Uint8Array(this.analyser.frequencyBinCount);
    const tap = new AudioWorkletNode(this.context, 'tap', { numberOfOutputs: 0 });
    source.connect(this.analyser);
    source.connect(tap);
    tap.port.onmessage = ({ data }) => this.onBlock(data);
  }

  attach(port) {
    this.port = port;
    port.onDisconnect.addListener(() => { this.port = null; this.stop('closed'); });
    for (const msg of this.queue.splice(0)) port.postMessage(msg);
  }

  send(msg) {
    if (this.port) this.port.postMessage(msg);
    else if (msg.t !== 'levels') this.queue.push(msg);
  }

  onBlock(block) {
    if (this.done) return;
    this.send({ t: 'levels', bands: this.levels() });

    const seconds = block.length / this.context.sampleRate;
    let energy = 0;
    for (const s of block) energy += s * s;
    const quiet = Math.sqrt(energy / block.length) < SILENCE;

    if (quiet) {
      const before = this.silent;
      this.silent += seconds;
      if (before < SILENT_HINT && this.silent >= SILENT_HINT) this.send({ t: 'state', state: 'silent' });
      if (this.silent > SILENT_LIMIT) return this.finish({ t: 'error', code: 'silent' });
      if (!this.samples || this.silent > 1) return; // don't spend lookups on silence
    } else {
      if (this.silent >= SILENT_HINT) this.send({ t: 'state', state: 'listening' });
      this.silent = 0;
    }

    this.blocks.push(block);
    this.samples += block.length;
    if (!this.busy && this.samples / this.context.sampleRate >= ATTEMPTS[this.attempt]) this.lookup();
  }

  // Seven log-spaced bands, 0..1.
  levels() {
    this.analyser.getByteFrequencyData(this.bins);
    const width = this.context.sampleRate / this.analyser.fftSize;
    const out = [];
    for (let i = 0; i < BANDS.length - 1; i++) {
      const from = Math.floor(BANDS[i] / width);
      const to = Math.max(from + 1, Math.floor(BANDS[i + 1] / width));
      let sum = 0;
      for (let j = from; j < to; j++) sum += this.bins[j] || 0;
      out.push(Math.round((sum / (to - from) / 255) * 1000) / 1000);
    }
    return out;
  }

  async lookup() {
    this.busy = true;
    this.attempt++;
    const last = this.attempt === ATTEMPTS.length;
    if (last) this.send({ t: 'state', state: 'thinking' });

    const form = new FormData();
    form.append('api_token', this.token);
    form.append('return', 'apple_music,spotify');
    form.append('file', new File([wav(this.blocks, this.samples, this.context.sampleRate)], 'clip.wav', { type: 'audio/wav' }));

    const test = this.token === 'test';
    chrome.runtime.sendMessage({ type: 'lookup', test });
    let data;
    try {
      const signal = AbortSignal.any([this.abort.signal, AbortSignal.timeout(15000)]);
      const response = await fetch(API, { method: 'POST', body: form, signal });
      data = await response.json();
    } catch {
      return this.finish({ t: 'error', code: 'network' });
    }
    if (this.done) return;

    if (data.status === 'error') {
      const code = Number(data.error?.error_code);
      if (code === 900) return this.finish({ t: 'error', code: 'token' });
      if (code === 901) {
        chrome.runtime.sendMessage({ type: 'lookup', test, exhausted: true });
        return this.finish({ t: 'error', code: 'quota' });
      }
      if (code !== 300) return this.finish({ t: 'error', code: 'service', detail: String(data.error?.error_message || '').slice(0, 160) });
    }
    if (data.result?.title) return this.match(data.result);
    if (last) return this.finish({ t: 'none' });
    this.busy = false;
  }

  async match(result) {
    this.release();
    const track = normalise(result);
    const art = await artwork(track.art).catch(() => null);
    if (this.done) return;
    chrome.runtime.sendMessage({ type: 'matched', track, page: this.page });
    this.finish({ t: 'match', track, art });
  }

  finish(msg) {
    if (this.done) return;
    this.send({ ...msg, lookups: this.attempt });
    this.stop();
  }

  stop(reason) {
    if (this.done) return;
    this.done = true;
    if (reason === 'replaced') this.port?.disconnect();
    this.abort.abort();
    this.release();
    this.blocks = [];
    clearTimeout(idle);
    idle = setTimeout(() => window.close(), 30000);
  }

  release() {
    this.stream?.getTracks().forEach((track) => track.stop());
    if (this.context && this.context.state !== 'closed') this.context.close();
  }
}

function wav(blocks, samples, rate) {
  const view = new DataView(new ArrayBuffer(44 + samples * 2));
  const text = (at, s) => [...s].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
  text(0, 'RIFF'); view.setUint32(4, 36 + samples * 2, true); text(8, 'WAVEfmt ');
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, rate, true); view.setUint32(28, rate * 2, true);
  view.setUint16(32, 2, true); view.setUint16(34, 16, true);
  text(36, 'data'); view.setUint32(40, samples * 2, true);
  let at = 44;
  for (const block of blocks) {
    for (const s of block) {
      view.setInt16(at, Math.max(-1, Math.min(1, s)) * 32767, true);
      at += 2;
    }
  }
  return view.buffer;
}

function normalise(r) {
  const query = encodeURIComponent(`${r.title} ${r.artist}`);
  const https = (url) => (/^https:\/\//.test(url || '') ? url : '');
  const apple = r.apple_music?.artwork?.url?.replace('{w}', 300).replace('{h}', 300);
  return {
    title: r.title,
    artist: r.artist || '',
    album: r.album || '',
    year: (r.release_date || '').slice(0, 4),
    art: https(apple) || https(r.spotify?.album?.images?.[0]?.url),
    links: {
      google: `https://www.google.com/search?q=${query}`,
      spotify: https(r.spotify?.external_urls?.spotify) || `https://open.spotify.com/search/${query}`,
      youtube: `https://music.youtube.com/search?q=${query}`,
      apple: https(r.apple_music?.url) || `https://music.apple.com/search?term=${query}`
    }
  };
}

// The cover goes to the overlay as raw pixels, so a page's image policy can't block it.
async function artwork(url) {
  if (!url) return null;
  const response = await fetch(url, { signal: AbortSignal.timeout(4000) });
  const bitmap = await createImageBitmap(await response.blob());
  const size = 192;
  const context = new OffscreenCanvas(size, size).getContext('2d');
  const side = Math.min(bitmap.width, bitmap.height);
  context.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, size, size);
  const { data } = context.getImageData(0, 0, size, size);
  let binary = '';
  for (let i = 0; i < data.length; i += 32768) binary += String.fromCharCode(...data.subarray(i, i + 32768));
  return { size, pixels: btoa(binary), palette: palette(data) };
}

// Three distinct, reasonably vivid colours from the cover.
function palette(data) {
  const buckets = new Map();
  for (let i = 0; i < data.length; i += 16) {
    const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
    const key = ((r >> 5) << 10) | ((g >> 5) << 5) | (b >> 5);
    const bucket = buckets.get(key) || { n: 0, r: 0, g: 0, b: 0 };
    bucket.n++; bucket.r += r; bucket.g += g; bucket.b += b;
    buckets.set(key, bucket);
  }
  const ranked = [...buckets.values()].map(({ n, r, g, b }) => {
    const rgb = [r / n, g / n, b / n].map(Math.round);
    const max = Math.max(...rgb), min = Math.min(...rgb);
    return { rgb, score: Math.sqrt(n) * (0.08 + (max - min) / 255) * (max < 50 ? 0.2 : 1) };
  }).sort((a, b) => b.score - a.score);
  const picked = [];
  for (const { rgb } of ranked) {
    if (picked.every((p) => Math.hypot(...p.map((v, i) => v - rgb[i])) > 70)) picked.push(rgb);
    if (picked.length === 3) break;
  }
  while (picked.length < 3) picked.push(picked[0]);
  return picked;
}
