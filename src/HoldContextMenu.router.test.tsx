import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { HoldContextMenu } from './HoldContextMenu';
import { HoldMenuProvider } from './HoldMenuProvider';

/**
 * `HoldContextMenu` picks its implementation once, at module load, by trying to `require` the
 * native view and catching the throw when it's unavailable (see `HoldContextMenu.tsx`'s
 * `loadNativeContextMenu`). The native module genuinely isn't registered under Jest (nothing
 * mocks `./ContextMenuView` in this file), so this exercises exactly the branch a real
 * Android/web/unbuilt-iOS-binary run takes — no native chrome renders, just the plain wrapped
 * content. See `HoldContextMenu.native.test.tsx` for the other branch.
 */
describe('HoldContextMenu router (native module unavailable)', () => {
  it('renders the wrapped children via the JS fallback path, not the native view', () => {
    render(
      <HoldMenuProvider>
        <HoldContextMenu actions={[{ label: 'Edit', onPress: jest.fn() }]}>
          <Text>Row</Text>
        </HoldContextMenu>
      </HoldMenuProvider>,
    );

    expect(screen.getByText('Row')).toBeTruthy();
    expect(screen.queryByTestId('native-context-menu')).toBeNull();
  });
});
