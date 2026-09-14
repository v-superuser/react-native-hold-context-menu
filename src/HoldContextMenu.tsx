import { type ForwardRefExoticComponent, type ReactNode, type RefAttributes, useCallback, useEffect, useRef } from 'react';
import { Platform, StyleSheet, type StyleProp, useWindowDimensions, View, type ViewStyle } from 'react-native';

import { glancePanelSize, glancePanelStyle, MENU_MIN_W } from './HoldMenuOverlay';
import { useHoldMenu } from './HoldMenuProvider';
import { Pressable } from './Pressable';
import { useHoldMenuColors } from './theme';
import type { HoldMenuConfig } from './types';

/** The narrow slice of RN's `PressableProps` this component actually drives — both the bundled
 * `Pressable` and a scale-on-press variant satisfy this, ref included (the fallback path measures
 * it via `measureInWindow`). */
type PressableLike = ForwardRefExoticComponent<
  {
    onPress?: () => void;
    onLongPress?: () => void;
    style?: StyleProp<ViewStyle>;
    disabled?: boolean;
    children?: ReactNode;
  } & RefAttributes<View>
>;

export interface HoldContextMenuProps {
  children: ReactNode;
  actions: HoldMenuConfig['actions'];
  /** A lifted copy of the item for the peek preview. Omit to lift the wrapped element itself.
   * Ignored when `glance` is set — see `glance`. */
  preview?: ReactNode;
  /** A `GlancePanel`-shaped stats panel — square, ~screen-width — that *is* the peek when set (it
   * replaces `preview` rather than sitting alongside it). */
  glance?: ReactNode;
  /** Tapping the peek preview (native only — the fallback overlay has no separate preview tap). */
  onPreviewPress?: () => void;
  /** Tap on the wrapped `children` — omit when they have no tap action of their own. This
   * component owns the Pressable that captures this and the touch-race suppression around it (see
   * the module doc comment below) — don't wrap your own Pressable around `children` or guard your
   * own `onPress`. */
  onTap?: () => void;
  /** The Pressable implementation used to wrap `children` when `onTap` is set — defaults to the
   * bundled haptic `Pressable`. Pass your own for card-style press-down feedback. Must forward
   * `ref` to a real native view — the fallback path measures it. */
  pressableComponent?: PressableLike;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** How long after the menu hides to keep suppressing a trailing spurious tap — see
 * `useSuppressedTap` below. */
const SUPPRESS_TAIL_MS = 400;

/**
 * A view wrapped in both a plain tap (`onTap`) and this hold-to-peek menu can, on iOS, see a
 * long-press *also* complete as a normal tap on the same touch. Confirmed on-device:
 * `UIContextMenuInteraction` coexists "alongside" a view's own touch handling by design (Apple's
 * docs, and exactly what keeps plain taps working) — but that means a completed long-press can
 * fire `onTap` once too, racing the peek's own presentation for the window's one
 * presented-view-controller slot if `onTap` itself presents something (a modal, an expanding
 * card). This hook (used only by the native path below, driven by native
 * `onMenuWillDisplay`/`onMenuDidHide` events) suppresses that one trailing spurious tap. The
 * fallback path doesn't need it — its `onLongPress` is RN's own `Pressable` timer, which doesn't
 * have this race.
 */
function useSuppressedTap(onTap?: () => void) {
  const suppressed = useRef(false);
  const clearTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const onMenuVisibilityChange = useCallback((visible: boolean) => {
    if (clearTimer.current) clearTimeout(clearTimer.current);
    if (visible) {
      suppressed.current = true;
    } else {
      clearTimer.current = setTimeout(() => {
        suppressed.current = false;
      }, SUPPRESS_TAIL_MS);
    }
  }, []);

  const guardedTap = useCallback(() => {
    if (suppressed.current) {
      suppressed.current = false;
      return;
    }
    onTap?.();
  }, [onTap]);

  useEffect(
    () => () => {
      if (clearTimer.current) clearTimeout(clearTimer.current);
    },
    [],
  );

  return { onMenuVisibilityChange, guardedTap };
}

// Loaded lazily behind try/catch — a missing/not-yet-rebuilt native module (Android, web, or an
// iOS binary built before this package's pod was linked) fails here once at module-load time, not
// per render at every call site.
function loadNativeContextMenu(): typeof import('./ContextMenuView') | null {
  if (Platform.OS !== 'ios') return null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('./ContextMenuView');
  } catch {
    return null;
  }
}

