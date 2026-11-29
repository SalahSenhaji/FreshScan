import 'package:flutter/material.dart';
import 'theme/app_colors.dart';
import 'pages/login_screen.dart';

void main() {
  runApp(const FreshScanApp());
}

class FreshScanApp extends StatelessWidget {
  const FreshScanApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'FreshScan',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        scaffoldBackgroundColor: AppColors.creamBackground,
        colorScheme: ColorScheme.fromSeed(seedColor: AppColors.forestGreen),
      ),
      home: const LoginScreen(),
    );
  }
}