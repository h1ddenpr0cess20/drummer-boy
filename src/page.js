import { lens } from './ink.js';

/**
 * The page: every view of the scene printed on it, by whichever trick the scene asks for. One picture is drawn at a time, on the press's
 * canvas, and kept, turned or repeated from there.
 */
export function createPage(canvas, press, ink) {
  const g = canvas.getContext('2d', { alpha: false }), sheet = () => { const c = document.createElement('canvas'); return { c, g: c.getContext('2d') }; };
  const cel = sheet(), prints = sheet(), trail = Array.from({ length: 6 }, sheet), all = [cel, prints, ...trail];
  let W = 1, H = 1, px = 1, cut = null, scene = null, effect = null, laid = -1;
  const wipe = (s) => { s.g.setTransform(1, 0, 0, 1, 0, 0); s.g.clearRect(0, 0, W, H); };
  /** `c` drawn on `to` turned by `a` and `k` times as big, about (x, y). */
  const place = (to, c, x, y, a, k, alpha = 1, flip = 1) => {
    to.save(); to.globalAlpha = alpha; to.translate(x, y); to.rotate(a); to.scale(k * flip, k); to.translate(-x, -y); to.drawImage(c, 0, 0); to.restore();
  };
  return {
    size(width, height, dpr) {
      px = dpr; W = Math.max(1, Math.floor(width * dpr)); H = Math.max(1, Math.floor(height * dpr));
      for (const c of [canvas, ...all.map((s) => s.c)]) { c.width = W; c.height = H; }
      press.size(width, height, dpr);
      cut = null;
    },
    get tall() { return W / H < 0.95; },
    /** `plan` is the director's; `feel` how hard things have just landed; `lines` whether the ink goes on, `head` { at, much } for its shake. */
    print(plan, { time, feel, lines, fried, head }) {
      const size = Math.min(W, H), wild = fried ? 1 : 0.5;
      if (plan.cut !== cut) {
        // What was moving a moment ago is left where it was.
        if (plan.effect === 'prints' && effect === 'prints' && plan.scene === scene) prints.g.drawImage(cel.c, 0, 0); else wipe(prints);
        if (plan.scene !== scene) { trail.forEach(wipe); laid = -1; }
        ({ cut, scene = null, effect } = { scene: null, ...plan });
      }
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalAlpha = 1;
      g.fillStyle = '#000';
      g.fillRect(0, 0, W, H);
      // The whole page jumps: down on the kick, across on the snare.
      const f = Math.floor(time * 30), jolt = (lines ? 1 : 0) * size * 0.012 * wild;
      const jump = [jolt * (feel.snare ** 2 * (f % 2 ? 1 : -1) + feel.crash * Math.sin(f * 2.1) * 0.8), jolt * (feel.kick * 0.9 + feel.crash * Math.cos(f * 1.7) * 0.8), 0.006 * wild * feel.crash * Math.sin(f)];
      const sheets = plan.effect ? cel : null;
      if (sheets) wipe(cel);
      const to = sheets ? cel.g : g;
      if (!sheets) { g.translate(W / 2 + jump[0], H / 2 + jump[1]); g.rotate(jump[2]); g.translate(-W / 2, -H / 2); }
      plan.views.forEach((view, i) => {
        const camera = press.aim(view, W / H, (0.045 * feel.kick + 0.06 * feel.crash) * wild), project = lens(camera, W, H), about = { width: W, height: H, px, size, fried };
        if (lines && i === 0 && !sheets) ink.under(g, project, time, about);
        to.drawImage(press.draw(), 0, 0);
        if (lines) { ink.over(to, project, time, about); ink.shake(to, project, time, head.at, head.much, px); }
      });
      if (!sheets) return;
      g.translate(W / 2 + jump[0], H / 2 + jump[1]); g.rotate(jump[2]); g.translate(-W / 2, -H / 2);
      const { c } = cel, side = plan.side ?? 1;
      if (effect === 'prints') { g.drawImage(prints.c, 0, 0); g.drawImage(c, 0, 0); }
      if (effect === 'hall') {
        const x = W * (0.5 + 0.4 * side), y = H * 0.36;
        for (let i = 8; i >= 0; i--) place(g, c, x, y, 0, 0.72 ** i, 1);
      }
      if (effect === 'mirror') {
        for (const flip of [1, -1]) { g.save(); g.beginPath(); g.rect(flip > 0 ? -W : W / 2, -H, W * 1.5, H * 3); g.clip(); place(g, c, W / 2, H / 2, 0, 1, 1, flip); g.restore(); }
      }
      if (effect === 'wheel') for (let i = 0; i < 6; i++) place(g, c, W / 2, H / 2, plan.turn + (i / 6) * 2 * Math.PI, 1);
      if (effect === 'tunnel') {
        // Twice a beat a picture is let go, and falls toward the eye, turning; the next is already behind it.
        const now = Math.floor(plan.count + 1e-6), into = plan.count - now;
        if (now !== laid) { laid = now; const s = trail.pop(); wipe(s); s.g.drawImage(c, 0, 0); trail.unshift(s); }
        for (let i = trail.length - 1; i >= 0; i--) { const n = i + into; place(g, trail[i].c, W / 2, H / 2, side * 0.13 * n, 1.42 ** n, Math.min(1, (trail.length - n) / 2) * 0.9); }
        g.drawImage(c, 0, 0);
      }
    },
  };
}
