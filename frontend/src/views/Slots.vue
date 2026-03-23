<template>
  <div class="slots">
    <div class="page-header">
      <h2 class="page-title">Parking Slot Management</h2>
      <button @click="showModal = true" class="btn btn-primary">+ Add Slot</button>
    </div>
    
    <div class="filters">
      <select v-model="selectedLocationId" @change="fetchSlots" class="form-group">
        <option value="">All Locations</option>
        <option v-for="loc in locations" :key="loc.Id" :value="loc.Id">
          {{ loc.Name }}
        </option>
      </select>
    </div>
    
    <div v-if="loading" class="loading">Loading slots...</div>
    <div v-if="error" class="error">{{ error }}</div>
    
    <div class="table-container">
      <table class="table">
        <thead>
          <tr>
            <th>Location</th>
            <th>Slot Number</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="slot in slots" :key="slot.Id">
            <td>{{ getLocationName(slot.LocationId) }}</td>
            <td>{{ slot.SlotNumber }}</td>
            <td>
              <span :class="`badge badge-${getStatusClass(slot.Status)}`">
                {{ formatStatus(slot.Status) }}
              </span>
            </td>
            <td>
              <select v-model="slot.Status" @change="updateSlotStatus(slot)" class="status-select">
                <option value="AVAILABLE">Available</option>
                <option value="OCCUPIED">Occupied</option>
                <option value="MAINTENANCE">Maintenance</option>
              </select>
              <button @click="deleteSlot(slot)" class="btn btn-danger" style="margin-left: 8px;">Delete</button>
            </td>
          </tr>
          <tr v-if="slots.length === 0">
            <td colspan="4" class="text-center">No slots found</td>
          </tr>
        </tbody>
      </table>
    </div>
    
    <!-- Add Modal -->
    <div v-if="showModal" class="modal-overlay" @click="closeModal">
      <div class="modal-content" @click.stop>
        <h3>Add Parking Slot</h3>
        <form @submit.prevent="saveSlot">
          <div class="form-group">
            <label>Location *</label>
            <select v-model="formData.locationId" required>
              <option value="">Select Location</option>
              <option v-for="loc in locations" :key="loc.Id" :value="loc.Id">
                {{ loc.Name }}
              </option>
            </select>
          </div>
          <div class="form-group">
            <label>Slot Number *</label>
            <input v-model="formData.slotNumber" required />
          </div>
          <div class="form-group">
            <label>Status *</label>
            <select v-model="formData.status" required>
              <option value="AVAILABLE">Available</option>
              <option value="MAINTENANCE">Maintenance</option>
            </select>
          </div>
          <div class="modal-actions">
            <button type="button" @click="closeModal" class="btn btn-secondary">Cancel</button>
            <button type="submit" class="btn btn-primary" :disabled="saving">
              {{ saving ? 'Saving...' : 'Save' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import api from '../services/api'

const slots = ref([])
const locations = ref([])
const loading = ref(true)
const error = ref('')
const showModal = ref(false)
const saving = ref(false)
const selectedLocationId = ref('')
const formData = ref({
  locationId: '',
  slotNumber: '',
  status: 'AVAILABLE'
})

onMounted(async () => {
  await Promise.all([fetchLocations(), fetchSlots()])
})

async function fetchLocations() {
  try {
    const response = await api.get('/locations')
    if (response.data.success) {
      locations.value = response.data.data.filter(loc => loc.IsActive)
    }
  } catch (err) {
    console.error('Failed to load locations:', err)
  }
}

async function fetchSlots() {
  loading.value = true
  error.value = ''
  try {
    const params = selectedLocationId.value ? { locationId: selectedLocationId.value } : {}
    const response = await api.get('/slots', { params })
    if (response.data.success) {
      slots.value = response.data.data
    }
  } catch (err) {
    error.value = 'Failed to load slots'
  } finally {
    loading.value = false
  }
}

function formatStatus(status) {
  if (!status) return 'Unknown'
  const statuses = {
    'AVAILABLE': 'Available',
    'OCCUPIED': 'Occupied',
    'MAINTENANCE': 'Maintenance',
    'DISABLED': 'Disabled'
  }
  return statuses[status.toUpperCase()] || status
}

function getLocationName(locationId) {
  const location = locations.value.find(loc => loc.Id === locationId)
  return location ? location.Name : 'Unknown'
}

function getStatusClass(status) {
  const statusMap = {
    'AVAILABLE': 'success',
    'OCCUPIED': 'danger',
    'MAINTENANCE': 'warning'
  }
  return statusMap[status] || 'info'
}

function closeModal() {
  showModal.value = false
  formData.value = {
    locationId: '',
    slotNumber: '',
    status: 'AVAILABLE'
  }
}

async function saveSlot() {
  saving.value = true
  try {
    await api.post('/slots', formData.value)
    await fetchSlots()
    closeModal()
  } catch (err) {
    error.value = err.response?.data?.message || 'Failed to save slot'
  } finally {
    saving.value = false
  }
}

async function updateSlotStatus(slot) {
  try {
    await api.put(`/slots/${slot.Id}`, { status: slot.Status })
  } catch (err) {
    error.value = 'Failed to update slot status'
    await fetchSlots() // Refresh to revert change
  }
}

async function deleteSlot(slot) {
  if (!confirm(`Are you sure you want to delete slot ${slot.SlotNumber}?`)) {
    return
  }
  
  try {
    await api.delete(`/slots/${slot.Id}`)
    await fetchSlots()
  } catch (err) {
    error.value = err.response?.data?.message || 'Failed to delete slot'
  }
}
</script>

<style scoped>
.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 30px;
}

.filters {
  margin-bottom: 20px;
}

.filters select {
  max-width: 300px;
}

.status-select {
  padding: 6px 10px;
  border: 1px solid #ddd;
  border-radius: 4px;
}

.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0,0,0,0.5);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
}

.modal-content {
  background: white;
  padding: 30px;
  border-radius: 8px;
  width: 90%;
  max-width: 500px;
}

.modal-content h3 {
  margin-bottom: 20px;
}

.modal-actions {
  display: flex;
  gap: 10px;
  justify-content: flex-end;
  margin-top: 20px;
}
</style>
