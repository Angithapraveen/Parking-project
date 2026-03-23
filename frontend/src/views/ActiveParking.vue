<template>
  <div class="active-parking">
    <h2 class="page-title">Active Parking</h2>
    
    <div v-if="loading" class="loading">Loading active parking...</div>
    <div v-if="error" class="error">{{ error }}</div>
    
    <div class="table-container">
      <table class="table">
        <thead>
          <tr>
            <th>Vehicle Number</th>
            <th>Customer Name</th>
            <th>Customer Phone</th>
            <th>Driver</th>
            <th>Slot</th>
            <th>Location</th>
            <th>Check-in Time</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="txn in activeParking" :key="txn.Id">
            <td>{{ txn.VehicleNumber }}</td>
            <td>{{ txn.CustomerName || 'N/A' }}</td>
            <td>{{ txn.CustomerPhone }}</td>
            <td>{{ txn.DriverName }}</td>
            <td>{{ txn.SlotNumber }}</td>
            <td>{{ txn.LocationName }}</td>
            <td>{{ formatDate(txn.CheckInTime) }}</td>
            <td>
              <button @click="viewDetails(txn)" class="btn btn-secondary" style="margin-right: 8px;">View</button>
              <button @click="checkout(txn)" class="btn btn-success">Checkout</button>
            </td>
          </tr>
          <tr v-if="activeParking.length === 0">
            <td colspan="8" class="text-center">No active parking found</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { useAuthStore } from '../stores/auth'
import api from '../services/api'

const authStore = useAuthStore()
const activeParking = ref([])
const loading = ref(true)
const error = ref('')

const locationId = computed(() => authStore.selectedLocation?.Id)

onMounted(async () => {
  await fetchActiveParking()
})

async function fetchActiveParking() {
  loading.value = true
  error.value = ''
  try {
    const params = locationId.value ? { locationId: locationId.value } : {}
    const response = await api.get('/transactions/active', { params })
    if (response.data.success) {
      activeParking.value = response.data.data
    }
  } catch (err) {
    error.value = 'Failed to load active parking'
  } finally {
    loading.value = false
  }
}

function formatDate(dateString) {
  if (!dateString) return 'N/A'
  const date = new Date(dateString)
  return date.toLocaleString()
}

function viewDetails(txn) {
  alert(`Transaction Details:\n\nVehicle: ${txn.VehicleNumber}\nCustomer: ${txn.CustomerName}\nDriver: ${txn.DriverName}\nSlot: ${txn.SlotNumber}\nCheck-in: ${formatDate(txn.CheckInTime)}`)
}

async function checkout(txn) {
  if (!confirm(`Checkout vehicle ${txn.VehicleNumber}?`)) {
    return
  }
  
  try {
    await api.post(`/transactions/${txn.Id}/checkout`)
    await fetchActiveParking()
    alert('Vehicle checked out successfully!')
  } catch (err) {
    error.value = err.response?.data?.message || 'Failed to checkout vehicle'
  }
}
</script>

<style scoped>
.table-container {
  overflow-x: auto;
}
</style>
