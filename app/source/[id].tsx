import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import {
  ArrowLeft,
  ChevronRight,
  Search as SearchIcon,
  ShieldAlert,
} from 'lucide-react-native';
import { SearchField } from '@/components/SearchField';
import { IconButton } from '@/components/IconButton';
import {
  browseSource,
  getSource,
  searchSource,
  SourceError,
} from '@/services/sourceEngine';
import { hostFor, statusLabel, type SourcePlugin } from '@/services/sources';
import { fonts, radius, useWordStyles, type Palette } from '@/theme';

function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function ResultCover({ name, cover }: { name: string; cover?: string }) {
  const { styles } = useWordStyles(makeStyles);

  const [failed, setFailed] = useState(false);
  if (!cover || failed) {
    return (
      <View style={styles.coverFallback}>
        <Text style={styles.coverLetter}>{name.slice(0, 1).toUpperCase()}</Text>
      </View>
    );
  }
  return (
    <Image
      source={{ uri: cover }}
      style={styles.cover}
      contentFit="cover"
      onError={() => setFailed(true)}
      cachePolicy="memory-disk"
    />
  );
}

export default function SourceBrowseScreen() {
  const { palette, styles } = useWordStyles(makeStyles);

  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const id = firstParam(params.id);

  const [source, setSource] = useState<SourcePlugin | null>(null);
  const [results, setResults] = useState<
    { name: string; path: string; cover?: string }[]
  >([]);
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needsVerification, setNeedsVerification] = useState(false);

  const goBack = useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace('/settings/sources');
  }, [router]);

  const run = useCallback(
    async (nextQuery: string, nextPage: number, replace: boolean) => {
      if (!id) return;
      if (replace) {
        setLoading(true);
        setError(null);
        setNeedsVerification(false);
      } else {
        setLoadingMore(true);
      }

      try {
        const next = nextQuery.trim()
          ? await searchSource(id, nextQuery.trim(), nextPage)
          : await browseSource(id, nextPage);
        setResults(current => {
          if (replace) return next;
          const seen = new Set(current.map(item => item.path));
          return [...current, ...next.filter(item => !seen.has(item.path))];
        });
        setPage(nextPage);
      } catch (caught) {
        const message =
          caught instanceof Error ? caught.message : 'The source did not answer.';
        setError(message);
        if (caught instanceof SourceError && caught.needsVerification) {
          setNeedsVerification(true);
        }
        if (replace) setResults([]);
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [id],
  );

  useEffect(() => {
    let alive = true;
    if (!id) {
      setLoading(false);
      setError('No source was selected.');
      return;
    }
    getSource(id)
      .then(found => {
        if (!alive) return;
        setSource(found);
        if (found.needsVerification) setNeedsVerification(true);
        if (found.statusReason) setError(found.statusReason);
        return run('', 1, true);
      })
      .catch(caught => {
        if (!alive) return;
        setLoading(false);
        setError(caught instanceof Error ? caught.message : 'The pack is unavailable.');
      });
    return () => {
      alive = false;
    };
    // The source is loaded once per route id; run() is stable for that id.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const header = useMemo(
    () => (
      <View>
        <View style={styles.nav}>
          <IconButton
            icon={<ArrowLeft size={20} color={palette.inkSoft} />}
            onPress={goBack}
            accessibilityLabel="Go back"
          />
          <View style={styles.navStatus}>
            <Text style={styles.navStatusText}>
              {source ? statusLabel(source) : 'Loading'}
            </Text>
          </View>
        </View>

        <View style={styles.titleBlock}>
          <Text style={styles.eyebrow}>LIVE SOURCE</Text>
          <Text style={styles.pageTitle}>{source?.name ?? 'Source'}</Text>
          <Text style={styles.subtitle}>
            {source
              ? `${hostFor(source.site)} · v${source.version} · ${
                  source.status === 'ready' ? 'verified today' : 'last checked recently'
                }`
              : 'Reading the WORD source pack…'}
          </Text>
        </View>

        {needsVerification && source?.verificationHint ? (
          <View style={styles.notice}>
            <ShieldAlert size={17} color={palette.emberDeep} />
            <Text style={styles.noticeText}>{source.verificationHint}</Text>
          </View>
        ) : null}

        <View style={styles.searchRow}>
          <View style={styles.searchField}>
            <SearchField
              value={query}
              onChangeText={setQuery}
              placeholder={`Search ${source?.name ?? 'this source'}`}
              onSubmit={() => void run(query, 1, true)}
            />
          </View>
          <Pressable
            onPress={() => void run(query, 1, true)}
            style={({ pressed }) => [styles.searchButton, pressed && styles.pressed]}
          >
            {loading ? (
              <ActivityIndicator size="small" color={palette.onInverseSurface} />
            ) : (
              <SearchIcon size={16} color={palette.onInverseSurface} />
            )}
          </Pressable>
        </View>

        {error ? (
          <View style={styles.errorCard}>
            <Text style={styles.errorTitle}>The source answered with a pause.</Text>
            <Text style={styles.errorBody}>{error}</Text>
            <Pressable
              onPress={() => void run(query, 1, true)}
              style={({ pressed }) => [styles.retry, pressed && styles.pressed]}
            >
              <Text style={styles.retryText}>Try again</Text>
            </Pressable>
          </View>
        ) : null}

        <View style={styles.listHeader}>
          <Text style={styles.listTitle}>
            {query.trim() ? `Results for “${query.trim()}”` : 'Browse this source'}
          </Text>
          <Text style={styles.listCount}>{results.length}</Text>
        </View>

        {loading && !results.length ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="large" color={palette.ember} />
            <Text style={styles.loadingText}>Asking the source…</Text>
          </View>
        ) : null}
      </View>
    ),
    [error, goBack, loading, needsVerification, palette, query, results.length, run, source, styles],
  );

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <FlatList
        data={results}
        keyExtractor={item => item.path}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={header}
        onEndReached={() => {
          if (!loading && !loadingMore && results.length) {
            void run(query, page + 1, false);
          }
        }}
        onEndReachedThreshold={0.6}
        renderItem={({ item }) => (
          <Pressable
            onPress={() =>
              router.push({
                pathname: '/source/novel',
                params: {
                  sourceId: id ?? '',
                  path: item.path,
                  title: item.name,
                },
              })
            }
            style={({ pressed }) => [styles.resultRow, pressed && styles.pressed]}
          >
            <ResultCover name={item.name} cover={item.cover} />
            <View style={styles.resultCopy}>
              <Text style={styles.resultName} numberOfLines={2}>
                {item.name}
              </Text>
              <Text style={styles.resultMeta} numberOfLines={1}>
                {source?.name ?? 'Source'}
              </Text>
            </View>
            <ChevronRight size={16} color={palette.inkFaint} />
          </Pressable>
        )}
        ListFooterComponent={
          loadingMore ? (
            <View style={styles.moreWrap}>
              <ActivityIndicator size="small" color={palette.ember} />
            </View>
          ) : (
            <View style={styles.footer}>
              <Text style={styles.footerText}>
                Live results from {source?.name ?? 'the source'}. Metadata stays in
                the pack; chapter text stays with the site.
              </Text>
            </View>
          )
        }
        ListEmptyComponent={
          !loading && !error ? (
            <View style={styles.empty}>
              <Text style={styles.emptyTitle}>Nothing came back.</Text>
              <Text style={styles.emptyBody}>
                Try a shorter query, or open this source later when its status
                clears.
              </Text>
            </View>
          ) : undefined
        }
      />
    </SafeAreaView>
  );
}

