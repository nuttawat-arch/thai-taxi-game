# FEATURES — what the game has

เกมเสียง "ขับรถส่งผู้โดยสาร" ผู้เล่นขับรถรับส่งผู้โดยสารในกรุงเทพฯ ด้วยคีย์บอร์ดและเสียงเท่านั้น
เอกสารนี้เขียนสำหรับคนที่ไม่เคยเห็นเกมนี้มาก่อน สิ่งที่ยังไม่ได้ทำจะกำกับว่า (planned)

## Vehicles and seats

| Vehicle | Seats | Notes |
| --- | --- | --- |
| Honda Wave (motorcycle) | 1 | Only starting vehicle for a new profile. No doors, no seatbelt, no air-conditioning; those keys answer that a bike has none |
| Toyota Corolla Altis | 4 | Level 2, 2,200 baht |
| Honda City | 3 | Level 2 |
| Isuzu D-Max | 2 | Single cab, level 3 |
| Toyota Hilux Revo | 4 | Level 3 |
| Five-seat taxi | 5 | Level 3, 8,500 baht |
| Toyota Hiace | 9 | Van, level 4 |
| Mercedes-Benz OF | 30 | Bus, level 5 |

- New profiles start with only the free Wave. Legacy saves keep their previously owned vehicles until a trade-in.
- Fares pay for the people carried: the first passenger at full fare, each extra at 70 percent.
- Engine recordings use start, idle, rev and load; the five-seat taxi shares the van’s recordings. Vehicle purchases require the level shown above and enough money after trade-in credit.

## Garage and switching vehicles

- The depot is a real place on the map (อู่รถ).
- The start screen has a button ไปที่อู่รถของฉัน: it starts the game, drives him to the nearest garage, speaks which cars are parked there with their seat counts, and opens the list.
- The passenger app only offers switching when a legacy save has another vehicle.
- Buying a new vehicle trades in the current one rather than adding to the collection. Credit is 50% of the current vehicle price plus 50% of installed upgrade prices, capped at the replacement price. Only the replacement remains and it starts without the old upgrades.
- H or the on-screen Help button opens the controls guide. Motorcycle-only play hides and ignores unsupported door, seatbelt, A/C and window controls.

## Missions

- Missions come from situations with a real time window (hospital visiting hours, school pickup in the afternoon, a night shift at midnight) and a party size.
- A job only appears if the current vehicle has at least that many seats: 1 anywhere, 2 needs a D-Max or bigger, 3 needs a City or bigger, 5 needs the five-seat taxi, van or bus; 7 needs the van or bus, 12 and 20 need the bus.
- Pay scales with the party (base bonus times 1 + 0.7 per extra passenger).
- A "not yet open" row explains when a destination is closed.

## Meter, fares, fuel

- Meter on and off, flag fall by vehicle body type, distance fare, waiting charge, airport queue surcharge, dispatch surcharge, night surcharge.
- Charter trips: the market price range, an agreed price, compressed distances for long runs.
- Fuel drains with distance; out of fuel offers walking to a pump, a motorcycle courier, or a tow.

## Autopilot

- Optional. On accepting a job it unlocks the doors, fastens the seatbelt, releases the handbrake, sets the air-conditioning and window to the passenger's preference, and turns the meter on.
- On a motorcycle it only does what exists: no doors, no belt, no air-con.

## Places

- Parks (sit under a tree, restores energy), airports (charter destinations, announcements, food zone), beaches (sea bed, swimming area), shops, fuel stations, coffee shops, garages, showrooms, rest houses.
- Coffee counter is a four-step flow: choose the drink, choose sweetness, choose add-ons, confirm the order.

## Hotkeys

| Key | Action |
| --- | --- |
| Enter | Open the passenger app or confirm a menu row |
| E | Hold about 850 ms to start; a short tap does not start. Tap while running to stop. |
| Escape | Back out one level, or close a menu |
| N | Passenger app |
| Y | Missions |
| Shift A | Achievements |
| F | Fuel |
| S | Status |
| Space | Horn |
| Shift T | Insert or remove the key; stop the engine before removing it |
| Shift Q | Five-seat taxi only: toggle the driver-side window (W also works) |
| Shift E | Bus only: lock or unlock doors (D also works) |
| B | Handbrake |
| Shift B | Seatbelt |
| D | Lock or unlock doors |
| V / X / Z | Air-con on-off, up, down |
| W | Window |
| M / Shift M | Meter on-off, set the fare |
| A | Autopilot |
| I | Bag |
| G | GPS |
| Shift J | Debug menu (time, sound tests) |
| Shift P | Pause |
| Arrows | Accelerate, brake, steer |
| PageUp / PageDown | Gear up / down |
| Home / End | Volume up / down |

Every key has an on-screen button with a real aria-label, and two-state controls are one toggle that names the current action.

## Menus and focus

- Menus are pop-up overlays over a bare `role="application"` surface, never a new page.
- Opening a menu moves focus to the selected row and speaks it; Escape backs out one level and clears a search first.
- Tab is trapped inside an open menu; closing a menu returns focus to the game area.
- Letter keys inside a menu are Thai-first type-ahead search, never commands.
- A menu never opens another menu on top; it replaces it.

## Positional audio

- Coordinates are head-relative, in metres, with the driver's head at the origin: x positive to his right, z positive behind him.
- Beside the driver is at his left (Thailand drives on the right), the back row is behind him, and further rows step back 0.9 m each.
- Doors, footsteps, the seat compressing, the air-conditioning loop (panned in front, level follows the fan setting) and the windows (at the door that moves) all play through HRTF panners.
- Passenger speech is browser speech, which cannot be panned; the position is carried in words plus the spatial sounds.

## Accounts and cloud save

- Email and password through Firebase Authentication; nickname is the display name and can change without affecting the account.
- The save is one versioned object in Firestore at `saves/{uid}`, with a schema number and migrations.
- Saves follow the player across devices.

## Admin and broadcasts

- The admin is decided server-side by `admins/{uid}`; the client never decides from an email.
- Admin menu: add money, raise the level, send a broadcast.
- Broadcast reader: new messages are spoken; on a real origin the Firebase SDK gives real-time updates, in the sandboxed frame it polls once a minute.
- Status: admin menu and broadcast reader are built; the full round trip on a real origin is (planned) to be verified.

## Not built yet (planned)

- Mid-trip pickup: accepting a second passenger while carrying one, with a seat check.
- Lazy loading by feature area, so the initial bundle is smaller than today's single 1.4 MB chunk.
- A listening pass over every sound with the user.

- While carrying a passenger, the passenger app can end a trip without charging a fare. The vehicle must be stopped before the passenger is released.
