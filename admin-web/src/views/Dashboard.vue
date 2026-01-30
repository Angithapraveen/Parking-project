<template>
  <div class="dashboard">
    <!-- Page Title -->
    <div class="flex items-center justify-between mb-4">
      <h1 class="text-2xl font-bold text-gray-800">Dashboard</h1>
      
    </div>

    <!-- No Location Message -->
    <div v-if="authStore.userLocations.length === 0" class="bg-yellow-50 border border-yellow-200 text-yellow-800 px-4 py-3 rounded-lg">
      <p class="font-medium">No location was assigned to you</p>
      <p class="text-sm mt-1">Please contact your administrator to assign a location.</p>
    </div>

    <!-- Loading State -->
    <div v-else-if="dashboardStore.loading" class="text-center py-8">
      <div class="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
      <p class="mt-2 text-sm text-gray-600">Loading dashboard data...</p>
    </div>

    <!-- Error State -->
    <div v-else-if="dashboardStore.error" class="bg-red-50 border border-red-200 text-red-700 px-4 py-2 rounded-lg mb-4 text-sm">
      {{ dashboardStore.error }}
    </div>

    <!-- Dashboard Content -->
    <div v-else class="space-y-4">
      <!-- Stat Cards -->
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Available Slots"
          :value="dashboardStore.stats.availableSlots"
          color="green"
          icon="available"
        />
        <StatCard
          title="Occupied Slots"
          :value="dashboardStore.stats.occupiedSlots"
          color="red"
          icon="occupied"
        />
        <StatCard
          title="Active Parkings"
          :value="dashboardStore.stats.activeParkings"
          color="yellow"
          icon="active"
        />
        <StatCard
          title="Total Vehicles"
          :value="dashboardStore.stats.totalVehicles"
          color="purple"
          icon="vehicles"
        />
      </div>

      <!-- 2-Column Layout -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <!-- LEFT COLUMN -->
        <div class="space-y-5">
          <!-- Parking Status Section -->
          <div class="bg-white rounded-lg shadow-sm p-5">
            <h2 class="text-lg font-bold text-gray-800 mb-4">Parking Status</h2>
            
            <!-- Grouped by Floor -->
            <div class="space-y-4">
              <div 
                v-for="floor in groupedByFloor" 
                :key="floor.floorNo"
                class="border border-gray-200 rounded-lg p-4 bg-gray-50"
              >
                <h3 class="text-sm font-medium text-gray-600 mb-3 pb-2 border-b border-gray-200">
                  {{ getFloorLabel(floor.floorNo) }}
                </h3>
                <div class="grid grid-cols-3 gap-4">
                  <!-- Available Slots -->
                  <div>
                    <h4 class="text-xs font-semibold text-gray-700 mb-2.5">
                      Available ({{ floor.available.length }})
                    </h4>
                    <div class="space-y-1.5 max-h-48 overflow-y-auto">
                      <ParkingSlotCard 
                        v-for="slot in floor.available" 
                        :key="slot.id || slot.Id" 
                        :slot="slot" 
                      />
                      <p v-if="floor.available.length === 0" class="text-gray-400 text-xs text-center py-3">
                        None
                      </p>
                    </div>
                  </div>
                  
                  <!-- Occupied Slots -->
                  <div>
                    <h4 class="text-xs font-semibold text-gray-700 mb-2.5">
                      Occupied ({{ floor.occupied.length }})
                    </h4>
                    <div class="space-y-1.5 max-h-48 overflow-y-auto">
                      <ParkingSlotCard 
                        v-for="slot in floor.occupied" 
                        :key="slot.id || slot.Id" 
                        :slot="slot" 
                      />
                      <p v-if="floor.occupied.length === 0" class="text-gray-400 text-xs text-center py-3">
                        None
                      </p>
                    </div>
                  </div>
                  
                  <!-- Maintenance Slots -->
                  <div>
                    <h4 class="text-xs font-semibold text-gray-700 mb-2.5">
                      Maintenance ({{ floor.maintenance.length }})
                    </h4>
                    <div class="space-y-1.5 max-h-48 overflow-y-auto">
                      <ParkingSlotCard 
                        v-for="slot in floor.maintenance" 
                        :key="slot.id || slot.Id" 
                        :slot="slot" 
                      />
                      <p v-if="floor.maintenance.length === 0" class="text-gray-400 text-xs text-center py-3">
                        None
                      </p>
                    </div>
                  </div>
                </div>
              </div>
              <p v-if="groupedByFloor.length === 0" class="text-gray-400 text-sm text-center py-8">
                No slots available
              </p>
            </div>
          </div>
    
          <!-- Active Drivers Section -->
          <div class="bg-white rounded-lg shadow-sm p-5">
            <div class="flex items-center justify-between mb-4">
              <h2 class="text-lg font-bold text-gray-800">Active Drivers</h2>
              <span class="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-semibold">
                {{ activeDrivers.length }}
              </span>
            </div>
            <div class="space-y-2.5 max-h-96 overflow-y-auto">
              <div 
                v-for="driver in activeDrivers" 
                :key="driver.driverId || driver.DriverId || driver.id"
                class="border border-gray-200 rounded-lg p-3.5 hover:bg-gray-50 transition-colors"
              >
                <div class="flex items-center justify-between gap-3">
                  <div class="flex-1 min-w-0">
                    <p class="text-sm font-semibold text-gray-800">
                      {{ driver.driverName || driver.DriverName || driver.fullname || 'N/A' }}
                    </p>
                    <p class="text-xs text-gray-600 mt-1.5">
                      {{ driver.driverPhone || driver.DriverPhone || driver.phonenumber || 'N/A' }}
                    </p>
                    <p v-if="driver.slotNumber || driver.SlotNumber" class="text-xs text-gray-500 mt-1">
                      Slot: {{ driver.slotNumber || driver.SlotNumber }}
                    </p>
                  </div>
                  <span 
                    :class="[
                      'inline-flex items-center px-2.5 py-1 rounded text-xs font-medium flex-shrink-0',
                      (driver.slotNumber || driver.SlotNumber) 
                        ? 'bg-green-100 text-green-700' 
                        : 'bg-gray-100 text-gray-600'
                    ]"
                  >
                    {{ driver.status || ((driver.slotNumber || driver.SlotNumber) ? 'Active' : 'Available') }}
                  </span>
                </div>
              </div>
              <p v-if="activeDrivers.length === 0" class="text-gray-400 text-sm text-center py-6">
                No active drivers
              </p>
            </div>
          </div>
        </div>

        <!-- RIGHT COLUMN -->
        <div class="space-y-5">
          <!-- Return Requests Section -->
          <div class="bg-white rounded-lg shadow-sm p-5">
            <div class="flex items-center justify-between mb-4">
              <h2 class="text-lg font-bold text-gray-800">Return Requests</h2>
              <span class="px-3 py-1 bg-yellow-100 text-yellow-700 rounded-full text-xs font-semibold">
                {{ returnRequests.length }}
              </span>
            </div>
            <div class="space-y-3 max-h-96 overflow-y-auto">
              <div 
                v-for="request in returnRequests" 
                :key="request.id"
                class="border border-yellow-200 bg-yellow-50 rounded-lg p-4 hover:shadow-md transition-shadow"
              >
                <div class="flex items-center justify-between gap-4">
                  <div class="flex-1 space-y-2.5">
                    <!-- Primary: Vehicle & Model -->
                    <div class="space-y-1">
                      <div class="flex items-baseline gap-2">
                        <span class="text-xs font-medium text-gray-500">Vehicle:</span>
                        <span class="text-sm font-semibold text-gray-800">{{ request.vehicle_number || '—' }}</span>
                      </div>
                      <div v-if="request.model" class="flex items-baseline gap-2">
                        <span class="text-xs font-medium text-gray-500">Model:</span>
                        <span class="text-sm text-gray-700">{{ request.model }}</span>
                      </div>
                    </div>
                    
                    <!-- Secondary: Customer & Mobile -->
                    <div v-if="request.customer_name || request.customer_phone" class="space-y-1 pt-1.5 border-t border-yellow-200">
                      <div v-if="request.customer_name" class="flex items-baseline gap-2">
                        <span class="text-xs font-medium text-gray-500">Customer:</span>
                        <span class="text-sm text-gray-700">{{ request.customer_name }}</span>
                      </div>
                      <div v-if="request.customer_phone" class="flex items-baseline gap-2">
                        <span class="text-xs font-medium text-gray-500">Mobile:</span>
                        <span class="text-sm text-gray-700">{{ request.customer_phone }}</span>
                      </div>
                    </div>
                    
                    <!-- Tertiary: Slot & Requested Time -->
                    <div v-if="request.slot_number || request.requested_at" class="space-y-1 pt-1.5 border-t border-yellow-200">
                      <div v-if="request.slot_number" class="flex items-baseline gap-2">
                        <span class="text-xs font-medium text-gray-500">Slot:</span>
                        <span class="text-xs text-gray-600 font-medium">{{ request.slot_number }}</span>
                      </div>
                      <div v-if="request.requested_at" class="flex items-baseline gap-2">
                        <span class="text-xs font-medium text-gray-500">Requested:</span>
                        <span class="text-xs text-gray-600">{{ formatDate(request.requested_at) }}</span>
                      </div>
                    </div>
                  </div>
                  
                  <!-- Approve Button -->
                  <button 
                    @click="handleApproveReturn(request.id)"
                    class="px-4 py-2 bg-green-500 text-white rounded-md hover:bg-green-600 transition-colors text-sm font-medium flex-shrink-0 self-center"
                    :disabled="approving"
                  >
                    Approve
                  </button>
                </div>
              </div>
              <p v-if="returnRequests.length === 0" class="text-gray-400 text-sm text-center py-6">
                No pending return requests
              </p>
            </div>
          </div>

          <!-- Recent Transactions Section -->
          <div class="bg-white rounded-lg shadow-sm p-5">
            <div class="flex items-center justify-between mb-4">
              <h2 class="text-lg font-bold text-gray-800">Recent Transactions</h2>
              <router-link to="/transactions" class="text-blue-600 hover:text-blue-700 text-sm font-medium">
                View All →
              </router-link>
            </div>
            <div class="overflow-x-auto">
              <table class="w-full">
                <thead>
                  <tr class="border-b border-gray-200 bg-gray-50">
                    <th class="text-left py-2.5 px-4 text-xs font-semibold text-gray-600">Vehicle</th>
                    <th class="text-left py-2.5 px-4 text-xs font-semibold text-gray-600">Driver</th>
                    <th class="text-left py-2.5 px-4 text-xs font-semibold text-gray-600">Location</th>
                    <th class="text-left py-2.5 px-4 text-xs font-semibold text-gray-600">Check-In</th>
                  </tr>
                </thead>
                <tbody>
                  <tr 
                    v-for="txn in dashboardStore.transactions.slice(0, 5)" 
                    :key="txn.id || txn.Id"
                    class="border-b border-gray-100 hover:bg-gray-50 transition-colors"
                  >
                    <td class="py-2.5 px-4 text-sm font-medium text-gray-800">{{ txn.vehiclenumber || txn.VehicleNumber }}</td>
                    <td class="py-2.5 px-4 text-sm text-gray-700">{{ txn.drivername || txn.DriverName || 'N/A' }}</td>
                    <td class="py-2.5 px-4 text-sm text-gray-700">{{ txn.locationname || txn.LocationName || 'N/A' }}</td>
                    <td class="py-2.5 px-4 text-sm text-gray-600">{{ formatDate(txn.checkintime || txn.CheckInTime) }}</td>
                  </tr>
                  <tr v-if="dashboardStore.transactions.length === 0">
                    <td colspan="4" class="py-6 text-center text-gray-400 text-sm">
                      No recent transactions
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useDashboardStore } from '../stores/dashboard'
import { useAuthStore } from '../stores/auth'
import StatCard from '../components/StatCard.vue'
import ParkingSlotCard from '../components/ParkingSlotCard.vue'
import api from '../services/api'
import { useToast } from 'vue-toastification'

