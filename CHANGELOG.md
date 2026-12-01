# Changelog

All notable changes to WORD are recorded here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and the project follows [Semantic Versioning](https://semver.org/spec/v2.0.0.html):

- **MAJOR** — a change that breaks the reader's saved state, the vault layout, or
  the source-pack contract.
- **MINOR** — a new capability that an existing install can adopt without losing
  anything.
- **PATCH** — a fix that changes no interface.

Every released version is tagged `vX.Y.Z` on `master`, and the tag matches
`expo.version` in `app.json`. `expo.android.versionCode` increases by one on
every build that leaves the house, even when the version name does not change.

## [Unreleased]

## [0.2.0] - 2026-12-01

### Added

- Live sources: the WORD source pack (12 curated sources) loads from GitHub,
  verifies every bundle with SHA-256, and runs it in a CommonJS sandbox. Search a
  source, open a book, list chapters, and read a chapter in the normal reader.
- System-aware dark mode: a full warm-dark palette, `Auto` / `Light` / `Dark` in
  **You → Appearance**, a dark splash variant, and a native window background
  that follows the palette.
- The reader follows the app scheme until a page colour is chosen (`themeAuto`).
- `useBackGuard`, so a screen can claim the Android back button before the
  navigator leaves it.
- Release signing: `scripts/patch-android-signing.mjs` plus a real keystore, and
  a CI path that signs from secrets and verifies the result.

### Changed

- Android back is deterministic: predictive back is disabled, tabs keep history,
  and back only leaves the app from the home tab.
- The reader's settings sheet closes on back instead of the chapter.
- `versionCode` 3, `versionName` 0.2.0.

### Fixed

- Dark-mode contrast on inverted chrome: primary pills, the tab bar, dark hero
  gradients, and cream CTAs inside dark cards.
- Keyboard covers the search field no longer (`softwareKeyboardLayoutMode`).
- Stray compiled `.js` files no longer sit next to their `.ts` sources.

### Security

- `allowBackup=false`: reading history and progress stay on the device.
- The APK is signed with the WORD release key rather than the Android debug key.

## [0.1.1] - 2026-11-30

Never released as an APK; folded into 0.2.0.

### Added

- Source pack manifest loading, 24h cache, and last-known-good fallback.
- The plugin runtime shims (`cheerio/slim`, `dayjs`, `@libs/*`), including the
  `__esModule` unwrap that bundles depend on.

### Fixed

- Novel Bin chapter parsing after the upstream `chapter.index` → `tocIndex` rename.

## [0.1.0] - 2026-11-29

First sideloadable build.

### Added

- Home, Explore, Search, Library and Profile.
- The reader: six fonts, colour wheel, line-height and spacing controls.
- Book pages with synopsis, metadata and chapter lists.
- Markdown vault export through the Storage Access Framework.
- A 320-book catalog from MangaUpdates metadata, plus *The Time Machine* and
  *Frankenstein* from Standard Ebooks.

[Unreleased]: https://github.com/comicsplug-cmd/word-reader/compare/v0.2.0...HEAD
[0.2.0]: https://github.com/comicsplug-cmd/word-reader/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/comicsplug-cmd/word-reader/releases/tag/v0.1.0
