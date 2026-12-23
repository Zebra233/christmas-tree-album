/**
 * 圣诞音频引擎
 * - musicbox: Web Audio API 实时合成的清澈八音盒（零依赖 + 精准驱动灯光律动）
 * - mp3: 自定义本地 MP3 或用户临时选取音频文件（支持 AnalyserNode 频谱律动）
 * - apple_music: 仅提供链接转换与柔和模拟律动，播放由官方 iframe 承载
 */

const NOTE_FREQ = {
  REST: 0,
  G3: 196.0,
  A3: 220.0,
  B3: 246.94,
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  F4: 349.23,
  Fs4: 369.99,
  G4: 392.0,
  A4: 440.0,
  B4: 493.88,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  F5: 698.46,
  Fs5: 739.99,
  G5: 783.99,
  A5: 880.0,
};

// [note, durationInBeats, bassNoteOptional]
const MELODY_WISH = [
  ['D4', 1, 'G3'],
  ['G4', 1, null],
  ['G4', 0.5, null],
  ['A4', 0.5, null],
  ['G4', 0.5, null],
  ['Fs4', 0.5, null],
  ['E4', 1, 'C4'],
  ['E4', 1, null],
  ['E4', 1, null],
  ['A4', 1, 'D4'],
  ['A4', 0.5, null],
  ['B4', 0.5, null],
  ['A4', 0.5, null],
  ['G4', 0.5, null],
  ['Fs4', 1, 'D4'],
  ['D4', 1, null],
  ['D4', 1, null],
  ['B4', 1, 'G3'],
  ['B4', 0.5, null],
  ['C5', 0.5, null],
  ['B4', 0.5, null],
  ['A4', 0.5, null],
  ['G4', 1, 'C4'],
  ['E4', 1, null],
  ['D4', 0.5, null],
  ['D4', 0.5, null],
  ['E4', 1, 'A3'],
  ['A4', 1, 'D4'],
  ['Fs4', 1, null],
  ['G4', 2, 'G3'],
  ['REST', 1, null],
];

const MELODY_SILENT_NIGHT = [
  ['G4', 1.5, 'C4'],
  ['A4', 0.5, null],
  ['G4', 1, null],
  ['E4', 3, 'G3'],
  ['G4', 1.5, 'C4'],
  ['A4', 0.5, null],
  ['G4', 1, null],
  ['E4', 3, 'G3'],
  ['D5', 2, 'G3'],
  ['D5', 1, null],
  ['B4', 3, 'B3'],
  ['C5', 2, 'C4'],
  ['C5', 1, null],
  ['G4', 3, 'E4'],
  ['A4', 2, 'F4'],
  ['A4', 1, null],
  ['C5', 1.5, 'C4'],
  ['B4', 0.5, null],
  ['A4', 1, null],
  ['G4', 1.5, 'E4'],
  ['A4', 0.5, null],
  ['G4', 1, null],
  ['E4', 3, 'C4'],
  ['D5', 2, 'G3'],
  ['D5', 1, null],
  ['F5', 1.5, 'B3'],
  ['D5', 0.5, null],
  ['B4', 1, null],
  ['C5', 3, 'C4'],
  ['E5', 3, 'G3'],
  ['C5', 1.5, 'G3'],
  ['G4', 0.5, null],
  ['E4', 1, null],
  ['G4', 1.5, 'G3'],
  ['F4', 0.5, null],
  ['D4', 1, null],
  ['C4', 3, 'C4'],
  ['REST', 1.5, null],
];

const PLAYLIST = [
  { name: 'We Wish You a Merry Christmas', notes: MELODY_WISH, tempo: 118 },
  { name: 'Silent Night', notes: MELODY_SILENT_NIGHT, tempo: 96 },
];

export function toAppleMusicEmbedUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  try {
    const url = new URL(rawUrl.trim());
    if (!url.hostname.endsWith('music.apple.com')) return '';
    url.hostname = 'embed.music.apple.com';
    return url.toString();
  } catch {
    return '';
  }
}

