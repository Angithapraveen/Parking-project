<template>
  <div class="owner-dashboard">
    <h1 class="text-3xl font-bold text-gray-800 mb-6">Dashboard</h1>

    <!-- Loading State -->
    <div v-if="loading" class="text-center py-12">
      <div class="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
      <p class="mt-2 text-sm text-gray-600">Loading dashboard data...</p>
    </div>

    <!-- Error State -->
    <div v-else-if="error" class="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
      {{ error }}
    </div>

    <!-- Dashboard Content -->
    <div v-else>
      <!-- Summary Cards -->
      <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div class="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl shadow-lg p-6 text-white">
          <p class="text-blue-100 text-sm font-medium mb-1">Total Locations Owned</p>
          <p class="text-3xl font-bold">{{ stats.totalLocations || 0 }}</p>
        </div>

        <div class="bg-gradient-to-br from-green-500 to-green-600 rounded-xl shadow-lg p-6 text-white">
          <p class="text-green-100 text-sm font-medium mb-1">Total Admins</p>
          <p class="text-3xl font-bold">{{ stats.totalAdmins || 0 }}</p>
        </div>

        <div class="bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl shadow-lg p-6 text-white">
          <p class="text-purple-100 text-sm font-medium mb-1">Total Drivers</p>
          <p class="text-3xl font-bold">{{ stats.totalDrivers || 0 }}</p>
        </div>
      </div>

      <!-- Locations List -->
      <div class="bg-white rounded-xl shadow-sm overflow-hidden mb-8">
        <div class="p-6 border-b border-gray-200">
          <h2 class="text-xl font-semibold text-gray-800">My Locations</h2>
        </div>
        
        <div v-if="locations.length === 0" class="p-12 text-center text-gray-400">
          <p>No locations found</p>
        </div>

        <div v-else class="p-6">
          <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div 
              v-for="location in locations" 
              :key="location.id"
              class="bg-white border border-gray-200 rounded-lg p-5 hover:shadow-md transition-shadow"
            >
              <!-- Top Row: Location Name (left) + Status Badge (right) -->
              <div class="flex items-start justify-between mb-3">
                <div class="flex items-center gap-2 flex-1">
                  <h3 class="text-lg font-semibold text-gray-800">{{ location.name }}</h3>
                  <!-- Health Status Indicator -->
                  <span 
                    v-if="location.health"
                    :class="[
                      'w-3 h-3 rounded-full flex-shrink-0',
                      location.health === 'green' ? 'bg-green-500' :
                      location.health === 'yellow' ? 'bg-yellow-500' :
                      'bg-red-500'
                    ]"
                    :title="location.health === 'green' ? 'Slots Available' : 
                            location.health === 'yellow' ? 'Almost Full' : 
                            'Fully Occupied'"
                  ></span>
                </div>
                <span 
                  :class="[
                    'px-2 py-1 rounded text-xs font-medium flex-shrink-0',
                    location.isactive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                  ]"
                >
                  {{ location.isactive ? 'Active' : 'Inactive' }}
                </span>
              </div>

              <!-- Second Row: Location Address -->
              <div class="mb-4">
                <p class="text-sm text-gray-600">{{ location.address || 'No address' }}</p>
              </div>

              <!-- Location Performance Overview -->
              <div v-if="location.metrics" class="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                <div class="bg-gray-50 rounded p-2">
                  <p class="text-xs text-gray-500">Total Slots</p>
                  <p class="text-sm font-semibold text-gray-800">{{ location.metrics.totalSlots || 0 }}</p>
                </div>
                <div class="bg-green-50 rounded p-2">
                  <p class="text-xs text-gray-500">Available</p>
                  <p class="text-sm font-semibold text-green-600">{{ location.metrics.availableSlots || 0 }}</p>
                </div>
                <div class="bg-red-50 rounded p-2">
                  <p class="text-xs text-gray-500">Occupied</p>
                  <p class="text-sm font-semibold text-red-600">{{ location.metrics.occupiedSlots || 0 }}</p>
                </div>
                <div class="bg-blue-50 rounded p-2">
                  <p class="text-xs text-gray-500">Active Parkings</p>
                  <p class="text-sm font-semibold text-blue-600">{{ location.metrics.activeTransactions || 0 }}</p>
                </div>
              </div>

              <!-- Staff Distribution -->
              <div v-if="location.staff" class="flex gap-4 mb-4">
                <div class="flex items-center gap-2">
                  <span class="text-xs text-gray-500">Admins:</span>
                  <span class="text-sm font-semibold text-gray-800">{{ location.staff.admins || 0 }}</span>
                </div>
                <div class="flex items-center gap-2">
                  <span class="text-xs text-gray-500">Drivers:</span>
                  <span class="text-sm font-semibold text-gray-800">{{ location.staff.drivers || 0 }}</span>
                </div>
              </div>

              <!-- Divider -->
              <div class="border-t border-gray-200 my-4"></div>

              <!-- Bottom Row: Action Buttons -->
              <div class="flex flex-wrap gap-2">
                <button 
                  @click.stop="handleLocationQuickAction('slots', location.id)"
                  class="px-3 py-1.5 bg-[var(--primary-color-light)] hover:bg-[var(--primary-color)] hover:text-white text-[var(--primary-color)] rounded text-sm font-medium transition-colors flex-1 min-w-[100px] border border-[var(--primary-color-border)]"
                >
                  View Slots
                </button>
                <button 
                  @click.stop="handleLocationQuickAction('admins', location.id)"
                  class="px-3 py-1.5 bg-green-100 hover:bg-green-200 text-green-700 rounded text-sm font-medium transition-colors flex-1 min-w-[100px]"
                >
                  View Admins
                </button>
                <button 
                  @click.stop="handleLocationQuickAction('drivers', location.id)"
                  class="px-3 py-1.5 bg-purple-100 hover:bg-purple-200 text-purple-700 rounded text-sm font-medium transition-colors flex-1 min-w-[100px]"
                >
                  View Drivers
                </button>
                <button 
                  @click.stop="onLocationClick(location.id)"
                  class="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded text-sm font-medium transition-colors flex-1 min-w-[100px]"
                >
                  View Details
                </button>
              </div>

              <!-- Quick Action Content Area -->
              <div v-if="expandedLocations[location.id] && expandedLocations[location.id].content" class="mt-4 pt-4 border-t border-gray-200">
                <div v-if="expandedLocations[location.id].loading" class="text-center py-4">
                  <div class="inline-block animate-spin rounded-full h-5 w-5 border-b-2 border-blue-500"></div>
                </div>
                <div v-else-if="expandedLocations[location.id].type === 'slots' && expandedLocations[location.id].content.length > 0" class="grid grid-cols-2 md:grid-cols-4 gap-2">
                  <div 
                    v-for="slot in expandedLocations[location.id].content" 
                    :key="slot.Id || slot.id"
                    :class="[
                      'p-2 rounded text-xs',
                      (slot.Status || slot.status || '').toUpperCase() === 'AVAILABLE' ? 'slot-available' :
                      (slot.Status || slot.status || '').toUpperCase() === 'OCCUPIED' ? 'slot-occupied' :
                      'slot-maintenance'
                    ]"
                  >
                    <p class="font-semibold">{{ slot.SlotNumber || slot.slotnumber }}</p>
                    <p>{{ slot.Status || slot.status }}</p>
                  </div>
                </div>
                <div v-else-if="expandedLocations[location.id].type === 'admins' && expandedLocations[location.id].content.length > 0" class="space-y-2">
                  <div 
                    v-for="admin in expandedLocations[location.id].content" 
                    :key="admin.id || admin.Id"
                    class="p-2 bg-gray-50 rounded text-sm"
                  >
                    <p class="font-semibold">{{ admin.fullname || admin.FullName }}</p>
                    <p class="text-xs text-gray-600">{{ admin.email || admin.Email }}</p>
                  </div>
                </div>
                <div v-else-if="expandedLocations[location.id].type === 'drivers' && expandedLocations[location.id].content.length > 0" class="space-y-2">
                  <div 
                    v-for="driver in expandedLocations[location.id].content" 
                    :key="driver.id || driver.Id"
                    class="p-2 bg-gray-50 rounded text-sm"
                  >
                    <p class="font-semibold">{{ driver.fullname || driver.FullName }}</p>
                    <p class="text-xs text-gray-600">{{ driver.email || driver.Email }}</p>
                  </div>
                </div>
                <div v-else class="text-center py-4 text-gray-400 text-sm">
                  No {{ expandedLocations[location.id].type }} found
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Activity Summary Section -->
      <div class="bg-white rounded-xl shadow-sm p-6 mb-8">
        <div class="flex flex-col md:flex-row md:items-center md:justify-between mb-4 gap-4">
          <h2 class="text-xl font-semibold text-gray-800">Activity Summary</h2>
          
          <!-- Filters -->
          <div class="flex flex-wrap gap-3">
            <!-- Location Filter -->
            <select 
              v-model="selectedLocationFilter"
              @change="onLocationFilterChange"
              class="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary-color)]"
            >
              <option value="">All Locations</option>
              <option 
                v-for="location in locations" 
                :key="location.id" 
                :value="location.id"
              >
                {{ location.name }}
              </option>
            </select>

            <!-- Date Filter -->
            <div class="flex gap-2">
              <button
                v-for="filter in dateFilters"
                :key="filter.value"
                @click="onDateFilterChange(filter.value)"
                :class="[
                  'px-3 py-2 rounded-lg text-sm font-medium transition-colors',
                  selectedDateFilter === filter.value
                    ? 'bg-[var(--primary-color)] text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                ]"
              >
                {{ filter.label }}
              </button>
            </div>
          </div>
        </div>

        <!-- Loading State -->
        <div v-if="activityLoading" class="text-center py-8">
          <div class="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-blue-500"></div>
          <p class="mt-2 text-sm text-gray-600">Loading activity data...</p>
        </div>

        <!-- Empty State -->
        <div v-else-if="filteredLocationActivities.length === 0" class="text-center py-8 text-gray-400">
          <p>No activity found for {{ selectedLocationFilter ? 'selected location' : 'selected period' }}</p>
        </div>

        <!-- Activity Cards by Location -->
        <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div 
            v-for="activity in filteredLocationActivities" 
            :key="activity.locationId"
            class="bg-gray-50 rounded-lg p-4 border border-gray-200"
          >
            <h3 class="text-sm font-semibold text-gray-800 mb-3">{{ activity.locationName }}</h3>
            <div class="space-y-2">
              <div class="flex items-center justify-between">
                <span class="text-xs text-gray-600">Check-ins</span>
                <span class="text-lg font-bold text-blue-600">{{ activity.checkins || 0 }}</span>
              </div>
              <div class="flex items-center justify-between">
                <span class="text-xs text-gray-600">Check-outs</span>
                <span class="text-lg font-bold text-green-600">{{ activity.checkouts || 0 }}</span>
              </div>
              <div class="flex items-center justify-between">
                <span class="text-xs text-gray-600">Return Requests</span>
                <span class="text-lg font-bold text-orange-600">{{ activity.returnRequests || 0 }}</span>
              </div>
            </div>

            <!-- Location Slot Summary -->
            <div v-if="activity.slotSummary" class="mt-3 pt-3 border-t border-gray-200">
              <div class="grid grid-cols-3 gap-2 text-xs">
                <div>
                  <p class="text-gray-500">Total</p>
                  <p class="font-semibold text-gray-800">{{ activity.slotSummary.totalSlots || 0 }}</p>
                </div>
                <div>
                  <p class="text-gray-500">Occupied</p>
                  <p class="font-semibold text-red-600">{{ activity.slotSummary.occupiedSlots || 0 }}</p>
                </div>
                <div>
                  <p class="text-gray-500">Available</p>
                  <p class="font-semibold text-green-600">{{ activity.slotSummary.availableSlots || 0 }}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import api from '../services/api'

