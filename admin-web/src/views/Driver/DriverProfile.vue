<template>
  <div class="driver-profile h-screen flex flex-col bg-[#0e0e0e] text-white">
    <!-- Header -->
    <header class="flex items-center space-x-4 p-4 border-b border-gray-800 bg-[#0e0e0e] sticky top-0 z-50">
      <router-link to="/driver/dashboard" class="p-2 bg-[#1a1a1a] rounded-full border border-gray-800 hover:border-gray-600 transition-all">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
        </svg>
      </router-link>
      <h1 class="text-xl font-bold">Driver Profile</h1>
    </header>

    <main class="flex-1 overflow-y-auto p-6 space-y-8">
      <!-- Profile Header -->
      <div class="flex flex-col items-center space-y-4">
        <div class="relative">
          <div class="h-24 w-24 bg-gradient-to-tr from-indigo-600 to-purple-600 rounded-full flex items-center justify-center text-4xl font-bold border-4 border-[#0e0e0e] shadow-xl shadow-indigo-500/20">
            {{ profileInitial }}
          </div>
          <div class="absolute bottom-0 right-0 h-6 w-6 bg-green-500 border-4 border-[#0e0e0e] rounded-full"></div>
        </div>
        <div class="text-center" v-if="!loading">
          <h2 class="text-2xl font-extrabold text-white">{{ userData.fullname || 'Full Name' }}</h2>
          <p class="text-sm font-medium text-indigo-400 uppercase tracking-widest">{{ userData.rolename || 'VALET DRIVER' }}</p>
        </div>
        <div v-else class="space-y-2 flex flex-col items-center">
          <div class="h-6 w-32 bg-gray-800 animate-pulse rounded"></div>
          <div class="h-4 w-24 bg-gray-800 animate-pulse rounded"></div>
        </div>
      </div>

      <!-- User Details Card -->
      <div class="bg-[#141414] rounded-[24px] border border-gray-800 overflow-hidden">
        <div class="p-4 border-b border-gray-800 flex items-center justify-between">
          <h3 class="text-xs font-bold text-gray-500 uppercase tracking-widest">Account Details</h3>
        </div>
        
        <div class="divide-y divide-gray-800">
          <div class="p-4 flex items-center justify-between">
            <div class="flex items-center space-x-3">
              <div class="p-2 bg-indigo-500/10 rounded-lg">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              </div>
              <span class="text-gray-400 text-sm">Username</span>
            </div>
            <span class="text-white font-medium">{{ userData.username || '—' }}</span>
          </div>

          <div class="p-4 flex items-center justify-between">
            <div class="flex items-center space-x-3">
              <div class="p-2 bg-indigo-500/10 rounded-lg">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
              </div>
              <span class="text-gray-400 text-sm">Email</span>
            </div>
            <span class="text-white font-medium">{{ userData.email || '—' }}</span>
          </div>

          <div class="p-4 flex items-center justify-between">
            <div class="flex items-center space-x-3">
              <div class="p-2 bg-indigo-500/10 rounded-lg">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                </svg>
              </div>
              <span class="text-gray-400 text-sm">Phone</span>
            </div>
            <span class="text-white font-medium">{{ userData.phoneNumber || '—' }}</span>
          </div>
        </div>
      </div>

      <!-- Action Buttons -->
      <div class="space-y-4 pt-10">
        <button 
          @click="handleLogout"
          class="w-full py-4 bg-[#1a1a1a] border border-red-500/30 text-red-500 rounded-2xl font-bold text-lg active:scale-95 transition-all flex items-center justify-center space-x-3"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
          </svg>
          <span>LOGOUT SYSTEM</span>
        </button>
      </div>

      <p class="text-center text-xs text-gray-600 font-bold tracking-widest uppercase">Version 1.0.4 Premium</p>
    </main>
  </div>
</template>

<script setup>
import { computed, ref, onMounted } from 'vue'
import { useAuthStore } from '../../stores/auth'
import api from '../../services/api'
import { useRouter } from 'vue-router'

const authStore = useAuthStore()
const router = useRouter()

const profileInitial = computed(() => {
  if (userData.value.fullname) {
    return userData.value.fullname.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()
  }
  return 'D'
})

const userData = ref({
  fullname: '',
  rolename: 'VALET DRIVER',
  username: '',
  email: '',
  phoneNumber: ''
})
const loading = ref(true)

onMounted(async () => {
  try {
    const res = await api.get('/auth/me')
    if (res.data.success) {
      userData.value = res.data.user
    }
  } catch (err) {
    console.error('Failed to fetch profile', err)
  } finally {
    loading.value = false
  }
})

function handleLogout() {
  if (confirm('Are you sure you want to log out?')) {
    authStore.logout()
    router.push('/login')
  }
}
</script>

<style scoped>
.driver-profile {
  user-select: none;
  -webkit-tap-highlight-color: transparent;
}
</style>
