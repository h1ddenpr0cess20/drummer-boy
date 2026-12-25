---
name: midnight-montage
description: Direct a hypnotic, late-night, music-video-style visual around one subject - montage camera, extreme angles, tiny-in-the-void framing, beat-locked cuts, vibration and trippy repeats - in any art style or renderer (canvas, WebGL, three.js, SVG, video). Use when someone wants a visualizer, animated character or object, music toy, title sequence, ambient or 24/7 stream loop, or demo video to feel cinematic, "adult swim", stoner, trippy or "super cool", or asks for the Drummer Boy look, montage or camera work.
---

# Midnight Montage

One subject, one empty page, one clock, and a camera with opinions. The method came from Drummer Boy, a manga drummer on black, but the ink was only its costume. Keep the method; choose a new costume each time.

## What makes it work

1. **One subject, nothing else.** No set, floor, horizon, particles or logo. Emptiness is the main material, and it lets the camera go anywhere, including underneath.
2. **One clock and one event list.** Sound, motion, cuts and effects all read the same list of events. Never detect or approximate what you can schedule.
3. **Composition is separate from the camera.** Each view has a camera *and* a place on the page (`x`, `y`, `k`). That is how he can be tiny in a corner, or three views can share a page with no frames.
4. **Contrast is the wow.** Tiny then huge. Still then frantic. Empty then full. A strange shot is only strange next to a plain one.
5. **Energy comes from events, and dies away.** Each hit causes something that decays. Quiet moments are really quiet.
6. **Everything is a function of time.** The same time gives the same picture, so you can jump to any moment, make contact sheets, and render perfect video.

## Workflow

### 1. Find the brief
Work out these from the request, and ask only if one is truly open:
- **Subject**: one thing with a readable outline. List 3 to 6 **parts** worth a close-up (face, hands, the bit that gets hit).
- **Pulse**: what makes events (drum hits, notes, steps, heartbeats, data). With no sound, invent a tempo.
- **Costume**: two or three rules of drawing, held to strictly. For example: white ink and halftone on black; two neon colors and glow; paper cutouts on cream; chrome on deep red. The page may be any flat color.
- **Signature**: one hypnotic motif on the subject itself that answers the pulse (Drummer Boy's kick drum has a turning spiral).

Treat reference pictures as mood, not a target. Say in a sentence what each one does (small, off-center, seen from below) and use that.

### 2. Make the subject perform
Get the motion right with a plain camera first. Things must arrive **on** the event, so the wind-up starts before it. Give it anticipation, contact, follow-through, and one part that moves late (hair, cloth, a cable). Test contact in code: at each event time, measure how far the striking thing is from what it strikes.

### 3. Direct it
Copy `assets/montage.js` (shots, scenes, order, projection) and, for a 2D page, `assets/page.js` (prints, hall, mirror, wheel, tunnel). Read `references/shots.md` for what each is for and how to add your own.

- Give it `center`, `radius` and `parts`; the shots scale to the subject.
- Cut on bar lines; in a `cutup`, cut on accents. Scenes last 1 or 2 bars; at a fast tempo give them twice the bars.
- Write two or three scenes that only this subject could have. The stock ones are a floor.
- When something important happens (a fill, a drop), put the camera on it.

### 4. Add the energy
Layer these, each with its own short decay. `references/energy.md` has numbers and recipes.
- **On the thing hit**: tremble, rings, spikes, a sweep behind anything fast.
- **On the page**: a small jolt and a slight zoom on the big events only.
- **On the background**: lines bursting from the edges, for the biggest event only.
- Redraw hand-made marks about 12 times a second, not 60, so they boil like animation.

Offer three amounts (clean, lines, fried). Respect `prefers-reduced-motion`, and avoid full-page flashing more than 3 times a second.

### 5. Look, then fix
Never judge it from code. Expose `window.film` (contract below) and make contact sheets:

```sh
node scripts/film.cjs sheet http://localhost:5173/ sheet.png
```

Go through every cell:
- Can you tell what it is in half a second? If not, move the camera or enlarge it.
- Is the subject hidden behind its own props, or cut off by accident?
- Do neighboring cells differ in size, side **and** angle?
- Is any single bright area taking over? Darken it or give it the motif.
- Are the trippy scenes crisp? Gray mush means too many layers: use fewer, sharper copies.
- Is there at least one nearly empty cell and one that fills the page?

Fix, and look again. Expect three or four rounds. This step makes most of the quality.

### 6. Controls, if there are any
One strip at the bottom in the same costume, and nothing over the picture. For streams, a mode with no controls that starts itself, varies its material and recovers when sound or graphics die.

### 7. A demo video, if wanted
Choose the order of scenes instead of recording at random. Shape for 30 seconds: tiny and quiet, close on the action, giant, layered, fast cuts, the trippy run, one last big hit, tiny again in silence, fade.

```sh
node scripts/film.cjs video http://localhost:5173/ demo.mp4
```

It draws frame by frame, so a slow machine still gives an even 60 fps. Check that cuts land within a frame of the beat, and say plainly what you could not check, such as how it sounds.

## `window.film`

```js
window.film = {
  canvas,                // what to photograph
  duration: 30,          // seconds
  cuts: [0, 2, 4],       // when scenes start, in seconds
  reset() {},            // forget trails and prints
  seek(t) {},            // draw the moment t; called with rising t after a reset
  async sound(rate) {},  // optional: [left, right] Float32Arrays, from an OfflineAudioContext
};
```

`assets/example.html` is a small complete one in quite another costume (a neon jellyfish). Serve this folder and open `assets/example.html` to see the method with no manga in it.

## Traps

- Everything centered and the same size: the most common way this goes flat.
- The camera always moving fast. Most moves are slow drifts; the cuts give the speed.
- Every effect at once. One trick to a scene.
- `Math.random()` per frame. Use a hash of the bar or event, or stills and video will not match.
- Live audio clocks: draw to what is *heard* (audio time less output latency), not what is scheduled.
- Copying the last costume. If it is black and white halftone again, somebody should have asked for it.
