import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Search as SearchIcon, Sparkles } from 'lucide-react-native';
import { formatChapters, formatRating, getBook, searchBooks } from '@/data/catalog';
import { FEATURED_GENRES } from '@/data/genres';
import { BookListItem } from '@/components/BookListItem';
import { Chip } from '@/components/Chip';
import { EmptyState } from '@/components/EmptyState';
import { IconButton } from '@/components/IconButton';
import { SearchField } from '@/components/SearchField';
import { fonts, useWordStyles, type Palette } from '@/theme';

const SUGGESTIONS = ['Fantasy', 'Romance', 'Mystery', 'Completed', 'Cultivation'];

export default function SearchScreen() {
  const { palette, styles } = useWordStyles(makeStyles);

  const router = useRouter();
  const [query, setQuery] = useState('');
  const [recent, setRecent] = useState<string[]>([]);

  const results = useMemo(() => searchBooks(query, 40), [query]);

  const openBook = (id: string) => {
    if (query.trim() && !recent.includes(query.trim())) {
      setRecent(current => [query.trim(), ...current].slice(0, 4));
    }
    router.push({ pathname: '/book/[id]', params: { id } });
  };

  const runSearch = (value: string) => setQuery(value);

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <View style={styles.header}>
        <IconButton
          icon={<ArrowLeft size={20} color={palette.inkSoft} />}
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))}
          accessibilityLabel="Go back"
          size={42}
        />
        <View style={styles.field}>
          <SearchField
            value={query}
            onChangeText={setQuery}
            placeholder="Titles, authors, moods…"
            autoFocus
          />
        </View>
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        {query.trim() ? (
          <>
            <View style={styles.countRow}>
              <Text style={styles.sectionTitle}>Results</Text>
              <Text style={styles.count}>
                {results.length} {results.length === 1 ? 'book' : 'books'}
              </Text>
            </View>
            {results.length ? (
              <View style={styles.rows}>
                {results.map(book => (
                  <BookListItem
                    key={book.id}
                    book={book}
                    meta={`${formatChapters(book.chapters)} · ${formatRating(book.rating)}`}
                    onPress={() => openBook(book.id)}
                  />
                ))}
              </View>
            ) : (
              <EmptyState
                title="No match on this shelf."
                description={`Nothing found for “${query.trim()}”. Try an author, a shorter title, or a mood like “slow burn”.`}
                action={
                  <View style={styles.suggestionsInline}>
                    {SUGGESTIONS.slice(0, 3).map(suggestion => (
                      <Chip
                        key={suggestion}
                        label={suggestion}
                        onPress={() => runSearch(suggestion)}
                      />
                    ))}
                  </View>
                }
              />
            )}
          </>
        ) : (
          <>
            <View style={styles.promptCard}>
              <View style={styles.promptIcon}>
                <SearchIcon size={20} color={palette.emberDeep} />
              </View>
              <Text style={styles.promptTitle}>What are you in the mood for?</Text>
              <Text style={styles.promptBody}>
                Search across {getBook('classic:the-time-machine') ? 'the whole catalog' : 'the catalog'} by
                title, author, genre, or the feeling you’re chasing.
              </Text>
              <View style={styles.suggestions}>
                {SUGGESTIONS.map(suggestion => (
                  <Chip
                    key={suggestion}
                    label={suggestion}
                    onPress={() => runSearch(suggestion)}
                  />
                ))}
              </View>
            </View>

            {recent.length ? (
              <View style={styles.section}>
                <View style={styles.countRow}>
                  <Text style={styles.sectionTitle}>Recent searches</Text>
                </View>
                <View style={styles.recentWrap}>
                  {recent.map(item => (
                    <Pressable
                      key={item}
                      onPress={() => runSearch(item)}
                      style={({ pressed }) => [styles.recent, pressed && styles.pressed]}
                    >
                      <Text style={styles.recentText}>{item}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            ) : null}

            <View style={styles.section}>
              <View style={styles.countRow}>
                <View style={styles.sectionTitleRow}>
                  <Sparkles size={15} color={palette.emberDeep} />
                  <Text style={styles.sectionTitle}>Browse a mood</Text>
                </View>
              </View>
              <View style={styles.genreGrid}>
                {FEATURED_GENRES.slice(0, 8).map(genre => (
                  <Pressable
                    key={genre.slug}
                    onPress={() => runSearch(genre.name)}
                    style={({ pressed }) => [styles.genreCard, pressed && styles.pressed]}
                  >
                    <Text style={styles.genreName}>{genre.name}</Text>
                    <Text style={styles.genreBlurb}>{genre.blurb}</Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <Text style={styles.credit}>
              Catalog metadata from MangaUpdates · Classic texts from Standard Ebooks
            </Text>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = (palette: Palette) => StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: palette.paper,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 6,
    paddingBottom: 12,
  },
  field: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  countRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginTop: 18,
    marginBottom: 12,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sectionTitle: {
    fontFamily: fonts.display,
    fontSize: 22,
    color: palette.ink,
  },
  count: {
    fontFamily: fonts.ui,
    fontSize: 11.5,
    color: palette.inkMuted,
  },
  rows: {
    gap: 9,
  },
  promptCard: {
    marginTop: 10,
    padding: 20,
    borderRadius: 22,
    backgroundColor: palette.card,
    borderWidth: 1,
    borderColor: palette.line,
  },
  promptIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: palette.emberMist,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  promptTitle: {
    fontFamily: fonts.display,
    fontSize: 26,
    lineHeight: 30,
    color: palette.ink,
  },
  promptBody: {
    fontFamily: fonts.ui,
    fontSize: 13.5,
    lineHeight: 20,
    color: palette.inkSoft,
    marginTop: 7,
  },
  suggestions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 16,
  },
  suggestionsInline: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'center',
  },
  section: {
    marginTop: 26,
  },
  recentWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  recent: {
    height: 34,
    paddingHorizontal: 13,
    borderRadius: 999,
    backgroundColor: palette.paperDeep,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recentText: {
    fontFamily: fonts.uiMedium,
    fontSize: 12.5,
    color: palette.inkSoft,
  },
  genreGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9,
  },
  genreCard: {
    flexGrow: 1,
    flexBasis: '47%',
    padding: 14,
    borderRadius: 15,
    backgroundColor: palette.card,
    borderWidth: 1,
    borderColor: palette.line,
    minHeight: 74,
    justifyContent: 'center',
  },
  genreName: {
    fontFamily: fonts.uiSemi,
    fontSize: 14,
    color: palette.ink,
  },
  genreBlurb: {
    fontFamily: fonts.ui,
    fontSize: 10.5,
    color: palette.inkMuted,
    marginTop: 3,
  },
  credit: {
    marginTop: 30,
    fontFamily: fonts.ui,
    fontSize: 10,
    lineHeight: 15,
    color: palette.inkFaint,
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.7,
  },
});
