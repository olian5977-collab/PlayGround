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

## Farm Frenzy 2 — Sunny Acres

A complete, browser-based time-management farm game. Raise chickens, cows, and sheep; pump water; grow feed; craft cakes, cheese, and yarn; then sell your goods before the day ends.

### Play

Open `index.html` through any static web server, or run:

```bash
python3 -m http.server 3002
```

Then visit <http://localhost:3002>. The game has no build step and no external assets — the art, music, and sound effects are generated in the browser.

### Controls

- **Tap / click:** the well, soil patches, animals, kitchen, and market truck.
- **Toolbar:** Shop, Market, Kitchen, How to, Pause, and Sound.
- **Keyboard:** `M` market, `S` shop, `K` kitchen, `H` help, `Space`/`P` pause, `Esc` close a panel.
- Opening a shop, market, or kitchen panel pauses the farm clock.

### Content

- Four story days with escalating orders, market prices, bears, upgrades, and a three-star rating.
- **Dream Farm** free-play mode unlocks after finishing all four days.
- Progress, stars, sound preference, and unlocked mode are saved in `localStorage`.
- Responsive phone, tablet, and desktop layouts with touch-friendly hit areas and safe-area support.

### Assumptions

- The game runs entirely on the client; there is no backend or account system.
- Level stars reward finishing with at least 30% of the clock remaining and losing no animals.
- Sound starts only after a user gesture, as required by mobile browsers.

