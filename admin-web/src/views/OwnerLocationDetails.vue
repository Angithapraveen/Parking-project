<template>
  <div class="owner-location-details">
    <!-- Sub Header -->
    <div class="sub-header mb-6">
      <button 
        @click="router.push('/owner/dashboard')"
        class="back-button"
      >
        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
        </svg>
        Back
      </button>
      <h1 class="text-2xl font-bold text-gray-800">{{ locationName || 'Location Details' }}</h1>
    </div>

    <!-- Loading State -->
    <div v-if="loading" class="text-center py-12">
      <div class="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
      <p class="mt-2 text-sm text-gray-600">Loading location data...</p>
    </div>

    <!-- Error State -->
    <div v-else-if="error" class="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
      {{ error }}
    </div>

    <!-- Content -->
    <div v-else>
      <!-- Tabs -->
      <div class="tabs mb-6">
        <button
          v-for="tab in tabs"
          :key="tab.id"
          @click="activeTab = tab.id"
          :class="[
            'tab-button',
            activeTab === tab.id ? 'tab-button-active' : 'tab-button-inactive'
          ]"
        >
          {{ tab.label }}
        </button>
      </div>

      <!-- Tab Content -->
      <div class="tab-content">
        <!-- Slots Tab -->
        <div v-if="activeTab === 'slots'" class="tab-panel">
          <div v-if="slotsLoading" class="text-center py-8">
            <div class="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-blue-500"></div>
          </div>
          <div v-else-if="slots.length === 0" class="text-center py-8 text-gray-400">
            No slots found
          </div>
          <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div 
              v-for="slot in slots" 
              :key="slot.Id || slot.id"
              :class="[
                'p-4 rounded-lg border-2',
                slot.Status === 'AVAILABLE' ? 'border-green-200 bg-green-50' :
                slot.Status === 'OCCUPIED' ? 'border-red-200 bg-red-50' :
                'border-yellow-200 bg-yellow-50'
              ]"
            >
              <div class="font-semibold text-gray-800">Slot {{ slot.SlotNumber || slot.slotnumber }}</div>
              <div class="text-sm text-gray-600">Floor: {{ getFloorLabel(slot.FloorNo || slot.floorno) }}</div>
              <div class="text-sm font-medium mt-2">
                <span :class="[
                  'px-2 py-1 rounded',
                  slot.Status === 'AVAILABLE' ? 'bg-green-100 text-green-700' :
                  slot.Status === 'OCCUPIED' ? 'bg-red-100 text-red-700' :
                  'bg-yellow-100 text-yellow-700'
                ]">
                  {{ slot.Status || slot.status }}
                </span>
              </div>
            </div>
          </div>
        </div>

        <!-- Admins Tab -->
        <div v-if="activeTab === 'admins'" class="tab-panel">
          <div v-if="adminsLoading" class="text-center py-8">
            <div class="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-blue-500"></div>
          </div>
          <div v-else-if="admins.length === 0" class="text-center py-8 text-gray-400">
            No admins found
          </div>
          <div v-else class="bg-white rounded-lg shadow-sm overflow-hidden">
            <table class="w-full">
              <thead class="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th class="text-left py-3 px-4 text-sm font-semibold text-gray-600">Name</th>
                  <th class="text-left py-3 px-4 text-sm font-semibold text-gray-600">Email</th>
                  <th class="text-left py-3 px-4 text-sm font-semibold text-gray-600">Phone</th>
                  <th class="text-left py-3 px-4 text-sm font-semibold text-gray-600">Status</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-gray-200">
                <tr v-for="admin in admins" :key="admin.id">
                  <td class="py-3 px-4 text-sm text-gray-800">{{ admin.fullname }}</td>
                  <td class="py-3 px-4 text-sm text-gray-600">{{ admin.email }}</td>
                  <td class="py-3 px-4 text-sm text-gray-600">{{ admin.phonenumber || 'N/A' }}</td>
                  <td class="py-3 px-4 text-sm">
                    <span :class="[
                      'px-2 py-1 rounded text-xs font-medium',
                      admin.isactive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                    ]">
                      {{ admin.isactive ? 'Active' : 'Inactive' }}
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- Drivers Tab -->
        <div v-if="activeTab === 'drivers'" class="tab-panel">
          <div v-if="driversLoading" class="text-center py-8">
            <div class="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-blue-500"></div>
          </div>
          <div v-else-if="drivers.length === 0" class="text-center py-8 text-gray-400">
            No drivers found
          </div>
          <div v-else class="bg-white rounded-lg shadow-sm overflow-hidden">
            <table class="w-full">
              <thead class="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th class="text-left py-3 px-4 text-sm font-semibold text-gray-600">Name</th>
                  <th class="text-left py-3 px-4 text-sm font-semibold text-gray-600">Email</th>
                  <th class="text-left py-3 px-4 text-sm font-semibold text-gray-600">Phone</th>
                  <th class="text-left py-3 px-4 text-sm font-semibold text-gray-600">Status</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-gray-200">
                <tr v-for="driver in drivers" :key="driver.id">
                  <td class="py-3 px-4 text-sm text-gray-800">{{ driver.fullname }}</td>
                  <td class="py-3 px-4 text-sm text-gray-600">{{ driver.email }}</td>
                  <td class="py-3 px-4 text-sm text-gray-600">{{ driver.phonenumber || 'N/A' }}</td>
                  <td class="py-3 px-4 text-sm">
                    <span :class="[
                      'px-2 py-1 rounded text-xs font-medium',
                      driver.isactive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                    ]">
                      {{ driver.isactive ? 'Active' : 'Inactive' }}
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- Summary Tab -->
        <div v-if="activeTab === 'summary'" class="tab-panel">
          <div v-if="summaryLoading" class="text-center py-8">
            <div class="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-blue-500"></div>
          </div>
          <div v-else-if="summary">
            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-6">
              <div class="bg-white rounded-lg shadow-sm p-6">
                <p class="text-sm text-gray-600 mb-2">Total Slots</p>
                <p class="text-2xl font-bold text-gray-800">{{ summary.slots.total || 0 }}</p>
              </div>
              <div class="bg-white rounded-lg shadow-sm p-6">
                <p class="text-sm text-gray-600 mb-2">Available</p>
                <p class="text-2xl font-bold text-green-600">{{ summary.slots.available || 0 }}</p>
              </div>
              <div class="bg-white rounded-lg shadow-sm p-6">
                <p class="text-sm text-gray-600 mb-2">Occupied</p>
                <p class="text-2xl font-bold text-red-600">{{ summary.slots.occupied || 0 }}</p>
              </div>
              <div class="bg-white rounded-lg shadow-sm p-6">
                <p class="text-sm text-gray-600 mb-2">Maintenance</p>
                <p class="text-2xl font-bold text-yellow-600">{{ summary.slots.maintenance || 0 }}</p>
              </div>
              <div class="bg-white rounded-lg shadow-sm p-6">
                <p class="text-sm text-gray-600 mb-2">Active Parkings</p>
                <p class="text-2xl font-bold text-blue-600">{{ summary.activeParkings || 0 }}</p>
              </div>
              <div class="bg-white rounded-lg shadow-sm p-6">
                <p class="text-sm text-gray-600 mb-2">Return Requested</p>
                <p class="text-2xl font-bold text-orange-600">{{ summary.returnRequestedCount || 0 }}</p>
              </div>
              <div class="bg-white rounded-lg shadow-sm p-6">
                <p class="text-sm text-gray-600 mb-2">Total Admins</p>
                <p class="text-2xl font-bold text-gray-800">{{ summary.totalAdmins || 0 }}</p>
              </div>
              <div class="bg-white rounded-lg shadow-sm p-6">
                <p class="text-sm text-gray-600 mb-2">Total Drivers</p>
                <p class="text-2xl font-bold text-gray-800">{{ summary.totalDrivers || 0 }}</p>
              </div>
            </div>
            <div class="bg-white rounded-lg shadow-sm p-6">
              <h3 class="text-lg font-semibold text-gray-800 mb-4">Location Information</h3>
              <div class="space-y-2">
                <p><span class="font-medium">Name:</span> {{ summary.location.name }}</p>
                <p><span class="font-medium">Address:</span> {{ summary.location.address || 'N/A' }}</p>
                <p>
                  <span class="font-medium">Status:</span>
                  <span :class="[
                    'ml-2 px-2 py-1 rounded text-xs font-medium',
                    summary.location.isactive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                  ]">
                    {{ summary.location.isactive ? 'Active' : 'Inactive' }}
                  </span>
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import api from '../services/api'

