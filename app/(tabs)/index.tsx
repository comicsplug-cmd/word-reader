import { useMemo } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowRight, BookOpen, Flame, Search, Star } from 'lucide-react-native';
import {
  BOOKS,
  COMPLETED,
  FANFICTION,
  FRESHLY_UPDATED,
  HERO_BOOK,
  NEW_ARRIVALS,
  recommendationsFor,
  relativeUpdate,
  TOP_RATED,
  TRENDING,
  formatChapters,
  formatRating,
  getBook,
} from '@/data/catalog';
import { useLibrary, readingStreak } from '@/store/useLibrary';
import { BookCover } from '@/components/BookCover';
import { GlyphMark, Wordmark } from '@/components/Brand';
import { IconButton } from '@/components/IconButton';
import { ProgressBar } from '@/components/ProgressBar';
import { SectionHeader } from '@/components/SectionHeader';
import { Shelf } from '@/components/Shelf';
import { fonts, radius, softShadow, useWordStyles, type Palette } from '@/theme';

function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 5) return 'Still up?';
  if (hour < 12) return 'Good morning.';
  if (hour < 17) return 'Good afternoon.';
  return 'Good evening.';
}

export default function HomeScreen() {
  const { palette, styles } = useWordStyles(makeStyles);

  const router = useRouter();
  const progress = useLibrary(state => state.progress);
  const saved = useLibrary(state => state.saved);
  const finished = useLibrary(state => state.finished);
  const secondsByDay = useLibrary(state => state.secondsByDay);

  const streak = readingStreak(secondsByDay);

  const continueReading = useMemo(() => {
    const entries = Object.entries(progress)
      .filter(([id]) => !finished[id])
      .sort((a, b) => b[1].updatedAt - a[1].updatedAt);
    for (const [id, entry] of entries) {
      const book = getBook(id);
      if (book) return { book, entry };
    }
    return null;
  }, [progress, finished]);

  const recommendations = useMemo(() => {
    const counts = new Map<string, number>();
    const seen = new Set<string>([
      ...Object.keys(progress),
      ...Object.keys(finished),
      ...Object.keys(saved),
    ]);

    for (const id of seen) {
      const book = getBook(id);
      if (!book) continue;
      for (const genre of book.genres) {
        counts.set(genre, (counts.get(genre) ?? 0) + 1);
      }
    }

    const favorites = [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 2)
      .map(([genre]) => genre);

    const books = favorites.length
      ? recommendationsFor(favorites, 24).filter(book => !seen.has(book.id))
      : TOP_RATED;

    return {
      books: books.slice(0, 14),
      favorites,
    };
  }, [progress, saved, finished]);

  const dateLabel = new Date()
    .toLocaleDateString(undefined, {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
    })
    .toUpperCase();

  const openBook = (id: string) =>
    router.push({ pathname: '/book/[id]', params: { id } });

  const openExplore = (params: Record<string, string>) =>
    router.push({ pathname: '/(tabs)/explore', params });

  const heroTotal = HERO_BOOK.chapterContent?.length ?? HERO_BOOK.chapters;

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <View style={styles.topBar}>
          <Wordmark size="sm" />
          <View style={styles.topActions}>
            {streak > 0 ? (
              <View style={styles.streak}>
                <Flame size={14} color={palette.ember} fill={palette.ember} />
                <Text style={styles.streakText}>{streak}</Text>
              </View>
            ) : null}
            <IconButton
              icon={<Search size={19} color={palette.inkSoft} />}
              onPress={() => router.push('/search')}
              accessibilityLabel="Search the catalog"
            />
          </View>
        </View>

        <View style={styles.intro}>
          <Text style={styles.date}>{dateLabel}</Text>
          <Text style={styles.greeting}>{greeting()}</Text>
          <Text style={styles.welcome}>
            Welcome back. There’s no feed here — only the next good page.
          </Text>
        </View>

        {continueReading ? (
          <View style={styles.continueSection}>
            <SectionHeader title="Come back to it" eyebrow="IN PROGRESS" />
            <Pressable
              onPress={() =>
                router.push({
                  pathname: '/read/[id]',
                  params: {
                    id: continueReading.book.id,
                    chapter: String(continueReading.entry.chapterIndex),
                  },
                })
              }
              style={({ pressed }) => [styles.continueCard, pressed && styles.pressed]}
            >
              <BookCover
                book={continueReading.book}
                width={58}
                height={84}
                radius={9}
                showTitle={false}
              />
              <View style={styles.continueInfo}>
                <Text style={styles.continueTitle} numberOfLines={1}>
                  {continueReading.book.title}
                </Text>
                <Text style={styles.continueMeta}>
                  Chapter {continueReading.entry.chapterIndex + 1}
                  {' · '}
                  {Math.round(
                    ((continueReading.entry.chapterIndex +
                      continueReading.entry.ratio) /
                      Math.max(
                        1,
                        continueReading.book.chapterContent?.length ||
                          continueReading.book.chapters,
                      )) *
                      100,
                  )}
                  % read
                </Text>
                <View style={styles.continueProgress}>
                  <ProgressBar
                    value={
                      (continueReading.entry.chapterIndex +
                        continueReading.entry.ratio) /
                      Math.max(
                        1,
                        continueReading.book.chapterContent?.length ||
                          continueReading.book.chapters,
                      )
                    }
                  />
                </View>
              </View>
              <View style={styles.resume}>
                <ArrowRight size={18} color={palette.cream} strokeWidth={2.3} />
              </View>
            </Pressable>
          </View>
        ) : null}

        <Pressable
          onPress={() => openBook(HERO_BOOK.id)}
          style={({ pressed }) => [styles.hero, pressed && styles.heroPressed]}
        >
          {HERO_BOOK.cover ? (
            <Image
              source={{ uri: HERO_BOOK.cover }}
              style={StyleSheet.absoluteFill}
              contentFit="cover"
              blurRadius={10}
              cachePolicy="memory-disk"
            />
          ) : null}
          <LinearGradient
            colors={[
              'rgba(20, 15, 10, 0.20)',
              'rgba(20, 15, 10, 0.62)',
              'rgba(20, 15, 10, 0.95)',
            ]}
            locations={[0, 0.45, 1]}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.heroInner}>
            <View style={styles.heroCopy}>
              <Text style={styles.heroEyebrow}>A GOOD PLACE TO BEGIN</Text>
              <Text style={styles.heroTitle} numberOfLines={2}>
                {HERO_BOOK.title}
              </Text>
              <Text style={styles.heroAuthor}>
                {HERO_BOOK.author} · {HERO_BOOK.year}
              </Text>
              <Text style={styles.heroDesc} numberOfLines={2}>
                {HERO_BOOK.description}
              </Text>
              <View style={styles.heroCta}>
                <BookOpen size={15} color={palette.inkOnCream} strokeWidth={2.2} />
                <Text style={styles.heroCtaText}>Start reading</Text>
              </View>
            </View>
            <View style={styles.heroCover}>
              <BookCover book={HERO_BOOK} width={86} height={124} radius={10} />
            </View>
          </View>
          <View style={styles.heroFoot}>
            <Text style={styles.heroFootText}>
              {formatChapters(heroTotal)} · Public domain
            </Text>
            <View style={styles.heroRating}>
              <Star size={11} color={palette.goldSoft} fill={palette.goldSoft} />
              <Text style={styles.heroFootText}>{formatRating(HERO_BOOK.rating)}</Text>
            </View>
          </View>
        </Pressable>

        <Shelf
          title="Trending now"
          eyebrow="WHAT EVERYONE'S READING"
          books={TRENDING}
          onSeeAll={() => openExplore({ sort: 'popularity' })}
        />

        <Shelf
          title="New & noteworthy"
          eyebrow="FRESH TO THE SHELF"
          books={NEW_ARRIVALS}
          onSeeAll={() => openExplore({ sort: 'newest' })}
        />

        <Shelf
          title="Completed & acclaimed"
          eyebrow="ALL THE WAY TO THE END"
          books={COMPLETED}
          onSeeAll={() => openExplore({ status: 'completed', sort: 'rating' })}
        />

        <Shelf
          title="Freshly updated"
          eyebrow="NEW CHAPTERS"
          books={FRESHLY_UPDATED}
          meta={book => relativeUpdate(book.lastUpdated)}
          onSeeAll={() => openExplore({ sort: 'updated' })}
        />

        <Shelf
          title={
            recommendations.favorites[0]
              ? `Because you like ${recommendations.favorites[0]}`
              : 'Recommended for you'
          }
          eyebrow="FROM YOUR READING"
          books={recommendations.books}
          onSeeAll={() => openExplore({ sort: 'recommended' })}
        />

        <View style={styles.fanficSection}>
          <SectionHeader
            title="Newly updated fanfiction"
            eyebrow="OTHER LIVES, BELOVED FACES"
            actionLabel="Explore"
            onAction={() => openExplore({ kind: 'fanfiction' })}
          />
          {FANFICTION.length ? (
            <Shelf title="" books={FANFICTION} />
          ) : (
            <Pressable
              onPress={() => openExplore({ kind: 'fanfiction' })}
              style={({ pressed }) => [styles.fanficCard, pressed && styles.pressed]}
            >
              <LinearGradient
                colors={['#2C2029', '#6B4550', '#B8745C']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              <View style={styles.fanficGlyph}>
                <GlyphMark size={40} />
              </View>
              <Text style={styles.fanficTitle}>A shelf for other lives.</Text>
              <Text style={styles.fanficBody}>
                AO3 and Asianfanfics, tagged and gathered here — freshly updated
                works, read in the same quiet reader.
              </Text>
              <View style={styles.fanficFooter}>
                <View style={styles.fanficTag}>
                  <Text style={styles.fanficTagText}>Archive of Our Own</Text>
                </View>
                <View style={styles.fanficTag}>
                  <Text style={styles.fanficTagText}>Asianfanfics</Text>
                </View>
                <View style={styles.fanficArrow}>
                  <ArrowRight size={16} color={palette.inkOnCream} />
                </View>
              </View>
            </Pressable>
          )}
        </View>

        <View style={styles.footer}>
          <Wordmark size="sm" showName={false} />
          <Text style={styles.footerTitle}>No account. No noise.</Text>
          <Text style={styles.footerCopy}>
            {BOOKS.length} books in the catalog, {saved ? Object.keys(saved).length : 0}{' '}
            on your shelf. Metadata from MangaUpdates; classic texts from Standard
            Ebooks.
          </Text>
        </View>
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
    paddingBottom: 132,
  },
  topBar: {
    paddingHorizontal: 20,
    paddingTop: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  streak: {
    height: 34,
    paddingHorizontal: 11,
    borderRadius: radius.pill,
    backgroundColor: palette.emberMist,
    borderWidth: 1,
    borderColor: 'rgba(184, 74, 43, 0.18)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  streakText: {
    fontFamily: fonts.uiSemi,
    fontSize: 12.5,
    color: palette.emberDeep,
  },
  intro: {
    paddingHorizontal: 20,
    marginTop: 30,
    marginBottom: 24,
  },
  date: {
    fontFamily: fonts.uiSemi,
    fontSize: 10,
    letterSpacing: 1.9,
    color: palette.inkMuted,
    marginBottom: 10,
  },
  greeting: {
    fontFamily: fonts.display,
    fontSize: 38,
    lineHeight: 42,
    letterSpacing: -0.8,
    color: palette.ink,
  },
  welcome: {
    fontFamily: fonts.ui,
    fontSize: 14,
    lineHeight: 20,
    color: palette.inkSoft,
    marginTop: 8,
    maxWidth: 330,
  },
  continueSection: {
    marginBottom: 24,
  },
  continueCard: {
    marginHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    padding: 11,
    paddingRight: 13,
    borderRadius: radius.lg,
    backgroundColor: palette.card,
    borderWidth: 1,
    borderColor: palette.line,
  },
  continueInfo: {
    flex: 1,
    gap: 3,
  },
  continueTitle: {
    fontFamily: fonts.uiSemi,
    fontSize: 15.5,
    color: palette.ink,
  },
  continueMeta: {
    fontFamily: fonts.ui,
    fontSize: 12,
    color: palette.inkMuted,
  },
  continueProgress: {
    marginTop: 6,
    maxWidth: 190,
  },
  resume: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: palette.ember,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hero: {
    marginHorizontal: 20,
    marginBottom: 34,
    borderRadius: 26,
    overflow: 'hidden',
    backgroundColor: palette.night,
    minHeight: 286,
    ...softShadow,
  },
  heroPressed: {
    opacity: 0.94,
  },
  heroInner: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    padding: 20,
    paddingBottom: 14,
    gap: 14,
  },
  heroCopy: {
    flex: 1,
  },
  heroEyebrow: {
    fontFamily: fonts.uiSemi,
    fontSize: 9.5,
    letterSpacing: 1.7,
    color: 'rgba(255, 247, 234, 0.7)',
    marginBottom: 8,
  },
  heroTitle: {
    fontFamily: fonts.display,
    fontSize: 29,
    lineHeight: 32,
    letterSpacing: -0.4,
    color: palette.cream,
  },
  heroAuthor: {
    fontFamily: fonts.uiMedium,
    fontSize: 12,
    color: 'rgba(255, 247, 234, 0.72)',
    marginTop: 5,
  },
  heroDesc: {
    fontFamily: fonts.ui,
    fontSize: 12.5,
    lineHeight: 18,
    color: 'rgba(255, 247, 234, 0.78)',
    marginTop: 10,
  },
  heroCta: {
    marginTop: 14,
    alignSelf: 'flex-start',
    height: 38,
    paddingHorizontal: 15,
    borderRadius: radius.pill,
    backgroundColor: palette.cream,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  heroCtaText: {
    fontFamily: fonts.uiSemi,
    fontSize: 13,
    color: palette.inkOnCream,
  },
  heroCover: {
    transform: [{ rotate: '2.5deg' }],
    marginBottom: 2,
  },
  heroFoot: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 15,
  },
  heroFootText: {
    fontFamily: fonts.ui,
    fontSize: 11,
    color: 'rgba(255, 247, 234, 0.62)',
  },
  heroRating: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  fanficSection: {
    marginBottom: 10,
  },
  fanficCard: {
    marginHorizontal: 20,
    borderRadius: radius.lg,
    padding: 20,
    overflow: 'hidden',
    minHeight: 190,
    justifyContent: 'flex-end',
  },
  fanficGlyph: {
    position: 'absolute',
    top: 18,
    right: 18,
    opacity: 0.92,
  },
  fanficTitle: {
    fontFamily: fonts.display,
    fontSize: 26,
    lineHeight: 30,
    color: palette.cream,
    maxWidth: 250,
  },
  fanficBody: {
    fontFamily: fonts.ui,
    fontSize: 12.5,
    lineHeight: 18,
    color: 'rgba(255, 247, 234, 0.76)',
    marginTop: 8,
    maxWidth: 290,
  },
  fanficFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 15,
  },
  fanficTag: {
    height: 27,
    paddingHorizontal: 10,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255, 247, 234, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fanficTagText: {
    fontFamily: fonts.uiMedium,
    fontSize: 10,
    color: 'rgba(255, 247, 234, 0.86)',
  },
  fanficArrow: {
    marginLeft: 'auto',
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: palette.cream,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: {
    marginTop: 34,
    marginHorizontal: 20,
    paddingTop: 24,
    borderTopWidth: 1,
    borderTopColor: palette.line,
    alignItems: 'center',
    gap: 7,
  },
  footerTitle: {
    fontFamily: fonts.display,
    fontSize: 18,
    color: palette.inkSoft,
    marginTop: 2,
  },
  footerCopy: {
    fontFamily: fonts.ui,
    fontSize: 11.5,
    lineHeight: 17,
    color: palette.inkFaint,
    textAlign: 'center',
    maxWidth: 290,
  },
  pressed: {
    opacity: 0.8,
  },
});
