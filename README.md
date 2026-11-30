<div align="center">
  <img src="assets/icon.png" alt="WORD" width="112" />
  <h1>WORD 言</h1>
  <p><strong>A quiet, accountless reader for novels and fanfiction.</strong></p>
</div>

WORD is an Android-first reading app built with Expo and React Native. It pairs a warm, book-like interface with a catalog and reader that stay out of the way: no feed, no account, no gamification.

## Download

The current build is **0.1.0**, available from the [latest release](https://github.com/comicsplug-cmd/word-reader/releases/latest).

- APK: `WORD-0.1.0-universal.apk`
- Android 7.0+ (`minSdk 24`)
- ABIs: `arm64-v8a`, `armeabi-v7a`, `x86_64`
- Debug-signed for sideloading — not Play Store ready

If Play Protect warns about an unrecognised app, choose **Install anyway**.

## What is in 0.1.0

- **Home** — welcome, hero pick, trending, new arrivals, completed, freshly updated, history-based recommendations, and one dedicated newly-updated fanfiction shelf.
- **Explore** — novels vs fanfiction, genre browsing, a separate filter layer (chapters, status, rating), and sorting.
- **Search** — searches the bundled catalog.
- **Library and Profile** — shelves, progress, reading streaks and stats, with no account.
- **Reader** — 12–48 pt text, full colour wheel, line-height and spacing controls, and six bundled fonts: EB Garamond, Literata, Gelasio, Source Serif 4, Atkinson Hyperlegible, and Fraunces for display.
- **Book pages** — synopsis over an ambient blurred cover, metadata, chapter list, and source attribution.
- **Markdown vault** — choose a folder through Android's Storage Access Framework and write one `.md` file per chapter.
- **Sources screen** — fetches and caches the LNReader plugin manifest, with language filtering and installable-source counts.
- **Catalog** — 320 novels seeded from MangaUpdates metadata, plus two complete public-domain books (*The Time Machine* and *Frankenstein*) from Standard Ebooks.

### Not wired yet

The live LNReader plugin runtime, source reachability sweep, captcha attention queue, taxonomy crosswalk, metadata reconciliation, deterministic chapter cleanup, cross-source chapter stitching, AO3/Asianfanfics catalogs, and weekly plugin updates are the next milestones. Until then, only the two bundled classics are fully readable.

## Install

1. Download the APK from Releases.
2. Open it on the phone and allow installs from that app.
3. If prompted by Play Protect, tap **More details → Install anyway**.

## Development

Requirements: Node 22+, JDK 21, Android SDK 37 / build-tools 37.0.0, NDK `27.1.12297006`, CMake `3.22.1`.

```bash
npm ci
npx expo prebuild --platform android
cd android
./gradlew :app:assembleRelease \
  -PreactNativeArchitectures=arm64-v8a,armeabi-v7a,x86_64
```

The supported build path is the GitHub Actions workflow in `.github/workflows/android.yml`, which produces a universal APK artifact. Windows local builds can hit Ninja path limits on the generated Reanimated codegen sources; Linux CI avoids that.

### Project layout

```
app/                  Expo Router screens
src/components/       shared UI
src/data/             catalog, genres, bundled classics
src/reader/           fonts and reader themes
src/services/         LNReader manifest, SAF vault writer
src/store/            library, progress and settings state
scripts/              catalog, classic and icon build scripts
.github/workflows/    Android release build
```

## Data and attribution

- Novel metadata: [MangaUpdates](https://www.mangaupdates.com/)
- Classic texts: [Standard Ebooks](https://standardebooks.org/) (public domain)
- Plugin catalog: [LNReader plugins](https://github.com/LNReader/lnreader-plugins) (MIT)
- Fanfiction sources planned for v1: Archive of Our Own and Asianfanfics

Covers, chapter text, and source metadata remain the property of their respective authors and sites. WORD stores reading state locally and does not host or redistribute copyrighted chapters.

## License

MIT. See [LICENSE](LICENSE) and [NOTICE](NOTICE).
