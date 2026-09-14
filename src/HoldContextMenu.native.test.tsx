import { render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { Text } from 'react-native';

// Must be hoisted above the `HoldContextMenu` import below — Jest hoists jest.mock calls to the
// top of the file automatically, but the module-load-time `loadNativeContextMenu()` inside
// `HoldContextMenu.tsx` also needs this to already be in place the moment that module is first
// required, which import ordering guarantees here (unlike a same-file `jest.doMock` + `require`
// dance, which reset the whole module registry — including React itself — and broke hook
// dispatch; see git history for why this file is separate from `HoldContextMenu.router.test.tsx`).
// The factory can't close over an out-of-scope `View` import (Jest's mock-hoisting guard), so it
// requires 'react-native' itself instead.
jest.mock('./ContextMenuView', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- factory can't close over an import, see comment above
  const { View } = require('react-native');
  return {
    ContextMenuView: ({ children, testID }: { children?: ReactNode; testID?: string }) => (
      <View testID={testID ?? 'native-context-menu'}>{children}</View>
    ),
  };
});

import { HoldContextMenu } from './HoldContextMenu';

describe('HoldContextMenu router (native module available)', () => {
  it('renders the native view when the native module loads successfully', () => {
    render(
      <HoldContextMenu actions={[{ label: 'Edit', onPress: jest.fn() }]} onTap={jest.fn()}>
        <Text>Row</Text>
      </HoldContextMenu>,
    );

    expect(screen.getByText('Row')).toBeTruthy();
    expect(screen.getByTestId('native-context-menu')).toBeTruthy();
  });
});
