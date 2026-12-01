import { Platform, StyleSheet, Text, View } from 'react-native';
import { fonts, useWordStyles, type Palette } from '@/theme';

interface WordmarkProps {
  size?: 'sm' | 'md' | 'lg';
  showName?: boolean;
  tone?: 'ink' | 'cream';
}

const sizes = {
  sm: 26,
  md: 32,
  lg: 44,
} as const;

export function Wordmark({
  size = 'md',
  showName = true,
  tone = 'ink',
}: WordmarkProps) {
  const { palette, styles } = useWordStyles(makeStyles);

  const tile = sizes[size];
  return (
    <View style={styles.row}>
      <View
        style={[
          styles.tile,
          {
            width: tile,
            height: tile,
            borderRadius: tile * 0.3,
            backgroundColor: tone === 'ink' ? palette.ink : palette.cream,
          },
        ]}
      >
        <Text
          style={[
            styles.glyph,
            {
              fontSize: tile * 0.58,
              color: tone === 'ink' ? palette.cream : palette.ink,
              lineHeight: tile * 0.72,
            },
          ]}
        >
          言
        </Text>
      </View>
      {showName ? (
        <Text
          style={[
            styles.word,
            {
              color: tone === 'ink' ? palette.ink : palette.cream,
              fontSize: size === 'sm' ? 16 : size === 'md' ? 19 : 26,
            },
          ]}
        >
          WORD
        </Text>
      ) : null}
    </View>
  );
}

export function GlyphMark({ size = 72 }: { size?: number }) {
  const { palette, styles } = useWordStyles(makeStyles);

  return (
    <View
      style={[
        styles.glyphTile,
        {
          width: size,
          height: size,
          borderRadius: size * 0.3,
        },
      ]}
    >
      <Text style={[styles.glyph, { fontSize: size * 0.52, color: palette.onInverseSurface }]}>
        言
      </Text>
    </View>
  );
}

const makeStyles = (palette: Palette) => StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  tile: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  glyph: {
    fontFamily: Platform.select({
      android: 'serif',
      ios: 'Songti SC',
      default: 'Georgia, serif',
    }),
    fontWeight: '600',
    includeFontPadding: false,
    textAlign: 'center',
  },
  word: {
    fontFamily: fonts.display,
    letterSpacing: 2.2,
  },
  glyphTile: {
    backgroundColor: palette.inverseSurface,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
