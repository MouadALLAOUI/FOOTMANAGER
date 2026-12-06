import React from 'react';
import { Redirect } from 'expo-router';

// The old confirmation showed sample data. Real confirmation is inside stadiums/[id]/book.
export default function RedirectScreen(): React.JSX.Element {
  return <Redirect href="/(public)/stadiums" />;
}
