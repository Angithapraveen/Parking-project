<template>
  <div class="user-management p-6">
    <!-- Page Header -->
    <div class="flex items-center justify-between mb-6">
      <h1 class="text-3xl font-bold text-gray-800">Driver Management</h1>
      <button 
        v-if="authStore.userId"
        @click="openAddModal"
        class="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-medium transition-colors"
      >
        Add Driver
      </button>
    </div>

    <!-- Loading State -->
    <div v-if="loading" class="text-center py-12">
      <div class="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
      <p class="mt-2 text-sm text-gray-600">Loading user data...</p>
    </div>

    <!-- Error State -->
    <div v-else-if="error" class="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
      {{ error }}
    </div>

    <!-- Main Content -->
    <div v-else class="flex flex-col lg:flex-row gap-6">
      <!-- Left Side: Main Content -->
      <div class="flex-1">
        <!-- Summary Cards -->
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
          <!-- Total Users Card -->
          <div class="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl shadow-lg p-6 text-white relative overflow-hidden">
            <div class="flex items-center justify-between relative z-10">
              <div>
                <p class="text-blue-100 text-sm font-medium mb-1">Total Users</p>
                <p class="text-3xl font-bold">{{ summary.totalUsers || 0 }}</p>
              </div>
            </div>
            <div class="absolute right-0 top-0 bottom-0 flex items-center justify-center opacity-[0.08] pointer-events-none">
              <component :is="usersIcon" class="w-16 h-16 text-white" />
            </div>
          </div>

          <!-- Active Users Card -->
          <div class="bg-gradient-to-br from-green-500 to-green-600 rounded-xl shadow-lg p-6 text-white relative overflow-hidden">
            <div class="flex items-center justify-between relative z-10">
              <div>
                <p class="text-green-100 text-sm font-medium mb-1">Active Users</p>
                <p class="text-3xl font-bold">{{ summary.activeUsers || 0 }}</p>
              </div>
            </div>
            <div class="absolute right-0 top-0 bottom-0 flex items-center justify-center opacity-[0.08] pointer-events-none">
              <component :is="userCheckIcon" class="w-16 h-16 text-white" />
            </div>
          </div>

          <!-- Inactive Users Card -->
          <div class="bg-gradient-to-br from-red-500 to-red-600 rounded-xl shadow-lg p-6 text-white relative overflow-hidden">
            <div class="flex items-center justify-between relative z-10">
              <div>
                <p class="text-red-100 text-sm font-medium mb-1">Inactive Users</p>
                <p class="text-3xl font-bold">{{ summary.inactiveUsers || 0 }}</p>
              </div>
            </div>
            <div class="absolute right-0 top-0 bottom-0 flex items-center justify-center opacity-[0.08] pointer-events-none">
              <component :is="userXIcon" class="w-16 h-16 text-white" />
            </div>
          </div>

          <!-- Total Roles Card -->
          <div class="bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl shadow-lg p-6 text-white relative overflow-hidden">
            <div class="flex items-center justify-between relative z-10">
              <div>
                <p class="text-purple-100 text-sm font-medium mb-1">Total Roles</p>
                <p class="text-3xl font-bold">{{ summary.totalRoles || 0 }}</p>
              </div>
            </div>
            <div class="absolute right-0 top-0 bottom-0 flex items-center justify-center opacity-[0.08] pointer-events-none">
              <component :is="shieldIcon" class="w-16 h-16 text-white" />
            </div>
          </div>
        </div>

        <!-- Filters Section -->
        <div class="bg-white rounded-xl shadow-sm p-6 mb-6">
          <h2 class="text-lg font-semibold text-gray-800 mb-4">Filters</h2>
          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <!-- Status Filter -->
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2">Status</label>
              <select 
                v-model="filters.status"
                @change="applyFilters"
                class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">All Status</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>

            <!-- Location Filter -->
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2">Location</label>
              <select 
                v-model="filters.locationId"
                @change="applyFilters"
                class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">All Locations</option>
                <option v-for="location in userLocations" :key="location.id" :value="location.id">
                  {{ location.name }}
                </option>
              </select>
            </div>

            <!-- Search Input -->
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2">Search</label>
              <input 
                v-model="filters.search"
                @input="debouncedSearch"
                type="text"
                placeholder="Name, username, or email..."
                class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        </div>

        <!-- Users Table -->
        <div class="bg-white rounded-xl shadow-sm overflow-hidden">
          <div class="overflow-x-auto">
            <table class="w-full">
              <thead class="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th class="text-left py-3 px-4 text-sm font-semibold text-gray-600">Driver Name</th>
                  <th class="text-left py-3 px-4 text-sm font-semibold text-gray-600">Email / Phone</th>
                  <th class="text-left py-3 px-4 text-sm font-semibold text-gray-600">Status</th>
                  <th class="text-left py-3 px-4 text-sm font-semibold text-gray-600">Assigned Locations</th>
                  <th class="text-left py-3 px-4 text-sm font-semibold text-gray-600">Actions</th>
                </tr>
              </thead>
              <tbody>
                <tr 
                  v-for="user in users" 
                  :key="user.id"
                  class="border-b border-gray-100 hover:bg-gray-50 transition-colors"
                >
                  <td class="py-3 px-4 text-sm font-medium text-gray-800">{{ user.fullname }}</td>
                  <td class="py-3 px-4 text-sm text-gray-600">
                    <div class="flex flex-col gap-1">
                      <span>{{ user.email }}</span>
                      <span v-if="user.phonenumber" class="text-xs text-gray-500">{{ user.phonenumber }}</span>
                    </div>
                  </td>
                  <td class="py-3 px-4 text-sm">
                    <label class="relative inline-flex items-center cursor-pointer">
                      <input 
                        type="checkbox" 
                        :checked="user.isactive"
                        @change="toggleUserStatus(user)"
                        :disabled="user.id === authStore.userId && !user.isactive"
                        class="sr-only peer"
                      />
                      <div class="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-green-500"></div>
                      <span class="ml-3 text-sm font-medium text-gray-700">
                        {{ user.isactive ? 'Active' : 'Inactive' }}
                      </span>
                    </label>
                  </td>
                  <td class="py-3 px-4 text-sm">
                    <div v-if="user.locations && user.locations.length > 0" class="flex flex-wrap gap-1">
                      <span 
                        v-for="location in user.locations" 
                        :key="location.id"
                        class="px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs font-medium"
                      >
                        {{ location.name }}
                      </span>
                    </div>
                    <span v-else class="text-gray-400 text-xs">No locations</span>
                  </td>
                  <td class="py-3 px-4 text-sm">
                    <button
                      @click="openEditLocationsModal(user)"
                      class="px-3 py-1.5 bg-blue-500 hover:bg-blue-600 text-white rounded-lg text-xs font-medium transition-colors"
                    >
                      Edit Locations
                    </button>
                  </td>
                </tr>
                <tr v-if="users.length === 0">
                  <td colspan="5" class="py-8 text-center text-gray-400 text-sm">
                    No drivers found
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- Right Side: Role Summary Panel -->
      <div class="lg:w-80">
        <div class="bg-white rounded-xl shadow-sm p-6 sticky top-6">
          <h2 class="text-lg font-semibold text-gray-800 mb-4">Role Summary</h2>
          <div class="space-y-4">
            <div 
              v-for="role in roleSummary" 
              :key="role.id"
              class="border border-gray-200 rounded-lg p-4"
            >
              <h3 class="font-semibold text-gray-800 mb-2">{{ role.name }}</h3>
              <p class="text-sm text-gray-600 mb-3">
                <span class="font-medium">Users:</span> {{ role.usercount }}
              </p>
              <div v-if="role.locations && role.locations.length > 0">
                <p class="text-xs font-medium text-gray-500 mb-1">Locations:</p>
                <ul class="text-xs text-gray-600 space-y-1">
                  <li v-for="location in role.locations" :key="location.id" class="flex items-center gap-1">
                    <span>•</span>
                    <span>{{ location.name }}</span>
                  </li>
                </ul>
              </div>
              <p v-else class="text-xs text-gray-400 italic">No locations assigned</p>
            </div>
            <div v-if="roleSummary.length === 0" class="text-center text-gray-400 text-sm py-4">
              No roles found
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Edit Locations Modal -->
    <div v-if="showEditLocationsModal" class="modal-overlay" @click="closeEditLocationsModal">
      <div class="modal-content max-w-lg" @click.stop>
        <!-- Modal Header -->
        <div class="modal-header mb-6">
          <h3 class="text-2xl font-bold text-gray-800 mb-1">Edit Driver Locations</h3>
          <p class="text-sm text-gray-500">Update locations for {{ editingUser?.fullname }}</p>
        </div>

        <!-- Modal Body -->
        <div class="modal-body space-y-4 max-h-[calc(100vh-200px)] overflow-y-auto pr-2">
          <div class="section-card">
            <h4 class="section-title">Assigned Locations</h4>
            <div v-if="allLocations.length === 0" class="text-sm text-gray-500 py-4">
              No locations available. Please contact administrator.
            </div>
            <div v-else class="space-y-2 max-h-64 overflow-y-auto">
              <label 
                v-for="location in allLocations" 
                :key="location.id"
                class="flex items-center p-3 rounded-lg hover:bg-gray-50 cursor-pointer transition-colors"
              >
                <input 
                  type="checkbox"
                  :value="location.id"
                  v-model="editLocationsForm.locationIds"
                  class="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
                <span class="ml-3 text-sm text-gray-700">{{ location.name }}</span>
              </label>
            </div>
            <p class="text-xs text-gray-500 mt-3">
              Driver can access only selected locations
            </p>
          </div>
        </div>

        <!-- Modal Footer -->
        <div class="modal-footer">
          <button 
            type="button" 
            @click="closeEditLocationsModal" 
            class="px-5 py-2.5 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg font-medium transition-colors"
            :disabled="savingLocations"
          >
            Cancel
          </button>
          <button 
            type="button" 
            @click.stop.prevent="handleSaveLocations"
            class="px-5 py-2.5 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
            :disabled="savingLocations"
          >
            {{ savingLocations ? 'Saving...' : 'Save Locations' }}
          </button>
        </div>
      </div>
    </div>

    <!-- Add User Modal -->
    <div v-if="showAddModal" class="modal-overlay" @click="closeAddModal">
      <div class="modal-content max-w-2xl" @click.stop>
        <!-- Modal Header -->
        <div class="modal-header mb-6">
          <h3 class="text-2xl font-bold text-gray-800 mb-1">Add New User</h3>
          <p class="text-sm text-gray-500">Create a user and assign roles and locations</p>
        </div>

        <!-- Modal Body -->
        <div class="modal-body space-y-6 max-h-[calc(100vh-200px)] overflow-y-auto pr-2">
          <!-- Section 1: Basic Details -->
          <div class="section-card">
            <h4 class="section-title">Basic Details</h4>
            <div class="grid grid-cols-2 gap-4">
              <div class="form-group">
                <label class="form-label">Full Name <span class="text-red-500">*</span></label>
                <input 
                  v-model="addFormData.fullName"
                  type="text"
                  placeholder="Enter full name"
                  class="form-input"
                />
              </div>

              <div class="form-group">
                <label class="form-label">Username <span class="text-red-500">*</span></label>
                <input 
                  v-model="addFormData.username"
                  type="text"
                  placeholder="Enter username"
                  class="form-input"
                />
              </div>

              <div class="form-group">
                <label class="form-label">Email <span class="text-red-500">*</span></label>
                <input 
                  v-model="addFormData.email"
                  type="email"
                  placeholder="Enter email"
                  class="form-input"
                />
              </div>

              <div class="form-group">
                <label class="form-label">Phone Number</label>
                <input 
                  v-model="addFormData.phoneNumber"
                  type="tel"
                  placeholder="Enter phone number"
                  class="form-input"
                />
              </div>
            </div>
          </div>

          <!-- Section 2: Access Details -->
          <div class="section-card">
            <h4 class="section-title">Access Details</h4>
            <div class="grid grid-cols-2 gap-4">
              <div class="form-group">
                <label class="form-label">Role <span class="text-red-500">*</span></label>
                <select 
                  v-model="addFormData.roleId"
                  class="form-input"
                  disabled
                >
                  <option value="">Select Role</option>
                  <option v-for="role in roles" :key="role.id" :value="role.id" v-if="role.name === 'DRIVER'">
                    {{ role.name }}
                  </option>
                </select>
                <p class="text-xs text-gray-500 mt-1">Only DRIVER role can be created</p>
              </div>

              <div class="form-group">
                <label class="form-label">Status</label>
                <div class="flex items-center h-10">
                  <label class="relative inline-flex items-center cursor-pointer">
                    <input 
                      v-model="addFormData.isActive"
                      type="checkbox"
                      class="sr-only peer"
                    />
                    <div class="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                    <span class="ml-3 text-sm font-medium text-gray-700">
                      {{ addFormData.isActive ? 'Active' : 'Inactive' }}
                    </span>
                  </label>
                </div>
              </div>

              <div class="form-group">
                <label class="form-label">Password <span class="text-red-500">*</span></label>
                <input 
                  v-model="addFormData.password"
                  type="password"
                  placeholder="Enter password"
                  class="form-input"
                />
              </div>

              <div class="form-group">
                <label class="form-label">Confirm Password <span class="text-red-500">*</span></label>
                <input 
                  v-model="addFormData.confirmPassword"
                  type="password"
                  placeholder="Confirm password"
                  class="form-input"
                  :class="{ 'border-red-500': addFormData.confirmPassword && addFormData.password !== addFormData.confirmPassword }"
                />
                <p v-if="addFormData.confirmPassword && addFormData.password !== addFormData.confirmPassword" class="text-xs text-red-500 mt-1">
                  Passwords do not match
                </p>
              </div>
            </div>
          </div>

          <!-- Section 3: Location Assignment -->
          <div class="section-card">
            <h4 class="section-title">Assigned Locations</h4>
            <div v-if="allLocations.length === 0" class="text-sm text-gray-500 py-4">
              No locations available. Please contact administrator.
            </div>
            <div v-else class="space-y-2 max-h-48 overflow-y-auto">
              <label 
                v-for="location in allLocations" 
                :key="location.id"
                class="flex items-center p-3 rounded-lg hover:bg-gray-50 cursor-pointer transition-colors"
              >
                <input 
                  type="checkbox"
                  :value="location.id"
                  v-model="addFormData.locationIds"
                  class="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
                <span class="ml-3 text-sm text-gray-700">{{ location.name }}</span>
              </label>
            </div>
            <p class="text-xs text-gray-500 mt-3">
              Users can access only selected locations
            </p>
          </div>
        </div>

        <!-- Modal Footer -->
        <div class="modal-footer">
          <button 
            type="button" 
            @click="closeAddModal" 
            class="px-5 py-2.5 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg font-medium transition-colors"
            :disabled="saving"
          >
            Cancel
          </button>
          <button 
            type="button" 
            @click.stop.prevent="handleSaveNewUser"
            class="px-5 py-2.5 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
            :disabled="saving || !isFormValid"
          >
            {{ saving ? 'Saving...' : 'Save User' }}
          </button>
        </div>
      </div>
    </div>

  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch, h } from 'vue'
