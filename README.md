# Thai Taxi Game

A voice-first taxi driving game: you drive by sound. Positional audio tells you
where the passenger, the door, the seat and the traffic are, so the game is
playable without looking at the screen.

Open source. Anyone with the link can play.

## Contributing / ร่วมพัฒนา

Contributions are welcome. Fork the repository, make a branch, change what you
want, then open a pull request against `main` and say what it fixes. Small,
focused pull requests are easiest to review.

ยินดีรับผู้ร่วมพัฒนาครับ วิธีส่งงานคือ fork โปรเจกต์ แยก branch ของตัวเอง แก้ตามที่ต้องการ
แล้วเปิด pull request เข้ามาที่ `main` พร้อมบอกว่าแก้อะไรให้สั้นๆ ก็พอ

## Status

The site is being set up. `index.html` currently serves a hosting self-check;
the game source will replace it.

## Layout

- `index.html` — entry point served by GitHub Pages
- `engine/` — reusable parts: audio graph and positional mixing, input, loop
- `game/` — the game itself: fares, missions, meter, story

GitHub Pages serves this repository from the `main` branch root, so all asset
paths must be relative (`assets/audio/x.mp3`, not `/assets/audio/x.mp3`).
