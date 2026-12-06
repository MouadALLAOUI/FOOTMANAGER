import { Stack, useSegments } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { AjiNqssroTabBar } from '@/components/navigation/AjiNqssroTabBar';
import { TabShellContext } from '@/components/shell/TabShellContext';

// The five player tabs. The global header is rendered by the root layout.
// Detail pages (matches/[id], bookings/[id], settings, ...) are not listed and keep their own back navigation.
const TAB_KEYS: Record<string, string> = {
  '': 'home',
  matches: 'matches',
  bookings: 'bookings',
  team: 'team',
  profile: 'profile',
};

export default function PlayerLayout(): React.JSX.Element {
  const segments = useSegments();

  // segments look like ['(player)', 'matches']; the screen name follows the group.
  const rawScreen: string = segments[1] ?? '';
  const screen = rawScreen === 'index' ? '' : rawScreen;
  const tabKey = segments.length <= 2 ? TAB_KEYS[screen] : undefined;

  return (
    <View style={styles.shell}>
      <TabShellContext.Provider value={Boolean(tabKey)}>
        <View style={styles.content}>
          <Stack screenOptions={{ headerShown: false, animation: 'fade' }} />
        </View>
      </TabShellContext.Provider>
      {tabKey ? <AjiNqssroTabBar mode="player" activeTab={tabKey} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  shell: { flex: 1 },
  content: { flex: 1 },
});
