# Leave it to Fate

> **Stop overthinking. Let chance decide.**
>
> A tactile, multi-mode random decision maker designed to settle everyday dilemmas, pick winners, roll dice, flip coins, and organize teams in seconds.

---

## Repository Structure

```text
├── web/                            # React + TypeScript + Tailwind CSS (Vite) web app
│   ├── src/
│   │   ├── components/             # 6 interactive randomizers, confetti, modal, drawers
│   │   ├── logic/                  # Pure deterministic randomizer, storage, history, audio
│   │   └── logic/__tests__/        # Unit tests with 100% coverage
│   └── package.json
├── android/                        # Native Android Studio project (Kotlin + Jetpack Compose + Material 3)
│   ├── app/src/main/java/com/leaveittofate/app/
│   │   ├── audio/                  # SoundPool manager + procedural WAV assets
│   │   ├── data/                   # Jetpack DataStore persistence + JSON codec
│   │   ├── logic/                  # Pure Kotlin RandomizerEngine
│   │   ├── model/                  # Shared state & mode models
│   │   └── ui/                     # Material 3 screens, bottom sheets, confetti, ViewModel
│   ├── app/src/test/               # JUnit 4 unit tests
│   └── build.gradle.kts
└── .github/workflows/build-apk.yml # Automated Android APK + Web CI workflow
```

---

## Features (Web & Android)

- **Main Arena Hub & Mini Wheel Loader**: Landing hub with 6 clickable, animated tool cards and a compact spinning-wheel loading screen when entering any separated decision tool.
- **Six Separated Randomizer Tools**:
  1. **Spin the Wheel**: Equal colored slices from the wheel's options list, fixed top pointer, pre-selected winner, `targetAngle + 5 * 360°` animation over 4 seconds with an `ease-out` curve, winner announcement, and confetti.
  2. **Hat Draw**: Shaking top hat with decelerating cycle before drawing the winning paper slip upward.
  3. **Coin Flip**: 3D Y-axis `1800°` flip with scale bounce featuring a 2018 NGC Philippine 1-Piso coin (Heads: José Rizal · `1 PISO` / Tails: Bangko Sentral ng Pilipinas · `WALING-WALING`).
  4. **Dice & Number Roller**: Toggle between 1–6 visual pip dice (1–4 dice) and a custom `Min`/`Max` integer generator with fast number cycling.
  5. **Face-Down Card Flip**: Shuffled deck of identical face-down cards with 180° 3D flip reveal, single-pick or multi-flip modes, **Reveal All**, and **Reshuffle**.
  6. **Team & Order Shuffler**: ~2.5s animated Fisher-Yates shuffle toggling between numbered **Random Order** and **Split into Teams** (2 to 6 evenly balanced teams).
- **Per-Tool Options, File Upload & Presets**: Each list tool saves its own independent options (`localStorage` on Web, `DataStore` on Android) with `.txt`/`.csv` upload, bulk paste import, **Elimination Mode**, and built-in presets (*Lunch Ideas*, *Yes / No*, *1–6 Dice*, *Movie Night*).
- **History Log**: Timestamped log of past outcomes with one-tap clear.
- **Sensory Feedback & Theme**: Web Audio API / `SoundPool` + native `HapticFeedback` with mute toggle and cool Dark/Light gaming themes.

---

## Running the Web App Locally

```bash
cd web
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

### Web Scripts (run inside `/web` or from repository root)

```bash
npm run build          # Production Vite build
npm run lint           # TypeScript strict type check
npm run test           # Run unit tests
npm run test:coverage  # Run unit tests with coverage report
```

---

## Opening & Building the Android App

1. Open Android Studio (Ladybug or newer recommended) and choose **Open** → select the `/android` folder.
2. Wait for Gradle sync to finish (requires **JDK 17** and **Android SDK 35**).
3. Select an emulator or connected Android device and click **Run**, or build from the terminal:

```bash
cd android
./gradlew testDebugUnitTest
./gradlew assembleDebug
```

The compiled APK is output to:

```text
android/app/build/outputs/apk/debug/app-debug.apk
```

---

## Automated Android APK Builds via GitHub Actions

Every push to `main` (or manual trigger via **Actions → Build Android APK & Verify Web → Run workflow**) automatically:

1. Sets up **JDK 17**, **Android SDK**, and **Gradle 8.7**.
2. Runs `./gradlew testDebugUnitTest` and `./gradlew assembleDebug` inside `/android`.
3. Uploads `app-debug.apk` as a downloadable artifact named **`leave-it-to-fate-debug-apk`**.
4. When pushing a version tag (e.g., `git tag v1.0.0 && git push origin v1.0.0`), attaches `app-debug.apk` directly to the GitHub Release.

To download your APK:
1. Open your repository on GitHub and go to the **Actions** tab.
2. Click the latest **Build Android APK & Verify Web** workflow run.
3. Scroll to **Artifacts** and download **`leave-it-to-fate-debug-apk`**.
