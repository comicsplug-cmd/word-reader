import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import {
  ArrowLeft,
  Check,
  Download,
  ExternalLink,
  FileText,
  FolderOpen,
  ShieldCheck,
} from 'lucide-react-native';
import { getBook } from '@/data/catalog';
import { useSettings } from '@/store/useSettings';
import { chooseVault, displayNameFromUri } from '@/services/vault';
import { BookListItem } from '@/components/BookListItem';
import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { IconButton } from '@/components/IconButton';
import { SectionHeader } from '@/components/SectionHeader';
import { fonts, radius, useWordStyles, type Palette } from '@/theme';

export default function VaultScreen() {
  const { palette, styles } = useWordStyles(makeStyles);

  const router = useRouter();
  const vaultUri = useSettings(state => state.vaultUri);
  const vaultName = useSettings(state => state.vaultName);
  const downloads = useSettings(state => state.downloads);
  const setVault = useSettings(state => state.setVault);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [changed, setChanged] = useState(false);

  const entries = useMemo(
    () =>
      Object.entries(downloads)
        .sort((a, b) => b[1].downloadedAt - a[1].downloadedAt)
        .flatMap(([id, download]) => {
          const book = getBook(id);
          return book ? [{ book, download }] : [];
        }),
    [downloads],
  );

  const chapters = Object.values(downloads).reduce(
    (total, item) => total + item.chapters,
    0,
  );

  const changeFolder = async () => {
    setBusy(true);
    setError(null);
    setChanged(false);
    try {
      const location = await chooseVault(vaultUri);
      if (location) {
        setVault(location.uri, location.name);
        setChanged(true);
      }
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : 'The folder could not be opened. Try another location.',
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <View style={styles.nav}>
          <IconButton
            icon={<ArrowLeft size={20} color={palette.inkSoft} />}
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))}
            accessibilityLabel="Go back"
          />
        </View>

        <View style={styles.titleBlock}>
          <Text style={styles.eyebrow}>YOURS TO KEEP</Text>
          <Text style={styles.pageTitle}>Vault</Text>
          <Text style={styles.subtitle}>
            Chapter files live in a folder you choose. One Markdown file per
            chapter, readable by anything.
          </Text>
        </View>

        <Pressable
          onPress={() => void changeFolder()}
          style={({ pressed }) => [styles.hero, pressed && styles.pressed]}
        >
          <LinearGradient
            colors={[palette.night, '#2C2118', '#4B3021']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.heroTop}>
            <View style={styles.heroIcon}>
              <FolderOpen size={22} color={palette.cream} />
            </View>
            <View style={styles.heroCopy}>
              <Text style={styles.heroEyebrow}>CURRENT FOLDER</Text>
              <Text style={styles.heroTitle}>
                {vaultName ?? (vaultUri ? displayNameFromUri(vaultUri) : 'No folder chosen')}
              </Text>
              <Text style={styles.heroPath} numberOfLines={1}>
                {vaultUri ?? 'Choose a folder to begin saving chapters'}
              </Text>
            </View>
          </View>

          <View style={styles.heroStats}>
            <View style={styles.heroStat}>
              <Text style={styles.heroStatValue}>{entries.length}</Text>
              <Text style={styles.heroStatLabel}>BOOKS</Text>
            </View>
            <View style={styles.heroDivider} />
            <View style={styles.heroStat}>
              <Text style={styles.heroStatValue}>{chapters}</Text>
              <Text style={styles.heroStatLabel}>CHAPTERS</Text>
            </View>
            <View style={styles.heroDivider} />
            <View style={styles.heroStat}>
              <Text style={styles.heroStatValue}>.md</Text>
              <Text style={styles.heroStatLabel}>FORMAT</Text>
            </View>
          </View>

          <View style={styles.heroButton}>
            {busy ? (
              <ActivityIndicator size="small" color={palette.inkOnCream} />
            ) : (
              <FolderOpen size={14} color={palette.inkOnCream} />
            )}
            <Text style={styles.heroButtonText}>
              {vaultUri ? 'Change folder' : 'Choose folder'}
            </Text>
          </View>
        </Pressable>

        {changed ? (
          <View style={styles.success}>
            <Check size={14} color={palette.moss} strokeWidth={2.6} />
            <Text style={styles.successText}>Vault folder updated.</Text>
          </View>
        ) : null}

        {error ? (
          <View style={styles.error}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        <View style={styles.section}>
          <SectionHeader
            title="In the vault"
            eyebrow="SAVED CHAPTERS"
            actionLabel={entries.length ? 'Manage folder' : undefined}
            onAction={entries.length ? () => void changeFolder() : undefined}
          />
          {entries.length ? (
            <View style={styles.rows}>
              {entries.map(({ book, download }) => (
                <BookListItem
                  key={book.id}
                  book={book}
                  meta={`${download.chapters} chapter${
                    download.chapters === 1 ? '' : 's'
                  } · ${new Date(download.downloadedAt).toLocaleDateString(
                    undefined,
                    { month: 'short', day: 'numeric' },
                  )}`}
                  onPress={() =>
                    router.push({ pathname: '/book/[id]', params: { id: book.id } })
                  }
                  right={
                    <View style={styles.filePill}>
                      <FileText size={12} color={palette.moss} />
                      <Text style={styles.fileText}>.md</Text>
                    </View>
                  }
                />
              ))}
            </View>
          ) : (
            <EmptyState
              title="The vault is empty."
              description="Open a readable book and use the download button. Every chapter becomes its own Markdown file."
              action={
                <Button
                  label="Find a book"
                  variant="soft"
                  onPress={() => {
                    router.replace('/(tabs)/explore');
                  }}
                />
              }
            />
          )}
        </View>

        <View style={styles.section}>
          <SectionHeader title="How it works" eyebrow="PLAIN FILES, NO LOCK-IN" />
          <View style={styles.howCard}>
            <View style={styles.howRow}>
              <View style={styles.howIcon}>
                <FileText size={16} color={palette.emberDeep} />
              </View>
              <View style={styles.howCopy}>
                <Text style={styles.howTitle}>One file per chapter</Text>
                <Text style={styles.howText}>
                  Named in reading order, with the book, author, and chapter in a
                  short frontmatter block.
                </Text>
              </View>
            </View>
            <View style={styles.howDivider} />
            <View style={styles.howRow}>
              <View style={styles.howIcon}>
                <Download size={16} color={palette.emberDeep} />
              </View>
              <View style={styles.howCopy}>
                <Text style={styles.howTitle}>Text first</Text>
                <Text style={styles.howText}>
                  Chapters are saved as clean Markdown paragraphs. Images are left
                  out by default so the vault stays light and portable.
                </Text>
              </View>
            </View>
            <View style={styles.howDivider} />
            <View style={styles.howRow}>
              <View style={styles.howIcon}>
                <ShieldCheck size={16} color={palette.emberDeep} />
              </View>
              <View style={styles.howCopy}>
                <Text style={styles.howTitle}>Yours without WORD</Text>
                <Text style={styles.howText}>
                  The folder belongs to you. Uninstalling the app does not take the
                  files with it.
                </Text>
              </View>
            </View>
          </View>
        </View>

        <Pressable
          onPress={() =>
            void Linking.openURL(
              'https://commonmark.org/help/tutorial/',
            )
          }
          style={({ pressed }) => [styles.learn, pressed && styles.pressed]}
        >
          <Text style={styles.learnText}>What is Markdown?</Text>
          <ExternalLink size={12} color={palette.emberDeep} />
        </Pressable>

        <Text style={styles.footer}>
          Android stores the vault through the folder picker.{'\n'}No cloud, no
          account, no copy on a server.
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
    paddingBottom: 46,
  },
  nav: {
    paddingHorizontal: 20,
    paddingTop: 6,
  },
  titleBlock: {
    paddingHorizontal: 20,
    marginTop: 22,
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
  hero: {
    marginHorizontal: 20,
    borderRadius: radius.lg,
    padding: 18,
    overflow: 'hidden',
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  heroIcon: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 247, 234, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCopy: {
    flex: 1,
    gap: 2,
  },
  heroEyebrow: {
    fontFamily: fonts.uiSemi,
    fontSize: 8,
    letterSpacing: 1.5,
    color: 'rgba(255, 247, 234, 0.52)',
  },
  heroTitle: {
    fontFamily: fonts.display,
    fontSize: 21,
    color: palette.cream,
  },
  heroPath: {
    fontFamily: fonts.ui,
    fontSize: 9.5,
    color: 'rgba(255, 247, 234, 0.44)',
    marginTop: 2,
  },
  heroStats: {
    flexDirection: 'row',
    marginTop: 18,
    paddingVertical: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255, 247, 234, 0.14)',
  },
  heroStat: {
    flex: 1,
    alignItems: 'center',
  },
  heroStatValue: {
    fontFamily: fonts.display,
    fontSize: 22,
    color: palette.cream,
  },
  heroStatLabel: {
    fontFamily: fonts.uiSemi,
    fontSize: 7.5,
    letterSpacing: 1.2,
    color: 'rgba(255, 247, 234, 0.48)',
    marginTop: 2,
  },
  heroDivider: {
    width: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(255, 247, 234, 0.16)',
    marginVertical: 4,
  },
  heroButton: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 34,
    paddingHorizontal: 13,
    marginTop: 13,
    borderRadius: 999,
    backgroundColor: palette.cream,
  },
  heroButtonText: {
    fontFamily: fonts.uiSemi,
    fontSize: 11.5,
    color: palette.inkOnCream,
  },
  success: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginHorizontal: 20,
    marginTop: 12,
    padding: 11,
    borderRadius: 12,
    backgroundColor: palette.mossSoft,
  },
  successText: {
    fontFamily: fonts.uiMedium,
    fontSize: 11.5,
    color: palette.moss,
  },
  error: {
    marginHorizontal: 20,
    marginTop: 12,
    padding: 12,
    borderRadius: 12,
    backgroundColor: palette.emberSoft,
  },
  errorText: {
    fontFamily: fonts.ui,
    fontSize: 11.5,
    lineHeight: 16,
    color: palette.danger,
  },
  section: {
    marginTop: 28,
  },
  rows: {
    paddingHorizontal: 20,
    gap: 9,
  },
  filePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    height: 25,
    paddingHorizontal: 8,
    borderRadius: 999,
    backgroundColor: palette.mossSoft,
  },
  fileText: {
    fontFamily: fonts.uiSemi,
    fontSize: 9.5,
    color: palette.moss,
  },
  howCard: {
    marginHorizontal: 20,
    padding: 16,
    borderRadius: radius.lg,
    backgroundColor: palette.card,
    borderWidth: 1,
    borderColor: palette.line,
  },
  howRow: {
    flexDirection: 'row',
    gap: 12,
  },
  howIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: palette.emberMist,
    alignItems: 'center',
    justifyContent: 'center',
  },
  howCopy: {
    flex: 1,
    gap: 3,
  },
  howTitle: {
    fontFamily: fonts.uiSemi,
    fontSize: 13.5,
    color: palette.ink,
  },
  howText: {
    fontFamily: fonts.ui,
    fontSize: 12,
    lineHeight: 18,
    color: palette.inkSoft,
  },
  howDivider: {
    height: 1,
    backgroundColor: palette.line,
    marginVertical: 13,
    marginLeft: 44,
  },
  learn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    marginTop: 22,
  },
  learnText: {
    fontFamily: fonts.uiSemi,
    fontSize: 11.5,
    color: palette.emberDeep,
  },
  footer: {
    fontFamily: fonts.ui,
    fontSize: 10,
    lineHeight: 15,
    color: palette.inkFaint,
    textAlign: 'center',
    marginTop: 24,
  },
  pressed: {
    opacity: 0.75,
  },
});
