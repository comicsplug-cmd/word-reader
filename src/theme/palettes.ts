/**
 * WORD colour system.
 *
 * Two complete palettes share one key set, so a screen never needs to branch on
 * the scheme: it asks for `palette.ink` and gets the right ink for the ground it
 * is drawn on.
 *
 * Three tokens are deliberately scheme-independent because they describe
 * *inverted chrome* rather than a light/dark role:
 *
 * - `night` / `cream`  — the always-dark hero cards and the light type on them.
 * - `inverseSurface` / `onInverseSurface` — the primary pill (button, chip,
 *   segmented control). In light it is a dark pill with light type; in dark it
 *   flips to a light pill with dark type.
 * - `inkOnCream` — type sitting on a `cream` CTA that lives inside a dark card.
 */

export const lightPalette = {
  paper: '#F7F2E9',
  paperDeep: '#EFE6D7',
  card: '#FFFDF8',
  cardMuted: '#FAF5EC',
  ink: '#211B16',
  inkSoft: '#574C40',
  inkMuted: '#8D8070',
  inkFaint: '#B4A999',
  line: 'rgba(33, 27, 22, 0.10)',
  lineStrong: 'rgba(33, 27, 22, 0.18)',
  ember: '#B84A2B',
  emberDeep: '#8F341D',
  emberSoft: '#F4DED3',
  emberMist: '#FBEDE6',
  moss: '#5D6A50',
  mossSoft: '#E5E8DB',
  gold: '#B4853F',
  goldSoft: '#F2E7CF',
  night: '#15110D',
  nightSoft: '#211A14',
  cream: '#FFF7EA',
  white: '#FFFFFF',
  danger: '#A63A2C',

  inverseSurface: '#211B16',
  onInverseSurface: '#FFF7EA',
  inkOnCream: '#211B16',
  onAccent: '#FFF7EA',
  scrim: 'rgba(21, 17, 13, 0.45)',
} as const;

export type Palette = { [K in keyof typeof lightPalette]: string };

export const darkPalette: Palette = {
  paper: '#14110E',
  paperDeep: '#0E0C0A',
  card: '#1D1915',
  cardMuted: '#181410',
  ink: '#F2EADE',
  inkSoft: '#C3B6A4',
  inkMuted: '#958777',
  inkFaint: '#6B6052',
  line: 'rgba(242, 234, 222, 0.10)',
  lineStrong: 'rgba(242, 234, 222, 0.18)',
  ember: '#C25634',
  emberDeep: '#F0A084',
  emberSoft: '#3A241C',
  emberMist: '#281A14',
  moss: '#94A681',
  mossSoft: '#232A1E',
  gold: '#D8A860',
  goldSoft: '#33291A',
  night: '#0B0908',
  nightSoft: '#171310',
  cream: '#FFF7EA',
  white: '#FFFFFF',
  danger: '#E8795F',

  inverseSurface: '#F2EADE',
  onInverseSurface: '#14110E',
  inkOnCream: '#211B16',
  onAccent: '#FFF7EA',
  scrim: 'rgba(0, 0, 0, 0.62)',
};

/** Kept so `palette` keeps meaning "the light palette" in non-reactive code. */
export const palette = lightPalette;

/** `#RRGGBB` → `rgba(r, g, b, alpha)`, for fades that follow the palette. */
export function withAlpha(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map(c => c + c)
          .join('')
      : clean;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
