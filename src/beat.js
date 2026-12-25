/**
 * A beat, as it is written down and as it is played.
 *
 * Written, it is { name, bpm, swing (0 to 1), div (steps to a beat: 4, or 3 for a shuffle), bars, lanes: { kick: 'X...x...' } }: a
 * character for each step, `.` nothing, `g` a ghost note, `x` a hit and `X` an accent. Played, it is a list of hits, each given to the
 * hand or foot that plays it. The sound and the drummer are both worked from that one list.
 */
export const LANES = Object.freeze([
  { id: 'crash', name: 'Crash', on: 'crash' },
  { id: 'ride', name: 'Ride', on: 'ride' },
  { id: 'open', name: 'Open hat', on: 'hihat' },
  { id: 'hat', name: 'Hat', on: 'hihat' },
  { id: 'tom1', name: 'High tom', on: 'tom1' },
  { id: 'tom2', name: 'Mid tom', on: 'tom2' },
  { id: 'floor', name: 'Floor tom', on: 'floor' },
  { id: 'snare', name: 'Snare', on: 'snare' },
  { id: 'kick', name: 'Kick', on: 'kick', foot: 'kick' },
  { id: 'foot', name: 'Hat pedal', on: 'hihat', foot: 'hihat' },
].map(Object.freeze));
export const LANE = Object.freeze(Object.fromEntries(LANES.map((l) => [l.id, l])));
export const FORCE = Object.freeze({ g: 0.32, x: 0.72, X: 1 });
export const BEATS_PER_BAR = 4, MAX_BARS = 4, TEMPO = Object.freeze([50, 200]);

const HANDS = LANES.filter((l) => !l.foot).map((l) => l.id);
/** What is let go first when he runs out of hands. */
const SPARE = ['hat', 'ride', 'open', 'tom1', 'tom2', 'floor', 'crash', 'snare'];
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export const stepsPerBar = (beat) => beat.div * BEATS_PER_BAR;
export const stepsOf = (beat) => stepsPerBar(beat) * beat.bars;
export const at = (beat, lane, step) => beat.lanes[lane][step];

/** A whole, sound beat from whatever is given: missing lanes are empty, a short lane goes round again, and nothing is out of range. */
export function makeBeat({ name = 'Untitled', bpm = 100, swing = 0, div = 4, bars = 1, lanes = {} } = {}) {
  const beat = {
    name: String(name).slice(0, 40) || 'Untitled', bpm: clamp(Math.round(Number(bpm)) || 100, ...TEMPO), swing: clamp(Number(swing) || 0, 0, 1),
    div: Number(div) === 3 ? 3 : 4, bars: [1, 2, 4].includes(Number(bars)) ? Number(bars) : 1, lanes: {},
  };
  const n = stepsOf(beat);
  for (const { id } of LANES) {
    const given = typeof lanes?.[id] === 'string' ? lanes[id].replace(/[|\s]/g, '').replace(/[^gxX]/g, '.') : '';
    beat.lanes[id] = given ? given.repeat(Math.ceil(n / given.length)).slice(0, n) : '.'.repeat(n);
  }
  for (let i = 0; i < n; i++) settle(beat, i);
  return beat;
}

const put = (beat, lane, step, v) => { const l = beat.lanes[lane]; beat.lanes[lane] = l.slice(0, step) + v + l.slice(step + 1); };
/** Leaves at `step` only what two hands and two feet can play, keeping `keep`. Returns the lanes that had to go. */
function settle(beat, step, keep = null) {
  const gone = [], on = (l) => at(beat, l, step) !== '.', drop = (l) => { put(beat, l, step, '.'); gone.push(l); };
  if (on('open') && on('hat')) drop(keep === 'hat' ? 'open' : 'hat');
  if (on('open') && on('foot')) drop(keep === 'foot' ? 'open' : 'foot');
  for (const l of SPARE) {
    if (HANDS.filter(on).length <= 2) break;
    if (l !== keep && on(l)) drop(l);
  }
  return gone;
}

