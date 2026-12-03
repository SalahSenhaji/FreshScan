import 'package:flutter/material.dart';
import 'theme/app_colors.dart';
import 'pages/login_screen.dart';

// Starts the FreshScan app.
void main() {
  runApp(const FreshScanApp());
}

class FreshScanApp extends StatelessWidget {
  // Creates the main app widget.
  const FreshScanApp({super.key});

  // Sets up the app theme and first screen.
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