const router = useRouter()

const loading = ref(false)
const error = ref(null)
const stats = ref({
  totalLocations: 0,
  totalAdmins: 0,
  totalDrivers: 0
})
const locations = ref([])
const activitySummary = ref({
  checkInsToday: 0,
  checkOutsToday: 0,
  returnRequestsToday: 0
})
const locationActivities = ref([])
const activityLoading = ref(false)
const selectedLocationFilter = ref('')
const selectedDateFilter = ref('TODAY')
const dateFilters = [
  { label: 'Today', value: 'TODAY' },
  { label: 'Yesterday', value: 'YESTERDAY' },
  { label: 'Last 7 Days', value: 'LAST_7_DAYS' }
]
// Track expanded state per location (allows multiple locations to be open simultaneously)
const expandedLocations = ref({}) // { [locationId]: { type: 'slots'|'admins'|'drivers', content: [], loading: false } }

// Computed property to filter activities based on selected location
const filteredLocationActivities = computed(() => {
  if (!selectedLocationFilter.value) {
    // Show all locations when "All Locations" is selected
    return locationActivities.value
  }
  // Filter to show only the selected location
  const selectedId = parseInt(selectedLocationFilter.value, 10)
  return locationActivities.value.filter(
    activity => activity.locationId === selectedId
  )
})

