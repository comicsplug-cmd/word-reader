// `cheerio`'s default build imports `undici` and `node:stream`, which Metro
// cannot bundle for Hermes. The slim build uses htmlparser2 and is pure JS.
import * as cheerio from 'cheerio/slim';
import dayjs from 'dayjs';
import * as htmlparser2 from 'htmlparser2';

import { cookieHeaderFor, setCookieFromHeader } from '@/services/cookies';
import { sha256Hex, utf8Bytes } from '@/services/sha256';
import type { SourcePlugin } from '@/services/sources';

export interface SearchResult {
  name: string;
  cover?: string;
  path: string;
}

export interface ChapterItem {
  name: string;
  path: string;
  releaseTime?: string | null;
  chapterNumber?: number;
}

export interface WordMetadata {
  anchor?: string;
  tags?: string[];
  genres?: string;
  [key: string]: unknown;
}

export interface NovelDetails {
  path: string;
  name: string;
  cover?: string;
  summary?: string;
  author?: string;
  artist?: string;
  genres?: string;
  status?: string;
  chapters?: ChapterItem[];
  word?: WordMetadata;
}

export interface PluginApi {
  id: string;
  name: string;
  site: string;
  version: string;
  searchNovels: (query: string, page?: number) => Promise<SearchResult[]>;
  parseNovel: (path: string) => Promise<NovelDetails>;
  parseChapter: (path: string) => Promise<string>;
  popularNovels?: (page: number, options?: unknown) => Promise<SearchResult[]>;
  filters?: unknown;
}

const USER_AGENT =
  'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';

const loaded = new Map<string, Promise<PluginApi>>();
const lastRequest = new Map<string, number>();

const NOVEL_STATUS = {
  Ongoing: 'Ongoing',
  OnHiatus: 'On Hiatus',
  Completed: 'Completed',
  Cancelled: 'Cancelled',
  Unknown: 'Unknown',
  Publishing: 'Ongoing',
} as const;

const FILTER_TYPES = {
  Text: 'Text',
  Picker: 'Picker',
  Switch: 'Switch',
  CheckBox: 'CheckBox',
  Button: 'Button',
} as const;

function isUrlAbsolute(url: string): boolean {
  return /^https?:\/\//i.test(url);
}

async function waitForSlot(source: SourcePlugin): Promise<void> {
  const gap = Math.max(0, source.rateLimitMs || 1000);
  const previous = lastRequest.get(source.id) ?? 0;
  const wait = previous + gap - Date.now();
  if (wait > 0) {
    await new Promise(resolve => setTimeout(resolve, wait));
  }
  lastRequest.set(source.id, Date.now());
}

function headersToObject(headers: HeadersInit | undefined): Record<string, string> {
  if (!headers) return {};
  if (typeof Headers !== 'undefined' && headers instanceof Headers) {
    const result: Record<string, string> = {};
    headers.forEach((value, key) => {
      result[key] = value;
    });
    return result;
  }
  if (Array.isArray(headers)) {
    return Object.fromEntries(headers.map(([key, value]) => [key, value]));
  }
  return { ...(headers as Record<string, string>) };
}

function createFetchApi(source: SourcePlugin) {
  return async function fetchApi(
    url: string,
    init: RequestInit & { referrer?: string } = {},
  ): Promise<Response> {
    await waitForSlot(source);

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30_000);
    const headers = headersToObject(init.headers);
    const cookie = await cookieHeaderFor(url);

    const requestHeaders: Record<string, string> = {
      accept:
        'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
      'accept-language': 'en-US,en;q=0.9',
      'user-agent': USER_AGENT,
      ...headers,
    };
    if (cookie) requestHeaders.cookie = cookie;
    if (init.referrer && !requestHeaders.referrer) {
      requestHeaders.referrer = init.referrer;
    }

    try {
      const response = await fetch(url, {
        method: init.method ?? 'GET',
        headers: requestHeaders,
        body: init.body,
        signal: controller.signal,
      });
      await setCookieFromHeader(url, response.headers.get('set-cookie'));
      return response;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (/abort/i.test(message)) {
        throw new Error(`Source timed out: ${hostOf(url)}`);
      }
      throw new Error(`Could not reach ${hostOf(url)}: ${message}`);
    } finally {
      clearTimeout(timeout);
    }
  };
}

