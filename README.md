# react-native-hold-context-menu

[![CI](https://github.com/v-superuser/react-native-hold-context-menu/actions/workflows/ci.yml/badge.svg)](https://github.com/v-superuser/react-native-hold-context-menu/actions/workflows/ci.yml)
[![npm version](https://img.shields.io/npm/v/react-native-hold-context-menu.svg)](https://www.npmjs.com/package/react-native-hold-context-menu)
[![npm downloads](https://img.shields.io/npm/dm/react-native-hold-context-menu.svg)](https://www.npmjs.com/package/react-native-hold-context-menu)
[![license: MIT](https://img.shields.io/npm/l/react-native-hold-context-menu.svg)](./LICENSE)
![platform: iOS native, cross-platform fallback](https://img.shields.io/badge/platform-iOS%20native%20%C2%B7%20cross--platform%20fallback-8B8FFF)

Long-press a row or card → a **real** iOS `UIContextMenuInteraction`, with a live custom preview
(not a snapshot) and a genuine `UIMenu`, tap-through preserved. Automatic JS fallback (blurred
overlay, same preview content, same actions) on Android, web, or an iOS binary that hasn't been
rebuilt with the native module yet — one component, routed for you.

```tsx
import { HoldContextMenu } from 'react-native-hold-context-menu';

<HoldContextMenu
  actions={[
    { label: 'Edit', icon: { sfSymbol: 'square.and.pencil', fallback: <EditIcon /> }, onPress: onEdit },
    { label: 'Delete', icon: { sfSymbol: 'trash', fallback: <TrashIcon /> }, destructive: true, onPress: onDelete },
  ]}
>
  <TodoRow todo={todo} />
</HoldContextMenu>;
```

## Why this exists

> The library comparison below reflects what was tested in September 2026 (Expo SDK 57, React
> Native 0.86). Those libraries keep moving — `react-native-ios-context-menu` 3.x now lists New
> Architecture support and `@expo/ui` has a `ContextMenu.Preview` — so check their current state
> if one of them fits your case better.

Long-press-to-peek with a real `UIMenu` is a standard iOS interaction
(`UIContextMenuInteraction`), but wiring it into a React Native app — especially one on the New
Architecture, and especially with a _custom_ preview (not just the interacted view itself lifted)
— turned out not to be solved by any existing library, for reasons specific to their own
implementations, not to the underlying API:

- **[`@expo/ui`](https://docs.expo.dev/versions/latest/sdk/ui/)'s SwiftUI `ContextMenu`** — its
  `Host` collapses to zero height when wrapped around a plain RN row, so there's nothing to attach
  the interaction's hit-target to.
- **[`@react-native-menu/menu`](https://github.com/react-native-menu/menu)** — its `MenuView` is a
  menu-_trigger_ control, not a transparent interaction layered onto an existing view. It claims
  all gestures on its wrapped child outright, so a wrapped row's own `onPress` never fires again —
  fine for a pure menu button, not for a row that's also tappable.
- **[`react-native-ios-context-menu`](https://github.com/dominicstop/react-native-ios-context-menu)**
  — the closest match API-wise (`previewConfig: CUSTOM` + `renderPreview`, genuinely the general
  case this package deliberately doesn't attempt), but its Swift dependency chain
  (`react-native-ios-utilities`) calls into `RCTRootContentView`, a legacy-bridge class that is
  **not compiled into a New-Architecture-only build at all** — confirmed via `nm -a` on the built
  binary, not a linker-config mistake to fix.

None of these failures are inherent to `UIContextMenuInteraction` itself. Apple's own docs
describe it as something you _add alongside_ a view's existing gesture recognizers — a plain tap
keeps working, only a genuine long-press invokes the menu. That's exactly the property missing
from `@react-native-menu/menu`, and the reason this package exists: about 150 lines of Swift
(`ios/ContextMenuNativeView.swift`) that attach the interaction directly, reparent a live
Fabric-mounted view into the interaction's own preview controller for the custom-preview case (no
snapshotting — sparkline data, animated values, etc. all survive a peek), and route through a JS
fallback automatically everywhere the native path isn't available.

## Install

```sh
npx expo install react-native-hold-context-menu
```

Also needs `expo-blur`, `expo-haptics`, `react-native-reanimated`, and
`react-native-safe-area-context` — install whichever of these your app doesn't already have.

### Linking a local checkout

A registry install needs nothing extra. If you link a checkout with `file:`/`npm link`, add its
directory to `watchFolders` and blocklist its nested `node_modules` in the app's `metro.config.js`
— otherwise Metro resolves this package's imports against that checkout's own dev install and the
app bundles a second copy of react/expo-modules-core, which crashes at startup
(`Cannot read property 'viewManagersMetadata' of null`).

```js
config.watchFolders = [...(config.watchFolders ?? []), PKG_DIR];
config.resolver.blockList = [new RegExp(`^${PKG_DIR}/node_modules/.*$`)];
config.resolver.nodeModulesPaths = [path.resolve(__dirname, 'node_modules')];
```

## Usage

### Plain action menu (default preview)

```tsx
<HoldContextMenu actions={actions} onTap={openDetail}>
  <TodoRow todo={todo} />
</HoldContextMenu>
```

### A lifted custom preview

```tsx
<HoldContextMenu actions={actions} preview={<CardPreview item={item} />} onTap={openDetail}>
  <Card item={item} />
</HoldContextMenu>
```

### A glance panel (square, stats + a chart)

```tsx
import { GlancePanel, HoldContextMenu } from 'react-native-hold-context-menu';

<HoldContextMenu
  actions={actions}
  glance={
    <GlancePanel
      header={<StreakBadge streak={streak} />}
      stats={[{ value: '12', label: 'day streak' }]}
      body={<Sparkline data={history} />}
      caption="Last 30 days"
    />
  }
  onTap={openDetail}
>
  <StreakCard streak={streak} />
</HoldContextMenu>;
```

### Root setup

Mount `HoldMenuProvider` once near the root — it renders the JS fallback overlay when needed:

```tsx
import { HoldMenuProvider } from 'react-native-hold-context-menu';

export default function App() {
  return (
    <HoldMenuProvider colors={{ surface: '#111', text: '#fff' }}>
      <RestOfTheApp />
    </HoldMenuProvider>
  );
}
```

`colors` is optional — omit it to use the built-in light/dark default (resolved from the system
color scheme). Pass any subset of `HoldMenuColors` to match your own design system.

See `example/` for a runnable app covering all three shapes above.

## API

### `<HoldContextMenu>`

| Prop                 | Type               | Description                                                                                         |
| -------------------- | ------------------ | --------------------------------------------------------------------------------------------------- |
| `children`           | `ReactNode`        | The wrapped row/card — the interaction's hit-target.                                                |
| `actions`            | `HoldMenuAction[]` | The menu's action list.                                                                             |
| `preview`            | `ReactNode?`       | A lifted copy of the item for the peek. Omit to lift `children` itself. Ignored if `glance` is set. |
| `glance`             | `ReactNode?`       | A square, ~screen-width peek (typically a `GlancePanel`) that replaces `preview`.                   |
| `onPreviewPress`     | `() => void`       | Native only — tapping/committing the peek preview.                                                  |
| `onTap`              | `() => void`       | Tap on `children`. Omit when `children` has no tap action of its own.                               |
| `pressableComponent` | `PressableLike?`   | Overrides the Pressable used to wrap `children` when `onTap` is set (e.g. for press-down scale).    |
| `disabled` / `style` | —                  | Standard.                                                                                           |

### `HoldMenuAction`

```ts
interface HoldMenuAction {
  label: string;
  icon?: { sfSymbol: string; fallback: ReactNode };
  destructive?: boolean;
  onPress: () => void;
}
```

`icon` is optional — bring your own SF Symbol name for the native menu and your own icon
component (any icon library) for the JS fallback. There's no built-in icon namespace to map
into or out of.

### `<HoldMenuProvider colors?>` / `useHoldMenu()`

Root provider for the JS fallback overlay. `colors?: Partial<HoldMenuColors>` overrides any
subset of the light/dark default palette.

### `<GlancePanel header stats body caption>`

The shared inner layout for a square glance peek — a header slot, a stat row, a body slot, and a
caption line. Bring your own header/body content.

## Known limitations

- **New Architecture (Fabric) only.** The custom-preview design reparents a live Fabric-mounted
  `UIView` into the interaction's temporary preview controller — there's no legacy-bridge path.
- **iOS 16.4+** for the native path (see `ios/ContextMenu.podspec`). Older iOS, Android, and web
  all get the JS fallback overlay — same preview content and actions, styled chrome instead of
  real UIKit.
- **Not stress-tested**: an RN commit landing _while_ a custom preview view is reparented into the
  interaction's temporary controller (i.e. a live update mid-long-press) could, in principle, have
  Fabric reassert that view's normal (offscreen) frame, visibly misplacing it inside the preview.
  Long-press windows are short, so the odds are low, but this hasn't been specifically exercised.
  See `ROADMAP.md`.
- **A completed long-press can also fire a wrapped `onTap` once**, for the same touch — Apple's
  docs describe `UIContextMenuInteraction` as coexisting _alongside_ a view's own touch handling,
  not replacing it. `HoldContextMenu` already suppresses this internally (native
  `onMenuWillDisplay`/`onMenuDidHide` events + a short trailing window) — nothing to do on the
  consumer side, just documented here so the mechanism isn't a mystery if you go looking at the
  source.

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md) — covers the local dev loop, the native-change checklist,
and the release process, plus a section written for AI coding agents specifically.

## License

MIT © [Vaibhav Bhasin](https://github.com/v-superuser)
