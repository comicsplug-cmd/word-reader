/**
 * Builds the WORD discovery catalog from the MangaUpdates API.
 *
 * MangaUpdates asks consumers to space requests and cache responses. Every
 * response is cached under scripts/.cache so reruns are cheap. The output is a
 * compact JSON seed that ships with the app; the hosted weekly pack can reuse
 * the same normalized shape.
 *
 * Usage: node scripts/build-catalog.mjs
 */

import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const cacheDir = path.join(root, 'scripts', '.cache');
const outFile = path.join(root, 'src', 'data', 'catalog.seed.json');

const API = 'https://api.mangaupdates.com/v1';
const USER_AGENT = 'WORD/0.1 (personal reading app; catalog indexer)';
const DELAY_MS = 700;
const DETAIL_LIMIT = 320;

const GENRES = [
  'Action',
  'Adventure',
  'Comedy',
  'Drama',
  'Fantasy',
  'Historical',
  'Horror',
  'Mystery',
  'Psychological',
  'Romance',
  'School Life',
  'Sci-fi',
  'Slice of Life',
  'Sports',
  'Supernatural',
  'Tragedy',
  'Martial Arts',
  'Seinen',
  'Shounen',
  'Shoujo',
  'Josei',
  'Gender Bender',
  'Mecha',
  'Mature',
];

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

async function cachedFetch(key, body) {
  await mkdir(cacheDir, { recursive: true });
  const hash = createHash('sha1').update(key).digest('hex');
  const file = path.join(cacheDir, `${hash}.json`);

  try {
    return JSON.parse(await readFile(file, 'utf8'));
  } catch {
    // cache miss
  }

  const response = await fetch(`${API}/series/search`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'user-agent': USER_AGENT,
      accept: 'application/json',
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    throw new Error(`MangaUpdates ${response.status} for ${key}`);
  }

  const json = await response.json();
  await writeFile(file, JSON.stringify(json));
  await sleep(DELAY_MS);
  return json;
}

async function cachedDetail(seriesId) {
  await mkdir(cacheDir, { recursive: true });
  const file = path.join(cacheDir, `detail-${seriesId}.json`);

  try {
    return JSON.parse(await readFile(file, 'utf8'));
  } catch {
    // cache miss
  }

  const response = await fetch(`${API}/series/${seriesId}`, {
    headers: { 'user-agent': USER_AGENT, accept: 'application/json' },
  });

  if (!response.ok) {
    throw new Error(`MangaUpdates ${response.status} for series ${seriesId}`);
  }

  const json = await response.json();
  await writeFile(file, JSON.stringify(json));
  await sleep(DELAY_MS);
  return json;
}

function cleanTitle(title) {
  return String(title ?? '')
    .replace(/\s*\((Novel|Light Novel|Web Novel)\)\s*$/i, '')
    .trim();
}

function parseChapterCount(status) {
  const match = String(status ?? '').match(/([\d,]+)\s*(?:chapters?|ch\.?)/i);
  return match ? Number(match[1].replace(/,/g, '')) : null;
}

function parseStatus(record, completed) {
  if (completed) return 'Completed';
  const raw = String(record.status ?? '');
  if (/ongoing|releasing|publishing/i.test(raw)) return 'Ongoing';
  if (/hiatus/i.test(raw)) return 'On hiatus';
  if (/cancel/i.test(raw)) return 'Cancelled';
  return 'Unknown';
}

