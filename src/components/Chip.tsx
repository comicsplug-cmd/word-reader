import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Check } from 'lucide-react-native';
import { fonts, palette, radius } from '@/theme';

interface ChipProps {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  count?: number;
  icon?: ReactNode;
  tone?: 'default' | 'ember';
}

export function Chip({
  label,
  selected = false,
  onPress,
  count,
  icon,
  tone = 'default',
}: ChipProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [
        styles.chip,
        selected && (tone === 'ember' ? styles.selectedEmber : styles.selected),
        pressed && styles.pressed,
      ]}
    >
      {icon}
      {selected ? <Check size={12} color={palette.cream} strokeWidth={3} /> : null}
      <Text style={[styles.label, selected && styles.labelSelected]}>{label}</Text>
      {typeof count === 'number' ? (
        <Text style={[styles.count, selected && styles.labelSelected]}>{count}</Text>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    height: 36,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: palette.line,
    backgroundColor: palette.card,
  },
  selected: {
    backgroundColor: palette.ink,
    borderColor: palette.ink,
  },
  selectedEmber: {
    backgroundColor: palette.ember,
    borderColor: palette.ember,
  },
  label: {
    fontFamily: fonts.uiMedium,
    fontSize: 13,
    color: palette.inkSoft,
  },
  labelSelected: {
    color: palette.cream,
  },
  count: {
    fontFamily: fonts.ui,
    fontSize: 11,
    color: palette.inkFaint,
  },
  pressed: {
    opacity: 0.7,
  },
});
