#!/usr/bin/env node
/**
 * Adds a release signing config to the generated Android project.
 *
 * `expo prebuild` regenerates `android/` and always points the release build at
 * the debug keystore, which is not shippable. This script patches the generated
 * `android/app/build.gradle` in place and is safe to run repeatedly.
 *
 * Credentials come from the environment so the keystore never enters the repo:
 *
 *   WORD_KEYSTORE_PATH       absolute path to the .keystore
 *   WORD_KEYSTORE_PASSWORD   store password
 *   WORD_KEY_ALIAS           key alias (default "word")
 *   WORD_KEY_PASSWORD        key password (defaults to the store password)
 *
 * With no WORD_KEYSTORE_PATH the release build stays debug-signed, which keeps
 * CI working for pull requests that have no secrets.
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const gradlePath = 'android/app/build.gradle';

if (!existsSync(gradlePath)) {
  console.error(`${gradlePath} not found — run "npx expo prebuild --platform android" first.`);
  process.exit(1);
}

let gradle = readFileSync(gradlePath, 'utf8');

if (gradle.includes('wordRelease')) {
  console.log('release signing already patched');
  process.exit(0);
}

const releaseConfig = `        // Injected by scripts/patch-android-signing.mjs
        wordRelease {
            def storePath = System.getenv("WORD_KEYSTORE_PATH")
            if (storePath != null) {
                storeFile file(storePath)
                storePassword System.getenv("WORD_KEYSTORE_PASSWORD")
                keyAlias System.getenv("WORD_KEY_ALIAS") ?: "word"
                keyPassword System.getenv("WORD_KEY_PASSWORD") ?: System.getenv("WORD_KEYSTORE_PASSWORD")
            }
        }
`;

const anchor = 'signingConfigs {';
if (!gradle.includes(anchor)) {
  console.error('could not find "signingConfigs {" in build.gradle');
  process.exit(1);
}
gradle = gradle.replace(anchor, `${anchor}\n${releaseConfig}`);

// Point the release build type at the new config when credentials are present.
const releaseBlock = /release\s*\{[\s\S]*?signingConfig signingConfigs\.debug/;
if (!releaseBlock.test(gradle)) {
  console.error('could not find the release build type using signingConfigs.debug');
  process.exit(1);
}
gradle = gradle.replace(
  releaseBlock,
  match =>
    match.replace(
      'signingConfig signingConfigs.debug',
      'signingConfig System.getenv("WORD_KEYSTORE_PATH") != null ? signingConfigs.wordRelease : signingConfigs.debug',
    ),
);

writeFileSync(gradlePath, gradle);
console.log('patched android/app/build.gradle with a release signing config');
