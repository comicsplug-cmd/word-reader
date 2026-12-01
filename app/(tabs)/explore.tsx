import { useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ArrowUpDown,
  Check,
  ChevronRight,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react-native';
import {
  BOOKS,
  FANFICTION,
  filterBooks,
  genreCount,
  searchBooks,
} from '@/data/catalog';
import { FEATURED_GENRES } from '@/data/genres';
import type { ExploreFilters, SortKey } from '@/data/types';
import { BookCard } from '@/components/BookCard';
import { BottomSheet } from '@/components/BottomSheet';
import { Button } from '@/components/Button';
import { Chip } from '@/components/Chip';
import { EmptyState } from '@/components/EmptyState';
import { GlyphMark } from '@/components/Brand';
import { SearchField } from '@/components/SearchField';
import { Segmented } from '@/components/Segmented';
import { fonts, radius, useWordStyles, type Palette } from '@/theme';

type Kind = 'novels' | 'fanfiction';

const SORTS: Array<{ key: SortKey; label: string; blurb: string }> = [
  { key: 'recommended', label: 'Recommended', blurb: 'A blend of rating and reach' },
  { key: 'rating', label: 'Highest rated', blurb: 'Reader scores, highest first' },
  { key: 'popularity', label: 'Most popular', blurb: 'The most shelved books' },
  { key: 'updated', label: 'Recently updated', blurb: 'Fresh chapters at the top' },
  { key: 'newest', label: 'Newest', blurb: 'Newest publication years first' },
  { key: 'shortest', label: 'Shortest', blurb: 'Fewest chapters first' },
  { key: 'longest', label: 'Longest', blurb: 'The long haul' },
  { key: 'title', label: 'A–Z', blurb: 'Alphabetical by title' },
];

const DEFAULT_FILTERS: ExploreFilters = {
  status: 'any',
  minChapters: 0,
  minRating: 0,
  genre: null,
};

const isSortKey = (value: string | undefined): value is SortKey =>
  Boolean(value && SORTS.some(sort => sort.key === value));

function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default function ExploreScreen() {
  const { palette, styles } = useWordStyles(makeStyles);

  const router = useRouter();
  const params = useLocalSearchParams();
  const { width } = useWindowDimensions();

  const [kind, setKind] = useState<Kind>(
    firstParam(params.kind) === 'fanfiction' ? 'fanfiction' : 'novels',
  );
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<SortKey>(
    isSortKey(firstParam(params.sort)) ? (firstParam(params.sort) as SortKey) : 'recommended',
  );
  const [filters, setFilters] = useState<ExploreFilters>({
    ...DEFAULT_FILTERS,
    status:
      firstParam(params.status) === 'completed'
        ? 'completed'
        : firstParam(params.status) === 'ongoing'
          ? 'ongoing'
          : 'any',
    genre: firstParam(params.genre) ?? null,
  });
  const [sheet, setSheet] = useState<'sort' | 'filter' | null>(null);

  useEffect(() => {
    const nextKind = firstParam(params.kind);
    const nextSort = firstParam(params.sort);
    const nextStatus = firstParam(params.status);
    const nextGenre = firstParam(params.genre);

    if (nextKind === 'fanfiction' || nextKind === 'novels') setKind(nextKind);
    if (isSortKey(nextSort)) setSort(nextSort);
    if (nextGenre) setFilters(prev => ({ ...prev, genre: nextGenre }));
    if (nextStatus === 'completed' || nextStatus === 'ongoing' || nextStatus === 'hiatus') {
      setFilters(prev => ({ ...prev, status: nextStatus }));
    }
  }, [params.kind, params.sort, params.status, params.genre]);

  const columns = width >= 980 ? 4 : width >= 720 ? 3 : 2;
  const gap = 14;
  const outer = width > 900 ? (width - 900) / 2 + 20 : 20;
  const cardWidth = Math.floor((Math.min(width, 900) - outer * 2 - gap * (columns - 1)) / columns);

  const novels = useMemo(
    () => BOOKS.filter(book => book.kind !== 'fanfiction'),
    [],
  );

  const results = useMemo(() => {
    const base = kind === 'fanfiction' ? FANFICTION : novels;
    if (query.trim()) {
      const found = searchBooks(query, 80).filter(book =>
        kind === 'fanfiction' ? book.kind === 'fanfiction' : book.kind !== 'fanfiction',
      );
      return found;
    }
    return filterBooks(base, filters, sort);
  }, [kind, novels, filters, sort, query]);

  const activeFilters =
    (filters.status !== 'any' ? 1 : 0) +
    (filters.minChapters > 0 ? 1 : 0) +
    (filters.minRating > 0 ? 1 : 0);

  const selectedSort = SORTS.find(item => item.key === sort) ?? SORTS[0];
  const filterLabel = activeFilters
    ? `Filter · ${activeFilters}`
    : 'Filter';

  const openBook = (id: string) =>
    router.push({ pathname: '/book/[id]', params: { id } });

  const header = (
    <View style={styles.headerWrap}>
      <View style={styles.titleRow}>
        <View>
          <Text style={styles.eyebrow}>THE STACKS</Text>
          <Text style={styles.pageTitle}>Explore</Text>
        </View>
        <View style={styles.catalogPill}>
          <Sparkles size={13} color={palette.emberDeep} />
          <Text style={styles.catalogPillText}>{novels.length} books</Text>
        </View>
      </View>

      <Segmented
        value={kind}
        onChange={value => {
          setKind(value);
          setQuery('');
        }}
        options={[
          { value: 'novels', label: 'Novels' },
          { value: 'fanfiction', label: 'Fanfiction' },
        ]}
      />

      <View style={styles.searchWrap}>
        <SearchField
          value={query}
          onChangeText={setQuery}
          placeholder={
            kind === 'fanfiction'
              ? 'Search fanfiction'
              : 'Search titles, authors, moods'
          }
        />
      </View>

      {kind === 'novels' ? (
        <>
          <View style={styles.genreHeader}>
            <Text style={styles.genreTitle}>Browse by genre</Text>
            {filters.genre ? (
              <Pressable
                onPress={() => setFilters(prev => ({ ...prev, genre: null }))}
                hitSlop={8}
              >
                <Text style={styles.clear}>Clear</Text>
              </Pressable>
            ) : null}
          </View>
          <View style={styles.genreWrap}>
            {[...FEATURED_GENRES, { name: 'Classics', slug: 'classics', blurb: '' }].map(
              genre => (
                <Chip
                  key={genre.slug}
                  label={genre.name}
                  count={genreCount(genre.name)}
                  selected={
                    Boolean(filters.genre) &&
                    filters.genre?.toLowerCase() === genre.name.toLowerCase()
                  }
                  onPress={() =>
                    setFilters(prev => ({
                      ...prev,
                      genre:
                        prev.genre?.toLowerCase() === genre.name.toLowerCase()
                          ? null
                          : genre.name,
                    }))
                  }
                />
              ),
            )}
          </View>
        </>
      ) : null}

      <View style={styles.controls}>
        <Pressable
          onPress={() => setSheet('filter')}
          style={({ pressed }) => [
            styles.control,
            activeFilters > 0 && styles.controlActive,
            pressed && styles.pressed,
          ]}
        >
          <SlidersHorizontal
            size={15}
            color={activeFilters ? palette.cream : palette.inkSoft}
          />
          <Text
            style={[
              styles.controlText,
              activeFilters > 0 && styles.controlTextActive,
            ]}
          >
            {filterLabel}
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setSheet('sort')}
          style={({ pressed }) => [styles.control, pressed && styles.pressed]}
        >
          <ArrowUpDown size={15} color={palette.inkSoft} />
          <Text style={styles.controlText}>{selectedSort.label}</Text>
        </Pressable>
      </View>

      <View style={styles.resultRow}>
        <Text style={styles.resultTitle}>
          {query.trim()
            ? 'Search results'
            : kind === 'fanfiction'
              ? 'Updated works'
              : filters.genre
                ? filters.genre
                : 'All novels'}
        </Text>
        <Text style={styles.resultCount}>
          {results.length} {kind === 'fanfiction' ? 'works' : 'books'}
        </Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <FlatList
        key={`grid-${columns}`}
        data={results}
        keyExtractor={item => item.id}
        numColumns={columns}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.list}
        columnWrapperStyle={{ gap, paddingHorizontal: outer }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        ListHeaderComponent={header}
        ListEmptyComponent={
          kind === 'fanfiction' && !query.trim() ? (
            <View style={styles.emptyWrap}>
              <View style={styles.fanficCard}>
                <View style={styles.fanficTop}>
                  <GlyphMark size={46} />
                  <View style={styles.pairing}>
                    <View style={styles.pairingDot} />
                    <Text style={styles.pairingText}>PAIRING SOURCES</Text>
                  </View>
                </View>
                <Text style={styles.fanficTitle}>Fanfiction, in its own room.</Text>
                <Text style={styles.fanficBody}>
                  AO3 and Asianfanfics are joining the catalog. Newly updated
                  works will land here, tagged and sorted like everything else.
                </Text>
                <View style={styles.sourceRow}>
                  <View style={styles.sourcePill}>
                    <Text style={styles.sourceName}>Archive of Our Own</Text>
                    <Text style={styles.sourceMeta}>AO3</Text>
                  </View>
                  <View style={styles.sourcePill}>
                    <Text style={styles.sourceName}>Asianfanfics</Text>
                    <Text style={styles.sourceMeta}>AFF</Text>
                  </View>
                </View>
              </View>
            </View>
          ) : (
            <View style={styles.emptyWrap}>
              <EmptyState
                title={query.trim() ? 'Nothing on this shelf.' : 'No books match.'}
                description={
                  query.trim()
                    ? 'Try a shorter title, an author’s last name, or a different genre.'
                    : 'Loosen a filter or clear the genre to see more of the stacks.'
                }
                action={
                  <Button
                    label="Reset filters"
                    variant="soft"
                    onPress={() => {
                      setQuery('');
                      setFilters({ ...DEFAULT_FILTERS });
                    }}
                  />
                }
              />
            </View>
          )
        }
        ListFooterComponent={
          results.length ? (
            <View style={styles.footer}>
              <Text style={styles.footerText}>
                Metadata from MangaUpdates · Catalog updated weekly
              </Text>
            </View>
          ) : undefined
        }
        renderItem={({ item }) => (
          <BookCard
            book={item}
            width={cardWidth}
            onPress={() => openBook(item.id)}
            meta={item.completed ? 'Completed' : formatMeta(item.chapters)}
          />
        )}
      />

      <BottomSheet
        visible={sheet === 'sort'}
        onClose={() => setSheet(null)}
        title="Sort the stacks"
        subtitle="Choose how this shelf is arranged."
      >
        <View style={styles.sheetList}>
          {SORTS.map(option => {
            const selected = option.key === sort;
            return (
              <Pressable
                key={option.key}
                onPress={() => {
                  setSort(option.key);
                  setSheet(null);
                }}
                style={({ pressed }) => [
                  styles.sortRow,
                  selected && styles.sortRowSelected,
                  pressed && styles.pressed,
                ]}
              >
                <View style={styles.sortCopy}>
                  <Text style={styles.sortLabel}>{option.label}</Text>
                  <Text style={styles.sortBlurb}>{option.blurb}</Text>
                </View>
                {selected ? (
                  <View style={styles.check}>
                    <Check size={13} color={palette.cream} strokeWidth={3} />
                  </View>
                ) : null}
              </Pressable>
            );
          })}
        </View>
      </BottomSheet>

      <BottomSheet
        visible={sheet === 'filter'}
        onClose={() => setSheet(null)}
        title="Filter the stacks"
        subtitle="A narrower shelf, for a particular mood."
      >
        <FilterGroup label="Status">
          {(
            [
              { value: 'any', label: 'Any' },
              { value: 'ongoing', label: 'Ongoing' },
              { value: 'completed', label: 'Completed' },
              { value: 'hiatus', label: 'On hiatus' },
            ] as const
          ).map(option => (
            <Chip
              key={option.value}
              label={option.label}
              selected={filters.status === option.value}
              onPress={() =>
                setFilters(prev => ({ ...prev, status: option.value }))
              }
            />
          ))}
        </FilterGroup>

        <FilterGroup label="Chapters">
          {([0, 50, 100, 250, 500] as const).map(value => (
            <Chip
              key={value}
              label={value === 0 ? 'Any' : `${value}+`}
              selected={filters.minChapters === value}
              onPress={() =>
                setFilters(prev => ({ ...prev, minChapters: value }))
              }
            />
          ))}
        </FilterGroup>

        <FilterGroup label="Rating">
          {([0, 7.5, 8, 8.3] as const).map(value => (
            <Chip
              key={value}
              label={value === 0 ? 'Any' : `${value.toFixed(1)}+`}
              selected={filters.minRating === value}
              onPress={() =>
                setFilters(prev => ({ ...prev, minRating: value }))
              }
            />
          ))}
        </FilterGroup>

        <View style={styles.sheetActions}>
          <Button
            label="Reset"
            variant="soft"
            onPress={() => setFilters({ ...DEFAULT_FILTERS })}
          />
          <Button
            label={`Show ${results.length}`}
            onPress={() => setSheet(null)}
          />
        </View>
      </BottomSheet>
    </SafeAreaView>
  );
}

