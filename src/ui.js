import { LANE, LANES, makeBeat, resize, stepsPerBar, write } from './beat.js';
import { ANGLES } from './director.js';
import { PRESETS } from './presets.js';
import { KITS } from './sounds.js';

const $ = (id) => document.getElementById(id), KEY = 'drummer-boy';
/** What is kept between visits. (A browser may refuse to keep anything.) */
function load() { try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return {}; } }
const PENS = [['x', 'Hit'], ['X', 'Accent'], ['g', 'Ghost']];
const PLAY = 'M5 2l17 10L5 22z', STOP = 'M3 3h18v18H3z';

/**
 * The controls along the bottom. `beat` is the one being played or written, a preset until it is touched. `on` is told what happens:
 * play(), stop(), changed(beat, { atBar }), tapped(lane, on, force).
 */
export function createControls({ player, ...on }) {
  const kept = load(), mine = (Array.isArray(kept.mine) ? kept.mine : []).map(makeBeat);
  let beat = kept.beat ? makeBeat(kept.beat) : PRESETS[0], touched = Boolean(kept.beat && kept.touched), from = typeof kept.from === 'string' ? kept.from : 'p0';
  let bar = 0, pen = 'x', undo = [], redo = [], lit = -1, saying = 0;
  const pickOf = (id) => (id[0] === 'p' ? PRESETS : mine)[Number(id.slice(1))];
  if (!pickOf(from)) from = 'p0';
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify({ mine, beat, touched, from, kit: $('kit').value, look: $('look').value, angle: $('angle').value, volume: Number($('volume').value) })); } catch { /* not kept */ } };
  const say = (text) => { $('say').textContent = text; clearTimeout(saying); saying = setTimeout(() => { $('say').textContent = ''; }, 3500); };

  const option = (value, text) => { const o = document.createElement('option'); o.value = value; o.textContent = text; return o; };
  function listBeats() {
    const group = (label, list, k) => { const g = document.createElement('optgroup'); g.label = label; g.append(...list.map((b, i) => option(k + i, k + i === from && touched ? `${b.name}*` : b.name))); return g; };
    $('beats').replaceChildren(...(mine.length ? [group('Your beats', mine, 'm')] : []), group('Presets', PRESETS, 'p'));
    $('beats').value = from;
    $('remove').hidden = from[0] !== 'm';
  }
  $('kit').append(...Object.entries(KITS).map(([k, v]) => option(k, v.name)));
  $('angle').append(...ANGLES.map(([k, v]) => option(k, v)));
  $('kit').value = Object.hasOwn(KITS, kept.kit ?? '') ? kept.kit : 'tape';
  $('angle').value = ANGLES.some(([k]) => k === kept.angle) ? kept.angle : 'auto';
  $('look').value = ['clean', 'lines', 'fried'].includes(kept.look) ? kept.look : 'fried';
  $('volume').value = Number.isFinite(kept.volume) ? kept.volume : 80;
  player.setKit($('kit').value);
  player.setVolume($('volume').value / 100);

  // ---- the grid
  let cells = {};
  function draw() {
    const per = stepsPerBar(beat), grid = $('grid');
    grid.style.setProperty('--steps', per);
    cells = {};
    grid.replaceChildren(...LANES.map(({ id, name }, r) => {
      const row = document.createElement('div'), tap = document.createElement('button');
      row.className = 'row'; row.setAttribute('role', 'row');
      tap.className = 'lane'; tap.textContent = name; tap.dataset.tap = id; tap.setAttribute('aria-label', `Hear the ${name.toLowerCase()}`);
      cells[id] = Array.from({ length: per }, (_, i) => {
        const b = document.createElement('button');
        b.className = i % beat.div ? 'step' : 'step beat';
        b.dataset.lane = id; b.dataset.i = i; b.tabIndex = r === 0 && i === 0 ? 0 : -1;
        return b;
      });
      row.append(tap, ...cells[id]);
      return row;
    }));
    lit = -1;
    fill();
  }
  function fill() {
    const per = stepsPerBar(beat);
    for (const { id, name } of LANES) cells[id].forEach((b, i) => {
      const v = beat.lanes[id][bar * per + i];
      if (b.dataset.v === v) return;
      b.dataset.v = v;
      b.setAttribute('aria-label', `${name}, step ${i + 1}: ${{ '.': 'empty', g: 'ghost', x: 'hit', X: 'accent' }[v]}`);
    });
  }
  function show() {
    bar = Math.min(bar, beat.bars - 1);
    $('barTabs').replaceChildren(...(beat.bars === 1 ? [] : Array.from({ length: beat.bars }, (_, i) => { const b = document.createElement('button'); b.textContent = `Bar ${i + 1}`; b.setAttribute('aria-pressed', i === bar); b.onclick = () => { bar = i; show(); }; return b; })));
    $('bars').value = beat.bars; $('div').value = beat.div;
    $('bpm').value = beat.bpm; $('bpmOut').textContent = beat.bpm;
    $('swing').value = Math.round(beat.swing * 100); $('swing').disabled = beat.div === 3;
    $('undo').disabled = !undo.length; $('redo').disabled = !redo.length; $('copyBar').disabled = beat.bars === 1;
    if (document.activeElement !== $('name')) $('name').value = beat.name;
    if (cells.kick?.length !== stepsPerBar(beat)) draw(); else fill();
    keep();
  }
  /** `next` in place of the beat there is. `step`: something undo should come back to the other side of. */
  function change(next, { step = true, atBar = false } = {}) {
    if (step) { undo.push(beat); if (undo.length > 200) undo.shift(); redo = []; }
    beat = next;
    if (!touched) { touched = true; listBeats(); }
    show();
    on.changed(beat, { atBar });
  }
  function choose(id) {
    from = id; beat = pickOf(id); touched = false; undo = []; redo = [];
    listBeats();
    show();
    on.changed(beat, { atBar: true });
  }
  const back = (a, b) => { if (!a.length) return; b.push(beat); beat = a.pop(); show(); on.changed(beat, {}); };

  // ---- writing on it: a press writes the pen, or rubs out what is the same, and goes on doing that as it is dragged
  let writing = null;
  function set(b) {
    const lane = b.dataset.lane, step = bar * stepsPerBar(beat) + Number(b.dataset.i), v = writing.v;
    if (beat.lanes[lane][step] === v) return;
    const { beat: next, gone } = write(beat, lane, step, v);
    if (gone.length) say(gone.some((l) => LANE[l].foot) || (LANE[lane].on === 'hihat' && gone.every((l) => LANE[l].on === 'hihat')) ? 'The hats are open or shut, not both.' : `He’s only got two hands: took out the ${gone.map((l) => LANE[l].name.toLowerCase()).join(' and ')}.`);
    change(next, { step: writing.first });
    if (writing.first && v !== '.' && !player.playing) hear(lane, { g: 0.32, x: 0.72, X: 1 }[v]);
    writing.first = false;
  }
  const hear = (lane, force) => { player.tap(lane, force); on.tapped(lane, LANE[lane].on, force); };
  const start = (b) => { const now = beat.lanes[b.dataset.lane][bar * stepsPerBar(beat) + Number(b.dataset.i)]; writing = { v: now === pen ? '.' : pen, first: true }; set(b); };
  $('grid').addEventListener('pointerdown', (e) => {
    const { target: b } = e;
    if (b.dataset.tap) { hear(b.dataset.tap, 0.85); return; }
    if (!b.dataset.lane || e.button) return;
    b.releasePointerCapture?.(e.pointerId);
    start(b);
  });
  window.addEventListener('pointermove', (e) => { if (!writing || !e.buttons) return; const b = document.elementFromPoint(e.clientX, e.clientY); if (b?.dataset?.lane) set(b); });
  for (const type of ['pointerup', 'pointercancel']) window.addEventListener(type, () => { writing = null; });
  $('grid').addEventListener('keydown', (e) => {
    const { target: b, key } = e;
    if (b.dataset.tap && (key === 'Enter' || key === ' ')) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) hear(b.dataset.tap, 0.85); return; }
    if (!b.dataset.lane) return;
    if (key === 'Enter' || key === ' ') { e.preventDefault(); e.stopPropagation(); if (!e.repeat) { start(b); writing = null; } return; }
    const way = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[key];
    if (!way) return;
    e.preventDefault(); e.stopPropagation();
    const r = LANES.findIndex((l) => l.id === b.dataset.lane) + way[0], to = cells[LANES[(r + LANES.length) % LANES.length].id].at((Number(b.dataset.i) + way[1]) % stepsPerBar(beat));
    b.tabIndex = -1; to.tabIndex = 0; to.focus();
  });

  $('pens').append(...PENS.map(([v, text]) => { const b = document.createElement('button'); b.textContent = text; b.setAttribute('aria-pressed', v === pen); b.onclick = () => { pen = v; [...$('pens').children].forEach((o) => o.setAttribute('aria-pressed', o === b)); }; return b; }));
  $('bars').onchange = (e) => change(resize(beat, { bars: Number(e.target.value) }));
  $('div').onchange = (e) => change(resize(beat, { div: Number(e.target.value) }));
  $('undo').onclick = () => back(undo, redo);
  $('redo').onclick = () => back(redo, undo);
  $('clear').onclick = () => change({ ...beat, lanes: makeBeat({ ...beat, lanes: {} }).lanes });
  $('copyBar').onclick = () => { const per = stepsPerBar(beat); change({ ...beat, lanes: Object.fromEntries(Object.entries(beat.lanes).map(([k, l]) => [k, l.slice(bar * per, (bar + 1) * per).repeat(beat.bars)])) }); say(`Bar ${bar + 1} is now every bar.`); };
  $('saveForm').onsubmit = (e) => {
    e.preventDefault();
    let name = $('name').value.trim() || 'Untitled';
    if (PRESETS.some((p) => p.name === name)) name = `My ${name}`.slice(0, 40);
    const there = mine.findIndex((m) => m.name === name);
    beat = makeBeat({ ...beat, name });
    if (there >= 0) mine[there] = beat; else mine.push(beat);
    from = `m${there >= 0 ? there : mine.length - 1}`; touched = false;
    $('name').blur();
    listBeats(); show();
    let ok = true;
    try { localStorage.setItem(`${KEY}-check`, '1'); localStorage.removeItem(`${KEY}-check`); } catch { ok = false; }
    say(ok ? `Saved “${name}” in this browser.` : `“${name}” lasts until you close the page: this browser isn’t keeping anything.`);
  };
  $('remove').onclick = () => { const [was] = mine.splice(Number(from.slice(1)), 1); from = 'p0'; touched = true; listBeats(); show(); say(`Deleted “${was.name}”. It’s still on the grid if you want to save it again.`); };

  // ---- the bar
  const step = (d) => { const all = [...mine.map((_, i) => `m${i}`), ...PRESETS.map((_, i) => `p${i}`)]; choose(all[(all.indexOf(from) + d + all.length) % all.length]); };
  const icon = () => { $('playIcon').setAttribute('d', player.playing ? STOP : PLAY); $('play').setAttribute('aria-label', player.playing ? 'Stop' : 'Play'); };
  const toggle = () => { if (player.playing) on.stop(); else on.play(); icon(); };
  $('live').onclick = () => on.live();
  $('play').onclick = toggle;
  $('beats').onchange = (e) => choose(e.target.value);
  $('prev').onclick = () => step(-1);
  $('next').onclick = () => step(1);
  $('edit').onclick = () => { const open = $('editor').hidden; $('editor').hidden = !open; $('edit').setAttribute('aria-expanded', open); $('edit').textContent = open ? 'Done' : 'Make a beat'; };
  let sliding = false;
  for (const [id, get] of [['bpm', (v) => ({ bpm: v })], ['swing', (v) => ({ swing: v / 100 })]]) {
    $(id).oninput = (e) => { change({ ...beat, ...get(Number(e.target.value)) }, { step: !sliding }); sliding = true; };
    $(id).onchange = () => { sliding = false; };
  }
  $('volume').oninput = (e) => { player.setVolume(e.target.value / 100); keep(); };
  $('kit').onchange = (e) => { player.setKit(e.target.value); keep(); };
  $('look').onchange = $('angle').onchange = keep;
  window.addEventListener('keydown', (e) => {
    if (document.body.classList.contains('live')) return;
    if (e.target.matches?.('input:not([type=range]), select') || e.altKey) return;
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); if (e.shiftKey) back(redo, undo); else back(undo, redo); return; }
    if (e.metaKey || e.ctrlKey) return;
    if (e.key === ' ' && !e.target.matches?.('button')) { e.preventDefault(); if (!e.repeat) toggle(); }
  });

  listBeats();
  draw();
  show();
  return {
    get beat() { return beat; },
    /** The beats saved in this browser. */
    get mine() { return mine; },
    /** Shows whether he is playing, when that was not done from here. */
    refresh: icon,
    get look() { return $('look').value; },
    get angle() { return $('angle').value; },
    /** Lights the step that is being heard, `at` beats into a round of `round` (-1: none). */
    at(at, round) {
      if ($('editor').hidden) return;
      const per = stepsPerBar(beat), step = at < 0 ? -1 : Math.floor((at % round) * beat.div + 1e-6), i = Math.floor(step / per) === bar ? step % per : -1;
      if (i === lit) return;
      for (const l of LANES) { cells[l.id][lit]?.classList.remove('now'); cells[l.id][i]?.classList.add('now'); }
      lit = i;
    },
  };
}
