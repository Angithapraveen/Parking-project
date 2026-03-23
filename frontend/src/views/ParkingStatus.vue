<template>
  <div class="parking-status p-6">
    <!-- Page Header -->
    <div class="flex items-center justify-between mb-6">
      <h1 class="text-3xl font-bold text-gray-800">Parking Status</h1>
    </div>

    <!-- No Location Message -->
    <div v-if="locations.length === 0" class="bg-yellow-50 border border-yellow-200 text-yellow-800 px-4 py-3 rounded-lg mb-6">
      <p class="font-medium">No location was assigned to you</p>
      <p class="text-sm mt-1">Please contact your administrator to assign a location.</p>
    </div>

    <!-- Loading State -->
    <div v-else-if="loading" class="text-center py-12">
      <div class="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
      <p class="mt-2 text-sm text-gray-600">Loading parking status...</p>
    </div>

    <!-- Error State -->
    <div v-else-if="error" class="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
      {{ error }}
    </div>

    <!-- Main Content -->
    <div v-else>
      <!-- Summary Cards -->
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <!-- Total Slots Card -->
        <div class="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl shadow-lg p-6 text-white relative overflow-hidden">
          <div class="flex items-center justify-between relative z-10">
            <div>
              <p class="text-blue-100 text-sm font-medium mb-1">Total Slots</p>
              <p class="text-3xl font-bold">{{ summary.total || 0 }}</p>
            </div>
          </div>
          <div class="absolute right-0 top-0 bottom-0 flex items-center justify-center opacity-[0.08] pointer-events-none">
            <component :is="parkingSquareIcon" class="w-16 h-16 text-white" />
          </div>
        </div>

        <!-- Available Card -->
        <div class="bg-gradient-to-br from-green-500 to-green-600 rounded-xl shadow-lg p-6 text-white relative overflow-hidden">
          <div class="flex items-center justify-between relative z-10">
            <div>
              <p class="text-green-100 text-sm font-medium mb-1">Available</p>
              <p class="text-3xl font-bold">{{ summary.available || 0 }}</p>
            </div>
          </div>
          <div class="absolute right-0 top-0 bottom-0 flex items-center justify-center opacity-[0.08] pointer-events-none">
            <component :is="checkCircleIcon" class="w-16 h-16 text-white" />
          </div>
        </div>

        <!-- Occupied Card -->
        <div class="bg-gradient-to-br from-red-500 to-red-600 rounded-xl shadow-lg p-6 text-white relative overflow-hidden">
          <div class="flex items-center justify-between relative z-10">
            <div>
              <p class="text-red-100 text-sm font-medium mb-1">Occupied</p>
              <p class="text-3xl font-bold">{{ summary.occupied || 0 }}</p>
            </div>
          </div>
          <div class="absolute right-0 top-0 bottom-0 flex items-center justify-center opacity-[0.08] pointer-events-none">
            <component :is="carFrontIcon" class="w-16 h-16 text-white" />
          </div>
        </div>

        <!-- Maintenance Card -->
        <div class="bg-gradient-to-br from-yellow-500 to-yellow-600 rounded-xl shadow-lg p-6 text-white relative overflow-hidden">
          <div class="flex items-center justify-between relative z-10">
            <div>
              <p class="text-yellow-100 text-sm font-medium mb-1">Maintenance</p>
              <p class="text-3xl font-bold">{{ summary.maintenance || 0 }}</p>
            </div>
          </div>
          <div class="absolute right-0 top-0 bottom-0 flex items-center justify-center opacity-[0.08] pointer-events-none">
            <component :is="wrenchIcon" class="w-16 h-16 text-white" />
          </div>
        </div>
      </div>

      <!-- Parking Slots Grid (READ-ONLY) -->
      <div class="bg-white rounded-xl shadow-sm p-6">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <h2 class="text-xl font-semibold text-gray-800">Parking Slots</h2>
        </div>
        
        <div v-if="slots.length === 0" class="text-center py-12 text-gray-500">
          <p>No parking slots found for the selected location.</p>
        </div>

        <div v-else class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          <div
            v-for="slot in slots"
            :key="slot.id"
            :class="getSlotCardClass(slot.status)"
            class="rounded-lg p-4 shadow-sm border-2 transition-all hover:shadow-md"
          >
            <div class="flex items-center justify-between mb-3">
              <div>
                <p class="font-semibold text-gray-800">{{ slot.slotnumber }}</p>
                <div class="flex flex-col mt-1">
                  <p class="text-xs text-blue-600 font-medium">{{ getFloorLabel(slot.floorno) }}</p>
                  <p class="text-[10px] text-gray-500">{{ slot.locationname || 'N/A' }}</p>
                </div>
              </div>
              <span :class="getStatusBadgeClass(slot.status)" class="px-2 py-1 rounded-full text-xs font-medium">
                {{ formatStatus(slot.status) }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch, h } from 'vue'
