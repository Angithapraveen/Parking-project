/**
 * Toast Notification Composable
 * Provides a simple toast notification system
 */

import { useToastStore } from '../stores/toast'

export function useToast() {
  const toastStore = useToastStore()
  return toastStore
}
