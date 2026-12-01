import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { GlyphMark } from './Brand';
import { fonts, useWordStyles, type Palette } from '@/theme';

interface EmptyStateProps {
  title: string;
  description: string;
  action?: ReactNode;
  compact?: boolean;
}

export function EmptyState({ title, description, action, compact }: EmptyStateProps) {
  const { styles } = useWordStyles(makeStyles);

  return (
    <View style={[styles.wrap, compact && styles.compact]}>
      <GlyphMark size={compact ? 42 : 58} />
      <Text style={[styles.title, compact && styles.titleCompact]}>{title}</Text>
      <Text style={styles.description}>{description}</Text>
      {action}
    </View>
  );
}

const makeStyles = (palette: Palette) => StyleSheet.create({
  wrap: {
    alignItems: 'center',
    paddingVertical: 34,
    paddingHorizontal: 24,
    gap: 10,
    borderRadius: 22,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: palette.lineStrong,
    backgroundColor: 'rgba(255, 253, 248, 0.6)',
  },
  compact: {
    paddingVertical: 24,
  },
  title: {
    fontFamily: fonts.display,
    fontSize: 21,
    color: palette.ink,
    textAlign: 'center',
    marginTop: 4,
  },
  titleCompact: {
    fontSize: 18,
  },
  description: {
    fontFamily: fonts.ui,
    fontSize: 13,
    lineHeight: 19,
    color: palette.inkMuted,
    textAlign: 'center',
    maxWidth: 300,
    marginBottom: 4,
  },
});