const route = useRoute()
const router = useRouter()

const loading = ref(false)
const error = ref(null)
const locationName = ref('')
const activeTab = ref('slots')

const tabs = [
  { id: 'slots', label: 'Slots' },
  { id: 'admins', label: 'Admins' },
  { id: 'drivers', label: 'Drivers' },
  { id: 'summary', label: 'Summary' }
]

const slots = ref([])
const slotsLoading = ref(false)
const admins = ref([])
const adminsLoading = ref(false)
const drivers = ref([])
const driversLoading = ref(false)
const summary = ref(null)
const summaryLoading = ref(false)

const locationId = ref(null)

watch(() => route.params.locationId, async (newId) => {
  if (newId) {
    locationId.value = parseInt(newId)
    await loadLocationPage(locationId.value)
  }
})

onMounted(async () => {
  const id = parseInt(route.params.locationId)
  if (id) {
    locationId.value = id
    await loadLocationPage(id)
  }
})

watch(activeTab, async (newTab) => {
  if (locationId.value && newTab) {
    await loadTabData(newTab)
  }
})

async function loadLocationPage(locationId) {
  loading.value = true
  error.value = null
  
  try {
    // Load summary first to get location name
    await loadSummary(locationId)
    // Load initial tab (slots)
    await loadTabData('slots')
  } catch (err) {
    console.error('Failed to load location:', err)
    error.value = err.response?.data?.message || 'Failed to load location data'
  } finally {
    loading.value = false
  }
}

