<template>
  <div class="return-requests p-6">
    <!-- Page Header -->
    <div class="mb-6">
      <h1 class="text-3xl font-bold text-gray-800">Return Requests</h1>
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

    <!-- Main Content Card -->
    <div class="bg-white rounded-xl shadow-sm overflow-hidden">
      <!-- Loading Skeleton -->
      <div v-if="loading" class="p-6">
        <div class="space-y-4">
          <div v-for="i in 5" :key="i" class="flex items-center space-x-4 animate-pulse">
            <div class="h-4 bg-gray-200 rounded flex-1"></div>
            <div class="h-4 bg-gray-200 rounded w-32"></div>
            <div class="h-4 bg-gray-200 rounded w-24"></div>
            <div class="h-4 bg-gray-200 rounded w-28"></div>
            <div class="h-4 bg-gray-200 rounded w-32"></div>
            <div class="h-4 bg-gray-200 rounded w-24"></div>
            <div class="h-4 bg-gray-200 rounded w-20"></div>
            <div class="h-4 bg-gray-200 rounded w-24"></div>
            <div class="h-4 bg-gray-200 rounded w-20"></div>
          </div>
        </div>
      </div>

      <!-- Table -->
      <div v-else class="overflow-x-auto">
        <table class="w-full">
          <thead class="bg-gray-50 border-b border-gray-200 sticky top-0 z-10">
            <tr>
              <th class="text-left py-3 px-4 text-xs font-semibold text-gray-600 uppercase tracking-wider">Request Time</th>
              <th class="text-left py-3 px-4 text-xs font-semibold text-gray-600 uppercase tracking-wider">Vehicle Number</th>
              <th class="text-left py-3 px-4 text-xs font-semibold text-gray-600 uppercase tracking-wider">Vehicle Model</th>
              <th class="text-left py-3 px-4 text-xs font-semibold text-gray-600 uppercase tracking-wider">Customer Name</th>
              <th class="text-left py-3 px-4 text-xs font-semibold text-gray-600 uppercase tracking-wider">Customer Phone</th>
              <th class="text-left py-3 px-4 text-xs font-semibold text-gray-600 uppercase tracking-wider">Slot / Floor</th>
              <th class="text-left py-3 px-4 text-xs font-semibold text-gray-600 uppercase tracking-wider">Driver Name</th>
              <th class="text-left py-3 px-4 text-xs font-semibold text-gray-600 uppercase tracking-wider">Status</th>
              <th class="text-left py-3 px-4 text-xs font-semibold text-gray-600 uppercase tracking-wider">Action</th>
            </tr>
          </thead>
          <tbody>
            <!-- Empty State -->
            <tr v-if="returnRequests.length === 0">
              <td colspan="9" class="py-12 text-center">
                <div class="flex flex-col items-center justify-center">
                  <svg class="w-12 h-12 text-gray-400 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <p class="text-gray-500 text-sm font-medium">No return requests</p>
                </div>
              </td>
            </tr>

            <!-- Request Rows -->
            <tr 
              v-for="(request, index) in returnRequests" 
              :key="request.id"
              :class="[
                'border-b border-gray-100 transition-colors',
                index % 2 === 0 ? 'bg-white' : 'bg-gray-50',
                'hover:bg-blue-50'
              ]"
            >
              <td class="py-3 px-4 text-sm text-gray-600">
                {{ formatDateTime(request.requested_at) }}
              </td>
              <td class="py-3 px-4 text-sm text-gray-800 font-medium">
                {{ request.vehicle_number || '—' }}
              </td>
              <td class="py-3 px-4 text-sm text-gray-600">
                {{ request.model || '—' }}
              </td>
              <td class="py-3 px-4 text-sm text-gray-600">
                {{ request.customer_name || '—' }}
              </td>
              <td class="py-3 px-4 text-sm text-gray-600">
                {{ request.customer_phone || '—' }}
              </td>
              <td class="py-3 px-4 text-sm text-gray-600">
                <div class="flex flex-col">
                  <span v-if="request.slot_number">{{ request.slot_number }}</span>
                  <span v-if="request.floor_no !== null && request.floor_no !== undefined" class="text-xs text-gray-500">
                    {{ getFloorLabel(request.floor_no) }}
                  </span>
                  <span v-if="!request.slot_number && (request.floor_no === null || request.floor_no === undefined)" class="text-gray-400">—</span>
                </div>
              </td>
              <td class="py-3 px-4 text-sm text-gray-600">
                {{ request.driver_name || '—' }}
              </td>
              <td class="py-3 px-4 text-sm">
                <span :class="getStatusClass(request.status)" class="px-2 py-1 rounded-full text-xs font-medium">
                  {{ request.status || 'PENDING' }}
                </span>
              </td>
              <td class="py-3 px-4 text-sm">
                <button
                  v-if="request.return_requested !== false && (request.status || 'PENDING') === 'PENDING'"
                  @click="openApproveModal(request)"
                  class="px-3 py-1.5 bg-green-500 hover:bg-green-600 text-white rounded-lg text-xs font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  :disabled="approving"
                >
                  Approve
                </button>
                <span v-else class="text-gray-400 text-xs">—</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Approve Confirmation Modal -->
    <div v-if="showApproveModal" class="modal-overlay" @click="closeApproveModal">
      <div class="modal-content" @click.stop>
        <div class="modal-header mb-6">
          <h3 class="text-xl font-semibold text-gray-800">Approve Return Request</h3>
          <p class="text-sm text-gray-500 mt-1">Are you sure you want to approve this return request?</p>
        </div>

        <div v-if="selectedRequest" class="mb-6 p-4 bg-gray-50 rounded-lg">
          <div class="space-y-2 text-sm">
            <div class="flex justify-between">
              <span class="text-gray-600">Vehicle:</span>
              <span class="font-medium text-gray-800">{{ selectedRequest.vehicle_number }}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-gray-600">Customer:</span>
              <span class="font-medium text-gray-800">{{ selectedRequest.customer_name }}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-gray-600">Slot:</span>
              <span class="font-medium text-gray-800">{{ selectedRequest.slot_number || '—' }}</span>
            </div>
          </div>
        </div>

        <div class="modal-footer">
          <button
            type="button"
            @click="closeApproveModal"
            class="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg font-medium transition-colors"
            :disabled="approving"
          >
            Cancel
          </button>
          <button
            type="button"
            @click="handleApprove"
            class="px-4 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            :disabled="approving"
          >
            {{ approving ? 'Approving...' : 'Approve' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue'
import { useToast } from 'vue-toastification'
import { useAuthStore } from '../stores/auth'
import api from '../services/api'

const authStore = useAuthStore()
const toast = useToast()

const returnRequests = ref([])
const loading = ref(true)
const error = ref('')
const approving = ref(false)
const showApproveModal = ref(false)
const selectedRequest = ref(null)

onMounted(async () => {
  await fetchReturnRequests()
})

// Watch for location changes
watch(() => authStore.selectedLocationId, async () => {
  await fetchReturnRequests()
})

async function fetchReturnRequests() {
  loading.value = true
  error.value = ''

  try {
    const params = {}
    if (authStore.selectedLocationId) {
      params.locationId = authStore.selectedLocationId
    }

    const response = await api.get('/whatsapp/return-requests', { params })

    if (response.data.success) {
      returnRequests.value = response.data.data || []
    } else {
      error.value = response.data.message || 'Failed to load return requests'
      returnRequests.value = []
    }
  } catch (err) {
    console.error('Fetch return requests error:', err)
    error.value = err.response?.data?.message || 'Failed to load return requests'
    returnRequests.value = []
  } finally {
    loading.value = false
  }
}

function openApproveModal(request) {
  selectedRequest.value = request
  showApproveModal.value = true
}

function closeApproveModal() {
  showApproveModal.value = false
  selectedRequest.value = null
}

async function handleApprove() {
  if (!selectedRequest.value) return

  approving.value = true
  try {
    const response = await api.post(`/transactions/${selectedRequest.value.id}/approve-return`)

    if (response.data.success) {
      toast.success('Return request approved successfully')
      closeApproveModal()
      await fetchReturnRequests()
    } else {
      toast.error(response.data.message || 'Failed to approve return request')
    }
  } catch (err) {
    console.error('Approve return request error:', err)
    toast.error(err.response?.data?.message || 'Failed to approve return request')
  } finally {
    approving.value = false
  }
}

function formatDateTime(dateString) {
  if (!dateString) return '—'
  try {
    const date = new Date(dateString)
    return date.toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  } catch (e) {
    return '—'
  }
}

function getFloorLabel(floorNo) {
  if (floorNo === null || floorNo === undefined) return ''
  const n = parseInt(floorNo)
  if (isNaN(n)) return ''
  if (n === 0) return 'Ground Floor'
  if (n > 0) {
    const suffix = n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'
    return `${n}${suffix} Floor`
  }
  return `Basement ${Math.abs(n)}`
}

function getStatusClass(status) {
  const statusValue = status || 'PENDING'
  const classes = {
    'PENDING': 'bg-yellow-100 text-yellow-700',
    'APPROVED': 'bg-green-100 text-green-700',
    'COMPLETED': 'bg-blue-100 text-blue-700'
  }
  return classes[statusValue] || 'bg-gray-100 text-gray-700'
}
</script>

<style scoped>
.return-requests {
  min-height: calc(100vh - 4rem);
}

.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
  padding: 20px;
}

.modal-content {
  background: white;
  border-radius: 12px;
  padding: 24px;
  width: 100%;
  max-width: 500px;
  box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
}

.modal-header {
  border-bottom: none;
}

.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 24px;
  padding-top: 20px;
  border-top: 1px solid #e5e7eb;
}
</style>
