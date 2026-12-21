# PlayGround

# VERTIGO: DEAD FLOOR

A complete, offline, mobile-first 3D first-person round-based zombie survival game built with Three.js. Everything — textures, models, sound effects, and music stings — is generated procedurally at runtime, so there are no external assets or network dependencies.

## Play locally

The game is a static site, but it uses ES modules, so it must be served over HTTP (opening `index.html` via `file://` will not work).

```bash
python3 -m http.server 3002
# then open http://localhost:3002/
```

On a phone, open the same URL over your local network (or install the page to the home screen) and rotate to landscape for the best experience.

## Features

- **Arena / maps:** Three selectable playable maps — **Vertigo Rooftop** (the original multi-level construction site with upper decks, service lift and A/B sites), **Metro Terminal** (abandoned underground station with concourse, twin platforms, mezzanines and service tunnels), and **Cargo Docks** (open night-harbor yard with warehouses, shipping containers, north pier and catwalks). Each map has its own lighting, fog, props, staircases, doors, barricades, perks, wall buys, Mystery Box, power switch and Pack-a-Punch.
- **Rounds:** Endless escalating waves, points economy, and an Abomination boss every 10 rounds (two bosses every 20).
- **Weapons:** M1911, MP5, AK-47, M16, SPAS-12, RPD, and Ray Gun — via wall buys, the Mystery Box, and Pack-a-Punch upgrades.
- **Machines & perks:** Power switch, Pack-a-Punch, elevator, Quick Revive (solo self-revive), Speed Cola, Double Tap, and Juggernog.
- **Power-ups:** Max Ammo, Insta-Kill, Double Points, and Nuke.
- **Controls:** Full touch HUD (joystick, drag-look, fire, ADS, reload, jump, crouch, swap, grenade, use) and keyboard/mouse on desktop.
- **Settings & records:** Low/medium/high quality with adaptive resolution, sensitivity, HUD scale, volume, aim assist, left-handed layout, FPS counter, and persistent high scores/statistics via `localStorage`.

## Controls

- **Touch:** left joystick to move (push fully forward to sprint); drag the view to aim; on-screen buttons for FIRE, ADS, RELOAD, JUMP, CROUCH, SWAP, NADE, and USE. Hold USE at a barricade to rebuild it.
- **Desktop:** `WASD` move, mouse aim (click to capture), `LMB` fire, `RMB` ADS, `R` reload, `Space` jump, `C` crouch, `Q` swap, `G` grenade, `F` interact, `Esc` pause.

## Project layout

- `index.html`, `css/style.css` — page shell, HUD, menus, and responsive touch layout.
- `js/main.js` — bootstrap and render loop.
- `js/game.js` — player, economy, rounds, interactions, and game flow.
- `js/map.js` — original Rooftop map, shared world queries, gates, lighting, and navigation graph.
- `js/maps.js`, `js/maps-data.js` — shared arena builder and layout/theme data for Metro Terminal and Cargo Docks.
- `js/zombies.js` — zombie AI, bosses, and pathing.
- `js/weapons.js`, `js/effects.js`, `js/audio.js`, `js/textures.js` — procedural content.
- `js/ui.js` — menus, HUD sync, touch controls, and input bindings.
- `vendor/three.module.min.js` — local Three.js module.

<!-- omgithub:readme:start -->
## 🚀 Build, play, and remix with OMGithub

**Created using [OMGithub.com](https://go.ondev.store/).**

[![OMGithub](https://img.shields.io/badge/OMGithub-Open%20project-orange?style=for-the-badge)](https://go.ondev.store/olian5977-collab/PlayGround)
[![GitHub](https://img.shields.io/badge/GitHub-Source-181717?logo=github&style=for-the-badge)](https://github.com/olian5977-collab/PlayGround)

- 🎮 [Open the project](https://go.ondev.store/olian5977-collab/PlayGround).
- ✨ [Remix this project](https://go.ondev.store/olian5977-collab/PlayGround?remix=1).
- 💻 [Explore the source](https://github.com/olian5977-collab/PlayGround).
- 🛠️ [Check build runs](https://github.com/olian5977-collab/PlayGround/actions).
- 🐛 [Report an issue](https://github.com/olian5977-collab/PlayGround/issues).
- 👤 [Explore the creator's projects](https://go.ondev.store/olian5977-collab).
- 🌍 [Create with OMGithub](https://go.ondev.store/).
<!-- omgithub:readme:end -->
