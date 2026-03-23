<template>
  <div class="profile p-4">
    <h2 class="text-2xl font-bold text-gray-800 mb-4">Profile</h2>
    
    <div v-if="loading" class="text-center py-8">
      <div class="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
      <p class="mt-2 text-sm text-gray-600">Loading profile...</p>
    </div>

    <div v-else-if="error" class="bg-red-50 border border-red-200 text-red-700 px-4 py-2 rounded-lg mb-4 text-sm">
      {{ error }}
    </div>

    <div v-else class="bg-white rounded-lg shadow-sm p-6">
      <div class="profile-header mb-6">
        <div class="w-16 h-16 rounded-full bg-blue-500 flex items-center justify-center text-white font-semibold text-2xl mb-4">
          {{ authStore.profileInitial }}
        </div>
        <h3 class="text-xl font-bold text-gray-800">{{ userInfo.fullname || userInfo.username || 'Admin' }}</h3>
      </div>

      <div class="profile-info space-y-4">
        <div class="info-row">
          <label class="text-sm font-semibold text-gray-600 w-32">User ID:</label>
          <span class="text-gray-800">{{ userInfo.id || 'N/A' }}</span>
        </div>
        <div class="info-row">
          <label class="text-sm font-semibold text-gray-600 w-32">Username:</label>
          <span class="text-gray-800">{{ userInfo.username || 'N/A' }}</span>
        </div>
        <div class="info-row">
          <label class="text-sm font-semibold text-gray-600 w-32">Full Name:</label>
          <span class="text-gray-800">{{ userInfo.fullname || 'N/A' }}</span>
        </div>
        <div class="info-row">
          <label class="text-sm font-semibold text-gray-600 w-32">Email ID:</label>
          <span class="text-gray-800">{{ userInfo.email || 'N/A' }}</span>
        </div>
        <div class="info-row">
          <label class="text-sm font-semibold text-gray-600 w-32">Phone Number:</label>
          <span class="text-gray-800">{{ userInfo.phonenumber || 'N/A' }}</span>
        </div>
        
        <!-- Mapped Locations -->
        <div class="info-row flex flex-col items-start">
          <label class="text-sm font-semibold text-gray-600 mb-2">Location Names:</label>
          <div v-if="userInfo.locations && userInfo.locations.length > 0" class="flex flex-wrap gap-2">
            <span 
              v-for="location in userInfo.locations" 
              :key="location.id"
              class="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm font-medium"
            >
              {{ location.name }}
            </span>
          </div>
          <span v-else class="text-gray-500 text-sm">No locations assigned</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import api from '../services/api'

const router = useRouter()
const authStore = useAuthStore()

const userInfo = ref({
  id: null,
  username: '',
  fullname: '',
  email: '',
  phonenumber: '',
  locations: []
})
const loading = ref(false)
const error = ref(null)

onMounted(async () => {
  await fetchUserProfile()
})

async function fetchUserProfile() {
  loading.value = true
  error.value = null
  
  try {
    // Fetch complete profile data from API using JWT token
    // Backend extracts userId from JWT automatically - NO userId in URL
    const response = await api.get('/profile')
    
    if (response.data.success) {
      userInfo.value = response.data.data
      
      // Update auth store with fetched info
      authStore.username = response.data.data.username || ''
      authStore.fullname = response.data.data.fullname || ''
      localStorage.setItem('username', authStore.username)
      localStorage.setItem('fullname', authStore.fullname)
    } else {
      error.value = 'Failed to load profile information'
    }
  } catch (err) {
    console.error('Fetch profile error:', err)
    error.value = err.response?.data?.message || 'Failed to load profile information'
    
    // If unauthorized, redirect to login
    if (err.response?.status === 401 || err.response?.status === 403) {
      authStore.logout()
      router.push('/login')
    }
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.profile-header {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
}

.info-row {
  display: flex;
  padding: 12px 0;
  border-bottom: 1px solid #e5e7eb;
}

.info-row:last-child {
  border-bottom: none;
}
</style>