export class AudioEngine {
  constructor(config = {}) {
    this.config = config;
    this.mode = config.defaultMode || 'musicbox';
    this.isPlaying = false;
    this.energy = 0;
    this.trackIndex = 0;

    this.ctx = null;
    this.masterGain = null;
    this.delayNode = null;
    this.feedbackGain = null;
    this.schedulerTimer = null;
    this.nextNoteTime = 0;
    this.noteCursor = 0;
    this.noteImpulse = 0;

    // MP3 playback state
    this.audioEl = null;
    this.mediaSource = null;
    this.analyser = null;
    this.freqData = null;
    this.mp3ObjectUrl = null;
    this.mp3Url = config.mp3Url || '';
    this.mp3Title = config.mp3Title || '自定义圣诞曲目';
    this.appleMusicUrl = config.appleMusicUrl || '';
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.55;

      // Delicate delay-based shimmer reverb for the music box
      this.delayNode = this.ctx.createDelay(1.0);
      this.delayNode.delayTime.value = 0.28;
      this.feedbackGain = this.ctx.createGain();
      this.feedbackGain.gain.value = 0.28;
      const wetFilter = this.ctx.createBiquadFilter();
      wetFilter.type = 'lowpass';
      wetFilter.frequency.value = 2600;

      const wetGain = this.ctx.createGain();
      wetGain.gain.value = 0.34;

      this.delayNode.connect(wetFilter);
      wetFilter.connect(this.feedbackGain);
      this.feedbackGain.connect(this.delayNode);
      wetFilter.connect(wetGain);
      wetGain.connect(this.ctx.destination);

      this.masterGain.connect(this.ctx.destination);
      this.masterGain.connect(this.delayNode);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  playMusicBoxNote(freq, time, durationSec, volume = 0.28) {
    if (!freq || !this.ctx) return;

    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const osc3 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, time);

    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, time);

    osc3.type = 'sine';
    osc3.frequency.setValueAtTime(freq * 3.01, time);

    const g1 = this.ctx.createGain();
    const g2 = this.ctx.createGain();
    const g3 = this.ctx.createGain();
    g1.gain.value = 0.72;
    g2.gain.value = 0.16;
    g3.gain.value = 0.06;

    const release = Math.max(0.85, durationSec * 1.9);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(volume, time + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + release);

    osc1.connect(g1).connect(gain);
    osc2.connect(g2).connect(gain);
    osc3.connect(g3).connect(gain);
    gain.connect(this.masterGain);

