# Drummer Boy

A drum machine with a drummer in it: a manga kid with an afro and a track suit, in white ink on a black page. He plays every hit you hear, and the camera cuts a montage of it: floor-level angles, wide pans, one tiny figure in a lot of black, prints left across the page, mirrors, halls and tunnels.

He, his kit and the renderer are from [Madness Engine](https://github.com/h1ddenpr0cess20/madness-engine).

## Playing

- **Space** or the round button plays and stops. The arrows go through the beats; a new one comes in at the next bar.
- **Make a beat** opens the grid. Press or drag to write with the Hit, Accent or Ghost pen, and press the same again to rub out. Click a drum's name to hear it. A beat is 1, 2 or 4 bars, in sixteenths or triplets.
- He has two hands and two feet, so a step takes two hand sounds, a kick and a hat pedal. Write a third and one of the others goes.
- **Save** keeps a beat in your browser.
- **Camera** holds one angle in place of the montage. **Ink** is Clean (no lines), Lines, or Fried (lines, echoes, mirrors and the rest).

## Streaming it

**Stream mode** (or opening the page at `#live`) hides everything but him and plays by itself for as long as it is left on. He goes through the presets and your saved beats, none twice running, a minute or two each, on changing drums and with fills of his own. If the sound or the graphics die, the page starts itself again. **Escape** leaves it.

In OBS: run `npm run build`, add a **Browser** source, and give it the built page as a URL with `#live` on the end, for example `file:///C:/drummer-boy/dist/index.html#live`. Set it to 1920 × 1080 at 60 frames a second and tick **Control audio via OBS**. Beats saved in your own browser are not in OBS's, so it plays the presets.

## Running it

```sh
npm install
npm run dev
npm test
npm run build
```

It needs Node.js 22.12 or newer, and a browser with WebGL 2.

## How it stays in time

`src/beat.js` turns a written beat into one list of hits, each given to a hand or a foot. `src/player.js` schedules the sound from that list on the audio clock, and the drummer is posed from the same list at the moment that is coming out of the speakers (the output's latency taken off). The lines are drawn from how long ago each hit was heard. `test/drummer.test.js` checks that the stick is on its drum for every hit of every preset.

| File | What it does |
| --- | --- |
| `src/beat.js`, `presets.js` | Beats, what two hands can play, the sticking |
| `src/timeline.js`, `player.js`, `sounds.js` | What plays when, the audio clock, the drums (all synthesized) |
| `src/drummer.js` | Him, his kit, and the renderer |
| `src/director.js` | The shots and scenes of the montage |
| `src/ink.js`, `page.js` | Vibration lines, sweeps and bursts; prints, mirrors and tunnels |
| `src/live.js` | What he plays when nobody is choosing |
| `src/ui.js`, `main.js` | The controls, and the frame loop |
