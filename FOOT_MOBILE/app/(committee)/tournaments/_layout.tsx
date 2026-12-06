import { Stack } from 'expo-router';

export default function CommitteeTournamentsLayout(): React.JSX.Element {
  return (
    <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="[id]" />
      <Stack.Screen name="new" />
      <Stack.Screen name="edit" />
      <Stack.Screen name="match" />
      <Stack.Screen name="squad" />
      <Stack.Screen name="invitations" />
    </Stack>
  );
}