function normalize(record, detail) {
  const source = { ...record, ...(detail ?? {}) };
  const tags = (source.categories ?? [])
    .filter(item => (item.votes ?? 0) >= 1)
    .sort((a, b) => (b.votes ?? 0) - (a.votes ?? 0))
    .slice(0, 24)
    .map(item => item.category)
    .filter(Boolean);

  const altTitles = (source.associated ?? [])
    .map(item => cleanTitle(item.title))
    .filter(Boolean)
    .slice(0, 8);

  const genres = (source.genres ?? []).map(item => item.genre).filter(Boolean);
  const chapters =
    parseChapterCount(source.status) ??
    (typeof source.latest_chapter === 'number' ? source.latest_chapter : null);

  return {
    id: `mu:${source.series_id}`,
    provider: 'mangaupdates',
    providerId: String(source.series_id),
    kind: 'novel',
    title: cleanTitle(source.title),
    altTitles,
    author: (source.authors ?? []).map(item => item.name).filter(Boolean).join(', '),
    description: String(source.description ?? '').trim(),
    cover: source.image?.url?.original ?? source.image?.url ?? null,
    genres: Array.from(new Set(genres)),
    tags,
    year: source.year ? Number(source.year) : null,
    rating: typeof source.bayesian_rating === 'number' ? source.bayesian_rating : null,
    votes: source.rating_votes ?? 0,
    chapters,
    status: parseStatus(source, source.completed),
    completed: Boolean(source.completed),
    licensed: Boolean(source.licensed),
    publisher: source.publishers?.[0]?.publisher_name ?? null,
    sourceUrl: source.url ?? null,
    lastUpdated:
      source.last_updated?.as_rfc3339 ?? source.last_updated?.as_string ?? null,
    popularity: source.rank?.lists
      ? Object.values(source.rank.lists).reduce((sum, value) => sum + Number(value ?? 0), 0)
      : 0,
    recommendations: [
      ...(source.category_recommendations ?? []).map(item => `mu:${item.series_id}`),
      ...(source.recommendations ?? [])
        .map(item => item.series_id)
        .filter(Boolean)
        .map(id => `mu:${id}`),
    ].slice(0, 12),
  };
}

async function main() {
  console.log('Collecting MangaUpdates novel rankings…');
  const discovered = new Map();

  const queries = [
    { label: 'overall', body: { type: ['Novel'], orderby: 'rating', perpage: 100, page: 1 } },
    { label: 'newest', body: { type: ['Novel'], orderby: 'year', perpage: 100, page: 1 } },
    ...GENRES.map(genre => ({
      label: genre,
      body: {
        type: ['Novel'],
        genre: [genre],
        orderby: 'rating',
        perpage: 100,
        page: 1,
      },
    })),
  ];

  for (const query of queries) {
    try {
      const result = await cachedFetch(query.label, query.body);
      for (const item of result.results ?? []) {
        const record = item.record;
        if (!record?.series_id) continue;
        if (!discovered.has(record.series_id)) {
          discovered.set(record.series_id, record);
        }
      }
      console.log(`  ${query.label}: ${result.results?.length ?? 0} (${discovered.size} unique)`);
    } catch (error) {
      console.warn(`  ${query.label}: ${error.message}`);
    }
  }

  const records = [...discovered.values()].sort(
    (a, b) => (b.bayesian_rating ?? 0) - (a.bayesian_rating ?? 0),
  );

  // Always include the newest and highest-rated, then fill remaining slots with
  // the strongest genre representatives.
  const selected = new Map();
  for (const record of records.slice(0, DETAIL_LIMIT)) {
    selected.set(record.series_id, record);
  }

  console.log(`Fetching details for ${selected.size} novels…`);
  const books = [];
  let index = 0;

  for (const [seriesId, record] of selected) {
    index += 1;
    try {
      const detail = await cachedDetail(seriesId);
      books.push(normalize(record, detail));
    } catch (error) {
      console.warn(`  ${seriesId}: ${error.message}`);
      books.push(normalize(record, null));
    }
    if (index % 20 === 0) {
      console.log(`  ${index}/${selected.size}`);
    }
  }

  books.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));

  const payload = {
    version: 1,
    generatedAt: new Date().toISOString(),
    provider: {
      id: 'mangaupdates',
      name: 'MangaUpdates',
      url: 'https://www.mangaupdates.com/',
      credit: 'Metadata from MangaUpdates. Please support the original publishers and translators.',
    },
    books,
  };

  await mkdir(path.dirname(outFile), { recursive: true });
  await writeFile(outFile, JSON.stringify(payload));
  console.log(`Wrote ${books.length} books to ${path.relative(root, outFile)}`);
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
