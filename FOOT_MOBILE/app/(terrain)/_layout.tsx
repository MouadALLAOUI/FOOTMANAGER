import React, { useEffect } from 'react';
import { Stack, useSegments } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';

import { AjiNqssroTabBar } from '@/components/navigation/AjiNqssroTabBar';
import { TabShellContext } from '@/components/shell/TabShellContext';
import { persistentStorage } from '@/services/storage/persistent-storage';
import { post } from '@/api/client';
import { q } from '@/api/query-keys';
import { useAuth } from '@/auth/AuthProvider';
import { tr } from '@/i18n/tr';

// Pitch owner tabs that get the bottom bar. The global header is rendered by the root layout.
// Detail pages (bookings/[id], fields/[id], settings, notifications) keep their own back navigation.
const TAB_CONFIG: Record<string, { key: string }> = {
  '': { key: 'home' },
  bookings: { key: 'bookings' },
  fields: { key: 'fields' },
  profile: { key: 'profile' },
};

export default function TerrainLayout(): React.JSX.Element {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const segments = useSegments();

  // segments look like ['(terrain)', 'fields']; the screen name follows the group.
  const rawScreen: string = segments[1] ?? '';
  const screen = rawScreen === 'index' ? '' : rawScreen;
  const tab = segments.length <= 2 ? TAB_CONFIG[screen] : undefined;

  // On entry to the approved owner dashboard, sync any pending stadium/bookings from onboarding
  useEffect(() => {
    try {
      const pendingStadium = persistentStorage.getJson<{
        name?: string;
        city?: string;
        address?: string;
        pricePerHour?: string;
        openTime?: string;
        closeTime?: string;
        photos?: string[];
      }>('owner.pendingStadium');
      const pendingBookings = persistentStorage.getJson<any[]>('owner.manualBookings');

      if (pendingStadium || (pendingBookings && pendingBookings.length > 0)) {
        void post('/register-terrain-details', {
          user_id: user?.id,
          phone: user?.phone,
          name: pendingStadium?.name || tr('ملعب أجيال'),
          city: pendingStadium?.city || tr('الدار البيضاء'),
          address: pendingStadium?.address || '',
          price_per_hour: parseFloat(pendingStadium?.pricePerHour || '300'),
          open_time: pendingStadium?.openTime || '08:00',
          close_time: pendingStadium?.closeTime || '23:00',
          images: pendingStadium?.photos || [],
          bookings: pendingBookings?.map((b) => ({
            date: b.date,
            start_time: b.start_time,
            end_time: b.end_time,
            customer_name: b.customer_name,
            customer_phone: b.customer_phone,
          })) || [],
        }).then(() => {
          persistentStorage.remove('owner.pendingStadium');
          persistentStorage.remove('owner.manualBookings');
          persistentStorage.remove('owner.pendingUser');
          void queryClient.invalidateQueries({ queryKey: q.ownerTerrains() });
          void queryClient.invalidateQueries({ queryKey: ['owner-calendar'] });
        }).catch(() => {
          // Ignore
        });
      }
    } catch {
      // Ignore
    }
  }, [user?.id, user?.phone, queryClient]);

  return (
    <View style={styles.shell}>
      <TabShellContext.Provider value={Boolean(tab)}>
        <View style={styles.content}>
          <Stack screenOptions={{ headerShown: false, animation: 'fade' }} />
        </View>
      </TabShellContext.Provider>
      {tab ? <AjiNqssroTabBar mode="terrain" activeTab={tab.key} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  shell: { flex: 1 },
  header: {},
  content: { flex: 1 },
});
