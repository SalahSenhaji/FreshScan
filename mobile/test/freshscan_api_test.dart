import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:freshscan_app/services/freshscan_api.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';

void main() {
  test(
    'login, alerts and resolution all use the same configured API',
    () async {
      final requests = <http.Request>[];
      final client = MockClient((request) async {
        requests.add(request);
        final reply = switch (request.url.path) {
          '/api/auth/login' => {
            'access_token': 'fixture-token',
            'user': {'full_name': 'Fixture Employee'},
          },
          '/api/alerts' => [
            {
              'alert_id': 7,
              'product_name': 'Bananas',
              'zone_code': 'A1',
              'classification': 'Bad',
              'status': 'Pending',
              'created_at': '2026-12-01T10:30:00Z',
            },
          ],
          '/api/alerts/7/resolve' => {'message': 'Resolved'},
          _ => throw StateError('Unexpected URL'),
        };
        return http.Response.bytes(utf8.encode(jsonEncode(reply)), 200);
      });
      addTearDown(client.close);

      final api = FreshScanApi(
        client: client,
        baseUrl: 'http://127.0.0.1:8766/',
      );
      final session = await api.login(9001, 'fixture-password');
      final alerts = await api.loadAlerts();
      await api.resolveAlert(alerts.single.id, session.accessToken);

      expect(session.employeeName, 'Fixture Employee');
      expect(alerts.single.suggestedAction, 'Remove');
      expect(alerts.single.isDone, false);
      expect(requests.map((request) => request.method), [
        'POST',
        'GET',
        'PATCH',
      ]);
      expect(requests.map((request) => request.url.toString()), [
        'http://127.0.0.1:8766/api/auth/login',
        'http://127.0.0.1:8766/api/alerts?limit=100&offset=0',
        'http://127.0.0.1:8766/api/alerts/7/resolve',
      ]);
      expect(jsonDecode(requests.first.body), {
        'employee_id': 9001,
        'password': 'fixture-password',
      });
      expect(requests.last.headers['authorization'], 'Bearer fixture-token');
    },
  );

  test(
    'loads another page and interprets naive and offset timestamps',
    () async {
      final offsets = <String?>[];
      final client = MockClient((request) async {
        final offset = request.url.queryParameters['offset'];
        offsets.add(offset);
        final count = offset == '0' ? 100 : 1;
        final rows = List.generate(count, (i) {
          return {
            'alert_id': (offset == '0' ? 1 : 101) + i,
            'product_name': 'Bananas',
            'zone_code': 'A1',
            'classification': 'Bad',
            'status': offset == '0' ? 'Resolved' : 'Pending',
            'created_at': offset == '0'
                ? '2026-12-01T10:30:00'
                : '2026-12-01T11:30:00+01:00',
          };
        });
        return http.Response.bytes(utf8.encode(jsonEncode(rows)), 200);
      });
      addTearDown(client.close);

      final tasks = await FreshScanApi(client: client).loadAlerts();
      expect(offsets, ['0', '100']);
      expect(tasks, hasLength(101));
      expect(tasks.where((task) => !task.isDone).single.id, '101');
      for (final task in [tasks.first, tasks.last]) {
        expect(task.createdAt.toUtc(), DateTime.utc(2026, 12, 1, 10, 30));
      }
    },
  );

  test('an empty successful alert response is not a request error', () async {
    final client = MockClient((request) async => http.Response('[]', 200));
    addTearDown(client.close);

    expect(await FreshScanApi(client: client).loadAlerts(), isEmpty);
  });

  test('a failed alert request is not treated as an empty list', () async {
    final client = MockClient((request) async => http.Response('[]', 503));
    addTearDown(client.close);

    await expectLater(
      FreshScanApi(client: client).loadAlerts(),
      throwsA(
        isA<FreshScanHttpException>().having(
          (e) => e.statusCode,
          'status',
          503,
        ),
      ),
    );
  });
}
