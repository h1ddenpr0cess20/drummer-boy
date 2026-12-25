import * as GFX from 'madness-engine/gfx';
import { layoutOf, ORIGIN } from 'madness-engine/instruments/drumkit/layout';

/**
 * What is drawn on the picture by hand: the lines of a thing shaking, a stick's sweep, the burst off a hard hit. Everything is placed on
 * the kit in three dimensions and drawn flat in ink, white with black round it, again a few times a second. How far along each is comes
 * from how long ago its hit was heard, and nothing else.
 */
const TAU = Math.PI * 2, rand = (n) => { const s = Math.sin(n * 91.7 + 3.1) * 43758.5453; return s - Math.floor(s); };
const BOIL = 14;
const V = new GFX.Vector3();

/** The round things of the kit, in its own frame: { at (the middle), u, w (across it, two ways), up, r }. */
export function roundsOf(size) {
  const { drums, cymbals } = layoutOf(size), out = {};
  for (const [name, d] of Object.entries({ ...drums, ...cymbals })) {
    let up = d.up, at = d.at;
    if (name === 'kick') { up = [0, 0, 1]; at = [d.at[0], d.at[1], d.at[2] + d.depth]; }
    const side = Math.abs(up[1]) > 0.5 ? [1, 0, 0] : [0, 1, 0], n = new GFX.Vector3(...up), u = new GFX.Vector3(...side).cross(n).normalize(), w = n.clone().cross(u);
    out[name] = { at: at.map((v, i) => (v - ORIGIN[i]) / 1000), u: u.toArray(), w: w.toArray(), up, r: d.r / 1000, bronze: name in cymbals };
  }
  return out;
}

/** The page a view is drawn on: `project` takes a point of the kit to it, in pixels. */
export function lens(camera, width, height) {
  camera.updateMatrixWorld();
  const M = new GFX.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), e = M.elements;
  return (p) => {
    const w = e[3] * p[0] + e[7] * p[1] + e[11] * p[2] + e[15];
    if (w < 0.05) return null;
    V.set(...p).applyMatrix4(M);
    return [(V.x * 0.5 + 0.5) * width, (0.5 - V.y * 0.5) * height, w];
  };
}

