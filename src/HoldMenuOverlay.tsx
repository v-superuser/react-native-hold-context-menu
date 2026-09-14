import { BlurView } from 'expo-blur';
import { useEffect } from 'react';
import { Modal, Pressable, StyleSheet, Text, useColorScheme, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, runOnJS, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { tapHaptic } from './Pressable';
import { elevation, radius, spacing, useHoldMenuColors, type HoldMenuColors } from './theme';
import type { HoldMenuConfig, OriginRect } from './types';

const EASE_OUT = Easing.bezier(0.33, 1, 0.68, 1);
const IN_MS = 190;
const OUT_MS = 150;

const ROW_H = 46;
// Exported: HoldContextMenu.tsx's native peek composition reuses these so its glance panel isn't
// cramped to the source item's own (often much narrower) on-screen width, and isn't transparent.
// MENU_MIN_W only matters for the no-glance case — a glance panel is sized by glancePanelSize()
// instead, which already leaves room past any item's own width.
export const MENU_MIN_W = 232;
const GAP = 8;
export const EDGE = 12;

/** The glance panel's on-screen size — square, ~full screen width minus the same edge margin the
 * whole stack is already clamped to. Exported so `HoldContextMenu.tsx`'s native peek sizes its
 * own reparented preview view identically. */
export function glancePanelSize(screenWidth: number) {
  return screenWidth - EDGE * 2;
}

/**
 * The blurred fallback overlay for a held item (Android, web, or iOS when the native module isn't
 * linked into the current build) — see `HoldMenuProvider`. Positions the lifted preview near its
 * original spot, or the optional glance panel, and the action menu below it, clamped to stay
 * on-screen.
 */
export function HoldMenuOverlay({
  origin,
  config,
  dismissing,
  onDismissed,
  onDismiss,
}: {
  origin: OriginRect;
  config: HoldMenuConfig;
  dismissing: boolean;
  /** Fires once the dismiss animation has finished — the provider unmounts the overlay. */
  onDismissed: () => void;
  /** Starts the dismiss animation. */
  onDismiss: () => void;
}) {
  const colors = useHoldMenuColors();
  const isDark = useColorScheme() === 'dark';
  const styles = createStyles(colors);
  const { width: screenW, height: screenH } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const progress = useSharedValue(0);

  useEffect(() => {
    tapHaptic();
    progress.value = withTiming(1, { duration: IN_MS, easing: EASE_OUT });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!dismissing) return;
    progress.value = withTiming(0, { duration: OUT_MS, easing: EASE_OUT }, (done) => {
      if (done) runOnJS(onDismissed)();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dismissing]);

  const hasGlance = config.glance != null;
  const panelSize = glancePanelSize(screenW);
  // With a glance, the square panel *is* the preview. Estimate only for the no-glance case — the
  // preview renders at its own intrinsic height; this drives the on-screen clamp.
  const previewH = hasGlance ? panelSize : Math.min(origin.height, 220);
  const menuH = config.actions.length * ROW_H + 8;
  const stackW = hasGlance ? panelSize : Math.max(origin.width, MENU_MIN_W);
  const stackH = previewH + GAP + menuH;

  const maxTop = screenH - insets.bottom - EDGE - stackH;
  const top = Math.max(insets.top + EDGE, Math.min(origin.y, maxTop));
  const left = Math.max(EDGE, Math.min(origin.x, screenW - EDGE - stackW));

  const backdropStyle = useAnimatedStyle(() => ({ opacity: progress.value }));
  const stackStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ translateY: (1 - progress.value) * 10 }, { scale: 0.97 + 0.03 * progress.value }],
  }));

  function runAction(fn: () => void) {
    onDismiss();
    fn();
  }

  return (
    <Modal visible transparent animationType="none" statusBarTranslucent onRequestClose={onDismiss}>
      <Animated.View style={[StyleSheet.absoluteFill, backdropStyle]}>
        <BlurView intensity={isDark ? 34 : 26} tint={isDark ? 'dark' : 'light'} style={StyleSheet.absoluteFill} />
        <Pressable style={StyleSheet.absoluteFill} onPress={onDismiss} />
      </Animated.View>

      <Animated.View pointerEvents="box-none" style={[styles.stack, { top, left, width: stackW }, stackStyle]}>
        {hasGlance ? (
          <View style={[styles.glance, { width: panelSize, height: panelSize }]}>{config.glance}</View>
        ) : (
          <View pointerEvents="none" style={[styles.preview, { width: origin.width }]}>
            {config.preview}
          </View>
        )}

        <View style={styles.menu}>
          {config.actions.map((a, i) => (
            <Pressable
              key={a.label}
              style={({ pressed }) => [styles.row, i > 0 && styles.rowDivider, pressed && styles.rowPressed]}
              onPress={() => runAction(a.onPress)}
            >
              <Text style={[styles.rowLabel, a.destructive && { color: colors.destructive }]}>{a.label}</Text>
              {a.icon?.fallback}
            </Pressable>
          ))}
        </View>
      </Animated.View>
    </Modal>
  );
}

/** The glance panel's own card chrome — exported so `HoldContextMenu.tsx`'s native peek
 * composition can wrap `glance` in it too, since `GlancePanel`'s own content has no background of
 * its own. `size` is optional since the panel is square and sized at render time from screen
 * width — every render site overrides width/height at the JSX `style` prop anyway. */
export function glancePanelStyle(colors: HoldMenuColors, size?: number) {
  return {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    ...(size !== undefined ? { width: size, height: size } : null),
    ...elevation(),
  };
}

const createStyles = (colors: HoldMenuColors) =>
  StyleSheet.create({
    stack: { position: 'absolute', gap: GAP },
    glance: glancePanelStyle(colors),
    preview: { borderRadius: radius.lg, ...elevation() },
    menu: {
      backgroundColor: colors.surface,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.border,
      overflow: 'hidden',
      ...elevation(),
    },
    row: {
      height: ROW_H,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: spacing.md,
    },
    rowDivider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
    rowPressed: { backgroundColor: colors.surfaceMuted },
    rowLabel: { fontSize: 15, color: colors.text },
  });
