import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Star } from 'lucide-react-native';
import type { Book } from '@/data/types';
import { formatRating } from '@/data/catalog';
import { BookCover } from './BookCover';
import { ProgressBar } from './ProgressBar';
import { fonts, useWordStyles, type Palette } from '@/theme';

interface BookCardProps {
  book: Book;
  onPress: () => void;
  progress?: number;
  width?: number;
  meta?: string;
}

export function BookCard({
  book,
  onPress,
  progress,
  width = 120,
  meta,
}: BookCardProps) {
  const { palette, styles } = useWordStyles(makeStyles);

  const coverHeight = width * 1.44;
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.card, { width }, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel={`${book.title} by ${book.author}`}
    >
      <View>
        <BookCover book={book} width={width} height={coverHeight} radius={13} />
        {typeof progress === 'number' ? (
          <View style={styles.progressWrap}>
            <ProgressBar
              value={progress}
              height={3}
              color={palette.cream}
              track="rgba(255,255,255,0.28)"
            />
          </View>
        ) : null}
      </View>
      <Text style={styles.title} numberOfLines={2}>
        {book.title}
      </Text>
      <View style={styles.metaRow}>
        <Text style={styles.author} numberOfLines={1}>
          {book.author || 'Unknown author'}
        </Text>
        {book.rating ? (
          <View style={styles.rating}>
            <Star size={10} color={palette.gold} fill={palette.gold} />
            <Text style={styles.ratingText}>{formatRating(book.rating)}</Text>
          </View>
        ) : null}
      </View>
      {meta ? <Text style={styles.extra}>{meta}</Text> : null}
    </Pressable>
  );
}

const makeStyles = (palette: Palette) => StyleSheet.create({
  card: {
    gap: 8,
  },
  pressed: {
    opacity: 0.78,
  },
  title: {
    fontFamily: fonts.uiSemi,
    fontSize: 13.5,
    lineHeight: 17,
    color: palette.ink,
    letterSpacing: -0.1,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  author: {
    flex: 1,
    fontFamily: fonts.ui,
    fontSize: 11.5,
    color: palette.inkMuted,
  },
  rating: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  ratingText: {
    fontFamily: fonts.uiSemi,
    fontSize: 10.5,
    color: palette.inkSoft,
  },
  extra: {
    fontFamily: fonts.ui,
    fontSize: 10.5,
    color: palette.inkFaint,
    marginTop: -4,
  },
  progressWrap: {
    position: 'absolute',
    left: 9,
    right: 9,
    bottom: 9,
  },
});