/** `beat` with `v` written at `step` of `lane`: { beat, gone }, `gone` the lanes he has no hand left for there. */
export function write(beat, lane, step, v) {
  const next = { ...beat, lanes: { ...beat.lanes } };
  put(next, lane, step, v);
  return { beat: next, gone: v === '.' ? [] : settle(next, step, lane) };
}

/** `beat` in `bars` bars (what there is goes round again), or in steps of another `div`: each hit goes to the nearest step. */
export function resize(beat, { bars = beat.bars, div = beat.div } = {}) {
  if (div === beat.div) return makeBeat({ ...beat, bars });
  const lanes = {}, n = stepsOf(beat), m = (n / beat.div) * div;
  for (const { id } of LANES) {
    const to = Array(m).fill('.');
    [...beat.lanes[id]].forEach((c, i) => { if (c !== '.') { const j = Math.min(m - 1, Math.floor((i / beat.div) * div + 0.34)); if (to[j] === '.' || c === 'X') to[j] = c; } });
    lanes[id] = to.join('');
  }
  return makeBeat({ ...beat, div, bars, lanes });
}

/** When step `i` falls, in beats: the off sixteenths come late by the swing, at most to the last of a triplet. */
export const beatOf = ({ div, swing }, i) => i / div + (div === 4 && i % 2 ? swing / 12 : 0);

/** Where each is, across (meters, his left +), for how far a hand has to go. */
const PLACE = { hihat: 0.44, crash: 0.36, snare: 0.04, tom1: 0.02, tom2: -0.36, floor: -0.52, ride: -0.69 };
/** Which hand each is easier with: what it costs to use the other. */
const EASY = { hihat: ['R', 1.2], ride: ['R', 1.4], crash: ['R', 0.5], floor: ['R', 0.5], tom2: ['R', 0.2], tom1: ['R', 0.1], snare: ['L', 0.5] };
/** Whatever a hand did last must be this long ago to come easily (seconds). */
const QUICK = 0.2;

/**
 * The hits of `beat`, in order: { step, beat, lane, on, limb, force, open }. The sticking is worked out going round twice, so that the
 * end of the loop leads into its start.
 */
export function hitsOf(beat) {
  const n = stepsOf(beat), round = beat.bars * BEATS_PER_BAR, last = { L: null, R: null }, out = [];
  const cost = (S, on, when) => {
    const [hand, more] = EASY[on], was = last[S];
    let c = hand === S ? 0 : more;
    if (was) {
      const gap = Math.max(0.01, ((when - was.when) * 60) / beat.bpm);
      c += 8 * Math.max(0, 1 - gap / QUICK) + (Math.abs(PLACE[on] - PLACE[was.on]) * 0.12) / gap;
    }
    return c;
  };
  for (let lap = 0; lap < 2; lap++) {
    for (let i = 0; i < n; i++) {
      const when = beatOf(beat, i), hit = (lane, limb) => { if (lap) out.push({ step: i, beat: when, lane: lane.id, on: lane.on, limb, force: FORCE[at(beat, lane.id, i)], open: lane.id === 'open' }); };
      const struck = LANES.filter((l) => at(beat, l.id, i) !== '.'), hands = struck.filter((l) => !l.foot), now = when + lap * round;
      for (const l of struck) if (l.foot) hit(l, l.foot);
      const [a, b] = hands;
      let given = [];
      if (a && !b) given = [[a, cost('R', a.on, now) <= cost('L', a.on, now) ? 'R' : 'L']];
      else if (a && b) {
        // (Arms crossed only the way drummers do: right hand on the hat or crash, left on the drums under it.)
        const cross = (r, l) => (PLACE[r.on] > PLACE[l.on] + 0.1 && !(['hihat', 'crash'].includes(r.on) && ['snare', 'tom1'].includes(l.on)) ? 1.5 : 0);
        const way = (r, l) => cost('R', r.on, now) + cost('L', l.on, now) + cross(r, l);
        given = way(a, b) <= way(b, a) ? [[a, 'R'], [b, 'L']] : [[b, 'R'], [a, 'L']];
      }
      for (const [lane, limb] of given) { hit(lane, limb); last[limb] = { on: lane.on, when: now }; }
    }
  }
  return out;
}