onMounted(async () => {
  await loadOwnerDashboard()
})

async function loadOwnerDashboard() {
  loading.value = true
  error.value = null
  
  try {
    await Promise.all([
      loadOwnerStats(),
      loadOwnerLocations(),
      loadOwnerActivitySummary()
    ])
    // Load location activities after locations are loaded
    await loadTodayActivity()
  } catch (err) {
    console.error('Failed to load dashboard:', err)
    error.value = err.response?.data?.message || 'Failed to load dashboard data'
  } finally {
    loading.value = false
  }
}

async function loadOwnerStats() {
  try {
    const response = await api.get('/owner/dashboard/stats')
    if (response.data.success) {
      stats.value = response.data.data
    }
  } catch (err) {
    console.error('Failed to load stats:', err)
    throw err
  }
}

async function loadOwnerLocations() {
  try {
    const response = await api.get('/owner/locations')
    if (response.data.success) {
      locations.value = response.data.data
    }
  } catch (err) {
    console.error('Failed to load locations:', err)
    throw err
  }
}

async function loadOwnerActivitySummary() {
  try {
    const response = await api.get('/owner/dashboard/activity-summary')
    if (response.data.success) {
      activitySummary.value = response.data.data
    }
  } catch (err) {
    console.error('Failed to load activity summary:', err)
    // Don't throw, just log error
  }
}

