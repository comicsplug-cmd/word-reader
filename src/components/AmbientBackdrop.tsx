import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useWordStyles, withAlpha, type Palette } from '@/theme';

interface AmbientBackdropProps {
  cover?: string | null;
  tint?: string;
}

export function AmbientBackdrop({ cover, tint }: AmbientBackdropProps) {
  const { palette, styles } = useWordStyles(makeStyles);

  const tintColor = tint ?? palette.paper;
  // The fade has to sit on the same ground as the page, otherwise a dark screen
  // gets a pale halo in the corners.
  const top = tint ?? palette.paper;
  const fade: readonly [string, string, string, string] = [
    withAlpha(top, 0.34),
    withAlpha(top, 0.78),
    tintColor,
    tintColor,
  ];

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {cover ? (
        <Image
          source={{ uri: cover }}
          style={[StyleSheet.absoluteFill, styles.image]}
          contentFit="cover"
          blurRadius={64}
          cachePolicy="memory-disk"
        />
      ) : (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: palette.emberMist }]} />
      )}
      <LinearGradient
        colors={fade}
        locations={[0, 0.45, 0.82, 1]}
        style={StyleSheet.absoluteFill}
      />
    </View>
  );
}

const makeStyles = (palette: Palette) =>
  StyleSheet.create({
    image: {
      transform: [{ scale: 1.18 }],
      opacity: 0.9,
    },
  });
