import { createContext, useContext } from 'react';
import { useColorScheme } from 'react-native';

/**
 * The small color set the fallback overlay and `GlancePanel` need. No app-theme dependency — this
 * package resolves a sensible light/dark default from the system color scheme, and
 * `HoldMenuProvider`'s optional `colors` prop lets a consumer override any subset of it to match
 * their own design system.
 */
export interface HoldMenuColors {
  surface: string;
  surfaceMuted: string;
  border: string;
  text: string;
  textMuted: string;
  destructive: string;
}

export const lightColors: HoldMenuColors = {
  surface: '#FFFFFF',
  surfaceMuted: '#EEF0F6',
  border: '#E3E6EF',
  text: '#161A2B',
  textMuted: '#6B7089',
  destructive: '#DC2626',
};

export const darkColors: HoldMenuColors = {
  surface: '#1C1F33',
  surfaceMuted: '#262A45',
  border: '#33375A',
  text: '#ECEEFA',
  textMuted: '#9098C0',
  destructive: '#FF6B6B',
};

export const spacing = { sm: 8, md: 12, lg: 16 } as const;
export const radius = { lg: 16 } as const;

/** A single, fixed "raised card" shadow tier — the overlay only ever needs the one. */
export function elevation() {
  return {
    shadowColor: '#0B0F19',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.16,
    shadowRadius: 24,
    elevation: 12,
  };
}

const HoldMenuColorsContext = createContext<Partial<HoldMenuColors> | null>(null);
export const HoldMenuColorsProvider = HoldMenuColorsContext.Provider;

/** Resolves the panel's colors: `HoldMenuProvider`'s `colors` override, if any, merged over the
 * system light/dark default. */
export function useHoldMenuColors(): HoldMenuColors {
  const scheme = useColorScheme();
  const override = useContext(HoldMenuColorsContext);
  const base = scheme === 'dark' ? darkColors : lightColors;
  return override ? { ...base, ...override } : base;
}
