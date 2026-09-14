import * as Haptics from 'expo-haptics';
import { forwardRef, type ComponentRef } from 'react';
import { Pressable as RNPressable, type PressableProps } from 'react-native';

export function tapHaptic() {
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
}

/** Drop-in replacement for RN's `Pressable` — same props and ref, no visual change — plus a light
 * haptic tap on `onPressIn`. Used as the default `pressableComponent` for `HoldContextMenu`'s
 * `onTap` wrapper and for the fallback overlay's own long-press trigger. */
export const Pressable = forwardRef<ComponentRef<typeof RNPressable>, PressableProps>(function Pressable({ onPressIn, ...props }, ref) {
  return (
    <RNPressable
      ref={ref}
      onPressIn={(e) => {
        tapHaptic();
        onPressIn?.(e);
      }}
      {...props}
    />
  );
});
