/**
 * New Parking Screen
 * Check-in a new vehicle
 */

import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:valet_parking_driver/providers/parking_provider.dart';

class NewParkingScreen extends StatefulWidget {
  const NewParkingScreen({super.key});

  @override
  State<NewParkingScreen> createState() => _NewParkingScreenState();
}

class _NewParkingScreenState extends State<NewParkingScreen> {
  final _formKey = GlobalKey<FormState>();
  final _vehicleNumberController = TextEditingController();
  final _customerPhoneController = TextEditingController();
  final _customerNameController = TextEditingController();
  final _vehicleTypeController = TextEditingController();
  final _colorController = TextEditingController();
  final _brandController = TextEditingController();
  final _modelController = TextEditingController();
  final _notesController = TextEditingController();

  int? _selectedLocationId;
  int? _selectedSlotId;
  bool _loading = false;

  @override
  void initState() {
    super.initState();
    _loadLocations();
  }

  @override
  void dispose() {
    _vehicleNumberController.dispose();
    _customerPhoneController.dispose();
    _customerNameController.dispose();
    _vehicleTypeController.dispose();
    _colorController.dispose();
    _brandController.dispose();
    _modelController.dispose();
    _notesController.dispose();
    super.dispose();
  }

  Future<void> _loadLocations() async {
    final parkingProvider =
        Provider.of<ParkingProvider>(context, listen: false);
    await parkingProvider.fetchLocations();
  }

  Future<void> _loadSlots(int locationId) async {
    final parkingProvider =
        Provider.of<ParkingProvider>(context, listen: false);
    await parkingProvider.fetchSlots(locationId);
    setState(() {
      _selectedSlotId = null;
    });
  }

  Future<void> _handleCheckIn() async {
    if (!_formKey.currentState!.validate()) {
      return;
    }

    if (_selectedLocationId == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Please select a location')),
      );
      return;
    }

