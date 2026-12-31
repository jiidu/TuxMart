// Distances are in metres, times in seconds and angles in radians unless a name says otherwise.
export const TILE_SIZE = 2.5;
export const STEP_SECONDS = 1 / 60;

export const LIST_LENGTH = 8;
export const COUNTDOWN_SECONDS = 3;
// Once somebody finishes, the others get this long before the store closes.
export const CLOSING_SECONDS = 30;
export const OFFERS_ROUND_SECONDS = 120;

export const CART_RADIUS = 0.75;
export const WALKER_RADIUS = 0.4;
export const PICKUP_REACH = 1.7;
export const GRABBER_REACH = 4.2;
export const CART_REACH = 1.9;
// A throw is aimed at the cart's distance, but `error` makes the longer ones miss now and then.
export const THROW = {
  startHeight: 1.3,
  upSpeed: 4,
  gravity: 12,
  catchHeight: 1,
  catchRadius: 0.95,
  defaultDistance: 4.5,
  maxDistance: 8,
  aimAngle: 0.35,
  error: 0.3,
};
export const FLOOR_ITEM_REACH = 1.3;

export const OFFER = { startValue: 100, minValue: 20, valueLossPerSecond: 6, pauseSeconds: 1.8 };

export const SPRINT = { drainPerSecond: 0.45, refillPerSecond: 0.16, speedFactor: 1.35 };
export const ESPRESSO = { seconds: 3, speedFactor: 1.5 };
export const GRABBER_SECONDS = 9;
export const HORN = { radius: 7, stunSeconds: 0.8, push: 7 };
export const SOAP = { radius: 1.1, stunSeconds: 1, lifetimeSeconds: 25, ownerSafeSeconds: 1.2 };

export const POWERUP_RESPAWN_SECONDS = 9;
// Long enough to park the cart and walk back for whatever fell out of it.
export const FLOOR_ITEM_LIFETIME_SECONDS = 25;

export const BUMP = { spillSpeed: 5.5, soundSpeed: 2.5, stunSeconds: 0.6, immuneSeconds: 3 };
// Products can fall out of a cart in a crash. Only a sprint is fast enough to do that against a
// wall, and the hardest crashes lose more than one product.
export const CRASH = {
  wallSpeed: 7.5,
  spillChance: 0.6,
  hardSpeed: 10,
  hardSpillCount: 2,
  pauseSeconds: 2.5,
};
export const ROBOT = { radius: 0.95, speed: 3.4, pushSpeed: 9 };
export const CONVEYOR_SPEED = 3.2;
export const SLIDE_SPEED = 8;
// Speeds are in metres per second. `apex` is how high a catapult throws above the straight line.
export const RIDES = {
  vacuum: { speed: 22 },
  catapult: { speed: 21, apex: 8 },
  triggerRadius: 0.95,
  landingSpeed: 4,
  walkingSpeed: 6.8,
};
