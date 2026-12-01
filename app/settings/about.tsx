import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  BookOpen,
  Compass,
  ExternalLink,
  Feather,
  FolderOpen,
  Quote,
} from 'lucide-react-native';
import { GlyphMark, Wordmark } from '@/components/Brand';
import { IconButton } from '@/components/IconButton';
import { fonts, radius, useWordStyles, type Palette } from '@/theme';

const CREDITS = [
  {
    title: 'MangaUpdates',
    role: 'Catalog metadata',
    note: 'Titles, covers, genres, ratings, and publication details. Please support the original publishers and translators.',
    url: 'https://www.mangaupdates.com/',
  },
  {
    title: 'Standard Ebooks',
    role: 'Public-domain texts',
    note: 'The first readable editions in WORD — carefully produced, free, and lovingly typeset.',
    url: 'https://standardebooks.org/',
  },
  {
    title: 'WORD source pack',
    role: 'Curated sources · MIT',
    note: 'Curated sources with taxonomy, manifests and health probes. Chapter text is fetched live and never bundled with the app.',
    url: 'https://github.com/comicsplug-cmd/word-plugins',
  },
  {
    title: 'LNReader',
    role: 'Source plugins · MIT',
    note: 'The plugin architecture that WORD speaks. WORD keeps the runtime and the curated pack, not the interface.',
    url: 'https://github.com/LNReader/lnreader-plugins',
  },
  {
    title: 'Google Fonts',
    role: 'Typefaces · OFL',
    note: 'Instrument Sans, Fraunces, EB Garamond, Literata, Source Serif 4, Atkinson Hyperlegible, and Gelasio.',
    url: 'https://fonts.google.com/',
  },
  {
    title: 'Archive of Our Own & Asianfanfics',
    role: 'Fanfiction sources',
    note: 'The first two fanfiction homes WORD is pairing. Works will always open to their original pages.',
    url: 'https://archiveofourown.org/',
  },
];

const PRINCIPLES = [
  {
    icon: BookOpen,
    title: 'The catalog comes first.',
    body: 'Browse a stable, weekly-updated index of books. The sources can change without taking the shelves down with them.',
  },
  {
    icon: Compass,
    title: 'Sources stay in the background.',
    body: 'One identity, many places to read. Chapter lists are stitched by range so a book can begin on one site and continue on another.',
  },
  {
    icon: FolderOpen,
    title: 'The words are yours.',
    body: 'One Markdown file per chapter, written to a folder you choose. No account, no lock-in, no copy on a server.',
  },
];

