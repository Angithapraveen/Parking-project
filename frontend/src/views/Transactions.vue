<template>
  <div class="parking-transactions p-6">
    <!-- Page Header -->
    <div class="flex items-center justify-between mb-6">
      <h1 class="text-3xl font-bold text-gray-800">Parking Transactions</h1>
    </div>

    <!-- No Location Message -->
    <div v-if="locations.length === 0" class="bg-yellow-50 border border-yellow-200 text-yellow-800 px-4 py-3 rounded-lg mb-6">
      <p class="font-medium">No location was assigned to you</p>
      <p class="text-sm mt-1">Please contact your administrator to assign a location.</p>
    </div>

    <!-- Loading State -->
    <div v-else-if="loading" class="text-center py-12">
      <div class="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
      <p class="mt-2 text-sm text-gray-600">Loading transactions...</p>
    </div>

    <!-- Error State -->
    <div v-else-if="error" class="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
      {{ error }}
    </div>

    <!-- Main Content -->
    <div v-else>
      <!-- Summary Cards -->
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <!-- Total Transactions Today Card -->
        <div class="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl shadow-lg p-6 text-white relative overflow-hidden">
          <div class="flex items-center justify-between relative z-10">
            <div>
              <p class="text-blue-100 text-sm font-medium mb-1">Total Transactions (Today)</p>
              <p class="text-3xl font-bold">{{ summary.totalToday || 0 }}</p>
            </div>
          </div>
          <div class="absolute right-0 top-0 bottom-0 flex items-center justify-center opacity-[0.08] pointer-events-none">
            <component :is="barChart3Icon" class="w-16 h-16 text-white" />
          </div>
        </div>

        <!-- Active Parkings Card -->
        <div class="bg-gradient-to-br from-green-500 to-green-600 rounded-xl shadow-lg p-6 text-white relative overflow-hidden">
          <div class="flex items-center justify-between relative z-10">
            <div>
              <p class="text-green-100 text-sm font-medium mb-1">Active Parkings</p>
              <p class="text-3xl font-bold">{{ summary.activeCount || 0 }}</p>
            </div>
          </div>
          <div class="absolute right-0 top-0 bottom-0 flex items-center justify-center opacity-[0.08] pointer-events-none">
            <component :is="carFrontIcon" class="w-16 h-16 text-white" />
          </div>
        </div>

        <!-- Completed Parkings Card -->
        <div class="bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl shadow-lg p-6 text-white relative overflow-hidden">
          <div class="flex items-center justify-between relative z-10">
            <div>
              <p class="text-purple-100 text-sm font-medium mb-1">Completed (Today)</p>
              <p class="text-3xl font-bold">{{ summary.completedCount || 0 }}</p>
            </div>
          </div>
          <div class="absolute right-0 top-0 bottom-0 flex items-center justify-center opacity-[0.08] pointer-events-none">
            <component :is="checkCircleIcon" class="w-16 h-16 text-white" />
          </div>
        </div>

        <!-- Return Requests Card -->
        <div class="bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl shadow-lg p-6 text-white relative overflow-hidden">
          <div class="flex items-center justify-between relative z-10">
            <div>
              <p class="text-orange-100 text-sm font-medium mb-1">Return Requests</p>
              <p class="text-3xl font-bold">{{ summary.returnRequestsCount || 0 }}</p>
            </div>
          </div>
          <div class="absolute right-0 top-0 bottom-0 flex items-center justify-center opacity-[0.08] pointer-events-none">
            <component :is="undo2Icon" class="w-16 h-16 text-white" />
          </div>
        </div>
      </div>

      <!-- Filters Section -->
      <div class="bg-white rounded-xl shadow-sm p-6 mb-6">
        <h2 class="text-lg font-semibold text-gray-800 mb-4">Filters</h2>
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          <!-- Location Filter -->
         
          <!-- Status Filter -->
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-2">Status</label>
            <select 
              v-model="filters.status"
              @change="applyFilters"
              class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Status</option>
              <option value="ACTIVE">Active</option>
              <option value="COMPLETED">Completed</option>
            </select>
          </div>

          <!-- From Date -->
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-2">From Date</label>
            <input 
              v-model="filters.fromDate"
              type="date"
              @change="applyFilters"
              class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <!-- To Date -->
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-2">To Date</label>
            <input 
              v-model="filters.toDate"
              type="date"
              @change="applyFilters"
              class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <!-- Search Input -->
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-2">Search</label>
            <input 
              v-model="filters.search"
              @input="debouncedSearch"
              type="text"
              placeholder="Vehicle / Slot number..."
              class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>
      </div>

      <!-- Transactions Table -->
      <div class="bg-white rounded-xl shadow-sm overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full">
            <thead class="bg-gray-50 border-b border-gray-200">
              <tr>
                <th class="text-left py-3 px-4 text-sm font-semibold text-gray-600">Transaction ID</th>
                <th class="text-left py-3 px-4 text-sm font-semibold text-gray-600">Vehicle Number</th>
                <th class="text-left py-3 px-4 text-sm font-semibold text-gray-600">Slot Number</th>
                <th class="text-left py-3 px-4 text-sm font-semibold text-gray-600">Floor</th>
                <th class="text-left py-3 px-4 text-sm font-semibold text-gray-600">Location Name</th>
                <th class="text-left py-3 px-4 text-sm font-semibold text-gray-600">Driver Name</th>
                <th class="text-left py-3 px-4 text-sm font-semibold text-gray-600">Check-In Time</th>
                <th class="text-left py-3 px-4 text-sm font-semibold text-gray-600">Check-Out Time</th>
                <th class="text-left py-3 px-4 text-sm font-semibold text-gray-600">Duration</th>
                <th class="text-left py-3 px-4 text-sm font-semibold text-gray-600">Status</th>
                <th class="text-left py-3 px-4 text-sm font-semibold text-gray-600">Return Requested</th>
              </tr>
            </thead>
            <tbody>
              <tr 
                v-for="transaction in transactions" 
                :key="transaction.id"
                :class="[
                  'border-b border-gray-100 hover:bg-gray-50 transition-colors',
                  transaction.returnrequested ? 'bg-yellow-50' : ''
                ]"
              >
                <td class="py-3 px-4 text-sm font-medium text-gray-800">#{{ transaction.id }}</td>
                <td class="py-3 px-4 text-sm text-gray-600">{{ transaction.vehiclenumber }}</td>
                <td class="py-3 px-4 text-sm text-gray-600">{{ transaction.slotnumber }}</td>
                <td class="py-3 px-4 text-sm text-gray-600">{{ getFloorLabel(transaction.floorno) }}</td>
                <td class="py-3 px-4 text-sm text-gray-600">{{ transaction.locationname }}</td>
                <td class="py-3 px-4 text-sm text-gray-600">{{ transaction.drivername || 'N/A' }}</td>
                <td class="py-3 px-4 text-sm text-gray-600">{{ formatDateTime(transaction.checkintime) }}</td>
                <td class="py-3 px-4 text-sm text-gray-600">
                  {{ transaction.checkouttime ? formatDateTime(transaction.checkouttime) : '-' }}
                </td>
                <td class="py-3 px-4 text-sm text-gray-600">{{ transaction.duration || '-' }}</td>
                <td class="py-3 px-4 text-sm">
                  <span :class="getStatusBadgeClass(transaction.status)" class="px-2 py-1 rounded-full text-xs font-medium">
                    {{ transaction.status }}
                  </span>
                </td>
                <td class="py-3 px-4 text-sm">
                  <span v-if="transaction.returnrequested" class="px-2 py-1 bg-orange-100 text-orange-700 rounded text-xs font-medium">
                    Yes
                  </span>
                  <span v-else class="text-gray-400 text-xs">No</span>
                </td>
              </tr>
              <tr v-if="transactions.length === 0">
                <td colspan="11" class="py-8 text-center text-gray-400 text-sm">
                  No transactions found
                </td>
              </tr>
            </tbody>
          </table>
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
  totalToday: 0,
  activeCount: 0,
  completedCount: 0,
  returnRequestsCount: 0
})
const transactions = ref([])
const loading = ref(false)
const error = ref(null)

