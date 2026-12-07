import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';
import 'package:google_fonts/google_fonts.dart';

import '../services/freshscan_api.dart';
import '../theme/app_colors.dart';
import '../models/fruit_task.dart';
import 'login_screen.dart';
import 'task_details_screen.dart';

class HomeScreen extends StatefulWidget {
  final String employeeName;
  final String accessToken;

  const HomeScreen({
    super.key,
    required this.employeeName,
    required this.accessToken,
  });

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  // Navigation, filter, and notification toggle state
  int currentTabIndex = 0;
  String historyFilter = 'Today';
  bool notificationsEnabled = true;

  List<FruitTask> allTasks = [];
  bool hasLoadedTasks = false;
  bool hasTaskLoadError = false;
  int latestTaskRequest = 0;
  late final Future<bool> notificationsReady;

  bool get supportsPhoneNotifications =>
      !kIsWeb &&
      (defaultTargetPlatform == TargetPlatform.android ||
          defaultTargetPlatform == TargetPlatform.iOS);
  // Track which alerts already triggered a phone notification
  final Set<String> notifiedTaskIds = {};
  final FlutterLocalNotificationsPlugin notificationsPlugin =
      FlutterLocalNotificationsPlugin();
  Timer? refreshTimer;

  @override
  void initState() {
    super.initState();
    // Set up local phone notifications and refresh alerts every 15 seconds
    notificationsReady = initNotifications();
    loadTasks();
    refreshTimer = Timer.periodic(
      const Duration(seconds: 15),
      (_) => loadTasks(silentError: true),
    );
  }

  @override
  void dispose() {
    // Stop the periodic refresh timer when leaving the screen
    refreshTimer?.cancel();
    super.dispose();
  }

  // Initialize local notification plugin and ask for phone permission
  Future<bool> initNotifications() async {
    if (!supportsPhoneNotifications) return false;

    const androidSettings = AndroidInitializationSettings(
      '@mipmap/ic_launcher',
    );
    const iosSettings = DarwinInitializationSettings(
      requestAlertPermission: true,
      requestBadgePermission: true,
      requestSoundPermission: true,
    );
    const settings = InitializationSettings(
      android: androidSettings,
      iOS: iosSettings,
    );

    try {
      await notificationsPlugin.initialize(settings: settings);
      await notificationsPlugin
          .resolvePlatformSpecificImplementation<
            AndroidFlutterLocalNotificationsPlugin
          >()
          ?.requestNotificationsPermission();
      return true;
    } catch (_) {
      return false;
    }
  }

  // Show a real local notification on the phone for a new shelf alert
  Future<void> sendPhoneNotification(FruitTask task) async {
    if (!notificationsEnabled || !await notificationsReady || !mounted) return;

    const androidDetails = AndroidNotificationDetails(
      'freshscan_alerts',
      'FreshScan Shelf Alerts',
      channelDescription: 'Notifications for fruit freshness shelf alerts',
      importance: Importance.max,
      priority: Priority.high,
    );
    const details = NotificationDetails(
      android: androidDetails,
      iOS: DarwinNotificationDetails(),
    );

    final int notifId = int.tryParse(task.id) ?? task.id.hashCode;

    await notificationsPlugin.show(
      id: notifId,
      title: 'FreshScan: ${task.suggestedAction}',
      body: '${task.location} · ${task.product} (${task.condition})',
      notificationDetails: details,
    );
  }

