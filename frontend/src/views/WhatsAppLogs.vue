<template>
  <div class="whatsapp-logs p-6">
    <!-- Page Header -->
    <div class="mb-6">
      <h1 class="text-3xl font-bold text-gray-800">WhatsApp Logs</h1>
    </div>

    <!-- Error Banner -->
    <div v-if="error && !loading" class="bg-red-50 border-l-4 border-red-400 text-red-700 px-4 py-3 rounded mb-6">
      <div class="flex items-center">
        <svg class="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
          <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clip-rule="evenodd" />
        </svg>
        <p class="text-sm font-medium">{{ error }}</p>
      </div>
    </div>

    <!-- Filters Section -->
    <div class="bg-white rounded-xl shadow-sm p-6 mb-6">
      <h2 class="text-lg font-semibold text-gray-800 mb-4">Filters</h2>
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <!-- Phone Number Search -->
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-2">Phone Number</label>
          <input 
            v-model="filters.phoneNumber" 
            type="text"
            placeholder="Search by phone number"
            class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            @keyup.enter="applyFilters"
          />
        </div>

        <!-- Message Type -->
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-2">Message Type</label>
          <select 
            v-model="filters.messageType"
            class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
          >
            <option value="">All</option>
            <option value="INCOMING">INCOMING</option>
            <option value="OUTGOING">OUTGOING</option>
          </select>
        </div>

        <!-- Status -->
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-2">Status</label>
          <select 
            v-model="filters.status"
            class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
          >
            <option value="">All</option>
            <option value="SENT">SENT</option>
            <option value="DELIVERED">DELIVERED</option>
            <option value="FAILED">FAILED</option>
          </select>
        </div>

        <!-- Action Buttons -->
        <div class="flex items-end gap-2">
          <button 
            @click="applyFilters" 
            class="flex-1 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-medium transition-colors text-sm"
            :disabled="loading"
          >
            Filter
          </button>
          <button 
            @click="resetFilters" 
            class="flex-1 px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg font-medium transition-colors text-sm"
            :disabled="loading"
          >
            Reset
          </button>
        </div>
      </div>
    </div>

    <!-- Main Content Card -->
    <div class="bg-white rounded-xl shadow-sm overflow-hidden">
      <!-- Loading Skeleton -->
      <div v-if="loading" class="p-6">
        <div class="space-y-4">
          <div v-for="i in 5" :key="i" class="flex items-center space-x-4 animate-pulse">
            <div class="h-4 bg-gray-200 rounded flex-1"></div>
            <div class="h-4 bg-gray-200 rounded w-32"></div>
            <div class="h-4 bg-gray-200 rounded w-24"></div>
            <div class="h-4 bg-gray-200 rounded w-40"></div>
            <div class="h-4 bg-gray-200 rounded w-28"></div>
            <div class="h-4 bg-gray-200 rounded w-20"></div>
          </div>
        </div>
      </div>

      <!-- Table -->
      <div v-else class="overflow-x-auto">
        <table class="w-full">
          <thead class="bg-gray-50 border-b border-gray-200 sticky top-0 z-10">
            <tr>
              <th class="text-left py-3 px-4 text-xs font-semibold text-gray-600 uppercase tracking-wider">Date & Time</th>
              <th class="text-left py-3 px-4 text-xs font-semibold text-gray-600 uppercase tracking-wider">Phone Number</th>
              <th class="text-left py-3 px-4 text-xs font-semibold text-gray-600 uppercase tracking-wider">Type</th>
              <th class="text-left py-3 px-4 text-xs font-semibold text-gray-600 uppercase tracking-wider">Message</th>
              <th class="text-left py-3 px-4 text-xs font-semibold text-gray-600 uppercase tracking-wider">Vehicle</th>
              <th class="text-left py-3 px-4 text-xs font-semibold text-gray-600 uppercase tracking-wider">Status</th>
            </tr>
          </thead>
          <tbody>
            <!-- Empty State -->
            <tr v-if="logs.length === 0">
              <td colspan="6" class="py-12 text-center">
                <div class="flex flex-col items-center justify-center">
                  <svg class="w-12 h-12 text-gray-400 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <p class="text-gray-500 text-sm font-medium">No logs found</p>
                  <p class="text-gray-400 text-xs mt-1">Try adjusting your filters</p>
                </div>
              </td>
            </tr>

            <!-- Log Rows -->
            <tr 
              v-for="(log, index) in paginatedLogs" 
              :key="log.logId"
              :class="[
                'border-b border-gray-100 transition-colors',
                index % 2 === 0 ? 'bg-white' : 'bg-gray-50',
                'hover:bg-blue-50'
              ]"
            >
              <td class="py-3 px-4 text-sm text-gray-600">
                {{ formatDateTime(log.dateTime) }}
              </td>
              <td class="py-3 px-4 text-sm text-gray-800 font-medium">
                {{ log.phoneNumber }}
              </td>
              <td class="py-3 px-4 text-sm">
                <span :class="getMessageTypeClass(log.type)" class="px-2 py-1 rounded-full text-xs font-medium">
                  {{ log.type }}
                </span>
              </td>
              <td class="py-3 px-4 text-sm text-gray-600 max-w-xs">
                <div 
                  class="truncate" 
                  :title="log.message"
                >
                  {{ log.message || '—' }}
                </div>
              </td>
              <td class="py-3 px-4 text-sm text-gray-600">
                {{ log.vehicle || '—' }}
              </td>
              <td class="py-3 px-4 text-sm">
                <span :class="getStatusClass(log.status)" class="px-2 py-1 rounded-full text-xs font-medium">
                  {{ log.status }}
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Pagination -->
      <div v-if="!loading && logs.length > 0" class="flex items-center justify-between px-6 py-4 border-t border-gray-200 bg-gray-50">
        <div class="text-sm text-gray-600">
          Showing {{ ((currentPage - 1) * itemsPerPage) + 1 }} to {{ Math.min(currentPage * itemsPerPage, totalLogs) }} of {{ totalLogs }} logs
        </div>
        <div class="flex gap-2">
          <button 
            @click="currentPage--"
            :disabled="currentPage === 1"
            class="px-3 py-1.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Previous
          </button>
          <span class="px-3 py-1.5 text-sm font-medium text-gray-700">
            Page {{ currentPage }} of {{ totalPages }}
          </span>
          <button 
            @click="currentPage++"
            :disabled="currentPage === totalPages"
            class="px-3 py-1.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import api from '../services/api'

