import catalogSeed from './catalog.seed.json';
import classicsSeed from './classics.seed.json';
import type { Book, CatalogPayload, ExploreFilters, SortKey } from './types';

const catalog = catalogSeed as unknown as CatalogPayload;
const classics = classicsSeed as unknown as CatalogPayload;

export const CATALOG_GENERATED_AT = catalog.generatedAt;
export const CATALOG_CREDIT =
  'Metadata from MangaUpdates. Texts from Standard Ebooks.';

export const BOOKS: Book[] = [...classics.books, ...catalog.books];

export const READABLE_BOOKS = BOOKS.filter(
  book => (book.chapterContent?.length ?? 0) > 0,
);

const byId = new Map(BOOKS.map(book => [book.id, book]));

export function getBook(id: string | undefined): Book | undefined {
  if (!id) return undefined;
  return byId.get(id);
}

export function isReadable(book: Book | undefined): boolean {
  return Boolean(book?.chapterContent?.length);
}

const normalize = (value: string) =>
  value
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '');

export function sameGenre(a: string, b: string): boolean {
  const left = normalize(a);
  const right = normalize(b);
  return left === right || left.includes(right) || right.includes(left);
}

export function matchesGenre(book: Book, genre: string | null): boolean {
  if (!genre) return true;
  return book.genres.some(item => sameGenre(item, genre));
}

export function genreCount(genre: string): number {
  return BOOKS.filter(book => book.kind !== 'fanfiction' && matchesGenre(book, genre)).length;
}

const timestamp = (value: string | null | undefined) => {
  if (!value) return 0;
  const time = Date.parse(value);
  return Number.isNaN(time) ? 0 : time;
};

export function sortBooks(books: Book[], key: SortKey): Book[] {
  const copy = [...books];
  switch (key) {
    case 'rating':
      return copy.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
    case 'popularity':
      return copy.sort((a, b) => b.popularity - a.popularity);
    case 'updated':
      return copy.sort((a, b) => timestamp(b.lastUpdated) - timestamp(a.lastUpdated));
    case 'newest':
      return copy.sort((a, b) => (b.year ?? 0) - (a.year ?? 0));
    case 'shortest':
      return copy.sort((a, b) => a.chapters - b.chapters);
    case 'longest':
      return copy.sort((a, b) => b.chapters - a.chapters);
    case 'title':
      return copy.sort((a, b) => a.title.localeCompare(b.title));
    case 'recommended':
    default:
      return copy.sort((a, b) => {
        const score = (book: Book) =>
          (book.rating ?? 0) * 1.4 + Math.log10(book.popularity + 10) * 0.35;
        return score(b) - score(a);
      });
  }
}

export function filterBooks(
  books: Book[],
  filters: ExploreFilters,
  sort: SortKey,
): Book[] {
  return sortBooks(
    books.filter(book => {
      if (!matchesGenre(book, filters.genre)) return false;
      if (filters.status === 'completed' && !book.completed) return false;
      if (filters.status === 'ongoing' && book.completed) return false;
      if (filters.status === 'hiatus' && !/hiatus/i.test(book.status)) return false;
      if (book.chapters < filters.minChapters) return false;
      if ((book.rating ?? 0) < filters.minRating) return false;
      return true;
    }),
    sort,
  );
}

export function searchBooks(query: string, limit = 40): Book[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return [];
  const tokens = needle.split(/\s+/).filter(Boolean);

  return BOOKS.map(book => {
    const haystack = [
      book.title,
      ...book.altTitles,
      book.author,
      ...book.genres,
      ...book.tags,
    ]
      .join(' ')
      .toLowerCase();

    let score = 0;
    for (const token of tokens) {
      if (!haystack.includes(token)) return { book, score: -1 };
      if (book.title.toLowerCase().startsWith(token)) score += 6;
      else if (book.title.toLowerCase().includes(token)) score += 4;
      else if (book.author.toLowerCase().includes(token)) score += 2;
      else score += 1;
    }
    score += (book.rating ?? 0) / 10;
    return { book, score };
  })
    .filter(item => item.score >= 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(item => item.book);
}

export function recommendationsFor(
  favoriteGenres: string[],
  limit = 12,
): Book[] {
  const scored = BOOKS.filter(book => book.kind !== 'fanfiction').map(book => {
    const overlap = book.genres.reduce(
      (total, genre) =>
        total + (favoriteGenres.some(favorite => sameGenre(genre, favorite)) ? 1 : 0),
      0,
    );
    const score =
      overlap * 2.4 +
      (book.rating ?? 0) +
      Math.log10(book.popularity + 10) * 0.2;
    return { book, score };
  });

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(item => item.book);
}

export const TRENDING = sortBooks(
  BOOKS.filter(book => book.kind !== 'fanfiction'),
  'popularity',
).slice(0, 14);

export const COMPLETED = sortBooks(
  BOOKS.filter(book => book.completed && book.kind !== 'fanfiction'),
  'rating',
).slice(0, 14);

export const FRESHLY_UPDATED = sortBooks(
  BOOKS.filter(book => book.lastUpdated),
  'updated',
).slice(0, 14);

export const NEW_ARRIVALS = sortBooks(
  BOOKS.filter(book => book.kind !== 'fanfiction'),
  'newest',
).slice(0, 14);

export const TOP_RATED = sortBooks(
  BOOKS.filter(book => book.kind !== 'fanfiction'),
  'rating',
).slice(0, 14);

export const FANFICTION: Book[] = BOOKS.filter(
  book => book.kind === 'fanfiction',
);

export const HERO_BOOK =
  getBook('classic:the-time-machine') ?? READABLE_BOOKS[0] ?? BOOKS[0];

export function formatChapters(count: number): string {
  if (!count) return 'Chapters unknown';
  if (count >= 1000) {
    return `${(count / 1000).toFixed(count >= 10000 ? 0 : 1)}k chapters`;
  }
  return `${count} ${count === 1 ? 'chapter' : 'chapters'}`;
}

export function formatRating(rating: number | null): string {
  if (!rating) return 'Unrated';
  return rating.toFixed(1);
}

export function readingStatusLabel(book: Book): string {
  if (book.completed) return 'Completed';
  if (/ongoing|releasing|publishing/i.test(book.status)) return 'Ongoing';
  if (/hiatus/i.test(book.status)) return 'On hiatus';
  return book.status || 'Status unknown';
}

export function relativeUpdate(value: string | null): string {
  if (!value) return 'Update time unknown';
  const time = timestamp(value);
  if (!time) return 'Update time unknown';
  const diff = Date.now() - time;
  const hours = Math.round(diff / 3_600_000);
  if (hours < 1) return 'Updated just now';
  if (hours < 24) return `Updated ${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 8) return `Updated ${days}d ago`;
  return `Updated ${new Date(time).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  })}`;
}

export function initialsFor(book: Book): string {
  return book.title
    .replace(/[^\p{L}\p{N} ]/gu, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(word => word[0])
    .join('')
    .toUpperCase();
}
