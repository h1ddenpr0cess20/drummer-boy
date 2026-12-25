# Shots and scenes

A **shot** is where the camera is. A **scene** is one or more shots, each placed on the page, for a number of bars. A **reel** is the order of scenes.

## Shots (`SHOTS` in montage.js)

Distances are in radii of the subject. +z is its front, +y up.

| Shot | What it gives |
| --- | --- |
| `front` | Plain, slow drift. The rest between strange ones. |
| `low` | On the floor looking up, wide lens, tilted. Makes it a giant. The best single angle. |
| `worm` | From underneath, through it, turning. Possible only because there is no floor. |
| `well` | Straight up from far below. A pattern more than a picture. |
| `bird` | Straight down, slowly turning. |
| `behind` | Over its shoulder: what it sees. |
| `side` | Flat outline. Good when small. |
| `orbit` | Most of a turn round it while rising. |
| `vertigo` | Camera comes in while the lens widens. Uneasy; use rarely. |
| `part:NAME` | Close on a part, coming from its `from` direction. |

Lenses: 60 to 90 degrees when low or close (it looms), 30 to 45 when far or flat. Tilt 5 to 25 degrees on strong shots, none on calm ones.

## Scenes (`SCENES`)

| Scene | Bars | On the page |
| --- | --- | --- |
| `corner` | 2 | Small, off to one side, drifting. Leave the rest empty. |
| `void` | 2 | Tiny, crossing the middle and growing, from an odd angle. |
| `pan` | 2 | Enters at one edge and leaves at the other. |
| `hero` | 1 | Low and big. |
| `close` | 1 | One part, off center. |
| `cutup` | 1 | A hard cut on every accent, size and side changing each time. |
| `three` | 2 | Three parts at once, each arriving on its beat, overlapping without frames. |
| `giant` | 2 | A part, huge, with the whole subject tiny beside it. |
| `prints` | 1 | One a beat, each left behind as the next arrives. |
| `hall` | 2 | The picture repeated away to a vanishing point. |
| `tunnel` | 2 | Copies let go on the beat fall toward the eye, turning. |
| `mirror` | 2 | Halves mirrored, sliding into one another. |
| `wheel` | 2 | Six copies turning round a center. |

The last four are `trippy`: turn them off for a clean mode.

## Order

- Neighbors must contrast in size. Never two tiny or two full ones together.
- About one trippy scene in four. Earn it with a plain one before.
- Alternate the side of the page the weight is on.
- The first shot is small and quiet; the last returns to it.

## Writing one for the subject

Ask: what is the oddest place to stand near this thing? What would it look like if the camera *were* one of its parts? What pattern does it make when repeated? What does its smallest part look like filling the page? Then:

```js
SCENES.eclipse = { bars: 2, make: ({ t, side, shot }) => ({
  views: [shot('part:head', t, { x: side * 0.3, k: mix(3, 1.2, ease(t)) })],
}) };
```

`t` is 0 to 1 through the scene, `beat` the beats into it, `side` 1 or -1, `seed` a number for this showing of it, `cuts` the accents in this bar, `tall` a portrait page.

## Tall pages

On a phone stack instead of spreading: parts go top, middle and bottom, and offsets move from `x` to `y`. Check a portrait contact sheet too.
