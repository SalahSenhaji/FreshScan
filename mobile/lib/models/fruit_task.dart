class FruitTask {
  final String id;
  final String product;
  final String location;
  final String condition;
  final String suggestedAction;
  final String priority;
  final String timeText;
  bool isDone;
  String note;

  FruitTask({
    required this.id,
    required this.product,
    required this.location,
    required this.condition,
    required this.suggestedAction,
    required this.priority,
    required this.timeText,
    this.isDone = false,
    this.note = '',
  });
}
