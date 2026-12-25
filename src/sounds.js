/**
 * The drums, worked out sample by sample (nothing is loaded): `drum(voice, kit, rate)` is a mono Float32Array.
 * A kit is a set of numbers for the same few models, a skin (a pitch that falls, and its overtones), snare wires and bronze.
 */
export const KITS = Object.freeze({
  tape: { name: 'Dusty tape', kick: { f: 52, drop: 90, fall: 0.03, ring: 0.2, click: 0.35 }, snare: { f: 176, ring: 0.09, wires: 0.13, tone: 0.75, hp: 900, lp: 6200 }, tom: { k: 0.94, ring: 0.26 }, bronze: { k: 0.86, ring: 0.75, lp: 7800 }, room: 0.16, drive: 2.2, lp: 7600 },
  room: { name: 'Live room', kick: { f: 58, drop: 120, fall: 0.022, ring: 0.17, click: 0.6 }, snare: { f: 196, ring: 0.11, wires: 0.19, tone: 0.7, hp: 1100, lp: 11000 }, tom: { k: 1, ring: 0.38 }, bronze: { k: 1, ring: 1, lp: 15000 }, room: 0.3, drive: 1.1, lp: 17000 },
  boom: { name: 'Machine boom', kick: { f: 44, drop: 110, fall: 0.035, ring: 0.62, click: 0.25 }, snare: { f: 188, ring: 0.1, wires: 0.15, tone: 0.55, hp: 1700, lp: 9500 }, tom: { k: 0.8, ring: 0.42, pure: true }, bronze: { k: 1.22, ring: 0.6, lp: 14000 }, room: 0.12, drive: 1.6, lp: 15000 },
});
export const VOICES = Object.freeze(['crash', 'ride', 'open', 'hat', 'tom1', 'tom2', 'floor', 'snare', 'kick', 'foot']);

const TAU = 2 * Math.PI;
function noise(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return (s / 2147483647) * 2 - 1; }; }
/** A filter of two poles (the cookbook's), run over `x` where it lies. */
function filter(x, rate, type, f, q = 0.707) {
  const w = TAU * Math.min(0.47, f / rate), c = Math.cos(w), a = Math.sin(w) / (2 * q), n = 1 + a;
  const [b0, b1, b2] = type === 'lp' ? [(1 - c) / 2, 1 - c, (1 - c) / 2] : type === 'hp' ? [(1 + c) / 2, -(1 + c), (1 + c) / 2] : [a, 0, -a];
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const v = x[i], y = (b0 * v + b1 * x1 + b2 * x2 + 2 * c * y1 - (1 - a) * y2) / n;
    x2 = x1; x1 = v; y2 = y1; y1 = y; x[i] = y;
  }
  return x;
}
const fill = (n, f) => { const out = new Float32Array(n); for (let i = 0; i < n; i++) out[i] = f(i); return out; };
const peak = (x, to) => { let m = 1e-9; for (const v of x) m = Math.max(m, Math.abs(v)); for (let i = 0; i < x.length; i++) x[i] *= to / m; return x; };

