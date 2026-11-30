import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import '../theme/app_colors.dart';
import '../models/fruit_task.dart';
import 'login_screen.dart';
import 'task_details_screen.dart';

class HomeScreen extends StatefulWidget {
  final String employeeName;

  const HomeScreen({super.key, required this.employeeName});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  int currentTabIndex = 0;
  String historyFilter = 'Today';

  List<FruitTask> allTasks = [
    FruitTask(
      id: '1',
      product: 'Banana',
      location: 'Shelf A1',
      condition: 'Too bad',
      suggestedAction: 'Remove',
      priority: 'High',
      timeText: '10:25',
    ),
    FruitTask(
      id: '2',
      product: 'Banana',
      location: 'Shelf B1',
      condition: 'Overripe',
      suggestedAction: 'Move to discount',
      priority: 'Medium',
      timeText: '10:18',
    ),
    FruitTask(
      id: '3',
      product: 'Banana',
      location: 'Shelf A2',
      condition: 'Overripe',
      suggestedAction: 'Move to discount',
      priority: 'Medium',
      timeText: '10:05',
    ),
    FruitTask(
      id: '4',
      product: 'Banana',
      location: 'Shelf C1',
      condition: 'Too bad',
      suggestedAction: 'Remove',
      priority: 'High',
      timeText: '09:50',
    ),
    FruitTask(
      id: '5',
      product: 'Banana',
      location: 'Shelf A2',
      condition: 'Too bad',
      suggestedAction: 'Remove',
      priority: 'High',
      timeText: '10:12',
      isDone: true,
    ),
    FruitTask(
      id: '6',
      product: 'Banana',
      location: 'Shelf B1',
      condition: 'Overripe',
      suggestedAction: 'Move to discount',
      priority: 'Medium',
      timeText: '09:56',
      isDone: true,
    ),
    FruitTask(
      id: '7',
      product: 'Banana',
      location: 'Shelf C1',
      condition: 'Too bad',
      suggestedAction: 'Remove',
      priority: 'High',
      timeText: '09:20',
      isDone: true,
    ),
  ];

  Future<void> openTaskDetails(FruitTask task) async {
    final result = await Navigator.push(
      context,
      MaterialPageRoute(
        builder: (context) => TaskDetailsScreen(task: task),
      ),
    );

    if (result == true) {
      setState(() {
        task.isDone = true;
      });
    }
  }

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
              Container(
                padding: const EdgeInsets.all(8),
                decoration: BoxDecoration(
                  color: Colors.white,
                  shape: BoxShape.circle,
                  border: Border.all(color: AppColors.forestGreen, width: 1.5),
                ),
                child: const Icon(
                  Icons.notifications_none,
                  color: AppColors.forestGreen,
                  size: 22,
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
                      '${activeTasks.length}',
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
          child: activeTasks.isEmpty
              ? const Center(
                  child: Text(
                    'All caught up! No pending tasks.',
                    style: TextStyle(fontSize: 16, color: AppColors.textMuted),
                  ),
                )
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
                        ),
                        child: Row(
                          children: [
                            Container(
                              padding: const EdgeInsets.all(10),
                              decoration: const BoxDecoration(
                                color: Colors.white,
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

  Widget buildHistoryTab() {
    int completedCount = allTasks.where((t) => t.isDone).length;
    int inProgressCount = allTasks.where((t) => !t.isDone).length;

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
                    color: AppColors.mediumCardBg,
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
            child: ListView.separated(
              padding: const EdgeInsets.symmetric(vertical: 8),
              itemCount: allTasks.length,
              separatorBuilder: (context, index) =>
                  const Divider(height: 1, color: Color(0xFFE6DEC9)),
              itemBuilder: (context, index) {
                FruitTask task = allTasks[index];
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
