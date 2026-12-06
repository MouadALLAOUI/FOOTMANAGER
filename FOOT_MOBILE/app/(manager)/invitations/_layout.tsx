import { Stack } from 'expo-router';

export default function ManagerInvitationsLayout(): React.JSX.Element {
  return (
    <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="new" />
      <Stack.Screen name="match/[id]" />
      <Stack.Screen name="tournament/[id]" />
    </Stack>
  );
}
