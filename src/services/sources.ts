import AsyncStorage from '@react-native-async-storage/async-storage';

export const SOURCE_MANIFEST_URL =
  'https://raw.githubusercontent.com/LNReader/lnreader-plugins/plugins/v3.0.0/.dist/plugins.min.json';

export const SOURCE_REPOSITORY_URL =
  'https://github.com/LNReader/lnreader-plugins';

const CACHE_KEY = 'word-source-manifest-v1';
const CACHE_MAX_AGE = 7 * 24 * 60 * 60 * 1000;

export interface SourcePlugin {
  id: string;
  name: string;
  site: string;
  lang: string;
  version: string;
  url: string;
  iconUrl?: string;
}

export interface SourceCache {
  syncedAt: number;
  plugins: SourcePlugin[];
}

export interface SourceStats {
  total: number;
  english: number;
  languages: number;
}

const LANGUAGE_CODES: Record<string, string> = {
  english: 'EN',
  'العربية': 'AR',
  'বাংলা': 'BN',
  '中文, 汉语, 漢語': 'ZH',
  'français': 'FR',
  'bahasa indonesia': 'ID',
  '日本語': 'JA',
  '조선말, 한국어': 'KO',
  polski: 'PL',
  'português': 'PT',
  'русский': 'RU',
  'español': 'ES',
  'ไทย': 'TH',
  'türkçe': 'TR',
  'українська': 'UK',
  'tiếng việt': 'VI',
  multi: 'MULTI',
};

export function isEnglishSource(plugin: SourcePlugin): boolean {
  const lang = plugin.lang.trim().toLowerCase();
  return lang === 'en' || lang === 'english';
}

export function languageCode(plugin: SourcePlugin): string {
  const key = plugin.lang.trim().toLowerCase();
  return LANGUAGE_CODES[key] ?? (plugin.lang.trim().slice(0, 3).toUpperCase() || '??');
}

export function sourceStats(plugins: SourcePlugin[]): SourceStats {
  const languages = new Set(plugins.map(plugin => plugin.lang));
  return {
    total: plugins.length,
    english: plugins.filter(isEnglishSource).length,
    languages: languages.size,
  };
}

export async function loadSourceCache(): Promise<SourceCache | null> {
  try {
    const raw = await AsyncStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SourceCache;
    if (!Array.isArray(parsed.plugins)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function isSourceCacheStale(cache: SourceCache | null): boolean {
  if (!cache) return true;
  return Date.now() - cache.syncedAt > CACHE_MAX_AGE;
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
      throw new Error(`Repository returned ${response.status}.`);
    }

    const raw = (await response.json()) as SourcePlugin[];
    if (!Array.isArray(raw)) throw new Error('The repository returned an unexpected format.');

    const plugins = raw
      .filter(item => item && item.id && item.name && item.site && item.url)
      .map(item => ({
        id: String(item.id),
        name: String(item.name),
        site: String(item.site),
        lang: String(item.lang ?? 'multi'),
        version: String(item.version ?? '0.0.0'),
        url: String(item.url),
        iconUrl: item.iconUrl ? String(item.iconUrl) : undefined,
      }));

    const cache = { syncedAt: Date.now(), plugins };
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
