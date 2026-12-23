// `retro` imitates PC games of 1999: few pixels, flat polygons and 16-bit colour.
// The light setting is meant for computers without a proper graphics card.
export const GRAPHICS = [
  { id: 'retro', name: 'Vuosi 1999', shadows: false, retro: true },
  { id: 'high', name: 'Hieno', shadows: true, maxPixelRatio: 2 },
  { id: 'low', name: 'Kevyt', shadows: false, maxPixelRatio: 0.7 },
];
