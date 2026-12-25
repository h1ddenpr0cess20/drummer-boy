import { KITS, VOICES, drum, roomOf } from './sounds.js';
import { Timeline } from './timeline.js';

/** Where each sits, left to right as the drummer is seen from the front (his left is the right of the picture). */
const PAN = { crash: 0.35, hat: 0.4, open: 0.4, foot: 0.4, snare: 0.08, tom1: 0.12, tom2: -0.22, floor: -0.42, ride: -0.5, kick: 0 };
/** How far ahead the sound is scheduled (seconds), and with the page in the background, where timers come once a second. */
const AHEAD = 0.13, AHEAD_HIDDEN = 1.6;
/** And with nobody at the controls to be kept waiting: enough to ride out a stall. */
const AHEAD_ALONE = 0.8;
/** How long he has from the button to the first beat. */
export const PICKUP = 0.45;

/**
 * The sound, and the clock everything is drawn to. `now()` is the moment of the music that is coming out of the speakers, not the one
 * being worked on: the output's latency is taken off. `heard()` gives the hits as they are reached, for what is drawn on them.
 */
export class Player {
  constructor() { this.timeline = new Timeline(); this.queue = []; this.kit = 'tape'; this.volume = 0.8; this.ctx = null; this.alone = false; }
  get playing() { return this.timeline.running; }

  /** Makes the sound, the first time (from a click: browsers ask for one). */
  open() {
    if (this.ctx) { if (this.ctx.state !== 'running') this.ctx.resume(); return; }
    const ctx = this.ctx = new (window.AudioContext ?? window.webkitAudioContext)({ latencyHint: 'interactive' });
    ctx.resume();
    this.master = ctx.createGain();
    this.master.gain.value = this.volume;
    const squash = ctx.createDynamicsCompressor();
    Object.assign(squash.threshold, { value: -14 }); Object.assign(squash.ratio, { value: 4 }); Object.assign(squash.attack, { value: 0.004 }); Object.assign(squash.release, { value: 0.12 });
    this.drive = ctx.createWaveShaper();
    this.tone = ctx.createBiquadFilter();
    this.tone.type = 'lowpass';
    this.wet = ctx.createGain();
    const room = ctx.createConvolver(), [l, r] = roomOf(ctx.sampleRate), ir = ctx.createBuffer(2, l.length, ctx.sampleRate);
    ir.copyToChannel(l, 0); ir.copyToChannel(r, 1);
    room.buffer = ir;
    this.bus = ctx.createGain();
    this.bus.connect(this.drive).connect(this.tone).connect(squash);
    this.bus.connect(this.wet).connect(room).connect(squash);
    squash.connect(this.master).connect(ctx.destination);
    this.pans = Object.fromEntries(VOICES.map((v) => { const p = ctx.createStereoPanner(); p.pan.value = PAN[v]; p.connect(this.bus); return [v, p]; }));
    this.buffers = {};
    this.setKit(this.kit);
    this.timer = setInterval(() => this.schedule(), 25);
    document.addEventListener('visibilitychange', () => this.schedule());
  }
  setKit(kit) {
    this.kit = kit;
    if (!this.ctx) return;
    const { drive, lp, room } = KITS[kit], curve = new Float32Array(1025);
    for (let i = 0; i < curve.length; i++) curve[i] = Math.tanh((i / 512 - 1) * drive) / Math.tanh(drive);
    this.drive.curve = curve;
    this.tone.frequency.value = lp;
    this.wet.gain.value = room;
    this.make(kit);
  }
  /** Works out the drums of `kit`, if they have not been. */
  make(kit) {
    this.buffers[kit] ??= Object.fromEntries(VOICES.map((v) => { const x = drum(v, kit, this.ctx.sampleRate), b = this.ctx.createBuffer(1, x.length, this.ctx.sampleRate); b.copyToChannel(x, 0); return [v, b]; }));
  }
  setVolume(v) { this.volume = v; this.master?.gain.setTargetAtTime(v * v * 1.2, this.ctx.currentTime, 0.02); }

