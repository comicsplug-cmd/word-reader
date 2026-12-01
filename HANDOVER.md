# WORD App — Handover

> Keep this file current. It is the first thing a new session should read.
> Last updated: 2026-12-01

## What this repository is

**WORD** — an Android-first novel and fanfiction reader built with Expo SDK 58
(React Native 0.88, React 19.3, Expo Router). This repo is the app. The source
pack and toolchain live in the separate public repo
`comicsplug-cmd/word-plugins`.

- App repo: `https://github.com/comicsplug-cmd/word-reader` (public, `master`).
- v0.1.0 APK: `releases/tag/v0.1.0` (commit `735affb`).
- v0.2.0 is the current build: live sources, dark mode, deterministic Android
  back, release signing (`versionCode` 3).
- v0.2.0 APK (built by CI run `46597176725`, commit `cbc80e6`):
  `C:\Users\heycl\Downloads\The Reader\WORD-0.2.0-universal.apk`
  - 96 487 008 bytes, universal (`arm64-v8a`, `armeabi-v7a`, `x86_64`)
  - SHA-256 `09ab43c891084165a42d720c1b9109de857f083199e80ace470d02291a816948`
  - Signed v2, `CN=WORD Reader`, certificate SHA-256
    `422ee0fd7a6a5bc5a7d6881c45aa590742d7272f86837aacaedb90d2f107485e`
  - v0.1.x was debug-signed, so moving to 0.2.0 needs one uninstall first.
- Source pack: `https://raw.githubusercontent.com/comicsplug-cmd/word-plugins/main/dist`

## Architecture rules (do not drift)

- Keep the existing WORD UI. Do **not** port LNReader screens, navigation,
  database, styling or reader.
- Source bundles are LNReader-compatible **JavaScript**. Hermes cannot run Rust
  or WASM, so there is no Rust in the APK. Rust lives in `word-plugins` and owns
  the toolchain only (probe, taxonomy, manifest, hashes, domain monitoring).
- Plugins report **raw labels**. The app maps them through the pack's per-source
  crosswalk into exactly one anchor genre plus tags. `fanfiction` routes a work
  to the Fanfiction space.
- Captcha/Cloudflare-gated sources are not broken. They ship with
  `needsVerification: true` and a hint. Verification happens in a WebView
  (dependency not added yet).
- The manifest is the update channel: source URL/domain/bundle updates must not
  require an APK release.

## Current state (v0.2.0)

Live source reading landed in v0.1.1. The app now:

- Loads the WORD pack manifest (schema 2), caches it for 24h in AsyncStorage, and
  keeps the last good copy when GitHub is unreachable.
- Verifies every downloaded bundle with SHA-256 before evaluating it.
- Runs the pack bundles in a CommonJS `new Function` sandbox with shims.
- Searches a source, opens a book, lists chapters, and reads a chapter in the
  existing reader typography/theme, with a Markdown save to the vault.
- Classifies raw source labels through the pack taxonomy + crosswalk into one
  anchor, tags, and `novel` / `fanfiction` space.

### v0.2.0 additions

**System-aware appearance.** `src/theme/palettes.ts` holds a complete light and
dark palette over one key set; `src/theme/ThemeProvider.tsx` resolves the scheme
from `Appearance` (or a manual override) and exposes `useTheme()`,
`useScheme()`, `useAppearance()` and `useWordStyles(makeStyles)`.

- `useColorScheme()` drives the default. `app.json` sets
  `userInterfaceStyle: "automatic"` and `expo-system-ui` is installed, so the
  Android window and status bar follow the phone.
- Every screen and component builds its stylesheet through
  `useWordStyles(makeStyles)`; `makeStyles` stays at module scope so the memo is
  stable. Do not reintroduce a module-level `StyleSheet.create` that reads
  `palette`.
- Three tokens are deliberately scheme-independent because they describe
  inverted chrome: `night`/`cream` (always-dark hero cards and the light type on
  them), `inverseSurface`/`onInverseSurface` (the primary pill — dark pill with
  light type in light mode, light pill with dark type in dark mode), and
  `inkOnCream` (type on a cream CTA inside a dark card).
- The reader follows the app scheme until the reader picks a page colour
  themselves (`themeAuto` in `useSettings`). Dark app + untouched reader =
  Midnight, not a bright Paper page.
- Appearance can be pinned in **You → Appearance** (`Auto` / `Light` / `Dark`),
  persisted with the rest of the settings.

**Android back.** `predictiveBackGestureEnabled: false` in `app.json` keeps the
legacy `onBackPressed` path, which React Navigation handles deterministically
(`android:enableOnBackInvokedCallback="false"` in the manifest). Tabs use
`backBehavior="history"`, so back walks the tab history before it ever reaches
the launcher. `src/hooks/useBackGuard.ts` lets a screen claim the button first —
the reader uses it to close the reading-settings sheet instead of leaving the
chapter. Every screen still guards its own back action with
`router.canGoBack() ? router.back() : <sensible fallback>`.