import { useToast } from 'vue-toastification'
import { useAuthStore } from '../stores/auth'
import api from '../services/api'

const authStore = useAuthStore()
const toast = useToast()

const loading = ref(false)
const error = ref(null)
const summary = ref({
  totalUsers: 0,
  activeUsers: 0,
  inactiveUsers: 0,
  totalRoles: 0
})
const users = ref([])
const roles = ref([])
const allLocations = ref([])
const userLocations = ref([])
const roleSummary = ref([])
const showAddModal = ref(false)
const saving = ref(false)
const showEditLocationsModal = ref(false)
const editingUser = ref(null)
const savingLocations = ref(false)
const editLocationsForm = ref({
  locationIds: []
})

const filters = ref({
  status: '',
  locationId: '',
  search: ''
})

const addFormData = ref({
  fullName: '',
  username: '',
  email: '',
  phoneNumber: '',
  roleId: '',
  password: '',
  confirmPassword: '',
  locationIds: [],
  isActive: true
})

const isFormValid = computed(() => {
  return addFormData.value.fullName.trim() &&
         addFormData.value.username.trim() &&
         addFormData.value.email.trim() &&
         addFormData.value.roleId &&
         addFormData.value.password.trim() &&
         addFormData.value.password === addFormData.value.confirmPassword
})