async function loadTabData(tab) {
  if (!locationId.value) return

  switch (tab) {
    case 'slots':
      await loadSlots(locationId.value)
      break
    case 'admins':
      await loadAdmins(locationId.value)
      break
    case 'drivers':
      await loadDrivers(locationId.value)
      break
    case 'summary':
      await loadSummary(locationId.value)
      break
  }
}

async function loadSlots(locationId) {
  slotsLoading.value = true
  try {
    const response = await api.get(`/owner/locations/${locationId}/slots`)
    if (response.data.success) {
      slots.value = response.data.data
    }
  } catch (err) {
    console.error('Failed to load slots:', err)
  } finally {
    slotsLoading.value = false
  }
}

async function loadAdmins(locationId) {
  adminsLoading.value = true
  try {
    const response = await api.get(`/owner/locations/${locationId}/admins`)
    if (response.data.success) {
      admins.value = response.data.data
    }
  } catch (err) {
    console.error('Failed to load admins:', err)
  } finally {
    adminsLoading.value = false
  }
}

async function loadDrivers(locationId) {
  driversLoading.value = true
  try {
    const response = await api.get(`/owner/locations/${locationId}/drivers`)
    if (response.data.success) {
      drivers.value = response.data.data
    }
  } catch (err) {
    console.error('Failed to load drivers:', err)
  } finally {
    driversLoading.value = false
  }
}

async function loadSummary(locationId) {
  summaryLoading.value = true
  try {
    const response = await api.get(`/owner/locations/${locationId}/summary`)
    if (response.data.success) {
      summary.value = response.data.data
      locationName.value = response.data.data.location.name
    }
  } catch (err) {
    console.error('Failed to load summary:', err)
  } finally {
    summaryLoading.value = false
  }
}

function getFloorLabel(floorNo) {
  if (floorNo === 0) return 'Ground Floor'
  if (floorNo > 0) return `${floorNo}${getOrdinal(floorNo)} Floor`
  return `Basement ${Math.abs(floorNo)}`
}

function getOrdinal(n) {
  const s = ['th', 'st', 'nd', 'rd']
  const v = n % 100
  return s[(v - 20) % 10] || s[v] || s[0]
}
</script>


<style scoped>
.owner-location-details {
  max-width: 1200px;
  margin: 0 auto;
}

.sub-header {
  display: flex;
  align-items: center;
  gap: 16px;
}

.back-button {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 16px;
  background: #f3f4f6;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
  color: #374151;
  font-weight: 500;
}

.back-button:hover {
  background: #e5e7eb;
}

.tabs {
  display: flex;
  gap: 8px;
  border-bottom: 1px solid #e5e7eb;
}

.tab-button {
  padding: 12px 24px;
  font-size: 14px;
  font-weight: 500;
  border: none;
  background: transparent;
  cursor: pointer;
  border-bottom: 2px solid transparent;
  transition: all 0.2s;
  color: #6b7280;
}

.tab-button:hover {
  color: #374151;
}

.tab-button-active {
  color: #6545e5;
  border-bottom-color: #6545e5;
}

.tab-button-inactive {
  color: #6b7280;
}

.tab-content {
  min-height: 400px;
}

.tab-panel {
  animation: fadeIn 0.3s;
}

@keyframes fadeIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}
</style>
