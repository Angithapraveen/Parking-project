/**
 * Axios API Service
 * Clean implementation - centralized API configuration
 */

import axios from 'axios'

// Get backend URL from environment variable or use default
const backendURL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'

const api = axios.create({
  baseURL: `${backendURL}/api`,
  headers: {
    'Content-Type': 'application/json'
  }
})

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// Response interceptor to handle errors
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    // Only handle authentication errors (401/403) for specific endpoints
    // Don't automatically logout on all 401/403 errors to avoid false logouts
    if (error.response?.status === 401 || error.response?.status === 403) {
      // Import auth store dynamically to avoid circular dependency
      const { useAuthStore } = await import('../stores/auth')
      const authStore = useAuthStore()
      
      // Only logout if:
      // 1. User is authenticated
      // 2. Token exists
      // 3. Not already on login page
      // 4. This is a critical auth endpoint (not a data fetch that might fail for other reasons)
      const currentPath = window.location.pathname
      const isAuthEndpoint = error.config?.url?.includes('/auth/') || 
                            error.config?.url?.includes('/profile') ||
                            error.config?.url?.includes('/users/me')
      
      if (authStore.isAuthenticated && authStore.token && 
          currentPath !== '/login' && !currentPath.startsWith('/login')) {
        
        // Only logout on critical auth endpoints or if explicitly unauthorized
        if (isAuthEndpoint || error.response?.data?.message?.toLowerCase().includes('unauthorized')) {
          authStore.logout()
          if (window.location.pathname !== '/login') {
            window.location.href = '/login'
          }
        }
      }
    }
    return Promise.reject(error)
  }
)

export default api
