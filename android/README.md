# Android shell for Happy Farm: Ultimate Farmer

This is a minimal, dependency-free Android app that runs the offline HTML5 game inside a fullscreen landscape `WebView`. It does not use AndroidX, Cordova, Capacitor or any third-party SDK.

## Requirements

- JDK 17 or newer
- Android SDK with Platform 36 and Build-Tools 36 (set `ANDROID_HOME` or `ANDROID_SDK_ROOT`, or add `sdk.dir` in `local.properties`)
- The included Gradle wrapper (`./gradlew`, Gradle 9.9.4) and Android Gradle Plugin 9.5.3

## Build

```bash
cd android
./gradlew assembleDebug
# -> app/build/outputs/apk/debug/app-debug.apk  (debug-signed, installable directly)
```

For a release build, either run `./gradlew assembleRelease` to produce an unsigned APK, or configure signing first:

1. Create an upload keystore (keep it outside version control):

   ```bash
   keytool -genkeypair -v -keystore ~/happyfarm-upload.jks -alias happyfarm \
     -keyalg RSA -keysize 2048 -validity 10000
   ```

2. Create `android/keystore.properties` (git-ignored):

   ```properties
   storeFile=/absolute/path/to/happyfarm-upload.jks
   storePassword=...
   keyAlias=happyfarm
   keyPassword=...
   ```

3. Build:

   ```bash
   ./gradlew assembleRelease
   # -> app/build/outputs/apk/release/app-release.apk
   ```

Optional AAB for Play Store: `./gradlew bundleRelease`.

## How the wrapper works

- `app/build.gradle.kts` registers a `syncWebAssets` task that copies the game root files (`index.html`, `manifest.webmanifest`, `css/`, `js/`, `assets/`) into `app/src/main/assets/www` before `preBuild`. Rebuilding always packages the current game source.
- `MainActivity` loads `file:///android_asset/www/index.html` and blocks navigation to any non-local URL.
- WebView settings enable JavaScript, DOM storage and file access, hide zoom controls, keep the screen on and run hardware-accelerated.
- The activity is locked to `sensorLandscape`, draws edge-to-edge, and hides the status and navigation bars (sticky immersive mode).
- `onPause` calls `HF.App.handleBackground()` (pauses an active level and saves); `onBackPressed` calls `HF.App.handleBack()` (closes overlays, returns from the map, or toggles pause) before falling back to exiting the app.
- Fonts are embedded in `css/fonts.css` as WOFF2 data URIs, so they load reliably from `file://` and `localStorage` works in the WebView.
- The manifest declares only the `VIBRATE` permission, so the app is fully offline.

## Outputs produced during validation

- `app/build/outputs/apk/debug/app-debug.apk` — debug-signed candidate
- `app/build/outputs/apk/release/app-release.apk` — signed release candidate (when `keystore.properties` is configured)
- `store/icon-512.png` — 512×512 store-listing icon rendered from `assets/icon.svg`
