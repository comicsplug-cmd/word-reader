import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  Check,
  Download,
  ShieldAlert,
} from 'lucide-react-native';
import { IconButton } from '@/components/IconButton';
import { Button } from '@/components/Button';
import { openChapter, SourceError } from '@/services/sourceEngine';
import { chooseVault, saveLiveChapter } from '@/services/vault';
import { useSettings } from '@/store/useSettings';
import { readerFont } from '@/reader/fonts';
import { resolveReaderTheme } from '@/reader/themes';
import { fonts, useWordStyles, type Palette } from '@/theme';

function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default function SourceReaderScreen() {
  const { palette, styles } = useWordStyles(makeStyles);

  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{
    sourceId?: string | string[];
    path?: string | string[];
    title?: string | string[];
    novel?: string | string[];
    author?: string | string[];
    chapterNumber?: string | string[];
    chapterCount?: string | string[];
    sourceName?: string | string[];
    sourceUrl?: string | string[];
  }>();

  const sourceId = firstParam(params.sourceId);
  const path = firstParam(params.path);
  const title = firstParam(params.title) ?? 'Chapter';
  const novel = firstParam(params.novel) ?? '';
  const author = firstParam(params.author) ?? '';
  const chapterNumber = Number(firstParam(params.chapterNumber) ?? '1') || 1;
  const chapterCount = Number(firstParam(params.chapterCount) ?? '0') || 0;
  const sourceName = firstParam(params.sourceName) ?? 'Source';
  const sourceUrl = firstParam(params.sourceUrl) ?? '';

  const settings = useSettings();
  const {
    fontId,
    fontSize,
    lineHeight,
    letterSpacing,
    paragraphSpacing,
    margin,
    themeId,
    customBackground,
    customText,
    justify,
  } = settings;
  const setVault = useSettings(state => state.setVault);
  const vaultUri = useSettings(state => state.vaultUri);
  const vaultName = useSettings(state => state.vaultName);

  const [paragraphs, setParagraphs] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [needsVerification, setNeedsVerification] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<string | null>(null);

  const font = readerFont(fontId);
  const theme = useMemo(
    () => resolveReaderTheme(themeId, customBackground, customText),
    [themeId, customBackground, customText],
  );

  const load = useCallback(async () => {
    if (!sourceId || !path) {
      setLoading(false);
      setError('No chapter was selected.');
      return;
    }
    setLoading(true);
    setError(null);
    setNeedsVerification(false);
    try {
      const chapter = await openChapter(sourceId, path, title);
      setParagraphs(chapter.paragraphs);
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : 'The chapter did not come back.',
      );
      if (caught instanceof SourceError && caught.needsVerification) {
        setNeedsVerification(true);
      }
    } finally {
      setLoading(false);
    }
  }, [sourceId, path, title]);

  useEffect(() => {
    void load();
  }, [load]);

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/settings/sources');
  };

  const handleSave = async () => {
    if (!paragraphs.length || saving) return;
    setSaving(true);
    setSaved(null);
    try {
      const location = vaultUri
        ? { uri: vaultUri, name: vaultName ?? 'Vault' }
        : await chooseVault();
      if (!location) return;
      if (!vaultUri) setVault(location.uri, location.name);

      const result = await saveLiveChapter(
        {
          bookTitle: novel || title,
          author,
          chapterTitle: title,
          chapterNumber,
          chapterCount,
          paragraphs,
          source: sourceName,
          sourceUrl,
        },
        location,
      );
      setSaved(
        result.skipped
          ? 'This chapter is already in your vault.'
          : `Saved ${result.fileName}.`,
      );
    } catch (caught) {
      setSaved(
        caught instanceof Error ? caught.message : 'The vault could not be written.',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={[styles.root, { backgroundColor: theme.background }]}>
      <View
        style={[
          styles.chrome,
          {
            paddingTop: insets.top + 6,
            backgroundColor: theme.chrome,
            borderBottomColor: theme.rule,
          },
        ]}
      >
        <IconButton
          icon={<ArrowLeft size={20} color={theme.chromeText} />}
          onPress={goBack}
          accessibilityLabel="Go back"
        />
        <View style={styles.chromeCopy}>
          <Text style={[styles.chromeTitle, { color: theme.chromeText }]} numberOfLines={1}>
            {title}
          </Text>
          <Text style={[styles.chromeMeta, { color: theme.muted }]} numberOfLines={1}>
            {novel ? `${novel} · ` : ''}
            {sourceName}
            {chapterCount ? ` · ${chapterNumber}/${chapterCount}` : ''}
          </Text>
        </View>
        <Pressable
          onPress={() => void handleSave()}
          style={({ pressed }) => [styles.saveButton, pressed && styles.pressed]}
          accessibilityLabel="Save chapter to the vault"
        >
          {saving ? (
            <ActivityIndicator size="small" color={theme.chromeText} />
          ) : saved ? (
            <Check size={17} color={palette.moss} />
          ) : (
            <Download size={17} color={theme.chromeText} />
          )}
        </Pressable>
      </View>

      {saved ? (
        <View style={[styles.savedBar, { borderBottomColor: theme.rule }]}>
          <Text style={[styles.savedText, { color: theme.muted }]} numberOfLines={2}>
            {saved}
          </Text>
        </View>
      ) : null}

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={theme.accent} />
          <Text style={[styles.centerText, { color: theme.muted }]}>
            Fetching the chapter…
          </Text>
        </View>
      ) : error ? (
        <View style={styles.center}>
          <ShieldAlert size={28} color={theme.accent} />
          <Text style={[styles.errorTitle, { color: theme.text }]}>
            {needsVerification ? 'A browser check is in the way.' : 'The chapter did not open.'}
          </Text>
          <Text style={[styles.errorBody, { color: theme.muted }]}>{error}</Text>
          <Button label="Try again" variant="soft" onPress={() => void load()} />
          <Button label="Back" variant="ghost" onPress={goBack} />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={[
            styles.page,
            { paddingHorizontal: margin, paddingBottom: insets.bottom + 64 },
          ]}
          showsVerticalScrollIndicator={false}
        >
          <Text style={[styles.chapterLabel, { color: theme.muted }]}>
            {chapterCount
              ? `CHAPTER ${chapterNumber} OF ${chapterCount}`
              : `CHAPTER ${chapterNumber}`}
          </Text>
          <Text style={[styles.chapterTitle, { color: theme.text }]}>{title}</Text>
          <View style={[styles.rule, { backgroundColor: theme.rule }]} />
          {paragraphs.map((paragraph, index) => (
            <Text
              key={`${index}-${paragraph.slice(0, 12)}`}
              style={[
                styles.paragraph,
                {
                  color: theme.text,
                  fontFamily: font.family,
                  fontSize,
                  lineHeight: fontSize * lineHeight,
                  letterSpacing,
                  marginBottom: paragraphSpacing,
                  textAlign: justify ? 'justify' : 'left',
                },
              ]}
            >
              {paragraph}
            </Text>
          ))}
          <Text style={[styles.credit, { color: theme.muted }]}>
            Read live from {sourceName}. Text remains with the site.
          </Text>
        </ScrollView>
      )}
    </View>
  );
}

