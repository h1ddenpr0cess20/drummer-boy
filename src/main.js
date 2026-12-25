import { createDirector, waiting } from './director.js';
import { OVER, createDrummer, createPress, partOf } from './drummer.js';
import { createInk, roundsOf } from './ink.js';
import { createPage } from './page.js';
import { PICKUP, Player } from './player.js';
import { createControls } from './ui.js';
import './style.css';

const canvas = document.querySelector('#page'), stage = document.querySelector('#stage');
const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
const player = new Player(), director = createDirector();
const ui = createControls({
  player,
  play() { player.play(partOf(ui.beat)); began = player.ctx.currentTime; director.reset(Math.floor(Math.random() * 16)); ink?.clear(); },
  stop() { ended = { at: performance.now() / 1000, was: lastPlay }; player.stop(); },
  changed(beat, how) { player.change(partOf(beat), how); },
  tapped(lane, on, force) { ink?.hit({ time: clock(), hit: { on, lane, force, open: lane === 'open' } }); },
});

let drummer, press, page, ink, began = 0, ended = null, lastPlay = null, dpr = Math.min(2, window.devicePixelRatio || 1), slow = 0, before = 0;
const clock = () => (player.playing ? player.now() : performance.now() / 1000);

function resize() { const { clientWidth: w, clientHeight: h } = stage; if (w && h) page.size(w, h, dpr); }

/** One picture, of the moment `now` on whichever clock is running. */
function frame(now, wall) {
  const fried = ui.look === 'fried' && !calm.matches, lines = ui.look !== 'clean';
  let play = null, plan, mix = 1, was = null;
  if (player.playing) {
    for (const h of player.heard(now)) ink.hit(h);
    const { timeline } = player;
    let span = timeline.spanAt(now), beat = timeline.beatIn(span, now), leaving = null;
    const total = timeline.totalAt(now), film = span, shift = Math.round((beat - total) / 4), next = timeline.nextAfter(now);
    if (next && next.at - now < OVER) { leaving = { groove: span.part.groove, beat, mix: 1 - (next.at - now) / OVER }; span = next; beat = timeline.beatIn(next, now); }
    play = lastPlay = { beat, groove: span.part.groove, leaving };
    mix = Math.min(1, Math.max(0, (now - began) / (PICKUP * 0.8)));
    plan = director.plan({ beat: Math.max(0, total), s: now - began, about: film.part.about, angle: ui.angle, fried, tall: page.tall, bpm: film.part.bpm, shift });
    ui.at(timeline.beatIn(film, now), film.part.round);
  } else {
    if (ended) { mix = Math.min(1, (wall - ended.at) / 0.4); was = ended.was; if (mix >= 1 || !was) { ended = null; was = null; mix = 1; } }
    plan = ui.angle === 'auto' ? waiting(wall, page.tall) : director.plan({ beat: wall * 0.7, s: wall, about: [], angle: ui.angle });
    ui.at(-1, 1);
  }
  const feel = { kick: ink.pulse('kick', now, 0.07), snare: ink.pulse('snare', now, 0.07), crash: ink.pulse('crash', now, 0.22) };
  drummer.pose({ play, was, mix, time: wall, feel });
  ink.follow(now, drummer.tips);
  const beatNow = play ? play.beat : 0, thrown = play ? Math.max(feel.snare, feel.crash, 0.55 * Math.max(0, Math.cos(beatNow * 2 * Math.PI))) : 0;
  page.print(plan, { time: now, feel: calm.matches ? { kick: 0, snare: 0, crash: 0 } : feel, lines, fried, head: { at: drummer.head, much: thrown } });
  return plan;
}

function loop() {
  requestAnimationFrame(loop);
  const wall = performance.now() / 1000, took = wall - before;
  before = wall;
  frame(clock(), wall);
  // A machine that cannot keep up is given fewer pixels, not fewer pictures.
  if (took < 0.25 && !document.hidden) slow = slow * 0.96 + (took > 0.028 ? 0.04 : 0);
  if (slow > 0.6 && dpr > 1) { dpr = Math.max(1, dpr - 0.5); slow = 0; resize(); }
}

const note = document.querySelector('#note');
// (Let the page paint before the work of cutting him out.)
requestAnimationFrame(() => setTimeout(() => {
  try {
    drummer = createDrummer();
    press = createPress(drummer);
  } catch (error) {
    console.error(error);
    note.textContent = 'This browser can’t draw the drummer: it needs WebGL 2. The drum machine still plays.';
    return;
  }
  ink = createInk(roundsOf('rock'));
  page = createPage(canvas, press, ink);
  resize();
  new ResizeObserver(resize).observe(stage);
  note.remove();
  document.body.classList.add('ready');
  window.drummerBoy = { frame, partOf, player, drummer, director, ink, page, ui };
  if (!new URLSearchParams(location.search).has('still')) loop();
}, 30));
