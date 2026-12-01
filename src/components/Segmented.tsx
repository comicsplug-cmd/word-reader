import { Pressable, StyleSheet, Text, View } from 'react-native';
import { fonts, radius, useWordStyles, type Palette } from '@/theme';

interface SegmentedProps<T extends string> {
  value: T;
  options: Array<{ value: T; label: string }>;
  onChange: (value: T) => void;
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
}: SegmentedProps<T>) {
  const { styles } = useWordStyles(makeStyles);

  return (
    <View style={styles.wrap}>
      {options.map(option => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            style={({ pressed }) => [
              styles.segment,
              selected && styles.selected,
              pressed && styles.pressed,
            ]}
          >
            <Text style={[styles.label, selected && styles.labelSelected]}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const makeStyles = (palette: Palette) => StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: radius.pill,
    backgroundColor: palette.paperDeep,
    borderWidth: 1,
    borderColor: palette.line,
  },
  segment: {
    flex: 1,
    height: 38,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selected: {
    backgroundColor: palette.inverseSurface,
  },
  label: {
    fontFamily: fonts.uiSemi,
    fontSize: 13.5,
    color: palette.inkMuted,
  },
  labelSelected: {
    color: palette.onInverseSurface,
  },
  pressed: {
    opacity: 0.75,
  },
});
