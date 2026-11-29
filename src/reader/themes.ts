import type { ReaderThemeId } from '@/store/useSettings';

export interface ReaderTheme {
  id: ReaderThemeId;
  name: string;
  background: string;
  text: string;
  muted: string;
  rule: string;
  chrome: string;
  chromeText: string;
  accent: string;
  dark: boolean;
}

export const READER_THEMES: ReaderTheme[] = [
  {
    id: 'paper',
    name: 'Paper',
    background: '#F7F2E9',
    text: '#2A2118',
    muted: '#8A7A66',
    rule: 'rgba(42, 33, 24, 0.14)',
    chrome: '#FFFDF8',
    chromeText: '#2A2118',
    accent: '#B84A2B',
    dark: false,
  },
  {
    id: 'sepia',
    name: 'Sepia',
    background: '#F0E2C8',
    text: '#43331E',
    muted: '#927B58',
    rule: 'rgba(67, 51, 30, 0.16)',
    chrome: '#F7EBD5',
    chromeText: '#43331E',
    accent: '#A8502E',
    dark: false,
  },
  {
    id: 'mist',
    name: 'Mist',
    background: '#EDF1F1',
    text: '#263033',
    muted: '#7D898B',
    rule: 'rgba(38, 48, 51, 0.14)',
    chrome: '#F7FAFA',
    chromeText: '#263033',
    accent: '#9F4B34',
    dark: false,
  },
  {
    id: 'sage',
    name: 'Sage',
    background: '#E8ECDF',
    text: '#2E3427',
    muted: '#7C856F',
    rule: 'rgba(46, 52, 39, 0.14)',
    chrome: '#F0F3E9',
    chromeText: '#2E3427',
    accent: '#8F4A2E',
    dark: false,
  },
  {
    id: 'slate',
    name: 'Slate',
    background: '#232830',
    text: '#E9E3D8',
    muted: '#9CA3AA',
    rule: 'rgba(233, 227, 216, 0.14)',
    chrome: '#2C323B',
    chromeText: '#E9E3D8',
    accent: '#E08A64',
    dark: true,
  },
  {
    id: 'midnight',
    name: 'Midnight',
    background: '#16130F',
    text: '#E8DECC',
    muted: '#9B8F7B',
    rule: 'rgba(232, 222, 204, 0.13)',
    chrome: '#201B15',
    chromeText: '#E8DECC',
    accent: '#D6835C',
    dark: true,
  },
];

export function resolveReaderTheme(
  id: ReaderThemeId,
  customBackground: string,
  customText: string,
): ReaderTheme {
  if (id === 'custom') {
    return {
      id: 'custom',
      name: 'Custom',
      background: customBackground,
      text: customText,
      muted: customText,
      rule: 'rgba(120, 110, 96, 0.28)',
      chrome: customBackground,
      chromeText: customText,
      accent: '#B84A2B',
      dark: isDarkColor(customBackground),
    };
  }
  return READER_THEMES.find(theme => theme.id === id) ?? READER_THEMES[0];
}

export function isDarkColor(hex: string): boolean {
  const match = hex.replace('#', '');
  if (match.length !== 6) return false;
  const r = parseInt(match.slice(0, 2), 16);
  const g = parseInt(match.slice(2, 4), 16);
  const b = parseInt(match.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 < 128;
}
