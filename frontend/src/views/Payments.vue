<template>
  <div class="payments">
    <h2 class="page-title">Payment Management</h2>
    
    <div class="filters">
      <div class="filter-group">
        <label>Start Date</label>
        <input type="date" v-model="filters.startDate" />
      </div>
      <div class="filter-group">
        <label>End Date</label>
        <input type="date" v-model="filters.endDate" />
      </div>
      <button @click="fetchPayments" class="btn btn-primary">Filter</button>
      <button @click="resetFilters" class="btn btn-secondary">Reset</button>
    </div>
    
    <div v-if="totals" class="summary-card">
      <h3>Summary</h3>
      <div class="summary-stats">
        <div>
          <label>Total Transactions</label>
          <p class="value">{{ totals.totalTransactions }}</p>
        </div>
        <div>
          <label>Total Amount</label>
          <p class="value">${{ totals.totalAmount.toFixed(2) }}</p>
        </div>
      </div>
    </div>
    
    <div v-if="loading" class="loading">Loading payments...</div>
    <div v-if="error" class="error">{{ error }}</div>
    
    <div class="table-container">
      <table class="table">
        <thead>
          <tr>
            <th>Transaction ID</th>
            <th>Vehicle Number</th>
            <th>Customer</th>
            <th>Check-in</th>
            <th>Check-out</th>
            <th>Duration (hours)</th>
            <th>Amount ($)</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="payment in payments" :key="payment.TransactionId">
            <td>{{ payment.TransactionId }}</td>
            <td>{{ payment.VehicleNumber }}</td>
            <td>{{ payment.CustomerName || 'N/A' }}</td>
            <td>{{ formatDate(payment.CheckInTime) }}</td>
            <td>{{ formatDate(payment.CheckOutTime) }}</td>
            <td>{{ payment.duration || 'N/A' }}</td>
            <td>${{ payment.amount.toFixed(2) }}</td>
            <td>
              <span class="badge badge-success">Paid</span>
            </td>
          </tr>
          <tr v-if="payments.length === 0">
            <td colspan="8" class="text-center">No payment records found</td>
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
const payments = ref([])
const totals = ref(null)
const loading = ref(true)
const error = ref('')
const filters = ref({
  startDate: '',
  endDate: ''
})

const locationId = computed(() => authStore.selectedLocation?.Id)

onMounted(async () => {
  await fetchPayments()
})

async function fetchPayments() {
  loading.value = true
  error.value = ''
  try {
    const params = {}
    if (locationId.value) params.locationId = locationId.value
    if (filters.value.startDate) params.startDate = filters.value.startDate
    if (filters.value.endDate) params.endDate = filters.value.endDate
    
    const response = await api.get('/payments/report', { params })
    if (response.data.success) {
      payments.value = response.data.data
      totals.value = response.data.totals
    }
  } catch (err) {
    error.value = 'Failed to load payments'
  } finally {
    loading.value = false
  }
}

function resetFilters() {
  filters.value = {
    startDate: '',
    endDate: ''
  }
  fetchPayments()
}

function formatDate(dateString) {
  if (!dateString) return 'N/A'
  const date = new Date(dateString)
  return date.toLocaleString()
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

.filter-group input {
  padding: 8px;
  border: 1px solid #ddd;
  border-radius: 6px;
}

.summary-card {
  background: white;
  padding: 20px;
  border-radius: 8px;
  margin-bottom: 20px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}

.summary-card h3 {
  margin-bottom: 15px;
}

.summary-stats {
  display: flex;
  gap: 40px;
}

.summary-stats > div {
  display: flex;
  flex-direction: column;
}

.summary-stats label {
  font-size: 14px;
  color: #666;
  margin-bottom: 5px;
}

.summary-stats .value {
  font-size: 24px;
  font-weight: 600;
  color: #333;
}
</style>