const filters = ref({
  locationId: '',
  status: '',
  fromDate: '',
  toDate: '',
  search: ''
})

let searchTimeout = null

const debouncedSearch = () => {
  clearTimeout(searchTimeout)
  searchTimeout = setTimeout(() => {
    applyFilters()
  }, 500)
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
    'ACTIVE': 'bg-green-100 text-green-800',
    'COMPLETED': 'bg-gray-100 text-gray-800',
    'CANCELLED': 'bg-red-100 text-red-800'
  }
  return classes[status] || 'bg-gray-100 text-gray-800'
}

onMounted(async () => {
  await fetchLocations()
  
  if (locations.value.length > 0) {
    if (!authStore.selectedLocationId) {
      authStore.setSelectedLocationId(locations.value[0].id)
    } else {
      selectedLocationId.value = authStore.selectedLocationId
    }
    filters.value.locationId = selectedLocationId.value || locations.value[0].id
    await Promise.all([fetchSummary(), fetchTransactions()])
  }
})

// Watch for location changes from auth store
watch(() => authStore.selectedLocationId, (newLocationId) => {
  if (newLocationId && newLocationId !== selectedLocationId.value) {
    selectedLocationId.value = newLocationId
    filters.value.locationId = newLocationId
    applyFilters()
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

async function fetchSummary() {
  try {
    const params = {}
    if (filters.value.locationId) {
      params.locationId = filters.value.locationId
    }
    
    const response = await api.get('/transactions/summary', { params })
    if (response.data.success) {
      summary.value = response.data.data
    }
  } catch (err) {
    console.error('Failed to fetch summary:', err)
  }
}

async function fetchTransactions() {
  loading.value = true
  error.value = null
  
  try {
    const params = {}
    if (filters.value.locationId) params.locationId = filters.value.locationId
    if (filters.value.status) params.status = filters.value.status
    if (filters.value.fromDate) params.fromDate = filters.value.fromDate
    if (filters.value.toDate) params.toDate = filters.value.toDate
    if (filters.value.search) params.search = filters.value.search

    const response = await api.get('/transactions', { params })
    
    if (response.data.success) {
      transactions.value = response.data.data
    }
  } catch (err) {
    console.error('Failed to fetch transactions:', err)
    error.value = err.response?.data?.message || 'Failed to load transactions'
  } finally {
    loading.value = false
  }
}

function applyFilters() {
  fetchSummary()
  fetchTransactions()
}

// Icon components (Lucide-style outline SVG)
const barChart3Icon = () => h('svg', { fill: 'none', stroke: 'currentColor', viewBox: '0 0 24 24', 'stroke-width': '1.5' }, [
  h('path', { 'stroke-linecap': 'round', 'stroke-linejoin': 'round', d: 'M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z' })
])

const carFrontIcon = () => h('svg', { fill: 'none', stroke: 'currentColor', viewBox: '0 0 24 24', 'stroke-width': '1.5' }, [
  h('path', { 'stroke-linecap': 'round', 'stroke-linejoin': 'round', d: 'M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z' }),
  h('path', { 'stroke-linecap': 'round', 'stroke-linejoin': 'round', d: 'M9 10a2 2 0 1 1 4 0' })
])

const checkCircleIcon = () => h('svg', { fill: 'none', stroke: 'currentColor', viewBox: '0 0 24 24', 'stroke-width': '1.5' }, [
  h('path', { 'stroke-linecap': 'round', 'stroke-linejoin': 'round', d: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z' })
])

const undo2Icon = () => h('svg', { fill: 'none', stroke: 'currentColor', viewBox: '0 0 24 24', 'stroke-width': '1.5' }, [
  h('path', { 'stroke-linecap': 'round', 'stroke-linejoin': 'round', d: 'M15 15l6-6m0 0l-6-6m6 6H9a6 6 0 000 12h3' })
])
</script>

<style scoped>
.parking-transactions {
  min-height: calc(100vh - 4rem);
}
</style>

