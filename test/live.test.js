import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hitsOf } from '../src/beat.js';
import { createSet } from '../src/live.js';
import { PRESETS } from '../src/presets.js';
import { Timeline } from '../src/timeline.js';

const seeded = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };

test('a day of it: everything gets played, nothing twice running, and two hands can always play it', () => {
  const set = createSet({ beats: PRESETS, kits: ['a', 'b', 'c'], random: seeded(5) }), order = [], played = new Set();
  let seconds = 0, last = null, kinds = new Set();
  while (seconds < 24 * 3600) {
    const { beat, kit, fresh } = set.next();
    if (fresh) { order.push(beat.name); assert.notEqual(kit, last); last = kit; }
    assert.equal(beat.bars, 4);
    seconds += (16 * 60) / beat.bpm;
    const text = JSON.stringify(beat.lanes);
    if (played.has(text)) continue;
    played.add(text); kinds.add(beat.name);
    for (const limb of ['L', 'R']) {
      const at = hitsOf(beat).filter((h) => h.limb === limb).map((h) => h.beat);
      for (let i = 1; i < at.length; i++) assert.ok(((at[i] - at[i - 1]) * 60) / beat.bpm >= 0.07, `${beat.name}: ${limb} at ${at[i]}`);
    }
  }
  order.forEach((n, i) => assert.notEqual(n, order[i + 1], `${n} twice running`));
  assert.equal(kinds.size, PRESETS.length);
  assert.ok(order.length > 500, `${order.length} changes`);
  assert.ok(played.size > 100, `${played.size} different phrases`);
});

test('phrases follow one another on the bar for days, no hit lost and nothing piling up', () => {
  const part = (bpm) => ({ bpm, round: 16, hits: [{ beat: 0 }, { beat: 15.5 }] }), t = new Timeline();
  let n = 0, now = 0, phrases = 1, end = (16 * 60) / 100;
  t.start(part(100), 0);
  while (now < 3 * 86400) {
    now = end - 0.5;
    n += t.take(now).length; t.prune(now - 1);
    const bpm = 60 + (phrases * 37) % 120;
    t.change(part(bpm), end, true); phrases++; end += (16 * 60) / bpm;
    assert.ok(t.spans.length <= 3);
  }
  n += t.take(end).length;
  assert.equal(n, phrases * 2);
});
