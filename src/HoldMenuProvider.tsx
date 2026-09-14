import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';

import { HoldMenuOverlay } from './HoldMenuOverlay';
import { HoldMenuColorsProvider, type HoldMenuColors } from './theme';
import type { HoldMenuConfig, OriginRect } from './types';

export type { HoldMenuAction, HoldMenuConfig, OriginRect } from './types';

interface HoldMenuContextValue {
  /** Blur the screen, lift the item at `origin`, and show its context menu. Only used by the JS
   * fallback path — the native path never calls this. */
  openHoldMenu: (origin: OriginRect, config: HoldMenuConfig) => void;
  closeHoldMenu: () => void;
}

const HoldMenuContext = createContext<HoldMenuContextValue | null>(null);

export function useHoldMenu(): HoldMenuContextValue {
  const ctx = useContext(HoldMenuContext);
  if (!ctx) throw new Error('useHoldMenu must be used within HoldMenuProvider');
  return ctx;
}

/**
 * Root-level provider for the hold-to-peek gesture's JS fallback (Android, web, or iOS when the
 * native module isn't linked into the current build) — the rest of the screen blurs, the held
 * item lifts out where it sits, and a rounded action menu appears beside it (or a big square
 * glance panel instead). Mount once near the root; one overlay is reused for whichever item is
 * currently held. `colors` optionally overrides any subset of the light/dark default palette to
 * match your own design system — see `theme.ts`.
 */
export function HoldMenuProvider({ children, colors }: { children: ReactNode; colors?: Partial<HoldMenuColors> }) {
  const [state, setState] = useState<{ origin: OriginRect; config: HoldMenuConfig } | null>(null);
  const [dismissing, setDismissing] = useState(false);

  const openHoldMenu = useCallback((origin: OriginRect, config: HoldMenuConfig) => {
    setDismissing(false);
    setState({ origin, config });
  }, []);

  const closeHoldMenu = useCallback(() => setDismissing(true), []);

  const handleDismissed = useCallback(() => {
    setState(null);
    setDismissing(false);
  }, []);

  return (
    <HoldMenuColorsProvider value={colors ?? null}>
      <HoldMenuContext.Provider value={{ openHoldMenu, closeHoldMenu }}>
        {children}
        {state && (
          <HoldMenuOverlay
            origin={state.origin}
            config={state.config}
            dismissing={dismissing}
            onDismissed={handleDismissed}
            onDismiss={closeHoldMenu}
          />
        )}
      </HoldMenuContext.Provider>
    </HoldMenuColorsProvider>
  );
}
