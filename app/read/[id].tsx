import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AppState,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewInstance,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import Slider from '@react-native-community/slider';
import ColorPicker, { HueSlider, Panel1 } from 'reanimated-color-picker';
import {
  ArrowLeft,
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Minus,
  Plus,
} from 'lucide-react-native';
import { getBook } from '@/data/catalog';
import { useLibrary } from '@/store/useLibrary';
import { useSettings, type ReaderSettingsPatch } from '@/store/useSettings';
import { READER_FONTS, readerFont } from '@/reader/fonts';
import { READER_THEMES, resolveReaderTheme } from '@/reader/themes';
import { BottomSheet } from '@/components/BottomSheet';
import { Button } from '@/components/Button';
import { Chip } from '@/components/Chip';
import { ProgressBar } from '@/components/ProgressBar';
import { useBackGuard } from '@/hooks/useBackGuard';
import { fonts, radius, useScheme, useWordStyles, type Palette } from '@/theme';

function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function SettingSlider({
  label,
  value,
  display,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  value: number;
  display: string;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
}) {
  const { palette, styles } = useWordStyles(makeStyles);

  return (
    <View style={styles.sliderRow}>
      <View style={styles.sliderHeader}>
        <Text style={styles.sliderLabel}>{label}</Text>
        <Text style={styles.sliderValue}>{display}</Text>
      </View>
      <Slider
        value={value}
        minimumValue={min}
        maximumValue={max}
        step={step}
        onValueChange={onChange}
        minimumTrackTintColor={palette.ember}
        maximumTrackTintColor={palette.lineStrong}
        thumbTintColor={palette.ember}
        style={styles.slider}
      />
    </View>
  );
}

