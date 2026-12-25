import { createDirector, waiting } from './director.js';
import { OVER, createDrummer, createPress, partOf } from './drummer.js';
import { createSet } from './live.js';
import { createInk, roundsOf } from './ink.js';
import { createPage } from './page.js';
import { PICKUP, Player } from './player.js';
import { PRESETS } from './presets.js';
import { KITS } from './sounds.js';
import { createControls } from './ui.js';

const note = document.querySelector('#note');
const canvas = document.querySelector('#page'), stage = document.querySelector('#stage');
const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
const player = new Player(), director = createDirector();
const ui = createControls({
  player,
  play() { begin(partOf(ui.beat)); },
  live() { goLive(); },
  stop() { ended = { at: performance.now() / 1000, was: lastPlay }; player.stop(); },
  changed(beat, how) { player.change(partOf(beat), how); },
  tapped(lane, on, force) { ink?.hit({ time: clock(), hit: { on, lane, force, open: lane === 'open' } }); },
});

let drummer, press, page, ink, began = 0, ended = null, lastPlay = null, dpr = Math.min(2, window.devicePixelRatio || 1), slow = 0, before = 0;
function begin(part) { player.play(part); began = player.ctx.currentTime; director.reset(Math.floor(Math.random() * 16)); ink?.clear(); }

// ---- stream mode: him and nothing else, for as long as it is left on. #live (or ?live) opens straight into it, Escape leaves it.
const HASH = 'live', wanted = () => location.hash === `#${HASH}` || new URLSearchParams(location.search).has(HASH);
let live = null;
function goLive() {
  if (live) return;
  const set = createSet({ beats: [...ui.mine, ...PRESETS], kits: Object.keys(KITS) }), kit = player.kit;
  const next = () => { const { beat, kit: drums } = set.next(); return { ...partOf(beat), kit: drums }; };
  live = { next, kit, since: 0, still: 0, was: -1, asked: false };
  document.body.classList.add('live');
  if (location.hash !== `#${HASH}`) history.replaceState(null, '', `#${HASH}`);
  player.alone = true;
  player.open();
  for (const k of Object.keys(KITS)) player.make(k);
  begin(next());
  live.timer = setInterval(tend, 250);
  // (Not everything that shows a page lets it fill the screen.)
  if (navigator.userActivation?.isActive) document.documentElement.requestFullscreen?.().catch(() => {});
}
function leaveLive() {
  if (!live) return;
  clearInterval(live.timer);
  const { kit } = live;
  live = null;
  player.alone = false;
  player.stop();
  player.setKit(kit);
  note.remove();
  document.body.classList.remove('live');
  history.replaceState(null, '', location.pathname + location.search.replace(/[?&]live\b[^&]*/, ''));
  if (document.fullscreenElement) document.exitFullscreen();
  ui.refresh();
}
/** Keeps it going: what comes next is put on, and a stream nobody is watching over is started again if the sound has died. */
function tend() {
  const { ctx } = player, t = ctx.currentTime;
  if (ctx.state === 'running' && t !== live.was) {
    Object.assign(live, { was: t, still: 0, asked: true });
    if (note.isConnected && drummer) note.remove();
    // (One that has slept through its cue comes in at once.)
    player.follow(live.next, document.hidden ? 3 : 2);
    return;
  }
  live.still += 0.25;
  ctx.resume().catch(() => {});
  // Never yet allowed to sound: a browser wants a click first. (OBS does not.)
  if (!live.asked) { if (live.still > 1.5 && drummer && !note.isConnected) { note.textContent = 'Click anywhere to start the stream'; stage.append(note); } } else if (live.still > 15) location.reload();
}
for (const type of ['pointerdown', 'keydown']) window.addEventListener(type, (e) => {
  if (!live) return;
  if (e.key === 'Escape') leaveLive(); else if (player.ctx.state !== 'running') player.ctx.resume();
});
window.addEventListener('hashchange', () => { if (wanted()) goLive(); else leaveLive(); });

const clock = () => (player.playing ? player.now() : performance.now() / 1000);

function resize() { const { clientWidth: w, clientHeight: h } = stage; if (w && h) page.size(w, h, dpr); }

/** One picture, of the moment `now` on whichever clock is running. */
function frame(now, wall) {
  const fried = (live || ui.look === 'fried') && !calm.matches, lines = live || ui.look !== 'clean', angle = live ? 'auto' : ui.angle;
  let play = null, plan, mix = 1, was = null;
  if (player.playing) {
    for (const h of player.heard(now)) ink.hit(h);
    const { timeline } = player;
    let span = timeline.spanAt(now), beat = timeline.beatIn(span, now), leaving = null;
    const total = timeline.totalAt(now), film = span, shift = Math.round((beat - total) / 4), next = timeline.nextAfter(now);
    if (next && next.at - now < OVER) { leaving = { groove: span.part.groove, beat, mix: 1 - (next.at - now) / OVER }; span = next; beat = timeline.beatIn(next, now); }
    play = lastPlay = { beat, groove: span.part.groove, leaving };
    mix = Math.min(1, Math.max(0, (now - began) / (PICKUP * 0.8)));
    plan = director.plan({ beat: Math.max(0, total), s: now - began, about: film.part.about, angle, fried, tall: page.tall, bpm: film.part.bpm, shift });
    ui.at(timeline.beatIn(film, now), film.part.round);
  } else {
    if (ended) { mix = Math.min(1, (wall - ended.at) / 0.4); was = ended.was; if (mix >= 1 || !was) { ended = null; was = null; mix = 1; } }
    plan = angle === 'auto' ? waiting(wall, page.tall) : director.plan({ beat: wall * 0.7, s: wall, about: [], angle });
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
  // (A graphics driver that is lost takes the picture with it. On a stream, come back.)
  press.canvas.addEventListener('webglcontextlost', () => { if (live) setTimeout(() => location.reload(), 1500); });
  if (wanted()) goLive();
  window.drummerBoy = { frame, goLive, leaveLive, partOf, player, drummer, director, ink, page, ui };
  if (!new URLSearchParams(location.search).has('still')) loop();
}, 30));
