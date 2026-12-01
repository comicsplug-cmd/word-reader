import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Check, Download, FolderOpen, Settings2 } from 'lucide-react-native';
import { formatChapters, getBook } from '@/data/catalog';
import { useLibrary } from '@/store/useLibrary';
import { useSettings } from '@/store/useSettings';
import { BookListItem } from '@/components/BookListItem';
import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { Segmented } from '@/components/Segmented';
import { fonts, radius, useWordStyles, type Palette } from '@/theme';

type Tab = 'reading' | 'saved' | 'finished';

export default function LibraryScreen() {
  const { palette, styles } = useWordStyles(makeStyles);

  const router = useRouter();
  const [tab, setTab] = useState<Tab>('reading');
  const progress = useLibrary(state => state.progress);
  const saved = useLibrary(state => state.saved);
  const finished = useLibrary(state => state.finished);
  const downloads = useSettings(state => state.downloads);
  const vaultName = useSettings(state => state.vaultName);
  const vaultUri = useSettings(state => state.vaultUri);

  const reading = useMemo(
    () =>
      Object.entries(progress)
        .filter(([id]) => !finished[id])
        .sort((a, b) => b[1].updatedAt - a[1].updatedAt)
        .flatMap(([id, entry]) => {
          const book = getBook(id);
          return book ? [{ book, entry }] : [];
        }),
    [progress, finished],
  );

  const savedBooks = useMemo(
    () =>
      Object.entries(saved)
        .sort((a, b) => b[1] - a[1])
        .flatMap(([id]) => {
          const book = getBook(id);
          return book ? [book] : [];
        }),
    [saved],
  );

  const finishedBooks = useMemo(
    () =>
      Object.entries(finished)
        .sort((a, b) => b[1] - a[1])
        .flatMap(([id, at]) => {
          const book = getBook(id);
          return book ? [{ book, at }] : [];
        }),
    [finished],
  );

  const downloadStats = useMemo(() => {
    const entries = Object.values(downloads);
    return {
      books: entries.length,
      chapters: entries.reduce((total, item) => total + item.chapters, 0),
    };
  }, [downloads]);

  const counts: Record<Tab, number> = {
    reading: reading.length,
    saved: savedBooks.length,
    finished: finishedBooks.length,
  };

  const openBook = (id: string) =>
    router.push({ pathname: '/book/[id]', params: { id } });

  const openReader = (id: string, chapter: number) =>
    router.push({
      pathname: '/read/[id]',
      params: { id, chapter: String(chapter) },
    });

  const rows = () => {
    if (tab === 'reading') {
      if (!reading.length) {
        return (
          <EmptyState
            title="No bookmarks yet."
            description="Open a story and WORD will keep your place, chapter by chapter."
            action={
              <Button
                label="Browse the stacks"
                variant="soft"
                onPress={() => router.push('/(tabs)/explore')}
              />
            }
          />
        );
      }
      return (
        <View style={styles.rows}>
          {reading.map(({ book, entry }) => {
            const total = book.chapterContent?.length || book.chapters || 1;
            return (
              <BookListItem
                key={book.id}
                book={book}
                progress={(entry.chapterIndex + entry.ratio) / total}
                meta={`Chapter ${entry.chapterIndex + 1} of ${total} · ${Math.round(
                  ((entry.chapterIndex + entry.ratio) / total) * 100,
                )}%`}
                onPress={() => openReader(book.id, entry.chapterIndex)}
              />
            );
          })}
        </View>
      );
    }

    if (tab === 'saved') {
      if (!savedBooks.length) {
        return (
          <EmptyState
            title="Your shelf is waiting."
            description="Save a book and it will be here — no account, no cloud, no fuss."
            action={
              <Button
                label="Find something to read"
                variant="soft"
                onPress={() => router.push('/(tabs)/explore')}
              />
            }
          />
        );
      }
      return (
        <View style={styles.rows}>
          {savedBooks.map(book => (
            <BookListItem
              key={book.id}
              book={book}
              meta={formatChapters(book.chapters)}
              onPress={() => openBook(book.id)}
            />
          ))}
        </View>
      );
    }

    if (!finishedBooks.length) {
      return (
        <EmptyState
          title="No finished books yet."
          description="The last page is its own small reward. It will be counted here."
          action={
            <Button
              label="Keep reading"
              variant="soft"
              onPress={() => setTab('reading')}
            />
          }
        />
      );
    }

    return (
      <View style={styles.rows}>
        {finishedBooks.map(({ book, at }) => (
          <BookListItem
            key={book.id}
            book={book}
            meta={`Finished ${new Date(at).toLocaleDateString(undefined, {
              month: 'short',
              day: 'numeric',
            })}`}
            onPress={() => openBook(book.id)}
            right={
              <View style={styles.done}>
                <Check size={14} color={palette.moss} strokeWidth={2.6} />
              </View>
            }
          />
        ))}
      </View>
    );
  };

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <View style={styles.topBar}>
          <View>
            <Text style={styles.eyebrow}>YOUR SHELF</Text>
            <Text style={styles.pageTitle}>Library</Text>
          </View>
          <Pressable
            onPress={() => router.push('/settings/sources')}
            style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
          >
            <Settings2 size={19} color={palette.inkSoft} />
          </Pressable>
        </View>

        <Text style={styles.subtitle}>
          {Object.keys(progress).length + savedBooks.length > 0
            ? 'Kept here, on this device, for as long as you like.'
            : 'A quiet, private shelf. Your place is kept automatically.'}
        </Text>

        <View style={styles.segmentWrap}>
          <Segmented
            value={tab}
            onChange={setTab}
            options={[
              { value: 'reading', label: `Reading ${counts.reading}` },
              { value: 'saved', label: `Saved ${counts.saved}` },
              { value: 'finished', label: `Finished ${counts.finished}` },
            ]}
          />
        </View>

        <View style={styles.rowsWrap}>{rows()}</View>

        <Pressable
          onPress={() => router.push('/settings/vault')}
          style={({ pressed }) => [styles.vault, pressed && styles.pressed]}
        >
          <LinearGradient
            colors={[palette.night, '#30231A', '#4A3021']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.vaultTop}>
            <View style={styles.vaultIcon}>
              <FolderOpen size={20} color={palette.cream} />
            </View>
            <View style={styles.vaultCopy}>
              <Text style={styles.vaultEyebrow}>YOUR VAULT</Text>
              <Text style={styles.vaultTitle}>
                {vaultUri ? 'A shelf you own.' : 'Keep the words.'}
              </Text>
            </View>
            <Download size={18} color="rgba(255,247,234,0.5)" />
          </View>
          <Text style={styles.vaultBody}>
            {vaultUri
              ? `One .md file per chapter, saved in ${vaultName ?? 'your folder'}. Yours to keep, even without WORD.`
              : 'Choose a folder and WORD will write one .md file per chapter — portable, searchable, and yours.'}
          </Text>
          <View style={styles.vaultFoot}>
            <Text style={styles.vaultStat}>
              {downloadStats.books} {downloadStats.books === 1 ? 'book' : 'books'} ·{' '}
              {downloadStats.chapters} chapters saved
            </Text>
            <View style={styles.vaultButton}>
              <Text style={styles.vaultButtonText}>
                {vaultUri ? 'Manage' : 'Choose folder'}
              </Text>
            </View>
          </View>
        </Pressable>

        <Text style={styles.footer}>
          Stored on this device · No account required
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = (palette: Palette) => StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: palette.paper,
  },
  content: {
    paddingBottom: 136,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 6,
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
  iconButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: palette.card,
    borderWidth: 1,
    borderColor: palette.line,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 3,
  },
  subtitle: {
    fontFamily: fonts.ui,
    fontSize: 13.5,
    lineHeight: 19,
    color: palette.inkSoft,
    paddingHorizontal: 20,
    marginTop: 9,
  },
  segmentWrap: {
    paddingHorizontal: 20,
    marginTop: 22,
    marginBottom: 18,
  },
  rowsWrap: {
    paddingHorizontal: 20,
    minHeight: 190,
  },
  rows: {
    gap: 9,
  },
  done: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: palette.mossSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vault: {
    marginHorizontal: 20,
    marginTop: 28,
    borderRadius: radius.lg,
    padding: 18,
    overflow: 'hidden',
  },
  vaultTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  vaultIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: 'rgba(255, 247, 234, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  vaultCopy: {
    flex: 1,
  },
  vaultEyebrow: {
    fontFamily: fonts.uiSemi,
    fontSize: 9,
    letterSpacing: 1.6,
    color: 'rgba(255, 247, 234, 0.56)',
    marginBottom: 3,
  },
  vaultTitle: {
    fontFamily: fonts.display,
    fontSize: 23,
    color: palette.cream,
  },
  vaultBody: {
    fontFamily: fonts.ui,
    fontSize: 12.5,
    lineHeight: 18,
    color: 'rgba(255, 247, 234, 0.7)',
    marginTop: 13,
    maxWidth: 320,
  },
  vaultFoot: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 17,
    gap: 10,
  },
  vaultStat: {
    flex: 1,
    fontFamily: fonts.ui,
    fontSize: 10.5,
    color: 'rgba(255, 247, 234, 0.5)',
  },
  vaultButton: {
    height: 33,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    backgroundColor: palette.cream,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vaultButtonText: {
    fontFamily: fonts.uiSemi,
    fontSize: 12,
    color: palette.inkOnCream,
  },
  footer: {
    fontFamily: fonts.ui,
    fontSize: 10.5,
    color: palette.inkFaint,
    textAlign: 'center',
    marginTop: 22,
  },
  pressed: {
    opacity: 0.75,
  },
});
