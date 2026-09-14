import type { ReactNode } from 'react';

export interface OriginRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface HoldMenuAction {
  label: string;
  /** iOS native menu icon (an SF Symbol name, e.g. `"trash"`) and the icon the JS fallback
   * overlay renders on Android/web/an unbuilt native binary — bring your own icon library for
   * `fallback`. Omit entirely for a menu item with no icon. */
  icon?: { sfSymbol: string; fallback: ReactNode };
  destructive?: boolean;
  onPress: () => void;
}

export interface HoldMenuConfig {
  /** A copy of the held item, shown lifted at its original position. Ignored when `glance` is
   * set — see `glance`. */
  preview?: ReactNode;
  /** A `GlancePanel`-shaped stats panel — square, ~screen-width — that *is* the peek when set (it
   * replaces `preview` rather than sitting alongside it). */
  glance?: ReactNode;
  actions: HoldMenuAction[];
  /** Native only (iOS): tapping/committing the peek preview. */
  onPreviewPress?: () => void;
}
