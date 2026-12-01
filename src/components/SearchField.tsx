import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Search, X } from 'lucide-react-native';
import { fonts, radius, useWordStyles, type Palette } from '@/theme';

interface SearchFieldProps {
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  autoFocus?: boolean;
  onSubmit?: () => void;
}

export function SearchField({
  value,
  onChangeText,
  placeholder = 'Search titles, authors, moods',
  autoFocus,
  onSubmit,
}: SearchFieldProps) {
  const { palette, styles } = useWordStyles(makeStyles);

  return (
    <View style={styles.wrap}>
      <Search size={18} color={palette.inkMuted} strokeWidth={2} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={palette.inkFaint}
        style={styles.input}
        autoFocus={autoFocus}
        returnKeyType="search"
        onSubmitEditing={onSubmit}
        autoCorrect={false}
        autoCapitalize="none"
      />
      {value ? (
        <Pressable
          onPress={() => onChangeText('')}
          hitSlop={10}
          style={({ pressed }) => pressed && styles.pressed}
        >
          <X size={17} color={palette.inkMuted} />
        </Pressable>
      ) : null}
    </View>
  );
}

const makeStyles = (palette: Palette) => StyleSheet.create({
  wrap: {
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 15,
    borderRadius: radius.pill,
    backgroundColor: palette.card,
    borderWidth: 1,
    borderColor: palette.line,
  },
  input: {
    flex: 1,
    fontFamily: fonts.ui,
    fontSize: 15,
    color: palette.ink,
    paddingVertical: 0,
  },
  pressed: {
    opacity: 0.6,
  },
});
