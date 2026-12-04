import { Redirect, useLocalSearchParams } from 'expo-router';

// Kept so old links still work: managers use the shared sign-in and registration screens.
export default function ManagerAuthRedirect(): React.JSX.Element {
  const { tab } = useLocalSearchParams<{ tab?: string }>();
  return <Redirect href={(tab === 'register' ? '/(auth)/register?role=manager' : '/(auth)') as never} />;
}
