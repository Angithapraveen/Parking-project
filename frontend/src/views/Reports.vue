<template>
  <div class="reports p-6">
    <!-- Page Header -->
    <div class="flex items-center justify-between mb-6">
      <h1 class="text-3xl font-bold text-gray-800">Reports</h1>
      <div class="flex gap-2">
        <button 
          @click="exportToCSV"
          class="px-4 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg font-medium transition-colors flex items-center gap-2"
        >
          <span>📊</span>
          Export CSV
        </button>
        <button 
          @click="exportToExcel"
          class="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-medium transition-colors flex items-center gap-2"
        >
          <span>📈</span>
          Export Excel
        </button>
      </div>
    </div>

    <!-- Loading State -->
    <div v-if="loading" class="text-center py-12">
      <div class="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
      <p class="mt-2 text-sm text-gray-600">Loading reports...</p>
    </div>

    <!-- Error State -->
    <div v-else-if="error" class="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
      {{ error }}
    </div>

    <!-- Main Content -->
    <div v-else>
      <!-- Report Filters Section -->
      <div class="bg-white rounded-xl shadow-sm p-6 mb-6">
        <h2 class="text-lg font-semibold text-gray-800 mb-4">Filters</h2>
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          <!-- Location Filter -->
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-2">Location</label>
            <select 
              v-model="filters.locationId"
              @change="applyFilters"
              class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Locations</option>
              <option v-for="loc in locations" :key="loc.id" :value="loc.id">
                {{ loc.name }}
              </option>
            </select>
          </div>

          <!-- From Date -->
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-2">From Date</label>
            <input 
              v-model="filters.fromDate"
              type="date"
              @change="applyFilters"
              class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <!-- To Date -->
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-2">To Date</label>
            <input 
              v-model="filters.toDate"
              type="date"
              @change="applyFilters"
              class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <!-- Vehicle Type Filter -->
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-2">Vehicle Type</label>
            <select 
              v-model="filters.vehicleType"
              @change="applyFilters"
              class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All</option>
              <option value="CAR">CAR</option>
              <option value="BIKE">BIKE</option>
            </select>
          </div>

          <!-- Status Filter -->
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-2">Status</label>
            <select 
              v-model="filters.status"
              @change="applyFilters"
              class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All</option>
              <option value="ACTIVE">ACTIVE</option>
              <option value="COMPLETED">COMPLETED</option>
            </select>
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
          <!-- Floor Filter -->
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-2">Floor</label>
            <select 
              v-model="filters.floor"
              @change="applyFilters"
              class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All</option>
              <option value="Basement">Basement</option>
              <option value="Ground">Ground Floor</option>
              <option value="1st">1st Floor</option>
              <option value="2nd">2nd Floor</option>
              <option value="3rd">3rd Floor</option>
              <option value="4th">4th Floor</option>
              <option value="5th">5th Floor</option>
            </select>
          </div>

          <!-- Reset Filters Button -->
          <div class="flex items-end">
            <button 
              @click="resetFilters"
              class="w-full px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg font-medium transition-colors"
            >
              Reset Filters
            </button>
          </div>
        </div>
      </div>

      <!-- Summary KPI Cards -->
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-6">
        <!-- Total Parkings -->
        <div class="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl shadow-lg p-6 text-white relative overflow-hidden">
          <div class="flex items-center justify-between relative z-10">
            <div>
              <p class="text-blue-100 text-sm font-medium mb-1">Total Parkings</p>
              <p class="text-3xl font-bold">{{ summary.totalCount || 0 }}</p>
            </div>
          </div>
          <div class="absolute right-0 top-0 bottom-0 flex items-center justify-center opacity-[0.08] pointer-events-none">
            <component :is="barChart3Icon" class="w-16 h-16 text-white" />
          </div>
        </div>

        <!-- Active Parkings -->
        <div class="bg-gradient-to-br from-green-500 to-green-600 rounded-xl shadow-lg p-6 text-white relative overflow-hidden">
          <div class="flex items-center justify-between relative z-10">
            <div>
              <p class="text-green-100 text-sm font-medium mb-1">Active Parkings</p>
              <p class="text-3xl font-bold">{{ summary.activeCount || 0 }}</p>
            </div>
          </div>
          <div class="absolute right-0 top-0 bottom-0 flex items-center justify-center opacity-[0.08] pointer-events-none">
            <component :is="parkingSquareIcon" class="w-16 h-16 text-white" />
          </div>
        </div>

        <!-- Completed Parkings -->
        <div class="bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl shadow-lg p-6 text-white relative overflow-hidden">
          <div class="flex items-center justify-between relative z-10">
            <div>
              <p class="text-purple-100 text-sm font-medium mb-1">Completed</p>
              <p class="text-3xl font-bold">{{ summary.completedCount || 0 }}</p>
            </div>
          </div>
          <div class="absolute right-0 top-0 bottom-0 flex items-center justify-center opacity-[0.08] pointer-events-none">
            <component :is="checkCircleIcon" class="w-16 h-16 text-white" />
          </div>
        </div>

        <!-- Return Requests -->
        <div class="bg-gradient-to-br from-yellow-500 to-yellow-600 rounded-xl shadow-lg p-6 text-white relative overflow-hidden">
          <div class="flex items-center justify-between relative z-10">
            <div>
              <p class="text-yellow-100 text-sm font-medium mb-1">Return Requests</p>
              <p class="text-3xl font-bold">{{ summary.returnRequestCount || 0 }}</p>
            </div>
          </div>
          <div class="absolute right-0 top-0 bottom-0 flex items-center justify-center opacity-[0.08] pointer-events-none">
            <component :is="undo2Icon" class="w-16 h-16 text-white" />
          </div>
        </div>

        <!-- Average Duration -->
        <div class="bg-gradient-to-br from-indigo-500 to-indigo-600 rounded-xl shadow-lg p-6 text-white relative overflow-hidden">
          <div class="flex items-center justify-between relative z-10">
            <div>
              <p class="text-indigo-100 text-sm font-medium mb-1">Avg Duration</p>
              <p class="text-2xl font-bold">{{ summary.avgDuration || '0h 0m' }}</p>
            </div>
          </div>
          <div class="absolute right-0 top-0 bottom-0 flex items-center justify-center opacity-[0.08] pointer-events-none">
            <component :is="clockIcon" class="w-16 h-16 text-white" />
          </div>
        </div>
      </div>

      <!-- Charts Section -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <!-- Parking Count by Date -->
        <div class="bg-white rounded-xl shadow-sm p-6">
          <h3 class="text-lg font-semibold text-gray-800 mb-4">Parking Count by Date</h3>
          <div class="h-64">
            <LineChart :data="chartData.dateWise" />
          </div>
        </div>

        <!-- Slot Utilization by Floor -->
        <div class="bg-white rounded-xl shadow-sm p-6">
          <h3 class="text-lg font-semibold text-gray-800 mb-4">Slot Utilization by Floor</h3>
          <div class="h-64">
            <PieChart :data="chartData.floorWise" />
          </div>
        </div>

        <!-- Vehicle Type Distribution -->
        <div class="bg-white rounded-xl shadow-sm p-6">
          <h3 class="text-lg font-semibold text-gray-800 mb-4">Vehicle Type Distribution</h3>
          <div class="h-64">
            <PieChart :data="chartData.vehicleType" />
          </div>
        </div>

        <!-- Location-wise Parking Count -->
        <div class="bg-white rounded-xl shadow-sm p-6">
          <h3 class="text-lg font-semibold text-gray-800 mb-4">Location-wise Parking Count</h3>
          <div class="h-64">
            <BarChart :data="chartData.locationWise" />
          </div>
        </div>
      </div>

      <!-- Detailed Report Table -->
      <div class="bg-white rounded-xl shadow-sm p-6">
        <div class="flex items-center justify-between mb-4">
          <h3 class="text-lg font-semibold text-gray-800">Detailed Report</h3>
          <div class="text-sm text-gray-600">
            Showing {{ paginatedData.length }} of {{ reportDetails.length }} records
          </div>
        </div>

        <!-- Empty State -->
        <div v-if="reportDetails.length === 0" class="text-center py-12">
          <p class="text-gray-500 text-lg">No data available for the selected filters</p>
        </div>

        <!-- Table -->
        <div v-else class="overflow-x-auto">
          <table class="w-full">
            <thead>
              <tr class="bg-gray-50 border-b border-gray-200">
                <th class="py-3 px-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider cursor-pointer" @click="sortBy('date')">
                  Date
                  <span v-if="sortField === 'date'" class="ml-1">{{ sortOrder === 'asc' ? '↑' : '↓' }}</span>
                </th>
                <th class="py-3 px-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider cursor-pointer" @click="sortBy('vehiclenumber')">
                  Vehicle Number
                  <span v-if="sortField === 'vehiclenumber'" class="ml-1">{{ sortOrder === 'asc' ? '↑' : '↓' }}</span>
                </th>
                <th class="py-3 px-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Vehicle Type</th>
                <th class="py-3 px-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Slot</th>
                <th class="py-3 px-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Floor</th>
                <th class="py-3 px-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Location</th>
                <th class="py-3 px-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Driver</th>
                <th class="py-3 px-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider cursor-pointer" @click="sortBy('checkintime')">
                  Check-In
                  <span v-if="sortField === 'checkintime'" class="ml-1">{{ sortOrder === 'asc' ? '↑' : '↓' }}</span>
                </th>
                <th class="py-3 px-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Check-Out</th>
                <th class="py-3 px-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Duration</th>
                <th class="py-3 px-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Status</th>
                <th class="py-3 px-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Return Request</th>
              </tr>
            </thead>
            <tbody>
              <tr 
                v-for="(row, index) in paginatedData" 
                :key="index"
                class="border-b border-gray-100 hover:bg-gray-50 transition-colors"
              >
                <td class="py-3 px-4 text-sm">{{ formatDate(row.date) }}</td>
                <td class="py-3 px-4 text-sm font-medium">{{ row.vehiclenumber }}</td>
                <td class="py-3 px-4 text-sm">{{ row.vehicletype || 'N/A' }}</td>
                <td class="py-3 px-4 text-sm">{{ row.slotnumber || 'N/A' }}</td>
                <td class="py-3 px-4 text-sm">{{ row.floor || 'N/A' }}</td>
                <td class="py-3 px-4 text-sm">{{ row.locationname || 'N/A' }}</td>
                <td class="py-3 px-4 text-sm">{{ row.drivername || 'N/A' }}</td>
                <td class="py-3 px-4 text-sm">{{ formatDateTime(row.checkintime) }}</td>
                <td class="py-3 px-4 text-sm">{{ row.checkouttime ? formatDateTime(row.checkouttime) : 'N/A' }}</td>
                <td class="py-3 px-4 text-sm">{{ row.duration || 'N/A' }}</td>
                <td class="py-3 px-4 text-sm">
                  <span :class="getStatusClass(row.status)" class="px-2 py-1 rounded-full text-xs font-medium">
                    {{ row.status }}
                  </span>
                </td>
                <td class="py-3 px-4 text-sm">
                  <span v-if="row.returnrequested" class="px-2 py-1 bg-yellow-100 text-yellow-800 rounded-full text-xs font-medium">
                    Yes
                  </span>
                  <span v-else class="text-gray-400">No</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Pagination -->
        <div v-if="reportDetails.length > itemsPerPage" class="flex items-center justify-between mt-6 pt-4 border-t border-gray-200">
          <div class="text-sm text-gray-600">
            Page {{ currentPage }} of {{ totalPages }}
          </div>
          <div class="flex gap-2">
            <button 
              @click="currentPage--"
              :disabled="currentPage === 1"
              class="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Previous
            </button>
            <button 
              @click="currentPage++"
              :disabled="currentPage === totalPages"
              class="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, h } from 'vue'
