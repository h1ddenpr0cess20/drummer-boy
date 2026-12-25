# Energy

Every effect is `strength × decay(age)` for an event `age` seconds ago. `exp(-age / tau)` is enough.

| Effect | Set off by | Decay | Size |
| --- | --- | --- | --- |
| Page drops | low hits (kick) | tau 0.07 s | 1% of the page |
| Page jumps sideways | sharp hits (snare) | tau 0.07 s | 1% |
| Zoom in | low hits, crashes | 0.07 to 0.2 s | 4 to 6% |
| Rings off the thing hit | low hits | 0.1 to 0.3 s | out by a third |
| Spikes off its edge | sharp hits | 0.07 to 0.18 s | half its radius |
| Trembling arcs | things that ring | 0.3 to 1.3 s | two to four rings |
| Sweep behind a fast part | speed over a limit | the last 60 ms of its path | tapered |
| Focus lines from the page edge | the biggest event only | 0.3 s | whole page |
| Motif turns or pulses | always, nudged by hits | none | on the subject |

## Rules

- Scale by how hard the event was. Ghost notes should barely show.
- Anchor marks in the subject's space and project them, so they follow the camera. Line weight goes with how big the thing is on screen.
- Taper strokes at both ends. Even-width lines look like a diagram.
- Boil: seed the wobble with `floor(time * 12)`.
- Never leave a shake running through silence. The stop is part of the rhythm.

## In other costumes

- **Neon**: rings become expanding glow, sweeps become long exposures, focus lines become a bloom at the edge.
- **Paper**: spikes become torn shapes, trembling becomes two poses swapped at 12 a second, prints become overlapping cutouts.
- **Clay or toy 3D**: squash on contact, lens kick in place of drawn lines, copies in alternating colors.
- **Type or data**: a letter or a bar is the subject; weight and spacing answer the hit.

## Sound off, or no sound

Keep a tempo anyway (70 to 90 a minute feels late at night, 110 to 130 feels like a chase) and a pattern with rests. Swing it slightly.
