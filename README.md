<p align="center"><img src="docs/icon.png" width="96" alt="Namaz Takip app icon"></p>
<h1 align="center">Namaz Takip</h1>
<p align="center">An offline Android app for tracking the five daily prayers and missed (kaza) prayers.</p>
<p align="center"><a href="../../releases/latest"><b>Download the APK</b></a></p>

<p align="center"><a href="docs/demo.mp4"><img src="docs/demo.gif" width="280" alt="App walkthrough: marking prayers, the calendar, the weekly grid, charts and makeup prayers"></a></p>
<p align="center"><a href="docs/demo.mp4">Watch the video (MP4)</a></p>

The calendar covers 1 December 2026 to 31 December 2027. The interface is in Turkish.

## Features

- **Day (Gün):** mark each of the five obligatory prayers as prayed or missed. Future days are locked.
- **Calendar (Takvim):** see how many prayers you prayed each day, or how many you still owe.
- **Charts (Grafik):**
  - a weekly grid of 7 days by 5 prayers, green for prayed and red for missed; tap a square to change it
  - daily, monthly and per-prayer charts
- **Makeup prayers (Kaza):** track what you owe for each prayer, add debt from earlier years, and log makeup prayers with undo.
- **Offline:** the release build does not request internet permission. Records stay on the phone.

The app does not show prayer times. Days you leave unmarked are not counted as missed.

## Screenshots

| Day | Calendar | Weekly grid | Monthly chart | Makeup prayers |
|---|---|---|---|---|
| ![Day screen](docs/day.png) | ![Calendar screen](docs/calendar.png) | ![Weekly grid](docs/week.png) | ![Monthly chart](docs/month.png) | ![Makeup prayers screen](docs/makeup.png) |

The screenshots and video use sample data.

## Install

1. Download the APK from the [latest release](../../releases/latest). It needs Android 7.0 or later on an ARM phone.
2. Open it and allow installation from this source if Android asks.

Install new versions over the old one to keep your records. Uninstalling the app deletes them, and there is no cloud backup.

The APK is signed. You can check the certificate with `apksigner verify --print-certs`:

```
SHA-256: e2d9cd7644bd198feeb788f193a56add801190e5394fdad11f938492240f9e44
```

## Development

Built with React Native 0.89 and TypeScript. You need Node.js 22.11 or later, JDK 17 and the Android SDK.

```sh
npm install
npm test
npm start            # Metro, in one terminal
npm run android      # debug build, in another
```

Build a release APK:

```sh
cd android
./gradlew assembleRelease
```

The signing key is not in this repository. Without `android/keystore.properties` and `android/app/release.keystore`, the release build falls back to the debug key, and Android will not install it over the published app.

| Path | Contents |
|---|---|
| `App.tsx` | Screens and navigation |
| `src/namaz.ts` | Calendar, records and makeup-prayer logic |
| `src/HaftaTablosu.tsx` | Weekly grid |
| `src/Grafik.tsx` | Charts |
| `src/depo.ts` | On-device storage |
| `__tests__/` | Unit tests |

The app uses the Plus Jakarta Sans font under the [SIL Open Font License](android/app/src/main/assets/fonts/OFL.txt).

---

<p align="center">
  Made by<br>
  <a href="https://lagari.tr">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="docs/lagari-light.png">
      <img src="docs/lagari-dark.png" width="220" alt="Lagari Design Studio">
    </picture>
  </a>
</p>
