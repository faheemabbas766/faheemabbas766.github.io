import 'package:flutter/material.dart';

void main() => runApp(const MaterialApp(home: RebuildLab()));

/// Counters are diagnostic instrumentation, not application state management.
class BuildTrace {
  int parentBuilds = 0;
  int counterBuilds = 0;
  int footerBuilds = 0;
}

final trace = BuildTrace();

class RebuildLab extends StatefulWidget {
  const RebuildLab({super.key});
  @override
  State<RebuildLab> createState() => RebuildLabState();
}

class RebuildLabState extends State<RebuildLab> {
  int generation = 0;
  void rebuildParent() => setState(() {});
  void replaceKey() => setState(() => generation++);

  @override
  Widget build(BuildContext context) {
    trace.parentBuilds++;
    return Scaffold(
      appBar: AppBar(title: const Text('Rebuild lab')),
      body: Center(
        child: Column(
          key: const ValueKey('column'),
          mainAxisSize: MainAxisSize.min,
          children: [
            // Deliberately not const: a parent rebuild creates a new config.
            CounterTile(key: ValueKey('counter-$generation')),
            const FooterLabel(),
          ],
        ),
      ),
      persistentFooterButtons: [
        TextButton(onPressed: rebuildParent, child: const Text('Parent build')),
        TextButton(onPressed: replaceKey, child: const Text('Change key')),
      ],
    );
  }
}

class CounterTile extends StatefulWidget {
  const CounterTile({super.key});
  @override
  State<CounterTile> createState() => CounterTileState();
}

class CounterTileState extends State<CounterTile> {
  int count = 0;
  Color color = Colors.amber;
  double padding = 12;
  void increment() => setState(() => count++);
  void changeColor() => setState(() {
        color = color == Colors.amber ? Colors.cyan : Colors.amber;
      });
  void changePadding() => setState(() => padding = padding == 12 ? 24 : 12);

  @override
  Widget build(BuildContext context) {
    trace.counterBuilds++;
    return ColoredBox(
      key: const ValueKey('color'),
      color: color,
      child: Padding(
        key: const ValueKey('padding'),
        padding: EdgeInsets.all(padding),
        child: Text('$count', key: const ValueKey('count')),
      ),
    );
  }
}

class FooterLabel extends StatelessWidget {
  const FooterLabel({super.key});
  @override
  Widget build(BuildContext context) {
    trace.footerBuilds++;
    return const Text('A const sibling', key: ValueKey('footer'));
  }
}
