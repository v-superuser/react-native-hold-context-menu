import ExpoModulesCore

/// One entry of the JS-side action list, shipped to native as a stable `id`/label/SF-Symbol
/// triple — JS closures can't cross the native boundary, so `onAction` reports the `id` back and
/// the JS wrapper (`HoldContextMenu.tsx`) looks up the matching `onPress` itself.
struct NativeContextMenuAction: Record {
  @Field var id: String = ""
  @Field var label: String = ""
  @Field var sfSymbol: String?
  @Field var destructive: Bool = false
}

/// A bare `UIContextMenuInteraction` on the mounted view (`ContextMenuNativeView`) with a real
/// `UIMenu` built from `actions`, plus an optional custom preview (see `ContextMenuNativeView`'s
/// slot-1 reparenting) — falls back to UIKit's default preview (lifting the interacted view
/// itself) when no custom preview content is mounted.
public class ContextMenuModule: Module {
  public func definition() -> ModuleDefinition {
    Name("ContextMenu")

    View(ContextMenuNativeView.self) {
      Events("onAction", "onPreviewPress", "onMenuWillDisplay", "onMenuDidHide")

      Prop("actions") { (view: ContextMenuNativeView, actions: [NativeContextMenuAction]) in
        view.actions = actions
      }
    }
  }
}
