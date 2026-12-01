# WORD App â€” Handover

> Keep this file current. It is the first thing a new session should read.
> Last updated: 2026-12-01

## What this repository is

**WORD** â€” an Android-first novel and fanfiction reader built with Expo SDK 58
(React Native 0.88, React 19.3, Expo Router). This repo is the app. The source
pack and toolchain live in the separate public repo
`comicsplug-cmd/word-plugins`.

- App repo: `https://github.com/comicsplug-cmd/word-reader` (public, `master`).
- v0.1.0 APK: `releases/tag/v0.1.0` (commit `735affb`).
- v0.1.1 adds live source reading; `versionCode` 2. CI builds the APK on push.
- Source pack: `https://raw.githubusercontent.com/comicsplug-cmd/word-plugins/main/dist`

## Architecture rules (do not drift)

- Keep the existing WORD UI. Do **not** port LNReader screens, navigation,
  database, styling or reader.
- Source bundles are LNReader-compatible **JavaScript**. Hermes cannot run Rust
  or WASM, so there is no Rust in the APK.
- Plugins report **raw labels**. The app maps them through the pack's per-source
  crosswalk into exactly one anchor genre plus tags. `fanfiction` routes a work
  to the Fanfiction space.
- Captcha/Cloudflare-gated sources are not broken. They ship with
  `needsVerification: true` and a hint. Verification happens in a WebView
  (dependency not added yet).
- The manifest is the update channel: source URL/domain/bundle updates must not
  require an APK release.
- Deferred by the user: hardware back/navigation exit behaviour, dark mode /
  time-of-day theming.

## Current state (v0.1.1)

Live source reading landed on 2026-12-01. The app now:

- Loads the WORD pack manifest (schema 2), caches it for 24h in AsyncStorage, and
  keeps the last good copy when GitHub is unreachable.
- Verifies every downloaded bundle with SHA-256 before evaluating it.
- Runs the pack bundles in a CommonJS `new Function` sandbox with shims.
- Searches a source, opens a book, lists chapters, and reads a chapter in the
  existing reader typography/theme, with a Markdown save to the vault.
- Classifies raw source labels through the pack taxonomy + crosswalk into one
  anchor, tags, and `novel` / `fanfiction` space.

New/changed files:

| file | role |
| --- | --- |
| `src/services/sources.ts` | pack manifest schema 2, caching, status helpers |
| `src/services/sha256.ts` | pure-JS SHA-256 (Hermes has no crypto.subtle) |
| `src/services/cookies.ts` | AsyncStorage cookie jar keyed by host |
| `src/services/pluginRuntime.ts` | bundle fetch + verify + `new Function` evaluation |
| `src/services/taxonomy.ts` | taxonomy/crosswalk validation + `mapRaw` |
| `src/services/sourceEngine.ts` | rate limit, search/novel/chapter, classification |
| `src/services/vault.ts` | `saveLiveChapter()` Markdown export |
| `app/settings/sources.tsx` | curated sources with status/verify state |
| `app/source/[id].tsx` | per-source live search/browse |
| `app/source/novel.tsx` | live book details + chapter list |
| `app/source/read.tsx` | live chapter in reader styling + save |

Still open for v0.1.1 or later:

- `react-native-webview` is **not installed**, so gated-source verification is
  surfacing hints only. Adding it enables real cookie capture for AO3/Royal
  Road/Scribble Hub/Asianfanfics/Inkitt.
- Pairing a live source result with an external catalog book in the home/library
  flow is not wired yet; the Source Lab is the working entry point.
- Static catalog and classic reader are unchanged.

### Verified end to end (Node smoke test, 2026-12-01)

| source | search | novel | chapter |
| --- | --- | --- | --- |
| storyseedling | 12 results | 181 ch | 43.8 KB HTML |
| novelbin | 50 results | 1421 ch | 8.2 KB HTML (after 3.0.3 patch) |
| wuxiaworld | query â†’ results | 678 ch | 11.8 KB HTML |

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
registered for the 'node:' URI scheme". Import `cheerio/slim` instead. It uses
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

`expo lint` needed a one-time ESLint setup; `eslint.config.js` is committed.
It turns off the React Compiler-only hook rules (`set-state-in-effect`,
`purity`, `refs`, `preserve-manual-memoization`) because WORD does not enable
the compiler and the existing screens deliberately sync refs during render.
Delete that override if the compiler is ever enabled.

Local Android builds hit Ninja object-path limits on Windows. CI Ubuntu is the
supported APK path (`.github/workflows/android.yml`).

## Known gotchas

- The workspace path contains a space; quote paths.
- PowerShell blocks `npm.ps1`; use `npm.cmd`.
- Use `npx expo install` for dependencies (SDK-compatible versions).
- Hermes supports `Function`; bundles rely on it.
- Do not edit `android/` by hand. It is committed in this repo, but native
  config belongs in `app.json` / config plugins.
