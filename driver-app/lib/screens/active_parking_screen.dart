/**
 * Active Parking Screen
 * View and checkout active parking transactions
 */

import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:valet_parking_driver/providers/parking_provider.dart';

class ActiveParkingScreen extends StatefulWidget {
  const ActiveParkingScreen({super.key});

  @override
  State<ActiveParkingScreen> createState() => _ActiveParkingScreenState();
}

class _ActiveParkingScreenState extends State<ActiveParkingScreen> {
  @override
  void initState() {
    super.initState();
    _loadData();
  }

  Future<void> _loadData() async {
    final parkingProvider =
        Provider.of<ParkingProvider>(context, listen: false);
    await parkingProvider.fetchActiveParking();
  }

  Future<void> _handleCheckOut(int transactionId) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Check-out Vehicle'),
        content: const Text('Are you sure you want to check-out this vehicle?'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: const Text('Cancel'),
          ),
          ElevatedButton(
            onPressed: () => Navigator.pop(context, true),
            child: const Text('Check-out'),
          ),
        ],
      ),
    );

    if (confirmed != true) return;

    final parkingProvider =
        Provider.of<ParkingProvider>(context, listen: false);
    final result = await parkingProvider.checkOut(transactionId);

    if (!mounted) return;

    if (result['success']) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Vehicle checked out successfully!'),
          backgroundColor: Colors.green,
        ),
      );
      await _loadData();
    } else {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(result['message'] ?? 'Check-out failed')),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final parkingProvider = Provider.of<ParkingProvider>(context);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Active Parking'),
      ),
      body: RefreshIndicator(
        onRefresh: _loadData,
        child: parkingProvider.loading
            ? const Center(child: CircularProgressIndicator())
            : parkingProvider.activeParking.isEmpty
                ? const Center(
                    child: Text('No active parking found'),
                  )
                : ListView.builder(
                    padding: const EdgeInsets.all(16),
                    itemCount: parkingProvider.activeParking.length,
                    itemBuilder: (context, index) {
                      final parking = parkingProvider.activeParking[index];
                      return Card(
                        margin: const EdgeInsets.only(bottom: 12),
                        child: ListTile(
                          leading: const Icon(Icons.directions_car, size: 40),
                          title: Text(
                            parking['VehicleNumber'] ?? 'N/A',
                            style: const TextStyle(fontWeight: FontWeight.bold),
                          ),
                          subtitle: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              const SizedBox(height: 4),
                              Text(
                                  'Customer: ${parking['CustomerName'] ?? 'N/A'}'),
                              Text(
                                  'Phone: ${parking['CustomerPhone'] ?? 'N/A'}'),
                              Text('Slot: ${parking['SlotNumber'] ?? 'N/A'}'),
                              Text(
                                  'Location: ${parking['LocationName'] ?? 'N/A'}'),
                              Text(
                                'Check-in: ${_formatDate(parking['CheckInTime'])}',
                                style: const TextStyle(fontSize: 12),
                              ),
                            ],
                          ),
                          trailing: ElevatedButton(
                            onPressed: () => _handleCheckOut(parking['Id']),
                            style: ElevatedButton.styleFrom(
                              backgroundColor: Colors.green,
                            ),
                            child: const Text('Check-out'),
                          ),
                          isThreeLine: true,
                        ),
                      );
                    },
                  ),
      ),
    );
  }

  String _formatDate(dynamic dateString) {
    if (dateString == null) return 'N/A';
    try {
      final date = DateTime.parse(dateString.toString());
      return '${date.day}/${date.month}/${date.year} ${date.hour}:${date.minute.toString().padLeft(2, '0')}';
    } catch (e) {
      return dateString.toString();
    }
  }
}
