import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight } from 'lucide-react-native';
import { fonts, useWordStyles, type Palette } from '@/theme';

interface SectionHeaderProps {
  title: string;
  eyebrow?: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
  right?: ReactNode;
}

export function SectionHeader({
  title,
  eyebrow,
  subtitle,
  actionLabel,
  onAction,
  right,
}: SectionHeaderProps) {
  const { palette, styles } = useWordStyles(makeStyles);

  return (
    <View style={styles.wrap}>
      <View style={styles.textBlock}>
        {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      {right}
      {actionLabel && onAction ? (
        <Pressable
          onPress={onAction}
          hitSlop={10}
          style={({ pressed }) => [styles.action, pressed && styles.pressed]}
        >
          <Text style={styles.actionText}>{actionLabel}</Text>
          <ArrowRight size={14} color={palette.emberDeep} strokeWidth={2.4} />
        </Pressable>
      ) : null}
    </View>
  );
}

const makeStyles = (palette: Palette) => StyleSheet.create({
  wrap: {
    paddingHorizontal: 20,
    marginBottom: 14,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 12,
  },
  textBlock: {
    flexShrink: 1,
  },
  eyebrow: {
    fontFamily: fonts.uiSemi,
    fontSize: 10.5,
    letterSpacing: 1.8,
    textTransform: 'uppercase',
    color: palette.emberDeep,
    marginBottom: 5,
  },
  title: {
    fontFamily: fonts.display,
    fontSize: 23,
    lineHeight: 28,
    color: palette.ink,
  },
  subtitle: {
    fontFamily: fonts.ui,
    fontSize: 13,
    lineHeight: 18,
    color: palette.inkMuted,
    marginTop: 3,
  },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingBottom: 3,
  },
  actionText: {
    fontFamily: fonts.uiSemi,
    fontSize: 13,
    color: palette.emberDeep,
  },
  pressed: {
    opacity: 0.6,
  },
});
