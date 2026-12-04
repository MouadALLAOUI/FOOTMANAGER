import React from 'react';
import { Stack, useSegments } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { AjiNqssroTabBar } from '@/components/navigation/AjiNqssroTabBar';
import { TabShellContext } from '@/components/shell/TabShellContext';

// Manager tabs that get the bottom bar. The global header is rendered by the root layout.
// Everything else in this group (team/[id], matches/create, bookings/[id], notifications, settings, ...)
// is a detail page that keeps its own navigation.
const TAB_KEYS: Record<string, string> = {
  '': 'home',
  team: 'team',
  matches: 'matches',
  profile: 'profile',
};

export default function ManagerLayout(): React.JSX.Element {
  const segments = useSegments();

  // segments look like ['(manager)', 'team']; the screen name follows the group.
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
      {tabKey ? <AjiNqssroTabBar mode="manager" activeTab={tabKey} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  shell: { flex: 1 },
  content: { flex: 1 },
});
