export const en = {
  name: 'English',
  description: 'TuxMart is a fast-paced shopping cart race for one or two players.',
  numbers: { decimalPoint: '.', minuteSeparator: ':' },

  stores: {
    corner: {
      name: 'Corner Shop',
      description: 'Small and homely. A good place to learn how a cart handles.',
    },
    freezer: {
      name: 'Freezer Depot',
      description: 'Somebody left the freezer open all weekend. The floor is an ice rink.',
    },
    night: {
      name: 'Night Warehouse',
      description: 'The lights went out, but the picking robots are on the night shift.',
    },
    carnival: {
      name: 'Carnival Store',
      description: 'Conveyor belts take you along, like it or not. Checkouts in the middle.',
    },
    midsummer: {
      name: 'Midsummer Mall',
      description: 'Three storeys, escalators and a slide from the top straight to the checkouts.',
    },
    mall: {
      name: 'Grand Central Mall',
      description: 'Four storeys, fountains, vacuum tubes and catapults. Try not to get lost.',
    },
  },

  characters: {
    tux: {
      name: 'Tux',
      bio: 'A penguin who never crashes. The shelves tell a different story.',
    },
    raija: {
      name: 'Raija Rivakka',
      bio: 'A retired PE teacher. You can hear her whistle from the car park.',
    },
    tuure: {
      name: 'Tuure Törähdys',
      bio: 'Plays the tuba in a brass band and gives way to nobody.',
    },
    unto: {
      name: 'Unto Unikeko',
      bio: 'Works nights and buys his supper at six in the morning, in pyjamas.',
    },
    pipsa: {
      name: 'Pipsa Puuska',
      bio: 'A snowboarder who treats every aisle as a ski slope.',
    },
    hilla: {
      name: 'Hilla Hyrrä',
      bio: 'Repairs bicycles. The wheels on her cart never squeak.',
    },
    kuitti: {
      name: 'RE-C31PT',
      bio: 'A cash register that grew legs and decided to do its own shopping.',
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

  modes: {
    list: {
      name: 'Shopping Race',
      description: 'Fetch the items on foot, throw them in your cart and check out first.',
    },
    offers: {
      name: 'Bargain Rush',
      description: 'One offer at a time. The faster you grab it, the more you save.',
    },
    trial: {
      name: 'Time Trial',
      description: 'You, a list and the clock. Every store has three medals.',
    },
    cup: {
      name: 'Cart Cup',
      description: 'A shopping race in every store, with the points added up.',
    },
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
  announcements: [
    'Dear customers, there is a runaway cart in aisle three. It is still moving.',
    'Please remember that we accept coins, but not buttons.',
    'To the owner of the blue estate car: your lights are on. And your door is open.',
    'Cleaner to the aisles, please. Bring the big mop.',
    'The bakery smells lovely right now. We cannot promise the same elsewhere.',
    'The checkout queue is short. It will not last.',
    'As a midweek treat, all carts have four wheels today.',
  ],

  menu: {
    tagline: 'Grab the list, get rolling and shove the rest out of the way.',
    language: 'Language',
    mode: 'Game mode',
    store: 'Store',
    players: 'Players',
    playerCounts: { 1: 'One', 2: 'Two' },
    difficulty: 'Rivals',
    graphics: 'Graphics',
    player: (number) => `Player ${number}`,
    record: (time) => `Record ${time}`,
    start: 'Go shopping!',
    stats: { speed: 'Speed', acceleration: 'Acceleration', handling: 'Handling', weight: 'Weight' },
    controlsTitle: 'Controls',
    controls: [
      ['Move', 'W A S D', '← ↑ ↓ →'],
      ['Sprint and shove', 'Space', 'Enter / right Shift'],
      ['Throw item / use power-up', 'Q', '. (full stop)'],
      ['Leave or take cart', 'E', ', (comma)'],
    ],
    help:
      'Leave your cart, fetch an item on foot and throw it in. A throw can miss, and a cart can ' +
      'roll away on a ramp or a conveyor belt, so remember where you left it. Walking up to the ' +
      'cart works too. A rival you shove while sprinting drops an item, and a hard crash can ' +
      'spill yours too: pick them up from the floor and throw them back. When playing alone, both ' +
      'sets of keys and gamepads work. Esc pauses the game, M mutes the sound.',
  },

  hud: {
    go: 'Go!',
    announcement: (line) => `Announcement: ${line}`,
    list: 'Shopping list',
    offer: 'On offer now',
    sprint: 'Sprint',
    noPowerup: 'No power-up',
    atCheckout: 'Done',
    offerStarted: (product) => `On offer: ${product.toLowerCase()}!`,
    offerLost: (racer) => `${racer} got there first`,
    offerTaken: (points) => `You saved ${points} points!`,
    pickedUp: (product, brand) => `Got it: ${product} “${brand}”. Throw it in the cart!`,
    listDone: 'List complete! To the checkout!',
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
    cupResult: 'Cart Cup final result',
    cupRound: (round, rounds) => `Cup, race ${round}/${rounds}`,
    points: (points) => `${points} pts`,
    products: (collected, total) => `${collected}/${total} items`,
    total: (price) => `Total ${price}`,
    medals: ['Gold', 'Silver', 'Bronze'],
    medalLimit: (time) => `under ${time}`,
    noMedal: 'No medal yet',
    newRecord: 'New record!',
    thanks: 'Thank you for shopping!',
    nextStore: 'Next store',
    again: 'Play again',
    toMenu: 'Back to menu',
  },
  startFailed: 'The game could not start. It needs a browser with WebGL 2 enabled.',
};
