import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { Check } from 'lucide-react-native';
import { fonts, radius, useWordStyles, type Palette } from '@/theme';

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
  const { palette, styles } = useWordStyles(makeStyles);

  const selectedLabel = tone === 'ember' ? styles.labelOnEmber : styles.labelSelected;
  const checkColor = tone === 'ember' ? palette.onAccent : palette.onInverseSurface;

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
      {selected ? <Check size={12} color={checkColor} strokeWidth={3} /> : null}
      <Text style={[styles.label, selected && selectedLabel]}>{label}</Text>
      {typeof count === 'number' ? (
        <Text style={[styles.count, selected && selectedLabel]}>{count}</Text>
      ) : null}
    </Pressable>
  );
}

const makeStyles = (palette: Palette) => StyleSheet.create({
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
    backgroundColor: palette.inverseSurface,
    borderColor: palette.inverseSurface,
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
    color: palette.onInverseSurface,
  },
  labelOnEmber: {
    color: palette.onAccent,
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
