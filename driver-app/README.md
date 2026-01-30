# Valet Parking Management System - Driver Mobile App

Flutter mobile application for valet drivers to manage parking operations.

## Prerequisites

- Flutter SDK (3.0 or higher)
- Dart SDK
- Android Studio / Xcode (for mobile development)
- Backend API running on `http://localhost:3000`

## Setup Instructions

1. **Install Flutter**
   - Follow the official Flutter installation guide: https://flutter.dev/docs/get-started/install

2. **Install Dependencies**
   ```bash
   cd driver-app
   flutter pub get
   ```

3. **Configure API Base URL**
   - Edit `lib/services/api_service.dart`
   - Update the `baseUrl` constant:
     - Android Emulator: `http://10.0.2.2:3000/api`
     - iOS Simulator: `http://localhost:3000/api`
     - Physical Device: `http://YOUR_COMPUTER_IP:3000/api`

4. **Run the App**
   ```bash
   flutter run
   ```

## Features

- **Login** - Driver authentication
- **Dashboard** - Overview of active parking count and quick actions
- **New Parking** - Check-in new vehicles with vehicle and customer details
- **Active Parking** - View and checkout currently parked vehicles
- **History** - View parking transaction history

## Project Structure

```
driver-app/
├── lib/
│   ├── main.dart              # App entry point
│   ├── screens/               # UI screens
│   │   ├── login_screen.dart
│   │   ├── home_screen.dart
│   │   ├── new_parking_screen.dart
│   │   ├── active_parking_screen.dart
│   │   └── history_screen.dart
│   ├── providers/            # State management
│   │   ├── auth_provider.dart
│   │   └── parking_provider.dart
│   └── services/            # API services
│       └── api_service.dart
├── pubspec.yaml
└── README.md
```

## API Integration

The app communicates with the backend API. Make sure:
1. Backend server is running
2. CORS is configured to allow mobile app requests
3. API base URL is correctly configured for your platform

## Building for Production

### Android
```bash
flutter build apk --release
```

### iOS
```bash
flutter build ios --release
```

## Notes

- The app uses Provider for state management
- SharedPreferences is used for token storage
- All API calls are handled through ApiService
- The app automatically handles authentication tokens
