// Data model representing a single shelf alert task for store employees
class FruitTask {
  final String id;
  final String product;
  final String location;
  final String condition;
  final String suggestedAction;
  final String priority;
  final String timeText;
  final DateTime createdAt;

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
    required this.createdAt,
    this.isDone = false,
    this.note = '',
  });

  // Convert an API alert into a FruitTask
  factory FruitTask.fromJson(Map<String, dynamic> json) {
    final classification = json['classification'] as String;
    final isBad = classification == 'Bad';

    final timestamp = json['created_at'] as String;
    // Azure can send a UTC timestamp without a time zone suffix.
    final hasOffset = RegExp(r'(?:[zZ]|[+-]\d{2}(?::?\d{2})?)$')
        .hasMatch(timestamp);
    final createdAt = DateTime.parse(hasOffset ? timestamp : '${timestamp}Z')
        .toLocal();

    final timeText =
        '${createdAt.hour.toString().padLeft(2, '0')}:'
        '${createdAt.minute.toString().padLeft(2, '0')}';

    return FruitTask(
      id: json['alert_id'].toString(),
      product: json['product_name'] as String,
      location: 'Zone ${json['zone_code']}',
      condition: classification,
      suggestedAction: isBad
          ? 'Remove'
          : classification == 'Medium'
          ? 'Move to discount'
          : 'Review',
      priority: isBad ? 'High' : 'Medium',
      timeText: timeText,
      createdAt: createdAt,
      isDone: json['status'] == 'Resolved',
    );
  }
}
