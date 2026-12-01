import { Platform } from 'react-native';

export const space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
  xxxl: 36,
} as const;

export const radius = {
  sm: 10,
  md: 16,
  lg: 22,
  xl: 28,
  pill: 999,
} as const;

export const fonts = {
  ui: 'InstrumentSans_400Regular',
  uiMedium: 'InstrumentSans_500Medium',
  uiSemi: 'InstrumentSans_600SemiBold',
  uiBold: 'InstrumentSans_700Bold',
  display: 'Fraunces_600SemiBold',
  displayRegular: 'Fraunces_400Regular',
  displayBold: 'Fraunces_700Bold',
} as const;

export const softShadow = Platform.select({
  ios: {
    shadowColor: '#3A2417',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.14,
    shadowRadius: 24,
  },
  android: {
    elevation: 6,
    shadowColor: '#3A2417',
  },
  default: {
    boxShadow: '0 10px 24px rgba(58, 36, 23, 0.14)',
  },
});

export const coverShadow = Platform.select({
  ios: {
    shadowColor: '#2C1B10',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.22,
    shadowRadius: 16,
  },
  android: {
    elevation: 8,
    shadowColor: '#2C1B10',
  },
  default: {
    boxShadow: '0 8px 18px rgba(44, 27, 16, 0.22)',
  },
});
