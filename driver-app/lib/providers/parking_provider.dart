/**
 * Parking Provider
 * Manages parking transactions and related data
 */

import 'package:flutter/foundation.dart';
import 'package:valet_parking_driver/services/api_service.dart';

class ParkingProvider with ChangeNotifier {
  List<Map<String, dynamic>> _activeParking = [];
  List<Map<String, dynamic>> _history = [];
  List<Map<String, dynamic>> _slots = [];
  List<Map<String, dynamic>> _locations = [];
  bool _loading = false;

  List<Map<String, dynamic>> get activeParking => _activeParking;
  List<Map<String, dynamic>> get history => _history;
  List<Map<String, dynamic>> get slots => _slots;
  List<Map<String, dynamic>> get locations => _locations;
  bool get loading => _loading;

  // Fetch active parking for current driver
  Future<void> fetchActiveParking() async {
    _loading = true;
    notifyListeners();
    
    try {
      final response = await ApiService.get('/transactions/active');
      if (response['success']) {
        _activeParking = List<Map<String, dynamic>>.from(response['data']);
      }
    } catch (e) {
      debugPrint('Error fetching active parking: $e');
    } finally {
      _loading = false;
      notifyListeners();
    }
  }

  // Fetch parking history for current driver
  Future<void> fetchHistory() async {
    _loading = true;
    notifyListeners();
    
    try {
      final response = await ApiService.get('/transactions');
      if (response['success']) {
        _history = List<Map<String, dynamic>>.from(response['data']);
      }
    } catch (e) {
      debugPrint('Error fetching history: $e');
    } finally {
      _loading = false;
      notifyListeners();
    }
  }

  // Fetch available slots for a location
  Future<void> fetchSlots(int locationId) async {
    try {
      final response = await ApiService.get('/slots', queryParams: {'locationId': locationId.toString()});
      if (response['success']) {
        _slots = List<Map<String, dynamic>>.from(response['data'])
            .where((slot) => slot['Status'] == 'AVAILABLE')
            .toList();
      }
    } catch (e) {
      debugPrint('Error fetching slots: $e');
    }
    notifyListeners();
  }

  // Fetch all locations
  Future<void> fetchLocations() async {
    try {
      final response = await ApiService.get('/locations');
      if (response['success']) {
        _locations = List<Map<String, dynamic>>.from(response['data'])
            .where((loc) => loc['IsActive'] == true)
            .toList();
      }
    } catch (e) {
      debugPrint('Error fetching locations: $e');
    }
    notifyListeners();
  }

  // Check-in vehicle
  Future<Map<String, dynamic>> checkIn({
    required int vehicleId,
    required int slotId,
    String? notes,
  }) async {
    try {
      final response = await ApiService.post('/transactions/checkin', {
        'vehicleId': vehicleId,
        'slotId': slotId,
        if (notes != null) 'notes': notes,
      });

      if (response['success']) {
        await fetchActiveParking();
        return {'success': true, 'data': response['data']};
      } else {
        return {'success': false, 'message': response['message'] ?? 'Check-in failed'};
      }
    } catch (e) {
      return {'success': false, 'message': e.toString()};
    }
  }

  // Check-out vehicle
  Future<Map<String, dynamic>> checkOut(int transactionId, {String? notes}) async {
    try {
      final Map<String, dynamic> body = {};
      if (notes != null && notes.isNotEmpty) {
        body['notes'] = notes;
      }
      final response = await ApiService.post('/transactions/$transactionId/checkout', body);

      if (response['success']) {
        await fetchActiveParking();
        await fetchHistory();
        return {'success': true, 'data': response['data']};
      } else {
        return {'success': false, 'message': response['message'] ?? 'Check-out failed'};
      }
    } catch (e) {
      return {'success': false, 'message': e.toString()};
    }
  }

  // Create or find vehicle
  Future<Map<String, dynamic>> createVehicle({
    required String vehicleNumber,
    required String customerPhone,
    String? vehicleType,
    String? color,
    String? brand,
    String? model,
    String? customerName,
  }) async {
    try {
      final response = await ApiService.post('/vehicles', {
        'vehicleNumber': vehicleNumber,
        'customerPhone': customerPhone,
        if (vehicleType != null) 'vehicleType': vehicleType,
        if (color != null) 'color': color,
        if (brand != null) 'brand': brand,
        if (model != null) 'model': model,
        if (customerName != null) 'customerName': customerName,
      });

      if (response['success']) {
        return {'success': true, 'data': response['data']};
      } else {
        return {'success': false, 'message': response['message'] ?? 'Failed to create vehicle'};
      }
    } catch (e) {
      return {'success': false, 'message': e.toString()};
    }
  }
}
