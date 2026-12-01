import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import type { Book } from '@/data/types';
import { fonts, useWordStyles, type Palette } from '@/theme';

const GRADIENTS: ReadonlyArray<readonly [string, string]> = [
  ['#6E3A27', '#B8704B'],
  ['#37432F', '#7E8A5E'],
  ['#2E3946', '#708398'],
  ['#553544', '#9B6C7D'],
  ['#5D4426', '#B08A55'],
  ['#393A3F', '#777061'],
  ['#274541', '#5D8A7E'],
  ['#4B3A2D', '#967A5B'],
];

function hash(value: string): number {
  let result = 0;
  for (let i = 0; i < value.length; i += 1) {
    result = (result * 31 + value.charCodeAt(i)) >>> 0;
  }
  return result;
}

interface BookCoverProps {
  book: Pick<Book, 'id' | 'title' | 'cover'>;
  width: number;
  height: number;
  radius?: number;
  showTitle?: boolean;
}

export function BookCover({
  book,
  width,
  height,
  radius = 12,
  showTitle = true,
}: BookCoverProps) {
  const { styles } = useWordStyles(makeStyles);

  const [failed, setFailed] = useState(false);
  const showImage = Boolean(book.cover) && !failed;
  const colors = GRADIENTS[hash(book.id) % GRADIENTS.length];

  return (
    <View
      style={[
        styles.frame,
        { width, height, borderRadius: radius },
      ]}
    >
      {showImage ? (
        <Image
          source={{ uri: book.cover ?? undefined }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          transition={260}
          cachePolicy="memory-disk"
          onError={() => setFailed(true)}
        />
      ) : (
        <LinearGradient
          colors={[colors[0], colors[1]]}
          start={{ x: 0.1, y: 0 }}
          end={{ x: 0.9, y: 1 }}
          style={StyleSheet.absoluteFill}
        >
          <Text style={[styles.watermark, { fontSize: height * 0.42 }]}>言</Text>
          {showTitle ? (
            <View style={styles.placeholderText}>
              <Text style={styles.placeholderBrand}>WORD</Text>
              <Text
                style={[styles.placeholderTitle, { fontSize: Math.max(11, width * 0.105) }]}
                numberOfLines={3}
              >
                {book.title}
              </Text>
            </View>
          ) : null}
        </LinearGradient>
      )}
      <View
        style={[StyleSheet.absoluteFill, styles.edge, { borderRadius: radius }]}
        pointerEvents="none"
      />
    </View>
  );
}

const makeStyles = (palette: Palette) => StyleSheet.create({
  frame: {
    overflow: 'hidden',
    backgroundColor: palette.paperDeep,
  },
  edge: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(33, 27, 22, 0.14)',
  },
  watermark: {
    position: 'absolute',
    right: -8,
    top: -14,
    color: 'rgba(255, 247, 234, 0.14)',
    fontFamily: 'serif',
    fontWeight: '700',
  },
  placeholderText: {
    flex: 1,
    justifyContent: 'flex-end',
    padding: 10,
  },
  placeholderBrand: {
    color: 'rgba(255, 247, 234, 0.66)',
    fontFamily: fonts.uiSemi,
    fontSize: 8,
    letterSpacing: 1.8,
    marginBottom: 4,
  },
  placeholderTitle: {
    color: palette.cream,
    fontFamily: fonts.display,
    lineHeight: undefined,
  },
});