  // Turn phone notifications on or off and cancel active alerts when muted
  void toggleNotifications() {
    setState(() {
      notificationsEnabled = !notificationsEnabled;
    });

    if (!notificationsEnabled) {
      unawaited(cancelPhoneNotifications());
    }

    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          notificationsEnabled
              ? 'Notifications turned ON'
              : 'Notifications turned OFF',
        ),
        duration: const Duration(seconds: 2),
      ),
    );
  }

  // Clear phone notifications only on a supported platform.
  Future<void> cancelPhoneNotifications() async {
    if (!await notificationsReady) return;
    try {
      await notificationsPlugin.cancelAll();
    } catch (_) {
      debugPrint('Could not clear phone notifications.');
    }
  }

  // Refresh tasks without letting an older response replace a newer one.
  Future<void> loadTasks({bool silentError = false}) async {
    final request = ++latestTaskRequest;
    late final List<FruitTask> loadedTasks;
    try {
      loadedTasks = await FreshScanApi.shared.loadAlerts();
    } catch (_) {
      if (!mounted || request != latestTaskRequest) return;
      setState(() => hasTaskLoadError = true);
      if (!silentError && hasLoadedTasks) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Could not refresh alerts.')),
        );
      }
      return;
    }

    if (!mounted || request != latestTaskRequest) return;
    setState(() {
      allTasks = loadedTasks;
      hasLoadedTasks = true;
      hasTaskLoadError = false;
    });

    if (supportsPhoneNotifications) {
      for (final task in loadedTasks) {
        if (!task.isDone && notifiedTaskIds.add(task.id)) {
          try {
            await sendPhoneNotification(task);
          } catch (_) {
            debugPrint('Could not show a phone notification.');
          }
        }
      }
    }
  }

  // Open task details screen and refresh the list if the task was resolved
  Future<void> openTaskDetails(FruitTask task) async {
    final result = await Navigator.push(
      context,
      MaterialPageRoute(
        builder: (context) => TaskDetailsScreen(
          task: task,
          accessToken: widget.accessToken,
        ),
      ),
    );

    if (!mounted) return;

    if (result == true) {
      await loadTasks();
    }
  }

  // Confirm logout before returning to the login screen
  void showLogoutMenu() {
    showDialog(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Log out?'),
        content: Text('Signed in as ${widget.employeeName}.'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: const Text('Cancel'),
          ),
          TextButton(
            onPressed: () {
              Navigator.pop(context);
              Navigator.pushReplacement(
                context,
                MaterialPageRoute(builder: (context) => const LoginScreen()),
              );
            },
            child: const Text(
              'Log out',
              style: TextStyle(color: AppColors.rottenRed),
            ),
          ),
        ],
      ),
    );
  }

  // Show a retry message instead of a misleading zero when alerts fail.
  Widget buildAlertLoadState() {
    if (hasTaskLoadError) {
      return Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Text('Could not load alerts from the server.'),
            TextButton(
              onPressed: () => loadTasks(),
              child: const Text('Retry'),
            ),
          ],
        ),
      );
    }
    return const Center(child: CircularProgressIndicator());
  }

  // Main page tab showing pending shelf alerts and notification toggle
  Widget buildMainPageTab() {
    List<FruitTask> activeTasks =
        allTasks.where((task) => !task.isDone).toList();

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Container(
          width: double.infinity,
          padding: const EdgeInsets.only(
            top: 52,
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
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              GestureDetector(
                onTap: showLogoutMenu,
                child: Text(
                  'FreshScan',
                  style: GoogleFonts.kaushanScript(
                    fontSize: 30,
                    color: AppColors.forestGreen,
                    fontWeight: FontWeight.bold,
                  ),
                ),
              ),
              // Clickable bell button to mute or unmute phone notifications
              GestureDetector(
                onTap: toggleNotifications,
                child: Container(
                  padding: const EdgeInsets.all(8),
                  decoration: BoxDecoration(
                    color: notificationsEnabled
                        ? Colors.white
                        : AppColors.doneCardSurface,
                    shape: BoxShape.circle,
                    border: Border.all(
                      color: notificationsEnabled
                          ? AppColors.forestGreen
                          : AppColors.doneGrey,
                      width: 1.5,
                    ),
                  ),
                  child: Icon(
                    notificationsEnabled
                        ? Icons.notifications_active
                        : Icons.notifications_off_outlined,
                    color: notificationsEnabled
                        ? AppColors.forestGreen
                        : AppColors.doneGrey,
                    size: 22,
                  ),
                ),
              ),
            ],
          ),
        ),
        Padding(
          padding: const EdgeInsets.fromLTRB(22, 22, 22, 12),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'Hi, ${widget.employeeName}',
                style: GoogleFonts.merriweather(
                  fontSize: 26,
                  fontWeight: FontWeight.bold,
                  color: AppColors.forestGreen,
                ),
              ),
              const SizedBox(height: 6),
              Row(
                children: [
                  const Text(
                    'You have ',
                    style: TextStyle(fontSize: 16, color: AppColors.textDark),
                  ),
                  Container(
                    padding:
                        const EdgeInsets.symmetric(horizontal: 10, vertical: 2),
                    decoration: BoxDecoration(
                      color: AppColors.forestGreen,
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: Text(
                      hasLoadedTasks ? '${activeTasks.length}' : '--',
                      style: const TextStyle(
                        color: Colors.white,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                  ),
                  const Text(
                    ' tasks',
                    style: TextStyle(fontSize: 16, color: AppColors.textDark),
                  ),
                ],
              ),
            ],
          ),
        ),
        Expanded(
          child: !hasLoadedTasks ? buildAlertLoadState() : activeTasks.isEmpty
              ? const Center(
                  child: Text(
                    'All caught up! No pending tasks.',
                    style: TextStyle(fontSize: 16, color: AppColors.textMuted),
                  ),
                )
              // List of pending tasks styled with priority colors and borders
              : ListView.builder(
                  padding: const EdgeInsets.symmetric(horizontal: 20),
                  itemCount: activeTasks.length,
                  itemBuilder: (context, index) {
                    FruitTask task = activeTasks[index];
                    bool isHigh = task.priority == 'High';

                    return GestureDetector(
                      onTap: () => openTaskDetails(task),
                      child: Container(
                        margin: const EdgeInsets.only(bottom: 14),
                        padding: const EdgeInsets.all(14),
                        decoration: BoxDecoration(
                          color: isHigh
                              ? AppColors.highCardBg
                              : AppColors.mediumCardBg,
                          borderRadius: BorderRadius.circular(18),
                          border: Border.all(
                            color: isHigh
                                ? AppColors.highCardBorder
                                : AppColors.mediumCardBorder,
                            width: 1.8,
                          ),
                          boxShadow: [
                            BoxShadow(
                              color: Colors.black.withValues(alpha: 0.06),
                              blurRadius: 8,
                              offset: const Offset(0, 3),
                            ),
                          ],
                        ),
                        child: Row(
                          children: [
                            Container(
                              padding: const EdgeInsets.all(10),
                              decoration: BoxDecoration(
                                color: isHigh
                                    ? AppColors.highBadgeBg
                                    : AppColors.mediumBadgeBg,
                                shape: BoxShape.circle,
                              ),
                              child: Icon(
                                isHigh
                                    ? Icons.delete_outline
                                    : Icons.local_offer_outlined,
                                color: isHigh
                                    ? AppColors.rottenRed
                                    : AppColors.overripeAmber,
                                size: 22,
                              ),
                            ),
                            const SizedBox(width: 14),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    task.suggestedAction,
                                    style: const TextStyle(
                                      fontSize: 16,
                                      fontWeight: FontWeight.bold,
                                      color: AppColors.textDark,
                                    ),
                                  ),
                                  const SizedBox(height: 4),
                                  Text(
                                    '${task.location} · ${task.product}',
                                    style: const TextStyle(
                                      fontSize: 13,
                                      color: AppColors.textMuted,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            Container(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 10,
                                vertical: 4,
                              ),
                              decoration: BoxDecoration(
                                color: isHigh
                                    ? AppColors.highBadgeBg
                                    : AppColors.mediumBadgeBg,
                                borderRadius: BorderRadius.circular(10),
                              ),
                              child: Text(
                                task.priority,
                                style: TextStyle(
                                  fontSize: 12,
                                  fontWeight: FontWeight.bold,
                                  color: isHigh
                                      ? AppColors.rottenRed
                                      : AppColors.overripeAmber,
                                ),
                              ),
                            ),
                            const SizedBox(width: 8),
                            const Icon(
                              Icons.chevron_right,
                              color: AppColors.textMuted,
                            ),
                          ],
                        ),
                      ),
                    );
                  },
                ),
        ),
      ],
    );
  }

  // History tab showing completed/in-progress counters and past alerts
  Widget buildHistoryTab() {
    final today = DateTime.now();

    final List<FruitTask> historyTasks = historyFilter == 'All'
        ? allTasks
        : allTasks.where((task) {
            return task.createdAt.year == today.year &&
                task.createdAt.month == today.month &&
                task.createdAt.day == today.day;
          }).toList();

    final completedCount = historyTasks.where((task) => task.isDone).length;
    final inProgressCount = historyTasks.where((task) => !task.isDone).length;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Container(
          width: double.infinity,
          padding: const EdgeInsets.only(top: 52, left: 20, bottom: 18),
          decoration: const BoxDecoration(
            color: AppColors.awningLightGreen,
            borderRadius: BorderRadius.only(
              bottomLeft: Radius.circular(28),
              bottomRight: Radius.circular(28),
            ),
          ),
          child: GestureDetector(
            onTap: showLogoutMenu,
            child: Text(
              'FreshScan',
              style: GoogleFonts.kaushanScript(
                fontSize: 30,
                color: AppColors.forestGreen,
                fontWeight: FontWeight.bold,
              ),
            ),
          ),
        ),
        Padding(
          padding: const EdgeInsets.fromLTRB(22, 20, 22, 14),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                'History',
                style: GoogleFonts.merriweather(
                  fontSize: 26,
                  fontWeight: FontWeight.bold,
                  color: AppColors.forestGreen,
                ),
              ),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 12),
                decoration: BoxDecoration(
                  color: AppColors.cardSurface,
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: AppColors.forestGreen),
                ),
                child: DropdownButtonHideUnderline(
                  child: DropdownButton<String>(
                    value: historyFilter,
                    isDense: true,
                    items: const [
                      DropdownMenuItem(value: 'Today', child: Text('Today')),
                      DropdownMenuItem(value: 'All', child: Text('All')),
                    ],
                    onChanged: (value) {
                      setState(() {
                        historyFilter = value ?? 'Today';
                      });
                    },
                  ),
                ),
              ),
            ],
          ),
        ),
        // Summary counters for completed and in-progress tasks
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 20),
          child: Row(
            children: [
              Expanded(
                child: Container(
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(
                    color: AppColors.completedCardBg,
                    borderRadius: BorderRadius.circular(16),
                  ),
                  child: Row(
                    children: [
                      const CircleAvatar(
                        radius: 16,
                        backgroundColor: Colors.white,
                        child: Icon(
                          Icons.check,
                          color: AppColors.forestGreen,
                          size: 18,
                        ),
                      ),
                      const SizedBox(width: 12),
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text(
                            'Completed',
                            style: TextStyle(
                              fontSize: 12,
                              color: AppColors.textMuted,
                            ),
                          ),
                          Text(
                            '$completedCount',
                            style: const TextStyle(
                              fontSize: 22,
                              fontWeight: FontWeight.bold,
                              color: AppColors.textDark,
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Container(
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(
                    color: AppColors.mediumBadgeBg,
                    borderRadius: BorderRadius.circular(16),
                  ),
                  child: Row(
                    children: [
                      const CircleAvatar(
                        radius: 16,
                        backgroundColor: Colors.white,
                        child: Icon(
                          Icons.access_time,
                          color: AppColors.overripeAmber,
                          size: 18,
                        ),
                      ),
                      const SizedBox(width: 12),
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text(
                            'In progress',
                            style: TextStyle(
                              fontSize: 12,
                              color: AppColors.textMuted,
                            ),
                          ),
                          Text(
                            '$inProgressCount',
                            style: const TextStyle(
                              fontSize: 22,
                              fontWeight: FontWeight.bold,
                              color: AppColors.textDark,
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 16),
        Expanded(
          child: Container(
            margin: const EdgeInsets.fromLTRB(20, 0, 20, 14),
            decoration: BoxDecoration(
              color: AppColors.cardSurface,
              borderRadius: BorderRadius.circular(18),
            ),
            child: !hasLoadedTasks ? buildAlertLoadState() : ListView.separated(
              padding: const EdgeInsets.symmetric(vertical: 8),
              itemCount: historyTasks.length,
              separatorBuilder: (context, index) =>
                  const Divider(height: 1, color: Color(0xFFE6DEC9)),
              itemBuilder: (context, index) {
                FruitTask task = historyTasks[index];
                String shortAction =
                    task.suggestedAction == 'Remove' ? 'Remove' : 'Discount';

                return ListTile(
                  onTap: () => openTaskDetails(task),
                  leading: CircleAvatar(
                    radius: 16,
                    backgroundColor: task.isDone
                        ? AppColors.completedCardBg
                        : AppColors.mediumBadgeBg,
                    child: Icon(
                      task.isDone ? Icons.check : Icons.access_time,
                      size: 18,
                      color: task.isDone
                          ? AppColors.forestGreen
                          : AppColors.overripeAmber,
                    ),
                  ),
                  title: Text(
                    '$shortAction – ${task.location}',
                    style: const TextStyle(
                      fontWeight: FontWeight.bold,
                      fontSize: 15,
                      color: AppColors.textDark,
                    ),
                  ),
                  subtitle: Text(
                    task.product,
                    style: const TextStyle(
                      fontSize: 13,
                      color: AppColors.textMuted,
                    ),
                  ),
                  trailing: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Text(
                        task.timeText,
                        style: const TextStyle(
                          fontSize: 13,
                          color: AppColors.textMuted,
                        ),
                      ),
                      const SizedBox(width: 4),
                      const Icon(
                        Icons.chevron_right,
                        size: 18,
                        color: AppColors.textMuted,
                      ),
                    ],
                  ),
                );
              },
            ),
          ),
        ),
      ],
    );
  }

  // Switch between Main page and History tabs using the bottom navigation bar
  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.creamBackground,
      body: currentTabIndex == 0 ? buildMainPageTab() : buildHistoryTab(),
      bottomNavigationBar: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          BottomNavigationBar(
            currentIndex: currentTabIndex,
            backgroundColor: AppColors.cardSurface,
            selectedItemColor: AppColors.forestGreen,
            unselectedItemColor: AppColors.textMuted,
            onTap: (index) {
              setState(() {
                currentTabIndex = index;
              });
            },
            items: const [
              BottomNavigationBarItem(
                icon: Icon(Icons.home_outlined),
                label: 'Main page',
              ),
              BottomNavigationBarItem(
                icon: Icon(Icons.history),
                label: 'History',
              ),
            ],
          ),
          Container(
            width: double.infinity,
            height: 22,
            color: AppColors.bottomWaveRed,
          ),
        ],
      ),
    );
  }
}