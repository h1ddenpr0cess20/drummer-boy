import * as GFX from 'madness-engine/gfx';
import { Renderer } from 'madness-engine/gfx/renderer';
import { WebGLBackend } from 'madness-engine/gfx/webgl';
import { createDrumKit, createGroove } from 'madness-engine/instruments/drumkit';
import { createShonen } from 'madness-engine/people/shonen';
import { barsOf } from './director.js';
import { hitsOf } from './beat.js';

/** Who he is: a big round afro, half-shut eyes and a track suit, drawn on a black page. */
export const DESIGN = {
  look: { hairstyle: 'afro', uniform: 'tracksuit', eyes: 'calm' },
  shape: { height: 1.02, head: 1.1, hair: 1.12, hands: 1.08, shoulders: 1.08 },
  face: { shape: 'square', nose: 'broad', jaw: 0.5, chinWidth: 0.4, mouthWidth: 0.35, eyeSize: -0.15, browHeight: -0.2 },
  tones: { skin: 'tone', highlights: 'white' },
};
const KIT = { size: 'rock', color: '#101010', finish: 'sparkle', hardware: 'chrome', frontHead: 'black', heads: 'coated' };
/** The front of the kick: a spiral, in white on black, that `turn`s. */
function spiral() {
  const S = 1024, c = document.createElement('canvas'), g = c.getContext('2d');
  c.width = c.height = S;
  g.fillStyle = '#000';
  g.fillRect(0, 0, S, S);
  g.fillStyle = '#fff';
  for (let arm = 0; arm < 3; arm++) {
    const edge = (off) => Array.from({ length: 240 }, (_, i) => { const u = i / 239, r = 0.47 * S * u ** 1.25, a = arm * (2 * Math.PI / 3) + u * 7.5 + off * (0.12 + 0.88 * u); return [S / 2 + r * Math.cos(a), S / 2 + r * Math.sin(a)]; });
    g.beginPath();
    [...edge(0), ...edge(0.72).reverse()].forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y));
    g.fill();
  }
  const map = new GFX.CanvasTexture(c);
  map.colorSpace = GFX.SRGBColorSpace;
  map.generateMipmaps = true;
  map.minFilter = GFX.LinearMipmapLinearFilter;
  map.center.set(0.5, 0.5);
  map.needsUpdate = true;
  return map;
}
/** The engine's clock runs at two beats a second. */
const TEMPO = 2;
/** How long the hands take to go over to another groove, seconds: it is done by the time the first of it is played. */
export const OVER = 0.12;

/** Everything that is worked out once from a beat, for the sound, the drummer and the camera alike. */
export function partOf(beat) {
  const hits = hitsOf(beat), round = beat.bars * 4;
  return { name: beat.name, bpm: beat.bpm, round, hits, groove: createGroove({ round, hits }), about: barsOf(hits, beat.bars) };
}

/** Him and his kit, with nothing to draw them on: `pose` puts him where the music is. */
export function createDrummer(kitOptions = {}) {
  const scene = new GFX.Scene(), man = createShonen(GFX, { design: DESIGN, drawing: 'manga' }), kit = createDrumKit(GFX, { ...KIT, ...kitOptions });
  const { front } = kit.materials;
  if (typeof document !== 'undefined') { front.map = spiral(); front.color.set('#ffffff'); front.needsUpdate = true; }
  scene.add(man.group, kit.group);
  man.setStyle({ expression: 'auto' });
  man.sitAt(kit);
  const p = new GFX.Vector3(), tip = (S) => { const o = kit.station.sticks[S]; o.updateWorldMatrix(true, false); return p.setFromMatrixPosition(o.matrixWorld).toArray(); };
  return {
    scene, man, kit,
    get tips() { return { L: tip('L'), R: tip('R') }; },
    get head() { const k = man.skeleton, h = k.point('head', k.pivots[k.index.get('head')]); return p.set(h[0], h[1] + 0.12, h[2]).applyMatrix4(man.group.matrixWorld).toArray(); },
    /**
     * `play`: { beat, groove, leaving, bpm }, or null for waiting; `mix` is how far into that he is, `was` what he was doing before.
     * `feel` is how hard what he is doing has just landed: { kick, snare, crash }, each 0 to 1.
     */
    pose({ play = null, was = null, mix = 1, time, feel = { kick: 0, snare: 0, crash: 0 } }) {
      const state = (q) => (q ? { clip: 'play', time: q.beat / TEMPO, groove: q.groove, leaving: q.leaving } : { clip: 'idle', time, t: time });
      const now = state(play), much = play ? mix : was ? 1 - mix : 0, b = (play ?? was)?.beat ?? 0;
      if (mix < 1) Object.assign(now, { from: state(was), mix });
      // (Going out of it, the hands finish what they were doing.)
      if (!play && was && mix < 1) Object.assign(now, { time: was.beat / TEMPO, groove: was.groove });
      // Into it: the head goes down on the beat and rolls over two bars; a hard hit goes through all of him.
      const nod = Math.cos(b * 2 * Math.PI), roll = Math.sin((b / 4) * Math.PI), long = Math.sin((b / 16) * 2 * Math.PI);
      now.turns = {
        spine: [much * (0.05 * nod + 0.16 * feel.snare - 0.2 * feel.crash), much * 0.16 * long, much * 0.14 * roll],
        neck: [much * (0.12 * nod + 0.2 * feel.snare - 0.3 * feel.crash), 0, much * 0.1 * roll],
        head: [much * (0.18 * nod + 0.3 * feel.snare - 0.42 * feel.crash), much * 0.3 * long, much * 0.2 * roll],
      };
      if (front.map) front.map.rotation = play ? (-b / 8) * 2 * Math.PI - 0.5 * feel.kick : -time * 0.1;
      now.expression = feel.crash > 0.45 ? 'shout' : 'auto';
      man.pose(now);
    },
  };
}

/** Draws him on a canvas of its own, clear where there is nothing; the page is made of these. */
export function createPress(drummer) {
  const canvas = document.createElement('canvas'), renderer = new Renderer(new WebGLBackend(canvas), canvas), camera = new GFX.PerspectiveCamera(40, 1, 0.05, 60);
  const look = new GFX.Vector3();
  let ratio = 0;
  return {
    canvas, camera,
    size(width, height, dpr) {
      renderer.setPixelRatio(dpr);
      renderer.setSize(width, height, false);
      if (dpr !== ratio) drummer.man.setDrawing('manga', { pixelRatio: ratio = dpr });
    },
    /** Points the camera as `view` says: from where, at what, and where on the page that lies. */
    aim({ at, look: to, fov, roll, x, y, k }, aspect, kick = 0) {
      camera.aspect = aspect;
      camera.fov = fov;
      // (A narrow page is stood further back from.)
      camera.zoom = k * Math.min(1, Math.max(0.55, aspect / 1.15)) * (1 + kick);
      camera.updateProjectionMatrix();
      camera.projectionMatrix.elements[8] -= x;
      camera.projectionMatrix.elements[9] -= y;
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      camera.position.set(...at);
      camera.up.set(0, 1, 0);
      // (Straight up or down, his front is the bottom of the picture.)
      if (Math.hypot(to[0] - at[0], to[2] - at[2]) < 0.12 * Math.abs(to[1] - at[1])) camera.up.set(0, 0, to[1] < at[1] ? -1 : 1);
      camera.lookAt(look.set(...to));
      camera.rotateZ(roll);
      return camera;
    },
    draw() { renderer.render(drummer.scene, camera); return canvas; },
  };
}
