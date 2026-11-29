import type { ReactNode } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import type { Book } from '@/data/types';
import { useLibrary } from '@/store/useLibrary';
import { BookCard } from './BookCard';
import { SectionHeader } from './SectionHeader';

interface ShelfProps {
  title: string;
  eyebrow?: string;
  books: Book[];
  onSeeAll?: () => void;
  actionLabel?: string;
  empty?: ReactNode;
  meta?: (book: Book) => string | undefined;
}

export function Shelf({
  title,
  eyebrow,
  books,
  onSeeAll,
  actionLabel = 'See all',
  empty,
  meta,
}: ShelfProps) {
  const router = useRouter();
  const progress = useLibrary(state => state.progress);

  return (
    <View style={styles.section}>
      <SectionHeader
        title={title}
        eyebrow={eyebrow}
        actionLabel={onSeeAll ? actionLabel : undefined}
        onAction={onSeeAll}
      />
      {books.length > 0 ? (
        <FlatList
          data={books}
          horizontal
          keyExtractor={book => book.id}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.list}
          ItemSeparatorComponent={() => <View style={styles.gap} />}
          renderItem={({ item }) => {
            const entry = progress[item.id];
            const total = item.chapterContent?.length || item.chapters;
            const ratio =
              entry && total
                ? Math.min(1, (entry.chapterIndex + entry.ratio) / total)
                : undefined;
            return (
              <BookCard
                book={item}
                progress={ratio}
                meta={meta?.(item)}
                onPress={() =>
                  router.push({ pathname: '/book/[id]', params: { id: item.id } })
                }
              />
            );
          }}
        />
      ) : (
        <View style={styles.empty}>{empty}</View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginBottom: 30,
  },
  list: {
    paddingHorizontal: 20,
    paddingBottom: 4,
  },
  gap: {
    width: 14,
  },
  empty: {
    paddingHorizontal: 20,
  },
});
