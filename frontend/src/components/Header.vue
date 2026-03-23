<template>
  <header class="header">
    <div class="header-content">
      <div class="flex items-center gap-6">
        <div class="flex items-center gap-2">
          <svg class="header-logo-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 14v3m4-3v3m4-3v3M3 21h18M3 10h18M3 7l9-4 9 4M4 10h16v11H4V10z" />
          </svg>
          <h1 class="text-xl font-bold text-white">Parking</h1>
        </div>
      </div>
      
      <div class="flex items-center gap-4">
        <!-- Location Dropdown -->
        <div v-if="authStore.userLocations.length > 0 && showLocationDropdown" class="location-selector">
          <select 
            :value="authStore.selectedLocationId"
            @change="onLocationChange"
            class="location-dropdown"
          >
            <option v-for="loc in authStore.userLocations" :key="loc.id" :value="loc.id">
              {{ loc.name }}
            </option>
          </select>
        </div>
        
        <!-- Profile Dropdown -->
        <div class="relative" v-click-outside="closeProfileDropdown">
          <button 
            @click="showProfileDropdown = !showProfileDropdown"
            class="profile-button"
          >
            <div class="profile-avatar">
              {{ authStore.profileInitial }}
            </div>
            <span class="profile-name">{{ displayName }}</span>
            <svg class="dropdown-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
            </svg>
          </button>
          
          <div 
            v-if="showProfileDropdown"
            class="profile-dropdown"
          >
            <router-link 
              to="/profile" 
              class="dropdown-item"
              @click="closeProfileDropdown"
            >
              Profile
            </router-link>
            <button 
              @click="handleLogout"
              class="dropdown-item dropdown-item-danger"
            >
              Logout
            </button>
          </div>
        </div>
      </div>
    </div>
  </header>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()

const showProfileDropdown = ref(false)

// Computed: Display name (fullname or username)
const displayName = computed(() => {
  return authStore.fullname || authStore.username || 'Admin'
})

// Computed: Hide location dropdown on Vehicles, Users, and Reports pages
const showLocationDropdown = computed(() => {
  return route.path !== '/vehicles' && route.path !== '/users' && route.path !== '/reports'
})

onMounted(async () => {
  // Fetch user info if not already loaded
  if (authStore.isAuthenticated && !authStore.fullname && !authStore.username) {
    await authStore.fetchUserInfo()
  }
  
  // Fetch user locations if not loaded
  if (authStore.userLocations.length === 0 && authStore.isAuthenticated) {
    await authStore.fetchUserLocations()
  }
  
  // Auto-select first location if none selected
  if (authStore.userLocations.length > 0 && !authStore.selectedLocationId) {
    authStore.setSelectedLocationId(authStore.userLocations[0].id)
  }
})

function onLocationChange(event) {
  const newLocationId = parseInt(event.target.value)
  authStore.setSelectedLocationId(newLocationId)
  closeProfileDropdown()
}

function handleLogout() {
  authStore.logout()
  // logout() function now handles redirect internally
}

function closeProfileDropdown() {
  showProfileDropdown.value = false
}

const vClickOutside = {
  mounted(el, binding) {
    el.clickOutsideEvent = (event) => {
      if (!(el === event.target || el.contains(event.target))) {
        binding.value()
      }
    }
    document.addEventListener('click', el.clickOutsideEvent)
  },
  unmounted(el) {
    document.removeEventListener('click', el.clickOutsideEvent)
  }
}
</script>

<style scoped>
.header {
  position: sticky;
  top: 0;
  z-index: 100;
  background: #121212;
  border-bottom: 1px solid rgba(255, 255, 255, 0.05);
}

.header-content {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 24px;
  height: 64px;
}

.header-logo-icon {
  width: 24px;
  height: 24px;
  color: #ffffff;
  flex-shrink: 0;
}

.location-selector {
  position: relative;
}

.location-dropdown {
  padding: 8px 16px;
  font-size: 14px;
  color: #ffffff;
  background: #1a1a1a;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 10px;
  outline: none;
  cursor: pointer;
  transition: all 0.2s ease;
  font-weight: 500;
}

.location-dropdown:hover {
  border-color: rgba(101, 69, 229, 0.5);
  background: #1f1f1f;
}

.location-dropdown:focus {
  border-color: #6545e5;
  box-shadow: 0 0 0 3px rgba(101, 69, 229, 0.1);
}

.location-dropdown option {
  background: #1a1a1a;
  color: #ffffff;
  padding: 8px;
}

.profile-button {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 12px;
  border-radius: 10px;
  background: transparent;
  border: none;
  cursor: pointer;
  transition: all 0.2s ease;
}

.profile-button:hover {
  background: rgba(255, 255, 255, 0.05);
}

.profile-avatar {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: #6545e5;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #ffffff;
  font-weight: 600;
  font-size: 14px;
  flex-shrink: 0;
}

.profile-name {
  font-size: 14px;
  font-weight: 500;
  color: #ffffff;
}

.dropdown-icon {
  width: 16px;
  height: 16px;
  color: #9ca3af;
  transition: transform 0.2s ease;
}

.profile-button:hover .dropdown-icon {
  color: #ffffff;
}

.profile-dropdown {
  position: absolute;
  right: 0;
  top: calc(100% + 8px);
  width: 180px;
  background: #1a1a1a;
  border-radius: 12px;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.5);
  border: 1px solid rgba(255, 255, 255, 0.1);
  padding: 8px;
  z-index: 50;
}

.dropdown-item {
  display: block;
  width: 100%;
  text-align: left;
  padding: 10px 16px;
  color: #ffffff;
  font-size: 14px;
  font-weight: 500;
  border-radius: 8px;
  transition: all 0.2s ease;
  background: transparent;
  border: none;
  cursor: pointer;
  text-decoration: none;
}

.dropdown-item:hover {
  background: rgba(255, 255, 255, 0.05);
  color: #ffffff;
}

.dropdown-item-danger {
  color: #ef4444;
}

.dropdown-item-danger:hover {
  background: rgba(239, 68, 68, 0.1);
  color: #ef4444;
}
</style>
