import 'package:flutter/material.dart';
import '../theme/app_colors.dart';

class NotificationsScreen extends StatelessWidget {
  final String employeeName;

  const NotificationsScreen({super.key, required this.employeeName});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.creamBackground,
      body: Center(
        child: Text(
          'Welcome, $employeeName!\nNotifications screen coming next.',
          textAlign: TextAlign.center,
        ),
      ),
    );
  }
}