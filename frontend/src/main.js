/**
 * Vue 3 Admin Application - Main Entry Point
 * Clean implementation
 */

import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import { useAuthStore } from './stores/auth'
import Toast from 'vue-toastification'
import 'vue-toastification/dist/index.css'
import './style.css'

const app = createApp(App)
const pinia = createPinia()

app.use(pinia)
app.use(router)

// Configure vue-toastification
app.use(Toast, {
  position: 'bottom-right',
  timeout: 2500,          // Auto close in 2.5 seconds
  closeOnClick: true,
  pauseOnHover: true,
  draggable: true,
  hideProgressBar: false,
  newestOnTop: true,      // Prevents stacking - newest on top
  icon: true,
  transition: 'Vue-Toastification__bounce',
  maxToasts: 3,           // Limit to 3 toasts max
  closeButton: 'button',   // Show close button
  preventDuplicates: true, // Prevent duplicate toasts
  filterBeforeCreate: (toast, toasts) => {
    // Prevent duplicate toasts with same content
    if (toasts.filter(t => t.content === toast.content).length !== 0) {
      return false
    }
    return toast
  }
})

// Initialize app - login page is the entry point
// Session restoration happens in router guard, not on app init
app.mount('#app')