export default function ReaderScreen() {
  const { palette, styles } = useWordStyles(makeStyles);

  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ id?: string | string[]; chapter?: string | string[] }>();
  const id = firstParam(params.id);
  const book = getBook(id);
  const chapters = book?.chapterContent ?? [];
  const readable = chapters.length > 0;

  const settings = useSettings();
  const {
    fontId,
    fontSize,
    lineHeight,
    letterSpacing,
    paragraphSpacing,
    margin,
    themeId,
    themeAuto,
    customBackground,
    customText,
    justify,
    setReader,
  } = settings;

  const saved = useLibrary(state => (id ? state.saved[id] : undefined));
  const toggleSaved = useLibrary(state => state.toggleSaved);
  const setProgress = useLibrary(state => state.setProgress);
  const finishBook = useLibrary(state => state.finishBook);
  const markChapterRead = useLibrary(state => state.markChapterRead);
  const addReadingSeconds = useLibrary(state => state.addReadingSeconds);

  const initial = clamp(
    Number(firstParam(params.chapter) ?? 0) || 0,
    0,
    Math.max(0, chapters.length - 1),
  );
  const [chapterIndex, setChapterIndex] = useState(initial);
  const [chrome, setChrome] = useState(true);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [scrollRatio, setScrollRatio] = useState(0);
  const [colorTarget, setColorTarget] = useState<'page' | 'text'>('page');

  const scrollRef = useRef<ScrollViewInstance>(null);
  const ratioRef = useRef(0);
  const liveRef = useRef({ chapterIndex, ratio: 0 });
  const lastRatioUpdate = useRef(0);
  const lastFlush = useRef(Date.now());

  liveRef.current.chapterIndex = chapterIndex;
  liveRef.current.ratio = ratioRef.current;

  const scheme = useScheme();
  // Until the reader picks a page colour themselves, follow the app's scheme.
  const activeThemeId =
    themeAuto && themeId === 'paper' ? (scheme === 'dark' ? 'midnight' : 'paper') : themeId;

  const font = readerFont(fontId);
  const theme = useMemo(
    () => resolveReaderTheme(activeThemeId, customBackground, customText),
    [activeThemeId, customBackground, customText],
  );

  const chapter = chapters[chapterIndex];
  const isLast = chapterIndex >= chapters.length - 1;
  const isFirst = chapterIndex <= 0;
  const bookRatio = chapters.length
    ? (chapterIndex + scrollRatio) / chapters.length
    : 0;

  useEffect(() => {
    if (!book || !readable) return;
    markChapterRead(book.id, chapterIndex);
    setProgress(book.id, chapterIndex, 0);
    ratioRef.current = 0;
    setScrollRatio(0);
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }, [book, readable, chapterIndex, markChapterRead, setProgress]);

  useEffect(() => {
    if (!chrome || sheetOpen) return;
    const timeout = setTimeout(() => setChrome(false), 4800);
    return () => clearTimeout(timeout);
  }, [chrome, sheetOpen, chapterIndex]);

  useEffect(() => {
    if (!book) return;
    lastFlush.current = Date.now();
    const flush = () => {
      const elapsed = (Date.now() - lastFlush.current) / 1000;
      lastFlush.current = Date.now();
      if (elapsed > 1) addReadingSeconds(elapsed);
    };
    const interval = setInterval(flush, 25_000);
    const subscription = AppState.addEventListener('change', state => {
      if (state !== 'active') flush();
    });
    return () => {
      clearInterval(interval);
      subscription.remove();
      flush();
    };
  }, [book?.id, addReadingSeconds]);

  useEffect(() => {
    if (!book) return;
    return () => {
      setProgress(
        book.id,
        liveRef.current.chapterIndex,
        Math.max(liveRef.current.ratio, 0),
      );
    };
  }, [book?.id, setProgress]);

  // Back closes the reading-settings sheet before it ever leaves the chapter.
  useBackGuard(
    useCallback(() => {
      if (!sheetOpen) return false;
      setSheetOpen(false);
      return true;
    }, [sheetOpen]),
    sheetOpen,
  );

  if (!book || !readable || !chapter) {
    return (
      <View style={[styles.missing, { backgroundColor: palette.paper }]}>
        <Text style={styles.missingTitle}>No readable chapters here.</Text>
        <Text style={styles.missingBody}>
          This book is in the catalog, but its source hasn’t been paired yet.
        </Text>
        <Button
          label="Back to the book"
          onPress={() =>
            router.canGoBack() ? router.back() : router.replace('/(tabs)')
          }
        />
      </View>
    );
  }

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace({ pathname: '/book/[id]', params: { id: book.id } });
  };

  const onScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
    const maxOffset = Math.max(1, contentSize.height - layoutMeasurement.height);
    const ratio = clamp(contentOffset.y / maxOffset, 0, 1);
    ratioRef.current = ratio;
    const now = Date.now();
    if (now - lastRatioUpdate.current > 220) {
      lastRatioUpdate.current = now;
      setScrollRatio(ratio);
    }
  };

  const changeChapter = (next: number) => {
    if (next < 0) return;
    if (next >= chapters.length) {
      markChapterRead(book.id, chapterIndex);
      finishBook(book.id);
      goBack();
      return;
    }
    setProgress(book.id, chapterIndex, 1);
    setChapterIndex(next);
    setScrollRatio(0);
    ratioRef.current = 0;
    setChrome(true);
  };

  const finish = () => {
    markChapterRead(book.id, chapterIndex);
    finishBook(book.id);
    goBack();
  };

  const openSheet = () => {
    setChrome(true);
    setSheetOpen(true);
  };

  const update = (patch: Partial<ReaderSettingsPatch>) => setReader(patch);

  return (
    <View style={[styles.root, { backgroundColor: theme.background }]}>
      <StatusBar style={theme.dark ? 'light' : 'dark'} />

      <Pressable
        style={styles.readerPress}
        onPress={() => setChrome(value => !value)}
      >
        <ScrollView
          ref={scrollRef}
          onScroll={onScroll}
          scrollEventThrottle={120}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingTop: insets.top + 92,
              paddingBottom: insets.bottom + 170,
              paddingHorizontal: margin,
            },
          ]}
        >
          <View style={styles.pageColumn}>
            <Text style={[styles.chapterKicker, { color: theme.muted }]}>
              CHAPTER {chapterIndex + 1} OF {chapters.length}
            </Text>
            <Text
              style={[
                styles.chapterTitle,
                {
                  color: theme.text,
                  fontFamily: font.family,
                  fontSize: fontSize + 7,
                  lineHeight: (fontSize + 7) * 1.22,
                },
              ]}
            >
              {chapter.title}
            </Text>
            <Text style={[styles.bookLine, { color: theme.muted }]}>
              {book.title} · {book.author}
            </Text>
            <View style={[styles.divider, { backgroundColor: theme.rule }]} />

            {chapter.paragraphs.map((paragraph, index) => (
              <Text
                key={`${chapterIndex}-${index}`}
                selectable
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

            {isLast ? (
              <View
                style={[
                  styles.endCard,
                  { borderColor: theme.rule, backgroundColor: theme.chrome },
                ]}
              >
                <Text style={[styles.endGlyph, { color: theme.muted }]}>言</Text>
                <Text style={[styles.endTitle, { color: theme.text }]}>
                  The end of the chapter.
                </Text>
                <Text style={[styles.endBody, { color: theme.muted }]}>
                  {isLast
                    ? 'Finish the book to close the loop, or stay a moment longer.'
                    : ''}
                </Text>
                <View style={styles.endActions}>
                  <Button label="Finish book" onPress={finish} />
                  <Button label="Back to book" variant="soft" onPress={goBack} />
                </View>
              </View>
            ) : (
              <Pressable
                onPress={() => changeChapter(chapterIndex + 1)}
                style={({ pressed }) => [
                  styles.nextCard,
                  { borderColor: theme.rule, backgroundColor: theme.chrome },
                  pressed && styles.pressed,
                ]}
              >
                <View style={styles.nextCopy}>
                  <Text style={[styles.nextLabel, { color: theme.muted }]}>
                    UP NEXT
                  </Text>
                  <Text
                    style={[styles.nextTitle, { color: theme.text }]}
                    numberOfLines={1}
                  >
                    {chapters[chapterIndex + 1]?.title}
                  </Text>
                </View>
                <ChevronRight size={18} color={theme.muted} />
              </Pressable>
            )}
          </View>
        </ScrollView>
      </Pressable>

      {chrome ? (
        <Animated.View
          entering={FadeIn.duration(170)}
          exiting={FadeOut.duration(150)}
          style={[
            styles.topBar,
            {
              paddingTop: insets.top + 6,
              backgroundColor: theme.chrome,
              borderBottomColor: theme.rule,
            },
          ]}
        >
          <Pressable
            onPress={goBack}
            style={({ pressed }) => [
              styles.circle,
              { backgroundColor: theme.background, borderColor: theme.rule },
              pressed && styles.pressed,
            ]}
          >
            <ArrowLeft size={19} color={theme.chromeText} />
          </Pressable>
          <View style={styles.topCopy}>
            <Text style={[styles.topTitle, { color: theme.chromeText }]} numberOfLines={1}>
              {book.title}
            </Text>
            <Text style={[styles.topMeta, { color: theme.muted }]} numberOfLines={1}>
              Chapter {chapterIndex + 1} of {chapters.length}
            </Text>
          </View>
          <Pressable
            onPress={() => toggleSaved(book.id)}
            style={({ pressed }) => [
              styles.circle,
              { backgroundColor: theme.background, borderColor: theme.rule },
              pressed && styles.pressed,
            ]}
          >
            <Bookmark
              size={18}
              color={saved ? theme.accent : theme.chromeText}
              fill={saved ? theme.accent : 'transparent'}
            />
          </Pressable>
        </Animated.View>
      ) : null}

      {chrome ? (
        <Animated.View
          entering={FadeIn.duration(170)}
          exiting={FadeOut.duration(150)}
          style={[styles.bottomWrap, { paddingBottom: Math.max(insets.bottom, 8) + 8 }]}
        >
          <View
            style={[
              styles.bottomCard,
              {
                backgroundColor: theme.chrome,
                borderColor: theme.rule,
              },
            ]}
          >
            <View style={styles.progressRow}>
              <Text style={[styles.progressLabel, { color: theme.muted }]}>
                {Math.round(bookRatio * 100)}% of book
              </Text>
              <Text style={[styles.progressLabel, { color: theme.muted }]}>
                Chapter {chapterIndex + 1} / {chapters.length}
              </Text>
            </View>
            <ProgressBar
              value={bookRatio}
              height={3}
              color={theme.accent}
              track={theme.rule}
            />
            <View style={styles.navRow}>
              <Pressable
                onPress={() => changeChapter(chapterIndex - 1)}
                disabled={isFirst}
                style={({ pressed }) => [
                  styles.navButton,
                  isFirst && styles.navDisabled,
                  pressed && styles.pressed,
                ]}
              >
                <ChevronLeft size={18} color={theme.chromeText} />
                <Text style={[styles.navText, { color: theme.chromeText }]}>Prev</Text>
              </Pressable>

              <Pressable
                onPress={openSheet}
                style={({ pressed }) => [
                  styles.typeButton,
                  { backgroundColor: theme.background, borderColor: theme.rule },
                  pressed && styles.pressed,
                ]}
              >
                <Text style={[styles.typeAa, { color: theme.text }]}>Aa</Text>
                <Text style={[styles.typeLabel, { color: theme.muted }]}>TYPE</Text>
              </Pressable>

              <Pressable
                onPress={() => changeChapter(chapterIndex + 1)}
                style={({ pressed }) => [styles.navButton, pressed && styles.pressed]}
              >
                <Text style={[styles.navText, { color: theme.chromeText }]}>
                  {isLast ? 'Finish' : 'Next'}
                </Text>
                {isLast ? (
                  <Check size={17} color={theme.chromeText} strokeWidth={2.4} />
                ) : (
                  <ChevronRight size={18} color={theme.chromeText} />
                )}
              </Pressable>
            </View>
          </View>
        </Animated.View>
      ) : null}

      <BottomSheet
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="Reading settings"
        subtitle="This page, exactly your way."
      >
        <View
          style={[
            styles.previewCard,
            { backgroundColor: theme.background, borderColor: theme.rule },
          ]}
        >
          <Text style={[styles.previewLabel, { color: theme.muted }]}>PREVIEW</Text>
          <Text
            style={{
              color: theme.text,
              fontFamily: font.family,
              fontSize,
              lineHeight: fontSize * lineHeight,
              letterSpacing,
              textAlign: justify ? 'justify' : 'left',
            }}
          >
            The quiet before the story. A page, a breath, a place to begin.
          </Text>
        </View>

        <View style={styles.section}>
          <View style={styles.sizeHeader}>
            <Text style={styles.sectionTitle}>Text size</Text>
            <Text style={styles.sizeValue}>{Math.round(fontSize)} pt</Text>
          </View>
          <View style={styles.sizeRow}>
            <Pressable
              onPress={() => update({ fontSize: clamp(fontSize - 1, 12, 48) })}
              style={({ pressed }) => [styles.sizeButton, pressed && styles.pressed]}
            >
              <Minus size={16} color={palette.inkSoft} />
            </Pressable>
            <Slider
              value={fontSize}
              minimumValue={12}
              maximumValue={48}
              step={1}
              onValueChange={value => update({ fontSize: Math.round(value) })}
              minimumTrackTintColor={palette.ember}
              maximumTrackTintColor={palette.lineStrong}
              thumbTintColor={palette.ember}
              style={styles.sizeSlider}
            />
            <Pressable
              onPress={() => update({ fontSize: clamp(fontSize + 1, 12, 48) })}
              style={({ pressed }) => [styles.sizeButton, pressed && styles.pressed]}
            >
              <Plus size={16} color={palette.inkSoft} />
            </Pressable>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Typeface</Text>
          <View style={styles.fontWrap}>
            {READER_FONTS.map(item => {
              const selected = item.id === fontId;
              return (
                <Pressable
                  key={item.id}
                  onPress={() => update({ fontId: item.id })}
                  style={({ pressed }) => [
                    styles.fontChip,
                    selected && styles.fontChipSelected,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text
                    style={{
                      fontFamily: item.family,
                      fontSize: 16,
                      color: selected ? palette.emberDeep : palette.inkSoft,
                    }}
                  >
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Spacing</Text>
          <SettingSlider
            label="Line height"
            value={lineHeight}
            display={lineHeight.toFixed(2)}
            min={1.25}
            max={2.4}
            step={0.05}
            onChange={value => update({ lineHeight: value })}
          />
          <SettingSlider
            label="Letter spacing"
            value={letterSpacing}
            display={`${letterSpacing > 0 ? '+' : ''}${letterSpacing.toFixed(1)}`}
            min={-0.3}
            max={1.5}
            step={0.1}
            onChange={value => update({ letterSpacing: Number(value.toFixed(2)) })}
          />
          <SettingSlider
            label="Paragraph gap"
            value={paragraphSpacing}
            display={`${Math.round(paragraphSpacing)}`}
            min={0}
            max={36}
            step={2}
            onChange={value => update({ paragraphSpacing: value })}
          />
          <SettingSlider
            label="Margins"
            value={margin}
            display={`${Math.round(margin)}`}
            min={14}
            max={48}
            step={2}
            onChange={value => update({ margin: value })}
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Alignment</Text>
          <View style={styles.rowChips}>
            <Chip
              label="Left"
              selected={!justify}
              onPress={() => update({ justify: false })}
            />
            <Chip
              label="Justified"
              selected={justify}
              onPress={() => update({ justify: true })}
            />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Page</Text>
          <View style={styles.themeWrap}>
            {READER_THEMES.map(item => {
              const selected = activeThemeId === item.id;
              return (
                <Pressable
                  key={item.id}
                  onPress={() => update({ themeId: item.id, themeAuto: false })}
                  style={({ pressed }) => [
                    styles.themeOption,
                    selected && styles.themeOptionSelected,
                    pressed && styles.pressed,
                  ]}
                >
                  <View
                    style={[
                      styles.themeSwatch,
                      { backgroundColor: item.background, borderColor: item.rule },
                    ]}
                  >
                    <Text style={[styles.themeAa, { color: item.text }]}>Aa</Text>
                  </View>
                  <Text
                    style={[
                      styles.themeName,
                      selected && { color: palette.emberDeep },
                    ]}
                  >
                    {item.name}
                  </Text>
                </Pressable>
              );
            })}
            <Pressable
              onPress={() => update({ themeId: 'custom', themeAuto: false })}
              style={({ pressed }) => [
                styles.themeOption,
                themeId === 'custom' && styles.themeOptionSelected,
                pressed && styles.pressed,
              ]}
            >
              <View
                style={[
                  styles.themeSwatch,
                  {
                    backgroundColor: customBackground,
                    borderColor: palette.lineStrong,
                  },
                ]}
              >
                <Text style={[styles.themeAa, { color: customText }]}>Aa</Text>
              </View>
              <Text
                style={[
                  styles.themeName,
                  themeId === 'custom' && { color: palette.emberDeep },
                ]}
              >
                Custom
              </Text>
            </Pressable>
          </View>

          {themeId === 'custom' ? (
            <View style={styles.customColors}>
              <View style={styles.colorTabs}>
                <Pressable
                  onPress={() => setColorTarget('page')}
                  style={[
                    styles.colorTab,
                    colorTarget === 'page' && styles.colorTabActive,
                  ]}
                >
                  <View
                    style={[styles.colorDot, { backgroundColor: customBackground }]}
                  />
                  <Text style={styles.colorTabLabel}>Page</Text>
                  <Text style={styles.colorHex}>{customBackground.toUpperCase()}</Text>
                </Pressable>
                <Pressable
                  onPress={() => setColorTarget('text')}
                  style={[
                    styles.colorTab,
                    colorTarget === 'text' && styles.colorTabActive,
                  ]}
                >
                  <View style={[styles.colorDot, { backgroundColor: customText }]} />
                  <Text style={styles.colorTabLabel}>Text</Text>
                  <Text style={styles.colorHex}>{customText.toUpperCase()}</Text>
                </Pressable>
              </View>

              <View style={styles.colorPickerWrap}>
                <ColorPicker
                  key={colorTarget}
                  value={colorTarget === 'page' ? customBackground : customText}
                  onCompleteJS={({ hex }) =>
                    update(
                      colorTarget === 'page'
                        ? { customBackground: hex }
                        : { customText: hex },
                    )
                  }
                  style={styles.colorPicker}
                >
                  <Panel1 style={styles.panel} />
                  <HueSlider style={styles.hue} />
                </ColorPicker>
              </View>
            </View>
          ) : null}
        </View>

        <View style={styles.sheetFooter}>
          <Button
            label="Reset reading settings"
            variant="soft"
            fullWidth
            onPress={() => {
              settings.resetReader();
              setColorTarget('page');
            }}
          />
        </View>
      </BottomSheet>
    </View>
  );
}

const makeStyles = (palette: Palette) => StyleSheet.create({
  root: {
    flex: 1,
  },
  readerPress: {
    flex: 1,
  },
  scrollContent: {
    alignItems: 'center',
  },
  pageColumn: {
    width: '100%',
    maxWidth: 680,
  },
  chapterKicker: {
    fontFamily: fonts.uiSemi,
    fontSize: 9.5,
    letterSpacing: 2,
    marginBottom: 10,
  },
  chapterTitle: {
    letterSpacing: -0.2,
  },
  bookLine: {
    fontFamily: fonts.ui,
    fontSize: 11.5,
    marginTop: 10,
  },
  divider: {
    height: 1,
    width: 46,
    marginTop: 22,
    marginBottom: 26,
  },
  paragraph: {
    marginBottom: 18,
  },
  nextCard: {
    marginTop: 16,
    padding: 16,
    borderRadius: radius.lg,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  nextCopy: {
    flex: 1,
    gap: 4,
  },
  nextLabel: {
    fontFamily: fonts.uiSemi,
    fontSize: 8.5,
    letterSpacing: 1.5,
  },
  nextTitle: {
    fontFamily: fonts.uiSemi,
    fontSize: 14,
  },
  endCard: {
    marginTop: 24,
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: 22,
    alignItems: 'center',
  },
  endGlyph: {
    fontFamily: 'serif',
    fontSize: 34,
    marginBottom: 8,
  },
  endTitle: {
    fontFamily: fonts.display,
    fontSize: 24,
    textAlign: 'center',
  },
  endBody: {
    fontFamily: fonts.ui,
    fontSize: 12.5,
    lineHeight: 18,
    textAlign: 'center',
    marginTop: 6,
    maxWidth: 290,
  },
  endActions: {
    flexDirection: 'row',
    gap: 9,
    marginTop: 18,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingBottom: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  circle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topCopy: {
    flex: 1,
    alignItems: 'center',
  },
  topTitle: {
    fontFamily: fonts.uiSemi,
    fontSize: 12.5,
    maxWidth: 240,
  },
  topMeta: {
    fontFamily: fonts.ui,
    fontSize: 10,
    marginTop: 2,
  },
  bottomWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 14,
    zIndex: 10,
  },
  bottomCard: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 12,
    paddingTop: 11,
    shadowColor: '#1A110B',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 18,
    elevation: 10,
  },
  progressRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 7,
    paddingHorizontal: 2,
  },
  progressLabel: {
    fontFamily: fonts.uiMedium,
    fontSize: 9.5,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 9,
  },
  navButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minWidth: 70,
    height: 40,
    paddingHorizontal: 6,
  },
  navText: {
    fontFamily: fonts.uiSemi,
    fontSize: 12.5,
  },
  navDisabled: {
    opacity: 0.25,
  },
  typeButton: {
    width: 58,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 0,
  },
  typeAa: {
    fontFamily: fonts.display,
    fontSize: 18,
    lineHeight: 21,
  },
  typeLabel: {
    fontFamily: fonts.uiSemi,
    fontSize: 7.5,
    letterSpacing: 1.2,
  },
  previewCard: {
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: 16,
    marginBottom: 22,
    minHeight: 96,
  },
  previewLabel: {
    fontFamily: fonts.uiSemi,
    fontSize: 8.5,
    letterSpacing: 1.6,
    marginBottom: 9,
  },
  section: {
    marginBottom: 22,
  },
  sectionTitle: {
    fontFamily: fonts.uiSemi,
    fontSize: 13.5,
    color: palette.ink,
    marginBottom: 10,
  },
  sizeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sizeValue: {
    fontFamily: fonts.uiMedium,
    fontSize: 12,
    color: palette.inkMuted,
  },
  sizeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sizeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: palette.line,
    backgroundColor: palette.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sizeSlider: {
    flex: 1,
    height: 36,
  },
  fontWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  fontChip: {
    paddingHorizontal: 14,
    height: 42,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: palette.line,
    backgroundColor: palette.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fontChipSelected: {
    backgroundColor: palette.emberMist,
    borderColor: 'rgba(184, 74, 43, 0.42)',
  },
  sliderRow: {
    marginBottom: 7,
  },
  sliderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  sliderLabel: {
    fontFamily: fonts.uiMedium,
    fontSize: 12.5,
    color: palette.inkSoft,
  },
  sliderValue: {
    fontFamily: fonts.ui,
    fontSize: 11,
    color: palette.inkMuted,
  },
  slider: {
    width: '100%',
    height: 34,
  },
  rowChips: {
    flexDirection: 'row',
    gap: 8,
  },
  themeWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  themeOption: {
    alignItems: 'center',
    gap: 5,
    padding: 5,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  themeOptionSelected: {
    borderColor: 'rgba(184, 74, 43, 0.42)',
    backgroundColor: palette.emberMist,
  },
  themeSwatch: {
    width: 46,
    height: 46,
    borderRadius: 23,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  themeAa: {
    fontFamily: fonts.display,
    fontSize: 16,
  },
  themeName: {
    fontFamily: fonts.uiMedium,
    fontSize: 10,
    color: palette.inkMuted,
  },
  customColors: {
    marginTop: 16,
  },
  colorTabs: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  colorTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: palette.line,
    backgroundColor: palette.card,
  },
  colorTabActive: {
    borderColor: 'rgba(184, 74, 43, 0.42)',
    backgroundColor: palette.emberMist,
  },
  colorDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: palette.lineStrong,
  },
  colorTabLabel: {
    fontFamily: fonts.uiSemi,
    fontSize: 11.5,
    color: palette.inkSoft,
  },
  colorHex: {
    marginLeft: 'auto',
    fontFamily: fonts.ui,
    fontSize: 9,
    color: palette.inkFaint,
  },
  colorPickerWrap: {
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: palette.line,
    backgroundColor: palette.card,
    padding: 12,
    overflow: 'hidden',
  },
  colorPicker: {
    width: '100%',
  },
  panel: {
    width: '100%',
    height: 168,
    borderRadius: 12,
  },
  hue: {
    marginTop: 14,
    height: 22,
  },
  sheetFooter: {
    marginTop: 2,
    marginBottom: 12,
  },
  miss: {},
  missing: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 30,
    gap: 12,
  },
  missingTitle: {
    fontFamily: fonts.display,
    fontSize: 26,
    color: palette.ink,
    textAlign: 'center',
  },
  missingBody: {
    fontFamily: fonts.ui,
    fontSize: 13.5,
    lineHeight: 20,
    color: palette.inkMuted,
    textAlign: 'center',
    maxWidth: 290,
  },
  pressed: {
    opacity: 0.66,
  },
});
