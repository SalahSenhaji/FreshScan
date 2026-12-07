import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

import '../services/freshscan_api.dart';

import '../theme/app_colors.dart';
import '../models/fruit_task.dart';

class TaskDetailsScreen extends StatelessWidget {
  final FruitTask task;
  final String accessToken;

  const TaskDetailsScreen({
    super.key,
    required this.task,
    required this.accessToken,
  });

  // Reusable row widget to display each alert detail with an icon
  Widget buildInfoRow(IconData icon, String label, String value) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 16),
      child: Row(
        children: [
          Icon(icon, color: AppColors.forestGreen, size: 24),
          const SizedBox(width: 16),
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                label,
                style: const TextStyle(
                  fontSize: 13,
                  color: AppColors.textMuted,
                ),
              ),
              const SizedBox(height: 3),
              Text(
                value,
                style: const TextStyle(
                  fontSize: 18,
                  fontWeight: FontWeight.bold,
                  color: AppColors.textDark,
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  // Resolve the alert and return to the refreshed task list.
  Future<void> resolveTask(BuildContext context) async {
    try {
      await FreshScanApi.shared.resolveAlert(task.id, accessToken);
      if (!context.mounted) return;
      Navigator.pop(context, true);
    } on FreshScanHttpException catch (error) {
      if (!context.mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            error.statusCode == 401
                ? 'Your session expired. Log in again to resolve alerts.'
                : 'Could not resolve alert (${error.statusCode}).',
          ),
        ),
      );
    } catch (_) {
      if (!context.mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Could not connect to the server.')),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    bool isHigh = task.priority == 'High';

    return Scaffold(
      backgroundColor: AppColors.creamBackground,
      body: Column(
        children: [
          // Top header bar with back navigation button
          Container(
            width: double.infinity,
            padding: const EdgeInsets.only(
              top: 50,
              left: 20,
              right: 20,
              bottom: 18,
            ),
            decoration: const BoxDecoration(
              color: AppColors.awningLightGreen,
              borderRadius: BorderRadius.only(
                bottomLeft: Radius.circular(28),
                bottomRight: Radius.circular(28),
              ),
            ),
            child: Row(
              children: [
                GestureDetector(
                  onTap: () => Navigator.pop(context),
                  child: Container(
                    padding: const EdgeInsets.all(8),
                    decoration: const BoxDecoration(
                      color: Colors.white,
                      shape: BoxShape.circle,
                    ),
                    child: const Icon(
                      Icons.chevron_left,
                      color: AppColors.forestGreen,
                      size: 24,
                    ),
                  ),
                ),
                Expanded(
                  child: Center(
                    child: Text(
                      'Task details',
                      style: GoogleFonts.merriweather(
                        fontSize: 22,
                        fontWeight: FontWeight.bold,
                        color: AppColors.forestGreen,
                      ),
                    ),
                  ),
                ),
                const SizedBox(width: 40),
              ],
            ),
          ),
          Expanded(
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 26, vertical: 20),
              child: Column(
                children: [
                  buildInfoRow(Icons.eco_outlined, 'Product', task.product),
                  const Divider(color: Color(0xFFDCD2BE)),
                  buildInfoRow(
                    Icons.location_on_outlined,
                    'Location',
                    task.location,
                  ),
                  const Divider(color: Color(0xFFDCD2BE)),
                  buildInfoRow(
                    Icons.warning_amber_rounded,
                    'Detected condition',
                    task.condition,
                  ),
                  const Divider(color: Color(0xFFDCD2BE)),
                  buildInfoRow(
                    isHigh ? Icons.delete_outline : Icons.local_offer_outlined,
                    'Suggested action',
                    task.suggestedAction,
                  ),
                  const Spacer(),
                  // Reminder that employees always verify fruit quality before taking action
                  const Text(
                    'Visual check only — employee verifies before action.',
                    style: TextStyle(fontSize: 12, color: AppColors.textMuted),
                  ),
                  const SizedBox(height: 14),

                  // Only show the button for pending alerts
                  if (!task.isDone)
                    SizedBox(
                      width: double.infinity,
                      height: 54,
                      child: ElevatedButton.icon(
                        onPressed: () => resolveTask(context),
                        icon: const Icon(Icons.check),
                        label: const Text(
                          'Mark as done',
                          style: TextStyle(
                            fontSize: 17,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                        style: ElevatedButton.styleFrom(
                          backgroundColor: AppColors.forestGreen,
                          foregroundColor: Colors.white,
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(14),
                          ),
                        ),
                      ),
                    ),
                  const SizedBox(height: 16),
                ],
              ),
            ),
          ),
          Container(
            width: double.infinity,
            height: 40,
            decoration: const BoxDecoration(
              color: AppColors.bottomWaveRed,
              borderRadius: BorderRadius.only(
                topLeft: Radius.circular(28),
                topRight: Radius.circular(28),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
