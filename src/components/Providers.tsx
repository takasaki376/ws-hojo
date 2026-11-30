'use client';
import { MantineProvider, type MantineColorSchemeManager } from '@mantine/core';
import { useMemo } from 'react';
export function Providers({ children }: { children: React.ReactNode }) {
  // Mantine normally persists the color scheme. This app intentionally never stores it.
  const manager = useMemo<MantineColorSchemeManager>(() => ({ get: fallback => fallback ?? 'auto', set: () => {}, subscribe: () => {}, unsubscribe: () => {}, clear: () => {} }), []);
  return <MantineProvider defaultColorScheme="auto" colorSchemeManager={manager} theme={{ primaryColor: 'teal', fontFamily: "Arial, 'Noto Sans JP', sans-serif" }}>{children}</MantineProvider>;
}
