# react-native-hold-context-menu — agent orientation

Read before touching code. This is a small, standalone Expo module + JS package — not part of a
larger app — extracted from [TotalHealth](https://github.com/v-superuser/totalhealth), where it's
still used daily. See the README's "Why this exists" section for the design rationale (three
third-party context-menu libraries evaluated and ruled out, and why).

## Stack

Expo Modules API (Swift, `ios/`) + a thin TS wrapper (`src/`) that routes between the native view
and a hand-rolled JS fallback overlay. Peer deps: `expo`, `react`, `react-native`, `expo-blur`,
`expo-haptics`, `react-native-reanimated`, `react-native-safe-area-context`. New Architecture
(Fabric) only — see README's "Known limitations".

## Layout

```
src/            TS: the router (HoldContextMenu.tsx), the native view wrapper (ContextMenuView.tsx),
                the JS fallback (HoldMenuOverlay.tsx, HoldMenuProvider.tsx), GlancePanel, theme
ios/            Swift: ContextMenuModule.swift (module def), ContextMenuNativeView.swift (the
                UIContextMenuInteraction + slot-1 reparenting logic), ContextMenu.podspec
example/        A runnable Expo app — the on-device test loop, see CONTRIBUTING.md
```

## Conventions

- **Bug fixes need a failing test first**, same as any Total-family project. If the bug is native
  Swift a JS test double can't reproduce, verify the fix's _mechanism_ on-device instead and say
  so explicitly — don't claim coverage that doesn't exist.
- **Native Swift is not Jest-testable.** Nothing that actually renders `ContextMenuView` runs
  under a JS test runner — see `src/HoldContextMenu.native.test.tsx`'s own comment for how the
  router's native-vs-fallback branch is tested instead (mocking `./ContextMenuView`'s module,
  never the real native view).
- **Run checks before claiming done**: `npm run typecheck`, `npm run lint`, `npm test` — all
  should be clean. For a native change, also say explicitly whether it's been run on a real
  device via `example/` (see CONTRIBUTING.md's native-change checklist) — don't imply on-device
  confirmation you don't have.
- **This package is intentionally small.** Don't add a peer dependency, an icon library, or a
  generalized "any preview shape" API without a concrete need driving it — see CONTRIBUTING.md's
  agent section and ROADMAP.md's "Explicitly not planned".
- **Keep ROADMAP.md, CHANGELOG.md, and this file current** as you work — a fresh session should be
  able to pick up from these without re-deriving context from git history.
- **Never commit an npm publish token, or reference one directly** — `NPM_TOKEN` lives only as a
  GitHub Actions repo secret (`.github/workflows/release.yml`), set manually by the maintainer.
