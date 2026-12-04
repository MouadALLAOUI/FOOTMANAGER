import React from 'react';
import { Redirect } from 'expo-router';

// The old "challenge published" screen published nothing. Challenges are created from the manager area.
export default function RedirectScreen(): React.JSX.Element {
  return <Redirect href="/(public)/challenges" />;
}
