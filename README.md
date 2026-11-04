# 🌾 Harvest Valley

A complete, pocket-sized farming simulator that runs entirely in the browser — no build step, no external assets, no network required after the first load.

Grow six crops, keep the soil watered, fill town orders, and earn **$2,000 before Day 20 ends** to save the family farm.

![Harvest Valley icon](icon-512.png)

## Play

Open `index.html` through any static web server, or publish the folder with OMGithub and open the project URL.

```bash
# any static server works
python3 -m http.server 3000

# or use the OMGithub runtime
RUNTIME_DIR=/path/to/runtime PORT=3000 ./start.sh
# then visit http://127.0.0.1:3000/
```

The game saves automatically to `localStorage`, so a reload or a closed tab picks up where you left off. **Start Game** continues an existing farm.

## Features

- **12 farm plots** (eight pre-tilled), six crops (wheat, carrot, tomato, corn, strawberry, pumpkin), each with its own cost, grow time, yield, and unlock level.
- **Day / night loop** — watered crops grow one stage overnight; sleep restores energy and rerolls weather, prices, and town orders.
- **Weather** (sunny, cloudy, rain, storm) with rain watering every bed and matching ambient visuals.
- **Economy** — market prices shift daily, town orders pay a premium, four permanent upgrades (sprinkler, compost, boots, market stall).
- **Progression** — XP, levels, unlockable crops, energy limits, and a season goal with win/lose endings.
- **Touch-first controls** — dynamic left-side joystick, tap any plot to walk there and use the selected tool, large tool dock and sleep button.
- **Desktop controls** — WASD/arrows, `E`/Space, `1–4`, `M`, `N`, `Esc`.
- **Synthesized audio** — birdsong, farm ambience, and action sounds generated with Web Audio; mute toggle in the menu.
- **Installable PWA** — manifest, service worker offline cache, and maskable icons, ready to wrap as an Android APK.

## Controls

| Action | Touch | Keyboard |
| --- | --- | --- |
| Walk | Drag on the left side of the screen | `WASD` / arrow keys |
| Use selected tool | Tap a plot (auto-walks into reach) | `E` / `Space` |
| Select tool | Tap the bottom tool dock | `1` Hoe · `2` Plant · `3` Water · `4` Harvest |
| Market | Basket button | `M` |
| Sleep / next day | Sleep button | `N` |
| Menu | Menu button | `Esc` / `P` |

Tap **How to Play** on the title screen or open the menu for the in-game field guide.

## Project files

| File | Purpose |
| --- | --- |
| `index.html` | App shell, title screen, HUD, tool dock, sheets, SVG sprite sheet |
| `styles.css` | Responsive layout, safe-area handling, animations |
| `game.js` | Game state, economy, input, canvas rendering, audio, saving |
| `manifest.webmanifest` | PWA metadata and icons |
| `sw.js` | Offline shell cache (network-first) |
| `icon.svg`, `icon-192.png`, `icon-512.png` | App icons |

## Install as an app / build an APK

The folder is already PWA-ready. After publishing over HTTPS:

1. Open the URL on Android and choose **Add to Home screen** for an app-like install.
2. For a real APK, use [Bubblewrap](https://github.com/GoogleChromeLabs/bubblewrap) with the live manifest:
   ```bash
   npx @bubblewrap/cli init --manifest https://your-host.example/manifest.webmanifest
   npx @bubblewrap/cli build
   ```
   Or wrap it with a Capacitor shell and set `webDir` to this folder.
3. Keep `start_url` and `scope` relative so the app works from any subpath (including the OMGithub preview URL).

## Notes & assumptions

- Designed portrait-first for phones, with responsive layouts for tablets, desktop, and landscape.
- All artwork is drawn procedurally on a Canvas 2D surface; all audio is synthesized at runtime, so there are no asset downloads to break offline play.
- The win goal is measured by **total earned**, so spending coins on upgrades never reduces progress.

---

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
