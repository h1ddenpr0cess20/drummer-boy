/**
 * The montage. A scene is one to four bars long and is cut to the music: `plan(...)` gives, for a moment of it, the views to draw, each
 * a camera and where on the page its picture lies. There is nothing in the picture but him, so views are laid over one another on the
 * black with no frames. All of it is worked from the beat, so the same beat always gives the same film.
 *
 * The kit is about the origin, its front to +z, his left +x: heads at 0.6 to 0.9 m, his face at 1.3.
 */
const TAU = 2 * Math.PI, mix = (a, b, t) => a + (b - a) * t, ease = (t) => t * t * (3 - 2 * t), clamp01 = (t) => Math.min(1, Math.max(0, t));
const hash = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const pick = (list, n) => list[Math.floor(hash(n) * list.length) % list.length];
const FACE = [0.05, 1.27, -0.45], KIT = [-0.05, 0.75, -0.1];

/** Each: (t: 0 to 1 through the scene, s: seconds into it, side: 1 or -1) to { at, look, fov, roll }. No floor, so a camera can go under it. */
export const SHOTS = {
  front: (t, s, m) => ({ at: [m * mix(-0.9, 0.9, t), 0.75, 3.4], look: KIT, fov: 38, roll: 0 }),
  // Lying on the floor in front of the kick.
  low: (t, s, m) => ({ at: [m * mix(1.35, 0.45, ease(t)), -0.02, mix(1.75, 1.35, t)], look: [0.02, 0.84, -0.25], fov: 64, roll: m * mix(-0.22, 0.1, t) }),
  // Under the floor, looking up through it all.
  worm: (t, s, m) => ({ at: [m * mix(0.9, -0.3, t), -1.7, mix(1.1, 0.2, t)], look: [0, 0.8, -0.15], fov: 52, roll: m * mix(-0.5, 0.7, t) }),
  well: (t) => ({ at: [0.01, -2.6, -0.1], look: [0, 1, -0.12], fov: 42, roll: mix(0, TAU * 0.35, t) }),
  bird: (t, s, m) => ({ at: [0.02, 4.1, -0.08], look: [0, 0.5, -0.1], fov: 36, roll: m * mix(0.2, 1.5, t) }),
  behind: (t, s, m) => ({ at: [m * mix(0.95, 0.35, t), mix(1.3, 1.85, t), -1.75], look: [0, 0.72, 0.2], fov: 62, roll: m * 0.12 }),
  // Past the cymbals to his face.
  face: (t, s, m) => ({ at: [mix(0.26, 0.04, t) * m, mix(1.02, 1.14, t), 0.5], look: FACE, fov: 40, roll: m * mix(0.18, 0.02, t) }),
  afro: (t, s, m) => ({ at: [m * 0.75, 1.02, mix(0.25, 0.02, t)], look: [0.05, 1.4, -0.5], fov: 44, roll: m * -0.25 }),
  hats: (t) => ({ at: [mix(1.45, 1.2, t), mix(0.72, 0.98, t), mix(0.35, -0.05, t)], look: [0.34, 0.92, -0.16], fov: 46, roll: 0.2 }),
  hands: (t, s, m) => ({ at: [m * mix(0.35, -0.2, t), 1.62, 0.36], look: [0.06, 0.72, -0.24], fov: 50, roll: m * mix(-0.3, 0.12, t) }),
  ride: (t) => ({ at: [mix(-1.6, -1.25, t), 1.55, 0.95], look: [-0.45, 0.95, -0.1], fov: 48, roll: -0.18 }),
  kick: (t, s, m) => ({ at: [-0.125 + m * mix(0.55, 0.05, t), 0.12, mix(1.5, 1.1, t)], look: [-0.1, 0.6, 0], fov: 86, roll: m * 0.14 }),
  foot: (t) => ({ at: [mix(-0.95, -0.75, t), 0.16, mix(-0.75, -0.45, t)], look: [-0.1, 0.14, -0.28], fov: 48, roll: -0.12 }),
  side: (t, s, m) => ({ at: [m * 3.1, mix(0.35, 0.8, t), -0.1], look: [0, 0.78, -0.12], fov: 34, roll: 0 }),
  // The lens pulled one way as the camera goes the other.
  vertigo: (t) => { const d = mix(5.5, 1.5, ease(t)); return { at: [0.1, 0.45, d - 0.4], look: [0, 0.85, -0.4], fov: (2 * Math.atan(1.15 / d) * 180) / Math.PI, roll: 0 }; },
  orbit: (t, s, m) => { const a = m * (0.5 + t * TAU * 0.6); return { at: [Math.sin(a) * 3, mix(0.1, 1.5, ease(t)), Math.cos(a) * 3 - 0.1], look: KIT, fov: 42, roll: m * 0.1 * Math.sin(t * TAU) }; },
};
export const ANGLES = Object.freeze([['auto', 'Montage'], ['front', 'Front'], ['low', 'On the floor'], ['worm', 'Under the kit'], ['bird', 'Overhead'], ['behind', 'Behind him'], ['face', 'Face'], ['hands', 'Hands'], ['kick', 'Kick'], ['side', 'Side'], ['orbit', 'Orbit']].map(Object.freeze));

