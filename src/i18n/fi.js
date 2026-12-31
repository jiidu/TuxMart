export const fi = {
  name: 'Suomi',
  description: 'TuxMart on vauhdikas ostoskärrykisa yhdelle tai kahdelle.',
  numbers: { decimalPoint: ',', minuteSeparator: '.' },

  stores: {
    corner: {
      name: 'Kulmakauppa',
      description: 'Pieni ja kotoisa. Hyvä paikka opetella kärryn käsittelyä.',
    },
    freezer: {
      name: 'Pakkastukku',
      description: 'Pakastin jäi auki viikonlopuksi. Lattia on luistinrata.',
    },
    night: {
      name: 'Yövarasto',
      description: 'Valot sammuivat, mutta keräilyrobotit tekevät yövuoroa.',
    },
    carnival: {
      name: 'Tivolitavaratalo',
      description: 'Liukuhihnat kuljettavat, halusit tai et. Kassat ovat keskellä.',
    },
    midsummer: {
      name: 'Juhannusostari',
      description: 'Kolme kerrosta, liukuportaat ja liukumäki ylhäältä suoraan kassoille.',
    },
    mall: {
      name: 'Keskuskeskus',
      description: 'Neljä kerrosta, suihkulähteitä, imuriputkia ja katapultteja. Älä eksy.',
    },
  },

  characters: {
    tux: {
      name: 'Tux',
      bio: 'Pingviini, joka ei kaadu koskaan. Hyllyistä ei ole yhtä varmaa tietoa.',
    },
    raija: {
      name: 'Raija Rivakka',
      bio: 'Eläköitynyt liikunnanopettaja. Vihellys kuuluu parkkipaikalle asti.',
    },
    tuure: {
      name: 'Tuure Törähdys',
      bio: 'Puhallinorkesterin tuubisti, joka ei väistä ketään.',
    },
    unto: {
      name: 'Unto Unikeko',
      bio: 'Yövuorolainen, joka ostaa iltapalaa aamukuudelta yöpuvussa.',
    },
    pipsa: {
      name: 'Pipsa Puuska',
      bio: 'Lumilautailija. Pitää jokaista käytävää laskettelurinteenä.',
    },
    hilla: {
      name: 'Hilla Hyrrä',
      bio: 'Polkupyöräkorjaaja. Hänen kärrynsä pyörät eivät koskaan vingu.',
    },
    kuitti: {
      name: 'KU-1T-T1',
      bio: 'Kassakone, joka sai jalat ja päätti tehdä omat ostoksensa.',
    },
  },

  // The brands are invented for this game.
  products: {
    milk: { name: 'Maito', brand: 'Navetan Ylpeys' },
    bread: { name: 'Ruisleipä', brand: 'Reikä-Reijo' },
    cheese: { name: 'Juusto', brand: 'Koloinen' },
    banana: { name: 'Banaani', brand: 'Keltainen Kaari' },
    apple: { name: 'Omena', brand: 'Omppula' },
    melon: { name: 'Vesimeloni', brand: 'Raitapallo' },
    fish: { name: 'Kala', brand: 'Evä & Pojat' },
    carrot: { name: 'Porkkana', brand: 'Penkin Pohja' },
    coffee: { name: 'Kahvi', brand: 'Silmät Auki' },
    eggs: { name: 'Munat', brand: 'Kotkotus' },
    icecream: { name: 'Jäätelö', brand: 'Tötterö-Tauno' },
    soda: { name: 'Limsa', brand: 'Poreileva Pena' },
    cake: { name: 'Kakku', brand: 'Kermakallio' },
    pizza: { name: 'Pizza', brand: 'Lättänä' },
    paper: { name: 'Vessapaperi', brand: 'Rulla-Rauha' },
    sausage: { name: 'Makkara', brand: 'Nakki-Niilo' },
    soup: { name: 'Hernekeitto', brand: 'Torstain Toivo' },
    candy: { name: 'Irtokarkit', brand: 'Pussin Pohja' },
    cassette: { name: 'C-kasetti', brand: 'Kelaa Itse' },
    video: { name: 'Videokasetti', brand: 'Nauha-Nestori' },
  },

  powerups: {
    espresso: { name: 'Espresso', hint: 'Hurja vauhti hetkeksi' },
    soap: { name: 'Saippua', hint: 'Pudota liukas lammikko taaksesi' },
    grabber: { name: 'Koura', hint: 'Yletyt hyllyille kauempaa' },
    horn: { name: 'Sumutorvi', hint: 'Säikäytä lähellä olevat' },
  },

  modes: {
    list: {
      name: 'Ostoskisa',
      description: 'Hae listan tuotteet jalan, heitä ne kärryyn ja ehdi ensimmäisenä kassalle.',
    },
    offers: {
      name: 'Tarjousryntäys',
      description: 'Yksi tarjous kerrallaan. Mitä nopeammin nappaat sen, sitä enemmän säästät.',
    },
    trial: {
      name: 'Aikakoe',
      description: 'Sinä, lista ja kello. Joka kaupassa on kolme mitalia.',
    },
    cup: {
      name: 'Kärrycup',
      description: 'Ostoskisa kaikissa kaupoissa. Pisteet lasketaan yhteen.',
    },
  },
  difficulties: { easy: 'Rauhallinen', normal: 'Reipas', hard: 'Hurja' },
  graphics: { retro: 'Vuosi 1999', high: 'Hieno', low: 'Kevyt' },

  // Signs inside the stores.
  signs: {
    checkout: 'KASSA',
    vacuum: 'KESKUSPÖLYNIMURI',
    posters: [
      'KAKSI YHDEN HINNALLA',
      'KÄRRYT PALAUTETAAN!',
      'ÄLÄ JUOKSE (NIIN LUJAA)',
      'TUORETTA JO EILEN',
      'KASSALLE →',
      'KYSY MYYJÄLTÄ, JOS LÖYDÄT',
    ],
  },
  announcements: [
    'Hyvät asiakkaat, käytävällä kolme on irrallinen ostoskärry. Se liikkuu.',
    'Muistattehan, että markat käyvät, mutta napit eivät.',
    'Sinisen farmariauton omistaja, valonne ovat päällä. Ja ovi auki.',
    'Siivooja hyllyjen väliin, kiitos. Ottakaa iso moppi.',
    'Leipäosastolla tuoksuu nyt hyvältä. Muualla ei voida luvata samaa.',
    'Kassajono on lyhyt. Se ei kestä kauan.',
    'Pikkulauantain kunniaksi kärryissä on tänään neljä pyörää.',
  ],

  menu: {
    tagline: 'Lista käteen, kärry liikkeelle ja muut pois tieltä.',
    language: 'Kieli',
    mode: 'Pelimuoto',
    store: 'Kauppa',
    players: 'Pelaajia',
    playerCounts: { 1: 'Yksi', 2: 'Kaksi' },
    difficulty: 'Vastustajat',
    graphics: 'Grafiikka',
    player: (number) => `Pelaaja ${number}`,
    record: (time) => `Ennätys ${time}`,
    start: 'Kauppaan!',
    stats: { speed: 'Vauhti', acceleration: 'Kiihtyvyys', handling: 'Ohjaus', weight: 'Paino' },
    controlsTitle: 'Ohjaus',
    controls: [
      ['Liiku', 'W A S D', '← ↑ ↓ →'],
      ['Spurtti ja tönäisy', 'Välilyönti', 'Enter / oikea Shift'],
      ['Heitä tuote / käytä esine', 'Q', '. (piste)'],
      ['Jätä tai ota kärry', 'E', ', (pilkku)'],
    ],
    help:
      'Jätä kärry, hae listan tuote jalan ja heitä se kärryyn. Heitto voi mennä ohi, ja kärry voi ' +
      'karata rampilla tai liukuhihnalla, joten muista mihin sen jätit. Myös kärryn viereen ' +
      'kävely riittää. Spurtilla tönäisty kilpailija pudottaa ostoksen, ja kovassa ' +
      'törmäyksessä niitä voi pudota sinultakin: poimi ne lattialta ja heitä takaisin. Yksin ' +
      'pelatessa molemmat näppäinrivit ja peliohjaimet toimivat. Esc pysäyttää pelin, M mykistää ' +
      'äänet.',
  },

  hud: {
    go: 'Kauppaan!',
    announcement: (line) => `Kuulutus: ${line}`,
    list: 'Ostoslista',
    offer: 'Tarjous nyt',
    sprint: 'Spurtti',
    noPowerup: 'Ei esinettä',
    atCheckout: 'Kassalla',
    offerStarted: (product) => `Tarjouksessa ${product.toLowerCase()}!`,
    offerLost: (racer) => `${racer} ehti ensin`,
    offerTaken: (points) => `Säästit ${points} pistettä!`,
    pickedUp: (product, brand) => `${product} ”${brand}” mukana. Heitä kärryyn!`,
    listDone: 'Lista valmis! Kassalle!',
    finished: (place) => `Kassalla sijalla ${place}!`,
    inCart: (product) => `${product} kärryssä!`,
    missed: 'Ohi meni! Poimi lattialta.',
    spilled: (product) => `${product} putosi kärrystä! Hae se ja heitä takaisin.`,
    slipped: 'Saippuaa!',
    robotHit: 'Varo robotteja!',
    cartLeft: 'Kärry jäi tähän. Muista minne!',
    rides: { vacuum: 'Imuri vei mennessään!', catapult: 'Lentoon!' },
  },

  dialogs: {
    pause: 'Tauko',
    pauseText: 'Kylmäketju katkeaa. Jatketaanko?',
    resume: 'Jatka',
    quit: 'Lopeta peli',
    receipt: 'Kuitti',
    winner: (racer) => `Voittaja: ${racer}`,
    cupResult: 'Kärrycupin lopputulos',
    cupRound: (round, rounds) => `Cup, osakilpailu ${round}/${rounds}`,
    points: (points) => `${points} p`,
    products: (collected, total) => `${collected}/${total} tuotetta`,
    total: (price) => `Ostokset yhteensä ${price}`,
    medals: ['Kultaa', 'Hopeaa', 'Pronssia'],
    medalLimit: (time) => `alle ${time}`,
    noMedal: 'Ei mitalia vielä',
    newRecord: 'Uusi ennätys!',
    thanks: 'Kiitos käynnistä!',
    nextStore: 'Seuraava kauppa',
    again: 'Uudestaan',
    toMenu: 'Valikkoon',
  },
  startFailed: 'Peli ei käynnistynyt. Se tarvitsee selaimen, jossa WebGL 2 on käytössä.',
};
