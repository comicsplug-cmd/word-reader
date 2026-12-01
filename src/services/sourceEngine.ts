import {
  loadPlugin,
  paragraphsFromHtml,
  type ChapterItem,
  type NovelDetails,
  type SearchResult,
} from '@/services/pluginRuntime';
import {
  isSourceCacheStale,
  loadSourceCache,
  syncSourceManifest,
  type SourceCache,
  type SourcePlugin,
} from '@/services/sources';
import { classify, loadTaxonomy, splitLabels, type Mapped } from '@/services/taxonomy';

export interface SourceNovel {
  sourceId: string;
  sourceName: string;
  path: string;
  title: string;
  author: string;
  cover: string | null;
  summary: string;
  status: string;
  genres: string[];
  tags: string[];
  anchor: string;
  space: 'novel' | 'fanfiction';
  chapters: ChapterItem[];
  sourceUrl: string;
}

export interface SourceChapter {
  title: string;
  paragraphs: string[];
}

export class SourceError extends Error {
  needsVerification: boolean;
  hint?: string;

  constructor(message: string, needsVerification = false, hint?: string) {
    super(message);
    this.name = 'SourceError';
    this.needsVerification = needsVerification;
    this.hint = hint;
  }
}

let pack: SourceCache | null = null;

export async function getPack(force = false): Promise<SourceCache> {
  if (!force) {
    if (pack) return pack;
    const cached = await loadSourceCache();
    if (cached && !isSourceCacheStale(cached)) {
      pack = cached;
      return cached;
    }
  }
  pack = await syncSourceManifest();
  return pack;
}

export async function getSource(id: string): Promise<SourcePlugin> {
  const current = await getPack();
  const source = current.plugins.find(plugin => plugin.id === id);
  if (!source) throw new SourceError('That source is not in the WORD pack.');
  return source;
}

function absoluteUrl(site: string, value: string | undefined): string | undefined {
  if (!value) return undefined;
  if (/^https?:\/\//i.test(value)) return value;
  try {
    return new URL(value, site).href;
  } catch {
    return undefined;
  }
}

function challenge(message: string, source: SourcePlugin): SourceError | null {
  const lower = message.toLowerCase();
  const marker = source.challengeMarkers?.find(value => {
    const needle = value.toLowerCase();
    return needle.length > 2 && lower.includes(needle);
  });
  const asksForVerification =
    Boolean(marker) ||
    /captcha|webview|cloudflare|just a moment|attention required|verify you are human|access denied|unusual traffic|bot verification|anubis/.test(
      lower,
    );

  if (!asksForVerification) return null;
  return new SourceError(
    source.verificationHint ??
      `${source.name} needs a browser check before it can be read.`,
    true,
    source.verificationHint,
  );
}

function describe(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

async function withSource<T>(
  source: SourcePlugin,
  task: () => Promise<T>,
): Promise<T> {
  try {
    return await task();
  } catch (error) {
    const gated = challenge(describe(error), source);
    if (gated) throw gated;
    throw new SourceError(describe(error) || `${source.name} did not respond.`);
  }
}

export async function searchSource(
  sourceId: string,
  query: string,
  page = 1,
): Promise<SearchResult[]> {
  const source = await getSource(sourceId);
  return withSource(source, async () => {
    const plugin = await loadPlugin(source);
    const results = await plugin.searchNovels(query, page);
    if (!Array.isArray(results)) return [];
    return results
      .filter(result => result && result.path)
      .map(result => ({
        name: result.name ?? 'Untitled',
        path: result.path,
        cover: absoluteUrl(source.site, result.cover),
      }));
  });
}

export async function browseSource(
  sourceId: string,
  page = 1,
): Promise<SearchResult[]> {
  const source = await getSource(sourceId);
  return withSource(source, async () => {
    const plugin = await loadPlugin(source);
    const results =
      typeof plugin.popularNovels === 'function'
        ? await plugin.popularNovels(page, {})
        : await plugin.searchNovels('romance', page);
    if (!Array.isArray(results)) return [];
    return results
      .filter(result => result && result.path)
      .map(result => ({
        name: result.name ?? 'Untitled',
        path: result.path,
        cover: absoluteUrl(source.site, result.cover),
      }));
  });
}

export async function openNovel(
  sourceId: string,
  path: string,
): Promise<SourceNovel> {
  const source = await getSource(sourceId);
  return withSource(source, async () => {
    const plugin = await loadPlugin(source);
    const details: NovelDetails = await plugin.parseNovel(path);
    if (!details) throw new Error('The source returned no book details.');

    const genres = splitLabels(details.genres);
    const wordTags = Array.isArray(details.word?.tags)
      ? details.word.tags.filter((tag): tag is string => typeof tag === 'string')
      : [];
    const labels = [...genres, ...splitLabels(details.word?.genres), ...wordTags];

    let mapped: Mapped = { anchor: 'general', tags: [], space: 'novel' };
    try {
      const taxonomy = await loadTaxonomy(
        (await getPack()).taxonomy.url,
        (await getPack()).taxonomy.sha256,
      );
      mapped = await classify(source, taxonomy, labels);
    } catch {
      // Classification is a detail; never block reading because of it.
    }

    const chapters = Array.isArray(details.chapters)
      ? details.chapters.filter(chapter => chapter && chapter.path)
      : [];

    return {
      sourceId: source.id,
      sourceName: source.name,
      path: details.path ?? path,
      title: details.name ?? 'Untitled',
      author: details.author ?? '',
      cover: absoluteUrl(source.site, details.cover) ?? null,
      summary: details.summary ?? '',
      status: details.status ?? 'Unknown',
      genres,
      tags: mapped.tags,
      anchor: mapped.anchor,
      space: mapped.space,
      chapters,
      sourceUrl: absoluteUrl(source.site, details.path ?? path) ?? source.site,
    };
  });
}

export async function openChapter(
  sourceId: string,
  path: string,
  title: string,
): Promise<SourceChapter> {
  const source = await getSource(sourceId);
  return withSource(source, async () => {
    const plugin = await loadPlugin(source);
    const html = await plugin.parseChapter(path);
    const paragraphs = paragraphsFromHtml(String(html ?? ''));
    if (!paragraphs.length) {
      throw new Error('The chapter came back empty. The site may have changed.');
    }
    return { title, paragraphs };
  });
}
