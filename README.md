# PlayGround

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

---

## DUSTFALL // DEAD SANDS

A playable, low-poly first-person zombie survival prototype set in a desert
military stronghold. It is inspired by round-based co-op zombies and classic
dust-map shooters, but all geometry, textures, weapons, audio and effects are
original and generated at runtime.

The game is built with vanilla JavaScript and a locally vendored copy of
Three.js r160. There is no build step, package install, or external runtime
asset.

### Run it

```bash
python3 -m http.server 4173
```

Open <http://localhost:4173/> and press **DEPLOY**.

For automated screenshots or quick testing, append `?autostart=1` (or
`?play=1`) to skip the title screen.

### Controls

**Desktop**

| Input | Action |
| --- | --- |
| `W A S D` | Move |
| Mouse | Look |
| Left mouse | Fire |
| Right mouse | Aim down sights |
| `R` | Reload |
| `Space` | Jump |
| `E` | Buy at a nearby station |
| `Q` / `Tab` | Cycle weapons |
| `1`–`5` | Select unlocked weapon |
| `Esc` / `P` | Pause / resume |

Pointer lock is requested on deploy. If a browser or webview refuses pointer
lock, click-and-drag on the canvas still aims and fires.

**Android / touch (landscape)**

- Left joystick: move.
- Drag the right side of the screen: look.
- **FIRE**, **AIM**, **RELOAD**, **JUMP**, **SWAP** buttons.
- The pause button is in the top-right corner.
- A **BUY** prompt appears when standing near a station.
- The game requests fullscreen and landscape orientation on deploy. A rotate
  overlay is shown in portrait.

**Xbox / standard gamepad**

- Left stick: move. Right stick: look.
- `RT`: fire. `LT`: aim.
- `A`: jump. `B`: buy. `X`: reload. `Y`: swap weapon.
- `LB` / `RB`: cycle weapons.
- `Start`: pause / resume.

### Gameplay

- Start with 500 points and an M1911.
- Kill zombies for points. Body kills give 60, headshot kills give 100, and
  every hit gives 10.
- Spend points at wall stations:
  - MP5 — 1,000
  - Olympia — 800
  - AK-74 — 1,500
  - RPD — 2,200
  - Ammo cache — 400
  - Field medic — 500
- Waves escalate in count, health, speed and spawn rate. Runners appear from
  wave 3; a brute appears every fifth wave.
- Survive long enough without taking damage and health slowly regenerates.
- Zombies occasionally drop health, ammo or bonus points.
- The map contains a central mid lane, A and B bomb sites, a long approach, a
  covered tunnel, side buildings, crates, sandbags and seven spawn gates.

### Project layout

| Path | Purpose |
| --- | --- |
| `index.html` | Game shell, HUD and overlays |
| `css/fps.css` | Desktop, mobile and controller UI styling |
| `js/fps/main.js` | Bootstrap, render loop, waves, shooting, buying, debug hooks |
| `js/fps/map.js` | Procedural map, colliders, stations, spawn points, sky/lighting |
| `js/fps/navfield.js` | Shared grid flow-field pathfinding |
| `js/fps/zombies.js` | Instanced zombies, AI, attacks, raycasts |
| `js/fps/player.js` | Movement, collision, camera, health and recoil |
| `js/fps/weapons.js` | Weapon tuning, viewmodels, ammo, reload, ADS |
| `js/fps/input.js` | Keyboard, mouse, touch and gamepad input |
| `js/fps/particles.js` | Dust, blood, sparks, tracers, muzzle effects |
| `js/fps/audio.js` | Procedural Web Audio sound effects |
| `js/fps/ui.js` | HUD, banners, buy prompt, pause and result screens |
| `js/fps/config.js` | Weapon and wave tuning |
| `vendor/three.module.js` | Local Three.js r160 (MIT) |

### Technical notes

- Static map geometry is merged by material to keep draw calls low.
- All zombies share one Dijkstra flow field, recomputed a few times per second
  from the player's position.
- Zombie body parts are drawn with `InstancedMesh`; one visor bar is used for
  the eyes.
- The first-person weapon is rendered in a separate scene after the world pass
  with a cleared depth buffer, so it never clips into walls.
- Touch devices use a lower pixel ratio, smaller shadow map and adaptive
  resolution. The renderer lowers its pixel ratio if average frame time rises.
- Settings (look sensitivity and volume) are stored in `localStorage` under
  `dustfall.settings.v1`.

### Assumptions

- This is a single-player prototype. There is no co-op or networking.
- Zombies spawn from map-edge gates rather than barricaded windows. Spawn
  selection favors gates roughly 20–40 m from the player so waves do not spend
  a minute walking across the map.
- Health regeneration and supply drops were added to make touch play less
  punishing.
- The old CHAOSSCAPES files (`js/*.js`, `css/*.css`, `assets/`) are intentionally
  left in the repository but are not loaded by the new entry page.

### Debug hooks

`window.__game` exposes the live state for verification:

```js
__game.teleport(0, 0);          // move player (x, z)
__game.spawnTestZombies(5, 9);  // ring of test zombies
__game.spawnZombieAt(0, 34);    // one zombie at a position
__game.beginWave(3);            // start a wave
__game.setWave(5);              // queue a wave
__game.buy('rifle');            // teleport to and buy a station
__game.fireOnce();              // queue one shot
```

The game also exposes `player`, `weapons`, `zombies`, `map`, `nav`, `scene`,
`camera`, `renderer`, `ui`, `audio` and `input` on the same object.
