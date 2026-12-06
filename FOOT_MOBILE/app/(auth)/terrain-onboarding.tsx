import { Redirect } from 'expo-router';

// Kept so old links still work.
export default function TerrainOnboardingRedirect(): React.JSX.Element {
  return <Redirect href="/(auth)/stadium-setup" />;
}
