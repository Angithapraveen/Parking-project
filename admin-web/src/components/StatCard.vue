<template>
  <div 
    :class="[
      'stat-card group cursor-pointer transition-all duration-300 hover:scale-105 hover:shadow-xl',
      bgGradient
    ]"
    @click="$emit('click')"
  >
    <div class="flex items-center justify-between h-full relative overflow-hidden">
      <div class="flex-1 relative z-10">
        <p class="text-white/90 text-xs font-medium mb-1.5">{{ title }}</p>
        <p class="text-white text-2xl font-bold leading-tight">{{ value }}</p>
      </div>
      <div class="absolute right-0 top-0 bottom-0 flex items-center justify-center opacity-[0.08] group-hover:opacity-[0.15] transition-opacity pointer-events-none">
        <component :is="iconComponent" class="stat-icon" />
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, h } from 'vue'

const props = defineProps({
  title: {
    type: String,
    required: true
  },
  value: {
    type: [Number, String],
    required: true
  },
  icon: {
    type: String,
    required: true
  },
  color: {
    type: String,
    default: 'blue',
    validator: (value) => ['blue', 'green', 'red', 'yellow', 'purple'].includes(value)
  }
})

const bgGradient = computed(() => {
  const gradients = {
    blue: 'bg-gradient-to-br from-blue-500 to-blue-600',
    green: 'bg-gradient-to-br from-green-500 to-green-600',
    red: 'bg-gradient-to-br from-red-500 to-red-600',
    yellow: 'bg-gradient-to-br from-yellow-500 to-yellow-600',
    purple: 'bg-gradient-to-br from-purple-500 to-purple-600'
  }
  return gradients[props.color] || gradients.blue
})

const iconComponent = computed(() => {
  const icons = {
    // CheckCircle for Available
    'available': () => h('svg', { fill: 'none', stroke: 'currentColor', viewBox: '0 0 24 24', class: 'stat-icon' }, [
      h('path', { 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'stroke-width': '2', d: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z' })
    ]),
    // CarFront for Occupied
    'occupied': () => h('svg', { fill: 'none', stroke: 'currentColor', viewBox: '0 0 24 24', class: 'stat-icon' }, [
      h('path', { 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'stroke-width': '2', d: 'M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z' }),
      h('path', { 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'stroke-width': '2', d: 'M9 10a2 2 0 1 1 4 0' })
    ]),
    // ParkingSquare for Total Slots
    'parkingSquare': () => h('svg', { fill: 'none', stroke: 'currentColor', viewBox: '0 0 24 24', class: 'stat-icon' }, [
      h('rect', { x: '3', y: '3', width: '18', height: '18', rx: '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'stroke-width': '2' }),
      h('path', { 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'stroke-width': '2', d: 'M9 7h4a2 2 0 012 2v6a2 2 0 01-2 2H9V7z' })
    ]),
    // Wrench for Maintenance
    'maintenance': () => h('svg', { fill: 'none', stroke: 'currentColor', viewBox: '0 0 24 24', class: 'stat-icon' }, [
      h('path', { 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'stroke-width': '2', d: 'M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z' }),
      h('path', { 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'stroke-width': '2', d: 'M15 12a3 3 0 11-6 0 3 3 0 016 0z' })
    ]),
    // Active Parkings (Lightning bolt)
    'active': () => h('svg', { fill: 'none', stroke: 'currentColor', viewBox: '0 0 24 24', class: 'stat-icon' }, [
      h('path', { 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'stroke-width': '2', d: 'M13 10V3L4 14h7v7l9-11h-7z' })
    ]),
    // Total Vehicles (Truck/Vehicle)
    'vehicles': () => h('svg', { fill: 'none', stroke: 'currentColor', viewBox: '0 0 24 24', class: 'stat-icon' }, [
      h('path', { 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'stroke-width': '2', d: 'M8 7h8m0 0a2 2 0 012 2v6a2 2 0 01-2 2H8a2 2 0 01-2-2V9a2 2 0 012-2zm-5 3h2m14 0h2M5 10v8m14-8v8M9 17a2 2 0 11-4 0 2 2 0 014 0zm10 0a2 2 0 11-4 0 2 2 0 014 0z' })
    ])
  }
  return icons[props.icon] || (() => h('span', props.icon))
})
</script>

<style scoped>
.stat-card {
  @apply rounded-lg p-4 shadow-md;
  min-height: 90px;
}

.stat-icon {
  width: 64px;
  height: 64px;
  color: white;
  stroke-width: 1.5;
}
</style>