const makeStyles = (palette: Palette) => StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: palette.paper,
  },
  content: {
    paddingBottom: 48,
  },
  nav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 6,
  },
  navStatus: {
    height: 26,
    paddingHorizontal: 10,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: palette.line,
    backgroundColor: palette.card,
    justifyContent: 'center',
  },
  navStatusText: {
    fontFamily: fonts.uiSemi,
    fontSize: 9,
    letterSpacing: 0.8,
    color: palette.inkMuted,
  },
  titleBlock: {
    paddingHorizontal: 20,
    marginTop: 22,
    marginBottom: 14,
  },
  eyebrow: {
    fontFamily: fonts.uiSemi,
    fontSize: 9.5,
    letterSpacing: 1.9,
    color: palette.emberDeep,
    marginBottom: 5,
  },
  pageTitle: {
    fontFamily: fonts.display,
    fontSize: 34,
    lineHeight: 38,
    letterSpacing: -0.6,
    color: palette.ink,
  },
  subtitle: {
    fontFamily: fonts.ui,
    fontSize: 12,
    lineHeight: 18,
    color: palette.inkMuted,
    marginTop: 6,
  },
  notice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
    marginHorizontal: 20,
    marginBottom: 12,
    padding: 12,
    borderRadius: radius.md,
    backgroundColor: palette.emberMist,
    borderWidth: 1,
    borderColor: 'rgba(143, 52, 29, 0.18)',
  },
  noticeText: {
    flex: 1,
    fontFamily: fonts.ui,
    fontSize: 11.5,
    lineHeight: 17,
    color: palette.emberDeep,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 20,
    marginTop: 6,
  },
  searchField: {
    flex: 1,
  },
  searchButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: palette.inverseSurface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorCard: {
    marginHorizontal: 20,
    marginTop: 14,
    padding: 14,
    borderRadius: radius.md,
    backgroundColor: palette.emberSoft,
    borderWidth: 1,
    borderColor: 'rgba(166, 58, 44, 0.2)',
    gap: 5,
  },
  errorTitle: {
    fontFamily: fonts.uiSemi,
    fontSize: 12,
    color: palette.danger,
  },
  errorBody: {
    fontFamily: fonts.ui,
    fontSize: 11.5,
    lineHeight: 17,
    color: palette.inkSoft,
  },
  retry: {
    alignSelf: 'flex-start',
    marginTop: 5,
    paddingVertical: 5,
  },
  retryText: {
    fontFamily: fonts.uiSemi,
    fontSize: 11,
    color: palette.danger,
  },
  listHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginTop: 22,
    marginBottom: 8,
  },
  listTitle: {
    flex: 1,
    fontFamily: fonts.display,
    fontSize: 19,
    color: palette.ink,
  },
  listCount: {
    fontFamily: fonts.ui,
    fontSize: 11,
    color: palette.inkMuted,
  },
  loadingWrap: {
    alignItems: 'center',
    paddingVertical: 30,
    gap: 10,
  },
  loadingText: {
    fontFamily: fonts.ui,
    fontSize: 12,
    color: palette.inkMuted,
  },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginHorizontal: 20,
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: palette.line,
  },
  cover: {
    width: 40,
    height: 58,
    borderRadius: 7,
    backgroundColor: palette.paperDeep,
  },
  coverFallback: {
    width: 40,
    height: 58,
    borderRadius: 7,
    backgroundColor: palette.paperDeep,
    alignItems: 'center',
    justifyContent: 'center',
  },
  coverLetter: {
    fontFamily: fonts.display,
    fontSize: 18,
    color: palette.inkMuted,
  },
  resultCopy: {
    flex: 1,
    gap: 3,
  },
  resultName: {
    fontFamily: fonts.uiSemi,
    fontSize: 13,
    lineHeight: 18,
    color: palette.ink,
  },
  resultMeta: {
    fontFamily: fonts.ui,
    fontSize: 10,
    color: palette.inkMuted,
  },
  moreWrap: {
    paddingVertical: 20,
    alignItems: 'center',
  },
  footer: {
    paddingHorizontal: 28,
    paddingTop: 22,
    alignItems: 'center',
  },
  footerText: {
    fontFamily: fonts.ui,
    fontSize: 10,
    lineHeight: 15,
    color: palette.inkFaint,
    textAlign: 'center',
  },
  empty: {
    alignItems: 'center',
    paddingHorizontal: 32,
    paddingVertical: 26,
    gap: 5,
  },
  emptyTitle: {
    fontFamily: fonts.display,
    fontSize: 20,
    color: palette.ink,
  },
  emptyBody: {
    fontFamily: fonts.ui,
    fontSize: 12,
    lineHeight: 17,
    color: palette.inkMuted,
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.7,
  },
});