import { useAuthStore } from '../stores/auth'
import api from '../services/api'

const authStore = useAuthStore()

const locations = ref([])
const selectedLocationId = ref(null)
const summary = ref({
  total: 0,
  available: 0,
  occupied: 0,
  maintenance: 0
})
const slots = ref([])
const loading = ref(false)
const error = ref(null)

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

function getOrdinal(n) {
  const absN = Math.abs(n)
  if (absN % 10 === 1 && absN % 100 !== 11) return 'st'
  if (absN % 10 === 2 && absN % 100 !== 12) return 'nd'
  if (absN % 10 === 3 && absN % 100 !== 13) return 'rd'
  return 'th'
}

function getFloorLabel(floorNo) {
  const n = parseInt(floorNo)
  if (isNaN(n)) return 'Unknown Floor'
  if (n === 0) return 'Ground Floor'
  if (n > 0) return `${n}${getOrdinal(n)} Floor`
  return `Basement ${Math.abs(n)}`
}

onMounted(async () => {
  await fetchLocations()
  
  if (locations.value.length > 0) {
    if (!authStore.selectedLocationId) {
      authStore.setSelectedLocationId(locations.value[0].id)
    } else {
      selectedLocationId.value = authStore.selectedLocationId
      await fetchParkingStatus()
    }
  }
})

// Watch for location changes from auth store (e.g. from Header dropdown)
watch(() => authStore.selectedLocationId, (newLocationId) => {
  if (newLocationId && newLocationId !== selectedLocationId.value) {
    selectedLocationId.value = newLocationId
    fetchParkingStatus()
  }
})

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

async function fetchParkingStatus() {
  loading.value = true
  error.value = null
  
  try {
    const params = selectedLocationId.value ? { locationId: selectedLocationId.value } : {}
    
    // Fetch summary and slots in parallel
    const [summaryResponse, slotsResponse] = await Promise.all([
      api.get('/parking/status/summary', { params }),
      api.get('/parking/status/slots', { params })
    ])
    
    if (summaryResponse.data.success) {
      summary.value = summaryResponse.data.data
    }
    
    if (slotsResponse.data.success) {
      slots.value = slotsResponse.data.data
    }
  } catch (err) {
    console.error('Failed to fetch parking status:', err)
    error.value = err.response?.data?.message || 'Failed to load parking status'
  } finally {
    loading.value = false
  }
}

function getSlotCardClass(status) {
  const classes = {
    'AVAILABLE': 'bg-green-50 border-green-200',
    'OCCUPIED': 'bg-red-50 border-red-200',
    'MAINTENANCE': 'bg-yellow-50 border-yellow-200'
  }
  return classes[status] || 'bg-gray-50 border-gray-200'
}

function getStatusBadgeClass(status) {
  const classes = {
    'AVAILABLE': 'bg-green-100 text-green-800',
    'OCCUPIED': 'bg-red-100 text-red-800',
    'MAINTENANCE': 'bg-yellow-100 text-yellow-800'
  }
  return classes[status] || 'bg-gray-100 text-gray-800'
}

// Icon components (Lucide-style outline SVG)
const parkingSquareIcon = () => h('svg', { fill: 'none', stroke: 'currentColor', viewBox: '0 0 24 24', 'stroke-width': '1.5' }, [
  h('rect', { x: '3', y: '3', width: '18', height: '18', rx: '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
  h('path', { 'stroke-linecap': 'round', 'stroke-linejoin': 'round', d: 'M9 7h4a2 2 0 012 2v6a2 2 0 01-2 2H9V7z' })
])

const checkCircleIcon = () => h('svg', { fill: 'none', stroke: 'currentColor', viewBox: '0 0 24 24', 'stroke-width': '1.5' }, [
  h('path', { 'stroke-linecap': 'round', 'stroke-linejoin': 'round', d: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z' })
])

const carFrontIcon = () => h('svg', { fill: 'none', stroke: 'currentColor', viewBox: '0 0 24 24', 'stroke-width': '1.5' }, [
  h('path', { 'stroke-linecap': 'round', 'stroke-linejoin': 'round', d: 'M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z' }),
  h('path', { 'stroke-linecap': 'round', 'stroke-linejoin': 'round', d: 'M9 10a2 2 0 1 1 4 0' })
])

const wrenchIcon = () => h('svg', { fill: 'none', stroke: 'currentColor', viewBox: '0 0 24 24', 'stroke-width': '1.5' }, [
  h('path', { 'stroke-linecap': 'round', 'stroke-linejoin': 'round', d: 'M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z' }),
  h('path', { 'stroke-linecap': 'round', 'stroke-linejoin': 'round', d: 'M15 12a3 3 0 11-6 0 3 3 0 016 0z' })
])
</script>

<style scoped>
.parking-status {
  min-height: calc(100vh - 4rem);
}
</style>
