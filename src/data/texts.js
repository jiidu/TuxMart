/** Everything the game says, in one place. */
export const TEXTS = {
  characters: {
    tux: {
      name: 'Tux',
      bio: 'A penguin who never crashes. The shelves tell a different story.',
    },
    ricky: {
      name: 'Ricky Rocket',
      bio: 'An astronaut. Has walked on the Moon, but never past a bargain.',
    },
    max: {
      name: 'Max Muscle',
      bio: 'A bodybuilder. Benches the cart, then pushes it straight through you.',
    },
    birgitta: {
      name: 'Birgitta Book',
      bio: 'A teacher. Knows every aisle by heart and will test you on them.',
    },
  },

  // The brands are invented for this game.
  products: {
    milk: { name: 'Milk', brand: 'Pride of the Barn' },
    bread: { name: 'Rye bread', brand: 'Holey Loaf' },
    cheese: { name: 'Cheese', brand: 'Mostly Holes' },
    banana: { name: 'Bananas', brand: 'Yellow Bend' },
    apple: { name: 'Apple', brand: 'Core Values' },
    melon: { name: 'Watermelon', brand: 'Stripy Ball' },
    fish: { name: 'Fish', brand: 'Finn & Sons' },
    carrot: { name: 'Carrots', brand: 'Rock Bottom' },
    coffee: { name: 'Coffee', brand: 'Eyes Open' },
    eggs: { name: 'Eggs', brand: 'Cluck & Co' },
    icecream: { name: 'Ice cream', brand: 'Cone Ranger' },
    soda: { name: 'Fizzy pop', brand: 'Bubbly Bob' },
    cake: { name: 'Cake', brand: 'Mount Cream' },
    pizza: { name: 'Pizza', brand: 'Flat Out' },
    paper: { name: 'Toilet paper', brand: 'Roll Model' },
    sausage: { name: 'Sausage', brand: 'Frank Furter' },
    soup: { name: 'Pea soup', brand: 'Thursday Hope' },
    candy: { name: 'Pick and mix', brand: 'Bottom of the Bag' },
    cassette: { name: 'Cassette', brand: 'Rewind It Yourself' },
    video: { name: 'Video tape', brand: 'Be Kind' },
  },

  powerups: {
    espresso: { name: 'Espresso', hint: 'A short burst of wild speed' },
    soap: { name: 'Soap', hint: 'Drop a slippery puddle behind you' },
    grabber: { name: 'Grabber', hint: 'Reach the shelves from further away' },
    horn: { name: 'Foghorn', hint: 'Startle everyone nearby' },
  },

  difficulties: { easy: 'Relaxed', normal: 'Brisk', hard: 'Fierce' },
  graphics: { retro: 'Year 1999', high: 'Fancy', low: 'Light' },

  // Signs inside the stores.
  signs: {
    checkout: 'CHECKOUT',
    vacuum: 'CENTRAL VACUUM',
    posters: [
      'TWO FOR THE PRICE OF ONE',
      'PLEASE RETURN YOUR CART!',
      'NO RUNNING (THAT FAST)',
      'FRESH SINCE YESTERDAY',
      'CHECKOUT →',
      'ASK OUR STAFF, IF YOU FIND ANY',
    ],
  },
  menu: {
    tagline: 'Ten bargains, one mall. Who gets there first?',
    players: 'Players',
    playerCounts: { 1: 'One', 2: 'Two' },
    difficulty: 'Rivals',
    graphics: 'Graphics',
    player: (number) => `Player ${number}`,
    start: 'Go shopping!',
    controls: 'Controls',
    help:
      'When playing alone, both sets of keys and gamepads work. ' +
      'Esc pauses the game, M mutes the sound.',
  },
  actions: {
    drive: 'Move',
    sprint: 'Sprint and shove',
    use: 'Throw item / use power-up',
    cart: 'Leave or take cart',
  },
  // For player one and player two.
  keys: [
    { drive: 'W A S D', sprint: 'Space', use: 'Q', cart: 'E' },
    { drive: '← ↑ ↓ →', sprint: 'Enter', use: '. (full stop)', cart: ', (comma)' },
  ],
  tips: {
    drive: 'Push your cart around',
    sprint: 'Hold to sprint',
    usePowerup: 'Use your power-up',
    throw: 'Throw it in the cart',
    leaveCart: 'Leave your cart to fetch the item on foot',
    takeCart: 'Take your cart back',
    fetch: 'Walk up to the item',
    returnToCart: 'Go back to your cart',
    checkout: 'Hurry to the checkout!',
  },

  hud: {
    go: 'Go!',
    round: (round, rounds) => `Offer ${round}/${rounds}`,
    nextOffer: 'Next offer coming up…',
    checkout: 'To the checkout!',
    points: (points) => `${points} pts`,
    offerStarted: (product, points) => `On offer: ${product.toLowerCase()}, ${points} points!`,
    offerTaken: (racer, product, points) => `${racer} got it: ${product}, ${points} pts`,
    offerExpired: 'Nobody made it. The offer is over!',
    checkoutOpen: (seconds) => `No more offers! ${seconds} seconds to reach the checkout.`,
    queueing: 'Stay here to check out early.',
    fastForward: 'Your points are safe. Fast-forwarding to the end…',
    sprint: 'Sprint',
    noPowerup: 'No power-up',
    atCheckout: 'Done',
    pickedUp: (product, brand) => `Got it: ${product} “${brand}”. Throw it in the cart!`,
    finished: (place) => `Checked out in place ${place}!`,
    inCart: (product) => `In the cart: ${product}`,
    missed: 'Missed! Pick it up from the floor.',
    spilled: (product) => `${product}: dropped from the cart! Fetch it and throw it back.`,
    slipped: 'Soap!',
    robotHit: 'Watch out for the robots!',
    cartLeft: 'You left your cart here. Remember where!',
    rides: { vacuum: 'Sucked up by the vacuum!', catapult: 'Lift-off!' },
  },

  dialogs: {
    pause: 'Paused',
    pauseText: 'The frozen food is melting. Shall we go on?',
    resume: 'Resume',
    quit: 'Quit game',
    receipt: 'Receipt',
    winner: (racer) => `Winner: ${racer}`,
    disqualified: 'Too late',
    noWinner: 'Nobody made it to the checkout!',
    thanks: 'Thank you for shopping!',
    again: 'Play again',
    toMenu: 'Back to menu',
  },
  startFailed: 'The game could not start. It needs a browser with WebGL 2 enabled.',
};