let searchTimeout = null

const debouncedSearch = () => {
  clearTimeout(searchTimeout)
  searchTimeout = setTimeout(() => {
    applyFilters()
  }, 500)
}

onMounted(async () => {
  await Promise.all([
    fetchSummary(),
    fetchUsers(),
    fetchRoles(),
    fetchAllLocations(),
    fetchUserLocations(),
    fetchRoleSummary()
  ])
})

async function fetchSummary() {
  try {
    const response = await api.get('/users/summary')
    if (response.data.success) {
      summary.value = response.data.data
    }
  } catch (err) {
    console.error('Failed to fetch summary:', err)
  }
}

async function fetchUsers() {
  loading.value = true
  error.value = null
  try {
    const params = {}
    // Note: Backend now filters to DRIVER only, so roleId filter is not needed
    if (filters.value.status) params.status = filters.value.status
    if (filters.value.locationId) params.locationId = filters.value.locationId
    if (filters.value.search) params.search = filters.value.search

    const response = await api.get('/users', { params })
    if (response.data.success) {
      users.value = response.data.data
    }
  } catch (err) {
    console.error('Failed to fetch users:', err)
    error.value = err.response?.data?.message || 'Failed to load users'
  } finally {
    loading.value = false
  }
}

async function fetchRoles() {
  try {
    const response = await api.get('/users/roles')
    if (response.data.success) {
      roles.value = response.data.data
    }
  } catch (err) {
    console.error('Failed to fetch roles:', err)
  }
}

