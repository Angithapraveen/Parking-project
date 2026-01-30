/**
 * Authentication Provider
 * Manages authentication state using Provider pattern
 */

import 'package:flutter/foundation.dart';
import 'package:valet_parking_driver/services/api_service.dart';

class AuthProvider with ChangeNotifier {
  bool _isAuthenticated = false;
  Map<String, dynamic>? _user;

  bool get isAuthenticated => _isAuthenticated;
  Map<String, dynamic>? get user => _user;

  AuthProvider() {
    _checkAuthStatus();
  }

  // Check if user is already logged in
  Future<void> _checkAuthStatus() async {
    final token = await ApiService.getToken();
    if (token != null) {
      try {
        final response = await ApiService.get('/auth/me');
        if (response['success']) {
          _isAuthenticated = true;
          _user = response['user'];
          notifyListeners();
        }
      } catch (e) {
        await logout();
      }
    }
  }

  // Login
  Future<Map<String, dynamic>> login(String email, String password) async {
    try {
      final response = await ApiService.post('/auth/login', {
        'email': email,
        'password': password,
      });

      if (response['success']) {
        await ApiService.saveToken(response['token']);
        _isAuthenticated = true;
        _user = response['user'];
        notifyListeners();
        return {'success': true};
      } else {
        return {
          'success': false,
          'message': response['message'] ?? 'Login failed'
        };
      }
    } catch (e) {
      return {'success': false, 'message': e.toString()};
    }
  }

  // Logout
  Future<void> logout() async {
    await ApiService.removeToken();
    _isAuthenticated = false;
    _user = null;
    notifyListeners();
  }
}