export default function AboutScreen() {
  const { palette, styles } = useWordStyles(makeStyles);

  const router = useRouter();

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

        <View style={styles.brandCard}>
          <View style={styles.brandGlow} />
          <GlyphMark size={56} />
          <View style={styles.brandRow}>
            <Wordmark size="lg" />
          </View>
          <Text style={styles.brandLine}>
            A reader that keeps the words, not the attention.
          </Text>
          <View style={styles.versionPill}>
            <Text style={styles.versionText}>VERSION 0.2.0 · ANDROID FIRST</Text>
          </View>
        </View>

        <View style={styles.quote}>
          <Quote size={20} color={palette.ember} />
          <Text style={styles.quoteText}>
            “A reader lives a thousand lives before he dies. The man who never
            reads lives only one.”
          </Text>
          <Text style={styles.quoteBy}>GEORGE R. R. MARTIN</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionEyebrow}>WHY WORD EXISTS</Text>
          <Text style={styles.sectionTitle}>A quiet room for reading.</Text>
          <Text style={styles.sectionBody}>
            WORD is built around a simple belief: your reading life should not be a
            feed, and your library should not belong to someone else. The app holds
            the catalog, the reader, and the vault. The web stays outside.
          </Text>
        </View>

        <View style={styles.principles}>
          {PRINCIPLES.map(principle => {
            const Icon = principle.icon;
            return (
              <View key={principle.title} style={styles.principle}>
                <View style={styles.principleIcon}>
                  <Icon size={17} color={palette.emberDeep} />
                </View>
                <View style={styles.principleCopy}>
                  <Text style={styles.principleTitle}>{principle.title}</Text>
                  <Text style={styles.principleBody}>{principle.body}</Text>
                </View>
              </View>
            );
          })}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionEyebrow}>CREDITS</Text>
          <Text style={styles.sectionTitle}>Standing on good work.</Text>
          <View style={styles.creditList}>
            {CREDITS.map((credit, index) => (
              <Pressable
                key={credit.title}
                onPress={() => void Linking.openURL(credit.url)}
                style={({ pressed }) => [
                  styles.credit,
                  index !== CREDITS.length - 1 && styles.creditDivider,
                  pressed && styles.pressed,
                ]}
              >
                <View style={styles.creditCopy}>
                  <Text style={styles.creditTitle}>{credit.title}</Text>
                  <Text style={styles.creditRole}>{credit.role}</Text>
                  <Text style={styles.creditNote}>{credit.note}</Text>
                </View>
                <ExternalLink size={14} color={palette.inkFaint} />
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.privacyCard}>
          <View style={styles.privacyIcon}>
            <Feather size={17} color={palette.moss} />
          </View>
          <View style={styles.privacyCopy}>
            <Text style={styles.privacyTitle}>Private by construction</Text>
            <Text style={styles.privacyBody}>
              No account, no analytics, and no server of ours. Reading progress,
              settings, and the vault folder are stored on this device. Source
              requests go directly from your phone to the sites you read.
            </Text>
          </View>
        </View>

        <View style={styles.footer}>
          <Wordmark size="sm" />
          <Text style={styles.footerText}>
            Made for one reader at a time.{'\n'}Catalog data © MangaUpdates
            contributors. Classic texts © their authors, via Standard Ebooks.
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
    paddingBottom: 48,
  },
  nav: {
    paddingHorizontal: 20,
    paddingTop: 6,
  },
  brandCard: {
    marginHorizontal: 20,
    marginTop: 18,
    borderRadius: 28,
    backgroundColor: palette.card,
    borderWidth: 1,
    borderColor: palette.line,
    padding: 24,
    alignItems: 'center',
    overflow: 'hidden',
  },
  brandGlow: {
    position: 'absolute',
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: palette.emberMist,
    top: -110,
    right: -80,
  },
  brandRow: {
    marginTop: 14,
  },
  brandLine: {
    fontFamily: fonts.ui,
    fontSize: 13.5,
    lineHeight: 20,
    color: palette.inkSoft,
    textAlign: 'center',
    marginTop: 9,
    maxWidth: 280,
  },
  versionPill: {
    height: 27,
    paddingHorizontal: 11,
    borderRadius: 999,
    backgroundColor: palette.paperDeep,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 14,
  },
  versionText: {
    fontFamily: fonts.uiSemi,
    fontSize: 8,
    letterSpacing: 1.3,
    color: palette.inkMuted,
  },
  quote: {
    marginHorizontal: 26,
    marginTop: 28,
    alignItems: 'center',
  },
  quoteText: {
    fontFamily: fonts.displayRegular,
    fontSize: 20,
    lineHeight: 28,
    color: palette.inkSoft,
    textAlign: 'center',
    marginTop: 8,
  },
  quoteBy: {
    fontFamily: fonts.uiSemi,
    fontSize: 8.5,
    letterSpacing: 1.4,
    color: palette.inkFaint,
    marginTop: 10,
  },
  section: {
    paddingHorizontal: 20,
    marginTop: 32,
  },
  sectionEyebrow: {
    fontFamily: fonts.uiSemi,
    fontSize: 9.5,
    letterSpacing: 1.7,
    color: palette.emberDeep,
    marginBottom: 6,
  },
  sectionTitle: {
    fontFamily: fonts.display,
    fontSize: 25,
    lineHeight: 30,
    color: palette.ink,
  },
  sectionBody: {
    fontFamily: fonts.ui,
    fontSize: 13.5,
    lineHeight: 21,
    color: palette.inkSoft,
    marginTop: 8,
  },
  principles: {
    paddingHorizontal: 20,
    marginTop: 20,
    gap: 10,
  },
  principle: {
    flexDirection: 'row',
    gap: 12,
    padding: 15,
    borderRadius: radius.md,
    backgroundColor: palette.card,
    borderWidth: 1,
    borderColor: palette.line,
  },
  principleIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: palette.emberMist,
    alignItems: 'center',
    justifyContent: 'center',
  },
  principleCopy: {
    flex: 1,
    gap: 3,
  },
  principleTitle: {
    fontFamily: fonts.uiSemi,
    fontSize: 13.5,
    color: palette.ink,
  },
  principleBody: {
    fontFamily: fonts.ui,
    fontSize: 12,
    lineHeight: 18,
    color: palette.inkSoft,
  },
  creditList: {
    marginTop: 14,
    borderRadius: radius.lg,
    backgroundColor: palette.card,
    borderWidth: 1,
    borderColor: palette.line,
    overflow: 'hidden',
  },
  credit: {
    flexDirection: 'row',
    gap: 12,
    padding: 15,
    alignItems: 'flex-start',
  },
  creditDivider: {
    borderBottomWidth: 1,
    borderBottomColor: palette.line,
  },
  creditCopy: {
    flex: 1,
    gap: 2,
  },
  creditTitle: {
    fontFamily: fonts.uiSemi,
    fontSize: 13.5,
    color: palette.ink,
  },
  creditRole: {
    fontFamily: fonts.uiMedium,
    fontSize: 10,
    color: palette.emberDeep,
  },
  creditNote: {
    fontFamily: fonts.ui,
    fontSize: 11.5,
    lineHeight: 17,
    color: palette.inkMuted,
    marginTop: 3,
  },
  privacyCard: {
    flexDirection: 'row',
    gap: 12,
    marginHorizontal: 20,
    marginTop: 30,
    padding: 16,
    borderRadius: radius.lg,
    backgroundColor: palette.mossSoft,
  },
  privacyIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: 'rgba(93, 106, 80, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  privacyCopy: {
    flex: 1,
    gap: 3,
  },
  privacyTitle: {
    fontFamily: fonts.uiSemi,
    fontSize: 13.5,
    color: palette.moss,
  },
  privacyBody: {
    fontFamily: fonts.ui,
    fontSize: 11.5,
    lineHeight: 17,
    color: 'rgba(70, 82, 61, 0.86)',
  },
  footer: {
    alignItems: 'center',
    marginTop: 34,
    paddingHorizontal: 26,
    gap: 10,
  },
  footerText: {
    fontFamily: fonts.ui,
    fontSize: 9.5,
    lineHeight: 15,
    color: palette.inkFaint,
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.7,
  },
});
