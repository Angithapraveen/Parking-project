<template>
  <div class="location-slot-management p-6">
    <!-- Page Header -->
    <div class="flex items-center justify-between mb-6">
      <h1 class="text-3xl font-bold text-gray-800">Location & Slot Management</h1>
      <button 
        v-if="authStore.userId && selectedLocationId"
        @click="openAddModal"
        class="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-medium transition-colors flex items-center gap-2"
      >
        <span>➕</span>
        Add New Slot
      </button>
    </div>

    <!-- No Location Message -->
    <div v-if="locations.length === 0" class="bg-yellow-50 border border-yellow-200 text-yellow-800 px-4 py-3 rounded-lg mb-6">
      <p class="font-medium">No location was assigned to you</p>
      <p class="text-sm mt-1">Please contact your administrator to assign a location.</p>
    </div>

    <!-- Loading State -->
    <div v-else-if="loading" class="text-center py-12">
      <div class="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
      <p class="mt-2 text-sm text-gray-600">Loading slots...</p>
    </div>

    <!-- Error State -->
    <div v-else-if="error" class="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
      {{ error }}
    </div>

    <!-- Main Content -->
    <div v-else>
      <!-- Location Dropdown -->
     

      <!-- Slots Management Section -->
      <div class="bg-white rounded-xl shadow-sm p-6">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <h2 class="text-xl font-semibold text-gray-800">Parking Slots</h2>
          
          <!-- Slot Arrangement Toggle -->
          <div class="flex items-center gap-3">
            <button 
              v-if="sortMode === 'CUSTOM' && authStore.userId"
              @click="saveCustomOrder"
              :disabled="orderSaving"
              class="px-3 py-1.5 bg-green-500 hover:bg-green-600 text-white text-xs font-medium rounded-lg transition-colors flex items-center gap-1.5 disabled:opacity-50"
            >
              <span>📌</span>
              {{ orderSaving ? 'Saving...' : 'Fix Order' }}
            </button>

            <div class="flex items-center bg-gray-100 p-1 rounded-lg">
              <button 
                @click="sortMode = 'CUSTOM'"
                :class="[
                  'px-3 py-1.5 text-xs font-medium rounded-md transition-all',
                  sortMode === 'CUSTOM' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                ]"
              >
                Custom Order
              </button>
              <button 
                @click="sortMode = 'NAME'"
                :class="[
                  'px-3 py-1.5 text-xs font-medium rounded-md transition-all',
                  sortMode === 'NAME' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                ]"
              >
                Name Order (A–Z)
              </button>
            </div>
          </div>
        </div>
        
        <div v-if="slots.length === 0" class="text-center py-12 text-gray-500">
          <p>No parking slots found for the selected location.</p>
        </div>

        <div v-else>
          <!-- Custom Order (Draggable) -->
          <draggable 
            v-if="sortMode === 'CUSTOM'"
            v-model="localSlotsOrder"
            item-key="id"
            class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4"
            handle=".drag-handle"
            ghost-class="ghost-card"
          >
            <template #item="{ element: slot }">
              <div
                :class="getSlotCardClass(slot.status)"
                class="rounded-lg p-4 shadow-sm border-2 transition-all hover:shadow-md relative group"
              >
                <!-- Drag Handle -->
                <div class="drag-handle absolute top-2 right-2 cursor-move opacity-0 group-hover:opacity-100 transition-opacity p-1 bg-white rounded shadow-sm border">
                  <span>⣿</span>
                </div>

                <div class="flex items-center justify-between mb-3">
                  <div class="flex-1">
                    <p class="font-semibold text-gray-800">{{ slot.slotnumber }}</p>
                    <div class="flex flex-col mt-1">
                      <p class="text-xs text-blue-600 font-medium">{{ getFloorLabel(slot.floorno) }}</p>
                      <p class="text-[10px] text-gray-500">Order: {{ slot.sortorder || 0 }}</p>
                    </div>
                  </div>
                  <span :class="getStatusBadgeClass(slot.status)" class="px-2 py-1 rounded-full text-xs font-medium">
                    {{ formatStatus(slot.status) }}
                  </span>
                </div>
                <div class="flex gap-2 mt-2">
                  <button
                    @click="editSlot(slot)"
                    class="flex-1 px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded text-sm font-medium transition-colors"
                  >
                    Edit
                  </button>
                </div>
              </div>
            </template>
          </draggable>

          <!-- Name Order (Static) -->
          <div v-else class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            <div
              v-for="slot in sortedSlots"
              :key="slot.id"
              :class="getSlotCardClass(slot.status)"
              class="rounded-lg p-4 shadow-sm border-2 transition-all hover:shadow-md"
            >
              <div class="flex items-center justify-between mb-3">
                <div class="flex-1">
                  <p class="font-semibold text-gray-800">{{ slot.slotnumber }}</p>
                  <div class="flex flex-col mt-1">
                    <p class="text-xs text-blue-600 font-medium">{{ getFloorLabel(slot.floorno) }}</p>
                    <p class="text-[10px] text-gray-500">Order: {{ slot.sortorder || 0 }}</p>
                  </div>
                </div>
                <span :class="getStatusBadgeClass(slot.status)" class="px-2 py-1 rounded-full text-xs font-medium">
                  {{ formatStatus(slot.status) }}
                </span>
              </div>
              <div class="flex gap-2 mt-2">
                <button
                  @click="editSlot(slot)"
                  class="flex-1 px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded text-sm font-medium transition-colors"
                >
                  Edit
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Edit Slot Modal -->
    <div v-if="showEditModal" class="modal-overlay" @click="closeEditModal">
      <div class="modal-content" @click.stop>
        <h3 class="text-xl font-semibold text-gray-800 mb-6">Edit Parking Slot</h3>
        <div>
          <div class="form-group mb-4">
            <label class="block text-sm font-medium text-gray-700 mb-2">Slot Number *</label>
            <input 
              v-model="editFormData.slotNumber" 
              class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="e.g. A10"
            />
          </div>

          <div class="form-group mb-4">
            <label class="block text-sm font-medium text-gray-700 mb-2">Floor Number (0=Ground, -1=B1, 1=1st) *</label>
            <input 
              v-model.number="editFormData.floorNo" 
              type="number"
              class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="0"
            />
          </div>
          
          <div class="form-group mb-6">
            <label class="block text-sm font-medium text-gray-700 mb-2">Status *</label>
            <select 
              v-model="editFormData.status"
              class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Select Status</option>
              <option value="AVAILABLE">AVAILABLE</option>
              <option value="OCCUPIED">OCCUPIED</option>
              <option value="MAINTENANCE">MAINTENANCE</option>
            </select>
          </div>

          <div class="modal-actions">
            <button 
              type="button" 
              @click="closeEditModal" 
              class="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg font-medium transition-colors"
              :disabled="saving"
            >
              Cancel
            </button>
            <button 
              type="button" 
              @click.stop.prevent="handleSaveClick"
              class="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              :disabled="saving || !editFormData.status || !editFormData.slotNumber"
            >
              {{ saving ? 'Saving...' : 'Save' }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Add New Slot Modal -->
    <div v-if="showAddModal" class="modal-overlay" @click="closeAddModal">
      <div class="modal-content" @click.stop>
        <h3 class="text-xl font-semibold text-gray-800 mb-6">Add New Parking Slot</h3>
        <div>
          <div class="form-group mb-4">
            <label class="block text-sm font-medium text-gray-700 mb-2">Location</label>
            <input 
              :value="currentLocationName" 
              disabled
              class="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-100 text-gray-600 cursor-not-allowed"
            />
          </div>

          <div class="form-group mb-4">
            <label class="block text-sm font-medium text-gray-700 mb-2">Slot Number *</label>
            <input 
              v-model="addFormData.slotNumber"
              placeholder="e.g. A10, B12"
              class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div class="form-group mb-4">
            <label class="block text-sm font-medium text-gray-700 mb-2">Floor Number (0=Ground, -1=B1, 1=1st) *</label>
            <input 
              v-model.number="addFormData.floorNo"
              type="number"
              placeholder="0"
              class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          
          <div class="form-group mb-6">
            <label class="block text-sm font-medium text-gray-700 mb-2">Status *</label>
            <select 
              v-model="addFormData.status"
              class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="AVAILABLE">AVAILABLE</option>
              <option value="OCCUPIED">OCCUPIED</option>
              <option value="MAINTENANCE">MAINTENANCE</option>
            </select>
          </div>

          <div class="modal-actions">
            <button 
              type="button" 
              @click="closeAddModal" 
              class="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg font-medium transition-colors"
              :disabled="saving"
            >
              Cancel
            </button>
            <button 
              type="button" 
              @click.stop.prevent="handleSaveNewSlot"
              class="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              :disabled="saving || !addFormData.slotNumber || !addFormData.status"
            >
              {{ saving ? 'Saving...' : 'Save' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useToast } from 'vue-toastification'
import { useAuthStore } from '../stores/auth'
import draggable from 'vuedraggable'
import api from '../services/api'

const authStore = useAuthStore()
const toast = useToast()

const locations = ref([])
const selectedLocationId = ref(null)
const slots = ref([])
const loading = ref(false)
const error = ref(null)
const showEditModal = ref(false)
const editingSlot = ref(null)
const showAddModal = ref(false)
const saving = ref(false)
const orderSaving = ref(false)
const sortMode = ref('CUSTOM') // CUSTOM | NAME
const localSlotsOrder = ref([]) // For draggable

const editFormData = ref({
  slotNumber: '',
  floorNo: 0,
  status: ''
})

const addFormData = ref({
  slotNumber: '',
  floorNo: 0,
  status: 'AVAILABLE'
})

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

const currentLocationName = computed(() => {
  const loc = locations.value.find(l => l.id === selectedLocationId.value)
  return loc ? loc.name : 'Unknown Location'
})

const sortedSlots = computed(() => {
  if (sortMode.value === 'NAME') {
    return [...slots.value].sort((a, b) => {
      const nameA = (a.slotnumber || '').toString()
      const nameB = (b.slotnumber || '').toString()
      return nameA.localeCompare(nameB, undefined, { numeric: true, sensitivity: 'base' })
    })
  }
  return slots.value // DB order (by SortOrder)
})

onMounted(async () => {
  await fetchLocations()
  
  if (locations.value.length > 0) {
    if (!authStore.selectedLocationId) {
      authStore.setSelectedLocationId(locations.value[0].id)
    } else {
      selectedLocationId.value = authStore.selectedLocationId
      await fetchSlots()
    }
  }
})

// Watch for location changes from auth store (e.g. from Header dropdown)
watch(() => authStore.selectedLocationId, (newLocationId) => {
  if (newLocationId && newLocationId !== selectedLocationId.value) {
    selectedLocationId.value = newLocationId
    fetchSlots()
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

async function fetchSlots() {
  if (!selectedLocationId.value) return
  
  loading.value = true
  error.value = null
  
  try {
    const params = { locationId: selectedLocationId.value }
    const response = await api.get('/parking/status/slots', { params })
    
    if (response.data.success) {
      slots.value = response.data.data
      localSlotsOrder.value = [...slots.value]
    }
  } catch (err) {
    console.error('Failed to fetch slots:', err)
    error.value = err.response?.data?.message || 'Failed to load parking slots'
  } finally {
    loading.value = false
  }
}

function onLocationChange() {
  authStore.setSelectedLocationId(selectedLocationId.value)
  fetchSlots()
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

function editSlot(slot) {
  editingSlot.value = slot
  editFormData.value = {
    slotNumber: slot.slotnumber || slot.SlotNumber,
    floorNo: slot.floorno !== undefined ? slot.floorno : (slot.FloorNo || 0),
    status: slot.status || slot.Status
  }
  showEditModal.value = true
}

function handleSaveClick(event) {
  if (event) {
    event.preventDefault()
    event.stopPropagation()
    event.stopImmediatePropagation()
  }
  
  if (!editFormData.value.slotNumber) {
    toast.error('Please enter a slot number')
    return
  }
  if (!editFormData.value.status) {
    toast.error('Please select a status')
    return
  }
  
  saveSlot()
}

function closeEditModal() {
  showEditModal.value = false
  editingSlot.value = null
  editFormData.value = {
    slotNumber: '',
    floorNo: 0,
    status: ''
  }
}

function openAddModal() {
  addFormData.value = {
    slotNumber: '',
    floorNo: 0,
    status: 'AVAILABLE'
  }
  showAddModal.value = true
}

function closeAddModal() {
  showAddModal.value = false
}

function handleSaveNewSlot(event) {
  if (event) {
    event.preventDefault()
    event.stopPropagation()
    event.stopImmediatePropagation()
  }
  
  if (!addFormData.value.slotNumber) {
    toast.error('Please enter a slot number')
    return
  }
  
  saveNewSlot()
}

async function saveNewSlot() {
  if (saving.value) return
  
  saving.value = true
  error.value = null
  
  try {
    const response = await api.post('parking/slots', {
      locationId: selectedLocationId.value,
      slotNumber: addFormData.value.slotNumber.trim().toUpperCase(),
      floorNo: addFormData.value.floorNo,
      status: addFormData.value.status
    })
    
    if (response.data && response.data.success) {
      toast.success('New parking slot added successfully')
      closeAddModal()
      await fetchSlots()
    } else {
      const errorMsg = response.data?.message || 'Failed to add slot'
      toast.error(errorMsg)
    }
  } catch (err) {
    console.error('Error adding new slot:', err)
    const errorMessage = err.response?.data?.message || 'Failed to add new slot'
    toast.error(errorMessage)
  } finally {
    saving.value = false
  }
}

async function saveSlot() {
  if (saving.value) return
  
  if (!editingSlot.value) {
    console.error('No slot selected for editing')
    return
  }
  
  const slotId = editingSlot.value.id
  const { slotNumber, status, floorNo } = editFormData.value
  
  saving.value = true
  error.value = null
  
  try {
    const response = await api.put(`parking/slots/${slotId}`, { 
      slotNumber: slotNumber.trim().toUpperCase(), 
      status,
      floorNo
    })
    
    if (response.data && response.data.success) {
      toast.success('Slot updated successfully')
      closeEditModal()
      await fetchSlots()
    } else {
      const errorMsg = response.data?.message || 'Failed to update slot'
      error.value = errorMsg
      toast.error(errorMsg)
    }
  } catch (err) {
    console.error('Error updating slot:', err)
    const errorMessage = err.response?.data?.message || err.message || 'Failed to update slot'
    error.value = errorMessage
    toast.error(errorMessage)
  } finally {
    saving.value = false
  }
}

async function saveCustomOrder() {
  if (orderSaving.value) return
  
  orderSaving.value = true
  try {
    const orders = localSlotsOrder.value.map((slot, index) => ({
      id: slot.id,
      sortorder: index + 1
    }))
    
    const response = await api.put('parking/reorder', {
      locationId: selectedLocationId.value,
      orders
    })
    
    if (response.data.success) {
      toast.success('Parking layout order fixed successfully')
      await fetchSlots()
    } else {
      toast.error(response.data.message || 'Failed to save order')
    }
  } catch (err) {
    console.error('Save order error:', err)
    toast.error('Failed to save parking layout order')
  } finally {
    orderSaving.value = false
  }
}
</script>

<style scoped>
.location-slot-management {
  min-height: calc(100vh - 4rem);
}

.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
}

.modal-content {
  background: white;
  padding: 24px;
  border-radius: 12px;
  width: 90%;
  max-width: 500px;
  box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
}

.modal-actions {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
  margin-top: 24px;
}

.form-group label {
  display: block;
  margin-bottom: 8px;
}

.form-group input,
.form-group select {
  width: 100%;
  padding: 8px 12px;
  border: 1px solid #d1d5db;
  border-radius: 8px;
  font-size: 14px;
}

.form-group input:focus,
.form-group select:focus {
  outline: none;
  border-color: #3b82f6;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
}

.ghost-card {
  opacity: 0.4;
  background: #f3f4f6;
  border: 2px dashed #3b82f6 !important;
}

.drag-handle {
  color: #9ca3af;
  line-height: 1;
  user-select: none;
}

.drag-handle:hover {
  color: #3b82f6;
}
</style>
