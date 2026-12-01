import { useEffect } from 'react';
import { View } from 'react-native';
import * as SystemUI from 'expo-system-ui';
import {
  DarkTheme,
  DefaultTheme,
  Stack,
  ThemeProvider as NavigationThemeProvider,
} from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts } from 'expo-font';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  InstrumentSans_400Regular,
  InstrumentSans_500Medium,
  InstrumentSans_600SemiBold,
  InstrumentSans_700Bold,
} from '@expo-google-fonts/instrument-sans';
import {
  Fraunces_400Regular,
  Fraunces_600SemiBold,
  Fraunces_700Bold,
} from '@expo-google-fonts/fraunces';
import { EBGaramond_400Regular } from '@expo-google-fonts/eb-garamond';
import { Literata_400Regular } from '@expo-google-fonts/literata';
import { SourceSerif4_400Regular } from '@expo-google-fonts/source-serif-4';
import { AtkinsonHyperlegible_400Regular } from '@expo-google-fonts/atkinson-hyperlegible';
import { Gelasio_400Regular } from '@expo-google-fonts/gelasio';
import { ThemeProvider, useScheme, useTheme } from '@/theme';

void SplashScreen.preventAutoHideAsync().catch(() => undefined);

export default function RootLayout() {
  return (
    <ThemeProvider>
      <RootNavigator />
    </ThemeProvider>
  );
}

function RootNavigator() {
  const palette = useTheme();
  const scheme = useScheme();

  const [fontsLoaded, fontError] = useFonts({
    InstrumentSans_400Regular,
    InstrumentSans_500Medium,
    InstrumentSans_600SemiBold,
    InstrumentSans_700Bold,
    Fraunces_400Regular,
    Fraunces_600SemiBold,
    Fraunces_700Bold,
    EBGaramond_400Regular,
    Literata_400Regular,
    SourceSerif4_400Regular,
    AtkinsonHyperlegible_400Regular,
    Gelasio_400Regular,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      void SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  // Keep the native window behind the React tree on the same ground, so a dark
  // phone never flashes a paper-white frame on launch or during transitions.
  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(palette.paper).catch(() => undefined);
  }, [palette.paper]);

  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  const navigationTheme = {
    ...base,
    dark: scheme === 'dark',
    colors: {
      ...base.colors,
      primary: palette.ember,
      background: palette.paper,
      card: palette.paper,
      text: palette.ink,
      border: palette.line,
      notification: palette.ember,
    },
  };

  if (!fontsLoaded && !fontError) {
    return <View style={{ flex: 1, backgroundColor: palette.paper }} />;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: palette.paper }}>
      <SafeAreaProvider>
        <NavigationThemeProvider value={navigationTheme}>
          <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: palette.paper },
              animation: 'slide_from_right',
            }}
          >
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="book/[id]" />
            <Stack.Screen
              name="read/[id]"
              options={{ animation: 'fade', gestureEnabled: false }}
            />
            <Stack.Screen name="search" options={{ animation: 'fade_from_bottom' }} />
            <Stack.Screen name="source/[id]" />
            <Stack.Screen name="source/novel" />
            <Stack.Screen name="source/read" options={{ animation: 'fade' }} />
            <Stack.Screen name="settings/sources" />
            <Stack.Screen name="settings/vault" />
            <Stack.Screen name="settings/about" />
          </Stack>
        </NavigationThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