**Release signing.** `scripts/patch-android-signing.mjs` adds a `wordRelease`
signing config to the generated `android/app/build.gradle` and points the release
build type at it whenever `WORD_KEYSTORE_PATH` is set; otherwise the release
build falls back to the debug key so CI without secrets still works.

The keystore is **not** in the repo:

| what | where |
| --- | --- |
| keystore | `C:\Users\heycl\.word-signing\word-release.keystore` |
| credentials | `C:\Users\heycl\.word-signing\keystore.properties` |
| alias | `word` (RSA 4096, 10 000 days) |

Back both files up. Losing them means the app can never be updated under the
same signing identity — Android will refuse the install.

### Production APK settings

| setting | value | why |
| --- | --- | --- |
| `version` / `versionCode` | `0.2.0` / `3` | monotonic installs |
| `userInterfaceStyle` | `automatic` | dark mode |
| `predictiveBackGestureEnabled` | `false` | deterministic back |
| `allowBackup` | `false` | reading history stays on the device |
| `softwareKeyboardLayoutMode` | `resize` | search field stays visible |
| `permissions` | `INTERNET` only | nothing else is needed |
| `newArchEnabled` / `jsEngine` | `true` / `hermes` | RN 0.88 defaults, explicit |
| R8 (`minifyEnabled`) | off (Expo default) | opt in with `-Pandroid.enableMinifyInReleaseBuilds=true` after testing |
| splash | light + `dark` variant | no white flash on a dark phone |
| edge-to-edge | mandatory on Android 16, no config key | the SDK rejects the old key |

### New/changed files in v0.2.0

| file | role |
| --- | --- |
| `src/theme/palettes.ts` | light + dark palettes, `Palette` type, `withAlpha` |
| `src/theme/ThemeProvider.tsx` | scheme resolution, `useTheme`/`useAppearance`/`useWordStyles` |
| `src/hooks/useBackGuard.ts` | claim the Android back button on a screen |
| `scripts/patch-android-signing.mjs` | release signing config for the generated project |
| `app/_layout.tsx` | provider, navigation theme, status bar |
| `app/(tabs)/_layout.tsx` | `backBehavior="history"` |
| `app/(tabs)/profile.tsx` | Appearance control |

### Verified end to end (Node smoke test, 2026-12-01)

| source | search | novel | chapter |
| --- | --- | --- | --- |
| storyseedling | 12 results | 181 ch | 43.8 KB HTML |
| novelbin | 50 results | 1421 ch | 8.2 KB HTML (after 3.0.3 patch) |
| wuxiaworld | query → results | 678 ch | 11.8 KB HTML |

## Plugin runtime findings (verified against the shipped bundles)

Bundles are CommonJS IIFEs ending in `exports.default = new Plugin()`.

Modules the pack bundles require:

| require | shim |
| --- | --- |
| `cheerio` | `cheerio/slim` (htmlparser2 build; the default build imports `undici` + `node:stream`) |
| `dayjs` | real `dayjs` (already a dependency) |
| `htmlparser2` | real `htmlparser2` (already a dependency) |
| `@libs/fetch` | `fetchApi(url, init)` wrapper around global fetch |
| `@libs/novelStatus` | `{ NovelStatus: { Ongoing, Completed, OnHiatus, Cancelled, Unknown } }` |
| `@libs/filterInputs` | `{ FilterTypes: { Picker, Text, Switch, CheckBox } }` |
| `@libs/isAbsoluteUrl` | default function |
| `@libs/storage` | `{ storage: { get, set, remove } }` (sync, in-memory) + legacy async helpers |
| `@libs/pluginError` | `PluginError`, `createPluginError`, `httpError`, `isChallengeHtml`, `assertNoChallenge`, `isPluginError` |

**Critical shim detail:** bundles are compiled with TypeScript's
`__importDefault` helper, which only unwraps a module when it carries
`__esModule: true`. Without it, `(0, mod.default)(...)` calls the wrapper object
and throws `TypeError: (0, a.default) is not a function`. The `dayjs` shim is
therefore a function with `__esModule: true` and `default` pointing at itself;
`cheerio` and `htmlparser2` are spread into `{ __esModule: true, ...mod }`.

No bundle uses `global`, `window`, `document`, `process`, `__dirname` or
`Buffer` (the `Buffer` hit in Wuxia World is `arrayBuffer`).

**Metro gotcha:** Expo Metro resolved `cheerio` to its ESM entry, which imports
`undici` and `node:stream`; Android export failed with "No resolver is
registered for the 'node: URI scheme". Import `cheerio/slim` instead. It uses
htmlparser2 and bundles cleanly, with identical selector behaviour in the smoke
tests.

**Storage gotcha:** newer bundles read `storage.get()` synchronously in the
constructor, so `@libs/storage` must expose `storage.get/set/remove` as well as
the legacy `getString`/`setString` helpers. The app keeps that store in memory
for the session.

**PluginError:** NovelFire/Novel Ping/AllNovel require `@libs/pluginError`. The
shim mirrors the library's codes and turns a challenge page into
`PluginError.Captcha` ("please open in webview"), which `sourceEngine` maps to
`needsVerification`.

