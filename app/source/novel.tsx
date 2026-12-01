import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Linking,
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
  BookOpen,
  ChevronRight,
  ExternalLink,
  ShieldAlert,
} from 'lucide-react-native';
import { Button } from '@/components/Button';
import { IconButton } from '@/components/IconButton';
import { openNovel, SourceError, type SourceNovel } from '@/services/sourceEngine';
import { withAlpha, fonts, radius, useWordStyles, type Palette } from '@/theme';

function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default function SourceNovelScreen() {
  const { palette, styles } = useWordStyles(makeStyles);

  const router = useRouter();
  const params = useLocalSearchParams<{
    sourceId?: string | string[];
    path?: string | string[];
    title?: string | string[];
  }>();
  const sourceId = firstParam(params.sourceId);
  const path = firstParam(params.path);
  const fallbackTitle = firstParam(params.title);

  const [novel, setNovel] = useState<SourceNovel | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [coverFailed, setCoverFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    if (!sourceId || !path) {
      setLoading(false);
      setError('No book was selected.');
      return;
    }
    setLoading(true);
    setError(null);
    openNovel(sourceId, path)
      .then(result => {
        if (alive) setNovel(result);
      })
      .catch(caught => {
        if (!alive) return;
        setError(
          caught instanceof SourceError && caught.needsVerification
            ? caught.message
            : caught instanceof Error
              ? caught.message
              : 'The source did not return this book.',
        );
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [sourceId, path]);

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/settings/sources');
  };

  const openChapter = (chapterPath: string, chapterTitle: string, index: number) => {
    if (!novel) return;
    router.push({
      pathname: '/source/read',
      params: {
        sourceId: novel.sourceId,
        path: chapterPath,
        title: chapterTitle,
        novel: novel.title,
        author: novel.author,
        chapterNumber: String(index + 1),
        chapterCount: String(novel.chapters.length),
        sourceName: novel.sourceName,
        sourceUrl: novel.sourceUrl,
      },
    });
  };

  const labels = useMemo(() => {
    if (!novel) return [];
    return [...new Set([novel.anchor, ...novel.genres, ...novel.tags])].slice(0, 14);
  }, [novel]);

  const header = novel ? (
    <View>
      <View style={styles.nav}>
        <IconButton
          icon={<ArrowLeft size={20} color={palette.inkSoft} />}
          onPress={goBack}
          accessibilityLabel="Go back"
        />
        <Pressable
          onPress={() => void Linking.openURL(novel.sourceUrl)}
          style={({ pressed }) => [styles.external, pressed && styles.pressed]}
        >
          <Text style={styles.externalText}>Open on {novel.sourceName}</Text>
          <ExternalLink size={12} color={palette.emberDeep} />
        </Pressable>
      </View>

      <View style={styles.hero}>
        {novel.cover && !coverFailed ? (
          <Image
            source={{ uri: novel.cover }}
            style={styles.cover}
            contentFit="cover"
            onError={() => setCoverFailed(true)}
            cachePolicy="memory-disk"
          />
        ) : (
          <View style={[styles.cover, styles.coverFallback]}>
            <Text style={styles.coverLetter}>
              {novel.title.slice(0, 1).toUpperCase()}
            </Text>
          </View>
        )}
        <View style={styles.heroCopy}>
          <Text style={styles.eyebrow}>
            {novel.space === 'fanfiction' ? 'FANFICTION' : 'NOVEL'} ·{' '}
            {novel.anchor.toUpperCase()}
          </Text>
          <Text style={styles.title}>{novel.title}</Text>
          <Text style={styles.author} numberOfLines={2}>
            {novel.author || 'Unknown author'}
          </Text>
          <View style={styles.metaRow}>
            <Text style={styles.metaText}>
              {novel.chapters.length} chapter
              {novel.chapters.length === 1 ? '' : 's'}
            </Text>
            <View style={styles.dot} />
            <Text style={styles.metaText}>{novel.status || 'Unknown status'}</Text>
          </View>
        </View>
      </View>

      <View style={styles.actions}>
        <Button
          label={novel.chapters.length ? 'Start reading' : 'No chapters found'}
          fullWidth
          disabled={!novel.chapters.length}
          onPress={() => {
            const first = novel.chapters[0];
            if (first) openChapter(first.path, first.name, 0);
          }}
        />
      </View>

      {novel.summary ? (
        <View style={styles.synopsisCard}>
          <Text style={styles.sectionLabel}>SYNOPSIS</Text>
          <Text style={styles.synopsis}>{novel.summary}</Text>
          {labels.length ? (
            <View style={styles.tags}>
              {labels.map(label => (
                <View key={label} style={styles.tag}>
                  <Text style={styles.tagText}>{label}</Text>
                </View>
              ))}
            </View>
          ) : null}
        </View>
      ) : null}

      <View style={styles.chapterHeader}>
        <View style={styles.chapterHeading}>
          <BookOpen size={15} color={palette.emberDeep} />
          <Text style={styles.chapterHeadingText}>Chapters</Text>
        </View>
        <Text style={styles.chapterCount}>{novel.chapters.length}</Text>
      </View>
    </View>
  ) : null;

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={palette.ember} />
          <Text style={styles.centerText}>Reading {fallbackTitle ?? 'the book'}…</Text>
        </View>
      ) : error || !novel ? (
        <View style={styles.center}>
          <ShieldAlert size={26} color={palette.emberDeep} />
          <Text style={styles.errorTitle}>This book did not open.</Text>
          <Text style={styles.errorBody}>{error ?? 'The source returned nothing.'}</Text>
          <Button label="Back to the source" variant="soft" onPress={goBack} />
        </View>
      ) : (
        <FlatList
          data={novel.chapters}
          keyExtractor={(chapter, index) => `${chapter.path}-${index}`}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}
          ListHeaderComponent={header ?? undefined}
          initialNumToRender={18}
          windowSize={11}
          renderItem={({ item, index }) => (
            <Pressable
              onPress={() => openChapter(item.path, item.name, index)}
              style={({ pressed }) => [styles.chapterRow, pressed && styles.pressed]}
            >
              <View style={styles.chapterNumber}>
                <Text style={styles.chapterNumberText}>
                  {String(index + 1).padStart(2, '0')}
                </Text>
              </View>
              <Text style={styles.chapterTitle} numberOfLines={2}>
                {item.name}
              </Text>
              <ChevronRight size={15} color={palette.inkFaint} />
            </Pressable>
          )}
          ListFooterComponent={
            <Text style={styles.footer}>
              Chapter text is fetched from {novel.sourceName} at read time and is
              never bundled with WORD.
            </Text>
          }
        />
      )}
    </SafeAreaView>
  );
}