function hostOf(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
}

function createRequire(source: SourcePlugin) {
  // Bundles are compiled with TypeScript's __importDefault helper, so a module
  // must carry `__esModule` for `(0, mod.default)(...)` to call the real export.
  const dayjsModule = Object.assign(dayjs, {
    __esModule: true,
    default: dayjs,
  });

  const modules: Record<string, unknown> = {
    cheerio: { __esModule: true, ...cheerio },
    dayjs: dayjsModule,
    htmlparser2: { __esModule: true, ...htmlparser2 },
    '@libs/fetch': { fetchApi: createFetchApi(source) },
    '@libs/novelStatus': { NovelStatus: NOVEL_STATUS },
    '@libs/filterInputs': { FilterTypes: FILTER_TYPES },
    '@libs/isAbsoluteUrl': { isUrlAbsolute, default: isUrlAbsolute },
    '@libs/storage': {
      getString: async () => null,
      setString: async () => undefined,
      getBoolean: async () => null,
      setBoolean: async () => undefined,
    },
  };

  return function requireShim(name: string): unknown {
    if (name in modules) return modules[name];
    throw new Error(`Source requested unsupported module "${name}".`);
  };
}

function evaluate(source: SourcePlugin, code: string): PluginApi {
  const module = { exports: {} as Record<string, unknown> };
  const factory = new Function(
    'module',
    'exports',
    'require',
    'fetch',
    'FormData',
    'URL',
    'URLSearchParams',
    'TextDecoder',
    'setTimeout',
    'clearTimeout',
    'console',
    `${code}\n//# sourceURL=word-source://${source.id}.js`,
  );

  factory.call(
    module.exports,
    module,
    module.exports,
    createRequire(source),
    fetch,
    FormData,
    URL,
    URLSearchParams,
    typeof TextDecoder === 'undefined' ? undefined : TextDecoder,
    setTimeout,
    clearTimeout,
    console,
  );

  const plugin = module.exports.default as PluginApi | undefined;
  if (!plugin || typeof plugin.searchNovels !== 'function') {
    throw new Error(`${source.name} did not export a readable plugin.`);
  }
  if (!plugin.id) plugin.id = source.id;
  if (!plugin.site) plugin.site = source.site;
  return plugin;
}

async function fetchBundle(source: SourcePlugin): Promise<string> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30_000);
  try {
    const response = await fetch(source.bundleUrl, {
      headers: { pragma: 'no-cache', 'cache-control': 'no-cache' },
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new Error(`Bundle download returned ${response.status}.`);
    }
    return await response.text();
  } finally {
    clearTimeout(timeout);
  }
}

export function loadPlugin(source: SourcePlugin): Promise<PluginApi> {
  const key = `${source.id}@${source.version}`;
  const existing = loaded.get(key);
  if (existing) return existing;

  const task = (async () => {
    const code = await fetchBundle(source);
    if (source.sha256) {
      const actual = sha256Hex(utf8Bytes(code));
      if (actual.toLowerCase() !== source.sha256.toLowerCase()) {
        throw new Error(
          `${source.name} failed its integrity check. Sync the source pack and try again.`,
        );
      }
    }
    return evaluate(source, code);
  })();

  loaded.set(key, task);
  task.catch(() => loaded.delete(key));
  return task;
}

export function forgetPlugin(sourceId?: string): void {
  if (!sourceId) {
    loaded.clear();
    lastRequest.clear();
    return;
  }
  for (const key of loaded.keys()) {
    if (key.startsWith(`${sourceId}@`)) loaded.delete(key);
  }
}

export function paragraphsFromHtml(html: string): string[] {
  const $ = cheerio.load(html);
  const paragraphs = $('p')
    .map((_, element) => $(element).text().replace(/\s+/g, ' ').trim())
    .get()
    .filter((text: string) => text.length > 0);

  if (paragraphs.length > 0) return paragraphs;

  const fallback = $.root()
    .text()
    .split(/\n{2,}/)
    .map(part => part.replace(/\s+/g, ' ').trim())
    .filter(Boolean);

  return fallback;
}