const router = useRouter()
const dashboardStore = useDashboardStore()
const authStore = useAuthStore()
const toast = useToast()

const activeDrivers = ref([])
const returnRequests = ref([])
const approving = ref(false)

// Helper function to get floor label
function getFloorLabel(floorNo) {
  if (floorNo === 0) return 'Ground Floor'
  if (floorNo > 0) {
    const ordinal = floorNo === 1 ? 'st' : floorNo === 2 ? 'nd' : floorNo === 3 ? 'rd' : 'th'
    return `${floorNo}${ordinal} Floor`
  }
  return `Basement ${Math.abs(floorNo)}`
}

// Computed: Group slots by floor
const groupedByFloor = computed(() => {
  const floorMap = new Map()
  
  dashboardStore.slots.forEach(slot => {
    const floorNo = slot.floorno !== undefined ? slot.floorno : (slot.FloorNo !== undefined ? slot.FloorNo : 0)
    const status = slot.status || slot.Status
    
    if (!floorMap.has(floorNo)) {
      floorMap.set(floorNo, {
        floorNo,
        available: [],
        occupied: [],
        maintenance: []
      })
    }
    
    const floorGroup = floorMap.get(floorNo)
    if (status === 'AVAILABLE') {
      floorGroup.available.push(slot)
    } else if (status === 'OCCUPIED') {
      floorGroup.occupied.push(slot)
    } else if (status === 'MAINTENANCE') {
      floorGroup.maintenance.push(slot)
    }
  })
  
  // Sort floors: Basement (negative) first, then Ground (0), then positive floors
  return Array.from(floorMap.values()).sort((a, b) => {
    if (a.floorNo < 0 && b.floorNo < 0) return a.floorNo - b.floorNo // Basement: -5, -4, -3...
    if (a.floorNo < 0) return -1 // Basement before Ground/positive
    if (b.floorNo < 0) return 1
    return a.floorNo - b.floorNo // Ground and positive floors: 0, 1, 2...
  })
})

