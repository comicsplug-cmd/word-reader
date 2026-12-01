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
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import {
  ArrowLeft,
  ChevronRight,
  CloudOff,
  ExternalLink,
  Globe,
  RefreshCw,
  Search,
} from 'lucide-react-native';
import {
  formatSyncTime,
  hostFor,
  isSourceCacheStale,
  isUsable,
  loadSourceCache,
  SOURCE_MANIFEST_URL,
  SOURCE_REPOSITORY_URL,
  sourceStats,
  statusLabel,
  syncSourceManifest,
  type SourceCache,
  type SourcePlugin,
} from '@/services/sources';
import { BottomSheet } from '@/components/BottomSheet';
import { Button } from '@/components/Button';
import { IconButton } from '@/components/IconButton';
import { SearchField } from '@/components/SearchField';
import { fonts, radius, useWordStyles, type Palette } from '@/theme';

function SourceIcon({ plugin }: { plugin: SourcePlugin }) {
  const { styles } = useWordStyles(makeStyles);

  const [failed, setFailed] = useState(false);
  if (!plugin.iconUrl || failed) {
    return (
      <View style={styles.sourceIconFallback}>
        <Text style={styles.sourceIconLetter}>
          {plugin.name.slice(0, 1).toUpperCase()}
        </Text>
      </View>
    );
  }
  return (
    <Image
      source={{ uri: plugin.iconUrl }}
      style={styles.sourceIcon}
      contentFit="cover"
      onError={() => setFailed(true)}
      cachePolicy="memory-disk"
    />
  );
}

function statusTone(status: SourcePlugin['status'], palette: Palette): string {
  switch (status) {
    case 'ready':
      return palette.moss;
    case 'degraded':
      return palette.gold;
    case 'gated':
      return palette.emberDeep;
    case 'unreachable':
    case 'broken':
      return palette.danger;
    default:
      return palette.inkMuted;
  }
}

