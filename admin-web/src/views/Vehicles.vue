<template>
  <div class="vehicles p-6">
    <!-- Page Header -->
    <div class="flex items-center justify-between mb-6">
      <h1 class="text-3xl font-bold text-gray-800">Vehicles</h1>
      <button 
        v-if="authStore.userId && (authStore.rolename === 'ADMIN' || authStore.rolename === 'OWNER')"
        @click="openAddModal"
        class="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-medium transition-colors flex items-center gap-2"
      >
        <span>➕</span>
        Add Vehicle
      </button>
    </div>

    <!-- No Location Message -->
    <div v-if="locations.length === 0" class="bg-yellow-50 border border-yellow-200 text-yellow-800 px-4 py-3 rounded-lg mb-6">
      <p class="font-medium">No location was assigned to you</p>
      <p class="text-sm mt-1">Please contact your administrator to assign a location.</p>
    </div>

    <!-- Loading State -->
    <div v-else-if="loading" class="text-center py-12">
      <div class="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
      <p class="mt-2 text-sm text-gray-600">Loading vehicles...</p>
    </div>

    <!-- Error State -->
    <div v-else-if="error" class="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
      {{ error }}
    </div>

    <!-- Main Content -->
    <div v-else>
      <!-- Summary Cards -->
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        <!-- Total Vehicles Card -->
        <div class="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl shadow-lg p-6 text-white relative overflow-hidden">
          <div class="flex items-center justify-between relative z-10">
            <div>
              <p class="text-blue-100 text-sm font-medium mb-1">Total Vehicles</p>
              <p class="text-3xl font-bold">{{ summary.totalVehicles || 0 }}</p>
            </div>
          </div>
          <div class="absolute right-0 top-0 bottom-0 flex items-center justify-center opacity-[0.08] pointer-events-none">
            <component :is="carFrontIcon" class="w-16 h-16 text-white" />
          </div>
        </div>

        <!-- Currently Parked Card -->
        <div class="bg-gradient-to-br from-green-500 to-green-600 rounded-xl shadow-lg p-6 text-white relative overflow-hidden">
          <div class="flex items-center justify-between relative z-10">
            <div>
              <p class="text-green-100 text-sm font-medium mb-1">Currently Parked</p>
              <p class="text-3xl font-bold">{{ summary.parkedCount || 0 }}</p>
            </div>
          </div>
          <div class="absolute right-0 top-0 bottom-0 flex items-center justify-center opacity-[0.08] pointer-events-none">
            <component :is="parkingSquareIcon" class="w-16 h-16 text-white" />
          </div>
        </div>

        <!-- Checked Out Today Card -->
        <div class="bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl shadow-lg p-6 text-white relative overflow-hidden">
          <div class="flex items-center justify-between relative z-10">
            <div>
              <p class="text-purple-100 text-sm font-medium mb-1">Checked Out (Today)</p>
              <p class="text-3xl font-bold">{{ summary.checkedOutCount || 0 }}</p>
            </div>
          </div>
          <div class="absolute right-0 top-0 bottom-0 flex items-center justify-center opacity-[0.08] pointer-events-none">
            <component :is="checkCircleIcon" class="w-16 h-16 text-white" />
          </div>
        </div>
      </div>

      <!-- Filters Section -->
      <div class="bg-white rounded-xl shadow-sm p-6 mb-6">
        <h2 class="text-lg font-semibold text-gray-800 mb-4">Filters</h2>
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <!-- Location Filter -->
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-2">Location</label>
            <select 
              v-model="filters.locationId"
              @change="applyFilters"
              class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Locations</option>
              <option v-for="loc in locations" :key="loc.id" :value="loc.id">
                {{ loc.name }}
              </option>
            </select>
          </div>

          <!-- Vehicle Type Filter -->
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-2">Vehicle Type</label>
            <select 
              v-model="filters.vehicleType"
              @change="applyFilters"
              class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Types</option>
              <option value="CAR">CAR</option>
              <option value="BIKE">BIKE</option>
            </select>
          </div>

          <!-- Parking Status Filter -->
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-2">Parking Status</label>
            <select 
              v-model="filters.status"
              @change="applyFilters"
              class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Status</option>
              <option value="PARKED">PARKED</option>
              <option value="NOT PARKED">NOT PARKED</option>
            </select>
          </div>

          <!-- Search Input -->
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-2">Search</label>
            <input 
              v-model="filters.search"
              @input="debouncedSearch"
              type="text"
              placeholder="Vehicle / Customer name..."
              class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>
      </div>

      <!-- Vehicles Table -->
      <div class="bg-white rounded-xl shadow-sm overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full">
            <thead class="bg-gray-50 border-b border-gray-200">
              <tr>
                <th class="text-left py-3 px-4 text-sm font-semibold text-gray-600">Vehicle Number</th>
                <th class="text-left py-3 px-4 text-sm font-semibold text-gray-600">Vehicle Type</th>
                <th class="text-left py-3 px-4 text-sm font-semibold text-gray-600">Brand</th>
                <th class="text-left py-3 px-4 text-sm font-semibold text-gray-600">Model</th>
                <th class="text-left py-3 px-4 text-sm font-semibold text-gray-600">Color</th>
                <th class="text-left py-3 px-4 text-sm font-semibold text-gray-600">Customer Name</th>
                <th class="text-left py-3 px-4 text-sm font-semibold text-gray-600">Phone Number</th>
                <th class="text-left py-3 px-4 text-sm font-semibold text-gray-600">Current Status</th>
                <th class="text-left py-3 px-4 text-sm font-semibold text-gray-600">Slot Number</th>
                <th class="text-left py-3 px-4 text-sm font-semibold text-gray-600">Location</th>
                <th class="text-left py-3 px-4 text-sm font-semibold text-gray-600">Last Parked Time</th>
              </tr>
            </thead>
            <tbody>
              <tr 
                v-for="vehicle in vehicles" 
                :key="vehicle.id"
                class="border-b border-gray-100 hover:bg-gray-50 transition-colors"
              >
                <td class="py-3 px-4 text-sm font-medium text-gray-800">{{ vehicle.vehiclenumber }}</td>
                <td class="py-3 px-4 text-sm text-gray-600">
                  <span class="px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs font-medium">
                    {{ vehicle.vehicletype || 'N/A' }}
                  </span>
                </td>
                <td class="py-3 px-4 text-sm text-gray-600">{{ vehicle.brand || 'N/A' }}</td>
                <td class="py-3 px-4 text-sm text-gray-600">{{ vehicle.model || 'N/A' }}</td>
                <td class="py-3 px-4 text-sm text-gray-600">{{ vehicle.color || 'N/A' }}</td>
                <td class="py-3 px-4 text-sm text-gray-600">{{ vehicle.customername || 'N/A' }}</td>
                <td class="py-3 px-4 text-sm text-gray-600">{{ vehicle.customerphone }}</td>
                <td class="py-3 px-4 text-sm">
                  <span :class="getStatusBadgeClass(vehicle.parkingstatus)" class="px-2 py-1 rounded-full text-xs font-medium">
                    {{ vehicle.parkingstatus }}
                  </span>
                </td>
                <td class="py-3 px-4 text-sm text-gray-600">{{ vehicle.slotnumber || '-' }}</td>
                <td class="py-3 px-4 text-sm text-gray-600">{{ vehicle.locationname || '-' }}</td>
                <td class="py-3 px-4 text-sm text-gray-600">
                  {{ vehicle.lastparkedtime ? formatDateTime(vehicle.lastparkedtime) : '-' }}
                </td>
              </tr>
              <tr v-if="vehicles.length === 0">
                <td colspan="11" class="py-8 text-center text-gray-400 text-sm">
                  No vehicles found
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- Add Vehicle Modal -->
    <div v-if="showAddModal" class="modal-overlay" @click="closeAddModal">
      <div class="modal-content" @click.stop>
        <h3 class="text-xl font-semibold text-gray-800 mb-6">Add New Vehicle</h3>
        <div>
          <div class="form-group mb-4">
            <label class="block text-sm font-medium text-gray-700 mb-2">Vehicle Number *</label>
            <input 
              v-model="addFormData.vehicleNumber"
              type="text"
              placeholder="e.g. MH12AB1234"
              class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <p v-if="formErrors.vehicleNumber" class="text-red-500 text-xs mt-1">{{ formErrors.vehicleNumber }}</p>
          </div>

          <div class="form-group mb-4">
            <label class="block text-sm font-medium text-gray-700 mb-2">Vehicle Type *</label>
            <select 
              v-model="addFormData.vehicleType"
              class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Select Type</option>
              <option value="CAR">CAR</option>
              <option value="BIKE">BIKE</option>
            </select>
          </div>

          <div class="form-group mb-4">
            <label class="block text-sm font-medium text-gray-700 mb-2">Brand</label>
            <input 
              v-model="addFormData.brand"
              type="text"
              placeholder="e.g. Toyota, Honda"
              class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div class="form-group mb-4">
            <label class="block text-sm font-medium text-gray-700 mb-2">Model</label>
            <input 
              v-model="addFormData.model"
              type="text"
              placeholder="e.g. Camry, Civic"
              class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div class="form-group mb-4">
            <label class="block text-sm font-medium text-gray-700 mb-2">Color</label>
            <input 
              v-model="addFormData.color"
              type="text"
              placeholder="e.g. Red, Blue, White"
              class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div class="form-group mb-4">
            <label class="block text-sm font-medium text-gray-700 mb-2">Customer Name</label>
            <input 
              v-model="addFormData.customerName"
              type="text"
              placeholder="Enter customer name"
              class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div class="form-group mb-6">
            <label class="block text-sm font-medium text-gray-700 mb-2">Customer Phone *</label>
            <input 
              v-model="addFormData.customerPhone"
              type="tel"
              placeholder="10 digits only"
              maxlength="10"
              class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <p v-if="formErrors.customerPhone" class="text-red-500 text-xs mt-1">{{ formErrors.customerPhone }}</p>
            <p class="text-gray-500 text-xs mt-1">Must be exactly 10 digits</p>
          </div>

          <div class="modal-actions">
            <button 
              type="button" 
              @click="closeAddModal" 
              class="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg font-medium transition-colors"
              :disabled="saving"
            >
              Cancel
            </button>
            <button 
              type="button" 
              @click.stop.prevent="handleSaveVehicle"
              class="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              :disabled="saving || !isFormValid"
            >
              {{ saving ? 'Saving...' : 'Save' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch, h } from 'vue'
import { useToast } from 'vue-toastification'
import { useAuthStore } from '../stores/auth'
import api from '../services/api'

const authStore = useAuthStore()
const toast = useToast()

const locations = ref([])
const summary = ref({
  totalVehicles: 0,
  parkedCount: 0,
  checkedOutCount: 0
})
const vehicles = ref([])
const loading = ref(false)
const error = ref(null)
const showAddModal = ref(false)
const saving = ref(false)

const filters = ref({
  locationId: '',
  vehicleType: '',
  status: '',
  search: ''
})

const addFormData = ref({
  vehicleNumber: '',
  vehicleType: '',
  brand: '',
  model: '',
  color: '',
  customerName: '',
  customerPhone: ''
})

const formErrors = ref({
  vehicleNumber: '',
  customerPhone: ''
})

let searchTimeout = null

const debouncedSearch = () => {
  clearTimeout(searchTimeout)
  searchTimeout = setTimeout(() => {
    applyFilters()
  }, 500)
}

const isFormValid = computed(() => {
  return addFormData.value.vehicleNumber.trim() &&
         addFormData.value.vehicleType &&
         addFormData.value.customerPhone.trim() &&
         /^\d{10}$/.test(addFormData.value.customerPhone.trim())
})

function formatDateTime(dateString) {
  if (!dateString) return '-'
  const date = new Date(dateString)
  return date.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

function getStatusBadgeClass(status) {
  const classes = {
    'PARKED': 'bg-green-100 text-green-800',
    'NOT PARKED': 'bg-gray-100 text-gray-800'
  }
  return classes[status] || 'bg-gray-100 text-gray-800'
}

onMounted(async () => {
  await fetchLocations()
  await Promise.all([fetchSummary(), fetchVehicles()])
})

// No need to watch header location - using local filter instead

async function fetchLocations() {
  try {
    if (authStore.userLocations.length > 0) {
      locations.value = authStore.userLocations
    } else {
      const response = await api.get('/users/locations')
      if (response.data.success) {
        locations.value = response.data.data
        authStore.userLocations = response.data.data
        localStorage.setItem('userLocations', JSON.stringify(response.data.data))
      }
    }
  } catch (err) {
    console.error('Failed to fetch locations:', err)
    error.value = 'Failed to load locations'
  }
}

async function fetchSummary() {
  try {
    const params = {}
    // Use location from local filter
    if (filters.value.locationId) {
      params.locationId = filters.value.locationId
    }
    
    const response = await api.get('/vehicles/summary', { params })
    if (response.data.success) {
      summary.value = response.data.data
    }
  } catch (err) {
    console.error('Failed to fetch summary:', err)
  }
}

async function fetchVehicles() {
  loading.value = true
  error.value = null
  
  try {
    const params = {}
    if (filters.value.locationId) params.locationId = filters.value.locationId
    if (filters.value.vehicleType) params.vehicleType = filters.value.vehicleType
    if (filters.value.status) params.status = filters.value.status
    if (filters.value.search) params.search = filters.value.search

    const response = await api.get('/vehicles', { params })
    
    if (response.data.success) {
      vehicles.value = response.data.data
    }
  } catch (err) {
    console.error('Failed to fetch vehicles:', err)
    error.value = err.response?.data?.message || 'Failed to load vehicles'
  } finally {
    loading.value = false
  }
}

function applyFilters() {
  fetchSummary()
  fetchVehicles()
}

function openAddModal() {
  addFormData.value = {
    vehicleNumber: '',
    vehicleType: '',
    brand: '',
    model: '',
    color: '',
    customerName: '',
    customerPhone: ''
  }
  formErrors.value = {
    vehicleNumber: '',
    customerPhone: ''
  }
  showAddModal.value = true
}

function closeAddModal() {
  showAddModal.value = false
  formErrors.value = {
    vehicleNumber: '',
    customerPhone: ''
  }
}

function validateForm() {
  formErrors.value = {
    vehicleNumber: '',
    customerPhone: ''
  }

  if (!addFormData.value.vehicleNumber.trim()) {
    formErrors.value.vehicleNumber = 'Vehicle number is required'
    return false
  }

  if (!addFormData.value.customerPhone.trim()) {
    formErrors.value.customerPhone = 'Customer phone is required'
    return false
  }

  if (!/^\d{10}$/.test(addFormData.value.customerPhone.trim())) {
    formErrors.value.customerPhone = 'Phone must be exactly 10 digits'
    return false
  }

  return true
}

async function handleSaveVehicle() {
  if (!validateForm()) {
    return
  }

  saving.value = true
  try {
    const response = await api.post('/vehicles', addFormData.value)
    
    if (response.data.success) {
      toast.success('Vehicle added successfully')
      closeAddModal()
      await Promise.all([fetchSummary(), fetchVehicles()])
    } else {
      toast.error(response.data.message || 'Failed to add vehicle')
    }
  } catch (err) {
    console.error('Failed to add vehicle:', err)
    const errorMessage = err.response?.data?.message || 'Failed to add vehicle'
    toast.error(errorMessage)
    
    // Set form errors if validation failed
    if (err.response?.data?.errors) {
      err.response.data.errors.forEach(error => {
        if (error.param === 'vehicleNumber') {
          formErrors.value.vehicleNumber = error.msg
        }
        if (error.param === 'customerPhone') {
          formErrors.value.customerPhone = error.msg
        }
      })
    }
  } finally {
    saving.value = false
  }
}

// Icon components (Lucide-style outline SVG)
const carFrontIcon = () => h('svg', { fill: 'none', stroke: 'currentColor', viewBox: '0 0 24 24', 'stroke-width': '1.5' }, [
  h('path', { 'stroke-linecap': 'round', 'stroke-linejoin': 'round', d: 'M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z' }),
  h('path', { 'stroke-linecap': 'round', 'stroke-linejoin': 'round', d: 'M9 10a2 2 0 1 1 4 0' })
])

const parkingSquareIcon = () => h('svg', { fill: 'none', stroke: 'currentColor', viewBox: '0 0 24 24', 'stroke-width': '1.5' }, [
  h('rect', { x: '3', y: '3', width: '18', height: '18', rx: '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
  h('path', { 'stroke-linecap': 'round', 'stroke-linejoin': 'round', d: 'M9 7h4a2 2 0 012 2v6a2 2 0 01-2 2H9V7z' })
])

const checkCircleIcon = () => h('svg', { fill: 'none', stroke: 'currentColor', viewBox: '0 0 24 24', 'stroke-width': '1.5' }, [
  h('path', { 'stroke-linecap': 'round', 'stroke-linejoin': 'round', d: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z' })
])
</script>

<style scoped>
.vehicles {
  min-height: calc(100vh - 4rem);
}

.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
}

.modal-content {
  background: white;
  padding: 24px;
  border-radius: 12px;
  width: 90%;
  max-width: 600px;
  max-height: 90vh;
  overflow-y: auto;
  box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
}

.modal-actions {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
  margin-top: 24px;
}

.form-group label {
  display: block;
  margin-bottom: 8px;
}

.form-group input,
.form-group select {
  width: 100%;
  padding: 8px 12px;
  border: 1px solid #d1d5db;
  border-radius: 8px;
  font-size: 14px;
}

.form-group input:focus,
.form-group select:focus {
  outline: none;
  border-color: #3b82f6;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
}
</style>