onMounted(async () => {
  // Wait for user locations to be loaded
  if (authStore.userLocations.length === 0) {
    await authStore.fetchUserLocations()
  }
  
  // Auto-select first location if none selected
  if (authStore.userLocations.length > 0 && !authStore.selectedLocationId) {
    authStore.setSelectedLocationId(authStore.userLocations[0].id)
  }
  
  // Load dashboard data with the selected location
  await refreshDashboard()
})

// Watch for location changes
watch(() => authStore.selectedLocationId, async () => {
  await refreshDashboard()
})

async function refreshDashboard() {
  const locationId = authStore.selectedLocationId || null
  await Promise.all([
    dashboardStore.refreshAll(locationId),
    fetchActiveDrivers(locationId),
    fetchReturnRequests(locationId)
  ])
}

async function fetchActiveDrivers(locationId) {
  try {
    if (!locationId) {
      activeDrivers.value = []
      return
    }
    const params = { locationId }
    const response = await api.get('/dashboard/active-drivers', { params })
    if (response.data.success) {
      // Map API response fields correctly
      activeDrivers.value = response.data.data.map(driver => ({
        driverId: driver.driverId || driver.DriverId || driver.id,
        driverName: driver.driverName || driver.DriverName || driver.fullname,
        driverPhone: driver.driverPhone || driver.DriverPhone || driver.phonenumber,
        slotNumber: driver.slotNumber || driver.SlotNumber || null,
        status: driver.status || (driver.slotNumber || driver.SlotNumber ? 'Active' : 'Available'),
        isActive: driver.isActive !== undefined ? driver.isActive : driver.IsActive
      }))
    }
  } catch (error) {
    console.error('Fetch active drivers error:', error)
    activeDrivers.value = []
  }
}