/** Where a picture lies: its middle, in half pages from the middle of the page (right, up), and its size. */
const CENTER = { x: 0, y: 0, k: 1 };
const view = (shot, t, s, m, place = CENTER, more = {}) => ({ ...SHOTS[shot](t, s, m), shot, ...CENTER, ...place, ...more });

/**
 * The scenes. Each is { bars, trippy, make({ t (0 to 1), beat (into it), s, side, seed, tall, accents }) } to { views, effect }.
 * `cuts` are the beats a cut may fall on in it: the accents of the music.
 */
const SCENES = {
  // Small and off to one side, all that black beside him, drifting.
  corner: { bars: 2, make: ({ t, s, side, seed, tall }) => ({ views: [view(pick(['side', 'front', 'orbit'], seed), t, s, side, tall ? { x: side * mix(-0.25, 0.1, t), y: pick([-0.5, 0.45], seed + 1), k: 0.42 } : { x: side * mix(-0.74, -0.58, t), y: pick([-0.32, 0.3, 0], seed + 1), k: 0.4 }) ] }) },
  void: { bars: 2, make: ({ t, s, side, seed }) => ({ views: [view(pick(['well', 'bird', 'orbit', 'worm'], seed), t, s, side, { x: side * mix(0.32, -0.3, t), y: mix(-0.12, 0.16, t), k: mix(0.24, 0.42, t * t) })] }) },
  // One slow travel the whole width of the page and off it.
  pan: { bars: 2, make: ({ t, s, side }) => ({ views: [view('front', 0.5, s, side, { x: side * mix(-1.05, 1.05, t), y: -0.08, k: 1 }, { at: [side * mix(1.7, -1.7, t), 0.3, 3.2] })] }) },
  hero: { bars: 1, make: ({ t, s, side, seed, tall }) => ({ views: [view(pick(['low', 'low', 'kick', 'worm'], seed), t, s, side, tall ? CENTER : { x: side * 0.22, y: -0.04, k: 1.3 })] }) },
  close: { bars: 1, make: ({ t, s, side, seed, tall }) => ({ views: [view(pick(['face', 'hands', 'afro', 'hats', 'behind'], seed), t, s, side, tall ? CENTER : { x: side * -0.42, y: 0, k: 1 })] }) },
  toms: { bars: 1, make: ({ t, s, side, seed }) => ({ views: [view(pick(['hands', 'bird', 'behind', 'ride'], seed), t, s, side)] }) },
  // A hard cut on every accent.
  cutup: { bars: 1, make: ({ beat, cuts, s, seed, tall }) => {
    const i = cuts.filter((c) => c <= beat + 1e-6).length, from = cuts[i - 1] ?? 0, to = cuts[i] ?? 4, order = ['low', 'hands', 'face', 'kick', 'bird', 'hats', 'worm', 'afro', 'foot', 'ride'];
    const n = seed * 7 + i, m = hash(n) < 0.5 ? 1 : -1;
    return { views: [view(order[Math.floor(hash(seed) * 10 + i * 3) % order.length], clamp01((beat - from) / (to - from)) * 0.5, s, m, { x: tall ? 0 : m * mix(0, 0.5, hash(n + 3)), y: mix(-0.12, 0.12, hash(n + 5)), k: mix(0.7, 1.15, hash(n + 9)) })], cut: i };
  } },
  // Face, hands and foot at once, each coming in on its beat.
  three: { bars: 2, make: ({ t, beat, s, side, tall }) => {
    const all = tall
      ? [view('face', t, s, side, { x: side * 0.3, y: 0.6, k: 0.4 }), view('hands', t, s, side, { x: side * -0.25, y: 0.02, k: 0.44 }), view('kick', t, s, side, { x: side * 0.2, y: -0.62, k: 0.4 })]
      : [view('face', t, s, side, { x: side * -0.62, y: 0.2, k: 0.72 }), view('hands', t, s, side, { x: 0, y: -0.18, k: 0.68 }), view('kick', t, s, side, { x: side * 0.64, y: 0.12, k: 0.66 })];
    return { views: all.filter((_, i) => beat >= i) };
  } },
  // His face, huge, and all of him, small, over by it.
  giant: { bars: 2, make: ({ t, s, side, tall }) => ({ views: [view('face', t * 0.6, s, side, { x: tall ? 0 : side * -0.42, y: tall ? 0.4 : 0, k: tall ? 0.8 : 1.25 }), view('orbit', t, s, -side, { x: side * (tall ? 0.3 : 0.6), y: tall ? -0.6 : -0.42, k: 0.32 })] }) },
  // Prints of him left across the page, one a beat, the last of them moving.
  prints: { bars: 1, make: ({ beat, s, side, seed, tall }) => {
    const n = 4, i = Math.min(n - 1, Math.floor(beat)), u = i / (n - 1), shot = pick([['side', 'low', 'front', 'behind'], ['front', 'worm', 'bird', 'low']], seed)[i];
    return { views: [view(shot, 0.3 + 0.3 * (beat - i), s, side, tall ? { x: side * (i % 2 ? 0.35 : -0.35), y: mix(0.68, -0.68, u), k: 0.34 } : { x: side * mix(-0.76, 0.76, u), y: (i % 2 ? 0.24 : -0.2), k: 0.52 })], effect: 'prints', cut: i };
  } },
  // The one picture away and away down a hall.
  hall: { bars: 2, trippy: true, make: ({ t, s, side, seed }) => ({ views: [view(pick(['low', 'front', 'vertigo'], seed), t, s, side, { x: side * mix(-0.3, 0.05, t), y: -0.08, k: 0.9 })], effect: 'hall', side }) },
  tunnel: { bars: 2, trippy: true, make: ({ t, beat, s, side, seed }) => ({ views: [view(pick(['worm', 'orbit', 'well', 'low'], seed), t, s, side, { ...CENTER, k: 0.62 })], effect: 'tunnel', side, count: beat * 2 }) },
  mirror: { bars: 2, trippy: true, make: ({ t, s, side, seed }) => ({ views: [view(pick(['hats', 'low', 'worm', 'afro', 'behind'], seed), t, s, side, { x: mix(-0.34, 0.12, t), y: 0, k: 0.85 })], effect: 'mirror' }) },
  wheel: { bars: 2, trippy: true, make: ({ t, s, side, seed }) => ({ views: [view(pick(['worm', 'orbit', 'side'], seed), t, s, side, { x: 0, y: 0.62, k: 0.36 })], effect: 'wheel', turn: side * t * 1.2 }) },
};
const REEL = ['corner', 'hero', 'prints', 'tunnel', 'close', 'pan', 'cutup', 'mirror', 'three', 'void', 'hero', 'hall', 'giant', 'cutup', 'wheel', 'corner'];

