<template>
  <header class="owner-header">
    <div class="header-content">
      <div class="flex items-center gap-4">
        <div class="flex items-center gap-2">
          <svg class="header-logo-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 14v3m4-3v3m4-3v3M3 21h18M3 10h18M3 7l9-4 9 4M4 10h16v11H4V10z" />
          </svg>
          <h1 class="text-xl font-bold text-white">Valet Parking</h1>
        </div>
      </div>
      
      <div class="flex items-center gap-4">
        <span class="owner-name">{{ displayName }}</span>
        <button 
          @click="handleLogout"
          class="logout-button"
        >
          Logout
        </button>
      </div>
    </div>
  </header>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { useAuthStore } from '../stores/auth'

const authStore = useAuthStore()

const displayName = computed(() => {
  return authStore.fullname || authStore.username || 'Owner'
})

onMounted(async () => {
  if (authStore.isAuthenticated && !authStore.fullname && !authStore.username) {
    await authStore.fetchUserInfo()
  }
})

function handleLogout() {
  authStore.logout()
}
</script>

<style scoped>
.owner-header {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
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

.owner-name {
  font-size: 14px;
  font-weight: 500;
  color: #ffffff;
}

.logout-button {
  padding: 8px 16px;
  font-size: 14px;
  font-weight: 500;
  color: #ffffff;
  background: #6545e5;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.logout-button:hover {
  background: #7c5ef0;
}
</style>
