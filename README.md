# TuxMart

Grab the shopping list, get the cart rolling and shove everyone else out of the way. TuxMart is a 3D
shopping cart racing party game for one or two players, played in the browser.

![Pushing a cart down an empty aisle towards the checkout](docs/screenshot.webp)

- Six stores, from a small corner shop to a four-storey mall with escalators and fountains
- Shortcuts through the air: central vacuum tubes and catapults
- Four game modes, including a cup that runs through every store
- Seven characters, led by Tux the penguin, and computer drivers to fill the empty places
- Split screen for two players, with keyboard or gamepads
- A chunky 1999 look by default, with a detailed and a light alternative

The game is in English and Finnish. It follows the language of the browser, and the menu has a
switch.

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

## Game modes

| Mode          | Goal                                                                        |
| ------------- | --------------------------------------------------------------------------- |
| Shopping Race | Fetch the listed products on foot, throw them in your cart, check out first |
| Bargain Rush  | One offer at a time; the faster you grab it, the more points it is worth    |
| Time Trial    | A solo time trial with a fixed list, medals and a saved record              |
| Cart Cup      | A list race in every store, with points added up                            |

## Controls

| Action             | Player 1 | Player 2            | Gamepad        |
| ------------------ | -------- | ------------------- | -------------- |
| Drive              | WASD     | Arrow keys          | Stick/triggers |
| Sprint and shove   | Space    | Enter / right Shift | A              |
| Throw / power-up   | Q        | `.`                 | X              |
| Leave or take cart | E        | `,`                 | B              |

A hard crash can spill products out of your cart, and so can a rival who runs into it, even while it
is parked. Fetch them on foot and throw them back in, before somebody else takes them.

Esc pauses and M mutes. A lone player can use either set of keys.

## Graphics settings

- **Year 1999** (default) – few pixels, flat polygons and dithered 16-bit colour
- **Fancy** – full resolution with shadows
- **Light** – for computers without a proper graphics card

Loudspeaker announcements are read aloud when the system has a voice for the chosen language; the
text is always shown.

## Structure

- `src/data` – stores (as text floor plans), characters, products, power-ups and modes
- `src/i18n` – all texts, one file per language
- `src/sim` – rules, physics, navigation and computer drivers; no rendering or browser APIs
- `src/view` – Three.js models, effects and cameras; reads the simulation state
- `src/ui` – menu, match overlay, minimap and dialogs
- `src/audio`, `src/input` – synthesised sound, keyboard and gamepads

To add a store, add an entry to `src/data/stores.js` and its name to every language file. The unit
tests check that every product and checkout can be reached and that computer drivers can finish the
race.

To add a language, translate a copy of `src/i18n/en.js` and list it in `src/i18n/index.js`. The unit
tests check that no text is missing.

## Testing

```sh
npm test          # simulation tests
npm run test:e2e  # browser tests, needs `npx playwright install chromium` once
```

`?demo` in the address lets the computer play for you, and `?demo&speed=8` does it faster.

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
