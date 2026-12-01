import { StyleSheet, View } from 'react-native';
import { useWordStyles, type Palette } from '@/theme';

interface ProgressBarProps {
  value: number;
  height?: number;
  color?: string;
  track?: string;
}

export function ProgressBar({ value, height = 4, color, track }: ProgressBarProps) {
  const { palette, styles } = useWordStyles(makeStyles);

  const clamped = Math.max(0, Math.min(1, value));
  const fillColor = color ?? palette.ember;
  const trackColor = track ?? palette.lineStrong;

  return (
    <View style={[styles.track, { height, backgroundColor: trackColor }]}>
      <View
        style={[styles.fill, { width: `${clamped * 100}%`, backgroundColor: fillColor, height }]}
      />
    </View>
  );
}

const makeStyles = (palette: Palette) =>
  StyleSheet.create({
    track: {
      width: '100%',
      overflow: 'hidden',
      borderRadius: 999,
    },
    fill: {
      borderRadius: 999,
    },
  });
