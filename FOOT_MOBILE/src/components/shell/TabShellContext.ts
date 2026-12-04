import { createContext } from 'react';

// True while a screen is rendered under a group shell that already provides the
// top header and the bottom bar, so the screen must not add its own safe-area edges.
export const TabShellContext = createContext(false);
