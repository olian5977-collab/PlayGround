# Happy Farm: Ultimate Farmer

A cheerful, original 2D farm-management game for the browser and Android. Grow crops, feed animals, run factories, trap thieving bears, load the delivery truck and sell your goods across a 60-level campaign.

Everything is self-contained and offline: original HTML5 Canvas artwork, Web Audio sound effects, English/Spanish localization, embedded fonts and local saves — no network requests, no third-party runtime libraries.

## Play

Open `index.html` through any static web server, for example:

```bash
python3 -m http.server 8099
# http://127.0.0.1:8099/index.html
```

It can also be opened directly via `file://`, and is packaged as an offline Android app in `android/`.

### Controls

- **Tap / click** a crop plot to plant, water and harvest.
- **Tap / click** animals, factories, the well, barn, truck pad and bear cage in the scene, or use the bottom dock.
- **Tap / click** a bear to trap it before it carries off an animal.
- **Escape / Android Back** closes an open panel, resumes from pause, or opens the pause menu during a level.
- The dock provides Shop, Barn, Truck, Water All, Feed All and Cages controls at all times.

### Game systems

- **60 handcrafted levels** across 6 worlds (Green Farm, Animal Valley, Dairy Land, Wool Kingdom, Factory Land, Grand Farm), each with 3 star ratings, par times and coin rewards.
- **Crops**: grass and wheat plots; watering and sprinklers speed growth.
- **Animals**: chickens, ducks, rabbits, pigs, cows, goats and sheep; feed, upgrade, sell and collect products from the ground.
- **Factories**: flour mill, bakery, cheese factory, textile factory and packaging factory with recipes, queues, output storage and upgrades.
- **Bears & cages**: bears spawn during levels, chase animals and can be trapped, rescued and sold from cages.
- **Truck & market**: manual loading, auto-load best goods, cargo/travel/load upgrades, market price bonus and delivery objectives.
- **Shop & upgrades**: animals, buildings, farm perks, truck upgrades, storage and cages; locked items unlock as the campaign progresses.
- **Campaign map & briefing**: world switching, star totals, lock rules and mission details.
- **Saves & settings**: automatic saving with a backup slot and self-healing sanitization, corrupt-save recovery, memory fallback, music/SFX sliders, language (English/Español), quality presets, haptics and progress reset.

## Run tests

JavaScript syntax can be checked quickly:

```bash
for f in js/**/*.js js/*.js; do node --check "$f"; done
```

Browser QA was performed with Playwright/Chromium against the local server, covering the level 1 loop, higher-level systems (shop, factory, animals, truck, bears, pause/settings/language/persistence), all 60 levels, responsive touch layouts, save recovery/sanitization and Android lifecycle hooks.

## Android app

The `android/` folder contains a native fullscreen landscape WebView shell that packages the game as a fully offline APK.

```bash
cd android
./gradlew assembleDebug      # debug APK: app/build/outputs/apk/debug/app-debug.apk
./gradlew assembleRelease    # release APK (signed if keystore.properties is present)
```

- Package: `com.happyfarm.ultimate`
- Min SDK 24 (Android 7.0), target/compile SDK 36
- Internet permission is **not** requested; only `VIBRATE` (for haptics) is declared.
- The `syncWebAssets` Gradle task copies `index.html`, `manifest.webmanifest`, `css/`, `js/` and `assets/` into `android/app/src/main/assets/www` before every build, so the APK never drifts from the web game.
- Android Back and backgrounding are bridged to `HF.App.handleBack()` / `HF.App.handleBackground()` so panels close, gameplay pauses and progress saves.

See [`android/README.md`](android/README.md) for signing and packaging details.

## Project layout

| Path | Purpose |
| --- | --- |
| `index.html` | App shell, HUD, screens and script load order |
| `css/style.css`, `css/fonts.css` | Responsive landscape UI and embedded WOFF2 fonts |
| `js/main.js` | Application controller, input routing, saves, level flow, Android hooks |
| `js/game/` | Simulation, canvas scene, layout, objectives and original procedural artwork |
| `js/ui/` | Menus, campaign map, briefings, HUD/panels, modals |
| `js/core/` | State, save/backup, inventory, i18n, audio, utilities |
| `js/data/` | Catalog of products/animals/buildings/recipes/upgrades and 60-level campaign |
| `assets/` | Source fonts and app icon |
| `android/` | Native Android WebView project, Gradle wrapper and generated store icon |

## License / credits

Original game design, code and procedural artwork created for this project. Bundled fonts: Fredoka and Nunito (SIL Open Font License).

---

<!-- omgithub:readme:start -->
## 🚀 Build, play, and remix with OMGithub

**Created using [OMGithub.com](https://go.ondev.store/).**

[![OMGithub](https://img.shields.io/badge/OMGithub-Open%20project-orange?style=for-the-badge)](https://go.ondev.store/olian5977-collab/PlayGround)
[![GitHub](https://img.shields.io/badge/GitHub-Source-181717?logo=github&logoColor=white&style=for-the-badge)](https://github.com/olian5977-collab/PlayGround)

- 🎮 [Open the project](https://go.ondev.store/olian5977-collab/PlayGround).
- ✨ [Remix this project](https://go.ondev.store/olian5977-collab/PlayGround?remix=1).
- 💻 [Explore the source](https://github.com/olian5977-collab/PlayGround).
- 🛠️ [Check build runs](https://github.com/olian5977-collab/PlayGround/actions).
- 🐛 [Report an issue](https://github.com/olian5977-collab/PlayGround/issues).
- 👤 [Explore the creator's projects](https://go.ondev.store/olian5977-collab).
- 🌍 [Create with OMGithub](https://go.ondev.store/).
<!-- omgithub:readme:end -->
