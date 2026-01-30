/**
 * History Screen
 * View parking transaction history
 */

import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:valet_parking_driver/providers/parking_provider.dart';

class HistoryScreen extends StatefulWidget {
  const HistoryScreen({super.key});

  @override
  State<HistoryScreen> createState() => _HistoryScreenState();
}

class _HistoryScreenState extends State<HistoryScreen> {
  @override
  void initState() {
    super.initState();
    _loadData();
  }

  Future<void> _loadData() async {
    final parkingProvider = Provider.of<ParkingProvider>(context, listen: false);
    await parkingProvider.fetchHistory();
  }

  @override
  Widget build(BuildContext context) {
    final parkingProvider = Provider.of<ParkingProvider>(context);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Parking History'),
      ),
      body: RefreshIndicator(
        onRefresh: _loadData,
        child: parkingProvider.loading
            ? const Center(child: CircularProgressIndicator())
            : parkingProvider.history.isEmpty
                ? const Center(
                    child: Text('No history found'),
                  )
                : ListView.builder(
                    padding: const EdgeInsets.all(16),
                    itemCount: parkingProvider.history.length,
                    itemBuilder: (context, index) {
                      final transaction = parkingProvider.history[index];
                      return Card(
                        margin: const EdgeInsets.only(bottom: 12),
                        child: ListTile(
                          leading: Icon(
                            _getStatusIcon(transaction['Status']),
                            color: _getStatusColor(transaction['Status']),
                            size: 40,
                          ),
                          title: Text(
                            transaction['VehicleNumber'] ?? 'N/A',
                            style: const TextStyle(fontWeight: FontWeight.bold),
                          ),
                          subtitle: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              const SizedBox(height: 4),
                              Text('Customer: ${transaction['CustomerName'] ?? 'N/A'}'),
                              Text('Slot: ${transaction['SlotNumber'] ?? 'N/A'}'),
                              Text('Location: ${transaction['LocationName'] ?? 'N/A'}'),
                              Text(
                                'Check-in: ${_formatDate(transaction['CheckInTime'])}',
                                style: const TextStyle(fontSize: 12),
                              ),
                              if (transaction['CheckOutTime'] != null)
                                Text(
                                  'Check-out: ${_formatDate(transaction['CheckOutTime'])}',
                                  style: const TextStyle(fontSize: 12),
                                ),
                            ],
                          ),
                          trailing: Chip(
                            label: Text(
                              transaction['Status'] ?? 'N/A',
                              style: const TextStyle(fontSize: 12),
                            ),
                            backgroundColor: _getStatusColor(transaction['Status']).withOpacity(0.2),
                          ),
                          isThreeLine: true,
                        ),
                      );
                    },
                  ),
      ),
    );
  }

  IconData _getStatusIcon(String? status) {
    switch (status) {
      case 'ACTIVE':
        return Icons.directions_car;
      case 'COMPLETED':
        return Icons.check_circle;
      case 'CANCELLED':
        return Icons.cancel;
      default:
        return Icons.help;
    }
  }

  Color _getStatusColor(String? status) {
    switch (status) {
      case 'ACTIVE':
        return Colors.blue;
      case 'COMPLETED':
        return Colors.green;
      case 'CANCELLED':
        return Colors.red;
      default:
        return Colors.grey;
    }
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
