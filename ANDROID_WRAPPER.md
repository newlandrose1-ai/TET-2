# TET-2 Android wrapper

TET-2 is a Next.js canvas game. The Android target is a Capacitor shell that loads the existing hosted Next runtime in Android WebView. This keeps the verified game engine and `/api/stats` server route intact instead of creating an inaccurate offline export.

## Important boundary

The current Next app cannot be exported as a self-contained static bundle because `/api/stats` is a dynamic server route. The Android shell therefore requires an explicit reachable URL. No production URL is invented in the repository.

The fallback asset at `android/web/index.html` is only a configuration warning. It is not a replacement game build.

## Configure and sync

Set a development or staging URL, then sync the native project:

```bash
export TET2_ANDROID_URL=https://your-approved-tet2-host.example
npm run android:sync
```

For a local Android emulator, a host machine's Next server is commonly reachable at `http://10.0.2.2:3000`:

```bash
npm run dev -- --hostname 0.0.0.0 &
TET2_ANDROID_URL=http://10.0.2.2:3000 npm run android:sync
```

Cleartext HTTP is enabled only when the configured URL starts with `http://`. Use HTTPS for staging or release.

## Build and open

Open the generated project in Android Studio:

```bash
npm run android:open
```

Or build from a machine with Android Studio, the Android SDK, and the required JDK configured:

```bash
cd android
./gradlew assembleDebug
```

The current Manus sandbox has a Java runtime and the Gradle wrapper can download Gradle, but the available Java installation does not provide the `javac` compiler toolchain. Android SDK tools and `adb` are also unavailable. The native project was generated and synced, but an APK was not claimed or produced here.

## Project files

- `capacitor.config.ts` defines the app ID, name, web directory, and environment-provided server URL.
- `android/` is the generated Capacitor Android project.
- `android/web/index.html` is the safe fallback asset used when no server URL is configured.
- `package.json` provides `android:sync` and `android:open` commands.

## Release gates

Before distributing an APK, the Director must approve the hosting URL, Android application identity, signing configuration, privacy treatment, and release QA. Do not commit keystores, passwords, API keys, or generated signing credentials. Run the existing browser QA checklist and record Android-specific input, audio, viewport, lifecycle, and performance results separately.

## Verification status

- Capacitor dependencies are pinned to the Node-compatible 8.6.3 line.
- Capacitor Android project generation completed.
- Capacitor asset sync completed with the fallback web asset.
- Existing TET-2 automated validation remains the source-of-truth baseline.
- APK compilation and device testing remain open because the current environment lacks Android SDK tooling and no production URL was supplied.
