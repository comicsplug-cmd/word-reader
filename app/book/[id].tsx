import { useMemo, useState } from 'react';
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
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  Check,
  ChevronRight,
  Compass,
  Download,
  ExternalLink,
  Star,
} from 'lucide-react-native';
import {
  formatChapters,
  formatRating,
  getBook,
  readingStatusLabel,
  relativeUpdate,
} from '@/data/catalog';
import type { Chapter } from '@/data/types';
import { useLibrary } from '@/store/useLibrary';
import { useSettings } from '@/store/useSettings';
import { chooseVault, downloadChapters } from '@/services/vault';
import { AmbientBackdrop } from '@/components/AmbientBackdrop';
import { BookCover } from '@/components/BookCover';
import { Button } from '@/components/Button';
import { IconButton } from '@/components/IconButton';
import { SectionHeader } from '@/components/SectionHeader';
import { withAlpha, fonts, radius, useWordStyles, type Palette } from '@/theme';

interface DownloadState {
  status: 'idle' | 'working' | 'done' | 'error';
  done: number;
  total: number;
  message?: string;
}

const IDLE: DownloadState = { status: 'idle', done: 0, total: 0 };

export default function BookScreen() {
  const { palette, styles } = useWordStyles(makeStyles);

  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const book = getBook(id);

  const progress = useLibrary(state => state.progress);
  const finished = useLibrary(state => state.finished);
  const saved = useLibrary(state => state.saved);
  const readChapters = useLibrary(state => state.readChapters);
  const toggleSaved = useLibrary(state => state.toggleSaved);
  const setVault = useSettings(state => state.setVault);
  const vaultUri = useSettings(state => state.vaultUri);
  const vaultName = useSettings(state => state.vaultName);
  const downloads = useSettings(state => state.downloads);
  const recordDownload = useSettings(state => state.recordDownload);

  const [download, setDownload] = useState<DownloadState>(IDLE);

  const chapters = (book?.chapterContent ?? []) as Chapter[];
  const readable = chapters.length > 0;

  const readSet = useMemo(
    () => new Set(book ? readChapters[book.id] ?? [] : []),
    [book, readChapters],
  );

  if (!book) {
    return (
      <SafeAreaView style={styles.missing}>
        <Text style={styles.missingTitle}>This book slipped away.</Text>
        <Button label="Back to the library" onPress={() => router.replace('/(tabs)')} />
      </SafeAreaView>
    );
  }

  const entry = progress[book.id];
  const isFinished = Boolean(finished[book.id]);
  const isSaved = Boolean(saved[book.id]);
  const totalChapters = chapters.length || book.chapters;
  const currentChapter = isFinished ? 0 : entry?.chapterIndex ?? 0;
  const downloadEntry = downloads[book.id];

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)');
  };

  const openReader = (chapter: number) => {
    router.push({
      pathname: '/read/[id]',
      params: { id: book.id, chapter: String(chapter) },
    });
  };

  const handleDownload = async () => {
    if (!readable || download.status === 'working') return;

    try {
      let location = vaultUri
        ? { uri: vaultUri, name: vaultName ?? 'Vault' }
        : await chooseVault();

      if (!location) return;
      if (!vaultUri) setVault(location.uri, location.name);

      const indexes = chapters.map((_, index) => index);
      setDownload({ status: 'working', done: 0, total: indexes.length });

      const result = await downloadChapters(
        book,
        location,
        indexes,
        (done, total) => setDownload({ status: 'working', done, total }),
      );

      recordDownload(book.id, result.saved + result.skipped, result.folderName);
      setDownload({
        status: 'done',
        done: result.saved + result.skipped,
        total: indexes.length,
        message: `${
          result.saved ? `${result.saved} chapter${result.saved === 1 ? '' : 's'} saved` : 'Everything was already there'
        }${result.skipped ? ` · ${result.skipped} skipped` : ''} to ${result.folderName}.`,
      });
    } catch (error) {
      setDownload({
        status: 'error',
        done: 0,
        total: chapters.length,
        message:
          error instanceof Error
            ? error.message
            : 'The vault could not be written to. Try choosing the folder again.',
      });
    }
  };

  const primaryLabel = readable
    ? isFinished
      ? 'Read again'
      : entry
        ? `Continue · Chapter ${currentChapter + 1}`
        : 'Start reading'
    : 'Find a source';

  const header = (
    <View>
      <View style={styles.navBar}>
        <IconButton
          icon={<ArrowLeft size={20} color={palette.inkSoft} />}
          onPress={goBack}
          accessibilityLabel="Go back"
        />
        <IconButton
          icon={
            <Bookmark
              size={19}
              color={isSaved ? palette.emberDeep : palette.inkSoft}
              fill={isSaved ? palette.emberDeep : 'transparent'}
            />
          }
          onPress={() => toggleSaved(book.id)}
          accessibilityLabel={isSaved ? 'Remove from library' : 'Save to library'}
        />
      </View>

      <View style={styles.hero}>
        <View style={styles.coverWrap}>
          <BookCover book={book} width={128} height={184} radius={12} />
        </View>
        <View style={styles.heroCopy}>
          <Text style={styles.heroEyebrow}>
            {book.kind === 'classic'
              ? 'CLASSIC'
              : book.kind === 'fanfiction'
                ? 'FANFICTION'
                : 'NOVEL'}
            {book.year ? ` · ${book.year}` : ''}
          </Text>
          <Text style={styles.title} numberOfLines={5}>
            {book.title}
          </Text>
          <Text style={styles.author} numberOfLines={2}>
            {book.author || 'Unknown author'}
          </Text>
          <View style={styles.metaRow}>
            <View style={styles.rating}>
              <Star size={12} color={palette.gold} fill={palette.gold} />
              <Text style={styles.ratingText}>{formatRating(book.rating)}</Text>
            </View>
            <View style={styles.dot} />
            <Text style={styles.metaText}>{formatChapters(book.chapters)}</Text>
          </View>
          <View style={styles.statusPill}>
            <View
              style={[
                styles.statusDot,
                { backgroundColor: book.completed ? palette.moss : palette.gold },
              ]}
            />
            <Text style={styles.statusText}>{readingStatusLabel(book)}</Text>
          </View>
        </View>
      </View>

      <View style={styles.actions}>
        <View style={styles.primaryWrap}>
          <Button
            label={primaryLabel}
            fullWidth
            onPress={() => {
              if (readable) openReader(currentChapter);
              else router.push('/settings/sources');
            }}
          />
        </View>
        <View style={!readable ? styles.disabled : undefined} pointerEvents={readable ? 'auto' : 'none'}>
          <IconButton
            icon={
              download.status === 'working' ? (
                <ActivityIndicator size="small" color={palette.inkSoft} />
              ) : (
                <Download size={19} color={palette.inkSoft} />
              )
            }
            onPress={handleDownload}
            accessibilityLabel="Download chapters to the vault"
            size={50}
          />
        </View>
      </View>

      {download.status !== 'idle' ? (
        <View
          style={[
            styles.downloadBanner,
            download.status === 'error' && styles.downloadBannerError,
          ]}
        >
          {download.status === 'working' ? (
            <ActivityIndicator size="small" color={palette.emberDeep} />
          ) : download.status === 'done' ? (
            <Check size={16} color={palette.moss} strokeWidth={2.8} />
          ) : (
            <Download size={16} color={palette.danger} />
          )}
          <Text
            style={[
              styles.downloadText,
              download.status === 'error' && styles.downloadTextError,
            ]}
          >
            {download.status === 'working'
              ? `Saving chapter ${download.done} of ${download.total}…`
              : download.message}
          </Text>
        </View>
      ) : null}

      <View style={styles.synopsisCard}>
        <Text style={styles.sectionLabel}>SYNOPSIS</Text>
        <Text style={styles.synopsis}>
          {book.description || 'No synopsis has been written for this book yet.'}
        </Text>
        <View style={styles.tags}>
          {[...new Set([...book.genres, ...book.tags])].slice(0, 12).map(tag => (
            <Pressable
              key={tag}
              onPress={() =>
                router.push({
                  pathname: '/(tabs)/explore',
                  params: { genre: tag, sort: 'rating' },
                })
              }
              style={({ pressed }) => [styles.tag, pressed && styles.pressed]}
            >
              <Text style={styles.tagText}>{tag}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      <View style={styles.details}>
        <View style={styles.detailItem}>
          <Text style={styles.detailLabel}>STATUS</Text>
          <Text style={styles.detailValue}>{readingStatusLabel(book)}</Text>
        </View>
        <View style={styles.detailItem}>
          <Text style={styles.detailLabel}>PUBLISHER</Text>
          <Text style={styles.detailValue} numberOfLines={1}>
            {book.publisher ?? 'Unknown'}
          </Text>
        </View>
        <View style={styles.detailItem}>
          <Text style={styles.detailLabel}>UPDATED</Text>
          <Text style={styles.detailValue} numberOfLines={1}>
            {book.lastUpdated
              ? relativeUpdate(book.lastUpdated).replace('Updated ', '')
              : '—'}
          </Text>
        </View>
      </View>

      {readable ? (
        <View style={styles.chaptersHeader}>
          <SectionHeader
            title="Chapters"
            eyebrow="THE CONTENTS"
            subtitle={`${chapters.length} chapters${
              downloadEntry ? ' · saved in your vault' : ''
            }`}
          />
        </View>
      ) : (
        <View style={styles.pairingWrap}>
          <View style={styles.pairingCard}>
            <View style={styles.pairingIcon}>
              <Compass size={22} color={palette.emberDeep} />
            </View>
            <Text style={styles.pairingTitle}>No source paired yet.</Text>
            <Text style={styles.pairingBody}>
              WORD holds this book’s identity and metadata. Chapter discovery runs
              through the WORD source pack — once a source is paired, this page
              becomes a readable, storable edition.
            </Text>
            <View style={styles.pairingActions}>
              <Button
                label="Manage sources"
                variant="soft"
                onPress={() => router.push('/settings/sources')}
              />
              {book.sourceUrl ? (
                <Pressable
                  onPress={() => void Linking.openURL(book.sourceUrl!)}
                  style={({ pressed }) => [styles.external, pressed && styles.pressed]}
                >
                  <Text style={styles.externalText}>View catalog page</Text>
                  <ExternalLink size={13} color={palette.emberDeep} />
                </Pressable>
              ) : null}
            </View>
          </View>
        </View>
      )}

      {readable ? (
        <View style={styles.chapterHint}>
          <BookmarkCheck size={13} color={palette.inkFaint} />
          <Text style={styles.chapterHintText}>
            Files are written as Markdown, one chapter at a time.
          </Text>
        </View>
      ) : null}
    </View>
  );

  return (
    <View style={styles.safe}>
      <AmbientBackdrop cover={book.cover} />
      <SafeAreaView edges={['top']} style={styles.safe}>
        <FlatList
          data={readable ? chapters : []}
          keyExtractor={(chapter, index) => `${chapter.title}-${index}`}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}
          ListHeaderComponent={header}
          renderItem={({ item, index }) => {
            const isRead = readSet.has(index);
            const isCurrent = !isFinished && entry?.chapterIndex === index;
            return (
              <Pressable
                onPress={() => openReader(index)}
                style={({ pressed }) => [
                  styles.chapterRow,
                  isCurrent && styles.chapterRowCurrent,
                  pressed && styles.pressed,
                ]}
              >
                <View
                  style={[
                    styles.chapterNumber,
                    isRead && styles.chapterNumberRead,
                    isCurrent && styles.chapterNumberCurrent,
                  ]}
                >
                  <Text
                    style={[
                      styles.chapterNumberText,
                      (isRead || isCurrent) && styles.chapterNumberTextActive,
                    ]}
                  >
                    {String(index + 1).padStart(2, '0')}
                  </Text>
                </View>
                <View style={styles.chapterCopy}>
                  <Text style={styles.chapterTitle} numberOfLines={1}>
                    {item.title}
                  </Text>
                  <Text style={styles.chapterMeta}>
                    {isRead ? 'Read' : isCurrent ? 'In progress' : `Chapter ${index + 1}`}
                  </Text>
                </View>
                {isRead ? <Check size={15} color={palette.moss} strokeWidth={2.6} /> : null}
                <ChevronRight size={16} color={palette.inkFaint} />
              </Pressable>
            );
          }}
          ListFooterComponent={
            <View style={styles.footer}>
              <Text style={styles.footerText}>
                {book.publisher
                  ? `Text credit: ${book.publisher}.`
                  : 'Chapter text is provided by its source.'}
              </Text>
              <Text style={styles.footerText}>
                Catalog metadata from MangaUpdates. WORD holds no chapter text of its
                own.
              </Text>
            </View>
          }
        />
      </SafeAreaView>
    </View>
  );
}

const makeStyles = (palette: Palette) => StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  content: {
    paddingBottom: 140,
  },
  navBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 6,
  },
  hero: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 17,
    paddingHorizontal: 20,
    paddingTop: 26,
  },
  coverWrap: {
    transform: [{ rotate: '-1.5deg' }],
  },
  heroCopy: {
    flex: 1,
    paddingBottom: 2,
  },
  heroEyebrow: {
    fontFamily: fonts.uiSemi,
    fontSize: 9.5,
    letterSpacing: 1.7,
    color: palette.emberDeep,
    marginBottom: 7,
  },
  title: {
    fontFamily: fonts.display,
    fontSize: 27,
    lineHeight: 30,
    letterSpacing: -0.3,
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
    marginTop: 12,
  },
  rating: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  ratingText: {
    fontFamily: fonts.uiSemi,
    fontSize: 11.5,
    color: palette.ink,
  },
  dot: {
    width: 3,
    height: 3,
    borderRadius: 2,
    backgroundColor: palette.inkFaint,
  },
  metaText: {
    fontFamily: fonts.ui,
    fontSize: 11.5,
    color: palette.inkMuted,
  },
  statusPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 25,
    paddingHorizontal: 9,
    borderRadius: radius.pill,
    backgroundColor: withAlpha(palette.card, 0.7),
    borderWidth: 1,
    borderColor: palette.line,
    marginTop: 11,
  },
  statusDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
  },
  statusText: {
    fontFamily: fonts.uiMedium,
    fontSize: 10,
    color: palette.inkSoft,
  },
  actions: {
    flexDirection: 'row',
    gap: 9,
    paddingHorizontal: 20,
    marginTop: 22,
  },
  primaryWrap: {
    flex: 1,
  },
  disabled: {
    opacity: 0.38,
  },
  downloadBanner: {
    marginHorizontal: 20,
    marginTop: 12,
    padding: 12,
    borderRadius: 12,
    backgroundColor: palette.mossSoft,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  downloadBannerError: {
    backgroundColor: palette.emberSoft,
  },
  downloadText: {
    flex: 1,
    fontFamily: fonts.uiMedium,
    fontSize: 11.5,
    lineHeight: 16,
    color: palette.moss,
  },
  downloadTextError: {
    color: palette.danger,
  },
  synopsisCard: {
    marginHorizontal: 20,
    marginTop: 22,
    padding: 18,
    borderRadius: radius.lg,
    backgroundColor: withAlpha(palette.card, 0.76),
    borderWidth: 1,
    borderColor: palette.line,
  },
  sectionLabel: {
    fontFamily: fonts.uiSemi,
    fontSize: 9.5,
    letterSpacing: 1.7,
    color: palette.inkMuted,
    marginBottom: 9,
  },
  synopsis: {
    fontFamily: fonts.ui,
    fontSize: 14.5,
    lineHeight: 22,
    color: palette.inkSoft,
  },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 15,
  },
  tag: {
    height: 27,
    paddingHorizontal: 10,
    borderRadius: radius.pill,
    backgroundColor: palette.paperDeep,
    justifyContent: 'center',
  },
  tagText: {
    fontFamily: fonts.uiMedium,
    fontSize: 10.5,
    color: palette.inkSoft,
  },
  details: {
    flexDirection: 'row',
    marginHorizontal: 20,
    marginTop: 14,
    padding: 14,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: palette.line,
    backgroundColor: withAlpha(palette.card, 0.5),
    gap: 10,
  },
  detailItem: {
    flex: 1,
  },
  detailLabel: {
    fontFamily: fonts.uiSemi,
    fontSize: 8,
    letterSpacing: 1.2,
    color: palette.inkFaint,
    marginBottom: 4,
  },
  detailValue: {
    fontFamily: fonts.uiMedium,
    fontSize: 11.5,
    color: palette.inkSoft,
  },
  chaptersHeader: {
    marginTop: 30,
  },
  pairingWrap: {
    paddingHorizontal: 20,
    marginTop: 26,
  },
  pairingCard: {
    padding: 20,
    borderRadius: radius.lg,
    backgroundColor: withAlpha(palette.card, 0.8),
    borderWidth: 1,
    borderColor: palette.line,
  },
  pairingIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: palette.emberMist,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  pairingTitle: {
    fontFamily: fonts.display,
    fontSize: 22,
    color: palette.ink,
  },
  pairingBody: {
    fontFamily: fonts.ui,
    fontSize: 13,
    lineHeight: 19,
    color: palette.inkSoft,
    marginTop: 7,
  },
  pairingActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginTop: 16,
  },
  external: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  externalText: {
    fontFamily: fonts.uiSemi,
    fontSize: 12,
    color: palette.emberDeep,
  },
  chapterHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 20,
    marginTop: 12,
    marginBottom: 14,
  },
  chapterHintText: {
    fontFamily: fonts.ui,
    fontSize: 10.5,
    color: palette.inkFaint,
  },
  chapterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginHorizontal: 20,
    marginBottom: 8,
    padding: 11,
    paddingRight: 14,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: palette.line,
    backgroundColor: withAlpha(palette.card, 0.72),
  },
  chapterRowCurrent: {
    borderColor: 'rgba(184, 74, 43, 0.35)',
    backgroundColor: palette.emberMist,
  },
  chapterNumber: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: palette.paperDeep,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chapterNumberRead: {
    backgroundColor: palette.mossSoft,
  },
  chapterNumberCurrent: {
    backgroundColor: palette.ember,
  },
  chapterNumberText: {
    fontFamily: fonts.uiSemi,
    fontSize: 10.5,
    color: palette.inkMuted,
  },
  chapterNumberTextActive: {
    color: palette.cream,
  },
  chapterCopy: {
    flex: 1,
    gap: 2,
  },
  chapterTitle: {
    fontFamily: fonts.uiSemi,
    fontSize: 13.5,
    color: palette.ink,
  },
  chapterMeta: {
    fontFamily: fonts.ui,
    fontSize: 10.5,
    color: palette.inkMuted,
  },
  footer: {
    paddingHorizontal: 30,
    paddingTop: 22,
    alignItems: 'center',
    gap: 6,
  },
  footerText: {
    fontFamily: fonts.ui,
    fontSize: 10,
    lineHeight: 15,
    color: palette.inkFaint,
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.7,
  },
  missing: {
    flex: 1,
    backgroundColor: palette.paper,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 30,
    gap: 16,
  },
  missingTitle: {
    fontFamily: fonts.display,
    fontSize: 28,
    color: palette.ink,
  },
});