    osc1.start(time);
    osc2.start(time);
    osc3.start(time);
    osc1.stop(time + release + 0.05);
    osc2.stop(time + release + 0.05);
    osc3.stop(time + release + 0.05);
  }

  scheduleMusicBox() {
    if (!this.isPlaying || this.mode !== 'musicbox' || !this.ctx) return;

    const track = PLAYLIST[this.trackIndex];
    const beatSec = 60 / track.tempo;
    const lookAhead = 0.25;

    while (this.nextNoteTime < this.ctx.currentTime + lookAhead) {
      const [note, beats, bass] = track.notes[this.noteCursor];
      const dur = beats * beatSec;

      if (note && note !== 'REST') {
        const freq = NOTE_FREQ[note];
        this.playMusicBoxNote(freq, this.nextNoteTime, dur, 0.26);
        // Trigger visual energy pulse close to playback moment
        const delayMs = Math.max(0, (this.nextNoteTime - this.ctx.currentTime) * 1000);
        setTimeout(() => {
          if (this.isPlaying && this.mode === 'musicbox') {
            this.noteImpulse = Math.min(1, this.noteImpulse + (bass ? 0.92 : 0.62));
          }
        }, delayMs);
      }
      if (bass && NOTE_FREQ[bass]) {
        this.playMusicBoxNote(NOTE_FREQ[bass], this.nextNoteTime, dur * 1.4, 0.14);
      }

      this.nextNoteTime += dur;
      this.noteCursor += 1;
      if (this.noteCursor >= track.notes.length) {
        this.noteCursor = 0;
        this.trackIndex = (this.trackIndex + 1) % PLAYLIST.length;
      }
    }
  }

  setMode(newMode) {
    if (this.mode === newMode) return;
    const wasPlaying = this.isPlaying;
    this.stop();
    this.mode = newMode;
    if (wasPlaying && newMode !== 'apple_music') {
      this.play();
    }
  }

  setCustomMp3File(file) {
    if (this.mp3ObjectUrl) {
      URL.revokeObjectURL(this.mp3ObjectUrl);
    }
    this.mp3ObjectUrl = URL.createObjectURL(file);
    this.mp3Url = this.mp3ObjectUrl;
    this.mp3Title = file.name.replace(/\.[^.]+$/, '');
    if (this.audioEl) {
      this.audioEl.src = this.mp3Url;
    }
    this.mode = 'mp3';
    this.play();
  }

  setAppleMusicUrl(rawUrl) {
    this.appleMusicUrl = rawUrl || '';
  }

  getCurrentTrackLabel() {
    if (this.mode === 'musicbox') {
      return `八音盒 · ${PLAYLIST[this.trackIndex].name}`;
    }
    if (this.mode === 'mp3') {
      return this.mp3Url ? this.mp3Title : '未设置 MP3';
    }
    return this.config.appleMusicTitle || 'Apple Music';
  }

  async play() {
    if (this.mode === 'apple_music') {
      this.isPlaying = false;
      return false;
    }
    if (this.mode === 'mp3') {
      if (!this.mp3Url) return false;
      this.ensureContext();
      if (!this.audioEl) {
        this.audioEl = new Audio();
        this.audioEl.crossOrigin = 'anonymous';
        this.audioEl.loop = true;
        this.audioEl.src = this.mp3Url;
        this.analyser = this.ctx.createAnalyser();
        this.analyser.fftSize = 128;
        this.freqData = new Uint8Array(this.analyser.frequencyBinCount);
        this.mediaSource = this.ctx.createMediaElementSource(this.audioEl);
        this.mediaSource.connect(this.analyser);
        this.analyser.connect(this.ctx.destination);
      } else if (this.audioEl.src !== this.mp3Url && !this.audioEl.src.endsWith(this.mp3Url.replace('./', ''))) {
        this.audioEl.src = this.mp3Url;
      }
      try {
        await this.audioEl.play();
        this.isPlaying = true;
        return true;
      } catch (err) {
        console.warn('[AudioEngine] MP3 playback failed:', err);
        this.isPlaying = false;
        return false;
      }
    }

    // Music box mode
    this.ensureContext();
    this.isPlaying = true;
    this.nextNoteTime = this.ctx.currentTime + 0.06;
    if (this.schedulerTimer) clearInterval(this.schedulerTimer);
    this.schedulerTimer = setInterval(() => this.scheduleMusicBox(), 80);
    this.scheduleMusicBox();
    return true;
  }

  pause() {
    this.isPlaying = false;
    if (this.schedulerTimer) {
      clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
    if (this.audioEl) {
      this.audioEl.pause();
    }
  }

  stop() {
    this.pause();
    this.noteImpulse = 0;
  }

  async toggle() {
    if (this.isPlaying) {
      this.pause();
      return false;
    }
    return this.play();
  }

  /**
   * Call once per animation frame to update smoothed lighting energy (0..1).
   */
  update(dt, elapsed) {
    let target = 0;
    if (this.mode === 'musicbox' && this.isPlaying) {
      this.noteImpulse = Math.max(0, this.noteImpulse - dt * 1.9);
      target = this.noteImpulse;
    } else if (this.mode === 'mp3' && this.isPlaying && this.analyser && this.freqData) {
      this.analyser.getByteFrequencyData(this.freqData);
      let sum = 0;
      const bins = Math.min(14, this.freqData.length);
      for (let i = 0; i < bins; i++) sum += this.freqData[i];
      target = Math.min(1, (sum / (bins * 255)) * 1.85);
    } else if (this.mode === 'apple_music') {
      // Cross-origin iframe cannot expose waveform; use a calm breathing curve
      target = 0.25 + 0.22 * Math.sin(elapsed * 2.1);
    } else {
      target = 0.08 + 0.06 * Math.sin(elapsed * 1.1);
    }

    const lerp = Math.min(1, dt * 6);
    this.energy += (target - this.energy) * lerp;
    return this.energy;
  }

  dispose() {
    this.stop();
    if (this.mp3ObjectUrl) {
      URL.revokeObjectURL(this.mp3ObjectUrl);
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
    }
  }
}
