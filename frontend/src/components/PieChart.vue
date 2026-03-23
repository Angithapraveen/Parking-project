<template>
  <div class="chart-container">
    <canvas ref="chartCanvas"></canvas>
  </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue'
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend
} from 'chart.js'

ChartJS.register(ArcElement, Tooltip, Legend)

const props = defineProps({
  data: {
    type: Object,
    required: true
  }
})

const chartCanvas = ref(null)
let chartInstance = null

const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      display: true,
      position: 'bottom',
      labels: {
        boxWidth: 12,
        padding: 10,
        font: {
          size: 11
        }
      }
    },
    tooltip: {
      padding: 8,
      titleFont: {
        size: 11
      },
      bodyFont: {
        size: 11
      }
    }
  }
}

onMounted(() => {
  if (props.data && props.data.labels && chartCanvas.value) {
    createChart()
  }
})

watch(() => props.data, () => {
  if (chartInstance) {
    chartInstance.destroy()
  }
  createChart()
}, { deep: true })

function createChart() {
  if (!chartCanvas.value || !props.data.labels) return

  const ctx = chartCanvas.value.getContext('2d')
  
  chartInstance = new ChartJS(ctx, {
    type: 'pie',
    data: {
      labels: props.data.labels || [],
      datasets: props.data.datasets || [{
        data: [],
        backgroundColor: [
          'rgba(59, 130, 246, 0.7)',
          'rgba(16, 185, 129, 0.7)',
          'rgba(245, 158, 11, 0.7)',
          'rgba(239, 68, 68, 0.7)',
          'rgba(139, 92, 246, 0.7)',
          'rgba(236, 72, 153, 0.7)'
        ],
        borderColor: [
          'rgba(59, 130, 246, 1)',
          'rgba(16, 185, 129, 1)',
          'rgba(245, 158, 11, 1)',
          'rgba(239, 68, 68, 1)',
          'rgba(139, 92, 246, 1)',
          'rgba(236, 72, 153, 1)'
        ],
        borderWidth: 1
      }]
    },
    options: chartOptions
  })
}
</script>

<style scoped>
.chart-container {
  position: relative;
  height: 100%;
  width: 100%;
}
</style>
