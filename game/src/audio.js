// Whisker Wheels — all sound is synthesised with WebAudio: countdown beeps,
// pickup chimes, boost whooshes, a little engine hum. No audio files.
'use strict';

const Sound = {
  ctx: null, muted: false, engine: null, engineGain: null,

  ensure() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { this.ctx = null; }
  },
  tone(freq, dur, type = 'sine', vol = 0.16, slideTo = null, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  },
  noise(dur, vol = 0.12, freq = 900, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource(); src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = freq;
    const gain = this.ctx.createGain(); gain.gain.value = vol;
    src.connect(filter).connect(gain).connect(this.ctx.destination);
    src.start(t0);
  },
  click()    { this.tone(660, .07, 'triangle', .10); },
  slide()    { this.noise(.12, .05, 1400); },
  countBeep(final) { this.tone(final ? 880 : 440, final ? .5 : .22, 'square', .10); },
  pickup()   { this.tone(740, .12, 'sine', .14); this.tone(1108, .18, 'sine', .14, null, .08); },
  roulette() { this.tone(520 + Math.random() * 380, .06, 'square', .05); },
  boost()    { this.noise(.55, .16, 700); this.tone(220, .5, 'sawtooth', .06, 660); },
  shield()   { this.tone(520, .3, 'sine', .12, 1040); },
  drop()     { this.tone(300, .18, 'triangle', .12, 140); },
  spin()     { this.tone(700, .5, 'square', .08, 160); this.noise(.4, .1, 500); },
  bump()     { this.noise(.1, .12, 300); this.tone(120, .12, 'sine', .14, 70); },
  lap()      { this.tone(784, .16, 'triangle', .14); this.tone(1046, .24, 'triangle', .14, null, .13); },
  finish()   { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, .34, 'triangle', .15, null, i * .16)); },
  toggleMute() {
    this.muted = !this.muted;
    if (this.engineGain) this.engineGain.gain.value = this.muted ? 0 : 0.035;
    return this.muted;
  },
  startEngine() {
    this.ensure();
    if (!this.ctx || this.engine) return;
    this.engine = this.ctx.createOscillator();
    this.engine.type = 'sawtooth'; this.engine.frequency.value = 60;
    const filter = this.ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 420;
    this.engineGain = this.ctx.createGain(); this.engineGain.gain.value = this.muted ? 0 : 0.035;
    this.engine.connect(filter).connect(this.engineGain).connect(this.ctx.destination);
    this.engine.start();
  },
  setEngine(speedRatio, boosting) {
    if (!this.engine) return;
    const target = 55 + speedRatio * 165 + (boosting ? 45 : 0);
    this.engine.frequency.setTargetAtTime(target, this.ctx.currentTime, 0.08);
  },
  stopEngine() {
    if (this.engine) { try { this.engine.stop(); } catch (e) {} this.engine = null; }
  },
};
