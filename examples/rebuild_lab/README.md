# Flutter rebuild lab

An isolated, new AI-assisted portfolio engineering study created for Faheem Abbas in October 2026. This is not client code or a claim about historic production work.

Run with your installed Flutter SDK:

```sh
flutter pub get
flutter test --reporter expanded
flutter create --platforms=web .
flutter run -d chrome
```

The main portfolio is an HTML educational model, not a live Flutter engine profiler. Its IDs, animation durations and selected tree nodes are illustrative. The Flutter sample and tests here reproduce the behavioural distinctions.

Five widget tests cover:

- Local CounterTile setState builds its subtree, leaving the parent and const sibling untouched; Element and RenderObject identities survive.
- A parent rebuild creates a new non-const CounterTile configuration, rebuilding that child while preserving State/count and skipping the identical const sibling.
- Color updates retain render identity and geometry.
- Padding updates retain the RenderPadding and change geometry.
- A changed ValueKey replaces the child Element, State and render subtree and resets count.

A build is not automatically a layout or a repaint. The color setter requests paint; padding requests layout. Actual propagation, paragraph layout and repaint work depend on constraints and rendering boundaries. These tests verify concrete builds/identity/geometry, not GPU timings or every render-pipeline call.

The diagram includes RichText’s MultiChildRenderObjectElement and RenderParagraph and explicitly marks component widgets as having no separate RenderObject. Other framework plumbing and the footer’s internal nodes are abbreviated.

Reference: [Inside Flutter](https://docs.flutter.dev/resources/inside-flutter), [setState](https://api.flutter.dev/flutter/widgets/State/setState.html), [Widget.canUpdate](https://api.flutter.dev/flutter/widgets/Widget/canUpdate.html), [Element.updateChild](https://api.flutter.dev/flutter/widgets/Element/updateChild.html).

Verified locally on 21 October 2026 with Flutter 3.47.4 / Dart 3.13.3: **5 widget tests passed**; `flutter analyze` reported **No issues found**. Browser frame timings are not measured engine timings.
