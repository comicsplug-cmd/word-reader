import AsyncStorage from '@react-native-async-storage/async-storage';

export const SOURCE_PACK_BASE_URL =
  'https://raw.githubusercontent.com/comicsplug-cmd/word-plugins/main/dist';

export const SOURCE_MANIFEST_URL = `${SOURCE_PACK_BASE_URL}/sources.manifest.json`;

export const SOURCE_REPOSITORY_URL =
  'https://github.com/comicsplug-cmd/word-plugins';

const CACHE_KEY = 'word-source-pack-v2';
const CACHE_MAX_AGE = 24 * 60 * 60 * 1000;

export type SourceStatus =
  | 'ready'
  | 'degraded'
  | 'gated'
  | 'empty'
  | 'blocked'
  | 'unreachable'
  | 'broken'
  | 'unknown';

export type SourceTier = 'a' | 'b' | 'c' | 'd';

export interface TaxonomyAsset {
  url: string;
  sha256: string;
  size: number;
}

export interface SourceOptions {
  /** Raw source row, exactly as shipped in the pack manifest. */
  id: string;
  name: string;
  version: string;
  lang: string;
  site: string;
  mirrors: string[];
  bundleUrl: string;
  sha256: string;
  size: number;
  crosswalkUrl: string;
  crosswalkSha256: string;
  tier: SourceTier;
  status: SourceStatus;
  statusReason: string;
  lastChecked?: string;
  needsVerification: boolean;
  verificationHint?: string;
  challengeMarkers: string[];
  requiresCookies: boolean;
  wordMetadata: boolean;
  rateLimitMs: number;
  enabledByDefault: boolean;
}

/**
 * Compatibility shape for the Sources screen. New fields are additive; the
 * legacy `url` field points at the bundle.
 */
export interface SourcePlugin extends SourceOptions {
  url: string;
  iconUrl?: string;
}

export interface SourceCache {
  syncedAt: number;
  packVersion: string;
  taxonomy: TaxonomyAsset;
  plugins: SourcePlugin[];
}

export interface SourceStats {
  total: number;
  ready: number;
  gated: number;
  languages: number;
}

interface PackManifestSource {
  id?: unknown;
  name?: unknown;
  version?: unknown;
  language?: unknown;
  site?: unknown;
  mirrors?: unknown;
  bundleUrl?: unknown;
  sha256?: unknown;
  size?: unknown;
  crosswalkUrl?: unknown;
  crosswalkSha256?: unknown;
  tier?: unknown;
  status?: unknown;
  statusReason?: unknown;
  lastChecked?: unknown;
  needsVerification?: unknown;
  verificationHint?: unknown;
  challengeMarkers?: unknown;
  requiresCookies?: unknown;
  wordMetadata?: unknown;
  rateLimitMs?: unknown;
  enabledByDefault?: unknown;
}

interface PackManifest {
  schemaVersion?: unknown;
  packVersion?: unknown;
  taxonomy?: { url?: unknown; sha256?: unknown; size?: unknown };
  sources?: unknown;
}

const STATUSES: SourceStatus[] = [
  'ready',
  'degraded',
  'gated',
  'empty',
  'blocked',
  'unreachable',
  'broken',
];

export function isEnglishSource(plugin: SourcePlugin): boolean {
  const lang = plugin.lang.trim().toLowerCase();
  return lang === 'en' || lang === 'english';
}

export function languageCode(plugin: SourcePlugin): string {
  return plugin.lang.trim().toUpperCase() || '??';
}

export function sourceStats(plugins: SourcePlugin[]): SourceStats {
  const languages = new Set(plugins.map(plugin => plugin.lang));
  return {
    total: plugins.length,
    ready: plugins.filter(plugin => plugin.status === 'ready').length,
    gated: plugins.filter(plugin => plugin.needsVerification).length,
    languages: languages.size,
  };
}

export function statusLabel(plugin: SourcePlugin): string {
  switch (plugin.status) {
    case 'ready':
      return 'Ready';
    case 'degraded':
      return 'Readable';
    case 'gated':
      return 'Verification';
    case 'empty':
      return 'No results';
    case 'blocked':
      return 'Sign-in';
    case 'unreachable':
      return 'Offline';
    case 'broken':
      return 'Broken';
    default:
      return 'Unknown';
  }
}

export function isUsable(plugin: SourcePlugin): boolean {
  return plugin.status !== 'unreachable' && plugin.status !== 'broken';
}

