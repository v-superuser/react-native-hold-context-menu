import { requireNativeModule, requireNativeView } from 'expo';

import type { ContextMenuViewProps } from './ContextMenu.types';

// requireNativeModule throws when the module isn't registered — Android, web, or an iOS binary
// built before this package's pod was linked into the project. requireNativeView's own
// requireNativeViewManager only warns to the console in that case instead of throwing, so this is
// the actual "is it safe to render" check, done once at import time: `HoldContextMenu.tsx`'s
// router wraps importing this whole module in try/catch and falls back to the JS overlay when it
// throws here.
requireNativeModule('ContextMenu');

export const ContextMenuView = requireNativeView<ContextMenuViewProps>('ContextMenu');
