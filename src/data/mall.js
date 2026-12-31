// The floor plan is drawn as text, one character per tile:
//   #  wall            S  shelf             C  checkout counter    X  checkout lane
//   .  floor           o  power-up          ^ v  escalator moving in that direction
//   R  railing with plants                  F  fountain            1-4  start positions
//   I  signpost
// Robots drive back and forth along the tiles in `robots`, given as [column, row] pairs.
// Rides carry racers through the air from one tile to another.
export const MALL = {
  seed: 88,
  theme: {
    floor: ['#f1ebe0', '#d8d3e6'],
    wall: 0x3b6ea5,
    trim: 0xfdf6e3,
    sky: 0xbfe3f5,
    sun: 2.4,
    ambient: 1.6,
  },
  music: { tempo: 104 },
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
    { columns: [0, 39], rows: [0, 6], height: 9 },
    { columns: [0, 39], rows: [7, 14], height: 6 },
    { columns: [0, 12], rows: [15, 24], height: 3 },
    { columns: [27, 39], rows: [15, 24], height: 3 },
  ],
  ramps: [
    { columns: [6, 7], rows: [7, 10], north: 9, south: 6 },
    { columns: [32, 33], rows: [7, 10], north: 9, south: 6 },
    { columns: [3, 4], rows: [15, 18], north: 6, south: 3 },
    { columns: [35, 36], rows: [15, 18], north: 6, south: 3 },
    { columns: [8, 9], rows: [25, 28], north: 3, south: 0 },
    { columns: [30, 31], rows: [25, 28], north: 3, south: 0 },
  ],
  // The pipes of the central vacuum cleaner, and trapdoors that throw whoever steps on them. Each
  // goes one way only. Trapdoors are secret: neither the map nor the signs mention them.
  rides: [
    { kind: 'vacuum', from: [14, 16], to: [35, 5], tubeHeight: 14 },
    { kind: 'vacuum', from: [28, 23], to: [10, 23], tubeHeight: 8 },
    { kind: 'trapdoor', from: [20, 25], to: [20, 11] },
    { kind: 'trapdoor', from: [25, 5], to: [25, 28] },
    { kind: 'trapdoor', from: [12, 29], to: [34, 11] },
    { kind: 'trapdoor', from: [36, 23], to: [18, 2] },
    { kind: 'trapdoor', from: [2, 23], to: [35, 29] },
    { kind: 'trapdoor', from: [22, 12], to: [17, 29] },
    { kind: 'trapdoor', from: [15, 2], to: [33, 23] },
  ],
  // Strings of flags across the atrium, and the circle flown by the airship.
  bunting: [
    { from: [12, 15], to: [27, 15], height: 9.5 },
    { from: [12, 19], to: [27, 17], height: 8.4 },
    { from: [12, 24], to: [27, 24], height: 7.4 },
  ],
  airship: { centre: [19.5, 20.5], radius: 11, height: 10.5 },
  // The checkouts have a hall of their own, behind a gate with a large sign.
  checkoutGate: { from: [14, 31], to: [25, 31] },
  // Which products are where; the landmark is a giant model above the shelves.
  departments: [
    { id: 'fruit', columns: [0, 19], rows: [0, 6], landmark: [11.5, 3.5] },
    { id: 'bakery', columns: [20, 39], rows: [0, 6], landmark: [27.5, 3.5] },
    { id: 'electronics', columns: [0, 19], rows: [7, 14], landmark: [13, 9.5] },
    { id: 'home', columns: [20, 39], rows: [7, 14], landmark: [26, 9.5] },
    { id: 'bathroom', columns: [0, 12], rows: [15, 24], landmark: [8.5, 17.5] },
    { id: 'fish', columns: [27, 39], rows: [15, 24], landmark: [30.5, 17.5] },
    { id: 'pantry', columns: [0, 19], rows: [25, 31], landmark: [14.5, 26.5] },
    { id: 'dairy', columns: [20, 39], rows: [25, 31], landmark: [24.5, 26.5] },
  ],
  plan: [
    '########################################',
    '#SSSSSS..SSSSSSSS......SSSSSSSS..SSSSSS#',
    '#......................................#',
    '#..SSSS.I.SSSS.....FF.....SSSS.I.SSSS..#',
    '#..SSSS...SSSS.....FF.....SSSS...SSSS..#',
    '#.........o..................o.........#',
    '#RRRRR..RRRRRRRRRRRRRRRRRRRRRRRR..RRRRR#',
    '#....Rv^R.SSSSSSSSSSSSSSSSSSSS.Rv^R....#',
    '#.S..Rv^R......................Rv^R..S.#',
    '#.S..Rv^R..SSSSS........SSSSS..Rv^R..S.#',
    '#.S..Rv^R..SSSSS........SSSSS..Rv^R..S.#',
    '#........I....................I........#',
    '#..SSSS.o...SSSS........SSSS.....SSSS..#',
    '#......................................#',
    '#RR..RRRRRRRRRRRRRRRRRRRRRRRRRRRRRR..RR#',
    '#SRv^R.SSSS.R..............R.SSSS.Rv^RS#',
    '#SRv^R......R..............R......Rv^RS#',
    '#SRv^R.SSSS.R..............R.SSSS.Rv^RS#',
    '#SRv^R.SSSS.R..............R.SSSS.Rv^RS#',
    '#...........R.....FFFF.....R...........#',
    '#..SSSS..SS.R.....FFFF.....R.SS..SSSS..#',
    '#..SSSS..SS.R.....FFFF.....R.SS..SSSS..#',
    '#......I...oR.....FFFF.....Ro...I......#',
    '#...........R..............R...........#',
    '#RRRRRRR..RRR..I...........RRR..RRRRRRR#',
    '#SSSSS.Rv^R..................Rv^R.SSSSS#',
    '#......Rv^R..SSSS......SSSS..Rv^R......#',
    '#.SSSS.Rv^R..SSSS......SSSS..Rv^R.SSSS.#',
    '#......Rv^R......12..34......Rv^R......#',
    '#......................................#',
    '#..SSS.................................#',
    '#RRRRRRRRRRRRRR..........RRRRRRRRRRRRRR#',
    '#......................................#',
    '#......................................#',
    '#......................................#',
    '#............CXXCXXCXXCXXC.............#',
    '#............CXXCXXCXXCXXC.............#',
    '#......................................#',
    '#......................................#',
    '########################################',
  ],
};