    if (_selectedSlotId == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Please select a slot')),
      );
      return;
    }

    setState(() => _loading = true);

    final parkingProvider =
        Provider.of<ParkingProvider>(context, listen: false);

    // Create or find vehicle
    final vehicleResult = await parkingProvider.createVehicle(
      vehicleNumber: _vehicleNumberController.text.trim(),
      customerPhone: _customerPhoneController.text.trim(),
      customerName: _customerNameController.text.trim().isEmpty
          ? null
          : _customerNameController.text.trim(),
      vehicleType: _vehicleTypeController.text.trim().isEmpty
          ? null
          : _vehicleTypeController.text.trim(),
      color: _colorController.text.trim().isEmpty
          ? null
          : _colorController.text.trim(),
      brand: _brandController.text.trim().isEmpty
          ? null
          : _brandController.text.trim(),
      model: _modelController.text.trim().isEmpty
          ? null
          : _modelController.text.trim(),
    );

    if (!vehicleResult['success']) {
      setState(() => _loading = false);
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
            content:
                Text(vehicleResult['message'] ?? 'Failed to create vehicle')),
      );
      return;
    }

    final vehicleId = vehicleResult['data']['Id'];

    // Check-in vehicle
    final checkInResult = await parkingProvider.checkIn(
      vehicleId: vehicleId,
      slotId: _selectedSlotId!,
      notes: _notesController.text.trim().isEmpty
          ? null
          : _notesController.text.trim(),
    );

    setState(() => _loading = false);

    if (!mounted) return;

    if (checkInResult['success']) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Vehicle checked in successfully!'),
          backgroundColor: Colors.green,
        ),
      );
      _formKey.currentState!.reset();
      setState(() {
        _selectedLocationId = null;
        _selectedSlotId = null;
      });
    } else {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(checkInResult['message'] ?? 'Check-in failed')),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final parkingProvider = Provider.of<ParkingProvider>(context);

    return Scaffold(
      appBar: AppBar(
        title: const Text('New Parking Check-in'),
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Form(
          key: _formKey,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              DropdownButtonFormField<int>(
                initialValue: _selectedLocationId,
                decoration: const InputDecoration(
                  labelText: 'Location *',
                  border: OutlineInputBorder(),
                ),
                items: parkingProvider.locations.map((location) {
                  return DropdownMenuItem<int>(
                    value: location['Id'],
                    child: Text(location['Name']),
                  );
                }).toList(),
                onChanged: (value) {
                  setState(() {
                    _selectedLocationId = value;
                    _selectedSlotId = null;
                  });
                  if (value != null) {
                    _loadSlots(value);
                  }
                },
                validator: (value) {
                  if (value == null) {
                    return 'Please select a location';
                  }
                  return null;
                },
              ),
              const SizedBox(height: 16),
              if (_selectedLocationId != null)
                DropdownButtonFormField<int>(
                  initialValue: _selectedSlotId,
                  decoration: const InputDecoration(
                    labelText: 'Available Slot *',
                    border: OutlineInputBorder(),
                  ),
                  items: parkingProvider.slots.map((slot) {
                    return DropdownMenuItem<int>(
                      value: slot['Id'],
                      child: Text('Slot ${slot['SlotNumber']}'),
                    );
                  }).toList(),
                  onChanged: (value) {
                    setState(() {
                      _selectedSlotId = value;
                    });
                  },
                  validator: (value) {
                    if (value == null) {
                      return 'Please select a slot';
                    }
                    return null;
                  },
                ),
              const SizedBox(height: 16),
              TextFormField(
                controller: _vehicleNumberController,
                decoration: const InputDecoration(
                  labelText: 'Vehicle Number *',
                  border: OutlineInputBorder(),
                ),
                validator: (value) {
                  if (value == null || value.isEmpty) {
                    return 'Please enter vehicle number';
                  }
                  return null;
                },
              ),
              const SizedBox(height: 16),
              TextFormField(
                controller: _customerPhoneController,
                keyboardType: TextInputType.phone,
                decoration: const InputDecoration(
                  labelText: 'Customer Phone *',
                  border: OutlineInputBorder(),
                ),
                validator: (value) {
                  if (value == null || value.isEmpty) {
                    return 'Please enter customer phone';
                  }
                  return null;
                },
              ),
              const SizedBox(height: 16),
              TextFormField(
                controller: _customerNameController,
                decoration: const InputDecoration(
                  labelText: 'Customer Name',
                  border: OutlineInputBorder(),
                ),
              ),
              const SizedBox(height: 16),
              TextFormField(
                controller: _vehicleTypeController,
                decoration: const InputDecoration(
                  labelText: 'Vehicle Type',
                  border: OutlineInputBorder(),
                ),
              ),
              const SizedBox(height: 16),
              TextFormField(
                controller: _colorController,
                decoration: const InputDecoration(
                  labelText: 'Color',
                  border: OutlineInputBorder(),
                ),
              ),
              const SizedBox(height: 16),
              TextFormField(
                controller: _brandController,
                decoration: const InputDecoration(
                  labelText: 'Brand',
                  border: OutlineInputBorder(),
                ),
              ),
              const SizedBox(height: 16),
              TextFormField(
                controller: _modelController,
                decoration: const InputDecoration(
                  labelText: 'Model',
                  border: OutlineInputBorder(),
                ),
              ),
              const SizedBox(height: 16),
              TextFormField(
                controller: _notesController,
                decoration: const InputDecoration(
                  labelText: 'Notes',
                  border: OutlineInputBorder(),
                ),
                maxLines: 3,
              ),
              const SizedBox(height: 24),
              ElevatedButton(
                onPressed: _loading ? null : _handleCheckIn,
                style: ElevatedButton.styleFrom(
                  padding: const EdgeInsets.symmetric(vertical: 16),
                ),
                child: _loading
                    ? const CircularProgressIndicator()
                    : const Text('Check-in Vehicle',
                        style: TextStyle(fontSize: 16)),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
