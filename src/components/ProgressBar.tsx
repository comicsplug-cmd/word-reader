import { StyleSheet, View } from 'react-native';
import { palette } from '@/theme';

interface ProgressBarProps {
  value: number;
  height?: number;
  color?: string;
  track?: string;
}

export function ProgressBar({
  value,
  height = 4,
  color = palette.ember,
  track = 'rgba(33, 27, 22, 0.12)',
}: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(1, value));
  return (
    <View style={[styles.track, { height, backgroundColor: track }]}>
      <View
        style={[
          styles.fill,
          { width: `${clamped * 100}%`, backgroundColor: color, height },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    width: '100%',
    overflow: 'hidden',
    borderRadius: 999,
  },
  fill: {
    borderRadius: 999,
  },
});
