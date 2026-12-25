import { makeBeat, resize, stepsOf, stepsPerBar, write } from './beat.js';

/**
 * What he plays when nobody is choosing: beat after beat, in no order anybody would notice, each for a minute or two, four bars at a time
 * with a new way out of the last of them. It decides only what comes next; when is the player's business.
 */
/** About how long he stays on one beat, seconds. */
export const STAY = 105;
/** Ways round the drums, a character to a step: s snare, S an accent on it, 1 2 F the toms, . nothing. By steps to a beat. */
const FILLS = {
  4: ['S.s1', 's1.F', 'S11F', '..SS', 'ssS.', 'S.1.2.F.', 'ss1122FF', 'S..S..FF', 'S1.2F.SS', 'ssS11.2F', 's.sS1.FF', 'S.ss12FF'],
  3: ['s1F', 'S.F', '.SS', 's12', 'S.12.F', 'ss12FF', 'S1.2.F', 's12s1F'],
};
const LANE_OF = { s: ['snare', 'x'], S: ['snare', 'X'], 1: ['tom1', 'x'], 2: ['tom2', 'x'], F: ['floor', 'X'] };
const HANDS = ['crash', 'ride', 'open', 'hat', 'tom1', 'tom2', 'floor', 'snare'];

/** `beat` in four bars, its last leaving on `fill` (null for as it is), and coming in on a crash if `crash`. */
export function phrase(beat, { fill = null, crash = false } = {}) {
  let out = resize(beat, { bars: 4 });
  if (fill) {
    const from = stepsOf(out) - fill.length;
    [...fill].forEach((c, i) => {
      for (const lane of HANDS) out = write(out, lane, from + i, '.').beat;
      if (LANE_OF[c]) out = write(out, LANE_OF[c][0], from + i, LANE_OF[c][1]).beat;
    });
  }
  return crash ? write(out, 'crash', 0, 'X').beat : out;
}

/** `beats` to go through, and `kits` to play them on; `random` gives 0 to 1. `next()` is the next four bars: { beat, kit, fresh (it is another beat) }. */
export function createSet({ beats, kits, random = Math.random }) {
  let bag = [], now = null, kit = null, left = 0, filled = false;
  const pick = (list) => list[Math.floor(random() * list.length) % list.length];
  return {
    next() {
      const fresh = left <= 0;
      if (fresh) {
        // Each is played once before any comes round again, and never twice running.
        if (!bag.length) {
          bag = beats.map((b) => [random(), b]).sort((a, b) => a[0] - b[0]).map(([, b]) => b);
          if (bag.length > 1 && bag[0] === now) bag.push(bag.shift());
        }
        now = bag.shift();
        const others = kits.filter((k) => k !== kit);
        kit = pick(others.length ? others : kits);
        left = Math.max(2, Math.round(STAY / ((16 * 60) / now.bpm)));
      }
      left--;
      const whole = resize(now, { bars: 4 }), bar = stepsPerBar(whole) * 3, toms = ['tom1', 'tom2', 'floor'].reduce((n, l) => n + [...whole.lanes[l].slice(bar)].filter((c) => c !== '.').length, 0);
      // (One that has a fill of its own keeps it as often as not.)
      const fill = random() < (toms >= 3 ? 0.4 : 0.8) || left === 0 ? pick(FILLS[now.div]) : null;
      const beat = makeBeat(phrase(now, { fill, crash: fresh || (filled && random() < 0.7) }));
      filled = Boolean(fill) || toms >= 3;
      return { beat, kit, fresh };
    },
  };
}
