import type { SourcePlugin } from '@/services/sources';
import { sha256Hex, utf8Bytes } from '@/services/sha256';

export interface TaxonomyItem {
  id: string;
  label: string;
  synonyms?: string[];
  group?: string;
  route?: string;
}

export interface Taxonomy {
  version: number;
  anchors: TaxonomyItem[];
  tags: TaxonomyItem[];
}

export interface CrosswalkRule {
  raw: string | string[];
  anchor?: string;
  anchors?: string[];
  weight?: number;
  tags?: string[];
}

export interface Crosswalk {
  pluginId: string;
  match?: { caseInsensitive?: boolean; trim?: boolean };
  rules: CrosswalkRule[];
}

export interface Mapped {
  anchor: string;
  tags: string[];
  space: 'novel' | 'fanfiction';
}

interface MatchOptions {
  caseInsensitive: boolean;
  trim: boolean;
}

const taxonomyCache = new Map<string, Promise<Taxonomy>>();
const crosswalkCache = new Map<string, Promise<Crosswalk>>();

function optionsFor(crosswalk: Crosswalk): MatchOptions {
  return {
    caseInsensitive: crosswalk.match?.caseInsensitive ?? true,
    trim: crosswalk.match?.trim ?? true,
  };
}

function normalize(value: string, options: MatchOptions): string {
  let result = options.trim ? value.trim() : value;
  if (options.caseInsensitive) result = result.toLowerCase();
  return result.split(/\s+/).filter(Boolean).join(' ');
}

function rawValues(raw: string | string[]): string[] {
  return Array.isArray(raw) ? raw.filter(value => typeof value === 'string') : [raw];
}

function effectiveAnchor(rule: CrosswalkRule): string | undefined {
  return rule.anchor ?? rule.anchors?.[0];
}

function itemNames(item: TaxonomyItem): string[] {
  return [item.label, ...(item.synonyms ?? [])];
}

export function splitLabels(value: string | undefined | null): string[] {
  if (!value) return [];
  return value
    .split(',')
    .map(label => label.trim())
    .filter(Boolean);
}

export function validateTaxonomy(taxonomy: Taxonomy): void {
  if (!Number.isInteger(taxonomy.version) || taxonomy.version < 1) {
    throw new Error('taxonomy version must be positive');
  }
  const anchorIds = new Set<string>();
  const names = new Set<string>();
  for (const item of taxonomy.anchors) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.id)) {
      throw new Error(`invalid anchor id '${item.id}'`);
    }
    if (anchorIds.has(item.id)) throw new Error(`duplicate anchor id '${item.id}'`);
    anchorIds.add(item.id);
    for (const name of itemNames(item)) {
      const key = normalize(name, { caseInsensitive: true, trim: true });
      if (names.has(key)) throw new Error(`anchor label '${key}' is shared`);
      names.add(key);
    }
  }
  const tagIds = new Set<string>();
  for (const item of taxonomy.tags) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.id)) {
      throw new Error(`invalid tag id '${item.id}'`);
    }
    if (tagIds.has(item.id)) throw new Error(`duplicate tag id '${item.id}'`);
    tagIds.add(item.id);
  }
  if (!anchorIds.has('general')) {
    throw new Error("taxonomy must define a 'general' anchor");
  }
  const fanfiction = taxonomy.tags.find(item => item.id === 'fanfiction');
  if (fanfiction?.route !== 'fanfic') {
    throw new Error("the 'fanfiction' tag must use route 'fanfic'");
  }
}

