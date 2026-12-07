import 'dart:convert';

import 'package:http/http.dart' as http;

import '../models/fruit_task.dart';

class FreshScanApi {
  FreshScanApi({
    http.Client? client,
    this.baseUrl = const String.fromEnvironment(
      'FRESHSCAN_API_BASE',
      defaultValue: 'https://freshscanapi-fsdfbeg9ancka8ff.norwayeast-01.azurewebsites.net',
    ),
  }) : _client = client ?? http.Client();

  static final shared = FreshScanApi();
  static const _timeout = Duration(seconds: 15);

  final http.Client _client;
  final String baseUrl;

  // Build API URLs from the same base in every screen.
  Uri _uri(List<String> segments) {
    final base = Uri.parse(baseUrl.trim());
    if (!base.hasAuthority ||
        !['https', 'http'].contains(base.scheme) ||
        base.userInfo.isNotEmpty ||
        base.hasQuery ||
        base.hasFragment) {
      throw const FormatException('Invalid FreshScan API base URL');
    }
    return base.replace(
      pathSegments: [
        ...base.pathSegments.where((segment) => segment.isNotEmpty),
        'api',
        ...segments,
      ],
    );
  }

  // Sign in and return the employee name and session token.
  Future<({String employeeName, String accessToken})> login(
    int employeeId,
    String password,
  ) async {
    final response = await _client
        .post(
          _uri(['auth', 'login']),
          headers: {'Content-Type': 'application/json'},
          body: jsonEncode({'employee_id': employeeId, 'password': password}),
        )
        .timeout(_timeout);
    _requireOk(response);
    final data = jsonDecode(utf8.decode(response.bodyBytes));
    if (data is! Map<String, dynamic> ||
        data['access_token'] is! String ||
        data['user'] is! Map<String, dynamic>) {
      throw const FormatException('Invalid login response');
    }
    final user = data['user'] as Map<String, dynamic>;
    final name = user['full_name'];
    final token = data['access_token'] as String;
    if (name is! String || name.isEmpty || token.isEmpty) {
      throw const FormatException('Incomplete login response');
    }
    return (employeeName: name, accessToken: token);
  }

  // Follow the API pages so older pending tasks still appear.
  Future<List<FruitTask>> loadAlerts() async {
    const pageSize = 100;
    final tasks = <String, FruitTask>{};
    var offset = 0;

    while (true) {
      final uri = _uri([
        'alerts',
      ]).replace(queryParameters: {'limit': '$pageSize', 'offset': '$offset'});
      final response = await _client.get(uri).timeout(_timeout);
      _requireOk(response);
      final data = jsonDecode(utf8.decode(response.bodyBytes));
      if (data is! List<dynamic>) {
        throw const FormatException('Invalid alerts response');
      }

      final previousCount = tasks.length;
      for (final item in data) {
        if (item is! Map<String, dynamic>) {
          throw const FormatException('Invalid alert item');
        }
        final task = FruitTask.fromJson(item);
        tasks.putIfAbsent(task.id, () => task);
      }
      if (data.length < pageSize) return tasks.values.toList();
      if (tasks.length == previousCount) {
        throw const FormatException('Alert pagination did not advance');
      }
      offset += data.length;
    }
  }

  // Resolve an alert with the current employee's token.
  Future<void> resolveAlert(String alertId, String accessToken) async {
    final response = await _client
        .patch(
          _uri(['alerts', alertId, 'resolve']),
          headers: {'Authorization': 'Bearer $accessToken'},
        )
        .timeout(_timeout);
    _requireOk(response);
  }

  // Keep HTTP errors separate from network or response errors.
  void _requireOk(http.Response response) {
    if (response.statusCode != 200) {
      throw FreshScanHttpException(response.statusCode);
    }
  }
}

class FreshScanHttpException implements Exception {
  const FreshScanHttpException(this.statusCode);

  final int statusCode;
}
