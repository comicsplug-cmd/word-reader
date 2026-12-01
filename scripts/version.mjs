#!/usr/bin/env node
/**
 * Version control for WORD.
 *
 *   node scripts/version.mjs 0.3.0            # set the version, bump versionCode
 *   node scripts/version.mjs 0.3.0 --code 9   # set versionCode explicitly
 *   node scripts/version.mjs --check          # verify consistency (used by CI)
 *
 * `app.json` is the source of truth for the version that ships; `package.json`
 * mirrors it so tooling agrees, and the changelog gets a dated section. Tags are
 * made by hand (`git tag -a v0.3.0`) so a release is always a reviewed commit.
 */
import { readFileSync, writeFileSync } from 'node:fs';

const APP_JSON = 'app.json';
const PKG_JSON = 'package.json';
const CHANGELOG = 'CHANGELOG.md';

const SEMVER = /^(\d+)\.(\d+)\.(\d+)$/;

function readJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'));
}

function writeJson(path, value) {
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`);
}

function fail(message) {
  console.error(`version: ${message}`);
  process.exit(1);
}

function check() {
  const app = readJson(APP_JSON);
  const pkg = readJson(PKG_JSON);

  const appVersion = app?.expo?.version;
  const code = app?.expo?.android?.versionCode;

  if (!SEMVER.test(appVersion ?? '')) fail(`app.json version "${appVersion}" is not semver`);
  if (pkg.version !== appVersion) {
    fail(`package.json is ${pkg.version} but app.json is ${appVersion}`);
  }
  if (!Number.isInteger(code) || code < 1) {
    fail(`android.versionCode must be a positive integer, got ${JSON.stringify(code)}`);
  }

  // On a tag build the tag has to name the version being built.
  const ref = process.env.GITHUB_REF_NAME ?? '';
  if (ref.startsWith('v') && ref !== `v${appVersion}`) {
    fail(`tag ${ref} does not match app version ${appVersion}`);
  }

  console.log(`version: ${appVersion} (versionCode ${code}) — consistent`);
}

function bump(next, codeArg) {
  if (!SEMVER.test(next)) fail(`"${next}" is not a semver version (expected MAJOR.MINOR.PATCH)`);

  const app = readJson(APP_JSON);
  const pkg = readJson(PKG_JSON);
  const current = app.expo.version;

  if (next === current) fail(`already at ${next}`);

  const previousCode = app.expo.android.versionCode ?? 0;
  const versionCode = codeArg ? Number(codeArg) : previousCode + 1;
  if (!Number.isInteger(versionCode) || versionCode <= previousCode) {
    fail(`versionCode must increase past ${previousCode}, got ${versionCode}`);
  }

  app.expo.version = next;
  app.expo.android.versionCode = versionCode;
  pkg.version = next;

  writeJson(APP_JSON, app);
  writeJson(PKG_JSON, pkg);

  const today = new Date().toISOString().slice(0, 10);
  const changelog = readFileSync(CHANGELOG, 'utf8');
  if (!changelog.includes('## [Unreleased]')) {
    fail('CHANGELOG.md has no "## [Unreleased]" heading to promote');
  }
  if (changelog.includes(`## [${next}]`)) {
    fail(`CHANGELOG.md already has a section for ${next}`);
  }
  const updated = changelog.replace(
    '## [Unreleased]',
    `## [Unreleased]\n\n## [${next}] - ${today}`,
  );
  writeFileSync(CHANGELOG, updated);

  console.log(`version: ${current} → ${next} (versionCode ${previousCode} → ${versionCode})`);
  console.log('');
  console.log('Next:');
  console.log(`  1. Fill in the ${next} section of CHANGELOG.md`);
  console.log('  2. git add -A && git commit -m "Release ' + next + '"');
  console.log(`  3. git tag -a v${next} -m "WORD ${next}"`);
  console.log('  4. git push origin master --follow-tags');
  console.log(`  5. gh release create v${next} WORD-${next}-universal.apk --notes-file CHANGELOG.md`);
}

const args = process.argv.slice(2);

if (args.includes('--check')) {
  check();
} else if (args.length === 0 || args[0].startsWith('-')) {
  console.error('usage: node scripts/version.mjs <version> [--code N] | --check');
  process.exit(1);
} else {
  const codeIndex = args.indexOf('--code');
  bump(args[0], codeIndex === -1 ? undefined : args[codeIndex + 1]);
}
