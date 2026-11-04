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

# DEADSAND — Zombie Protocol

A playable first-person zombie survival shooter set in **Blacksite 07**, a dust-choked desert outpost. Hold the outpost against escalating waves of walkers, runners and brutes. Built with vanilla JavaScript and Three.js, with original low-poly geometry, procedural textures and procedurally generated audio. No external art, fonts, music or network assets are required at runtime.

## Play

```bash
./start.sh
```

Open `http://localhost:3000/`. Set `PORT` to use a different port, for example `PORT=4173 ./start.sh`.

The game is also a plain static site. Any static server works:

```bash
python3 -m http.server 4173
```

Then open `http://localhost:4173/`.

## Controls

### Desktop

| Input | Action |
| --- | --- |
| `W A S D` | Move |
| Mouse | Look |
| Left mouse | Fire |
| Right mouse | Aim down sights |
| `Shift` | Sprint |
| `Space` | Jump |
| `R` | Reload |
| `Q` / mouse wheel | Swap primary and sidearm |
| `1` / `2` | Equip primary / sidearm |
| `B` or `E` near a station | Open the field armory |
| `Esc` | Pause |

### Touch (Android / mobile landscape)

- **Left joystick** — move.
- **Drag anywhere on the right side of the screen** — look.
- **FIRE / AIM / RELOAD / JUMP / SWAP / BUY** buttons — combat and armory.
- Tap **DEPLOY** to start. The game requests fullscreen and landscape orientation where the browser allows it.

### Xbox / standard gamepad

- Left stick — move. Right stick — look.
- `RT` — fire. `LT` — aim.
- `A` — jump. `X` — reload. `Y` — swap weapon.
- `View` (`Back`) — armory. `Menu` (`Start`) — pause / resume.
- `Start` or `A` on the title screen — deploy.

## Features

- **Wave survival:** endless escalating waves with walkers, fast runners and armored brutes. Health, speed, damage and spawn counts scale with the wave.
- **Weapons:** M9 starting pistol, MP5, M1912 trench gun, AK-47, AWP and M249. Each has its own damage, spread, recoil, fire rate, magazine, reload time and viewmodel.
- **Combat:** hitscan shooting, headshot multipliers, tracers, muzzle flash, impact sparks, blood and dust particles, hit markers, recoil, aim-down-sights, reload animation and weapon swap.
- **Economy:** earn points from hits and kills. Buy weapons, ammo, armor and healing from the field armory or wall-buy stations.
- **Player systems:** health, armor, damage direction feedback, low-health effect, sprint, jump, crouch-free FPS movement with collision and wall sliding.
- **Map:** a Dust2-inspired layout with CT spawn, mid corridor, courtyard, upper tunnel, A site, B site, long corridor and covered B tunnel. Includes crates, barrels, sandbags, barriers, trucks, containers, palms and distant mesas.
- **HUD:** wave counter, remaining zombies, points, health and armor bars, minimap, weapon slots, ammo, reload progress, kill feed, wave banners and hit markers.
- **Mobile-first presentation:** responsive landscape HUD, touch controls, fullscreen request and orientation lock attempt, capped pixel ratio for smooth rendering on phones.
- **Persistence:** best wave, best score, best kills, sensitivity, inversion and volume are saved to `localStorage`.
- **Procedural everything:** textures, weapon models, zombie models, particles and sound effects are generated locally. Three.js is vendored in `vendor/`, so the game does not depend on a CDN.

## Project structure

```text
index.html              Entry point, HUD and overlays
css/fps.css             HUD, menu, armory and touch layouts
js/fps/main.js          Renderer bootstrap and debug test surface
js/fps/game.js          Game loop, input, combat, waves, economy, HUD
js/fps/world.js         Map geometry, textures, collision, navigation, minimap
js/fps/zombies.js       Zombie models, AI, pathfinding, attacks and death
js/fps/weapons.js       Weapon stats and first-person viewmodels
js/fps/textures.js      Procedural textures, sprites and silhouettes
js/fps/audio.js         Procedural Web Audio sound effects
vendor/                 Local Three.js r160 modules
```

## Technical notes

- No build step, bundler or package install is needed to play. `start.sh` runs the repository's static server.
- Rendering uses merged static geometry per material, no shadow maps, capped device pixel ratio and fog to keep draw calls and fill rate low on mobile.
- The armory is intentionally available anywhere via `B`/`BUY` for a faster prototype loop; wall-buy stations additionally offer a proximity prompt and the same shop.
- This is a gameplay prototype, not a licensed Call of Duty or Counter-Strike product. All names, geometry, textures and audio are original.

## Debug surface

For automated checks, `window.__DEADSAND` exposes `start`, `menu`, `spawn`, `spawnAt`, `state`, `fire`, `reload`, `buy`, `shop`, `wave`, `damage`, `killAll`, `heal`, `teleport` and `look`.
