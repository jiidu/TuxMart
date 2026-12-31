// The floor plan is drawn as text, one character per tile:
//   #  wall            S  shelf             C  checkout counter    X  checkout lane
//   .  floor           o  power-up          ^ v  escalator moving in that direction
//   R  railing with plants                  F  fountain            1-4  start positions
// Robots drive back and forth along the tiles in `robots`, given as [column, row] pairs.
// Rides carry racers through the air from one tile to another.
export const MALL = {
  seed: 88,
  theme: {
    floor: ['#f1ebe0', '#d8d3e6'],
    wall: 0x3b6ea5,
    trim: 0xfdf6e3,
    shelf: 0x9a7bb0,
    sky: 0xbfe3f5,
    sun: 2.4,
    ambient: 1.6,
  },
  music: { tempo: 126, root: 64, minor: false },
  robots: [
    [
      [14, 18],
      [25, 18],
    ],
    [
      [2, 13],
      [37, 13],
    ],
  ],
  // Four storeys around an atrium; only the north and the wings are above the ground.
  platforms: [
    { columns: [0, 39], rows: [0, 6], height: 9, tiles: ['#f6e6cf', '#e3bf98'] },
    { columns: [0, 39], rows: [7, 14], height: 6, tiles: ['#e6f0e4', '#b9d6c3'] },
    { columns: [0, 12], rows: [15, 24], height: 3, tiles: ['#fbeceb', '#efc4c0'] },
    { columns: [27, 39], rows: [15, 24], height: 3, tiles: ['#fbeceb', '#efc4c0'] },
  ],
  ramps: [
    { columns: [6, 7], rows: [7, 10], north: 9, south: 6 },
    { columns: [32, 33], rows: [7, 10], north: 9, south: 6 },
    { columns: [3, 4], rows: [15, 18], north: 6, south: 3 },
    { columns: [35, 36], rows: [15, 18], north: 6, south: 3 },
    { columns: [8, 9], rows: [25, 28], north: 3, south: 0 },
    { columns: [30, 31], rows: [25, 28], north: 3, south: 0 },
  ],
  // The pipes of the central vacuum cleaner and the catapults. Each goes one way only.
  rides: [
    { kind: 'vacuum', from: [14, 16], to: [35, 5], tubeHeight: 14 },
    { kind: 'vacuum', from: [28, 23], to: [10, 23], tubeHeight: 8 },
    { kind: 'catapult', from: [20, 25], to: [20, 11] },
    { kind: 'catapult', from: [25, 5], to: [25, 28] },
  ],
  // Strings of flags across the atrium, and the circle flown by the airship.
  bunting: [
    { from: [12, 15], to: [27, 15], height: 9.5 },
    { from: [12, 19], to: [27, 17], height: 8.4 },
    { from: [12, 24], to: [27, 24], height: 7.4 },
  ],
  airship: { centre: [19.5, 20.5], radius: 11, height: 10.5 },
  plan: [
    '########################################',
    '#SSSSSS..SSSSSSSS......SSSSSSSS..SSSSSS#',
    '#......................................#',
    '#..SSSS...SSSS.....FF.....SSSS...SSSS..#',
    '#..SSSS...SSSS.....FF.....SSSS...SSSS..#',
    '#.........o..................o.........#',
    '#RRRRR..RRRRRRRRRRRRRRRRRRRRRRRR..RRRRR#',
    '#....R^^R.SSSSSSSSSSSSSSSSSSSS.RvvR....#',
    '#.S..R^^R......................RvvR..S.#',
    '#.S..R^^R..SSSSS........SSSSS..RvvR..S.#',
    '#.S..R^^R..SSSSS........SSSSS..RvvR..S.#',
    '#......................................#',
    '#..SSSS.o...SSSS........SSSS.....SSSS..#',
    '#......................................#',
    '#RR..RRRRRRRRRRRRRRRRRRRRRRRRRRRRRR..RR#',
    '#SR^^R.SSSS.R..............R.SSSS.RvvRS#',
    '#SR^^R......R..............R......RvvRS#',
    '#SR^^R.SSSS.R..............R.SSSS.RvvRS#',
    '#SR^^R.SSSS.R..............R.SSSS.RvvRS#',
    '#...........R.....FFFF.....R...........#',
    '#..SSSS..SS.R.....FFFF.....R.SS..SSSS..#',
    '#..SSSS..SS.R.....FFFF.....R.SS..SSSS..#',
    '#..........oR.....FFFF.....Ro..........#',
    '#...........R..............R...........#',
    '#RRRRRRR..RRR..............RRR..RRRRRRR#',
    '#SSSSS.R^^R..................RvvR.SSSSS#',
    '#......R^^R..SSSS......SSSS..RvvR......#',
    '#.SSSS.R^^R..SSSS......SSSS..RvvR.SSSS.#',
    '#......R^^R......12..34......RvvR......#',
    '#......................................#',
    '#..SSS....................CXCXCXCXC....#',
    '########################################',
  ],
};
