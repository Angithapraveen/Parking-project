<template>
  <div class="history">
    <h2 class="page-title">Parking History & Reports</h2>
    
    <div class="filters">
      <div class="filter-group">
        <label>Start Date</label>
        <input type="date" v-model="filters.startDate" />
      </div>
      <div class="filter-group">
        <label>End Date</label>
        <input type="date" v-model="filters.endDate" />
      </div>
      <div class="filter-group">
        <label>Status</label>
        <select v-model="filters.status">
          <option value="">All</option>
          <option value="ACTIVE">Active</option>
          <option value="COMPLETED">Completed</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
      </div>
      <button @click="fetchHistory" class="btn btn-primary">Filter</button>
      <button @click="resetFilters" class="btn btn-secondary">Reset</button>
    </div>
    
    <div v-if="loading" class="loading">Loading history...</div>
    <div v-if="error" class="error">{{ error }}</div>
    
    <div class="table-container">
      <table class="table">
        <thead>
          <tr>
            <th>Vehicle Number</th>
            <th>Customer</th>
            <th>Driver</th>
            <th>Slot</th>
            <th>Location</th>
            <th>Check-in</th>
            <th>Check-out</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="txn in history" :key="txn.Id">
            <td>{{ txn.VehicleNumber }}</td>
            <td>{{ txn.CustomerName || 'N/A' }}</td>
            <td>{{ txn.DriverName }}</td>
            <td>{{ txn.SlotNumber }}</td>
            <td>{{ txn.LocationName }}</td>
            <td>{{ formatDate(txn.CheckInTime) }}</td>
            <td>{{ formatDate(txn.CheckOutTime) }}</td>
            <td>
              <span :class="`badge badge-${getStatusClass(txn.Status)}`">
                {{ txn.Status }}
              </span>
            </td>
          </tr>
          <tr v-if="history.length === 0">
            <td colspan="8" class="text-center">No history found</td>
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
const history = ref([])
const loading = ref(true)
const error = ref('')
const filters = ref({
  startDate: '',
  endDate: '',
  status: ''
})

const locationId = computed(() => authStore.selectedLocation?.Id)

onMounted(async () => {
  await fetchHistory()
})

async function fetchHistory() {
  loading.value = true
  error.value = ''
  try {
    const params = {}
    if (locationId.value) params.locationId = locationId.value
    if (filters.value.startDate) params.startDate = filters.value.startDate
    if (filters.value.endDate) params.endDate = filters.value.endDate
    if (filters.value.status) params.status = filters.value.status
    
    const response = await api.get('/transactions', { params })
    if (response.data.success) {
      history.value = response.data.data
    }
  } catch (err) {
    error.value = 'Failed to load history'
  } finally {
    loading.value = false
  }
}

function resetFilters() {
  filters.value = {
    startDate: '',
    endDate: '',
    status: ''
  }
  fetchHistory()
}

function formatDate(dateString) {
  if (!dateString) return 'N/A'
  const date = new Date(dateString)
  return date.toLocaleString()
}

function getStatusClass(status) {
  const statusMap = {
    'ACTIVE': 'info',
    'COMPLETED': 'success',
    'CANCELLED': 'danger'
  }
  return statusMap[status] || 'warning'
}
</script>

<style scoped>
.filters {
  display: flex;
  gap: 15px;
  margin-bottom: 20px;
  flex-wrap: wrap;
  align-items: flex-end;
}

.filter-group {
  display: flex;
  flex-direction: column;
}

.filter-group label {
  margin-bottom: 5px;
  font-size: 14px;
}

.filter-group input,
.filter-group select {
  padding: 8px;
  border: 1px solid #ddd;
  border-radius: 6px;
}
</style>