async function fetchAllLocations() {
  try {
    // Fetch only locations assigned to the authenticated admin
    const response = await api.get('/locations/assigned-to-me')
    if (response.data.success) {
      allLocations.value = response.data.data
    }
  } catch (err) {
    console.error('Failed to fetch assigned locations:', err)
    toast.error('Failed to load locations')
  }
}

async function fetchUserLocations() {
  try {
    const response = await api.get('/users/locations')
    if (response.data.success) {
      userLocations.value = response.data.data
    }
  } catch (err) {
    console.error('Failed to fetch user locations:', err)
  }
}

async function fetchRoleSummary() {
  try {
    const response = await api.get('/users/roles/summary')
    if (response.data.success) {
      roleSummary.value = response.data.data
    }
  } catch (err) {
    console.error('Failed to fetch role summary:', err)
  }
}

function applyFilters() {
  fetchUsers()
}

async function toggleUserStatus(user) {
  const newStatus = !user.isactive
  
  try {
    const response = await api.put(`/users/${user.id}/status`, {
      isActive: newStatus
    })
    
    if (response.data.success) {
      toast.success(`User ${newStatus ? 'activated' : 'deactivated'} successfully`)
      await Promise.all([fetchUsers(), fetchSummary(), fetchRoleSummary()])
    } else {
      toast.error(response.data.message || 'Failed to update user status')
      // Revert the toggle
      user.isactive = !newStatus
    }
  } catch (err) {
    console.error('Failed to toggle user status:', err)
    toast.error(err.response?.data?.message || 'Failed to update user status')
    // Revert the toggle
    user.isactive = !newStatus
  }
}

