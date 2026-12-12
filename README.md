# ♠ CHAAL — Call Break Scorekeeper

A clean, offline Android scorekeeper for four friends playing physical Call Break.

## Features

- Four-player game setup with remembered player names.
- Custom 1–100 rounds, quick presets.
- Enter each player's **call (chaal)** before the round and **hands won** afterward.
- Calls and results automatically saved locally, including an unfinished round.
- Validates that exactly **13 hands** were won in each completed round.
- Automatic scoring: completed call earns the call + 0.1 per extra hand; missed call costs the negative call.
- Live leaderboard, full game history and winner/tie results.
- Edit past rounds, undo last round, replay a completed game.
- Offline by default, no login, no advertisements, no server.

## Development

Requires Node.js **24** and pnpm **10.34.2**.

```sh
nvm use
pnpm install --frozen-lockfile
pnpm dev
pnpm lint
pnpm build
```

## Download the Android APK

On GitHub, open **Actions → Build CHAAL Android APK → latest successful run → Artifacts → CHAAL-Android-APK**. Download and unzip it, then transfer `app-debug.apk` to your Android phone and install it. Depending on the phone, you'll need to allow APK installation from your browser or file manager.

The GitHub Actions workflow also supports manual **Run workflow**. It generates the Android project from Capacitor 9 on the runner, then builds a **debug APK**. This is installable for personal use and testing; it is **not** a Play Store-ready signed release.

To build locally with an Android SDK installed:

```sh
pnpm build
pnpm exec cap add android # first time only
pnpm exec cap sync android
cd android && ./gradlew assembleDebug
```

### Rules

The default scorekeeper uses four players and a 52-card deck with 13 hands per round. Calls are integers from 1 to 13. When hands won are fewer than the call, score = `-call`; otherwise score = `call + (handsWon - call) / 10`. Some groups use house rules; adjust the scoring engine if yours differ.

### Data privacy

Scores are stored on **this device** using `@capacitor/preferences` (native preferences on Android, local storage in the browser). Uninstalling the application or clearing app storage may delete saved games. There is no cloud backup or sync.
