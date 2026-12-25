// Mixes the tab to mono and hands it over in small blocks (~32 ms).
class Tap extends AudioWorkletProcessor {
  constructor() {
    super();
    this.block = new Float32Array(1536);
    this.filled = 0;
  }
  process([channels]) {
    const frames = channels[0]?.length || 128;
    for (let i = 0; i < frames; i++) {
      let sum = 0;
      for (const channel of channels) sum += channel[i];
      this.block[this.filled++] = channels.length ? sum / channels.length : 0;
      if (this.filled === this.block.length) {
        this.port.postMessage(this.block.slice());
        this.filled = 0;
      }
    }
    return true;
  }
}
registerProcessor('tap', Tap);
