<template>
  <div class="locations">
    <div class="page-header">
      <h2 class="page-title">Location Management</h2>
      <button @click="showModal = true" class="btn btn-primary">+ Add Location</button>
    </div>
    
    <div v-if="loading" class="loading">Loading locations...</div>
    <div v-if="error" class="error">{{ error }}</div>
    
    <div class="table-container">
      <table class="table">
        <thead>
          <tr>
            <th>Name</th>
            <th>Address</th>
            <th>Coordinates</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="location in locations" :key="location.Id">
            <td>{{ location.Name }}</td>
            <td>{{ location.Address }}</td>
            <td>
              <span v-if="location.Latitude && location.Longitude">
                {{ location.Latitude }}, {{ location.Longitude }}
              </span>
              <span v-else class="text-muted">N/A</span>
            </td>
            <td>
              <span :class="`badge badge-${location.IsActive ? 'success' : 'danger'}`">
                {{ location.IsActive ? 'Active' : 'Inactive' }}
              </span>
            </td>
            <td>
              <button @click="editLocation(location)" class="btn btn-secondary" style="margin-right: 8px;">Edit</button>
              <button @click="toggleLocationStatus(location)" :class="`btn ${location.IsActive ? 'btn-danger' : 'btn-success'}`">
                {{ location.IsActive ? 'Deactivate' : 'Activate' }}
              </button>
            </td>
          </tr>
          <tr v-if="locations.length === 0">
            <td colspan="5" class="text-center">No locations found</td>
          </tr>
        </tbody>
      </table>
    </div>
    
    <!-- Add/Edit Modal -->
    <div v-if="showModal" class="modal-overlay" @click="closeModal">
      <div class="modal-content" @click.stop>
        <h3>{{ editingLocation ? 'Edit Location' : 'Add Location' }}</h3>
        <form @submit.prevent="saveLocation">
          <div class="form-group">
            <label>Name *</label>
            <input v-model="formData.name" required />
          </div>
          <div class="form-group">
            <label>Address *</label>
            <textarea v-model="formData.address" required rows="3"></textarea>
          </div>
          <div class="form-group">
            <label>Latitude</label>
            <input v-model="formData.latitude" type="number" step="any" />
          </div>
          <div class="form-group">
            <label>Longitude</label>
            <input v-model="formData.longitude" type="number" step="any" />
          </div>
          <div class="form-group" v-if="editingLocation">
            <label>
              <input type="checkbox" v-model="formData.isActive" />
              Active
            </label>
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

const locations = ref([])
const loading = ref(true)
const error = ref('')
const showModal = ref(false)
const saving = ref(false)
const editingLocation = ref(null)
const formData = ref({
  name: '',
  address: '',
  latitude: '',
  longitude: '',
  isActive: true
})

onMounted(async () => {
  await fetchLocations()
})

async function fetchLocations() {
  loading.value = true
  error.value = ''
  try {
    const response = await api.get('/locations')
    if (response.data.success) {
      locations.value = response.data.data
    }
  } catch (err) {
    error.value = 'Failed to load locations'
  } finally {
    loading.value = false
  }
}

function editLocation(location) {
  editingLocation.value = location
  formData.value = {
    name: location.Name,
    address: location.Address,
    latitude: location.Latitude || '',
    longitude: location.Longitude || '',
    isActive: location.IsActive
  }
  showModal.value = true
}

function closeModal() {
  showModal.value = false
  editingLocation.value = null
  formData.value = {
    name: '',
    address: '',
    latitude: '',
    longitude: '',
    isActive: true
  }
}

async function saveLocation() {
  saving.value = true
  try {
    const data = {
      name: formData.value.name,
      address: formData.value.address,
      latitude: formData.value.latitude || null,
      longitude: formData.value.longitude || null,
      isActive: formData.value.isActive
    }
    
    if (editingLocation.value) {
      await api.put(`/locations/${editingLocation.value.Id}`, data)
    } else {
      await api.post('/locations', data)
    }
    
    await fetchLocations()
    closeModal()
  } catch (err) {
    error.value = err.response?.data?.message || 'Failed to save location'
  } finally {
    saving.value = false
  }
}

async function toggleLocationStatus(location) {
  try {
    await api.put(`/locations/${location.Id}`, {
      name: location.Name,
      address: location.Address,
      latitude: location.Latitude,
      longitude: location.Longitude,
      isActive: !location.IsActive
    })
    await fetchLocations()
  } catch (err) {
    error.value = 'Failed to update location status'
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

.text-muted {
  color: #999;
}
</style>
