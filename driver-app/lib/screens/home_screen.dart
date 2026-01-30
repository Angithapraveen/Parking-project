/**
 * Home Screen (Dashboard)
 * Main screen showing active parking and quick actions
 */

import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:valet_parking_driver/providers/auth_provider.dart';
import 'package:valet_parking_driver/providers/parking_provider.dart';
import 'package:valet_parking_driver/screens/new_parking_screen.dart';
import 'package:valet_parking_driver/screens/active_parking_screen.dart';
import 'package:valet_parking_driver/screens/history_screen.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  int _currentIndex = 0;

  @override
  void initState() {
    super.initState();
    _loadData();
  }

  Future<void> _loadData() async {
    final parkingProvider = Provider.of<ParkingProvider>(context, listen: false);
    await parkingProvider.fetchActiveParking();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Valet Parking Driver'),
        actions: [
          IconButton(
            icon: const Icon(Icons.logout),
            onPressed: () async {
              final authProvider = Provider.of<AuthProvider>(context, listen: false);
              await authProvider.logout();
            },
          ),
        ],
      ),
      body: _getCurrentScreen(),
      bottomNavigationBar: BottomNavigationBar(
        currentIndex: _currentIndex,
        onTap: (index) {
          setState(() {
            _currentIndex = index;
          });
          if (index == 0) {
            _loadData();
          }
        },
        items: const [
          BottomNavigationBarItem(
            icon: Icon(Icons.dashboard),
            label: 'Dashboard',
          ),
          BottomNavigationBarItem(
            icon: Icon(Icons.add_circle),
            label: 'New Parking',
          ),
          BottomNavigationBarItem(
            icon: Icon(Icons.history),
            label: 'History',
          ),
        ],
      ),
    );
  }

  Widget _getCurrentScreen() {
    switch (_currentIndex) {
      case 0:
        return _buildDashboard();
      case 1:
        return const NewParkingScreen();
      case 2:
        return const HistoryScreen();
      default:
        return _buildDashboard();
    }
  }

  Widget _buildDashboard() {
    final parkingProvider = Provider.of<ParkingProvider>(context);

    return RefreshIndicator(
      onRefresh: () async {
        await parkingProvider.fetchActiveParking();
      },
      child: SingleChildScrollView(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'Dashboard',
              style: TextStyle(fontSize: 24, fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 24),
            Card(
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  children: [
                    const Icon(Icons.directions_car, size: 48, color: Colors.blue),
                    const SizedBox(height: 8),
                    Text(
                      '${parkingProvider.activeParking.length}',
                      style: const TextStyle(
                        fontSize: 32,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                    const Text('Active Parking'),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 16),
            const Text(
              'Quick Actions',
              style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 12),
            ElevatedButton.icon(
              onPressed: () {
                setState(() => _currentIndex = 1);
              },
              icon: const Icon(Icons.add_circle),
              label: const Text('New Parking Check-in'),
              style: ElevatedButton.styleFrom(
                minimumSize: const Size(double.infinity, 50),
              ),
            ),
            const SizedBox(height: 12),
            ElevatedButton.icon(
              onPressed: () {
                Navigator.push(
                  context,
                  MaterialPageRoute(
                    builder: (context) => const ActiveParkingScreen(),
                  ),
                );
              },
              icon: const Icon(Icons.list),
              label: const Text('View Active Parking'),
              style: ElevatedButton.styleFrom(
                minimumSize: const Size(double.infinity, 50),
              ),
            ),
            const SizedBox(height: 24),
            if (parkingProvider.activeParking.isNotEmpty) ...[
              const Text(
                'Recent Active Parking',
                style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
              ),
              const SizedBox(height: 12),
              ...parkingProvider.activeParking.take(3).map((parking) => Card(
                    margin: const EdgeInsets.only(bottom: 8),
                    child: ListTile(
                      leading: const Icon(Icons.directions_car),
                      title: Text(parking['VehicleNumber'] ?? 'N/A'),
                      subtitle: Text('Slot: ${parking['SlotNumber'] ?? 'N/A'}'),
                      trailing: const Icon(Icons.arrow_forward_ios, size: 16),
                      onTap: () {
                        Navigator.push(
                          context,
                          MaterialPageRoute(
                            builder: (context) => const ActiveParkingScreen(),
                          ),
                        );
                      },
                    ),
                  )),
            ],
          ],
        ),
      ),
    );
  }
}
