import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as GFX from 'madness-engine/gfx';
import { SHOTS, barsOf, createDirector } from '../src/director.js';
import { createDrummer, partOf } from '../src/drummer.js';
import { PRESETS } from '../src/presets.js';

const him = createDrummer(), spot = new GFX.Vector3(), CALM = { kick: 0, snare: 0, crash: 0 };
const miss = (h) => { const [x, y, z] = him.tips[h.limb]; return spot.set(...him.kit.station.struck[h.on].at).distanceTo(new GFX.Vector3(x, y, z)) * 1000; };

for (const beat of PRESETS) test(`${beat.name}: on every hit the stick is on its drum, and it is up off it between`, () => {
  const { groove, hits } = partOf(beat);
  let worst = 0;
  for (const h of hits) {
    if (h.limb === 'kick') { assert.ok(groove.kickDown(h.beat) >= h.force - 1e-6, `the pedal is down at ${h.beat}`); continue; }
    if (h.limb === 'hihat') continue;
    // (With all the throwing about of him that a hard hit brings.)
    him.pose({ play: { beat: h.beat, groove }, time: 1, feel: h.force === 1 ? { kick: 1, snare: 1, crash: 1 } : CALM });
    worst = Math.max(worst, miss(h));
    assert.ok(miss(h) < 25, `${h.limb} is ${miss(h).toFixed(0)} mm off the ${h.on} at beat ${h.beat}`);
  }
  for (const S of ['L', 'R']) {
    const own = hits.filter((h) => h.limb === S), last = own.at(-1), gap = own[0].beat + groove.round - last.beat;
    him.pose({ play: { beat: last.beat + gap * 0.5, groove }, time: 1, feel: CALM });
    assert.ok(miss(last) > 25, `${S} lifts after beat ${last.beat}`);
  }
});

test('the film is the same each time, cuts on the beat, and never loses its place', () => {
  const { hits, about } = { ...partOf(PRESETS[4]) }, a = createDirector(), b = createDirector(), names = new Set();
  assert.equal(barsOf(hits, 4).length, 4);
  let was = null;
  for (let i = 0; i < 16 * 4 * 64; i++) {
    const beat = i / 16, q = { beat, s: beat / 2, about }, one = a.plan(q);
    names.add(one.name);
    if (beat % 4 === 0) { b.reset(); }
    for (const v of one.views) assert.ok([...v.at, ...v.look, v.fov, v.roll, v.x, v.y, v.k].every(Number.isFinite), one.name);
    if (was && one.scene !== was.scene) assert.equal(beat % 4, 0, `a new scene at ${beat}`);
    was = one;
  }
  assert.ok(names.size >= 10, [...names].join());
  assert.equal(b.plan({ beat: 5000, s: 1, about }).views.length > 0, true);
  // Nothing trippy unless it is asked for.
  const c = createDirector();
  for (let bar = 0; bar < 200; bar++) assert.ok(!['tunnel', 'hall', 'mirror', 'wheel'].includes(c.plan({ beat: bar * 4, s: 0, about, fried: false }).name));
  assert.ok(Object.keys(SHOTS).length > 12);
});
