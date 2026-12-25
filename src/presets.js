import { makeBeat } from './beat.js';

/** The beats there are to begin with, as they are written: a lane shorter than the beat goes round again. */
export const WRITTEN = [
  { name: '2 a.m.', bpm: 84, swing: 0.6, bars: 2, lanes: {
    hat: 'x.x.x.x.x.x.x.x.|x.x.x.x.x.x.x...', open: '................|..............x.',
    snare: '....X..g.g..X...|....X..g.g..X..g', kick: 'X......x.xX.....|X.x....x..X..x..' } },
  { name: 'Couch lock', bpm: 66, bars: 4, lanes: {
    crash: 'X.......x.......|x.......x.......|X.......x.......|x...............', ride: '....x.......x...|....x.......x...|....x.......x...|....x...........',
    snare: '........X.......|........X......g|........X.......|........X.X.....', tom1: '................|................|................|...........xx...', floor: '................|................|................|.............XXX',
    kick: 'X.....x...x..x..|X..x......X.x...|X.....x...x..x..|X..x..x.........' } },
  { name: 'Loose change', bpm: 100, swing: 0.2, bars: 2, lanes: {
    hat: 'Xxxxxxx.xxxxx.xx|Xxxxxxx.xxxxx.x.', open: '.......x.....x..', snare: '....X..g.g.gX..g', kick: 'X.X...X...X..X..|X.X...X...X.....' } },
  { name: 'Basement break', bpm: 138, bars: 4, lanes: {
    ride: 'x.x.x.x.x.x.x.x.|x.x.x.x.x.x.x.x.|x.x.x.x.x.x.x.x.|x.x.x.x.x...x.x.', crash: '................|................|................|..........X.....',
    snare: '....X..g.g..X..g|....X..g.g..X..g|....X..g.g....X.|.g..X..g.g....X.', kick: 'X.X.......XX....|X.X.......XX....|X.X.......X.....|..XX......X.....' } },
  { name: 'Four bar rock', bpm: 118, bars: 4, lanes: {
    crash: 'X...............|................|................|................', hat: '..x.x.x.x.x.x.x.|x.x.x.x.x.x.x...|x.x.x.x.x.x.x.x.|x.x.x.x.........', open: '................|..............x.|................|................',
    snare: '....X.......X...|....X.......X...|....X.......X...|....X...XxX.....', tom1: '................|................|................|...........xX...', floor: '................|................|................|.............xXX', kick: 'X.......X.X.....|X..x....X.X.....|X.......X.X.....|X.......X...X...' } },
  { name: 'Mirror ball', bpm: 120, bars: 2, lanes: {
    hat: 'x...x...x...x...', open: '..X...X...X...X.', snare: '....X.......X...|....X.......X.gx', kick: 'X...X...X...X...' } },
  { name: 'Porch light', bpm: 74, swing: 0.5, bars: 2, lanes: {
    hat: 'x.x.X.x.x.x.X.x.|x.x.X.x.x.x.X...', open: '................|..............x.', snare: '........X.......|........X....g.g', kick: '........X.......' } },
  { name: 'Lagos bus', bpm: 108, bars: 2, lanes: {
    hat: 'x.xxx.xxx.xxx.x.|x.xxx.xxx.xx..x.', open: '................|............x...', snare: '..g.x..g..x.g..X|..g.x..g..x...X.', kick: 'X.....x.X.....x.|X.....x.X..x..x.' } },
  { name: 'Truck stop shuffle', bpm: 112, div: 3, bars: 2, lanes: {
    ride: 'X.xX.xX.xX.x', snare: '.g.X.g.g.X.g|.g.X.g.g.Xgx', kick: 'X.....X....x|X....xX.....', foot: '...x.....x..' } },
  { name: 'Smoke ring jazz', bpm: 144, div: 3, bars: 4, lanes: {
    ride: 'x..X.xx..X.x', foot: '...x.....x..', snare: '........g...|.....x......|..g.....g...|......x.xX.x', kick: 'g.....g.....|g.....g....x|g.....g.....|g...........' } },
  { name: 'Speed demon', bpm: 184, bars: 2, lanes: {
    crash: 'X...............', ride: '..x.x.x.x.x.x.x.|x.x.x.x.x.x.x.x.', snare: '..X...X...X...X.|..X...X...X.X.X.', kick: 'X.x.X.x.X.x.X.xx' } },
  { name: 'Lost the plot', bpm: 112, bars: 4, lanes: {
    crash: 'X...............|................|X.....X.........|..............X.', snare: '..XxxX....XxxX..|XgxgXgxg........|..X...X.XxXxXxXx|XxX.........X...',
    tom1: '......Xx........|........XxXx....|...x...x........|...XxX..........', tom2: '........Xx......|............Xx..|....x...........|......XxX.......', floor: '..............Xx|..............Xx|.....x..........|.........XxX....',
    kick: 'X...X...X...X...|X...X...X...X...|X.....X.X...X...|X..X..X..X....X.' } },
];
export const PRESETS = Object.freeze(WRITTEN.map((b) => Object.freeze(makeBeat(b))));
