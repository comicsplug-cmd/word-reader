import { useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  BookOpen,
  ChevronRight,
  Compass,
  Feather,
  Flame,
  FolderOpen,
  Moon,
} from 'lucide-react-native';
import { getBook, sameGenre } from '@/data/catalog';
import { useLibrary, readingStreak, weekActivity } from '@/store/useLibrary';
import { useSettings } from '@/store/useSettings';
import { loadSourceCache } from '@/services/sources';
import { GlyphMark } from '@/components/Brand';
import { SectionHeader } from '@/components/SectionHeader';
import { Segmented } from '@/components/Segmented';
import { fonts, radius, useAppearance, useWordStyles, type Palette } from '@/theme';

function Stat({
  value,
  label,
  accent,
}: {
  value: string;
  label: string;
  accent?: boolean;
}) {
  const { styles } = useWordStyles(makeStyles);

  return (
    <View style={[styles.stat, accent && styles.statAccent]}>
      <Text style={[styles.statValue, accent && styles.statValueAccent]}>{value}</Text>
      <Text style={[styles.statLabel, accent && styles.statLabelAccent]}>{label}</Text>
    </View>
  );
}

function SettingsRow({
  icon,
  label,
  meta,
  onPress,
  last,
}: {
  icon: ReactNode;
  label: string;
  meta?: string;
  onPress: () => void;
  last?: boolean;
}) {
  const { palette, styles } = useWordStyles(makeStyles);

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.settingsRow,
        !last && styles.settingsDivider,
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.settingsIcon}>{icon}</View>
      <View style={styles.settingsCopy}>
        <Text style={styles.settingsLabel}>{label}</Text>
        {meta ? <Text style={styles.settingsMeta}>{meta}</Text> : null}
      </View>
      <ChevronRight size={17} color={palette.inkFaint} />
    </Pressable>
  );
}