export function createInk(rounds) {
  const live = [], sweep = { L: [], R: [] };
  const on = (o, a, k, lift = 0) => o.at.map((v, i) => v + (o.u[i] * Math.cos(a) + o.w[i] * Math.sin(a)) * o.r * k + o.up[i] * lift);

  /** A stroke through `points`, as wide as `width(0 to 1)`: a black one a little wider under the white. */
  function stroke(g, points, width, px) {
    const at = points.filter(Boolean);
    if (at.length < 2 || at.length < points.length) return;
    for (const [color, more] of [['#000', 1.6 * px], ['#fff', 0]]) {
      g.fillStyle = color;
      g.beginPath();
      const back = [];
      at.forEach(([x, y], i) => {
        const a = at[Math.max(0, i - 1)], b = at[Math.min(at.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, w = width(i / (at.length - 1)) * px / 2 + more;
        g[i ? 'lineTo' : 'moveTo'](x - (dy / l) * w, y + (dx / l) * w);
        back.push([x + (dy / l) * w, y - (dx / l) * w]);
      });
      for (const [x, y] of back.reverse()) g.lineTo(x, y);
      g.closePath();
      g.fill();
    }
  }
  const spindle = (w) => (t) => w * Math.sin(Math.PI * Math.min(1, Math.max(0, t))) ** 0.7;

  return {
    clear() { live.length = 0; sweep.L.length = sweep.R.length = 0; },
    /** A hit that has just been heard: { time, hit }. */
    hit(h) { live.push(h); },
    /** Where the tips of the sticks are now (in the kit's frame), for their sweeps. */
    follow(time, tips) {
      for (const S of ['L', 'R']) {
        const s = sweep[S];
        if (s.length && time <= s[s.length - 1].time) continue;
        s.push({ time, at: tips[S] });
        while (s.length && time - s[0].time > 0.11) s.shift();
      }
      while (live.length && time - live[0].time > 2.2) live.shift();
    },
    /** How hard, 0 to 1, `on` was hit and how much of that is left at `time`, dying in `last` seconds. */
    pulse(name, time, last) { let v = 0; for (const { time: t, hit } of live) if (hit.on === name && time >= t) v = Math.max(v, hit.force * Math.exp(-(time - t) / last)); return v; },

    /** Behind him: lines run in from the edges of the page to what was hit hardest. */
    under(g, project, time, { width, height, px, fried }) {
      for (const { time: t, hit } of live) {
        const age = time - t, big = hit.on === 'crash' ? 0.42 : hit.on === 'snare' && hit.force === 1 ? 0.13 : 0;
        if (!big || age < 0 || age > big || hit.force < 0.7) continue;
        const o = rounds[hit.on], c = project(o.at);
        if (!c) continue;
        const u = age / big, seed = Math.floor(t * 50) + Math.floor(age * BOIL) * 13, n = hit.on === 'crash' ? 64 : 34, far = Math.hypot(width, height);
        g.fillStyle = '#fff';
        for (let i = 0; i < n; i++) {
          const a = ((i + rand(seed + i)) / n) * TAU, near = far * (0.2 + 0.2 * rand(seed + i * 3) + 0.5 * u), w = (1 - u) * far * 0.0045 * (0.3 + rand(seed + i * 7)) * (fried ? 1.3 : 1);
          const cs = Math.cos(a), sn = Math.sin(a);
          g.beginPath();
          g.moveTo(c[0] + cs * near, c[1] + sn * near);
          g.lineTo(c[0] + cs * far - sn * w, c[1] + sn * far + cs * w);
          g.lineTo(c[0] + cs * far + sn * w, c[1] + sn * far - cs * w);
          g.fill();
        }
      }
    },

    /** Over him: what is shaking, and the sticks. */
    over(g, project, time, { px, size }) {
      // (Lines as heavy as what they are drawn round is near.)
      const near = (o) => { const a = project(o.at), b = project(on(o, 0, 1)), c = project(on(o, TAU / 4, 1)); return a && b && c ? Math.max(Math.hypot(a[0] - b[0], a[1] - b[1]), Math.hypot(a[0] - c[0], a[1] - c[1])) : 0; };
      for (const { time: t, hit } of live) {
        const age = time - t, o = rounds[hit.on];
        if (age < 0) continue;
        const across = near(o);
        if (!across || across > size * 2) continue;
        const heavy = Math.min(2.4, Math.max(0.55, across / (90 * px))) * (0.55 + 0.6 * hit.force), frame = Math.floor(age * BOIL), seed = Math.floor(t * 100) + frame * 17;
        if (o.bronze) {
          // Bronze shakes: arcs broken round its rim, trembling, further out as they die.
          const last = hit.on === 'crash' ? 1.3 : hit.open ? 0.55 : hit.on === 'ride' ? 0.3 : 0.13;
          if (age > last) continue;
          const left = 1 - age / last, rings = hit.on === 'crash' ? 4 : hit.open || hit.on === 'ride' ? 2 : 1;
          for (let k = 0; k < rings; k++) for (let j = 0; j < 4; j++) {
            if (rand(seed + k * 11 + j) > 0.35 + left * 0.6) continue;
            const a0 = (j + rand(seed + j * 5 + k)) * TAU / 4, len = 0.4 + 0.7 * rand(seed + j * 3 + k * 7), out = 1.09 + k * 0.13 + (1 - left) * 0.2;
            const points = Array.from({ length: 22 }, (_, i) => { const a = a0 + (i / 21) * len; return project(on(o, a, out + 0.022 * left * Math.sin(i * 2.1 + frame * 2), 0.02 * left * Math.sin(age * 90 + k * 2))); });
            stroke(g, points, spindle(heavy * 2.6 * left + 0.5), px);
          }
        } else if (hit.on === 'kick') {
          const last = 0.1 + 0.2 * hit.force;
          if (age > last) continue;
          const u = age / last;
          for (let k = 0; k < 2; k++) for (let j = 0; j < 5; j++) {
            const a0 = ((j + 0.6 * rand(seed + j + k * 9)) / 5) * TAU, out = 1.06 + k * 0.16 + u * 0.34;
            stroke(g, Array.from({ length: 18 }, (_, i) => project(on(o, a0 + (i / 17) * 0.95, out + 0.012 * Math.sin(i * 2.6 + frame), 0.05 + u * 0.12))), spindle(heavy * 3.4 * (1 - u) + 0.4), px);
          }
        } else {
          // A skin throws lines off its rim.
          const last = 0.07 + 0.11 * hit.force;
          if (age > last || hit.force < 0.3) continue;
          const u = age / last, n = 9 + Math.round(9 * hit.force);
          for (let i = 0; i < n; i++) {
            const a = ((i + 0.7 * rand(seed + i)) / n) * TAU, from = 1.1 + 0.5 * u, to = from + (0.16 + 0.5 * hit.force * rand(seed + i * 3)) * (1 - u * 0.6);
            stroke(g, [0, 0.5, 1].map((v) => project(on(o, a, from + (to - from) * v, 0.03 + v * 0.1 * hit.force))), (v) => heavy * 3 * (1 - v) * (1 - u * 0.5) + 0.3, px);
          }
        }
      }
      // The sweep of a stick, when it goes fast enough to leave one.
      for (const S of ['L', 'R']) {
        const s = sweep[S];
        if (s.length < 3) continue;
        const at = s.map((p) => project(p.at)), span = s[s.length - 1].time - s[0].time, way = s.slice(1).reduce((d, p, i) => d + Math.hypot(...p.at.map((v, k) => v - s[i].at[k])), 0);
        if (span <= 0 || way / span < 2.6 || at.some((p) => !p)) continue;
        for (let k = 0; k < 3; k++) stroke(g, at.map(([x, y], i) => [x + (k - 1) * 5 * px * Math.sin(i), y + (k - 1) * 4 * px]).slice(k), (v) => v * (3.2 - k) * 1.1, px * 0.9);
      }
    },
    /** Marks either side of his head as it is thrown about: `head` and `up` in the kit's frame, `much` 0 to 1. */
    shake(g, project, time, head, much, px) {
      if (much < 0.35) return;
      const c = project(head), top = project([head[0], head[1] + 0.3, head[2]]);
      if (!c || !top) return;
      const r = Math.hypot(top[0] - c[0], top[1] - c[1]), f = Math.floor(time * BOIL), tilt = Math.atan2(top[1] - c[1], top[0] - c[0]);
      if (r < 12 * px || r > 700 * px) return;
      for (const m of [-1, 1]) for (let k = 0; k < 3; k++) {
        const len = 0.62 - k * 0.12, out = r * (1.12 + k * 0.17 + 0.03 * rand(f + k));
        stroke(g, Array.from({ length: 12 }, (_, i) => { const a = tilt + m * (0.95 + (i / 11 - 0.5) * len + 0.05 * rand(f * 3 + k)); return [c[0] + Math.cos(a) * out, c[1] + Math.sin(a) * out]; }), spindle((3.2 - k * 0.7) * much * Math.min(2, r / (80 * px))), px);
      }
    },
  };
}