const logs = ref([])
const loading = ref(true)
const error = ref('')
const currentPage = ref(1)
const itemsPerPage = 50
const totalLogs = ref(0)

const filters = ref({
  phoneNumber: '',
  messageType: '',
  status: ''
})

// Computed properties
const totalPages = computed(() => Math.ceil(totalLogs.value / itemsPerPage))

const paginatedLogs = computed(() => {
  return logs.value
})

// Methods
async function fetchLogs() {
  loading.value = true
  error.value = ''
  currentPage.value = 1

  try {
    const params = {
      page: currentPage.value,
      limit: itemsPerPage
    }

    if (filters.value.phoneNumber) {
      params.phone = filters.value.phoneNumber
    }
    if (filters.value.messageType) {
      params.messageType = filters.value.messageType
    }
    if (filters.value.status) {
      params.status = filters.value.status
    }

    const response = await api.get('/whatsapp-logs', { params })
    
    if (response.data.success) {
      logs.value = response.data.data || []
      totalLogs.value = response.data.pagination?.total || 0
    } else {
      error.value = response.data.message || 'Failed to load logs'
      logs.value = []
      totalLogs.value = 0
    }
  } catch (err) {
    console.error('Fetch logs error:', err)
    error.value = err.response?.data?.message || 'Failed to load WhatsApp logs'
    logs.value = []
    totalLogs.value = 0
  } finally {
    loading.value = false
  }
}

function applyFilters() {
  currentPage.value = 1
  fetchLogs()
}

function resetFilters() {
  filters.value = {
    phoneNumber: '',
    messageType: '',
    status: ''
  }
  currentPage.value = 1
  fetchLogs()
}

// Watch for page changes
watch(currentPage, () => {
  fetchLogs()
})

function formatDateTime(dateString) {
  if (!dateString) return '—'
  try {
    const date = new Date(dateString)
    return date.toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    })
  } catch (e) {
    return '—'
  }
}

function getMessageTypeClass(type) {
  const classes = {
    'INCOMING': 'bg-gray-100 text-gray-700',
    'OUTGOING': 'bg-purple-100 text-purple-700'
  }
  return classes[type] || 'bg-gray-100 text-gray-700'
}

function getStatusClass(status) {
  const classes = {
    'SENT': 'bg-blue-100 text-blue-700',
    'DELIVERED': 'bg-green-100 text-green-700',
    'FAILED': 'bg-red-100 text-red-700',
    'PENDING': 'bg-yellow-100 text-yellow-700'
  }
  return classes[status] || 'bg-gray-100 text-gray-700'
}

onMounted(async () => {
  await fetchLogs()
})
</script>

<style scoped>
.whatsapp-logs {
  min-height: calc(100vh - 4rem);
}
</style>
