import { Text, View } from 'react-native';

import { buildSlotZeroContent, pickChildLayoutStyle, pickWidthStyle } from './HoldContextMenu';
import { Pressable } from './Pressable';

/**
 * `NativeHoldContextMenu` itself can't be rendered under Jest — the native view is a compiled iOS
 * native component, so nothing that actually renders it runs under a JS test runner. These tests
 * cover the pure style-splitting helpers that back it instead — see each function's own doc
 * comment for the layout bug each one exists to prevent.
 */
describe('pickWidthStyle', () => {
  it('keeps a numeric width, drops everything else', () => {
    expect(pickWidthStyle({ width: 136, padding: 12, backgroundColor: 'red' })).toEqual({ width: 136 });
  });

  it('returns undefined when there is no numeric width', () => {
    expect(pickWidthStyle(undefined)).toBeUndefined();
    expect(pickWidthStyle({ padding: 12 })).toBeUndefined();
    expect(pickWidthStyle({ width: '50%' })).toBeUndefined();
  });

  it('flattens a style array before reading width, same as RN does for any style prop', () => {
    expect(pickWidthStyle([{ padding: 4 }, { width: 200 }])).toEqual({ width: 200 });
  });

  it('also keeps flex, so an onTap consumer sized by flex (not a numeric width) still sizes correctly', () => {
    expect(pickWidthStyle({ flex: 1, padding: 12, backgroundColor: 'red' })).toEqual({ flex: 1 });
  });

  it('keeps both width and flex when a style somehow sets both', () => {
    expect(pickWidthStyle({ width: 100, flex: 1 })).toEqual({ width: 100, flex: 1 });
  });
});

describe('pickChildLayoutStyle', () => {
  it('keeps alignItems/justifyContent/gap/flexDirection, drops box-model/paint properties', () => {
    expect(pickChildLayoutStyle({ alignItems: 'center', justifyContent: 'flex-end', gap: 4, flexDirection: 'row', padding: 12 })).toEqual({
      alignItems: 'center',
      justifyContent: 'flex-end',
      gap: 4,
      flexDirection: 'row',
    });
  });

  it('returns undefined when none of the child-layout properties are set', () => {
    expect(pickChildLayoutStyle(undefined)).toBeUndefined();
    expect(pickChildLayoutStyle({ padding: 12, backgroundColor: 'red' })).toBeUndefined();
  });

  it('flattens a style array first, same as pickWidthStyle', () => {
    expect(pickChildLayoutStyle([{ padding: 4 }, { alignItems: 'center' }])).toEqual({ alignItems: 'center' });
  });
});

describe('buildSlotZeroContent', () => {
  const multiNodeChildren = [<Text key="a">A</Text>, <Text key="b">B</Text>, <Text key="c">C</Text>];

  it('wraps multi-node children in exactly one native View when onTap is omitted', () => {
    const result = buildSlotZeroContent({ children: multiNodeChildren, onPress: () => {}, Pressed: Pressable });
    expect(Array.isArray(result)).toBe(false);
    expect(result.type).toBe(View);
    expect(result.props.collapsable).toBe(false);
  });

  it('carries only the child-layout subset of style on the no-onTap View, not the box-model/paint properties', () => {
    const result = buildSlotZeroContent({
      children: multiNodeChildren,
      onPress: () => {},
      style: { flex: 1, padding: 12, alignItems: 'center', gap: 4 },
      Pressed: Pressable,
    });
    // flex/padding belong on the outer native root (see NativeHoldContextMenu's own comment) —
    // applying them here too would double-paint. alignItems/gap are what this wrapper's own
    // children actually need, now that they're no longer direct children of the native root.
    expect(result.props.style).toEqual({ alignItems: 'center', gap: 4 });
  });

  it('still wraps in exactly one element (Pressed) when onTap is set', () => {
    const onPress = () => {};
    const result = buildSlotZeroContent({ children: multiNodeChildren, onTap: () => {}, onPress, Pressed: Pressable });
    expect(Array.isArray(result)).toBe(false);
    expect(result.type).toBe(Pressable);
    expect(result.props.onPress).toBe(onPress);
  });
});
