/**
 * Pinia Auth Store
 * Clean implementation - manages authentication state
 * 
 * State:
 * - token
 * - userId
 * - userLocations[]
 * - selectedLocationId
 */

import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import api from '../services/api'

export const useAuthStore = defineStore('auth', () => {
  // State
  const token = ref(localStorage.getItem('token') || null)
  const userId = ref(localStorage.getItem('userId') ? parseInt(localStorage.getItem('userId')) : null)
  const username = ref(localStorage.getItem('username') || null)
  const fullname = ref(localStorage.getItem('fullname') || null)
  const rolename = ref(localStorage.getItem('rolename') || null)
  const userLocations = ref(JSON.parse(localStorage.getItem('userLocations') || '[]'))
  const selectedLocationId = ref(localStorage.getItem('selectedLocationId') ? parseInt(localStorage.getItem('selectedLocationId')) : null)

  // Computed
  const isAuthenticated = computed(() => !!token.value && !!userId.value)
  
  // Computed: Profile initial (first letter of fullname)
  const profileInitial = computed(() => {
    if (fullname.value && fullname.value.length > 0) {
      return fullname.value.charAt(0).toUpperCase()
    }
    return 'U' // Fallback to 'U' if no fullname
  })

  /**
   * Login function
   * @param {string} email - User email
   * @param {string} password - User password
   * @returns {Promise<{success: boolean, message?: string}>}
   */
  async function login(email, password) {
    try {
      const trimmedEmail = email.trim()
      const trimmedPassword = password.trim()

      const response = await api.post('/auth/web/login', {
        email: trimmedEmail,
        password: trimmedPassword
      })
      
      if (response.data.success) {
        // Store token and user data
        token.value = response.data.token
        userId.value = response.data.userId
        rolename.value = response.data.rolename || ''
        const roleId = response.data.roleid || response.data.user?.roleId || null
        
        localStorage.setItem('token', response.data.token)
        localStorage.setItem('userId', response.data.userId.toString())
        localStorage.setItem('rolename', rolename.value)
        if (roleId) {
          localStorage.setItem('roleid', roleId.toString())
        }
        
        // Set axios authorization header
        api.defaults.headers.common['Authorization'] = `Bearer ${response.data.token}`

        // Fetch user info and locations after login
        await Promise.all([
          fetchUserInfo(),
          fetchUserLocations()
        ])
        
        return { success: true }
      }
      
      return { 
        success: false, 
        message: response.data.message || 'Login failed' 
      }
    } catch (error) {
      // Extract error message from backend response
      const errorMessage = error.response?.data?.message || 
                          error.response?.data?.errors?.[0]?.msg ||
                          'Login failed. Please try again.'
      
      return { 
        success: false, 
        message: errorMessage
      }
    }
  }

  /**
   * Fetch current user info from API
   * @returns {Promise<Object|null>}
   */
  async function fetchUserInfo() {
    try {
      if (!token.value) {
        return null
      }

      const response = await api.get('/auth/me')
      
      if (response.data.success) {
        username.value = response.data.user.username || ''
        fullname.value = response.data.user.fullname || ''
        rolename.value = response.data.user.rolename || ''
        
        localStorage.setItem('username', username.value)
        localStorage.setItem('fullname', fullname.value)
        localStorage.setItem('rolename', rolename.value)
        
        return response.data.user
      }
      
      return null
    } catch (error) {
      console.error('Failed to fetch user info:', error)
      return null
    }
  }

  /**
   * Logout function
   * Clears all auth data and redirects to login
   */
  function logout() {
    token.value = null
    userId.value = null
    username.value = null
    fullname.value = null
    rolename.value = null
    userLocations.value = []
    selectedLocationId.value = null
    
    localStorage.removeItem('token')
    localStorage.removeItem('userId')
    localStorage.removeItem('username')
    localStorage.removeItem('fullname')
    localStorage.removeItem('rolename')
    localStorage.removeItem('roleid')
    localStorage.removeItem('userLocations')
    localStorage.removeItem('selectedLocationId')
    
    delete api.defaults.headers.common['Authorization']
    
    // Redirect to login page
    if (window.location.pathname !== '/login') {
      window.location.href = '/login'
    }
  }

  /**
   * Set selected location ID
   * @param {number|null} locationId - Location ID to select
   */
  function setSelectedLocationId(locationId) {
    selectedLocationId.value = locationId
    if (locationId) {
      localStorage.setItem('selectedLocationId', locationId.toString())
    } else {
      localStorage.removeItem('selectedLocationId')
  }
  }

  /**
   * Fetch user locations
   * @returns {Promise<Array>}
   */
  async function fetchUserLocations() {
    try {
      if (!userId.value) {
        return []
      }

      // Use /users/locations (no userId param - backend gets it from JWT)
      const response = await api.get('/users/locations')
      
      if (response.data.success) {
        userLocations.value = response.data.data
        localStorage.setItem('userLocations', JSON.stringify(response.data.data))
        return response.data.data
      }
      
      return []
    } catch (error) {
      console.error('Failed to fetch user locations:', error)
      return []
    }
  }

  /**
   * Restore session from localStorage
   * @returns {Promise<boolean>}
   */
  async function restoreSession() {
    try {
      if (!token.value || !userId.value) {
        return false
      }

      // Set axios authorization header
      api.defaults.headers.common['Authorization'] = `Bearer ${token.value}`

      // Verify token and fetch user info by calling /auth/me
      try {
        await fetchUserInfo()
      } catch (error) {
        // Token invalid, logout
        if (error.response?.status === 401 || error.response?.status === 403) {
          logout()
          return false
        }
      }

      // Fetch user locations
      await fetchUserLocations()

      // Auto-select first location if only one
      if (userLocations.value.length === 1 && !selectedLocationId.value) {
        setSelectedLocationId(userLocations.value[0].id)
      }

      return true
    } catch (error) {
      console.error('Failed to restore session:', error)
      logout()
      return false
    }
  }

  // Initialize axios token if token exists
  if (token.value) {
    api.defaults.headers.common['Authorization'] = `Bearer ${token.value}`
  }

  return {
    // State
    token,
    userId,
    username,
    fullname,
    rolename,
    userLocations,
    selectedLocationId,
    
    // Computed
    isAuthenticated,
    profileInitial,
    
    // Actions
    login,
    logout,
    setSelectedLocationId,
    fetchUserLocations,
    fetchUserInfo,
    restoreSession
  }
})
