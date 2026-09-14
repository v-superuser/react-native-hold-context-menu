import ExpoModulesCore
import UIKit

/// Wraps `UIContextMenuInteraction` directly on the mounted view — no legacy bridge, no SwiftUI.
/// `children` (slot 0, RN's normal Fabric-mounted content) is laid out as this view's subview tree
/// the same way any other `ExpoView` host is; the interaction is layered on top via
/// `addInteraction`, which per Apple's docs coexists with the view's own gesture/touch handling
/// rather than replacing it.
class ContextMenuNativeView: ExpoView, UIContextMenuInteractionDelegate {
  var actions: [NativeContextMenuAction] = []

  let onAction = EventDispatcher()
  let onPreviewPress = EventDispatcher()
  // UIContextMenuInteraction coexisting "alongside" the view's own touch handling (Apple's docs,
  // and what makes plain taps keep working) cuts both ways — it does NOT cancel the underlying RN
  // Fabric view's own touch tracking, so a genuine long-press can *also* complete as a normal tap
  // on whatever's wrapped inside, racing this interaction's own peek presentation for the window's
  // single presented-view-controller slot and corrupting touch handling app-wide when it loses
  // ("Attempt to present X ... which is already presenting Y"). These two events let the JS
  // wrapper (`HoldContextMenu.tsx`'s `useSuppressedTap`) suppress that one trailing spurious tap.
  // Firing onMenuWillDisplay from `willDisplayMenuFor` was tried first and lost the race on-device
  // — that callback only runs once the peek's own animation is already starting, too close to the
  // wrapped view's own spurious touch-up for JS-side arrival order to be reliable. Firing it from
  // `configurationForMenuAtLocation` instead (see below) lands far earlier in the gesture.
  let onMenuWillDisplay = EventDispatcher()
  let onMenuDidHide = EventDispatcher()

  // The live Fabric-mounted view currently reparented into a temporary preview controller, plus
  // the frame it had inside `self` before that happened, so `willEndFor` can put it back exactly
  // where it was — permanently mounted, RN never unmounts/remounts it. Known limitation: a mid-
  // press RN commit reasserting this view's offscreen frame while it's reparented elsewhere isn't
  // specifically ruled out — see the README's "Known limitations" section.
  private var reparentedPeekView: UIView?
  private var peekViewHomeFrame: CGRect?

  public required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    addInteraction(UIContextMenuInteraction(delegate: self))
  }

  // MARK: - UIContextMenuInteractionDelegate

  // This is the earliest point UIKit gives us: it's only called once the interaction's own
  // internal long-press gesture recognizer actually fires (Apple's docs tie it explicitly to
  // "a user tapping and holding"), never for a quick tap — so firing onMenuWillDisplay here
  // doesn't risk suppressing normal taps. It's also the commit point: once we return a non-nil
  // configuration the interaction *will* proceed to display, so willEndFor is guaranteed to
  // follow and clear suppression later.
  func contextMenuInteraction(
    _ interaction: UIContextMenuInteraction,
    configurationForMenuAtLocation location: CGPoint
  ) -> UIContextMenuConfiguration? {
    onMenuWillDisplay()

    // Slot 1, when present, is always the second Fabric-mounted child — see
    // `ContextMenuView.tsx`'s composition. No slot 1 → previewProvider returns nil → UIKit's own
    // default preview, which lifts this view itself.
    let peekView = subviews.count >= 2 ? subviews[1] : nil

    return UIContextMenuConfiguration(identifier: nil, previewProvider: { [weak self] in
      self?.makePreviewController(reparenting: peekView)
    }) { [weak self] _ in
      self?.buildMenu()
    }
  }

  func contextMenuInteraction(
    _ interaction: UIContextMenuInteraction,
    willPerformPreviewActionForMenuWith configuration: UIContextMenuConfiguration,
    animator: UIContextMenuInteractionCommitAnimating
  ) {
    onPreviewPress()
  }

  // Fires on every dismissal path (committed or just cancelled) — the one reliable place to
  // reparent slot 1 back home, whichever way the interaction ended.
  func contextMenuInteraction(
    _ interaction: UIContextMenuInteraction,
    willEndFor configuration: UIContextMenuConfiguration,
    animator: (any UIContextMenuInteractionAnimating)?
  ) {
    onMenuDidHide()

    guard let peekView = reparentedPeekView else { return }
    peekView.removeFromSuperview()
    insertSubview(peekView, at: min(1, subviews.count))
    if let homeFrame = peekViewHomeFrame {
      peekView.frame = homeFrame
    }
    reparentedPeekView = nil
    peekViewHomeFrame = nil
  }

  /// Builds the temporary controller UIKit shows as the peek, moving slot 1's real view into it
  /// rather than snapshotting — sparkline data, animated values, etc. all survive untouched.
  private func makePreviewController(reparenting peekView: UIView?) -> UIViewController? {
    guard let peekView, peekView.bounds.size != .zero else { return nil }

    peekViewHomeFrame = peekView.frame
    reparentedPeekView = peekView

    let controller = UIViewController()
    controller.view.backgroundColor = .clear
    controller.preferredContentSize = peekView.bounds.size

    peekView.removeFromSuperview()
    peekView.frame = CGRect(origin: .zero, size: peekView.bounds.size)
    controller.view.addSubview(peekView)

    return controller
  }

  private func buildMenu() -> UIMenu {
    let menuActions = actions.map { action -> UIAction in
      let image = action.sfSymbol.flatMap { UIImage(systemName: $0) }
      let attributes: UIMenuElement.Attributes = action.destructive ? [.destructive] : []
      let id = action.id
      return UIAction(title: action.label, image: image, attributes: attributes) { [weak self] _ in
        self?.onAction(["id": id])
      }
    }
    return UIMenu(children: menuActions)
  }
}
