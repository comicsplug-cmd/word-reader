import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { palette } from '@/theme';

interface AmbientBackdropProps {
  cover?: string | null;
  tint?: string;
}

export function AmbientBackdrop({ cover, tint = palette.paper }: AmbientBackdropProps) {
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
        colors={[
          'rgba(247, 242, 233, 0.34)',
          'rgba(247, 242, 233, 0.78)',
          tint,
          tint,
        ]}
        locations={[0, 0.45, 0.82, 1]}
        style={StyleSheet.absoluteFill}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  image: {
    transform: [{ scale: 1.18 }],
    opacity: 0.9,
  },
});
