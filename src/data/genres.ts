export interface Genre {
  name: string;
  slug: string;
  blurb: string;
}

export const FEATURED_GENRES: Genre[] = [
  { name: 'Fantasy', slug: 'fantasy', blurb: 'Other worlds, old magic' },
  { name: 'Romance', slug: 'romance', blurb: 'Slow burns and sharp turns' },
  { name: 'Action', slug: 'action', blurb: 'Momentum, stakes, steel' },
  { name: 'Sci-Fi', slug: 'sci-fi', blurb: 'Tomorrow, imagined' },
  { name: 'Mystery', slug: 'mystery', blurb: 'Clues in the margins' },
  { name: 'Historical', slug: 'historical', blurb: 'The past, rewritten' },
  { name: 'Drama', slug: 'drama', blurb: 'Hearts under pressure' },
  { name: 'Slice of Life', slug: 'slice-of-life', blurb: 'Small, quiet, true' },
  { name: 'Horror', slug: 'horror', blurb: 'Something in the dark' },
  { name: 'Adventure', slug: 'adventure', blurb: 'Farther than the map' },
  { name: 'Comedy', slug: 'comedy', blurb: 'A little levity' },
  { name: 'Martial Arts', slug: 'martial-arts', blurb: 'Discipline and power' },
];

export const FANFICTION_GENRES: Genre[] = [
  { name: 'Romance', slug: 'romance', blurb: 'Shipping and slow burns' },
  { name: 'Angst', slug: 'angst', blurb: 'Beautiful hurt' },
  { name: 'Fluff', slug: 'fluff', blurb: 'Soft and warm' },
  { name: 'Hurt/Comfort', slug: 'hurt-comfort', blurb: 'Patch them up' },
  { name: 'Fix-It', slug: 'fix-it', blurb: 'A better ending' },
  { name: 'Alternate Universe', slug: 'alternate-universe', blurb: 'Same faces, new world' },
  { name: 'Mystery', slug: 'mystery', blurb: 'Case fic and clues' },
  { name: 'Found Family', slug: 'found-family', blurb: 'Chosen kin' },
];
