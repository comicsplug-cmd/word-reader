import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export type ReaderFontId =
  | 'eb-garamond'
  | 'literata'
  | 'gelasio'
  | 'source-serif'
  | 'atkinson';

export type AppearanceMode = 'system' | 'light' | 'dark';

export type ReaderThemeId =
  | 'paper'
  | 'sepia'
  | 'mist'
  | 'sage'
  | 'slate'
  | 'midnight'
  | 'custom';

export interface VaultDownload {
  chapters: number;
  downloadedAt: number;
  folderName: string;
}

interface SettingsState {
  fontId: ReaderFontId;
  fontSize: number;
  lineHeight: number;
  letterSpacing: number;
  paragraphSpacing: number;
  margin: number;
  themeId: ReaderThemeId;
  themeAuto: boolean;
  customBackground: string;
  customText: string;
  justify: boolean;
  vaultUri: string | null;
  vaultName: string | null;
  downloads: Record<string, VaultDownload>;
  appearance: AppearanceMode;
  setReader: (patch: Partial<ReaderSettingsPatch>) => void;
  resetReader: () => void;
  setAppearance: (mode: AppearanceMode) => void;
  setVault: (uri: string | null, name: string | null) => void;
  recordDownload: (bookId: string, chapters: number, folderName: string) => void;
}

export interface ReaderSettingsPatch {
  fontId: ReaderFontId;
  fontSize: number;
  lineHeight: number;
  letterSpacing: number;
  paragraphSpacing: number;
  margin: number;
  themeId: ReaderThemeId;
  themeAuto: boolean;
  customBackground: string;
  customText: string;
  justify: boolean;
}

const DEFAULTS: ReaderSettingsPatch = {
  fontId: 'literata',
  fontSize: 20,
  lineHeight: 1.72,
  letterSpacing: 0,
  paragraphSpacing: 18,
  margin: 26,
  themeId: 'paper',
  themeAuto: true,
  customBackground: '#F7F2E9',
  customText: '#211B16',
  justify: false,
};

export const useSettings = create<SettingsState>()(
  persist(
    set => ({
      ...DEFAULTS,
      appearance: 'system',
      vaultUri: null,
      vaultName: null,
      downloads: {},

      setReader: patch => set(patch),

      resetReader: () => set(DEFAULTS),

      setAppearance: mode => set({ appearance: mode }),

      setVault: (uri, name) => set({ vaultUri: uri, vaultName: name }),

      recordDownload: (bookId, chapters, folderName) =>
        set(state => ({
          downloads: {
            ...state.downloads,
            [bookId]: {
              chapters,
              folderName,
              downloadedAt: Date.now(),
            },
          },
        })),
    }),
    {
      name: 'word-settings-v1',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