Evaluation shape:

```ts
const factory = new Function(
  'module', 'exports', 'require', 'fetch', 'FormData', 'URL',
  'URLSearchParams', 'TextDecoder', 'setTimeout', 'clearTimeout', 'console',
  code,
);
const module = { exports: {} };
factory(module, module.exports, requireShim, ...globals);
const plugin = module.exports.default;
```

## Source pack facts

Curated sources (manifest schema 2; pack 0.2.1 has 12):

| id | status | tier | notes |
| --- | --- | --- | --- |
| storyseedling | ready | a | 12 results, 181 ch, verified live |
| novelbin | ready | a | patched 3.0.3 (`tocIndex`), 1421 ch live |
| novelarchive | degraded | a | chapter has 1 paragraph |
| wuxiaworld | ready | a | 678 ch live, protobuf API |
| archiveofourown | gated | b | needsVerification |
| royalroad | gated | b | needsVerification |
| scribblehub | gated | b | needsVerification |
| asianfanfics | gated | c | needsVerification |
| inkitt | gated | c | needsVerification |
| novelfire | gated | b | added in pack 0.2.1 |
| allnovel | gated | b | added in pack 0.2.1 |
| novelping | gated | b | added in pack 0.2.1 |

Novel Bin's upstream API renamed `chapter.index` to `chapter.tocIndex`. The
pack ships a WORD 3.0.3 bundle that accepts both; always probe chapter parsing
after re-importing an upstream bundle.

Manifest row fields: `id`, `name`, `version`, `language`, `site`, `mirrors`,
`bundle`, `bundleUrl`, `sha256`, `size`, `crosswalkUrl`, `crosswalkSha256`,
`tier`, `enabledByDefault`, `requiresCookies`, `wordMetadata`, `rateLimitMs`,
`status`, `statusReason`, `lastChecked`, `needsVerification`,
`verificationHint`, `challengeMarkers`. The manifest also pins
`taxonomy { url, sha256, size }`.

## Commands

```bash
npx tsc --noEmit
npx expo lint
npx expo export --platform android --output-dir .expo-export-check --clear
```

Signed release build (Windows, JDK 21, Android SDK on `ANDROID_HOME`):

```bash
npx expo prebuild --platform android --no-install
node scripts/patch-android-signing.mjs
cd android
export JAVA_HOME="C:/Users/heycl/jdks/jdk-21.0.2"
export WORD_KEYSTORE_PATH="C:/Users/heycl/.word-signing/word-release.keystore"
export WORD_KEYSTORE_PASSWORD=...   # from keystore.properties
export WORD_KEY_ALIAS=word
export WORD_KEY_PASSWORD="$WORD_KEYSTORE_PASSWORD"
./gradlew :app:assembleRelease \
  -PreactNativeArchitectures=arm64-v8a,armeabi-v7a,x86_64
```

Do not run `expo prebuild --clean` in this environment: the sandbox blocks the
bulk delete of `android/`. Move the folder aside instead
(`mv android /c/tmp/android-stale`), then prebuild without `--clean`.

CI (`.github/workflows/android.yml`) signs with the release keystore when
`WORD_KEYSTORE_BASE64`, `WORD_KEYSTORE_PASSWORD`, `WORD_KEY_ALIAS` and
`WORD_KEY_PASSWORD` secrets exist, and verifies the signature with `apksigner`
before uploading the artifact.

## Version control

- `master` is the only long-lived branch; work lands as commits, not branches,
  and every release is a `vX.Y.Z` tag on `master`.
- `app.json` (`expo.version`) is the source of truth for the shipped version;
  `package.json` mirrors it. `npm run version:check` asserts they agree, asserts
  `versionCode` is a positive integer, and — on a tag build — asserts the tag
  matches the version. CI runs it before it builds anything.
- `npm run version:bump X.Y.Z` edits `app.json`, `package.json` and promotes the
  `## [Unreleased]` section of `CHANGELOG.md` to a dated section, bumping
  `versionCode` by one. It never commits or tags; that stays a reviewed step.
- Release ritual: bump → fill the changelog → commit → `git tag -a vX.Y.Z` →
  `git push origin master --follow-tags` → `gh release create vX.Y.Z <apk>`.
- `CHANGELOG.md` is the readable history; the git log is the detailed one. Both
  should make sense to someone who was not here.
- Shipped release notes are archived in `docs/releases/vX.Y.Z.md` and mirrored on
  the GitHub release.
- `.gitattributes` normalises every text file to LF on checkout, so Windows
  checkouts stop rewriting line endings on commit.

## Known gotchas

- The workspace path contains a space; quote paths.
- PowerShell blocks `npm.ps1`; use `npm.cmd`.
- Use `npx expo install` for dependencies (SDK-compatible versions).
- Hermes supports `Function`; bundles rely on it.
- Do not edit `android/` by hand — it is regenerated. Native config belongs in
  `app.json`, and the one exception (signing) is applied by the patch script.
- `*.log` is gitignored, so build logs never reach the repo.
