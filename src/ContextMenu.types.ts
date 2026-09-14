import type { ReactNode } from 'react';
import type { StyleProp, ViewProps, ViewStyle } from 'react-native';

/** What crosses the native boundary per action — a stable `id` instead of the JS closure itself
 * (closures can't cross), looked back up against the original action list on `onAction`. */
export interface NativeContextMenuAction {
  id: string;
  label: string;
  sfSymbol?: string;
  destructive: boolean;
}

export interface ContextMenuViewProps extends ViewProps {
  actions: NativeContextMenuAction[];
  onAction?: (event: { nativeEvent: { id: string } }) => void;
  onPreviewPress?: () => void;
  /** Fires once the interaction has actually committed to showing the menu — not on every
   * touch-down. See `HoldContextMenu.tsx`'s `useSuppressedTap` for why this exists: a genuine
   * long-press doesn't cancel the wrapped view's own tap handling, so `HoldContextMenu` needs to
   * know when to suppress the one trailing spurious tap on `onTap`. */
  onMenuWillDisplay?: () => void;
  /** Fires on every dismissal path (committed or cancelled). */
  onMenuDidHide?: () => void;
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
}
