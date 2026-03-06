/**
 * Vue Router Configuration
 * Clean implementation
 */

import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const routes = [
  {
    path: '/',
    redirect: '/login'
  },
  {
    path: '/login',
    name: 'Login',
    component: () => import('../views/Login.vue'),
    meta: { requiresAuth: false }
  },
  {
    path: '/owner',
    component: () => import('../layouts/OwnerLayout.vue'),
    meta: { requiresAuth: true, requiresOwner: true },
    children: [
      {
        path: 'dashboard',
        name: 'OwnerDashboard',
        component: () => import('../views/OwnerDashboard.vue')
      },
      {
        path: 'locations/:locationId',
        name: 'OwnerLocationDetails',
        component: () => import('../views/OwnerLocationDetails.vue')
      }
    ]
  },
  {
    path: '/dashboard',
    component: () => import('../layouts/DashboardLayout.vue'),
    meta: { requiresAuth: true, requiresAdmin: true },
    children: [
      {
        path: '',
        name: 'Dashboard',
        component: () => import('../views/Dashboard.vue')
      },
      {
        path: '/parking-status',
        name: 'ParkingStatus',
        component: () => import('../views/ParkingStatus.vue')
      },
      {
        path: '/location-slot-management',
        name: 'LocationAndSlot',
        component: () => import('../views/LocationAndSlot.vue')
      },
      {
        path: '/transactions',
        name: 'Transactions',
        component: () => import('../views/Transactions.vue')
      },
      {
        path: '/locations',
        name: 'Locations',
        component: () => import('../views/LocationAndSlot.vue')
      },
      {
        path: '/vehicles',
        name: 'Vehicles',
        component: () => import('../views/Vehicles.vue')
      },
      {
        path: '/users',
        name: 'Users',
        component: () => import('../views/Users.vue')
      },
      {
        path: '/return-requests',
        name: 'ReturnRequests',
        component: () => import('../views/ReturnRequests.vue')
      },
      {
        path: '/whatsapp-logs',
        name: 'WhatsAppLogs',
        component: () => import('../views/WhatsAppLogs.vue')
      },
      {
        path: '/reports',
        name: 'Reports',
        component: () => import('../views/Reports.vue')
      },
      {
        path: '/settings',
        name: 'Settings',
        component: () => import('../views/Settings.vue')
      }
    ]
  },
  {
    path: '/driver',
    component: () => import('../layouts/EmptyLayout.vue'), // Drivers use mobile UI, usually no sidebar or standard dashboard layout
    meta: { requiresAuth: true, requiresDriver: true },
    children: [
      {
        path: 'dashboard',
        name: 'DriverDashboard',
        component: () => import('../views/Driver/DriverDashboard.vue')
      },
      {
        path: 'profile',
        name: 'DriverProfile',
        component: () => import('../views/Driver/DriverProfile.vue')
      }
    ]
  },
  {
    path: '/profile',
    component: () => import('../layouts/DashboardLayout.vue'),
    meta: { requiresAuth: true },
    children: [
      {
        path: '',
        name: 'Profile',
        component: () => import('../views/Profile.vue')
      }
    ]
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

// Navigation guard to check authentication
router.beforeEach(async (to, from, next) => {
  const authStore = useAuthStore()

  // Check if route requires authentication (check both parent and matched routes)
  const requiresAuth = to.meta.requiresAuth || to.matched.some(record => record.meta.requiresAuth)

  if (requiresAuth) {
    // Protected route - validate authentication

    // If no token exists, redirect to login immediately
    if (!authStore.token) {
      next('/login')
      return
    }

    // Token exists - validate session by restoring it
    // This will verify token validity and check user status
    const restored = await authStore.restoreSession()

    if (!restored) {
      // Session restoration failed (invalid token, inactive user, etc.)
      // Clear any stale data and redirect to login
      authStore.logout()
      next('/login')
      return
    }

    // Check role-based access
    const roleId = parseInt(localStorage.getItem('roleid') || '0')
    const roleName = (authStore.rolename || '').toUpperCase()
    const requiresOwner = to.matched.some(record => record.meta.requiresOwner)
    const requiresAdmin = to.matched.some(record => record.meta.requiresAdmin)
    const requiresDriver = to.matched.some(record => record.meta.requiresDriver)

    // DRIVER routes
    if (requiresDriver) {
      if (roleName === 'DRIVER' || roleId === 2) {
        next()
        return
      } else {
        // Not a driver, redirect to their home
        if (roleName === 'OWNER' || roleId === 3) {
          next('/owner/dashboard')
        } else if (roleName === 'ADMIN' || roleId === 1) {
          next('/dashboard')
        } else {
          authStore.logout()
          next('/login')
        }
        return
      }
    }

    // OWNER routes
    if (requiresOwner) {
      if (roleName === 'OWNER' || roleId === 3) {
        next()
        return
      } else {
        // Not an owner, redirect if driver
        if (roleName === 'DRIVER' || roleId === 2) {
          next('/driver/dashboard')
        } else if (roleName === 'ADMIN' || roleId === 1) {
          next('/dashboard')
        } else {
          authStore.logout()
          next('/login')
        }
        return
      }
    }

    // ADMIN routes
    if (requiresAdmin) {
      if (roleName === 'ADMIN' || roleId === 1) {
        next()
        return
      } else {
        // Not an admin, redirect if driver or owner
        if (roleName === 'DRIVER' || roleId === 2) {
          next('/driver/dashboard')
        } else if (roleName === 'OWNER' || roleId === 3) {
          next('/owner/dashboard')
        } else {
          authStore.logout()
          next('/login')
        }
        return
      }
    }

    // Default: allow access if authenticated
    next()
  } else {
    // Public route (login page)

    // If user is already authenticated, redirect based on role
    if (authStore.token) {
      const restored = await authStore.restoreSession()
      if (restored) {
        const roleId = parseInt(localStorage.getItem('roleid') || '0')
        const roleName = (authStore.rolename || '').toUpperCase()

        if (roleName === 'DRIVER' || roleId === 2) {
          next('/driver/dashboard')
          return
        } else if (roleName === 'OWNER' || roleId === 3) {
          next('/owner/dashboard')
          return
        } else if (roleName === 'ADMIN' || roleId === 1) {
          next('/dashboard')
          return
        }
      }
      // Invalid session, clear it
      authStore.logout()
    }

    // Allow access to login page
    next()
  }
})

export default router