const makeStyles = (palette: Palette) => StyleSheet.create({
  root: {
    flex: 1,
  },
  chrome: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingBottom: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  chromeCopy: {
    flex: 1,
    gap: 1,
  },
  chromeTitle: {
    fontFamily: fonts.uiSemi,
    fontSize: 12.5,
  },
  chromeMeta: {
    fontFamily: fonts.ui,
    fontSize: 9.5,
  },
  saveButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  savedBar: {
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  savedText: {
    fontFamily: fonts.ui,
    fontSize: 10.5,
    textAlign: 'center',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    gap: 10,
  },
  centerText: {
    fontFamily: fonts.ui,
    fontSize: 12,
  },
  errorTitle: {
    fontFamily: fonts.display,
    fontSize: 22,
    textAlign: 'center',
  },
  errorBody: {
    fontFamily: fonts.ui,
    fontSize: 12.5,
    lineHeight: 18,
    textAlign: 'center',
  },
  page: {
    paddingTop: 36,
  },
  chapterLabel: {
    fontFamily: fonts.uiSemi,
    fontSize: 9,
    letterSpacing: 1.6,
    marginBottom: 8,
  },
  chapterTitle: {
    fontFamily: fonts.display,
    fontSize: 26,
    lineHeight: 31,
    marginBottom: 18,
  },
  rule: {
    height: 1,
    marginBottom: 22,
  },
  paragraph: {
    marginBottom: 16,
  },
  credit: {
    fontFamily: fonts.ui,
    fontSize: 9.5,
    marginTop: 26,
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.6,
  },
});