export default function ProfileScreen() {
  const { palette, styles } = useWordStyles(makeStyles);
  const { mode, setMode } = useAppearance();

  const router = useRouter();
  const progress = useLibrary(state => state.progress);
  const finished = useLibrary(state => state.finished);
  const readChapters = useLibrary(state => state.readChapters);
  const saved = useLibrary(state => state.saved);
  const secondsByDay = useLibrary(state => state.secondsByDay);
  const vaultName = useSettings(state => state.vaultName);
  const fontId = useSettings(state => state.fontId);
  const [sourceCount, setSourceCount] = useState<number | null>(null);

  useEffect(() => {
    let alive = true;
    loadSourceCache().then(cache => {
      if (alive && cache) setSourceCount(cache.plugins.length);
    });
    return () => {
      alive = false;
    };
  }, []);

  const streak = readingStreak(secondsByDay);
  const week = weekActivity(secondsByDay);

  const stats = useMemo(() => {
    const started = Object.keys(progress).length;
    const completed = Object.keys(finished).length;
    const chapters = Object.values(readChapters).reduce(
      (total, list) => total + list.length,
      0,
    );
    const seconds = Object.values(secondsByDay).reduce((total, value) => total + value, 0);
    const minutesThisWeek = week.reduce((total, day) => total + day.seconds, 0) / 60;
    return {
      started,
      completed,
      chapters,
      hours: seconds / 3600,
      minutesThisWeek,
    };
  }, [progress, finished, readChapters, secondsByDay, week]);

  const taste = useMemo(() => {
    const ids = new Set([
      ...Object.keys(progress),
      ...Object.keys(finished),
      ...Object.keys(saved),
    ]);
    const counts = new Map<string, number>();
    for (const id of ids) {
      const book = getBook(id);
      if (!book) continue;
      for (const genre of book.genres) {
        const existing = [...counts.keys()].find(item => sameGenre(item, genre));
        counts.set(existing ?? genre, (counts.get(existing ?? genre) ?? 0) + 1);
      }
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([genre]) => genre);
  }, [progress, finished, saved]);

  const earliest = useMemo(() => {
    const times = [
      ...Object.values(progress).map(item => item.updatedAt),
      ...Object.values(finished),
      ...Object.values(saved),
    ].filter(Boolean);
    return times.length ? new Date(Math.min(...times)) : null;
  }, [progress, finished, saved]);

  const maxSeconds = Math.max(...week.map(day => day.seconds), 600);
  const appearanceMeta =
    mode === 'system'
      ? 'Follows your phone’s light or dark setting'
      : mode === 'dark'
        ? 'Always dark, never a bright screen'
        : 'Always light';
  const fontLabel: Record<string, string> = {
    'eb-garamond': 'EB Garamond',
    literata: 'Literata',
    gelasio: 'Gelasio',
    'source-serif': 'Source Serif 4',
    atkinson: 'Atkinson Hyperlegible',
  };

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <View style={styles.header}>
          <Text style={styles.eyebrow}>A PRIVATE READING LIFE</Text>
          <Text style={styles.pageTitle}>You</Text>
        </View>

        <View style={styles.identity}>
          <GlyphMark size={60} />
          <View style={styles.identityCopy}>
            <Text style={styles.name}>Reader</Text>
            <Text style={styles.identityMeta}>
              {earliest
                ? `Reading since ${earliest.toLocaleDateString(undefined, {
                    month: 'long',
                    year: 'numeric',
                  })}`
                : 'A fresh page, no account needed'}
            </Text>
          </View>
          <View style={styles.privatePill}>
            <Feather size={13} color={palette.moss} />
            <Text style={styles.privateText}>LOCAL</Text>
          </View>
        </View>

        <View style={styles.statsGrid}>
          <Stat value={String(stats.started)} label="BOOKS STARTED" />
          <Stat value={String(stats.completed)} label="FINISHED" />
          <Stat value={String(stats.chapters)} label="CHAPTERS READ" />
          <Stat
            value={
              stats.hours >= 1
                ? stats.hours.toFixed(1)
                : String(Math.round(stats.hours * 60))
            }
            label={stats.hours >= 1 ? 'HOURS READING' : 'MINUTES READING'}
            accent
          />
        </View>

        <View style={styles.streakCard}>
          <View style={styles.streakTop}>
            <View style={styles.streakTitleRow}>
              <Flame size={18} color={palette.ember} fill={palette.ember} />
              <Text style={styles.streakTitle}>
                {streak > 0 ? `${streak} day streak` : 'Start a streak'}
              </Text>
            </View>
            <Text style={styles.streakMeta}>
              {Math.round(stats.minutesThisWeek)} min this week
            </Text>
          </View>
          <View style={styles.chart}>
            {week.map(day => {
              const height = 8 + Math.round((day.seconds / maxSeconds) * 48);
              const isToday =
                day.key ===
                (() => {
                  const now = new Date();
                  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
                    2,
                    '0',
                  )}-${String(now.getDate()).padStart(2, '0')}`;
                })();
              return (
                <View key={day.key} style={styles.chartColumn}>
                  <View style={styles.chartTrack}>
                    <View
                      style={[
                        styles.chartBar,
                        {
                          height,
                          backgroundColor:
                            day.seconds > 0
                              ? isToday
                                ? palette.ember
                                : palette.ink
                              : palette.paperDeep,
                        },
                      ]}
                    />
                  </View>
                  <Text
                    style={[styles.chartLabel, isToday && styles.chartLabelToday]}
                  >
                    {day.label}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>

        <View style={styles.tasteSection}>
          <SectionHeader
            title="Your taste"
            eyebrow="THE GENRES YOU GRAVITATE TO"
          />
          <View style={styles.tasteWrap}>
            {taste.length ? (
              taste.map(genre => (
                <View key={genre} style={styles.tasteChip}>
                  <Text style={styles.tasteText}>{genre}</Text>
                </View>
              ))
            ) : (
              <Text style={styles.tasteEmpty}>
                Open a few books and your taste will take shape here.
              </Text>
            )}
          </View>
        </View>

        <View style={styles.settingsSection}>
          <SectionHeader title="Settings" eyebrow="THE QUIET CONTROLS" />
          <View style={styles.settingsCard}>
            <View style={styles.appearanceBlock}>
              <View style={styles.appearanceHead}>
                <View style={styles.settingsIcon}>
                  <Moon size={17} color={palette.emberDeep} />
                </View>
                <View style={styles.settingsCopy}>
                  <Text style={styles.settingsLabel}>Appearance</Text>
                  <Text style={styles.settingsMeta}>{appearanceMeta}</Text>
                </View>
              </View>
              <Segmented
                value={mode}
                onChange={setMode}
                options={[
                  { value: 'system', label: 'Auto' },
                  { value: 'light', label: 'Light' },
                  { value: 'dark', label: 'Dark' },
                ]}
              />
            </View>
            <SettingsRow
              icon={<Compass size={17} color={palette.emberDeep} />}
              label="Sources & plugins"
              meta={
                sourceCount
                  ? `WORD source pack · ${sourceCount} sources`
                  : 'WORD source pack · sync in Settings'
              }
              onPress={() => router.push('/settings/sources')}
            />
            <SettingsRow
              icon={<FolderOpen size={17} color={palette.emberDeep} />}
              label="Your vault"
              meta={vaultName ?? 'Choose a folder for chapter files'}
              onPress={() => router.push('/settings/vault')}
            />
            <SettingsRow
              icon={<BookOpen size={17} color={palette.emberDeep} />}
              label="Reader"
              meta={`${fontLabel[fontId] ?? 'Literata'} · set inside any book`}
              onPress={() =>
                router.push({
                  pathname: '/book/[id]',
                  params: { id: 'classic:the-time-machine' },
                })
              }
            />
            <SettingsRow
              icon={<Feather size={17} color={palette.emberDeep} />}
              label="About WORD"
              meta="0.2.0 · No account, no tracking"
              onPress={() => router.push('/settings/about')}
              last
            />
          </View>
        </View>

        <Text style={styles.footer}>
          Made for one reader at a time.{'\n'}Metadata from MangaUpdates.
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
  header: {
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
  identity: {
    marginHorizontal: 20,
    marginTop: 22,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: radius.lg,
    backgroundColor: palette.card,
    borderWidth: 1,
    borderColor: palette.line,
  },
  identityCopy: {
    flex: 1,
  },
  name: {
    fontFamily: fonts.display,
    fontSize: 25,
    color: palette.ink,
  },
  identityMeta: {
    fontFamily: fonts.ui,
    fontSize: 12,
    lineHeight: 17,
    color: palette.inkMuted,
    marginTop: 2,
  },
  privatePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: 28,
    paddingHorizontal: 9,
    borderRadius: radius.pill,
    backgroundColor: palette.mossSoft,
  },
  privateText: {
    fontFamily: fonts.uiSemi,
    fontSize: 9,
    letterSpacing: 1.1,
    color: palette.moss,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    paddingHorizontal: 20,
    marginTop: 12,
  },
  stat: {
    flexGrow: 1,
    flexBasis: '46%',
    padding: 15,
    borderRadius: radius.md,
    backgroundColor: palette.card,
    borderWidth: 1,
    borderColor: palette.line,
  },
  statAccent: {
    backgroundColor: palette.emberMist,
    borderColor: 'rgba(184, 74, 43, 0.18)',
  },
  statValue: {
    fontFamily: fonts.display,
    fontSize: 30,
    lineHeight: 34,
    color: palette.ink,
  },
  statValueAccent: {
    color: palette.emberDeep,
  },
  statLabel: {
    fontFamily: fonts.uiSemi,
    fontSize: 8.5,
    letterSpacing: 1.3,
    color: palette.inkMuted,
    marginTop: 5,
  },
  statLabelAccent: {
    color: 'rgba(143, 52, 29, 0.7)',
  },
  streakCard: {
    marginHorizontal: 20,
    marginTop: 12,
    padding: 17,
    borderRadius: radius.lg,
    backgroundColor: palette.card,
    borderWidth: 1,
    borderColor: palette.line,
  },
  streakTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  streakTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  streakTitle: {
    fontFamily: fonts.uiSemi,
    fontSize: 14.5,
    color: palette.ink,
  },
  streakMeta: {
    fontFamily: fonts.ui,
    fontSize: 11,
    color: palette.inkMuted,
  },
  chart: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 8,
  },
  chartColumn: {
    flex: 1,
    alignItems: 'center',
    gap: 7,
  },
  chartTrack: {
    height: 62,
    width: '100%',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  chartBar: {
    width: '56%',
    maxWidth: 22,
    minHeight: 8,
    borderRadius: 6,
  },
  chartLabel: {
    fontFamily: fonts.uiMedium,
    fontSize: 10,
    color: palette.inkFaint,
  },
  chartLabelToday: {
    color: palette.emberDeep,
  },
  tasteSection: {
    marginTop: 30,
  },
  tasteWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingHorizontal: 20,
  },
  tasteChip: {
    height: 34,
    paddingHorizontal: 13,
    borderRadius: radius.pill,
    backgroundColor: palette.mossSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tasteText: {
    fontFamily: fonts.uiMedium,
    fontSize: 12.5,
    color: palette.moss,
  },
  tasteEmpty: {
    fontFamily: fonts.ui,
    fontSize: 13,
    lineHeight: 19,
    color: palette.inkMuted,
    maxWidth: 300,
  },
  settingsSection: {
    marginTop: 30,
  },
  settingsCard: {
    marginHorizontal: 20,
    borderRadius: radius.lg,
    backgroundColor: palette.card,
    borderWidth: 1,
    borderColor: palette.line,
    overflow: 'hidden',
  },
  settingsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 15,
    paddingVertical: 14,
  },
  settingsDivider: {
    borderBottomWidth: 1,
    borderBottomColor: palette.line,
  },
  appearanceBlock: {
    paddingHorizontal: 15,
    paddingTop: 14,
    paddingBottom: 13,
    gap: 11,
    borderBottomWidth: 1,
    borderBottomColor: palette.line,
  },
  appearanceHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  settingsIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: palette.emberMist,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingsCopy: {
    flex: 1,
    gap: 2,
  },
  settingsLabel: {
    fontFamily: fonts.uiSemi,
    fontSize: 14,
    color: palette.ink,
  },
  settingsMeta: {
    fontFamily: fonts.ui,
    fontSize: 11.5,
    color: palette.inkMuted,
  },
  footer: {
    marginTop: 28,
    fontFamily: fonts.ui,
    fontSize: 10.5,
    lineHeight: 16,
    color: palette.inkFaint,
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.7,
  },
});