function openAddModal() {
  // Find DRIVER role ID
  const driverRole = roles.value.find(r => r.name === 'DRIVER')
  addFormData.value = {
    fullName: '',
    username: '',
    email: '',
    phoneNumber: '',
    roleId: driverRole ? driverRole.id : '',
    password: '',
    confirmPassword: '',
    locationIds: [],
    isActive: true
  }
  showAddModal.value = true
}

function closeAddModal() {
  showAddModal.value = false
}

async function handleSaveNewUser() {
  if (!isFormValid.value) {
    if (addFormData.value.password !== addFormData.value.confirmPassword) {
      toast.error('Passwords do not match')
    } else {
      toast.error('Please fill in all required fields')
    }
    return
  }

  saving.value = true
  try {
    // Prepare data without confirmPassword (not needed by backend)
    const { confirmPassword, ...userData } = addFormData.value
    const response = await api.post('/users', userData)
    
    if (response.data.success) {
      toast.success('User created successfully')
      closeAddModal()
      await Promise.all([fetchUsers(), fetchSummary(), fetchRoleSummary()])
    } else {
      toast.error(response.data.message || 'Failed to create user')
    }
  } catch (err) {
    console.error('Failed to create user:', err)
    toast.error(err.response?.data?.message || 'Failed to create user')
  } finally {
    saving.value = false
  }
}

