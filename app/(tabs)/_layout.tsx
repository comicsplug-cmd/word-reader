import { StyleSheet } from 'react-native';
import { Tabs } from 'expo-router';
import { House, Compass, LibraryBig, User } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { fonts, useWordStyles, type Palette } from '@/theme';

export default function TabLayout() {
  const { palette, styles } = useWordStyles(makeStyles);

  const insets = useSafeAreaInsets();

  return (
    <Tabs
      backBehavior="history"
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: palette.paper },
        tabBarStyle: [
          styles.bar,
          { bottom: Math.max(insets.bottom, 10) + 6 },
        ],
        tabBarActiveTintColor: palette.cream,
        tabBarInactiveTintColor: '#A39685',
        tabBarLabelStyle: styles.label,
        tabBarItemStyle: styles.item,
        tabBarHideOnKeyboard: true,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ color, size }) => (
            <House size={size - 1} color={color} strokeWidth={2.1} />
          ),
        }}
      />
      <Tabs.Screen
        name="explore"
        options={{
          title: 'Explore',
          tabBarIcon: ({ color, size }) => (
            <Compass size={size} color={color} strokeWidth={2.1} />
          ),
        }}
      />
      <Tabs.Screen
        name="library"
        options={{
          title: 'Library',
          tabBarIcon: ({ color, size }) => (
            <LibraryBig size={size - 1} color={color} strokeWidth={2.1} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'You',
          tabBarIcon: ({ color, size }) => (
            <User size={size - 1} color={color} strokeWidth={2.1} />
          ),
        }}
      />
    </Tabs>
  );
}

const makeStyles = (palette: Palette) => StyleSheet.create({
  bar: {
    position: 'absolute',
    left: 16,
    right: 16,
    height: 64,
    borderRadius: 24,
    backgroundColor: palette.night,
    borderTopWidth: 0,
    paddingTop: 7,
    paddingBottom: 7,
    elevation: 14,
    shadowColor: '#1A110B',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.28,
    shadowRadius: 20,
  },
  label: {
    fontFamily: fonts.uiMedium,
    fontSize: 10.5,
    letterSpacing: 0.2,
  },
  item: {
    paddingVertical: 1,
  },
});