const native = loadNativeContextMenu();

/** Pulls just the sizing properties (`width`, `flex`) out of a style prop, dropping everything
 * else — used to give the native view's root its size even when the rest of `style` moves onto
 * the inner Pressable when `onTap` is set (see `NativeHoldContextMenu`'s own comment on why).
 * Exported and tested on its own: the native view is a compiled native component, so nothing that
 * actually renders it runs under Jest — this is the fix's own testable core. */
export function pickWidthStyle(style: StyleProp<ViewStyle>): ViewStyle | undefined {
  const flat = StyleSheet.flatten(style);
  const picked: ViewStyle = {};
  if (typeof flat?.width === 'number') picked.width = flat.width;
  if (flat?.flex !== undefined) picked.flex = flat.flex;
  return Object.keys(picked).length > 0 ? picked : undefined;
}

/** Pulls just the child-arrangement properties (`alignItems`/`justifyContent`/`gap`/
 * `flexDirection`) out of a style prop, dropping the box-model/paint ones (padding, background,
 * border, flex, width...). When `onTap` is unset, `children` mounts inside its own wrapper `View`
 * (see `buildSlotZeroContent`) rather than directly under the native root — so any
 * alignment/spacing the caller's `style` set needs to move down one level with it, or an unstyled
 * child falls back to RN's default cross-axis stretch. The rest of `style` stays on the outer
 * native view only — applying it here too would double-paint padding/background/border. Exported
 * and tested on its own for the same reason as `pickWidthStyle`. */
export function pickChildLayoutStyle(style: StyleProp<ViewStyle>): ViewStyle | undefined {
  const flat = StyleSheet.flatten(style);
  const picked: ViewStyle = {};
  if (flat?.alignItems !== undefined) picked.alignItems = flat.alignItems;
  if (flat?.justifyContent !== undefined) picked.justifyContent = flat.justifyContent;
  if (flat?.gap !== undefined) picked.gap = flat.gap;
  if (flat?.flexDirection !== undefined) picked.flexDirection = flat.flexDirection;
  return Object.keys(picked).length > 0 ? picked : undefined;
}

/** Slot 0 (the wrapped content) must always mount as exactly one native view under the native
 * root — the native side picks the peek holder off `subviews[1]`, which only lands correctly when
 * slot 0 is a single Fabric-mounted child. When `onTap` is set, the Pressable already is that one
 * view; when it's omitted and `children` is several sibling nodes, each would otherwise mount as
 * its own sibling under the native root, so `subviews[1]` would land on an arbitrary content node
 * instead of the peek. Exported and tested on its own for the same reason as `pickWidthStyle`
 * above: the native view is native-only, so this is the fix's testable core. */
export function buildSlotZeroContent({
  children,
  onTap,
  onPress,
  disabled,
  style,
  Pressed,
}: {
  children: ReactNode;
  onTap?: () => void;
  onPress: () => void;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  Pressed: PressableLike;
}) {
  if (onTap) {
    return (
      <Pressed onPress={onPress} disabled={disabled} style={style}>
        {children}
      </Pressed>
    );
  }
  return (
    <View collapsable={false} style={pickChildLayoutStyle(style)}>
      {children}
    </View>
  );
}

/**
 * Long-press → a context menu with the item's `actions`. Two implementations, routed by platform:
 *  - **Native** (iOS only): a real `UIContextMenuInteraction` — actual UIKit chrome, not a
 *    look-alike. Supports both the default UIKit lift preview and a custom `preview`/`glance`
 *    peek via reparenting a live view into the interaction's preview controller.
 *  - **Fallback**: a hand-rolled overlay — system blur behind, the item lifts in place (or a big
 *    square `glance` panel), a rounded action list beside it. Permanent on Android/web, and the
 *    automatic escape hatch on iOS if the native module isn't linked into the current build. See
 *    the README's "Why this exists" section for why this ships a first-party native module rather
 *    than an existing third-party context-menu library.
 */