  /** Sounds `lane` at `time` on the audio clock. */
  strike(lane, force, time, step = 0) {
    const { ctx } = this, src = ctx.createBufferSource(), gain = ctx.createGain(), dull = ctx.createBiquadFilter();
    src.buffer = this.buffers[this.kit][lane];
    // (No two strokes quite alike.)
    src.playbackRate.value = 1 + 0.012 * Math.sin(step * 2.3 + lane.length);
    gain.gain.setValueAtTime(force ** 1.35, time);
    dull.type = 'lowpass';
    dull.frequency.value = 2200 + 17000 * force ** 1.5;
    src.connect(dull).connect(gain).connect(this.pans[lane]);
    // The hats shut on the open one.
    if (lane === 'hat' || lane === 'foot' || lane === 'open') { this.ringing?.gain.setTargetAtTime(0, time, 0.012); this.ringing = lane === 'open' ? gain : null; }
    src.start(time);
    (this.live ??= new Set()).add(src);
    src.onended = () => { this.live.delete(src); gain.disconnect(); };
  }
  schedule() {
    const { ctx, timeline } = this;
    if (!ctx || !timeline.running) return;
    const now = ctx.currentTime;
    for (const { time, hit, bpm, kit } of timeline.take(now + (document.hidden ? AHEAD_HIDDEN : this.alone ? AHEAD_ALONE : AHEAD))) {
      // (What a sleeping page was too late for is let go, not played in a heap.)
      if (time < now - 0.03) continue;
      // (A part may bring its own drums.)
      if (kit && kit !== this.kit) this.setKit(kit);
      this.strike(hit.lane, hit.force, Math.max(now, time), hit.step);
      this.queue.push({ time, hit, bpm });
    }
    timeline.prune(now - 1);
  }
  play(part) {
    this.open();
    this.queue = [];
    this.smooth = null;
    this.timeline.start(part, this.ctx.currentTime + PICKUP);
    // (`take` starts from the first beat.)
    this.schedule();
  }
  stop() {
    this.timeline.clear();
    this.queue = [];
    for (const src of this.live ?? []) { try { src.stop(this.ctx.currentTime + 0.02); } catch { /* it had not begun */ } }
  }
  /** Plays `part` from now on, in the same place, or from the top at the next bar. */
  change(part, { atBar = false } = {}) {
    if (!this.playing) return;
    const { timeline, ctx } = this, soon = Math.max(timeline.done, ctx.currentTime + 0.02);
    let when = atBar ? timeline.nextBar(ctx.currentTime) : soon;
    if (when < soon + 0.1 && atBar) when = timeline.nextBar(when + 0.05);
    timeline.change(part, when, atBar);
  }
  /** Plays `part` once the round that is on is over, if that is less than `within` seconds off and nothing is waiting: true if it was put on. */
  follow(make, within = 2) {
    const { timeline, ctx } = this, now = ctx.currentTime, span = timeline.spanAt(now);
    if (timeline.nextAfter(now)) return false;
    const { round } = span.part, end = timeline.timeIn(span, Math.max(1, Math.ceil(timeline.beatIn(span, Math.max(now, timeline.done)) / round - 1e-6)) * round);
    if (end - now > within) return false;
    timeline.change(make(), end, true);
    return true;
  }
  /** Taps `lane` by hand. */
  tap(lane, force = 0.8) { this.open(); this.strike(lane, force, this.ctx.currentTime + 0.005); }

  now() {
    const { ctx } = this;
    if (!ctx) return 0;
    const raw = ctx.currentTime - (ctx.outputLatency || ctx.baseLatency || 0), wall = performance.now() / 1000;
    // The audio clock goes in steps; the wall clock is even, and is kept to it.
    const off = raw - wall;
    if (this.smooth == null || Math.abs(off - this.smooth) > 0.06) this.smooth = off; else this.smooth += (off - this.smooth) * 0.05;
    return wall + this.smooth;
  }
  /** The hits that have been reached by `time`, each once. */
  heard(time) { const i = this.queue.findIndex((q) => q.time > time); return this.queue.splice(0, i < 0 ? this.queue.length : i); }
}
