import { Platform } from 'react-native';

export const palette = {
  paper: '#F7F2E9',
  paperDeep: '#EFE6D7',
  card: '#FFFDF8',
  cardMuted: '#FAF5EC',
  ink: '#211B16',
  inkSoft: '#574C40',
  inkMuted: '#8D8070',
  inkFaint: '#B4A999',
  line: 'rgba(33, 27, 22, 0.10)',
  lineStrong: 'rgba(33, 27, 22, 0.18)',
  ember: '#B84A2B',
  emberDeep: '#8F341D',
  emberSoft: '#F4DED3',
  emberMist: '#FBEDE6',
  moss: '#5D6A50',
  mossSoft: '#E5E8DB',
  gold: '#B4853F',
  goldSoft: '#F2E7CF',
  night: '#15110D',
  nightSoft: '#211A14',
  cream: '#FFF7EA',
  white: '#FFFFFF',
  danger: '#A63A2C',
} as const;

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