export async function loadSourceCache(): Promise<SourceCache | null> {
  try {
    const raw = await AsyncStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SourceCache;
    if (!Array.isArray(parsed.plugins)) return null;
    if (!parsed.plugins.every(plugin => plugin?.id && plugin?.bundleUrl)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function isSourceCacheStale(cache: SourceCache | null): boolean {
  if (!cache) return true;
  return Date.now() - cache.syncedAt > CACHE_MAX_AGE;
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function asNumber(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function asBoolean(value: unknown, fallback = false): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function asStatus(value: unknown): SourceStatus {
  const status = asString(value) as SourceStatus;
  return STATUSES.includes(status) ? status : 'unknown';
}

function asTier(value: unknown): SourceTier {
  const tier = asString(value, 'c').toLowerCase();
  return tier === 'a' || tier === 'b' || tier === 'c' || tier === 'd'
    ? tier
    : 'c';
}

function parseSource(row: PackManifestSource): SourcePlugin | null {
  const id = asString(row.id);
  const name = asString(row.name);
  const bundleUrl = asString(row.bundleUrl);
  const site = asString(row.site);
  if (!id || !name || !bundleUrl || !site) return null;

  return {
    id,
    name,
    version: asString(row.version, '0.0.0'),
    lang: asString(row.language, 'en'),
    site,
    mirrors: Array.isArray(row.mirrors)
      ? row.mirrors.filter((mirror): mirror is string => typeof mirror === 'string')
      : [],
    url: bundleUrl,
    bundleUrl,
    sha256: asString(row.sha256),
    size: asNumber(row.size),
    crosswalkUrl: asString(row.crosswalkUrl),
    crosswalkSha256: asString(row.crosswalkSha256),
    tier: asTier(row.tier),
    status: asStatus(row.status),
    statusReason: asString(row.statusReason),
    lastChecked: asString(row.lastChecked) || undefined,
    needsVerification: asBoolean(row.needsVerification),
    verificationHint: asString(row.verificationHint) || undefined,
    challengeMarkers: Array.isArray(row.challengeMarkers)
      ? row.challengeMarkers.filter(
          (marker): marker is string => typeof marker === 'string',
        )
      : [],
    requiresCookies: asBoolean(row.requiresCookies),
    wordMetadata: asBoolean(row.wordMetadata),
    rateLimitMs: asNumber(row.rateLimitMs, 1000),
    enabledByDefault: asBoolean(row.enabledByDefault, true),
  };
}

export function parsePackManifest(raw: unknown): SourceCache {
  if (!raw || typeof raw !== 'object') {
    throw new Error('The source pack returned an unexpected format.');
  }
  const manifest = raw as PackManifest;
  if (asNumber(manifest.schemaVersion, 0) !== 2) {
    throw new Error('This build needs source pack schema 2.');
  }
  if (!Array.isArray(manifest.sources)) {
    throw new Error('The source pack has no source list.');
  }

  const taxonomyRow = manifest.taxonomy ?? {};
  const taxonomy: TaxonomyAsset = {
    url: asString(taxonomyRow.url),
    sha256: asString(taxonomyRow.sha256),
    size: asNumber(taxonomyRow.size),
  };
  if (!taxonomy.url || !taxonomy.sha256) {
    throw new Error('The source pack is missing its taxonomy asset.');
  }

  const plugins = manifest.sources
    .map(row => parseSource((row ?? {}) as PackManifestSource))
    .filter((plugin): plugin is SourcePlugin => plugin !== null)
    .sort((left, right) => {
      const rank = (plugin: SourcePlugin) =>
        plugin.status === 'ready' ? 0 : plugin.status === 'degraded' ? 1 : 2;
      return rank(left) - rank(right) || left.name.localeCompare(right.name);
    });

  if (!plugins.length) {
    throw new Error('The source pack has no usable sources.');
  }

  return {
    syncedAt: Date.now(),
    packVersion: asString(manifest.packVersion, '0.0.0'),
    taxonomy,
    plugins,
  };
}

export async function syncSourceManifest(): Promise<SourceCache> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25_000);

  try {
    const response = await fetch(SOURCE_MANIFEST_URL, {
      headers: {
        pragma: 'no-cache',
        'cache-control': 'no-cache',
      },
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`Source pack returned ${response.status}.`);
    }

    const cache = parsePackManifest(await response.json());
    await AsyncStorage.setItem(CACHE_KEY, JSON.stringify(cache));
    return cache;
  } finally {
    clearTimeout(timeout);
  }
}

export function formatSyncTime(timestamp: number): string {
  return new Date(timestamp).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function hostFor(site: string): string {
  return site.replace(/^https?:\/\//, '').replace(/\/$/, '');
}