export function mapRaw(
  raw: string[],
  taxonomy: Taxonomy,
  crosswalk: Crosswalk,
): Mapped {
  const options = optionsFor(crosswalk);
  const anchorOrder = new Map(
    taxonomy.anchors.map((item, index) => [item.id, index] as const),
  );
  const tagRoutes = new Map(
    taxonomy.tags
      .filter(item => item.route)
      .map(item => [item.id, item.route as string] as const),
  );
  const anchorNames = new Map<string, string>();
  const tagNames = new Map<string, string>();
  for (const item of taxonomy.anchors) {
    for (const name of itemNames(item)) {
      anchorNames.set(normalize(name, options), item.id);
    }
  }
  for (const item of taxonomy.tags) {
    for (const name of itemNames(item)) {
      tagNames.set(normalize(name, options), item.id);
    }
  }

  const wildcard = crosswalk.rules.find(rule => rule.raw === '*');
  const candidates: { anchor: string; weight: number; order: number }[] = [];
  const tags = new Set<string>();

  raw.forEach((input, order) => {
    const key = normalize(input, options);
    if (!key) return;

    const rule = crosswalk.rules.find(candidate => {
      if (candidate.raw === '*') return false;
      return rawValues(candidate.raw).some(
        value => normalize(value, options) === key,
      );
    });

    if (rule) {
      const anchor = effectiveAnchor(rule);
      if (anchor) {
        candidates.push({ anchor, weight: rule.weight ?? 0, order });
      }
      for (const tag of rule.tags ?? []) tags.add(tag);
      return;
    }

    let matched = false;
    const anchor = anchorNames.get(key);
    if (anchor) {
      candidates.push({ anchor, weight: 0, order });
      matched = true;
    }
    const tag = tagNames.get(key);
    if (tag) {
      tags.add(tag);
      matched = true;
    }
    if (matched) return;

    if (wildcard) {
      const wildcardAnchor = effectiveAnchor(wildcard);
      if (wildcardAnchor) {
        candidates.push({ anchor: wildcardAnchor, weight: -1000, order });
      }
      for (const wildcardTag of wildcard.tags ?? []) tags.add(wildcardTag);
    }
  });

  candidates.sort((left, right) => {
    if (left.weight !== right.weight) return right.weight - left.weight;
    if (left.order !== right.order) return left.order - right.order;
    const leftOrder = anchorOrder.get(left.anchor) ?? Number.MAX_SAFE_INTEGER;
    const rightOrder = anchorOrder.get(right.anchor) ?? Number.MAX_SAFE_INTEGER;
    if (leftOrder !== rightOrder) return leftOrder - rightOrder;
    return left.anchor.localeCompare(right.anchor);
  });

  const anchor = candidates[0]?.anchor ?? 'general';
  const sortedTags = [...tags].sort();
  const routes = new Set(
    sortedTags
      .map(tag => tagRoutes.get(tag))
      .filter((route): route is string => Boolean(route)),
  );
  if (routes.size > 1) {
    throw new Error('tags route to conflicting spaces');
  }

  return {
    anchor,
    tags: sortedTags,
    space: routes.has('fanfic') ? 'fanfiction' : 'novel',
  };
}

async function fetchVerified(url: string, expected: string): Promise<string> {
  const response = await fetch(url, {
    headers: { pragma: 'no-cache', 'cache-control': 'no-cache' },
  });
  if (!response.ok) throw new Error(`Asset returned ${response.status}.`);
  const text = await response.text();
  if (expected) {
    const actual = sha256Hex(utf8Bytes(text));
    if (actual.toLowerCase() !== expected.toLowerCase()) {
      throw new Error('Source classification failed its integrity check.');
    }
  }
  return text;
}

export async function loadTaxonomy(url: string, sha256: string): Promise<Taxonomy> {
  const key = `${url}#${sha256}`;
  let task = taxonomyCache.get(key);
  if (!task) {
    task = (async () => {
      const text = await fetchVerified(url, sha256);
      const taxonomy = JSON.parse(text) as Taxonomy;
      validateTaxonomy(taxonomy);
      return taxonomy;
    })();
    taxonomyCache.set(key, task);
    task.catch(() => taxonomyCache.delete(key));
  }
  return task;
}

export async function loadCrosswalk(
  source: SourcePlugin,
  taxonomy: Taxonomy,
): Promise<Crosswalk> {
  const key = source.crosswalkUrl;
  let task = crosswalkCache.get(key);
  if (!task) {
    task = (async () => {
      const text = await fetchVerified(source.crosswalkUrl, source.crosswalkSha256);
      const crosswalk = JSON.parse(text) as Crosswalk;
      if (crosswalk.pluginId !== source.id) {
        throw new Error('Crosswalk does not match this source.');
      }
      for (const rule of crosswalk.rules) {
        const anchor = effectiveAnchor(rule);
        if (
          anchor &&
          !taxonomy.anchors.some(item => item.id === anchor)
        ) {
          throw new Error(`Crosswalk names unknown anchor '${anchor}'.`);
        }
        for (const tag of rule.tags ?? []) {
          if (!taxonomy.tags.some(item => item.id === tag)) {
            throw new Error(`Crosswalk names unknown tag '${tag}'.`);
          }
        }
      }
      return crosswalk;
    })();
    crosswalkCache.set(key, task);
    task.catch(() => crosswalkCache.delete(key));
  }
  return task;
}

export async function classify(
  source: SourcePlugin,
  taxonomy: Taxonomy,
  labels: string[],
): Promise<Mapped> {
  const crosswalk = await loadCrosswalk(source, taxonomy);
  return mapRaw(labels, taxonomy, crosswalk);
}