export default function SourcesScreen() {
  const { palette, styles } = useWordStyles(makeStyles);

  const router = useRouter();
  const [cache, setCache] = useState<SourceCache | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [usableOnly, setUsableOnly] = useState(true);
  const [helpOpen, setHelpOpen] = useState(false);

  const refresh = async () => {
    setSyncing(true);
    setError(null);
    try {
      const next = await syncSourceManifest();
      setCache(next);
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : 'The source pack could not be reached.',
      );
    } finally {
      setSyncing(false);
      setLoading(false);
    }
  };

  useEffect(() => {
    let alive = true;
    loadSourceCache().then(existing => {
      if (!alive) return;
      setCache(existing);
      setLoading(false);
      if (isSourceCacheStale(existing)) void refresh();
    });
    return () => {
      alive = false;
    };
  }, []);

  const stats = useMemo(
    () => (cache ? sourceStats(cache.plugins) : { total: 0, ready: 0, gated: 0, languages: 0 }),
    [cache],
  );

  const sources = useMemo(() => {
    if (!cache) return [];
    const needle = query.trim().toLowerCase();
    return cache.plugins
      .filter(plugin => (usableOnly ? isUsable(plugin) : true))
      .filter(plugin =>
        needle
          ? [plugin.name, plugin.site, plugin.id, plugin.lang]
              .join(' ')
              .toLowerCase()
              .includes(needle)
          : true,
      )
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [cache, usableOnly, query]);

  const header = (
    <View>
      <View style={styles.nav}>
        <IconButton
          icon={<ArrowLeft size={20} color={palette.inkSoft} />}
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))}
          accessibilityLabel="Go back"
        />
        <Pressable
          onPress={() => setHelpOpen(true)}
          style={({ pressed }) => [styles.help, pressed && styles.pressed]}
        >
          <Text style={styles.navHelpText}>How it works</Text>
        </Pressable>
      </View>

      <View style={styles.titleBlock}>
        <Text style={styles.eyebrow}>THE ENGINE ROOM</Text>
        <Text style={styles.pageTitle}>Sources</Text>
        <Text style={styles.subtitle}>
          A curated packet of sources, each checked for a real search, a real book
          and a real chapter. Gated sites stay listed until a browser check clears
          them.
        </Text>
      </View>

      <Pressable
        onPress={() => setHelpOpen(true)}
        style={({ pressed }) => [styles.repoCard, pressed && styles.pressed]}
      >
        <LinearGradient
          colors={[palette.night, '#2C2118', '#4A3022']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.repoTop}>
          <View style={styles.repoIcon}>
            <Globe size={20} color={palette.cream} />
          </View>
          <View style={styles.repoCopy}>
            <Text style={styles.repoEyebrow}>WORD SOURCE PACK</Text>
            <Text style={styles.repoTitle}>
              {loading && !cache
                ? 'Reading the pack…'
                : error && !cache
                  ? 'Pack unreachable'
                  : `${stats.total} curated sources`}
            </Text>
          </View>
          <View
            style={[
              styles.statusDot,
              {
                backgroundColor: error
                  ? palette.danger
                  : cache
                    ? '#91A67D'
                    : palette.gold,
              },
            ]}
          />
        </View>

        <View style={styles.repoStats}>
          <View style={styles.repoStat}>
            <Text style={styles.repoStatValue}>{stats.total}</Text>
            <Text style={styles.repoStatLabel}>TOTAL</Text>
          </View>
          <View style={styles.repoDivider} />
          <View style={styles.repoStat}>
            <Text style={styles.repoStatValue}>{stats.ready}</Text>
            <Text style={styles.repoStatLabel}>READY</Text>
          </View>
          <View style={styles.repoDivider} />
          <View style={styles.repoStat}>
            <Text style={styles.repoStatValue}>{stats.gated}</Text>
            <Text style={styles.repoStatLabel}>VERIFY</Text>
          </View>
        </View>

        <View style={styles.repoFoot}>
          <Text style={styles.repoFootText}>
            {cache
              ? `Synced ${formatSyncTime(cache.syncedAt)}`
              : loading
                ? 'Fetching from GitHub'
                : 'Waiting for a connection'}
          </Text>
          <View style={styles.syncButton}>
            {syncing ? (
              <ActivityIndicator size="small" color={palette.inkOnCream} />
            ) : (
              <RefreshCw size={13} color={palette.inkOnCream} />
            )}
            <Text style={styles.syncText}>{syncing ? 'Syncing' : 'Sync now'}</Text>
          </View>
        </View>
      </Pressable>

      {error ? (
        <View style={styles.attention}>
          <View style={styles.attentionIcon}>
            <CloudOff size={18} color={palette.danger} />
          </View>
          <View style={styles.attentionCopy}>
            <Text style={styles.attentionTitle}>Attention needed</Text>
            <Text style={styles.attentionBody}>
              {error} {cache ? 'Showing the last synced list.' : 'No cached list is available yet.'}
            </Text>
          </View>
          <Pressable
            onPress={() => void refresh()}
            style={({ pressed }) => [styles.retry, pressed && styles.pressed]}
          >
            <Text style={styles.retryText}>Retry</Text>
          </Pressable>
        </View>
      ) : null}

      <View style={styles.searchRow}>
        <View style={styles.searchField}>
          <SearchField
            value={query}
            onChangeText={setQuery}
            placeholder="Find a source"
          />
        </View>
        <Pressable
          onPress={() => setUsableOnly(value => !value)}
          style={({ pressed }) => [
            styles.filterButton,
            usableOnly && styles.filterButtonActive,
            pressed && styles.pressed,
          ]}
        >
          <Search size={14} color={usableOnly ? palette.cream : palette.inkSoft} />
          <Text
            style={[
              styles.filterText,
              usableOnly && styles.filterTextActive,
            ]}
          >
            USABLE
          </Text>
        </Pressable>
      </View>

      <View style={styles.listHeader}>
        <Text style={styles.listTitle}>
          {usableOnly ? 'Usable sources' : 'All sources'}
        </Text>
        <Text style={styles.listCount}>{sources.length}</Text>
      </View>

      {loading && !cache ? (
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="large" color={palette.ember} />
          <Text style={styles.loadingText}>Reading the source pack…</Text>
        </View>
      ) : null}
    </View>
  );

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <FlatList
        data={sources}
        keyExtractor={plugin => plugin.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={header}
        renderItem={({ item }) => (
          <Pressable
            onPress={() =>
              router.push({
                pathname: '/source/[id]',
                params: { id: item.id },
              })
            }
            style={({ pressed }) => [styles.sourceRow, pressed && styles.pressed]}
          >
            <SourceIcon plugin={item} />
            <View style={styles.sourceCopy}>
              <Text style={styles.sourceName} numberOfLines={1}>
                {item.name}
              </Text>
              <Text style={styles.sourceSite} numberOfLines={1}>
                {hostFor(item.site)} · v{item.version}
              </Text>
            </View>
            <View style={[styles.statusPill, { borderColor: statusTone(item.status, palette) }]}>
              <View
                style={[styles.statusInlineDot, { backgroundColor: statusTone(item.status, palette) }]}
              />
              <Text style={[styles.statusPillText, { color: statusTone(item.status, palette) }]}>
                {statusLabel(item)}
              </Text>
            </View>
            <ChevronRight size={15} color={palette.inkFaint} />
          </Pressable>
        )}
        ListEmptyComponent={
          !loading ? (
            <View style={styles.empty}>
              <Text style={styles.emptyTitle}>No sources match.</Text>
              <Text style={styles.emptyBody}>
                Try a different name, or switch off the English filter.
              </Text>
            </View>
          ) : undefined
        }
        ListFooterComponent={
          <View style={styles.footer}>
            <Text style={styles.footerText}>
              Source list from the WORD source pack, cached daily.
            </Text>
            <Pressable
              onPress={() => void Linking.openURL(SOURCE_REPOSITORY_URL)}
              style={({ pressed }) => [styles.footerLink, pressed && styles.pressed]}
            >
              <Text style={styles.footerLinkText}>word-plugins</Text>
              <ExternalLink size={11} color={palette.emberDeep} />
            </Pressable>
          </View>
        }
      />

      <BottomSheet
        visible={helpOpen}
        onClose={() => setHelpOpen(false)}
        title="How sources work"
        subtitle="The catalog stays readable even when a scraper doesn’t."
      >
        <View style={styles.helpBody}>
          <View style={styles.helpItem}>
            <Text style={styles.helpNumber}>01</Text>
            <View style={styles.helpCopy}>
              <Text style={styles.helpTitle}>The catalog is separate.</Text>
              <Text style={styles.helpText}>
                Titles, authors, covers, and genres come from MangaUpdates — not
                from the sources. That is why browsing never breaks when a site
                changes.
              </Text>
            </View>
          </View>
          <View style={styles.helpItem}>
            <Text style={styles.helpNumber}>02</Text>
            <View style={styles.helpCopy}>
              <Text style={styles.helpTitle}>Sources find chapters.</Text>
              <Text style={styles.helpText}>
                Each source is checked for a working search, book details and a
                readable chapter. Open a source to browse it live.
              </Text>
            </View>
          </View>
          <View style={styles.helpItem}>
            <Text style={styles.helpNumber}>03</Text>
            <View style={styles.helpCopy}>
              <Text style={styles.helpTitle}>Gated is not broken.</Text>
              <Text style={styles.helpText}>
                A site that serves a captcha or Cloudflare check stays in the pack
                and is marked for verification instead of being removed.
              </Text>
            </View>
          </View>
          <View style={styles.helpItem}>
            <Text style={styles.helpNumber}>04</Text>
            <View style={styles.helpCopy}>
              <Text style={styles.helpTitle}>The pack refreshes daily.</Text>
              <Text style={styles.helpText}>
                The manifest is fetched from GitHub and cached on this device.
                When the pack is unreachable, the last good list remains.
              </Text>
            </View>
          </View>
          <View style={styles.helpSource}>
            <Text style={styles.helpSourceLabel}>MANIFEST</Text>
            <Text style={styles.helpSourceUrl} numberOfLines={2}>
              {SOURCE_MANIFEST_URL}
            </Text>
          </View>
          <Button
            label="Sync the source list"
            onPress={() => {
              setHelpOpen(false);
              void refresh();
            }}
          />
        </View>
      </BottomSheet>
    </SafeAreaView>
  );
}

