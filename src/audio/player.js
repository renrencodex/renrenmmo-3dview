import { assetUrl } from '../lib/assets.js';
import { clipOf } from './library.js';

// 一个试听页只允许一个发声源。长曲流式读取，短音按采样帧裁切。
export class AudioPlayer {
  volume = 0.7;
  offset = 0;
  status = 'idle';

  change(status) {
    this.status = status;
    this.onChange?.(status);
  }

  get position() {
    if (this.source) return Math.min(this.clip.duration, this.offset + this.context.currentTime - this.started);
    return this.media?.currentTime ?? this.offset;
  }

  setVolume(value) {
    this.volume = value;
    if (this.media) this.media.volume = value;
    if (this.gain) this.gain.gain.value = value;
  }

  interrupt() {
    this.request?.abort();
    if (this.media) {
      this.media.onended = this.media.onerror = null;
      this.media.pause();
    }
    if (this.source) {
      this.source.onended = null;
      this.source.stop();
      this.source.disconnect();
      this.source = null;
    }
  }

  pause() {
    this.offset = this.position;
    this.interrupt();
    this.change('paused');
  }

  stop() {
    this.interrupt();
    if (this.media) {
      this.media.removeAttribute('src');
      this.media.load();
      this.media = null;
    }
    this.offset = 0;
    this.change('idle');
  }

  dispose() {
    this.stop();
    this.context?.close();
    this.context = this.gain = this.buffer = null;
  }

  select(track, variant = 0) {
    this.stop();
    if (track !== this.track) this.buffer = null;
    this.track = track;
    this.clip = clipOf(track, variant);
  }

  seek(seconds) {
    this.offset = Math.max(0, Math.min(this.clip.duration, seconds));
    if (this.media) this.media.currentTime = this.offset;
    else if (this.source) this.play();
    else if (this.status !== 'loading') this.change('paused');
  }

  async play() {
    this.interrupt();
    this.request = new AbortController();
    const { signal } = this.request;
    const url = assetUrl('@audio/' + this.track.file);
    this.change('loading');
    const failed = () => {
      if (signal.aborted) return;
      this.stop();
      this.change('error');
    };
    const ended = () => {
      if (signal.aborted) return;
      this.stop();
      this.onEnd?.();
    };
    try {
      if (this.offset >= this.clip.duration) this.offset = 0;
      if (this.track.file.endsWith('.mp3')) {
        const media = this.media ??= new Audio(url);
        media.volume = this.volume;
        media.onended = ended;
        media.onerror = failed;
        if (media.currentTime !== this.offset) media.currentTime = this.offset;
        await media.play();
      } else {
        if (!this.context) {
          this.context = new AudioContext();
          this.gain = this.context.createGain();
          this.gain.connect(this.context.destination);
          this.gain.gain.value = this.volume;
        }
        const ctx = this.context;
        await ctx.resume();
        if (signal.aborted) return;
        if (!this.buffer) {
          const response = await fetch(url, { signal });
          if (!response.ok) throw Error('音效加载失败');
          const buffer = await ctx.decodeAudioData(await response.arrayBuffer());
          if (signal.aborted) return;
          this.buffer = buffer;
        }
        if (this.offset >= this.clip.duration) this.offset = 0;
        const source = this.source = ctx.createBufferSource();
        source.buffer = this.buffer;
        source.connect(this.gain);
        source.onended = ended;
        this.started = ctx.currentTime;
        source.start(0, this.clip.start + this.offset, this.clip.duration - this.offset);
      }
      if (!signal.aborted) this.change('playing');
    } catch {
      failed();
    }
  }
}
