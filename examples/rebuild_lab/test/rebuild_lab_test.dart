import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:rebuild_lab/main.dart';

void main() {
  Future<void> mount(WidgetTester tester) async {
    trace.parentBuilds = trace.counterBuilds = trace.footerBuilds = 0;
    await tester.pumpWidget(const MaterialApp(home: RebuildLab()));
  }

  testWidgets('Local setState rebuilds the counter subtree, retaining identity',
      (tester) async {
    await mount(tester);
    final element = tester.element(find.byType(CounterTile));
    final widget = tester.widget(find.byType(CounterTile));
    final state = tester.state<CounterTileState>(find.byType(CounterTile));
    final render = tester.renderObject(find.byKey(const ValueKey('color')));
    final parentBuilds = trace.parentBuilds;
    final counterBuilds = trace.counterBuilds;
    final footerBuilds = trace.footerBuilds;
    state.increment();
    await tester.pump();
    expect(state.count, 1);
    expect(trace.parentBuilds, parentBuilds);
    expect(trace.counterBuilds, counterBuilds + 1);
    expect(trace.footerBuilds, footerBuilds);
    expect(tester.element(find.byType(CounterTile)), same(element));
    expect(tester.widget(find.byType(CounterTile)), same(widget));
    expect(
        tester.renderObject(find.byKey(const ValueKey('color'))), same(render));
  });

  testWidgets('Parent update rebuilds non-const child but skips const sibling',
      (tester) async {
    await mount(tester);
    final child = tester.state<CounterTileState>(find.byType(CounterTile));
    child.increment();
    await tester.pump();
    final widgetBeforeParent = tester.widget(find.byType(CounterTile));
    final parentBuilds = trace.parentBuilds;
    final counterBuilds = trace.counterBuilds;
    final footerBuilds = trace.footerBuilds;
    tester.state<RebuildLabState>(find.byType(RebuildLab)).rebuildParent();
    await tester.pump();
    expect(trace.parentBuilds, parentBuilds + 1);
    expect(trace.counterBuilds, counterBuilds + 1);
    expect(trace.footerBuilds, footerBuilds);
    expect(tester.state(find.byType(CounterTile)), same(child));
    expect(child.count, 1);
    expect(tester.widget(find.byType(CounterTile)),
        isNot(same(widgetBeforeParent)));
  });

  testWidgets(
      'Color updates the retained render configuration and preserves geometry',
      (tester) async {
    await mount(tester);
    final state = tester.state<CounterTileState>(find.byType(CounterTile));
    final render = tester.renderObject(find.byKey(const ValueKey('color')));
    final size = (render as RenderBox).size;
    state.changeColor();
    await tester.pump();
    expect(
        tester.renderObject(find.byKey(const ValueKey('color'))), same(render));
    expect(render.size, size);
    expect(
        (tester.widget<ColoredBox>(find.byKey(const ValueKey('color')))).color,
        Colors.cyan);
  });

  testWidgets('Padding updates retained geometry', (tester) async {
    await mount(tester);
    final render = tester
        .renderObject<RenderPadding>(find.byKey(const ValueKey('padding')));
    final before = render.size;
    tester.state<CounterTileState>(find.byType(CounterTile)).changePadding();
    await tester.pump();
    expect(tester.renderObject(find.byKey(const ValueKey('padding'))),
        same(render));
    expect(render.size.width, greaterThan(before.width));
    expect(render.size.height, greaterThan(before.height));
  });

  testWidgets('Changing ValueKey replaces state and render subtree',
      (tester) async {
    await mount(tester);
    final oldState = tester.state<CounterTileState>(find.byType(CounterTile));
    final oldElement = tester.element(find.byType(CounterTile));
    final oldRender = tester.renderObject(find.byKey(const ValueKey('color')));
    oldState.increment();
    await tester.pump();
    tester.state<RebuildLabState>(find.byType(RebuildLab)).replaceKey();
    await tester.pump();
    final next = tester.state<CounterTileState>(find.byType(CounterTile));
    expect(next, isNot(same(oldState)));
    expect(next.count, 0);
    expect(oldState.mounted, false);
    expect(tester.element(find.byType(CounterTile)), isNot(same(oldElement)));
    expect(tester.renderObject(find.byKey(const ValueKey('color'))),
        isNot(same(oldRender)));
  });
}
