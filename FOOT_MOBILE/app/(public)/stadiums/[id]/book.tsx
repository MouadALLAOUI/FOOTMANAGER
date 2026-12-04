import { Redirect, useLocalSearchParams } from 'expo-router';

// Booking now happens on the pitch page itself; this keeps old links working.
export default function BookPitchRedirect(): React.JSX.Element {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <Redirect href={`/(public)/stadiums/${id}` as never} />;
}