async function loadTodayActivity() {
  activityLoading.value = true
  try {
    const params = {
      dateFilter: selectedDateFilter.value
    }
    if (selectedLocationFilter.value) {
      params.locationId = selectedLocationFilter.value
    }

    const response = await api.get('/owner/dashboard/activity', { params })
    if (response.data.success) {
      locationActivities.value = response.data.data
      
      // Load slot summary for each location
      await Promise.all(locationActivities.value.map(async (activity) => {
        try {
          const slotResponse = await api.get(`/owner/locations/${activity.locationId}/slot-summary`)
          if (slotResponse.data.success) {
            activity.slotSummary = slotResponse.data.data
          }
        } catch (err) {
          console.error(`Failed to load slot summary for location ${activity.locationId}:`, err)
        }
      }))
    }
  } catch (err) {
    console.error('Failed to load activity:', err)
    locationActivities.value = []
  } finally {
    activityLoading.value = false
  }
}

function onLocationFilterChange() {
  loadTodayActivity()
}

function onDateFilterChange(filterValue) {
  selectedDateFilter.value = filterValue
  loadTodayActivity()
}

async function handleLocationQuickAction(type, locationId) {
  // Initialize location state if it doesn't exist
  if (!expandedLocations.value[locationId]) {
    expandedLocations.value[locationId] = {
      type: null,
      content: null,
      loading: false
    }
  }

  const locationState = expandedLocations.value[locationId]

  // Toggle if same location and type (close it)
  if (locationState.type === type && locationState.content !== null) {
    // Remove the location from expanded state
    delete expandedLocations.value[locationId]
    return
  }

  // Set the type and start loading
  locationState.type = type
  locationState.loading = true
  locationState.content = null

  try {
    let endpoint = ''
    switch (type) {
      case 'slots':
        endpoint = `/owner/locations/${locationId}/slots`
        break
      case 'admins':
        endpoint = `/owner/locations/${locationId}/admins`
        break
      case 'drivers':
        endpoint = `/owner/locations/${locationId}/drivers`
        break
      default:
        return
    }

    const response = await api.get(endpoint)
    if (response.data.success) {
      locationState.content = response.data.data
    } else {
      locationState.content = []
    }
  } catch (err) {
    console.error(`Failed to load ${type} for location ${locationId}:`, err)
    locationState.content = []
  } finally {
    locationState.loading = false
  }
}

function onLocationClick(locationId) {
  router.push(`/owner/locations/${locationId}`)
}
</script>

<style scoped>
.owner-dashboard {
  max-width: 1200px;
  margin: 0 auto;
}

.slot-available {
  background-color: #ecfdf5;
  border: 1px solid #22c55e;
  color: #166534;
}

.slot-occupied {
  background-color: #fef2f2;
  border: 1px solid #ef4444;
  color: #7f1d1d;
}

.slot-maintenance {
  background-color: #fffbeb;
  border: 1px solid #f59e0b;
  color: #92400e;
}
</style>
