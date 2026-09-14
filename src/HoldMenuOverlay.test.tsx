import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { HoldMenuOverlay } from './HoldMenuOverlay';

const origin = { x: 20, y: 100, width: 160, height: 50 };
const METRICS = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };

function renderOverlay(overrides: Partial<Parameters<typeof HoldMenuOverlay>[0]> = {}) {
  const onDismiss = jest.fn();
  const onDismissed = jest.fn();
  render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <HoldMenuOverlay
        origin={origin}
        dismissing={false}
        onDismiss={onDismiss}
        onDismissed={onDismissed}
        config={{
          preview: <Text>Held item</Text>,
          actions: [
            { label: 'Edit', onPress: jest.fn() },
            { label: 'Delete', destructive: true, onPress: jest.fn() },
          ],
          ...overrides.config,
        }}
        {...overrides}
      />
    </SafeAreaProvider>,
  );
  return { onDismiss, onDismissed };
}

describe('HoldMenuOverlay', () => {
  it('renders the preview and every action label', () => {
    renderOverlay();
    expect(screen.getByText('Held item')).toBeTruthy();
    expect(screen.getByText('Edit')).toBeTruthy();
    expect(screen.getByText('Delete')).toBeTruthy();
  });

  it('runs an action and starts the dismiss', () => {
    const onPress = jest.fn();
    const { onDismiss } = renderOverlay({
      config: {
        preview: <Text>Held item</Text>,
        actions: [{ label: 'Edit', onPress }],
      },
    });
    fireEvent.press(screen.getByText('Edit'));
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('renders a glance panel instead of the preview when config.glance is set', () => {
    renderOverlay({ config: { glance: <Text>Glance body</Text>, actions: [{ label: 'Edit', onPress: jest.fn() }] } });
    expect(screen.getByText('Glance body')).toBeTruthy();
    expect(screen.queryByText('Held item')).toBeNull();
  });
});
