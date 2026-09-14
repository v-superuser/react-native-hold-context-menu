# Roadmap

Open items, roughly in priority order. Not a promise of a timeline — this is a side project
extracted from an app that still uses it daily, maintained as time allows.

- [ ] **Stress-test the slot-1 reparenting race.** An RN commit landing _while_ a custom preview
      view is reparented into the interaction's temporary controller (i.e. a live update arriving
      mid-long-press) could, in principle, have Fabric reassert that view's normal offscreen frame,
      visibly misplacing it inside the preview. Not yet specifically exercised — needs a
      repeatable repro (e.g. a preview bound to a fast-ticking value) before it can be fixed or
      ruled out.
- [ ] **Confirm SF Symbol availability across the full iOS 16.4+ floor.** `ios/ContextMenuNativeView.swift`
      resolves `sfSymbol` via `UIImage(systemName:)`, which silently returns `nil` for a name that
      doesn't exist at the running iOS version — the menu item still renders, just without an
      icon. No consumer-facing validation exists for this yet; consider a dev-mode warning.
  - [ ] **Android**: no native equivalent explored. The JS fallback overlay is the permanent path
        there — a native option (likely a popup-menu-based long-press interaction, no real "peek"
        equivalent on Android) is an open question, not started.
- [ ] **Example app**: expand beyond the three basic demo rows (plain menu / preview / glance) —
      a dark-mode toggle, a `colors` override demo, and an Android/web screenshot for the README.
- [ ] **`onPreviewPress` parity on Android/web.** Currently native-only (the fallback overlay has
      no separate "commit the preview" gesture, since there's no OS-level preview to commit) —
      worth a fallback equivalent (e.g. tapping the lifted preview itself) if it turns out to
      matter in practice.
- [ ] **Multiple simultaneous glance panel shapes**: `GlancePanel` is deliberately one fixed
      layout (header/stats/body/caption) — revisit only if a second genuinely different shape
      shows up in real usage, not speculatively.

## Explicitly not planned

- A generic "any native menu shape" API (custom animations, submenus, non-square previews). This
  package solves the one shape (`hold → peek + `UIMenu``) well; a more general context-menu
  library is a different project.
- Legacy architecture (non-Fabric) support. The custom-preview design depends on reparenting a
  live Fabric-mounted view — there's no equivalent on the old bridge, and it's not coming back.
