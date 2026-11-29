import type { ReactNode } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { palette } from '@/theme';

interface IconButtonProps {
  icon: ReactNode;
  onPress: () => void;
  accessibilityLabel: string;
  variant?: 'card' | 'ghost' | 'ink';
  size?: number;
}

export function IconButton({
  icon,
  onPress,
  accessibilityLabel,
  variant = 'card',
  size = 42,
}: IconButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      hitSlop={6}
      style={({ pressed }) => [
        styles.base,
        { width: size, height: size, borderRadius: size / 2 },
        variant === 'card' && styles.card,
        variant === 'ink' && styles.ink,
        pressed && styles.pressed,
      ]}
    >
      {icon}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    backgroundColor: 'rgba(255, 253, 248, 0.86)',
    borderWidth: 1,
    borderColor: palette.line,
  },
  ink: {
    backgroundColor: palette.ink,
  },
  pressed: {
    opacity: 0.6,
  },
});