function openEditLocationsModal(user) {
  editingUser.value = user
  // Fetch current locations for this user
  editLocationsForm.value.locationIds = user.locations ? user.locations.map(loc => loc.id) : []
  showEditLocationsModal.value = true
}

function closeEditLocationsModal() {
  showEditLocationsModal.value = false
  editingUser.value = null
  editLocationsForm.value.locationIds = []
}

async function handleSaveLocations() {
  if (!editingUser.value) return

  savingLocations.value = true
  try {
    const response = await api.put(`/users/${editingUser.value.id}/locations`, {
      locationIds: editLocationsForm.value.locationIds
    })
    
    if (response.data.success) {
      toast.success('Driver locations updated successfully')
      closeEditLocationsModal()
      await Promise.all([fetchUsers(), fetchSummary()])
    } else {
      toast.error(response.data.message || 'Failed to update locations')
    }
  } catch (err) {
    console.error('Failed to update locations:', err)
    toast.error(err.response?.data?.message || 'Failed to update locations')
  } finally {
    savingLocations.value = false
  }
}

// Icon components (Lucide-style outline SVG)
const usersIcon = () => h('svg', { fill: 'none', stroke: 'currentColor', viewBox: '0 0 24 24', 'stroke-width': '1.5' }, [
  h('path', { 'stroke-linecap': 'round', 'stroke-linejoin': 'round', d: 'M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z' })
])

const userCheckIcon = () => h('svg', { fill: 'none', stroke: 'currentColor', viewBox: '0 0 24 24', 'stroke-width': '1.5' }, [
  h('path', { 'stroke-linecap': 'round', 'stroke-linejoin': 'round', d: 'M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z' }),
  h('circle', { cx: '19', cy: '6', r: '3', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
  h('path', { 'stroke-linecap': 'round', 'stroke-linejoin': 'round', d: 'M17.5 6l1.5 1.5 3-3' })
])

const userXIcon = () => h('svg', { fill: 'none', stroke: 'currentColor', viewBox: '0 0 24 24', 'stroke-width': '1.5' }, [
  h('path', { 'stroke-linecap': 'round', 'stroke-linejoin': 'round', d: 'M22 10.5h-6m-2.25-4.125a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zM4 19.235v-.11a6.375 6.375 0 0112.75 0v.109A12.318 12.318 0 0110.374 21c-2.331 0-4.512-.645-6.374-1.766z' }),
  h('path', { 'stroke-linecap': 'round', 'stroke-linejoin': 'round', d: 'M6 18L18 6M6 6l12 12' })
])

const shieldIcon = () => h('svg', { fill: 'none', stroke: 'currentColor', viewBox: '0 0 24 24', 'stroke-width': '1.5' }, [
  h('path', { 'stroke-linecap': 'round', 'stroke-linejoin': 'round', d: 'M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z' })
])

</script>

<style scoped>
.user-management {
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
  border-radius: 16px;
  padding: 0;
  width: 100%;
  max-width: 700px;
  box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
  display: flex;
  flex-direction: column;
  max-height: 90vh;
}

.modal-header {
  padding: 24px 24px 0 24px;
  border-bottom: 1px solid #e5e7eb;
  padding-bottom: 20px;
}

.modal-body {
  padding: 24px;
  flex: 1;
}

.modal-footer {
  padding: 20px 24px;
  border-top: 1px solid #e5e7eb;
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  background-color: #f9fafb;
  border-radius: 0 0 16px 16px;
}

.section-card {
  background-color: #f9fafb;
  border-radius: 12px;
  padding: 20px;
  border: 1px solid #e5e7eb;
}

.section-title {
  font-size: 14px;
  font-weight: 600;
  color: #374151;
  margin-bottom: 16px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.form-group {
  display: flex;
  flex-direction: column;
}

.form-label {
  display: block;
  font-size: 13px;
  font-weight: 500;
  color: #374151;
  margin-bottom: 6px;
}

.form-input {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid #d1d5db;
  border-radius: 8px;
  font-size: 14px;
  transition: all 0.2s;
  background-color: white;
}

.form-input:focus {
  outline: none;
  border-color: #3b82f6;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
}

.form-input::placeholder {
  color: #9ca3af;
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
</style>