import { useToast } from 'vue-toastification'
import { useAuthStore } from '../stores/auth'
import api from '../services/api'
import BarChart from '../components/BarChart.vue'
import PieChart from '../components/PieChart.vue'
import LineChart from '../components/LineChart.vue'

const toast = useToast()
const authStore = useAuthStore()

const locations = ref([])
const summary = ref({
  totalCount: 0,
  activeCount: 0,
  completedCount: 0,
  returnRequestCount: 0,
  avgDuration: '0h 0m'
})
const reportDetails = ref([])
const chartDataRaw = ref({
  dateWiseParkingCount: [],
  floorWiseUtilization: [],
  vehicleTypeDistribution: [],
  locationWiseCount: []
})
const loading = ref(false)
const error = ref(null)

const filters = ref({
  locationId: '',
  fromDate: '',
  toDate: '',
  vehicleType: '',
  status: '',
  floor: ''
})

// Pagination
const currentPage = ref(1)
const itemsPerPage = 50

// Sorting
const sortField = ref('checkintime')
const sortOrder = ref('desc')

// Computed chart data
const chartData = computed(() => {
  // Date-wise parking count (Line Chart)
  const dateWise = {
    labels: chartDataRaw.value.dateWiseParkingCount.map(item => formatDate(item.date)),
    datasets: [{
      label: 'Parkings',
      data: chartDataRaw.value.dateWiseParkingCount.map(item => item.count),
      borderColor: 'rgba(59, 130, 246, 1)',
      backgroundColor: 'rgba(59, 130, 246, 0.1)',
      tension: 0.4,
      fill: true
    }]
  }

  // Floor-wise utilization (Pie Chart)
  const floorWise = {
    labels: chartDataRaw.value.floorWiseUtilization.map(item => item.floor),
    datasets: [{
      data: chartDataRaw.value.floorWiseUtilization.map(item => item.count),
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
  }

  // Vehicle type distribution (Pie Chart)
  const vehicleType = {
    labels: chartDataRaw.value.vehicleTypeDistribution.map(item => item.type),
    datasets: [{
      data: chartDataRaw.value.vehicleTypeDistribution.map(item => item.count),
      backgroundColor: [
        'rgba(59, 130, 246, 0.7)',
        'rgba(16, 185, 129, 0.7)',
        'rgba(245, 158, 11, 0.7)'
      ],
      borderColor: [
        'rgba(59, 130, 246, 1)',
        'rgba(16, 185, 129, 1)',
        'rgba(245, 158, 11, 1)'
      ],
      borderWidth: 1
    }]
  }

  // Location-wise count (Bar Chart)
  const locationWise = {
    labels: chartDataRaw.value.locationWiseCount.map(item => item.location),
    datasets: [{
      label: 'Parkings',
      data: chartDataRaw.value.locationWiseCount.map(item => item.count),
      backgroundColor: 'rgba(59, 130, 246, 0.5)',
      borderColor: 'rgba(59, 130, 246, 1)',
      borderWidth: 1
    }]
  }

  return { dateWise, floorWise, vehicleType, locationWise }
})

// Paginated and sorted data
const sortedData = computed(() => {
  const data = [...reportDetails.value]
  
  data.sort((a, b) => {
    let aVal = a[sortField.value]
    let bVal = b[sortField.value]
    
    if (sortField.value === 'date' || sortField.value === 'checkintime') {
      aVal = new Date(aVal)
      bVal = new Date(bVal)
    }
    
    if (sortOrder.value === 'asc') {
      return aVal > bVal ? 1 : -1
    } else {
      return aVal < bVal ? 1 : -1
    }
  })
  
  return data
})

const totalPages = computed(() => {
  return Math.ceil(sortedData.value.length / itemsPerPage)
})

const paginatedData = computed(() => {
  const start = (currentPage.value - 1) * itemsPerPage
  const end = start + itemsPerPage
  return sortedData.value.slice(start, end)
})

// Methods
const fetchSummary = async () => {
  try {
    const params = buildQueryParams()
    const response = await api.get('/reports/summary', { params })
    if (response.data.success) {
      summary.value = response.data.data
    }
  } catch (err) {
    console.error('Error fetching summary:', err)
    toast.error('Failed to fetch report summary')
  }
}

const fetchCharts = async () => {
  try {
    const params = buildQueryParams()
    const response = await api.get('/reports/charts', { params })
    if (response.data.success) {
      chartDataRaw.value = response.data.data
    }
  } catch (err) {
    console.error('Error fetching charts:', err)
    toast.error('Failed to fetch chart data')
  }
}

const fetchDetails = async () => {
  try {
    loading.value = true
    const params = buildQueryParams()
    if (filters.value.floor) {
      params.floor = filters.value.floor
    }
    const response = await api.get('/reports/details', { params })
    if (response.data.success) {
      reportDetails.value = response.data.data
      currentPage.value = 1 // Reset to first page
    }
  } catch (err) {
    console.error('Error fetching details:', err)
    toast.error('Failed to fetch report details')
    error.value = 'Failed to load report data'
  } finally {
    loading.value = false
  }
}

const buildQueryParams = () => {
  const params = {}
  if (filters.value.locationId) params.locationId = filters.value.locationId
  if (filters.value.fromDate) params.fromDate = filters.value.fromDate
  if (filters.value.toDate) params.toDate = filters.value.toDate
  if (filters.value.vehicleType) params.vehicleType = filters.value.vehicleType
  if (filters.value.status) params.status = filters.value.status
  return params
}

const applyFilters = () => {
  fetchSummary()
  fetchCharts()
  fetchDetails()
}

const resetFilters = () => {
  const today = new Date()
  const firstDay = new Date(today.getFullYear(), today.getMonth(), 1)
  
  filters.value = {
    locationId: '',
    fromDate: formatDateInput(firstDay),
    toDate: formatDateInput(today),
    vehicleType: '',
    status: '',
    floor: ''
  }
  applyFilters()
}

const sortBy = (field) => {
  if (sortField.value === field) {
    sortOrder.value = sortOrder.value === 'asc' ? 'desc' : 'asc'
  } else {
    sortField.value = field
    sortOrder.value = 'asc'
  }
}

const formatDate = (date) => {
  if (!date) return 'N/A'
  const d = new Date(date)
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
}

const formatDateTime = (dateTime) => {
  if (!dateTime) return 'N/A'
  const d = new Date(dateTime)
  return d.toLocaleString('en-US', { 
    year: 'numeric', 
    month: 'short', 
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

const formatDateInput = (date) => {
  const d = new Date(date)
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const getStatusClass = (status) => {
  if (status === 'ACTIVE') {
    return 'bg-green-100 text-green-800'
  } else if (status === 'COMPLETED') {
    return 'bg-gray-100 text-gray-800'
  }
  return 'bg-gray-100 text-gray-800'
}

const exportToCSV = () => {
  if (reportDetails.value.length === 0) {
    toast.warning('No data to export')
    return
  }

  const headers = ['Date', 'Vehicle Number', 'Vehicle Type', 'Slot', 'Floor', 'Location', 'Driver', 'Check-In', 'Check-Out', 'Duration', 'Status', 'Return Requested']
  const rows = sortedData.value.map(row => [
    formatDate(row.date),
    row.vehiclenumber,
    row.vehicletype || '',
    row.slotnumber || '',
    row.floor || '',
    row.locationname || '',
    row.drivername || '',
    formatDateTime(row.checkintime),
    row.checkouttime ? formatDateTime(row.checkouttime) : '',
    row.duration || '',
    row.status,
    row.returnrequested ? 'Yes' : 'No'
  ])

  const csvContent = [
    headers.join(','),
    ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
  ].join('\n')

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const link = document.createElement('a')
  const url = URL.createObjectURL(blob)
  link.setAttribute('href', url)
  link.setAttribute('download', `parking-report-${new Date().toISOString().split('T')[0]}.csv`)
  link.style.visibility = 'hidden'
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  toast.success('CSV exported successfully')
}

const exportToExcel = () => {
  // For Excel export, we'll use CSV format (can be enhanced with a library like xlsx)
  exportToCSV()
  toast.info('Excel export uses CSV format. Open in Excel for best results.')
}

async function fetchLocations() {
  try {
    if (authStore.userLocations.length > 0) {
      locations.value = authStore.userLocations
    } else {
      const response = await api.get('/users/locations')
      if (response.data.success) {
        locations.value = response.data.data
        authStore.userLocations = response.data.data
        localStorage.setItem('userLocations', JSON.stringify(response.data.data))
      }
    }
  } catch (err) {
    console.error('Failed to fetch locations:', err)
  }
}

// Initialize
onMounted(async () => {
  // Fetch locations first
  await fetchLocations()
  
  // Set default date range (current month)
  const today = new Date()
  const firstDay = new Date(today.getFullYear(), today.getMonth(), 1)
  filters.value.fromDate = formatDateInput(firstDay)
  filters.value.toDate = formatDateInput(today)

  applyFilters()
})

// Icon components (Lucide-style outline SVG)
const barChart3Icon = () => h('svg', { fill: 'none', stroke: 'currentColor', viewBox: '0 0 24 24', 'stroke-width': '1.5' }, [
  h('path', { 'stroke-linecap': 'round', 'stroke-linejoin': 'round', d: 'M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z' })
])

const parkingSquareIcon = () => h('svg', { fill: 'none', stroke: 'currentColor', viewBox: '0 0 24 24', 'stroke-width': '1.5' }, [
  h('rect', { x: '3', y: '3', width: '18', height: '18', rx: '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
  h('path', { 'stroke-linecap': 'round', 'stroke-linejoin': 'round', d: 'M9 7h4a2 2 0 012 2v6a2 2 0 01-2 2H9V7z' })
])

const checkCircleIcon = () => h('svg', { fill: 'none', stroke: 'currentColor', viewBox: '0 0 24 24', 'stroke-width': '1.5' }, [
  h('path', { 'stroke-linecap': 'round', 'stroke-linejoin': 'round', d: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z' })
])

const undo2Icon = () => h('svg', { fill: 'none', stroke: 'currentColor', viewBox: '0 0 24 24', 'stroke-width': '1.5' }, [
  h('path', { 'stroke-linecap': 'round', 'stroke-linejoin': 'round', d: 'M15 15l6-6m0 0l-6-6m6 6H9a6 6 0 000 12h3' })
])

const clockIcon = () => h('svg', { fill: 'none', stroke: 'currentColor', viewBox: '0 0 24 24', 'stroke-width': '1.5' }, [
  h('circle', { cx: '12', cy: '12', r: '10', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
  h('path', { 'stroke-linecap': 'round', 'stroke-linejoin': 'round', d: 'M12 6v6l4 2' })
])
</script>

<style scoped>
</style>
