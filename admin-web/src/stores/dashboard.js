/**
 * Pinia Dashboard Store
 * Clean implementation - manages dashboard data
 */

import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import api from '../services/api'

export const useDashboardStore = defineStore('dashboard', () => {
  const stats = ref({
    totalLocations: 0,
    availableSlots: 0,
    occupiedSlots: 0,
    activeParkings: 0,
    totalVehicles: 0
  })

  const slots = ref([])
  const transactions = ref([])
  const loading = ref(false)
  const error = ref(null)

  // Computed
  const groupedSlots = computed(() => {
    const grouped = {
      available: [],
      occupied: [],
      maintenance: []
    }
    
    slots.value.forEach(slot => {
      // Handle both PascalCase and lowercase from backend
      const status = slot.status || slot.Status
      
      if (status === 'AVAILABLE') {
        grouped.available.push(slot)
      } else if (status === 'OCCUPIED') {
        grouped.occupied.push(slot)
      } else if (status === 'MAINTENANCE') {
        grouped.maintenance.push(slot)
      }
    })
    
    return grouped
  })

  // Actions
  async function fetchStats(locationId = null) {
    try {
      loading.value = true
      error.value = null
      
      const params = locationId ? { locationId } : {}
      const response = await api.get('/dashboard/stats', { params })
      
      if (response.data.success) {
        stats.value = response.data.data
      }
    } catch (err) {
      error.value = err.response?.data?.message || 'Failed to fetch statistics'
      console.error('Fetch stats error:', err)
    } finally {
      loading.value = false
    }
  }

  async function fetchSlots(locationId = null) {
    try {
      const params = locationId ? { locationId } : {}
      const response = await api.get('/dashboard/slots', { params })
      
      if (response.data.success) {
        slots.value = response.data.data
      }
    } catch (err) {
      console.error('Fetch slots error:', err)
    }
  }

  async function fetchTransactions(locationId = null, limit = 10) {
    try {
      const params = { limit }
      if (locationId) params.locationId = locationId
      
      const response = await api.get('/dashboard/transactions', { params })
      
      if (response.data.success) {
        transactions.value = response.data.data
      }
    } catch (err) {
      console.error('Fetch transactions error:', err)
    }
  }

  async function refreshAll(locationId = null) {
    await Promise.all([
      fetchStats(locationId),
      fetchSlots(locationId),
      fetchTransactions(locationId)
    ])
  }

  return {
    // State
    stats,
    slots,
    transactions,
    loading,
    error,
    
    // Computed
    groupedSlots,
    
    // Actions
    fetchStats,
    fetchSlots,
    fetchTransactions,
    refreshAll
  }
})
