# CREDITS — sounds, data and libraries

## Sounds

All sound effects in this game are real recordings. No synthesised effects are used.

Two libraries supplied them:

### SoundDino

- Source: https://sounddino.com/
- Licence: site-wide licence for the library, commercial use allowed, no attribution required, no per-file credit required. We credit them here anyway.
- Used for: engine sets per vehicle (start, idle, rev, load), horn, doors (left and right, open and close), gear shift, reverse, refuel, vending, garage and welding ambience, the alternative lock and unlock pairs, and the ambient beds for park, market, hospital and shop.

### Pixabay

- Source: https://pixabay.com/sound-effects/
- Licence: Pixabay Content License, free for commercial use, no attribution required. We credit them here anyway.
- Used for: the remaining ambience beds (street, rest, traffic, night, morning, day, evening, beach, birds, water, rain, airport, airport announcement, airport food, cafe, cafe counter, cafe point of sale), aircraft flyover, the UI set (move, select, open, close, error, confirm, cancel, purchase), level up, new job, mission unlock, achievement, coffee machine, drink and eat sounds, seat compression, footsteps, the air-conditioning loop, the window up and down sounds, and the crash sound.

### Recordings supplied by the player

Several sounds were recorded or supplied directly by ณัฐวัฒน์ สีฉ่ำ and are used with his permission: the base engine loop, the morning/day/evening/night ambience, the water and rain beds, the coffee cup and drinking sounds, the door pairs, the tyre and road sounds, and the level-up and achievement stings.

### Per-file manifest

Every file has a row in `docs/SOUND-MANIFEST.csv`: slot, file, source page URL, author, licence, suggested gain and duration. The five JSON manifests the table was built from are kept beside it in `docs/` so anyone can re-check the original data. Where a library does not credit an author, the row says "not credited by the library" rather than guessing.

The CSV covers the 72 slots that came from the two libraries. The remaining files in the game are recordings supplied by the player and are covered by the section above.

## Libraries we did not use, but you may want to

All CC0: no credit needed, credit is welcome.

- OpenGameArt CC0 packs — https://opengameart.org/
- Kaino.dev SFX library — https://kaino.dev/
- Dustyroom Casual Game Sounds — https://dustyroom.com/free-casual-game-sounds/
- Anyoneplaying retro set — https://anyoneplaying.com/
- itch.io CC0 audio packs — https://itch.io/game-assets/free/tag-cc0

## Map data

Map data is © OpenStreetMap contributors, available under the Open Database Licence (ODbL): https://www.openstreetmap.org/copyright
The game credits OpenStreetMap in its own text.

## Software

- React — MIT — https://react.dev/
- Vite — MIT — https://vitejs.dev/
- TypeScript — Apache-2.0 — https://www.typescriptlang.org/
- Firebase (Authentication and Firestore), used through its REST API — https://firebase.google.com/

## Checked-in replacement recordings

- `door-close`: Music Nation — https://pixabay.com/sound-effects/film-special-effects-car-door-shut-297266/ (Pixabay Content License).
- `door-open`: Music Nation — https://pixabay.com/sound-effects/film-special-effects-car-door-open-297265/ (Pixabay Content License).
- `ui-close`: Tommaso Motteran — https://pixabay.com/sound-effects/film-special-effects-ui-back-button-sound-effect-soft-menu-navigation-click-644308/ (Pixabay Content License).
- `ui-error`: Turning Pages — https://pixabay.com/sound-effects/technology-low-ui-error-buzz-608634/ (Pixabay Content License).
- `ui-move`: Turning Pages — https://pixabay.com/sound-effects/film-special-effects-soft-ui-hover-tick-608625/ (Pixabay Content License).
- `ui-open`: Chisper — https://pixabay.com/sound-effects/film-special-effects-ui-pop-up-open-634801/ (Pixabay Content License).
- `ui-select`: freesound_community — https://pixabay.com/sound-effects/film-special-effects-menu-selection-102220/ (Pixabay Content License).
- `unlock-beep`: arunangshubanerjee — https://pixabay.com/sound-effects/film-special-effects-old-maruti-car-unlock-sound-keyless-entry-beep-327691/ (Pixabay Content License).

- `ui-key-number`: Foxfire-, “Keyboard - Press down” — https://freesound.org/people/Foxfire-/sounds/570754/ (CC0 1.0). Uses the site's MP3 preview of a single recorded Cherry MX Brown key press. Screen-reader announcements are unchanged.

## Ignition recordings
- `starter-failed`: Ika.Komura, “Car not starting.wav” — https://freesound.org/people/Ika.Komura/sounds/520773/ (CC0 1.0); plays a short excerpt.
- `ignition-key-in`: joedeshon, “keys_inserted_into_ignition.wav” — https://freesound.org/people/joedeshon/sounds/117039/ (CC BY 4.0, https://creativecommons.org/licenses/by/4.0/).
- `ignition-key-out`: joedeshon, “keys_pulled_from_ignition.wav” — https://freesound.org/people/joedeshon/sounds/117040/ (CC BY 4.0, https://creativecommons.org/licenses/by/4.0/).
- The key recordings are shared across vehicles; engine recordings are selected by vehicle set. The MP3 files use the source previews.

## Motorcycle boarding and exit
- `motorcycle-dismount`: 14FPanskaZabova_Johana, “14_get_off_from_motorcycle.wav” — https://freesound.org/people/14FPanskaZabova_Johana/sounds/422239/ (CC0 1.0). Uses the MP3 preview, played from behind the rider. This is a dismount recording, not a boarding substitute.
