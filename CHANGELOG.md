# Changelog

All notable changes to this project are documented here. Format loosely follows
[Keep a Changelog](https://keepachangelog.com/en/1.0.0/).

## [0.1.0] — Unreleased

Initial extraction from the [TotalHealth](https://github.com/v-superuser/totalhealth) app, where
this module was built and proven on-device over several iterations before being promoted here.

### Added

- `HoldContextMenu` — the router component. Native `UIContextMenuInteraction` on iOS
  (`modules/context-menu`'s Swift, see `ios/`), automatic JS fallback overlay everywhere else.
- Native support for both the default UIKit lift preview (no custom content) and a custom
  `preview`/`glance` peek via reparenting a live Fabric-mounted view into the interaction's
  temporary preview controller — no snapshotting.
- Touch-race suppression (`onMenuWillDisplay`/`onMenuDidHide` events +
  `configurationForMenuAtLocation`-timed firing) so a completed long-press doesn't also fire a
  wrapped `onTap` a second time.
- `HoldMenuProvider`/`useHoldMenu` — the JS fallback overlay's provider, with an optional `colors`
  prop to override the built-in light/dark default palette.
- `GlancePanel` — the shared square glance-peek layout (header/stats/body/caption).
- A generic `icon: { sfSymbol, fallback }` action-icon shape, replacing the Ionicons-specific
  lookup table the in-app version used — no icon-library dependency.

### Changed from the in-app version

- Dropped the closed Ionicons→SF-Symbol lookup table (`iconMap.ts`) in favor of callers supplying
  both icons directly — removes the package's only icon-library dependency and the "throw on
  unmapped icon" runtime footgun.
- `GlancePanel` now ships as part of the package (it had no app-specific chrome to begin with).
- Theming is now self-contained (`theme.ts`) instead of depending on an app's own design-system
  tokens — a built-in light/dark default, overridable via `HoldMenuProvider`'s `colors` prop.