function skin(rate, { f, drop, fall, ring, click = 0, over = [] }) {
  const phase = [0, ...over.map(() => 0)], hiss = noise(11), n = Math.floor(rate * Math.min(2.2, ring * 7 + 0.05));
  const tick = filter(fill(n, (i) => hiss() * Math.exp(-i / rate / 0.004)), rate, 'bp', 3200, 0.8);
  return fill(n, (i) => {
    const t = i / rate, pitch = f + drop * Math.exp(-t / fall);
    let v = 0;
    [[1, 1, 1], ...over].forEach(([k, much, short], j) => { phase[j] += (TAU * pitch * k) / rate; v += Math.sin(phase[j]) * much * Math.exp(-t / (ring * short)); });
    return v * Math.min(1, t / 0.0012) + tick[i] * click * 3;
  });
}
function snare(rate, { f, ring, wires, tone, hp, lp }) {
  const n = Math.floor(rate * (wires * 5 + 0.05)), hiss = noise(77);
  const buzz = filter(filter(fill(n, (i) => { const t = i / rate; return hiss() * (0.75 * Math.exp(-t / wires) + 0.6 * Math.exp(-t / 0.018)); }), rate, 'hp', hp), rate, 'lp', lp);
  const body = skin(rate, { f, drop: f * 0.9, fall: 0.008, ring, click: 0.5, over: [[1.59, 0.55, 0.7], [2.14, 0.25, 0.5]] });
  return fill(n, (i) => buzz[i] * 0.9 + (body[i] ?? 0) * tone * 0.6);
}
/** Bronze: forty partials with no common note, the high ones gone first, in a wash of noise. */
function bronze(rate, { low, high, ring, wash, hp, lp, bell = 0, seconds, attack = 0.0008 }) {
  const n = Math.floor(rate * seconds), roll = noise(low | 1), hiss = noise(331), out = new Float32Array(n);
  for (let k = 0; k < 40; k++) {
    const f = low * (high / low) ** ((k + 0.5 * roll()) / 39), much = 0.5 + 0.5 * roll(), t = ring * (1.15 - 0.75 * (k / 39)) * (0.7 + 0.3 * roll());
    // (A turning vector for each: far cheaper than a sine a sample.)
    const w = (TAU * Math.min(f, rate * 0.45)) / rate, c = Math.cos(w), s = Math.sin(w), die = Math.exp(-1 / (rate * t));
    let x = Math.cos(k * 2.4) * much, y = Math.sin(k * 2.4) * much;
    for (let i = 0; i < n; i++) { out[i] += y; const nx = (x * c - y * s) * die; y = (x * s + y * c) * die; x = nx; }
  }
  for (let i = 0; i < n; i++) {
    const t = i / rate;
    out[i] = out[i] * 0.12 + hiss() * wash * (0.7 * Math.exp(-t / (ring * 0.55)) + 0.5 * Math.exp(-t / 0.02)) + bell * (Math.sin(TAU * 1130 * t) + 0.7 * Math.sin(TAU * 1787 * t) + 0.5 * Math.sin(TAU * 2711 * t)) * Math.exp(-t / 0.3);
  }
  filter(filter(out, rate, 'hp', hp), rate, 'lp', lp);
  // (Away to nothing by the end.)
  return out.map((v, i) => v * Math.min(1, i / rate / attack) * Math.min(1, (n - i) / (rate * 0.03)));
}

const LEVEL = { kick: 0.95, snare: 0.8, tom1: 0.75, tom2: 0.78, floor: 0.85, hat: 0.34, open: 0.36, foot: 0.24, crash: 0.55, ride: 0.36 };
export function drum(voice, kit, rate) {
  const { kick, snare: sn, tom, bronze: br } = KITS[kit];
  const skinned = (f, ring) => skin(rate, { f: f * tom.k, drop: f * 0.55, fall: 0.045, ring: ring * tom.ring, click: 0.3, over: tom.pure ? [] : [[1.52, 0.35, 0.5], [2.05, 0.18, 0.35]] });
  const cym = (o) => bronze(rate, { ...o, low: o.low * br.k, high: o.high * br.k, ring: o.ring * br.ring, lp: br.lp });
  const x = {
    kick: () => skin(rate, { ...kick, over: [[1.5, 0.18, 0.4]] }),
    snare: () => snare(rate, sn),
    tom1: () => skinned(168, 0.8), tom2: () => skinned(124, 0.95), floor: () => skinned(82, 1.25),
    hat: () => cym({ low: 3100, high: 14500, ring: 0.035, wash: 0.55, hp: 6200, seconds: 0.16 }),
    foot: () => cym({ low: 2300, high: 11000, ring: 0.028, wash: 0.5, hp: 3600, seconds: 0.14, attack: 0.004 }),
    open: () => cym({ low: 2900, high: 14500, ring: 0.32, wash: 0.5, hp: 5600, seconds: 0.95 }),
    crash: () => cym({ low: 520, high: 13500, ring: 1.05, wash: 0.75, hp: 700, seconds: 2.8 }),
    ride: () => cym({ low: 900, high: 12500, ring: 0.7, wash: 0.16, hp: 1400, bell: 0.16, seconds: 1.8 }),
  }[voice]();
  return peak(x, LEVEL[voice]);
}
/** A small dark room, for a convolver: [left, right]. */
export function roomOf(rate) {
  return [5, 19].map((seed) => { const h = noise(seed), n = Math.floor(rate * 0.7); return filter(fill(n, (i) => { const t = i / rate; return t < 0.006 ? 0 : h() * Math.exp(-t / 0.13); }), rate, 'lp', 5200); });
}
