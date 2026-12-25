import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LANES, beatOf, hitsOf, makeBeat, resize, stepsOf, write } from '../src/beat.js';
import { PRESETS, WRITTEN } from '../src/presets.js';
import { KITS, VOICES, drum } from '../src/sounds.js';
import { Timeline } from '../src/timeline.js';

const HANDS = LANES.filter((l) => !l.foot).map((l) => l.id);
/** The least one hand can manage between two strokes, seconds: the top of the scale for a very good drummer. */
const FASTEST = 0.07;

for (const p of PRESETS) test(`${p.name}: two hands and two feet can play it, and every step is played once`, () => {
  const hits = hitsOf(p), written = LANES.reduce((n, l) => n + [...p.lanes[l.id]].filter((c) => c !== '.').length, 0);
  assert.equal(hits.length, written);
  for (const limb of ['L', 'R', 'kick', 'hihat']) {
    const at = hits.filter((h) => h.limb === limb).map((h) => h.beat), round = p.bars * 4;
    at.forEach((b, i) => { const gap = ((i + 1 < at.length ? at[i + 1] : at[0] + round) - b) * 60 / p.bpm; assert.ok(gap >= FASTEST, `${limb} has ${(gap * 1000).toFixed(0)} ms after beat ${b}`); });
  }
});

test('presets can be played as they are written: nothing had to be dropped', () => {
  WRITTEN.forEach((w, k) => {
    for (const [lane, text] of Object.entries(w.lanes)) {
      const given = text.replaceAll('|', ''), kept = PRESETS[k].lanes[lane];
      assert.equal(kept.length % given.length, 0, `${w.name} ${lane} is ${given.length} steps`);
      [...kept].forEach((c, i) => assert.equal(c, given[i % given.length], `${w.name}: ${lane} at step ${i}`));
    }
  });
});

test('a third hand is not to be had: the one just written stays, and another goes', () => {
  let b = makeBeat({});
  for (const l of ['snare', 'hat']) b = write(b, l, 0, 'x').beat;
  const { beat, gone } = write(b, 'crash', 0, 'X');
  assert.deepEqual(gone, ['hat']);
  assert.deepEqual(HANDS.filter((l) => beat.lanes[l][0] !== '.'), ['crash', 'snare']);
  assert.deepEqual(write(beat, 'hat', 0, 'x').gone, ['crash']);
  assert.equal(b.lanes.crash[0], '.', 'the beat that was there is left alone');
});

test('swing, bars and steps', () => {
  assert.equal(beatOf({ div: 4, swing: 1 }, 1), 0.25 + 1 / 12);
  assert.equal(beatOf({ div: 4, swing: 1 }, 2), 0.5);
  const b = makeBeat({ bars: 1, lanes: { kick: 'X...x...........' } });
  assert.equal(resize(b, { bars: 2 }).lanes.kick, 'X...x...........X...x...........');
  assert.equal(resize(b, { div: 3 }).lanes.kick, 'X..x........');
  assert.equal(stepsOf(makeBeat({ div: 3, bars: 4 })), 48);
  const junk = makeBeat({ name: '', bpm: 'fast', bars: 9, lanes: { kick: 'Xqx', cowbell: 'x' } });
  assert.deepEqual([junk.name, junk.bpm, junk.bars, junk.lanes.kick.slice(0, 4), junk.lanes.cowbell], ['Untitled', 100, 1, 'X.xX', undefined]);
});

test('the timeline gives every hit once, on time, through tempo changes, edits and a new beat at the bar', () => {
  const part = (bpm, beats, round = 4) => ({ bpm, round, hits: beats.map((beat) => ({ beat })) }), t = new Timeline(), got = [];
  t.start(part(120, [0, 1, 2, 3]), 10);
  for (let now = 9.9; now < 12.9; now += 0.013) got.push(...t.take(now));
  assert.deepEqual(got.map((g) => +g.time.toFixed(4)), [10, 10.5, 11, 11.5, 12, 12.5]);
  // Half as fast from here: the next beat is as far off as it was, twice over.
  const from = t.done, left = 13 - from;
  t.change(part(60, [0, 1, 2, 3]), 0);
  const next = t.take(from + 5)[0];
  assert.ok(Math.abs(next.time - (from + left * 2)) < 1e-6);
  const bar = t.nextBar(from + 5);
  t.change(part(120, [0.5]), bar, true);
  const after = t.take(bar + 1).filter((g) => g.time >= bar);
  assert.ok(Math.abs(after[0].time - (bar + 0.25)) < 1e-6 && after.length === 1);
});

test('every drum of every kit sounds, and dies away', () => {
  for (const kit of Object.keys(KITS)) for (const v of VOICES) {
    const x = drum(v, kit, 22050);
    let top = 0, end = 0;
    x.forEach((s, i) => { assert.ok(Number.isFinite(s)); top = Math.max(top, Math.abs(s)); if (i > x.length - 50) end = Math.max(end, Math.abs(s)); });
    assert.ok(top > 0.2 && top <= 1, `${kit} ${v} ${top}`);
    assert.ok(end < 0.03, `${kit} ${v} ends at ${end}`);
  }
});