const makeStyles = (palette: Palette) => StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: palette.paper,
  },
  content: {
    paddingBottom: 44,
  },
  nav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 6,
  },
  help: {
    height: 32,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: palette.line,
    backgroundColor: palette.card,
    justifyContent: 'center',
  },
  navHelpText: {
    fontFamily: fonts.uiSemi,
    fontSize: 11,
    color: palette.inkSoft,
  },
  titleBlock: {
    paddingHorizontal: 20,
    marginTop: 24,
    marginBottom: 20,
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
  subtitle: {
    fontFamily: fonts.ui,
    fontSize: 13.5,
    lineHeight: 20,
    color: palette.inkSoft,
    marginTop: 8,
    maxWidth: 340,
  },
  repoCard: {
    marginHorizontal: 20,
    borderRadius: radius.lg,
    padding: 17,
    overflow: 'hidden',
  },
  repoTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  repoIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 247, 234, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  repoCopy: {
    flex: 1,
    gap: 2,
  },
  repoEyebrow: {
    fontFamily: fonts.uiSemi,
    fontSize: 8,
    letterSpacing: 1.5,
    color: 'rgba(255, 247, 234, 0.52)',
  },
  repoTitle: {
    fontFamily: fonts.display,
    fontSize: 21,
    color: palette.cream,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  repoStats: {
    flexDirection: 'row',
    marginTop: 18,
    paddingVertical: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255, 247, 234, 0.14)',
  },
  repoStat: {
    flex: 1,
    alignItems: 'center',
  },
  repoStatValue: {
    fontFamily: fonts.display,
    fontSize: 24,
    color: palette.cream,
  },
  repoStatLabel: {
    fontFamily: fonts.uiSemi,
    fontSize: 7.5,
    letterSpacing: 1.3,
    color: 'rgba(255, 247, 234, 0.48)',
    marginTop: 2,
  },
  repoDivider: {
    width: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(255, 247, 234, 0.16)',
    marginVertical: 4,
  },
  repoFoot: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    gap: 10,
  },
  repoFootText: {
    flex: 1,
    fontFamily: fonts.ui,
    fontSize: 10,
    color: 'rgba(255, 247, 234, 0.52)',
  },
  syncButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 30,
    paddingHorizontal: 10,
    borderRadius: 999,
    backgroundColor: palette.cream,
  },
  syncText: {
    fontFamily: fonts.uiSemi,
    fontSize: 10.5,
    color: palette.inkOnCream,
  },
  attention: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginHorizontal: 20,
    marginTop: 12,
    padding: 12,
    borderRadius: radius.md,
    backgroundColor: palette.emberSoft,
    borderWidth: 1,
    borderColor: 'rgba(166, 58, 44, 0.2)',
  },
  attentionIcon: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: 'rgba(166, 58, 44, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  attentionCopy: {
    flex: 1,
    gap: 2,
  },
  attentionTitle: {
    fontFamily: fonts.uiSemi,
    fontSize: 12,
    color: palette.danger,
  },
  attentionBody: {
    fontFamily: fonts.ui,
    fontSize: 11,
    lineHeight: 16,
    color: 'rgba(166, 58, 44, 0.8)',
  },
  retry: {
    height: 27,
    paddingHorizontal: 9,
    borderRadius: 999,
    backgroundColor: 'rgba(166, 58, 44, 0.1)',
    justifyContent: 'center',
  },
  retryText: {
    fontFamily: fonts.uiSemi,
    fontSize: 10,
    color: palette.danger,
  },
  searchRow: {
    flexDirection: 'row',
    gap: 9,
    paddingHorizontal: 20,
    marginTop: 22,
  },
  searchField: {
    flex: 1,
  },
  filterButton: {
    width: 50,
    height: 48,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: palette.line,
    backgroundColor: palette.card,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 0,
  },
  filterButtonActive: {
    backgroundColor: palette.inverseSurface,
    borderColor: palette.inverseSurface,
  },
  filterText: {
    fontFamily: fonts.uiSemi,
    fontSize: 8.5,
    letterSpacing: 0.8,
    color: palette.inkSoft,
    marginTop: 1,
  },
  filterTextActive: {
    color: palette.onInverseSurface,
  },
  listHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginTop: 24,
    marginBottom: 10,
  },
  listTitle: {
    fontFamily: fonts.display,
    fontSize: 21,
    color: palette.ink,
  },
  listCount: {
    fontFamily: fonts.ui,
    fontSize: 11,
    color: palette.inkMuted,
  },
  loadingWrap: {
    alignItems: 'center',
    paddingVertical: 34,
    gap: 10,
  },
  loadingText: {
    fontFamily: fonts.ui,
    fontSize: 12,
    color: palette.inkMuted,
  },
  sourceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    marginHorizontal: 20,
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: palette.line,
  },
  sourceIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: palette.card,
  },
  sourceIconFallback: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: palette.paperDeep,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sourceIconLetter: {
    fontFamily: fonts.display,
    fontSize: 16,
    color: palette.inkSoft,
  },
  sourceCopy: {
    flex: 1,
    gap: 2,
  },
  sourceName: {
    fontFamily: fonts.uiSemi,
    fontSize: 13.5,
    color: palette.ink,
  },
  sourceSite: {
    fontFamily: fonts.ui,
    fontSize: 10.5,
    color: palette.inkMuted,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: 22,
    paddingHorizontal: 7,
    borderRadius: 7,
    borderWidth: 1,
  },
  statusInlineDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  statusPillText: {
    fontFamily: fonts.uiSemi,
    fontSize: 8,
    letterSpacing: 0.3,
  },
  langPill: {
    height: 22,
    paddingHorizontal: 7,
    borderRadius: 7,
    backgroundColor: palette.paperDeep,
    alignItems: 'center',
    justifyContent: 'center',
  },
  langText: {
    fontFamily: fonts.uiSemi,
    fontSize: 8.5,
    letterSpacing: 0.8,
    color: palette.inkMuted,
  },
  empty: {
    alignItems: 'center',
    paddingVertical: 32,
    paddingHorizontal: 30,
    gap: 5,
  },
  emptyTitle: {
    fontFamily: fonts.display,
    fontSize: 21,
    color: palette.ink,
  },
  emptyBody: {
    fontFamily: fonts.ui,
    fontSize: 12.5,
    color: palette.inkMuted,
    textAlign: 'center',
  },
  footer: {
    alignItems: 'center',
    paddingTop: 24,
    gap: 5,
  },
  footerText: {
    fontFamily: fonts.ui,
    fontSize: 10,
    color: palette.inkFaint,
  },
  footerLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  footerLinkText: {
    fontFamily: fonts.uiSemi,
    fontSize: 10.5,
    color: palette.emberDeep,
  },
  helpBody: {
    paddingBottom: 10,
  },
  helpItem: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 18,
  },
  helpNumber: {
    width: 24,
    fontFamily: fonts.display,
    fontSize: 18,
    color: palette.inkFaint,
  },
  helpCopy: {
    flex: 1,
    gap: 3,
  },
  helpTitle: {
    fontFamily: fonts.uiSemi,
    fontSize: 14,
    color: palette.ink,
  },
  helpText: {
    fontFamily: fonts.ui,
    fontSize: 12.5,
    lineHeight: 18,
    color: palette.inkSoft,
  },
  helpSource: {
    padding: 12,
    borderRadius: 10,
    backgroundColor: palette.paperDeep,
    marginBottom: 16,
  },
  helpSourceLabel: {
    fontFamily: fonts.uiSemi,
    fontSize: 8,
    letterSpacing: 1.3,
    color: palette.inkFaint,
    marginBottom: 4,
  },
  helpSourceUrl: {
    fontFamily: fonts.ui,
    fontSize: 10,
    lineHeight: 14,
    color: palette.inkMuted,
  },
  pressed: {
    opacity: 0.7,
  },
});