/** What each bar of a beat is like: { cuts (its accents, in beats, about half a beat apart at least), toms (how many) }. */
export function barsOf(hits, bars) {
  return Array.from({ length: bars }, (_, i) => {
    const own = hits.filter((h) => h.beat >= i * 4 && h.beat < i * 4 + 4), cuts = [];
    for (const h of own) { const b = h.beat - i * 4; if (h.force === 1 && b > 0.4 && (!cuts.length || b - cuts[cuts.length - 1] >= 0.49)) cuts.push(b); }
    return { cuts: cuts.length > 1 ? cuts : [1, 2, 3], toms: own.filter((h) => ['tom1', 'tom2', 'floor'].includes(h.on)).length };
  });
}

/** Lays out the film as it is needed: the scene that is on at `beat` (counted from the start of the music), for `bars` as they come round. */
export function createDirector() {
  let reel = [], start = 0;
  const reset = (seed = 0) => { start = seed; reel = []; };
  function sceneAt(bar, about, fried, quick, shift) {
    if (reel.length && bar < reel[0].bar) reel = [];
    let end = reel.length ? reel[reel.length - 1].bar + reel[reel.length - 1].bars : 0, n = reel.length ? reel[reel.length - 1].n + 1 : start;
    // (Come in on the middle of it: the bars before are not gone through one by one.)
    if (bar - end > 64) { end = bar; reel = []; }
    while (end <= bar) {
      let name = REEL[n % REEL.length];
      if (!fried && SCENES[name].trippy) name = pick(['corner', 'hero', 'close'], n);
      // A fill has the camera on the drums.
      if (about[((end + shift) % about.length + about.length) % about.length].toms >= 4) name = pick(['toms', 'cutup', 'hero'], n * 3 + 1);
      const { bars } = SCENES[name], long = quick ? bars * 2 : bars;
      reel.push({ bar: end, bars: long, name, n, side: hash(n * 5 + 2) < 0.5 ? 1 : -1 });
      end += long; n++;
    }
    while (reel.length > 3 && reel[1].bar + reel[1].bars < bar) reel.shift();
    return reel.find((r) => bar >= r.bar && bar < r.bar + r.bars);
  }
  return {
    reset,
    /** { views, effect, cut (what changes when the picture is cut), name }. `s` is seconds, `angle` one of ANGLES, `tall` a page higher than it is wide, `shift` how many bars further into its loop the music is than the film. */
    plan({ beat, s, about, angle = 'auto', fried = true, tall = false, bpm = 100, shift = 0 }) {
      if (angle !== 'auto') {
        const t = 0.5 - 0.5 * Math.cos((beat / 32) * TAU);
        return { name: angle, cut: angle, effect: null, views: [view(angle, angle === 'orbit' ? (beat / 32) % (1 / 0.6) : t, s, 1)] };
      }
      const bar = Math.max(0, Math.floor(beat / 4 + 1e-9)), scene = sceneAt(bar, about, fried, bpm >= 160, shift), into = Math.max(0, beat - scene.bar * 4), local = bar - scene.bar;
      const made = SCENES[scene.name].make({ t: clamp01(into / (scene.bars * 4)), beat: ['three', 'tunnel'].includes(scene.name) ? into : into - local * 4, s, side: scene.side, seed: scene.n + 1, tall, cuts: about[((bar + shift) % about.length + about.length) % about.length].cuts });
      return { effect: null, ...made, name: scene.name, scene: scene.n, cut: `${scene.n}/${['cutup', 'prints'].includes(scene.name) ? `${local}/${made.cut}` : ''}` };
    },
  };
}
/** Waiting: he sits, small, off to one side, and the camera goes slowly round. */
export const waiting = (s, tall) => ({ name: 'waiting', cut: 'waiting', effect: null, views: [{ ...SHOTS.front(0.5 + 0.5 * Math.sin(s * 0.13), s, 1), at: [Math.sin(s * 0.16) * 2.4, 0.45 + 0.35 * Math.sin(s * 0.11), 2.9], look: KIT, shot: 'waiting', x: tall ? 0 : -0.42 + 0.06 * Math.sin(s * 0.2), y: -0.04, k: tall ? 1.05 : 0.8 }] });
