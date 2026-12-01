import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import { useSettings, type AppearanceMode } from '@/store/useSettings';
import { darkPalette, lightPalette, type Palette } from './palettes';

export type Scheme = 'light' | 'dark';

interface ThemeValue {
  scheme: Scheme;
  palette: Palette;
  mode: AppearanceMode;
  setMode: (mode: AppearanceMode) => void;
}

const ThemeContext = createContext<ThemeValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const mode = useSettings(state => state.appearance);
  const setMode = useSettings(state => state.setAppearance);

  const scheme: Scheme =
    mode === 'system' ? (system === 'dark' ? 'dark' : 'light') : mode;

  const value = useMemo<ThemeValue>(
    () => ({
      scheme,
      palette: scheme === 'dark' ? darkPalette : lightPalette,
      mode,
      setMode,
    }),
    [scheme, mode, setMode],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

function useThemeValue(): ThemeValue {
  const value = useContext(ThemeContext);
  if (!value) {
    throw new Error('useTheme must be used inside <ThemeProvider>');
  }
  return value;
}

/** The active palette for the current scheme. */
export function useTheme(): Palette {
  return useThemeValue().palette;
}

export function useScheme(): Scheme {
  return useThemeValue().scheme;
}

export function useAppearance() {
  const { mode, setMode } = useThemeValue();
  return { mode, setMode };
}

/**
 * Builds the screen's stylesheet for the active palette.
 *
 * `factory` must be declared at module scope so the memo stays stable across
 * renders; only the palette changes when the scheme flips.
 */
export function useWordStyles<T>(
  factory: (palette: Palette) => T,
): { palette: Palette; styles: T } {
  const palette = useTheme();
  const styles = useMemo(() => factory(palette), [factory, palette]);
  return { palette, styles };
}
