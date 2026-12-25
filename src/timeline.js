/**
 * What is played when: a list of stretches of time, each with its groove and its tempo. Anything that is changed (an edit, the tempo,
 * another beat) is a new stretch, starting where nothing has been scheduled yet, so the sound that is already on its way and the
 * drummer who is already swinging are never contradicted. It knows nothing of audio: times are seconds on whatever clock it is given.
 */
export class Timeline {
  constructor() { this.clear(); }
  clear() { this.spans = []; this.done = -Infinity; }
  get running() { return this.spans.length > 0; }

  /** Starts `part` ({ bpm, round, hits, ... }) at `time`. */
  start(part, time) { this.clear(); this.spans = [{ at: time, beat: 0, total: 0, part }]; this.done = time; }

  /** From time `at` on, `part` is played; `restart` from its top, otherwise from the same place in it. */
  change(part, at, restart = false) {
    at = Math.max(at, this.done);
    this.spans = this.spans.filter((s) => s.at < at);
    const from = this.beatAt(at), total = this.totalAt(at);
    this.spans.push({ at, beat: restart ? 0 : from, total, part });
  }
  spanAt(time) {
    let s = this.spans[0];
    for (const q of this.spans) if (q.at <= time) s = q;
    return s;
  }
  /** The first stretch to start after `time`, if one is waiting. */
  nextAfter(time) { return this.spans.find((s) => s.at > time) ?? null; }
  beatIn(span, time) { return span.beat + ((time - span.at) * span.part.bpm) / 60; }
  /** How many beats into its part whatever is played at `time` is (it goes on counting, round after round). */
  beatAt(time) { return this.beatIn(this.spanAt(time), time); }
  /** How many beats have gone by since the start, whatever was played. */
  totalAt(time) { const s = this.spanAt(time); return s.total + this.beatIn(s, time) - s.beat; }
  timeIn(span, beat) { return span.at + ((beat - span.beat) * 60) / span.part.bpm; }
  /** When the bar after `time` starts. */
  nextBar(time, beats = 4) {
    const s = this.spanAt(time), b = this.beatIn(s, time);
    return this.timeIn(s, Math.ceil(b / beats - 1e-6) * beats);
  }

  /** Every hit from where this was last called up to `until`, as { time, hit, bpm, kit }: each is given once. */
  take(until) {
    const out = [], from = this.done;
    if (!(until > from)) return out;
    this.spans.forEach((s, i) => {
      const a = Math.max(from, s.at), b = Math.min(until, this.spans[i + 1]?.at ?? Infinity);
      if (!(b > a)) return;
      const { hits, round } = s.part, first = Math.floor(this.beatIn(s, a) / round), last = Math.floor(this.beatIn(s, b) / round);
      for (let lap = first; lap <= last; lap++) for (const hit of hits) {
        const time = this.timeIn(s, lap * round + hit.beat);
        // (A hair's breadth of rounding must neither lose a hit nor play it twice.)
        if (time >= a - 1e-7 && time < b - 1e-7) out.push({ time, hit, bpm: s.part.bpm, kit: s.part.kit });
      }
    });
    this.done = until;
    return out.sort((p, q) => p.time - q.time);
  }
  /** Forgets the stretches that were over before `time`. */
  prune(time) { while (this.spans.length > 1 && this.spans[1].at < time) this.spans.shift(); }
}
