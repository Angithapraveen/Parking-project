<template>
  <div 
    :class="[
      'slot-card rounded-md p-1.5 border transition-all duration-200 hover:shadow-sm',
      statusClasses
    ]"
  >
    <div class="flex items-center justify-between gap-1.5">
      <div class="flex-1 min-w-0">
        <p class="font-medium text-xs text-gray-800 truncate leading-tight">{{ slotNumber }}</p>
      </div>
      <div :class="['status-icon p-1 rounded-full text-xs flex-shrink-0', iconBgClass]">
        {{ statusIcon }}
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  slot: {
    type: Object,
    required: true
  }
})

const status = computed(() => props.slot.status || props.slot.Status)
const slotNumber = computed(() => props.slot.slotnumber || props.slot.SlotNumber)
const locationName = computed(() => props.slot.locationname || props.slot.LocationName || 'N/A')

const statusClasses = computed(() => {
  const classes = {
    AVAILABLE: 'border-green-200 bg-green-50/80',
    OCCUPIED: 'border-red-200 bg-red-50/80',
    MAINTENANCE: 'border-yellow-200 bg-yellow-50/80'
  }
  return classes[status.value] || classes.AVAILABLE
})

const iconBgClass = computed(() => {
  const classes = {
    AVAILABLE: 'bg-green-100 text-green-600',
    OCCUPIED: 'bg-red-100 text-red-600',
    MAINTENANCE: 'bg-yellow-100 text-yellow-600'
  }
  return classes[status.value] || classes.AVAILABLE
})

const statusIcon = computed(() => {
  const icons = {
    AVAILABLE: '✓',
    OCCUPIED: '✗',
    MAINTENANCE: '⚙'
  }
  return icons[status.value] || '✓'
})
</script>
