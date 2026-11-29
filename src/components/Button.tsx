import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { fonts, palette, radius } from '@/theme';

type Variant = 'primary' | 'secondary' | 'soft' | 'ghost';

interface ButtonProps {
  label: string;
  onPress?: () => void;
  icon?: ReactNode;
  variant?: Variant;
  fullWidth?: boolean;
  disabled?: boolean;
}

export function Button({
  label,
  onPress,
  icon,
  variant = 'primary',
  fullWidth = false,
  disabled = false,
}: ButtonProps) {
  const textColor =
    variant === 'primary' || variant === 'secondary'
      ? palette.cream
      : palette.ink;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || !onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.base,
        fullWidth && styles.full,
        variant === 'primary' && styles.primary,
        variant === 'secondary' && styles.secondary,
        variant === 'soft' && styles.soft,
        variant === 'ghost' && styles.ghost,
        (pressed || disabled) && styles.dimmed,
      ]}
    >
      {icon}
      <Text style={[styles.label, { color: textColor }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    height: 50,
    paddingHorizontal: 22,
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  full: {
    width: '100%',
  },
  primary: {
    backgroundColor: palette.ember,
  },
  secondary: {
    backgroundColor: palette.ink,
  },
  soft: {
    backgroundColor: palette.card,
    borderWidth: 1,
    borderColor: palette.line,
  },
  ghost: {
    backgroundColor: 'transparent',
  },
  label: {
    fontFamily: fonts.uiSemi,
    fontSize: 15,
    letterSpacing: 0.1,
  },
  dimmed: {
    opacity: 0.66,
  },
});
