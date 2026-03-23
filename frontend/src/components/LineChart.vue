<template>
  <div class="chart-container">
    <canvas ref="chartCanvas"></canvas>
  </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
} from 'chart.js'

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
)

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
      position: 'top',
      labels: {
        boxWidth: 12,
        padding: 8,
        font: {
          size: 11
        }
      }
    },
    tooltip: {
      mode: 'index',
      intersect: false,
      padding: 8,
      titleFont: {
        size: 11
      },
      bodyFont: {
        size: 11
      }
    }
  },
  scales: {
    x: {
      grid: {
        display: false
      },
      ticks: {
        font: {
          size: 10
        },
        padding: 4
      }
    },
    y: {
      beginAtZero: true,
      grid: {
        color: '#f3f4f6',
        drawBorder: false
      },
      ticks: {
        font: {
          size: 10
        },
        padding: 4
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
    type: 'line',
    data: {
      labels: props.data.labels || [],
      datasets: props.data.datasets || [{
        label: 'Parkings',
        data: [],
        borderColor: 'rgba(59, 130, 246, 1)',
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        tension: 0.4,
        fill: true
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
