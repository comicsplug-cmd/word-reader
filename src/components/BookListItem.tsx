import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import type { Book } from '@/data/types';
import { BookCover } from './BookCover';
import { ProgressBar } from './ProgressBar';
import { fonts, radius, useWordStyles, type Palette } from '@/theme';

interface BookListItemProps {
  book: Book;
  onPress: () => void;
  meta?: string;
  progress?: number;
  right?: ReactNode;
  variant?: 'card' | 'plain';
}

export function BookListItem({
  book,
  onPress,
  meta,
  progress,
  right,
  variant = 'card',
}: BookListItemProps) {
  const { palette, styles } = useWordStyles(makeStyles);

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        variant === 'card' && styles.card,
        pressed && styles.pressed,
      ]}
      accessibilityRole="button"
      accessibilityLabel={`${book.title} by ${book.author}`}
    >
      <BookCover book={book} width={50} height={72} radius={9} showTitle={false} />
      <View style={styles.info}>
        <Text style={styles.title} numberOfLines={2}>
          {book.title}
        </Text>
        <Text style={styles.author} numberOfLines={1}>
          {book.author || 'Unknown author'}
        </Text>
        {typeof progress === 'number' ? (
          <View style={styles.progress}>
            <ProgressBar value={progress} height={3} />
          </View>
        ) : null}
        {meta ? (
          <Text style={styles.meta} numberOfLines={1}>
            {meta}
          </Text>
        ) : null}
      </View>
      {right ?? <ChevronRight size={18} color={palette.inkFaint} />}
    </Pressable>
  );
}

const makeStyles = (palette: Palette) => StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: radius.md,
  },
  card: {
    backgroundColor: palette.card,
    borderWidth: 1,
    borderColor: palette.line,
  },
  pressed: {
    opacity: 0.72,
  },
  info: {
    flex: 1,
    gap: 3,
  },
  title: {
    fontFamily: fonts.uiSemi,
    fontSize: 15,
    lineHeight: 19,
    color: palette.ink,
  },
  author: {
    fontFamily: fonts.ui,
    fontSize: 12,
    color: palette.inkMuted,
  },
  progress: {
    marginTop: 3,
    maxWidth: 180,
  },
  meta: {
    fontFamily: fonts.ui,
    fontSize: 11,
    color: palette.inkFaint,
    marginTop: 1,
  },
});
