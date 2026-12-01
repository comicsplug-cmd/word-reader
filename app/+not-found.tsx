import { StyleSheet, Text, View } from 'react-native';
import { Link } from 'expo-router';
import { fonts, useWordStyles, type Palette } from '@/theme';

export default function NotFound() {
  const { styles } = useWordStyles(makeStyles);

  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>This page is blank.</Text>
      <Text style={styles.body}>That chapter doesn’t exist — or it hasn’t been written yet.</Text>
      <Link href="/(tabs)" style={styles.link}>
        Back to the library
      </Link>
    </View>
  );
}

const makeStyles = (palette: Palette) => StyleSheet.create({
  wrap: {
    flex: 1,
    backgroundColor: palette.paper,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 30,
    gap: 10,
  },
  title: {
    fontFamily: fonts.display,
    fontSize: 28,
    color: palette.ink,
  },
  body: {
    fontFamily: fonts.ui,
    fontSize: 14,
    lineHeight: 20,
    color: palette.inkMuted,
    textAlign: 'center',
  },
  link: {
    marginTop: 12,
    fontFamily: fonts.uiSemi,
    fontSize: 14,
    color: palette.emberDeep,
  },
});
