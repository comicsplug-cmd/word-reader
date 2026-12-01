<div align="center">
  <img src="assets/icon.png" alt="WORD" width="112" />
  <h1>WORD 言</h1>
  <p><strong>A quiet, accountless reader for novels and fanfiction.</strong></p>
</div>

WORD is an Android-first reading app built with Expo and React Native. It pairs a warm, book-like interface with a catalog and reader that stay out of the way: no feed, no account, no gamification.

## Download

The current build is **0.2.0**, available from the [latest release](https://github.com/comicsplug-cmd/word-reader/releases/latest).

- APK: `WORD-0.2.0-universal.apk`
- Android 7.0+ (`minSdk 24`)
- ABIs: `arm64-v8a`, `armeabi-v7a`, `x86_64`
- Signed with the WORD release key (`CN=WORD Reader`), so updates install over each other

If Play Protect warns about an unrecognised app, choose **Install anyway**.

## What is in 0.2.0

- **Live sources** — the WORD source pack (12 curated sources) is fetched from GitHub, hash-verified, and run in a JavaScript sandbox. Search a source, open a book, list chapters, and read a chapter in the normal reader. StorySeedling, Novel Bin, and Wuxia World are verified end to end; gated sites (AO3, Royal Road, Scribble Hub, Asianfanfics, Inkitt, NovelFire, AllNovel, Novel Ping) explain how to unlock them.
- **Dark mode** — the whole app follows your phone's light/dark setting, with a full warm-dark palette rather than a dimmed light theme. Pin it in **You → Appearance** (`Auto` / `Light` / `Dark`). The reader follows the same rule: a dark app opens chapters on Midnight, not a bright page.
- **Sane Android back** — the hardware/gesture back button returns to the previous screen everywhere and only leaves the app from the home tab. In the reader it closes the settings sheet first.
- **Home** — welcome, hero pick, trending, new arrivals, completed, freshly updated, history-based recommendations, and one dedicated newly-updated fanfiction shelf.
- **Explore** — novels vs fanfiction, genre browsing, a separate filter layer (chapters, status, rating), and sorting.
- **Search** — searches the bundled catalog.
- **Library and Profile** — shelves, progress, reading streaks and stats, with no account.
- **Reader** — 12–48 pt text, full colour wheel, line-height and spacing controls, and six bundled fonts: EB Garamond, Literata, Gelasio, Source Serif 4, Atkinson Hyperlegible, and Fraunces for display.
- **Book pages** — synopsis over an ambient blurred cover, metadata, chapter list, and source attribution.
- **Markdown vault** — choose a folder through Android's Storage Access Framework and write one `.md` file per chapter.
- **Catalog** — 320 novels seeded from MangaUpdates metadata, plus two complete public-domain books (*The Time Machine* and *Frankenstein*) from Standard Ebooks.

### Not wired yet

Gated-source verification needs `react-native-webview` (not installed, so those sources show a hint instead of a cookie capture). A live source result cannot yet be paired with a catalog book in the home/library flow — the Source Lab is the entry point. Chapter stitching across sources and the captcha queue are still ahead.

## Install

1. Download the APK from Releases.
2. Open it on the phone and allow installs from that app.
3. If prompted by Play Protect, tap **More details → Install anyway**.

## Versioning

WORD follows [Semantic Versioning](https://semver.org/spec/v2.0.0.html) and
[Keep a Changelog](https://keepachangelog.com/). Every released version is a
commit on `master` tagged `vX.Y.Z`, and the tag always matches
`expo.version` in `app.json`.

```bash
npm run version:bump 0.3.0   # updates app.json, package.json and CHANGELOG.md
npm run version:check        # what CI runs before every build
```

`android.versionCode` increases by one on every release even when the version
name stays put, so Android always accepts the upgrade. The full history lives in
[CHANGELOG.md](CHANGELOG.md).

## Development

Requirements: Node 22+, JDK 21, Android SDK 36+ / build-tools 36+, NDK `27.1.12297006`, CMake `3.22.1`.

```bash
npm ci
npx expo prebuild --platform android --no-install
node scripts/patch-android-signing.mjs
cd android
./gradlew :app:assembleRelease -PreactNativeArchitectures=arm64-v8a
```

Signing credentials come from the environment (`WORD_KEYSTORE_PATH`, `WORD_KEYSTORE_PASSWORD`, `WORD_KEY_ALIAS`, `WORD_KEY_PASSWORD`). Without them the release build stays debug-signed, which is what CI does when the secrets are absent.

The supported build path is the GitHub Actions workflow in `.github/workflows/android.yml`, which produces a universal APK artifact and verifies its signature. On Windows, build one ABI at a time and keep Gradle's heap small — the generated Reanimated/RN C++ hits both Ninja path limits and memory limits on a long workspace path.

### Project layout

```
app/                  Expo Router screens
src/components/       shared UI
src/data/             catalog, genres, bundled classics
src/hooks/            Android back guard
src/reader/           fonts and reader themes
src/services/         source pack, plugin runtime, SAF vault writer
src/store/            library, progress and settings state
src/theme/            light + dark palettes, theme provider
scripts/              catalog, classic, icon and signing scripts
.github/workflows/    Android release build
```

## Data and attribution

- Novel metadata: [MangaUpdates](https://www.mangaupdates.com/)
- Classic texts: [Standard Ebooks](https://standardebooks.org/) (public domain)
- Plugin catalog: [LNReader plugins](https://github.com/LNReader/lnreader-plugins) (MIT)
- Source pack and toolchain: [word-plugins](https://github.com/comicsplug-cmd/word-plugins)

Covers, chapter text, and source metadata remain the property of their respective authors and sites. WORD stores reading state locally and does not host or redistribute copyrighted chapters.

## License

MIT. See [LICENSE](LICENSE) and [NOTICE](NOTICE).
