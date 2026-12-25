# Thai Taxi Game

A voice-first taxi driving game: you drive by sound. Positional audio tells you
where the passenger, the door, the seat and the traffic are, so the game is
playable without looking at the screen.

Open source. Anyone with the link can play.

## Status

The site is being set up. `index.html` currently serves a hosting self-check;
the game source will replace it.

## Layout

- `index.html` — entry point served by GitHub Pages
- `engine/` — reusable parts: audio graph and positional mixing, input, loop
- `game/` — the game itself: fares, missions, meter, story

GitHub Pages serves this repository from the `main` branch root, so all asset
paths must be relative (`assets/audio/x.mp3`, not `/assets/audio/x.mp3`).
