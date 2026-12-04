import { Stack, useSegments } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { AjiNqssroTabBar } from '@/components/navigation/AjiNqssroTabBar';

// Screens without the bottom bar: the first-launch slides and the dev preview page.
// The global header is rendered by the root layout (app/_layout.tsx).
const BAR_HIDDEN = new Set(['onboarding', 'preview']);

// Tab highlighted for each screen. Detail pages highlight the section they belong to.
const ACTIVE_TAB: Record<string, string> = {
  '': 'home',
  stadiums: 'stadiums',
  'book-match': 'stadiums',
  'booking-confirm': 'stadiums',
  challenges: 'challenges',
  tournaments: 'tournaments',
  live: 'tournaments',
  news: 'home',
  profile: 'profile',
};

export default function PublicLayout(): React.JSX.Element {
  const segments = useSegments();

  // segments look like ['(public)', 'stadiums']; the screen name follows the group.
  const rawScreen: string = segments[1] ?? '';
  const screen = rawScreen === 'index' ? '' : rawScreen;
  const showBar = !BAR_HIDDEN.has(screen);

  return (
    <View style={styles.shell}>
      <View style={styles.content}>
        <Stack screenOptions={{ headerShown: false }} />
      </View>
      {showBar ? <AjiNqssroTabBar mode="public" activeTab={ACTIVE_TAB[screen]} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  shell: { flex: 1 },
  content: { flex: 1 },
});