export function HoldContextMenu(props: HoldContextMenuProps) {
  if (native) {
    return <NativeHoldContextMenu {...props} />;
  }
  return <FallbackHoldContextMenu {...props} />;
}

function NativeHoldContextMenu({
  children,
  actions,
  preview,
  glance,
  onPreviewPress,
  onTap,
  pressableComponent,
  disabled,
  style,
}: HoldContextMenuProps) {
  const { ContextMenuView } = native!;
  const colors = useHoldMenuColors();
  const { width: screenW } = useWindowDimensions();
  const { onMenuVisibilityChange, guardedTap } = useSuppressedTap(onTap);

  // Slot 1: the custom peek content (glance panel, or a plain lifted preview) mounted as a second
  // child, off-screen but still really laid out by Fabric — collapsable={false} keeps a real
  // native UIView around for the native module to reparent into a temporary preview
  // UIViewController on long-press and back on dismiss. A `glance` panel is the whole peek
  // (square, ~screen-width); `preview` alone (no glance) lifts just that node. `glance` also needs
  // its own card chrome wrapped around it — its content has no background of its own.
  const panelSize = glancePanelSize(screenW);
  const flatStyle = StyleSheet.flatten(style);
  const styleWidth = typeof flatStyle?.width === 'number' ? flatStyle.width : 0;
  const peek = glance ? (
    <View style={[peekStyles.holder, glancePanelStyle(colors, panelSize)]} collapsable={false}>
      {glance}
    </View>
  ) : preview ? (
    <View style={[peekStyles.holder, { width: Math.max(styleWidth, MENU_MIN_W) }]} collapsable={false}>
      {preview}
    </View>
  ) : null;

  const Pressed = pressableComponent ?? Pressable;
  const content = buildSlotZeroContent({ children, onTap, onPress: guardedTap, disabled, style, Pressed });

  // When `onTap` is set, the rest of `style` (padding, etc.) moves onto slot 0's own Pressed
  // wrapper instead of being applied twice here — but that leaves the native root with no width of
  // its own, relying on plain Yoga stretch from its parent. When `onTap` is unset, slot 0 is a
  // plain `<View>` with no style of its own (see `buildSlotZeroContent`), so the *full* style
  // belongs here instead, on the real Fabric/Yoga flex child.
  const outerStyle = onTap ? pickWidthStyle(style) : style;

  return (
    <ContextMenuView
      style={outerStyle}
      actions={actions.map((action, i) => ({
        id: String(i),
        label: action.label,
        sfSymbol: action.icon?.sfSymbol,
        destructive: !!action.destructive,
      }))}
      onAction={(e) => actions[Number(e.nativeEvent.id)]?.onPress()}
      onPreviewPress={onPreviewPress}
      onMenuWillDisplay={() => onMenuVisibilityChange(true)}
      onMenuDidHide={() => onMenuVisibilityChange(false)}
    >
      {content}
      {peek}
    </ContextMenuView>
  );
}

const peekStyles = StyleSheet.create({
  holder: { position: 'absolute', left: -9999, top: 0, gap: 8 },
});

function FallbackHoldContextMenu({
  children,
  actions,
  preview,
  glance,
  onPreviewPress,
  onTap,
  pressableComponent,
  disabled,
  style,
}: HoldContextMenuProps) {
  const { openHoldMenu } = useHoldMenu();
  const ref = useRef<View>(null);
  const config: HoldMenuConfig = { preview: preview ?? children, glance, actions, onPreviewPress };
  const Pressed = pressableComponent ?? Pressable;

  return (
    <Pressed
      ref={ref}
      style={style}
      disabled={disabled}
      onPress={onTap}
      onLongPress={() => {
        ref.current?.measureInWindow((x, y, width, height) => openHoldMenu({ x, y, width, height }, config));
      }}
    >
      {children}
    </Pressed>
  );
}
