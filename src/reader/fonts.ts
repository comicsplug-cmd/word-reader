import type { ReaderFontId } from '@/store/useSettings';

export interface ReaderFont {
  id: ReaderFontId;
  label: string;
  family: string;
}

/**
 * Names only — the picker never describes a face as "similar to" another.
 * Gelasio stands on its own because Georgia cannot be bundled on Android.
 */
export const READER_FONTS: ReaderFont[] = [
  { id: 'eb-garamond', label: 'EB Garamond', family: 'EBGaramond_400Regular' },
  { id: 'literata', label: 'Literata', family: 'Literata_400Regular' },
  { id: 'gelasio', label: 'Gelasio', family: 'Gelasio_400Regular' },
  { id: 'source-serif', label: 'Source Serif 4', family: 'SourceSerif4_400Regular' },
  {
    id: 'atkinson',
    label: 'Atkinson Hyperlegible',
    family: 'AtkinsonHyperlegible_400Regular',
  },
];

export function readerFont(id: ReaderFontId): ReaderFont {
  return READER_FONTS.find(font => font.id === id) ?? READER_FONTS[1];
}
