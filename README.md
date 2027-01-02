# TuxMart

Ten bargains, one mall and four shopping carts. TuxMart is a free and open source 3D shopping
cart racing party game for one or two players, played in the browser and built with Three.js.

**[Play it in your browser](https://jiidu.github.io/TuxMart/)**

![Tux races three rivals through the mall, where a jungle meets Paris](docs/screenshot.webp)

- A four-storey mall with escalators, fountains and a checkout hall
- Eight departments, each a world of its own from a jungle to outer space, with signs to find them
- Four power-ups: turbo espresso, soap slick, mega magnet and foghorn
- Shortcuts through the air: central vacuum tubes, and trapdoors for those who find them
- Forty products from invented brands, each with its own advert starring your character
- Four characters: Tux, Ricky Rocket, Max Muscle and Birgitta Book
- Computer drivers who do not always know where they are going
- Split screen for two players, with keyboard or gamepads
- A light and clear look by default, with a detailed and a chunky 1999 alternative

## A tribute

TuxMart is a tribute to a game called Mega Game 1, which I played a lot as a child with my siblings
and cousins. This is an attempt to bring back that feeling of everyone crowding around the same
screen.

It is a tribute, not a copy: the characters, stores, graphics, music and code are original, and no
material from any other game is used. All models, textures, sounds and music are generated in code.

## Running

You need [Node.js](https://nodejs.org/) and npm.

```sh
npm install
npm run dev      # development server
npm run build    # production build in dist/
npm run preview  # serves the production build
```

## How to play

1. A product and its department are announced. Everybody follows the signs and races to it, and the first one there gets its price as points.
2. After a short break the next one is announced, ten in all.
3. Then the checkouts call: whoever is late is disqualified. The most points win.

A hard crash can spill products, and their points, out of your cart. So can a rival who runs into
it, even while it is parked. Leave the cart, fetch them on foot and throw them back in, before
somebody else takes them.

## Controls

| Action             | Player 1 | Player 2            | Gamepad        |
| ------------------ | -------- | ------------------- | -------------- |
| Drive              | WASD     | Arrow keys          | Stick/triggers |
| Sprint and shove   | Space    | Enter / right Shift | A              |
| Throw / power-up   | Q        | `.`                 | X              |
| Leave or take cart | E        | `,`                 | B              |

The game shows the right key when you need it. Esc pauses and M mutes. A lone player can use either
set of keys.

## Graphics settings

- **Year 1999** – few pixels, flat polygons and dithered 16-bit colour
- **Fancy** – full resolution with shadows
- **Light** (default) – no shadows, runs also without a proper graphics card

The offers are read aloud when the system has an English voice.

## Structure

- `src/data` – the mall (as a text floor plan), characters, products, power-ups and all texts
- `src/sim` – rules, physics, navigation and computer drivers; no rendering or browser APIs
- `src/view` – Three.js models, effects and cameras; reads the simulation state
- `src/ui` – menu, match overlay, minimap and dialogs
- `src/audio`, `src/input` – synthesised sound, keyboard and gamepads

The unit tests check that everything in the mall can be reached and that computer drivers can play
whole matches.

## Testing

```sh
npm test          # simulation tests
npm run test:e2e  # browser tests, needs `npx playwright install chromium` once
```

`?demo` in the address lets the computer play for you, and `?demo&speed=8` does it faster.

## Contributing

Bug reports and ideas are welcome as [issues](https://github.com/jiidu/TuxMart/issues). For a code
change, open a pull request to the `dev` branch, and run `npm run format`,
`npm run lint`, `npm test` and `npm run build` first. Contributions are published under the same license as the game.

## Credits

Tux, the Linux penguin, was created by Larry Ewing with The GIMP. The 3D model in this game was made
for TuxMart.

## License

Copyright (C) 2026 jiidu

TuxMart is free software: you can redistribute it and/or modify it under the terms of version 3 of
the GNU General Public License. It comes without any warranty. See [LICENSE](LICENSE) for the full
text.

As an additional term under section 7(b) of the license, copies and modified versions must keep this
attribution in their documentation or in the legal notices they display:

> Based on TuxMart by jiidu, https://github.com/jiidu/TuxMart
