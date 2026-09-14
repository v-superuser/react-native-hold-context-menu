# Contributing

Thanks for looking at this. Three sections below — pick the one that's you.

## For maintainers (local dev loop)

```sh
npm install
npm run typecheck   # tsc --noEmit
npm run lint
npm test
```

The native Swift (`ios/`) isn't Jest-testable — nothing that actually renders the native view runs
under a JS test runner (same reasoning as any compiled native module). Verify native changes
on-device via the example app:

```sh
cd example
npm install
npx expo prebuild --clean
npx expo run:ios --device
```

**Native-change checklist**, in order:

1. Make the Swift/native-view-props change.
2. Rebuild and run the example app on a real device — the simulator doesn't reproduce
   `UIContextMenuInteraction`'s touch-race behavior reliably.
3. Walk all three demo rows (plain menu, `preview`, `glance`) — long-press, tap-through, dismiss.
4. Only then bump `package.json`'s `version` and update `CHANGELOG.md`.

**Release process:**

1. Update `CHANGELOG.md` (move the relevant `[Unreleased]`/top section under the new version
   heading).
2. `npm version <patch|minor|major>` — bumps `package.json`, creates a commit + tag.
3. `git push && git push --tags`.
4. `.github/workflows/release.yml` publishes to npm and cuts a GitHub Release automatically on the
   tag push. Requires an `NPM_TOKEN` repo secret (Settings → Secrets and variables → Actions) —
   a one-time setup step, not something CI can configure itself.

## For Claude / AI coding agents

- **Bug fixes need a failing test first.** Write a test that reproduces the bug, confirm it fails,
  then fix, then confirm it passes. The one exception: a bug in the native Swift that a JS test
  double genuinely can't reproduce — in that case, say explicitly in your summary that the fix is
  verified on-device only, don't claim test coverage you don't have.
- **Never claim a native (`ios/`) change works without saying whether it's been run on a real
  device.** "Compiles clean" and "confirmed on-device" are different claims — don't blur them.
- **Keep `ROADMAP.md` and this file current.** If you land a non-obvious convention or close an
  open risk, update the relevant doc in the same change, not as a follow-up.
- **Don't add a new peer dependency without a strong reason.** This package's whole value
  proposition is a small, auditable surface — see the README's "Why this exists" section for the
  standard this was held to when picking `expo-blur`/`expo-haptics`/`react-native-reanimated`/
  `react-native-safe-area-context` as the only four.
- **The icon API is deliberately un-opinionated** (`icon: { sfSymbol, fallback }`, no bundled icon
  library) — don't reintroduce a hard dependency on Ionicons or any other icon set to "simplify"
  call sites.

## For everyone else

- **Bug reports**: use the bug report issue template — include your Expo SDK version, iOS version
  (or "Android"/"web"), and whether it reproduces in the `example/` app.
- **Feature requests**: use the feature request template. Check `ROADMAP.md` first — if it's
  already listed under "Explicitly not planned," open an issue anyway if you disagree, but say why
  the existing reasoning doesn't hold rather than re-proposing it from scratch.
- **Pull requests**: `npm run lint && npm run typecheck && npm test` clean before opening. CI runs
  the same three checks. A native change should mention whether/how it was verified on-device —
  reviewers can't run Xcode against a PR automatically.
- Code style is enforced by ESLint/Prettier (via `lint-staged` on commit) — don't hand-format
  around it.