async function fetchReturnRequests(locationId) {
  try {
    if (!locationId) {
      returnRequests.value = []
      return
    }
    const params = { locationId }
    const response = await api.get('/whatsapp/return-requests', { params })
    if (response.data.success) {
      // Use API response keys directly (snake_case format)
      returnRequests.value = response.data.data.map(request => ({
        id: request.id,
        vehicle_number: request.vehicle_number,
        model: request.model,
        customer_name: request.customer_name,
        customer_phone: request.customer_phone,
        slot_number: request.slot_number,
        requested_at: request.requested_at
      }))
    }
  } catch (error) {
    console.error('Fetch return requests error:', error)
    returnRequests.value = []
  }
}

async function handleApproveReturn(transactionId) {
  try {
    approving.value = true
    const response = await api.post(`/transactions/${transactionId}/approve-return`)
    if (response.data.success) {
      toast.success('Return request approved successfully')
      await fetchReturnRequests(authStore.selectedLocationId)
      await refreshDashboard()
    } else {
      toast.error(response.data.message || 'Failed to approve return request')
    }
  } catch (error) {
    toast.error(error.response?.data?.message || 'Failed to approve return request')
  } finally {
    approving.value = false
  }
}


function formatDate(dateString) {
  if (!dateString) return 'N/A'
  const date = new Date(dateString)
  return date.toLocaleString('en-US', { 
    month: 'short', 
    day: 'numeric', 
    hour: '2-digit', 
    minute: '2-digit' 
  })
}
</script>

<style scoped>
.dashboard {
  padding: 0;
}
</style>