function FilterGroup({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  const { styles } = useWordStyles(makeStyles);

  return (
    <View style={styles.filterGroup}>
      <Text style={styles.filterLabel}>{label}</Text>
      <View style={styles.filterChips}>{children}</View>
    </View>
  );
}

function formatMeta(chapters: number): string | undefined {
  if (!chapters) return undefined;
  return `${chapters} ch.`;
}

const makeStyles = (palette: Palette) => StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: palette.paper,
  },
  list: {
    paddingBottom: 136,
  },
  headerWrap: {
    paddingTop: 6,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginBottom: 18,
  },
  eyebrow: {
    fontFamily: fonts.uiSemi,
    fontSize: 10,
    letterSpacing: 1.9,
    color: palette.inkMuted,
    marginBottom: 5,
  },
  pageTitle: {
    fontFamily: fonts.display,
    fontSize: 38,
    lineHeight: 42,
    letterSpacing: -0.8,
    color: palette.ink,
  },
  catalogPill: {
    height: 30,
    paddingHorizontal: 11,
    borderRadius: radius.pill,
    backgroundColor: palette.emberMist,
    borderWidth: 1,
    borderColor: 'rgba(184, 74, 43, 0.16)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 5,
  },
  catalogPillText: {
    fontFamily: fonts.uiSemi,
    fontSize: 11,
    color: palette.emberDeep,
  },
  searchWrap: {
    paddingHorizontal: 20,
    marginTop: 14,
  },
  genreHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginTop: 24,
    marginBottom: 10,
  },
  genreTitle: {
    fontFamily: fonts.uiSemi,
    fontSize: 14,
    color: palette.ink,
  },
  clear: {
    fontFamily: fonts.uiSemi,
    fontSize: 12.5,
    color: palette.emberDeep,
  },
  genreWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingHorizontal: 20,
  },
  controls: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 20,
    marginTop: 22,
  },
  control: {
    height: 38,
    paddingHorizontal: 13,
    borderRadius: radius.pill,
    backgroundColor: palette.card,
    borderWidth: 1,
    borderColor: palette.line,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  controlActive: {
    backgroundColor: palette.inverseSurface,
    borderColor: palette.inverseSurface,
  },
  controlText: {
    fontFamily: fonts.uiMedium,
    fontSize: 12.5,
    color: palette.inkSoft,
  },
  controlTextActive: {
    color: palette.onInverseSurface,
  },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginTop: 26,
    marginBottom: 14,
  },
  resultTitle: {
    fontFamily: fonts.display,
    fontSize: 22,
    color: palette.ink,
  },
  resultCount: {
    fontFamily: fonts.ui,
    fontSize: 11.5,
    color: palette.inkMuted,
  },
  pressed: {
    opacity: 0.7,
  },
  emptyWrap: {
    paddingHorizontal: 20,
    marginTop: 4,
  },
  fanficCard: {
    borderRadius: radius.lg,
    backgroundColor: palette.card,
    borderWidth: 1,
    borderColor: palette.line,
    padding: 20,
  },
  fanficTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  pairing: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    height: 27,
    borderRadius: radius.pill,
    backgroundColor: palette.goldSoft,
  },
  pairingDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: palette.gold,
  },
  pairingText: {
    fontFamily: fonts.uiSemi,
    fontSize: 9,
    letterSpacing: 1.2,
    color: palette.gold,
  },
  fanficTitle: {
    fontFamily: fonts.display,
    fontSize: 25,
    lineHeight: 29,
    color: palette.ink,
  },
  fanficBody: {
    fontFamily: fonts.ui,
    fontSize: 13.5,
    lineHeight: 20,
    color: palette.inkSoft,
    marginTop: 8,
  },
  sourceRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 18,
  },
  sourcePill: {
    flex: 1,
    padding: 12,
    borderRadius: 13,
    backgroundColor: palette.paper,
    borderWidth: 1,
    borderColor: palette.line,
    gap: 3,
  },
  sourceName: {
    fontFamily: fonts.uiSemi,
    fontSize: 12,
    color: palette.ink,
  },
  sourceMeta: {
    fontFamily: fonts.uiSemi,
    fontSize: 9.5,
    letterSpacing: 1.4,
    color: palette.inkFaint,
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 26,
    alignItems: 'center',
  },
  footerText: {
    fontFamily: fonts.ui,
    fontSize: 10.5,
    color: palette.inkFaint,
    textAlign: 'center',
  },
  sheetList: {
    gap: 8,
    paddingBottom: 8,
  },
  sortRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: palette.line,
    backgroundColor: palette.card,
  },
  sortRowSelected: {
    borderColor: 'rgba(184, 74, 43, 0.36)',
    backgroundColor: palette.emberMist,
  },
  sortCopy: {
    flex: 1,
  },
  sortLabel: {
    fontFamily: fonts.uiSemi,
    fontSize: 14.5,
    color: palette.ink,
  },
  sortBlurb: {
    fontFamily: fonts.ui,
    fontSize: 11.5,
    color: palette.inkMuted,
    marginTop: 2,
  },
  check: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: palette.ember,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterGroup: {
    marginBottom: 18,
  },
  filterLabel: {
    fontFamily: fonts.uiSemi,
    fontSize: 12.5,
    color: palette.inkSoft,
    marginBottom: 9,
  },
  filterChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  sheetActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6,
    marginBottom: 8,
  },
});
