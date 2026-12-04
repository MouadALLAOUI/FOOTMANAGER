import React from 'react';
import { Redirect } from 'expo-router';

// The old match booking form never reached the server. Booking now starts from a real pitch.
export default function RedirectScreen(): React.JSX.Element {
  return <Redirect href="/(public)/stadiums" />;
}