const makeStyles = (palette: Palette) => StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: palette.paper,
  },
  content: {
    paddingBottom: 60,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    gap: 12,
  },
  centerText: {
    fontFamily: fonts.ui,
    fontSize: 12,
    color: palette.inkMuted,
  },
  nav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 6,
  },
  external: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    height: 30,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: palette.line,
    backgroundColor: palette.card,
  },
  externalText: {
    fontFamily: fonts.uiSemi,
    fontSize: 10,
    color: palette.emberDeep,
  },
  hero: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 16,
    paddingHorizontal: 20,
    paddingTop: 22,
  },
  cover: {
    width: 118,
    height: 172,
    borderRadius: 10,
    backgroundColor: palette.paperDeep,
  },
  coverFallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  coverLetter: {
    fontFamily: fonts.display,
    fontSize: 40,
    color: palette.inkMuted,
  },
  heroCopy: {
    flex: 1,
    paddingBottom: 2,
  },
  eyebrow: {
    fontFamily: fonts.uiSemi,
    fontSize: 9,
    letterSpacing: 1.5,
    color: palette.emberDeep,
    marginBottom: 6,
  },
  title: {
    fontFamily: fonts.display,
    fontSize: 25,
    lineHeight: 29,
    color: palette.ink,
  },
  author: {
    fontFamily: fonts.uiMedium,
    fontSize: 12.5,
    lineHeight: 17,
    color: palette.inkSoft,
    marginTop: 6,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 10,
  },
  metaText: {
    fontFamily: fonts.ui,
    fontSize: 10.5,
    color: palette.inkMuted,
  },
  dot: {
    width: 3,
    height: 3,
    borderRadius: 2,
    backgroundColor: palette.inkFaint,
  },
  actions: {
    paddingHorizontal: 20,
    marginTop: 20,
  },
  synopsisCard: {
    marginHorizontal: 20,
    marginTop: 20,
    padding: 17,
    borderRadius: radius.lg,
    backgroundColor: withAlpha(palette.card, 0.78),
    borderWidth: 1,
    borderColor: palette.line,
  },
  sectionLabel: {
    fontFamily: fonts.uiSemi,
    fontSize: 9,
    letterSpacing: 1.6,
    color: palette.inkMuted,
    marginBottom: 8,
  },
  synopsis: {
    fontFamily: fonts.ui,
    fontSize: 14,
    lineHeight: 21,
    color: palette.inkSoft,
  },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 14,
  },
  tag: {
    height: 26,
    paddingHorizontal: 9,
    borderRadius: radius.pill,
    backgroundColor: palette.paperDeep,
    justifyContent: 'center',
  },
  tagText: {
    fontFamily: fonts.uiMedium,
    fontSize: 10,
    color: palette.inkSoft,
  },
  chapterHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginTop: 26,
    marginBottom: 8,
  },
  chapterHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  chapterHeadingText: {
    fontFamily: fonts.display,
    fontSize: 20,
    color: palette.ink,
  },
  chapterCount: {
    fontFamily: fonts.ui,
    fontSize: 11,
    color: palette.inkMuted,
  },
  chapterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    marginHorizontal: 20,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: palette.line,
  },
  chapterNumber: {
    width: 30,
    height: 30,
    borderRadius: 9,
    backgroundColor: palette.paperDeep,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chapterNumberText: {
    fontFamily: fonts.uiSemi,
    fontSize: 9.5,
    color: palette.inkMuted,
  },
  chapterTitle: {
    flex: 1,
    fontFamily: fonts.uiMedium,
    fontSize: 12.5,
    lineHeight: 17,
    color: palette.ink,
  },
  footer: {
    fontFamily: fonts.ui,
    fontSize: 10,
    lineHeight: 15,
    color: palette.inkFaint,
    textAlign: 'center',
    paddingHorizontal: 32,
    paddingTop: 22,
  },
  errorTitle: {
    fontFamily: fonts.display,
    fontSize: 22,
    color: palette.ink,
    textAlign: 'center',
  },
  errorBody: {
    fontFamily: fonts.ui,
    fontSize: 12.5,
    lineHeight: 18,
    color: palette.inkSoft,
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.7,
  },
});
