export type BookKind = 'novel' | 'fanfiction' | 'classic';

export interface Chapter {
  title: string;
  paragraphs: string[];
}

export interface Book {
  id: string;
  provider: string;
  providerId: string;
  kind: BookKind;
  title: string;
  altTitles: string[];
  author: string;
  description: string;
  cover: string | null;
  genres: string[];
  tags: string[];
  year: number | null;
  rating: number | null;
  votes: number;
  chapters: number;
  status: string;
  completed: boolean;
  licensed: boolean;
  publisher: string | null;
  sourceUrl: string | null;
  lastUpdated: string | null;
  popularity: number;
  recommendations: string[];
  chapterContent?: Chapter[];
}

export interface CatalogPayload {
  version: number;
  generatedAt: string;
  provider?: {
    id: string;
    name: string;
    url: string;
    credit: string;
  };
  credit?: string;
  books: Book[];
}

export type SortKey =
  | 'recommended'
  | 'rating'
  | 'popularity'
  | 'updated'
  | 'newest'
  | 'shortest'
  | 'longest'
  | 'title';

export interface ExploreFilters {
  status: 'any' | 'ongoing' | 'completed' | 'hiatus';
  minChapters: 0 | 50 | 100 | 250 | 500;
  minRating: 0 | 7.5 | 8 | 8.3;
  genre: string | null;
}
