<template>
  <div class="owner-location-details">
    <!-- Sub Header -->
    <div class="sub-header mb-6">
      <button 
        @click="router.push('/owner/dashboard')"
        class="back-button"
      >
        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
        </svg>
        Back
      </button>
      <h1 class="text-2xl font-bold text-gray-800">{{ locationName || 'Location Details' }}</h1>
    </div>

    <!-- Loading State -->
    <div v-if="loading" class="text-center py-12">
      <div class="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
      <p class="mt-2 text-sm text-gray-600">Loading location data...</p>
    </div>

    <!-- Error State -->
    <div v-else-if="error" class="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
      {{ error }}
    </div>

    <!-- Content -->
    <div v-else>
      <!-- Tabs -->
      <div class="tabs mb-6">
        <button
          v-for="tab in tabs"
          :key="tab.id"
          @click="activeTab = tab.id"
          :class="[
            'tab-button',
            activeTab === tab.id ? 'tab-button-active' : 'tab-button-inactive'
          ]"
        >
          {{ tab.label }}
        </button>
      </div>

      <!-- Tab Content -->
      <div class="tab-content">
        <!-- Slots Tab -->
        <div v-if="activeTab === 'slots'" class="tab-panel">
          <!-- Toolbar: Arrange Slots + Add Slot -->
          <div class="flex justify-between items-center mb-4">
            <div class="flex items-center gap-3">
              <label class="text-sm font-medium text-gray-700">Arrange Slots:</label>
              <select
                v-model="arrangementMode"
                @change="onArrangementModeChange"
                class="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary-color)]"
              >
                <option value="ASCENDING">Ascending Order</option>
                <option value="CUSTOM">Custom Order</option>
              </select>
            </div>
            <button
              @click="openAddSlotModal"
              class="px-4 py-2 bg-[var(--primary-color)] text-white rounded-lg hover:bg-[var(--primary-color-hover)] transition-colors font-medium"
            >
              Add Slot
            </button>
          </div>

          <div v-if="slotsLoading" class="text-center py-8">
            <div class="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-blue-500"></div>
          </div>
          <div v-else-if="slots.length === 0" class="text-center py-8 text-gray-400">
            No slots found
          </div>
          <div v-else>
            <!-- Floor-wise Slot Grouping -->
            <div v-for="(floorSlots, floor) in groupedSlots" :key="floor" class="mb-6">
              <h3 class="text-lg font-semibold text-gray-800 mb-3">{{ getFloorLabel(parseInt(floor, 10)) }}</h3>
              <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <div 
                  v-for="(slot, index) in floorSlots" 
                  :key="slot.Id || slot.id"
                  :class="[
                    'p-4 rounded-lg border-2 relative',
                    arrangementMode === 'CUSTOM' ? 'cursor-move' : '',
                    (slot.Status || slot.status || '').toUpperCase() === 'AVAILABLE' ? 'slot-available' :
                    (slot.Status || slot.status || '').toUpperCase() === 'OCCUPIED' ? 'slot-occupied' :
                    (slot.Status || slot.status || '').toUpperCase() === 'DISABLED' ? 'slot-disabled' :
                    'slot-maintenance',
                    { 'dragging': draggedSlot && (draggedSlot.Id || draggedSlot.id) === (slot.Id || slot.id) }
                  ]"
                  :draggable="arrangementMode === 'CUSTOM'"
                  @dragstart="onDragStart($event, slot, parseInt(floor, 10), index)"
                  @dragover.prevent="onDragOver($event)"
                  @drop="onDrop($event, slot, parseInt(floor, 10), index)"
                  @dragend="onDragEnd"
                >
                  <!-- Custom Order Controls (Top Left) -->
                  <div v-if="arrangementMode === 'CUSTOM'" class="absolute top-2 left-2 flex flex-col gap-1 z-10">
                    <button
                      @click.stop="moveSlotUp(parseInt(floor, 10), index)"
                      :disabled="index === 0"
                      class="px-1.5 py-0.5 text-xs bg-white hover:bg-gray-100 border border-gray-300 rounded disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
                      title="Move Up"
                    >
                      ↑
                    </button>
                    <button
                      @click.stop="moveSlotDown(parseInt(floor, 10), index)"
                      :disabled="index === floorSlots.length - 1"
                      class="px-1.5 py-0.5 text-xs bg-white hover:bg-gray-100 border border-gray-300 rounded disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
                      title="Move Down"
                    >
                      ↓
                    </button>
                  </div>
                  
                  <!-- Slot Content -->
                  <div class="flex items-start justify-between" :class="{ 'pl-8': arrangementMode === 'CUSTOM' }">
                    <div class="flex-1">
                      <div class="font-semibold">Slot {{ slot.SlotNumber || slot.slotnumber }}</div>
                      <div class="text-sm mt-1">Floor: {{ getFloorLabel(slot.FloorNo || slot.floorno) }}</div>
                      <div class="text-sm font-medium mt-2">
                        <span class="px-2 py-1 rounded">
                          {{ formatStatus(slot.Status || slot.status) }}
                        </span>
                      </div>
                    </div>
                    <div class="flex items-center gap-2">
                      <button
                        @click.stop="openEditSlotModal(slot)"
                        class="px-2 py-1 text-xs bg-[var(--primary-color-light)] hover:bg-[var(--primary-color)] hover:text-white text-[var(--primary-color)] rounded transition-colors border border-[var(--primary-color-border)]"
                      >
                        Edit
                      </button>
                      <!-- More Options Dropdown -->
                      <div class="relative">
                        <button
                          @click.stop="toggleSlotMenu(slot.Id || slot.id)"
                          class="px-2 py-1 text-xs bg-gray-100 hover:bg-gray-200 rounded transition-colors"
                          title="More Options"
                        >
                          ⋮
                        </button>
                        <!-- Dropdown Menu -->
                        <div
                          v-if="openSlotMenuId === (slot.Id || slot.id)"
                          class="absolute right-0 top-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-20 min-w-[150px]"
                        >
                          <button
                            @click.stop="openDisableSlotModal(slot)"
                            class="w-full text-left px-3 py-2 text-xs text-gray-700 hover:bg-gray-50 transition-colors"
                          >
                            Disable Slot
                          </button>
                          <button
                            @click.stop="openDeleteSlotModal(slot)"
                            :disabled="slot.hasTransactions"
                            :class="[
                              'w-full text-left px-3 py-2 text-xs transition-colors',
                              slot.hasTransactions
                                ? 'text-gray-400 cursor-not-allowed'
                                : 'text-red-600 hover:bg-red-50'
                            ]"
                            :title="slot.hasTransactions ? 'Slot cannot be deleted because it has transaction history' : 'Delete Slot'"
                          >
                            Delete Slot
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Admins Tab -->
        <div v-if="activeTab === 'admins'" class="tab-panel">
          <!-- Add Admin Button -->
          <div class="flex justify-end mb-4">
            <button
              @click="openAddAdminModal"
              class="px-4 py-2 bg-[var(--primary-color)] text-white rounded-lg hover:bg-[var(--primary-color-hover)] transition-colors font-medium"
            >
              Add Admin
            </button>
          </div>

          <div v-if="adminsLoading" class="text-center py-8">
            <div class="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-blue-500"></div>
          </div>
          <div v-else-if="admins.length === 0" class="text-center py-8 text-gray-400">
            No admins found
          </div>
          <div v-else class="bg-white rounded-lg shadow-sm overflow-hidden">
            <table class="w-full">
              <thead class="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th class="text-left py-3 px-4 text-sm font-semibold text-gray-600">Name</th>
                  <th class="text-left py-3 px-4 text-sm font-semibold text-gray-600">Email</th>
                  <th class="text-left py-3 px-4 text-sm font-semibold text-gray-600">Phone</th>
                  <th class="text-left py-3 px-4 text-sm font-semibold text-gray-600">Status</th>
                  <th class="text-left py-3 px-4 text-sm font-semibold text-gray-600">Actions</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-gray-200">
                <tr v-for="admin in admins" :key="admin.id">
                  <td class="py-3 px-4 text-sm text-gray-800">{{ admin.fullname }}</td>
                  <td class="py-3 px-4 text-sm text-gray-600">{{ admin.email }}</td>
                  <td class="py-3 px-4 text-sm text-gray-600">{{ admin.phonenumber || 'N/A' }}</td>
                  <td class="py-3 px-4 text-sm">
                    <span :class="[
                      'px-2 py-1 rounded text-xs font-medium',
                      admin.isactive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                    ]">
                      {{ admin.isactive ? 'Active' : 'Inactive' }}
                    </span>
                  </td>
                  <td class="py-3 px-4 text-sm">
                    <button
                      @click="openEditAdminModal(admin)"
                      class="px-3 py-1 text-xs bg-[var(--primary-color-light)] hover:bg-[var(--primary-color)] hover:text-white text-[var(--primary-color)] rounded transition-colors border border-[var(--primary-color-border)]"
                    >
                      Edit
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- Drivers Tab -->
        <div v-if="activeTab === 'drivers'" class="tab-panel">
          <!-- Add Driver Button -->
          <div class="flex justify-end mb-4">
            <button
              @click="openAddDriverModal"
              class="px-4 py-2 bg-[var(--primary-color)] text-white rounded-lg hover:bg-[var(--primary-color-hover)] transition-colors font-medium"
            >
              Add Driver
            </button>
          </div>

          <div v-if="driversLoading" class="text-center py-8">
            <div class="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-blue-500"></div>
          </div>
          <div v-else-if="drivers.length === 0" class="text-center py-8 text-gray-400">
            No drivers found
          </div>
          <div v-else class="bg-white rounded-lg shadow-sm overflow-hidden">
            <table class="w-full">
              <thead class="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th class="text-left py-3 px-4 text-sm font-semibold text-gray-600">Name</th>
                  <th class="text-left py-3 px-4 text-sm font-semibold text-gray-600">Email</th>
                  <th class="text-left py-3 px-4 text-sm font-semibold text-gray-600">Phone</th>
                  <th class="text-left py-3 px-4 text-sm font-semibold text-gray-600">Status</th>
                  <th class="text-left py-3 px-4 text-sm font-semibold text-gray-600">Actions</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-gray-200">
                <tr v-for="driver in drivers" :key="driver.id">
                  <td class="py-3 px-4 text-sm text-gray-800">{{ driver.fullname }}</td>
                  <td class="py-3 px-4 text-sm text-gray-600">{{ driver.email }}</td>
                  <td class="py-3 px-4 text-sm text-gray-600">{{ driver.phonenumber || 'N/A' }}</td>
                  <td class="py-3 px-4 text-sm">
                    <span :class="[
                      'px-2 py-1 rounded text-xs font-medium',
                      driver.isactive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                    ]">
                      {{ driver.isactive ? 'Active' : 'Inactive' }}
                    </span>
                  </td>
                  <td class="py-3 px-4 text-sm">
                    <button
                      @click="openEditDriverModal(driver)"
                      class="px-3 py-1 text-xs bg-[var(--primary-color-light)] hover:bg-[var(--primary-color)] hover:text-white text-[var(--primary-color)] rounded transition-colors border border-[var(--primary-color-border)]"
                    >
                      Edit
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- Summary Tab -->
        <div v-if="activeTab === 'summary'" class="tab-panel">
          <div v-if="summaryLoading" class="text-center py-8">
            <div class="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-blue-500"></div>
          </div>
          <div v-else-if="summary">
            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-6">
              <div class="bg-white rounded-lg shadow-sm p-6">
                <p class="text-sm text-gray-600 mb-2">Total Slots</p>
                <p class="text-2xl font-bold text-gray-800">{{ summary.slots.total || 0 }}</p>
              </div>
              <div class="bg-white rounded-lg shadow-sm p-6">
                <p class="text-sm text-gray-600 mb-2">Available</p>
                <p class="text-2xl font-bold text-green-600">{{ summary.slots.available || 0 }}</p>
              </div>
              <div class="bg-white rounded-lg shadow-sm p-6">
                <p class="text-sm text-gray-600 mb-2">Occupied</p>
                <p class="text-2xl font-bold text-red-600">{{ summary.slots.occupied || 0 }}</p>
              </div>
              <div class="bg-white rounded-lg shadow-sm p-6">
                <p class="text-sm text-gray-600 mb-2">Maintenance</p>
                <p class="text-2xl font-bold text-yellow-600">{{ summary.slots.maintenance || 0 }}</p>
              </div>
              <div class="bg-white rounded-lg shadow-sm p-6">
                <p class="text-sm text-gray-600 mb-2">Active Parkings</p>
                <p class="text-2xl font-bold text-blue-600">{{ summary.activeParkings || 0 }}</p>
              </div>
              <div class="bg-white rounded-lg shadow-sm p-6">
                <p class="text-sm text-gray-600 mb-2">Return Requested</p>
                <p class="text-2xl font-bold text-orange-600">{{ summary.returnRequestedCount || 0 }}</p>
              </div>
              <div class="bg-white rounded-lg shadow-sm p-6">
                <p class="text-sm text-gray-600 mb-2">Total Admins</p>
                <p class="text-2xl font-bold text-gray-800">{{ summary.totalAdmins || 0 }}</p>
              </div>
              <div class="bg-white rounded-lg shadow-sm p-6">
                <p class="text-sm text-gray-600 mb-2">Total Drivers</p>
                <p class="text-2xl font-bold text-gray-800">{{ summary.totalDrivers || 0 }}</p>
              </div>
            </div>
            <div class="bg-white rounded-lg shadow-sm p-6">
              <h3 class="text-lg font-semibold text-gray-800 mb-4">Location Information</h3>
              <div class="space-y-2">
                <p><span class="font-medium">Name:</span> {{ summary.location.name }}</p>
                <p><span class="font-medium">Address:</span> {{ summary.location.address || 'N/A' }}</p>
                <p>
                  <span class="font-medium">Status:</span>
                  <span :class="[
                    'ml-2 px-2 py-1 rounded text-xs font-medium',
                    summary.location.isactive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                  ]">
                    {{ summary.location.isactive ? 'Active' : 'Inactive' }}
                  </span>
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Add Slot Modal -->
    <div v-if="showAddSlotModal" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div class="bg-white rounded-lg p-6 w-full max-w-md">
        <h2 class="text-xl font-semibold text-gray-800 mb-4">Add Slot</h2>
        <form @submit.prevent="handleAddSlot">
          <div class="space-y-4">
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Slot Number</label>
              <input
                v-model="slotForm.slotNumber"
                type="text"
                required
                class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--primary-color)]"
                placeholder="e.g., A1, B2"
              />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Floor</label>
              <select
                v-model="slotForm.floorNo"
                required
                class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--primary-color)]"
              >
                <option value="-2">Basement 2</option>
                <option value="-1">Basement 1</option>
                <option value="0">Ground Floor</option>
                <option value="1">First Floor</option>
                <option value="2">Second Floor</option>
                <option value="3">Third Floor</option>
                <option value="4">Fourth Floor</option>
                <option value="5">Fifth Floor</option>
              </select>
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Status</label>
              <select
                v-model="slotForm.status"
                required
                class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--primary-color)]"
              >
                <option value="AVAILABLE">AVAILABLE</option>
                <option value="OCCUPIED">OCCUPIED</option>
                <option value="MAINTENANCE">MAINTENANCE</option>
                <option value="DISABLED">DISABLED</option>
              </select>
            </div>
          </div>
          <div class="flex gap-3 mt-6">
            <button
              type="submit"
              :disabled="slotFormSubmitting"
              class="flex-1 px-4 py-2 bg-[var(--primary-color)] text-white rounded-lg hover:bg-[var(--primary-color-hover)] transition-colors font-medium disabled:opacity-50"
            >
              {{ slotFormSubmitting ? 'Adding...' : 'Add Slot' }}
            </button>
            <button
              type="button"
              @click="closeAddSlotModal"
              class="flex-1 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors font-medium"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- Edit Slot Modal -->
    <div v-if="showEditSlotModal" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div class="bg-white rounded-lg p-6 w-full max-w-md">
        <h2 class="text-xl font-semibold text-gray-800 mb-4">Edit Slot</h2>
        <form @submit.prevent="handleEditSlot">
          <div class="space-y-4">
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Slot Number</label>
              <input
                v-model="slotForm.slotNumber"
                type="text"
                required
                class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--primary-color)]"
                placeholder="e.g., A1, B2"
              />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Floor</label>
              <select
                v-model="slotForm.floorNo"
                required
                class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--primary-color)]"
              >
                <option value="-2">Basement 2</option>
                <option value="-1">Basement 1</option>
                <option value="0">Ground Floor</option>
                <option value="1">First Floor</option>
                <option value="2">Second Floor</option>
                <option value="3">Third Floor</option>
                <option value="4">Fourth Floor</option>
                <option value="5">Fifth Floor</option>
              </select>
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Status</label>
              <select
                v-model="slotForm.status"
                required
                class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--primary-color)]"
              >
                <option value="AVAILABLE">AVAILABLE</option>
                <option value="OCCUPIED">OCCUPIED</option>
                <option value="MAINTENANCE">MAINTENANCE</option>
                <option value="DISABLED">DISABLED</option>
              </select>
            </div>
          </div>
          <div class="flex gap-3 mt-6">
            <button
              type="submit"
              :disabled="slotFormSubmitting"
              class="flex-1 px-4 py-2 bg-[var(--primary-color)] text-white rounded-lg hover:bg-[var(--primary-color-hover)] transition-colors font-medium disabled:opacity-50"
            >
              {{ slotFormSubmitting ? 'Saving...' : 'Save Changes' }}
            </button>
            <button
              type="button"
              @click="closeEditSlotModal"
              class="flex-1 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors font-medium"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- Add Admin Modal -->
    <div v-if="showAddAdminModal" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div class="bg-white rounded-lg p-6 w-full max-w-md">
        <h2 class="text-xl font-semibold text-gray-800 mb-4">Add Admin</h2>
        <form @submit.prevent="handleAddAdmin">
          <div class="space-y-4">
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Name</label>
              <input
                v-model="userForm.fullname"
                type="text"
                required
                class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--primary-color)]"
                placeholder="Full Name"
              />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <input
                v-model="userForm.email"
                type="email"
                required
                class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--primary-color)]"
                placeholder="email@example.com"
              />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Phone</label>
              <input
                v-model="userForm.phonenumber"
                type="tel"
                class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--primary-color)]"
                placeholder="Phone Number"
              />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Status</label>
              <select
                v-model="userForm.isactive"
                required
                class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--primary-color)]"
              >
                <option :value="true">Active</option>
                <option :value="false">Inactive</option>
              </select>
            </div>
          </div>
          <div class="flex gap-3 mt-6">
            <button
              type="submit"
              :disabled="userFormSubmitting"
              class="flex-1 px-4 py-2 bg-[var(--primary-color)] text-white rounded-lg hover:bg-[var(--primary-color-hover)] transition-colors font-medium disabled:opacity-50"
            >
              {{ userFormSubmitting ? 'Adding...' : 'Add Admin' }}
            </button>
            <button
              type="button"
              @click="closeAddAdminModal"
              class="flex-1 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors font-medium"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- Edit Admin Modal -->
    <div v-if="showEditAdminModal" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div class="bg-white rounded-lg p-6 w-full max-w-md">
        <h2 class="text-xl font-semibold text-gray-800 mb-4">Edit Admin</h2>
        <form @submit.prevent="handleEditAdmin">
          <div class="space-y-4">
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Name</label>
              <input
                v-model="userForm.fullname"
                type="text"
                required
                class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--primary-color)]"
                placeholder="Full Name"
              />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <input
                v-model="userForm.email"
                type="email"
                required
                disabled
                class="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-100 cursor-not-allowed"
                placeholder="email@example.com"
              />
              <p class="text-xs text-gray-500 mt-1">Email cannot be changed</p>
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Phone</label>
              <input
                v-model="userForm.phonenumber"
                type="tel"
                class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--primary-color)]"
                placeholder="Phone Number"
              />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Status</label>
              <select
                v-model="userForm.isactive"
                required
                class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--primary-color)]"
              >
                <option :value="true">Active</option>
                <option :value="false">Inactive</option>
              </select>
            </div>
          </div>
          <div class="flex gap-3 mt-6">
            <button
              type="submit"
              :disabled="userFormSubmitting"
              class="flex-1 px-4 py-2 bg-[var(--primary-color)] text-white rounded-lg hover:bg-[var(--primary-color-hover)] transition-colors font-medium disabled:opacity-50"
            >
              {{ userFormSubmitting ? 'Saving...' : 'Save Changes' }}
            </button>
            <button
              type="button"
              @click="closeEditAdminModal"
              class="flex-1 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors font-medium"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- Add Driver Modal -->
    <div v-if="showAddDriverModal" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div class="bg-white rounded-lg p-6 w-full max-w-md">
        <h2 class="text-xl font-semibold text-gray-800 mb-4">Add Driver</h2>
        <form @submit.prevent="handleAddDriver">
          <div class="space-y-4">
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Name</label>
              <input
                v-model="userForm.fullname"
                type="text"
                required
                class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--primary-color)]"
                placeholder="Full Name"
              />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <input
                v-model="userForm.email"
                type="email"
                required
                class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--primary-color)]"
                placeholder="email@example.com"
              />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Phone</label>
              <input
                v-model="userForm.phonenumber"
                type="tel"
                class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--primary-color)]"
                placeholder="Phone Number"
              />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Status</label>
              <select
                v-model="userForm.isactive"
                required
                class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--primary-color)]"
              >
                <option :value="true">Active</option>
                <option :value="false">Inactive</option>
              </select>
            </div>
          </div>
          <div class="flex gap-3 mt-6">
            <button
              type="submit"
              :disabled="userFormSubmitting"
              class="flex-1 px-4 py-2 bg-[var(--primary-color)] text-white rounded-lg hover:bg-[var(--primary-color-hover)] transition-colors font-medium disabled:opacity-50"
            >
              {{ userFormSubmitting ? 'Adding...' : 'Add Driver' }}
            </button>
            <button
              type="button"
              @click="closeAddDriverModal"
              class="flex-1 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors font-medium"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- Edit Driver Modal -->
    <div v-if="showEditDriverModal" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div class="bg-white rounded-lg p-6 w-full max-w-md">
        <h2 class="text-xl font-semibold text-gray-800 mb-4">Edit Driver</h2>
        <form @submit.prevent="handleEditDriver">
          <div class="space-y-4">
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Name</label>
              <input
                v-model="userForm.fullname"
                type="text"
                required
                class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--primary-color)]"
                placeholder="Full Name"
              />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <input
                v-model="userForm.email"
                type="email"
                required
                disabled
                class="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-100 cursor-not-allowed"
                placeholder="email@example.com"
              />
              <p class="text-xs text-gray-500 mt-1">Email cannot be changed</p>
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Phone</label>
              <input
                v-model="userForm.phonenumber"
                type="tel"
                class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--primary-color)]"
                placeholder="Phone Number"
              />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Status</label>
              <select
                v-model="userForm.isactive"
                required
                class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--primary-color)]"
              >
                <option :value="true">Active</option>
                <option :value="false">Inactive</option>
              </select>
            </div>
          </div>
          <div class="flex gap-3 mt-6">
            <button
              type="submit"
              :disabled="userFormSubmitting"
              class="flex-1 px-4 py-2 bg-[var(--primary-color)] text-white rounded-lg hover:bg-[var(--primary-color-hover)] transition-colors font-medium disabled:opacity-50"
            >
              {{ userFormSubmitting ? 'Saving...' : 'Save Changes' }}
            </button>
            <button
              type="button"
              @click="closeEditDriverModal"
              class="flex-1 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors font-medium"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- Disable Slot Confirmation Modal -->
    <div v-if="showDisableSlotModal" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div class="bg-white rounded-lg p-6 w-full max-w-md">
        <h2 class="text-xl font-semibold text-gray-800 mb-4">Disable Slot</h2>
        <p class="text-gray-600 mb-6">
          Are you sure you want to disable slot <strong>{{ slotToAction?.SlotNumber || slotToAction?.slotnumber }}</strong>?
          <br><br>
          The slot will be unavailable for parking but will remain in the system.
        </p>
        <div class="flex gap-3">
          <button
            @click="handleDisableSlot"
            :disabled="slotActionSubmitting"
            class="flex-1 px-4 py-2 bg-[var(--primary-color)] text-white rounded-lg hover:bg-[var(--primary-color-hover)] transition-colors font-medium disabled:opacity-50"
          >
            {{ slotActionSubmitting ? 'Disabling...' : 'Disable Slot' }}
          </button>
          <button
            @click="closeDisableSlotModal"
            :disabled="slotActionSubmitting"
            class="flex-1 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors font-medium"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>

    <!-- Delete Slot Confirmation Modal -->
    <div v-if="showDeleteSlotModal" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div class="bg-white rounded-lg p-6 w-full max-w-md">
        <h2 class="text-xl font-semibold text-red-600 mb-4">Delete Slot</h2>
        <p class="text-gray-600 mb-6">
          <strong class="text-red-600">Warning:</strong> This action is irreversible.
          <br><br>
          Are you sure you want to permanently delete slot <strong>{{ slotToAction?.SlotNumber || slotToAction?.slotnumber }}</strong>?
          <br><br>
          This slot will be removed from the system completely.
        </p>
        <div class="flex gap-3">
          <button
            @click="handleDeleteSlot"
            :disabled="slotActionSubmitting"
            class="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium disabled:opacity-50"
          >
            {{ slotActionSubmitting ? 'Deleting...' : 'Delete Slot' }}
          </button>
          <button
            @click="closeDeleteSlotModal"
            :disabled="slotActionSubmitting"
            class="flex-1 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors font-medium"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, watch, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import api from '../services/api'

const route = useRoute()
const router = useRouter()

const loading = ref(false)
const error = ref(null)
const locationName = ref('')
const activeTab = ref('slots')

const tabs = [
  { id: 'slots', label: 'Slots' },
  { id: 'admins', label: 'Admins' },
  { id: 'drivers', label: 'Drivers' },
  { id: 'summary', label: 'Summary' }
]

const slots = ref([])
const slotsLoading = ref(false)
const admins = ref([])
const adminsLoading = ref(false)
const drivers = ref([])
const driversLoading = ref(false)
const summary = ref(null)
const summaryLoading = ref(false)

const locationId = ref(null)

// Slot form state
const showAddSlotModal = ref(false)
const showEditSlotModal = ref(false)
const slotFormSubmitting = ref(false)
const editingSlotId = ref(null)
const slotForm = ref({
  slotNumber: '',
  floorNo: '0',
  status: 'AVAILABLE'
})

// User form state (for Admins and Drivers)
const showAddAdminModal = ref(false)
const showEditAdminModal = ref(false)
const showAddDriverModal = ref(false)
const showEditDriverModal = ref(false)
const userFormSubmitting = ref(false)
const editingUserId = ref(null)
const userFormType = ref(null) // 'admin' or 'driver'
const userForm = ref({
  fullname: '',
  email: '',
  phonenumber: '',
  isactive: true
})

// Slot action menu state
const openSlotMenuId = ref(null)

// Slot disable/delete modals
const showDisableSlotModal = ref(false)
const showDeleteSlotModal = ref(false)
const slotActionSubmitting = ref(false)
const slotToAction = ref(null)

// Arrangement mode state
const arrangementMode = ref('ASCENDING')
const draggedSlot = ref(null)
const draggedFromFloor = ref(null)
const draggedFromIndex = ref(null)

// Helper function to sort slots by slot number (ascending)
function sortSlotsByNumber(slots) {
  return [...slots].sort((a, b) => {
    const aNum = a.SlotNumber || a.slotnumber || ''
    const bNum = b.SlotNumber || b.slotnumber || ''
    // Natural sort: A1, A2, A10, B1, B2, etc.
    return aNum.localeCompare(bNum, undefined, { numeric: true, sensitivity: 'base' })
  })
}

// Group slots by floor with arrangement mode support
const groupedSlots = computed(() => {
  const grouped = {}
  slots.value.forEach(slot => {
    const floorNo = slot.FloorNo || slot.floorno || 0
    if (!grouped[floorNo]) {
      grouped[floorNo] = []
    }
    grouped[floorNo].push(slot)
  })
  
  // Sort floors: basement first (negative), then ground (0), then positive floors
  const sortedFloors = Object.keys(grouped).sort((a, b) => {
    const aNum = parseInt(a, 10)
    const bNum = parseInt(b, 10)
    return aNum - bNum
  })
  
  const result = {}
  sortedFloors.forEach(floor => {
    let floorSlots = grouped[floor]
    
    if (arrangementMode.value === 'ASCENDING') {
      // Sort by slot number ascending
      floorSlots = sortSlotsByNumber(floorSlots)
    } else {
      // Custom order: sort by sortOrder if available, otherwise maintain current order
      floorSlots = [...floorSlots].sort((a, b) => {
        const aOrder = a.SortOrder || a.sortorder || 0
        const bOrder = b.SortOrder || b.sortorder || 0
        return aOrder - bOrder
      })
    }
    
    result[floor] = floorSlots
  })
  
  return result
})

watch(() => route.params.locationId, async (newId) => {
  if (newId) {
    locationId.value = parseInt(newId)
    await loadLocationPage(locationId.value)
  }
})

// Click outside handler for slot menu
let handleClickOutside = null

onMounted(async () => {
  const id = parseInt(route.params.locationId)
  if (id) {
    locationId.value = id
    await loadLocationPage(id)
  }
  
  // Close slot menu when clicking outside
  handleClickOutside = (e) => {
    // Check if click is outside the dropdown menu
    const clickedElement = e.target
    const isInsideDropdown = clickedElement.closest('.relative') || clickedElement.closest('.absolute')
    if (!isInsideDropdown) {
      openSlotMenuId.value = null
    }
  }
  document.addEventListener('click', handleClickOutside)
})

onUnmounted(() => {
  if (handleClickOutside) {
    document.removeEventListener('click', handleClickOutside)
  }
})

watch(activeTab, async (newTab) => {
  if (locationId.value && newTab) {
    await loadTabData(newTab)
  }
})

async function loadLocationPage(locationId) {
  loading.value = true
  error.value = null
  
  try {
    // Load summary first to get location name
    await loadSummary(locationId)
    // Load initial tab (slots)
    await loadTabData('slots')
  } catch (err) {
    console.error('Failed to load location:', err)
    error.value = err.response?.data?.message || 'Failed to load location data'
  } finally {
    loading.value = false
  }
}

async function loadTabData(tab) {
  if (!locationId.value) return

  switch (tab) {
    case 'slots':
      await loadSlots(locationId.value)
      break
    case 'admins':
      await loadAdmins(locationId.value)
      break
    case 'drivers':
      await loadDrivers(locationId.value)
      break
    case 'summary':
      await loadSummary(locationId.value)
      break
  }
}

async function loadSlots(locationId) {
  slotsLoading.value = true
  try {
    const response = await api.get(`/owner/locations/${locationId}/slots`)
    if (response.data.success) {
      // Check transaction history for each slot
      const slotsWithHistory = await Promise.all(response.data.data.map(async (slot) => {
        try {
          const historyResponse = await api.get(`/owner/slots/${slot.Id || slot.id}/has-transactions`)
          return {
            ...slot,
            hasTransactions: historyResponse.data.success ? historyResponse.data.hasTransactions : false
          }
        } catch (err) {
          console.error(`Failed to check transaction history for slot ${slot.Id || slot.id}:`, err)
          return {
            ...slot,
            hasTransactions: true // Assume has transactions if check fails (safer)
          }
        }
      }))
      slots.value = slotsWithHistory
    }
  } catch (err) {
    console.error('Failed to load slots:', err)
  } finally {
    slotsLoading.value = false
  }
}

async function loadAdmins(locationId) {
  adminsLoading.value = true
  try {
    const response = await api.get(`/owner/locations/${locationId}/admins`)
    if (response.data.success) {
      admins.value = response.data.data
    }
  } catch (err) {
    console.error('Failed to load admins:', err)
  } finally {
    adminsLoading.value = false
  }
}

async function loadDrivers(locationId) {
  driversLoading.value = true
  try {
    const response = await api.get(`/owner/locations/${locationId}/drivers`)
    if (response.data.success) {
      drivers.value = response.data.data
    }
  } catch (err) {
    console.error('Failed to load drivers:', err)
  } finally {
    driversLoading.value = false
  }
}

async function loadSummary(locationId) {
  summaryLoading.value = true
  try {
    const response = await api.get(`/owner/locations/${locationId}/summary`)
    if (response.data.success) {
      summary.value = response.data.data
      locationName.value = response.data.data.location.name
    }
  } catch (err) {
    console.error('Failed to load summary:', err)
  } finally {
    summaryLoading.value = false
  }
}

function getFloorLabel(floorNo) {
  if (floorNo === 0) return 'Ground Floor'
  if (floorNo > 0) return `${floorNo}${getOrdinal(floorNo)} Floor`
  return `Basement ${Math.abs(floorNo)}`
}

function formatStatus(status) {
  if (!status) return 'Unknown'
  const statuses = {
    'AVAILABLE': 'Available',
    'OCCUPIED': 'Occupied',
    'MAINTENANCE': 'Maintenance',
    'DISABLED': 'Disabled'
  }
  return statuses[status.toUpperCase()] || status
}

function getOrdinal(n) {
  const s = ['th', 'st', 'nd', 'rd']
  const v = n % 100
  return s[(v - 20) % 10] || s[v] || s[0]
}

// Add Slot Functions
function openAddSlotModal() {
  slotForm.value = {
    slotNumber: '',
    floorNo: '0',
    status: 'AVAILABLE'
  }
  showAddSlotModal.value = true
}

function closeAddSlotModal() {
  showAddSlotModal.value = false
  slotForm.value = {
    slotNumber: '',
    floorNo: '0',
    status: 'AVAILABLE'
  }
}

async function handleAddSlot() {
  if (!locationId.value) return
  
  slotFormSubmitting.value = true
  try {
    const response = await api.post(`/owner/locations/${locationId.value}/slots`, {
      slotNumber: slotForm.value.slotNumber,
      floorNo: parseInt(slotForm.value.floorNo, 10),
      status: slotForm.value.status
    })
    
    if (response.data.success) {
      closeAddSlotModal()
      // Reload slots
      await loadSlots(locationId.value)
    } else {
      error.value = response.data.message || 'Failed to add slot'
    }
  } catch (err) {
    console.error('Failed to add slot:', err)
    error.value = err.response?.data?.message || 'Failed to add slot'
  } finally {
    slotFormSubmitting.value = false
  }
}

// Edit Slot Functions
function openEditSlotModal(slot) {
  editingSlotId.value = slot.Id || slot.id
  slotForm.value = {
    slotNumber: slot.SlotNumber || slot.slotnumber || '',
    floorNo: String(slot.FloorNo || slot.floorno || 0),
    status: slot.Status || slot.status || 'AVAILABLE'
  }
  showEditSlotModal.value = true
}

function closeEditSlotModal() {
  showEditSlotModal.value = false
  editingSlotId.value = null
  slotForm.value = {
    slotNumber: '',
    floorNo: '0',
    status: 'AVAILABLE'
  }
}

async function handleEditSlot() {
  if (!editingSlotId.value) return
  
  slotFormSubmitting.value = true
  try {
    const response = await api.put(`/owner/slots/${editingSlotId.value}`, {
      slotNumber: slotForm.value.slotNumber,
      floorNo: parseInt(slotForm.value.floorNo, 10),
      status: slotForm.value.status
    })
    
    if (response.data.success) {
      closeEditSlotModal()
      // Reload slots
      await loadSlots(locationId.value)
    } else {
      error.value = response.data.message || 'Failed to update slot'
    }
  } catch (err) {
    console.error('Failed to update slot:', err)
    error.value = err.response?.data?.message || 'Failed to update slot'
  } finally {
    slotFormSubmitting.value = false
  }
}

// Arrangement mode change handler
function onArrangementModeChange() {
  if (arrangementMode.value === 'ASCENDING') {
    // When switching to ascending, reload slots to get fresh data
    if (locationId.value) {
      loadSlots(locationId.value)
    }
  }
}

// Drag and drop handlers
function onDragStart(event, slot, floor, index) {
  if (arrangementMode.value !== 'CUSTOM') return
  draggedSlot.value = slot
  draggedFromFloor.value = floor
  draggedFromIndex.value = index
  event.dataTransfer.effectAllowed = 'move'
  event.dataTransfer.setData('text/html', event.target)
}

function onDragOver(event) {
  if (arrangementMode.value !== 'CUSTOM') return
  event.preventDefault()
  event.dataTransfer.dropEffect = 'move'
}

function onDrop(event, targetSlot, targetFloor, targetIndex) {
  if (arrangementMode.value !== 'CUSTOM') return
  event.preventDefault()
  
  if (!draggedSlot.value || draggedFromFloor.value === null || draggedFromIndex.value === null) return
  
  // Only allow reordering within the same floor
  if (draggedFromFloor.value !== targetFloor) return
  
  // Get current floor slots from computed property
  const floorKey = String(targetFloor)
  const floorSlots = [...groupedSlots.value[floorKey]]
  
  // Remove dragged slot from its original position
  const [removed] = floorSlots.splice(draggedFromIndex.value, 1)
  // Insert at new position
  floorSlots.splice(targetIndex, 0, removed)
  
  // Update sortOrder for all slots in this floor
  const updatedSlots = [...slots.value]
  floorSlots.forEach((slot, newIndex) => {
    const slotIndex = updatedSlots.findIndex(s => (s.Id || s.id) === (slot.Id || slot.id))
    if (slotIndex !== -1) {
      updatedSlots[slotIndex] = { ...updatedSlots[slotIndex], SortOrder: newIndex + 1 }
    }
  })
  
  // Update reactive slots array
  slots.value = updatedSlots
  
  // Save new order to backend
  saveSlotOrder(floorSlots)
  
  // Reset drag state
  draggedSlot.value = null
  draggedFromFloor.value = null
  draggedFromIndex.value = null
}

function onDragEnd() {
  draggedSlot.value = null
  draggedFromFloor.value = null
  draggedFromIndex.value = null
}

// Move slot up/down functions
function moveSlotUp(floor, index) {
  if (index === 0) return
  
  const floorKey = String(floor)
  const floorSlots = [...groupedSlots.value[floorKey]]
  
  // Swap with previous slot
  const temp = floorSlots[index]
  floorSlots[index] = floorSlots[index - 1]
  floorSlots[index - 1] = temp
  
  // Update sortOrder for all slots in this floor
  const updatedSlots = [...slots.value]
  floorSlots.forEach((slot, newIndex) => {
    const slotIndex = updatedSlots.findIndex(s => (s.Id || s.id) === (slot.Id || slot.id))
    if (slotIndex !== -1) {
      updatedSlots[slotIndex] = { ...updatedSlots[slotIndex], SortOrder: newIndex + 1 }
    }
  })
  
  // Update reactive slots array
  slots.value = updatedSlots
  
  // Save new order to backend
  saveSlotOrder(floorSlots)
}

function moveSlotDown(floor, index) {
  const floorKey = String(floor)
  const floorSlots = [...groupedSlots.value[floorKey]]
  
  if (index === floorSlots.length - 1) return
  
  // Swap with next slot
  const temp = floorSlots[index]
  floorSlots[index] = floorSlots[index + 1]
  floorSlots[index + 1] = temp
  
  // Update sortOrder for all slots in this floor
  const updatedSlots = [...slots.value]
  floorSlots.forEach((slot, newIndex) => {
    const slotIndex = updatedSlots.findIndex(s => (s.Id || s.id) === (slot.Id || slot.id))
    if (slotIndex !== -1) {
      updatedSlots[slotIndex] = { ...updatedSlots[slotIndex], SortOrder: newIndex + 1 }
    }
  })
  
  // Update reactive slots array
  slots.value = updatedSlots
  
  // Save new order to backend
  saveSlotOrder(floorSlots)
}

// Save slot order to backend
async function saveSlotOrder(floorSlots) {
  if (!locationId.value) return
  
  try {
    const reorderData = floorSlots.map((slot, index) => ({
      slotId: slot.Id || slot.id,
      sortOrder: index + 1
    }))
    
    await api.put(`/owner/slots/reorder`, {
      locationId: locationId.value,
      slots: reorderData
    })
  } catch (err) {
    console.error('Failed to save slot order:', err)
    // Don't show error to user, just log it
  }
}

// Admin Functions
function openAddAdminModal() {
  userForm.value = {
    fullname: '',
    email: '',
    phonenumber: '',
    isactive: true
  }
  userFormType.value = 'admin'
  showAddAdminModal.value = true
}

function closeAddAdminModal() {
  showAddAdminModal.value = false
  userForm.value = {
    fullname: '',
    email: '',
    phonenumber: '',
    isactive: true
  }
  userFormType.value = null
}

function openEditAdminModal(admin) {
  editingUserId.value = admin.id || admin.Id
  userForm.value = {
    fullname: admin.fullname || admin.FullName || '',
    email: admin.email || admin.Email || '',
    phonenumber: admin.phonenumber || admin.PhoneNumber || '',
    isactive: admin.isactive !== undefined ? admin.isactive : (admin.IsActive !== undefined ? admin.IsActive : true)
  }
  userFormType.value = 'admin'
  showEditAdminModal.value = true
}

function closeEditAdminModal() {
  showEditAdminModal.value = false
  editingUserId.value = null
  userForm.value = {
    fullname: '',
    email: '',
    phonenumber: '',
    isactive: true
  }
  userFormType.value = null
}

async function handleAddAdmin() {
  if (!locationId.value) return
  
  userFormSubmitting.value = true
  try {
    const response = await api.post(`/owner/locations/${locationId.value}/admins`, {
      fullname: userForm.value.fullname,
      email: userForm.value.email,
      phonenumber: userForm.value.phonenumber || null,
      isactive: userForm.value.isactive
    })
    
    if (response.data.success) {
      closeAddAdminModal()
      await loadAdmins(locationId.value)
    } else {
      error.value = response.data.message || 'Failed to add admin'
    }
  } catch (err) {
    console.error('Failed to add admin:', err)
    error.value = err.response?.data?.message || 'Failed to add admin'
  } finally {
    userFormSubmitting.value = false
  }
}

async function handleEditAdmin() {
  if (!editingUserId.value) return
  
  userFormSubmitting.value = true
  try {
    const response = await api.put(`/owner/users/${editingUserId.value}`, {
      fullname: userForm.value.fullname,
      phonenumber: userForm.value.phonenumber || null,
      isactive: userForm.value.isactive
    })
    
    if (response.data.success) {
      closeEditAdminModal()
      await loadAdmins(locationId.value)
    } else {
      error.value = response.data.message || 'Failed to update admin'
    }
  } catch (err) {
    console.error('Failed to update admin:', err)
    error.value = err.response?.data?.message || 'Failed to update admin'
  } finally {
    userFormSubmitting.value = false
  }
}

// Driver Functions
function openAddDriverModal() {
  userForm.value = {
    fullname: '',
    email: '',
    phonenumber: '',
    isactive: true
  }
  userFormType.value = 'driver'
  showAddDriverModal.value = true
}

function closeAddDriverModal() {
  showAddDriverModal.value = false
  userForm.value = {
    fullname: '',
    email: '',
    phonenumber: '',
    isactive: true
  }
  userFormType.value = null
}

function openEditDriverModal(driver) {
  editingUserId.value = driver.id || driver.Id
  userForm.value = {
    fullname: driver.fullname || driver.FullName || '',
    email: driver.email || driver.Email || '',
    phonenumber: driver.phonenumber || driver.PhoneNumber || '',
    isactive: driver.isactive !== undefined ? driver.isactive : (driver.IsActive !== undefined ? driver.IsActive : true)
  }
  userFormType.value = 'driver'
  showEditDriverModal.value = true
}

function closeEditDriverModal() {
  showEditDriverModal.value = false
  editingUserId.value = null
  userForm.value = {
    fullname: '',
    email: '',
    phonenumber: '',
    isactive: true
  }
  userFormType.value = null
}

async function handleAddDriver() {
  if (!locationId.value) return
  
  userFormSubmitting.value = true
  try {
    const response = await api.post(`/owner/locations/${locationId.value}/drivers`, {
      fullname: userForm.value.fullname,
      email: userForm.value.email,
      phonenumber: userForm.value.phonenumber || null,
      isactive: userForm.value.isactive
    })
    
    if (response.data.success) {
      closeAddDriverModal()
      await loadDrivers(locationId.value)
    } else {
      error.value = response.data.message || 'Failed to add driver'
    }
  } catch (err) {
    console.error('Failed to add driver:', err)
    error.value = err.response?.data?.message || 'Failed to add driver'
  } finally {
    userFormSubmitting.value = false
  }
}

async function handleEditDriver() {
  if (!editingUserId.value) return
  
  userFormSubmitting.value = true
  try {
    const response = await api.put(`/owner/users/${editingUserId.value}`, {
      fullname: userForm.value.fullname,
      phonenumber: userForm.value.phonenumber || null,
      isactive: userForm.value.isactive
    })
    
    if (response.data.success) {
      closeEditDriverModal()
      await loadDrivers(locationId.value)
    } else {
      error.value = response.data.message || 'Failed to update driver'
    }
  } catch (err) {
    console.error('Failed to update driver:', err)
    error.value = err.response?.data?.message || 'Failed to update driver'
  } finally {
    userFormSubmitting.value = false
  }
}

// Slot Action Menu Functions
function toggleSlotMenu(slotId) {
  if (openSlotMenuId.value === slotId) {
    openSlotMenuId.value = null
  } else {
    openSlotMenuId.value = slotId
  }
}

// Disable Slot Functions
function openDisableSlotModal(slot) {
  slotToAction.value = slot
  openSlotMenuId.value = null
  showDisableSlotModal.value = true
}

function closeDisableSlotModal() {
  showDisableSlotModal.value = false
  slotToAction.value = null
}

async function handleDisableSlot() {
  if (!slotToAction.value) return
  
  slotActionSubmitting.value = true
  try {
    const slotId = slotToAction.value.Id || slotToAction.value.id
    const response = await api.put(`/owner/slots/${slotId}/disable`)
    
    if (response.data.success) {
      closeDisableSlotModal()
      await loadSlots(locationId.value)
    } else {
      error.value = response.data.message || 'Failed to disable slot'
    }
  } catch (err) {
    console.error('Failed to disable slot:', err)
    error.value = err.response?.data?.message || 'Failed to disable slot'
  } finally {
    slotActionSubmitting.value = false
  }
}

// Delete Slot Functions
function openDeleteSlotModal(slot) {
  if (slot.hasTransactions) {
    error.value = 'Slot cannot be deleted because it has transaction history'
    openSlotMenuId.value = null
    return
  }
  
  slotToAction.value = slot
  openSlotMenuId.value = null
  showDeleteSlotModal.value = true
}

function closeDeleteSlotModal() {
  showDeleteSlotModal.value = false
  slotToAction.value = null
}

async function handleDeleteSlot() {
  if (!slotToAction.value) return
  
  slotActionSubmitting.value = true
  try {
    const slotId = slotToAction.value.Id || slotToAction.value.id
    const response = await api.delete(`/owner/slots/${slotId}`)
    
    if (response.data.success) {
      closeDeleteSlotModal()
      await loadSlots(locationId.value)
    } else {
      error.value = response.data.message || 'Failed to delete slot'
    }
  } catch (err) {
    console.error('Failed to delete slot:', err)
    error.value = err.response?.data?.message || 'Failed to delete slot'
  } finally {
    slotActionSubmitting.value = false
  }
}
</script>


<style scoped>
.owner-location-details {
  max-width: 1200px;
  margin: 0 auto;
}

.sub-header {
  display: flex;
  align-items: center;
  gap: 16px;
}

.back-button {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 16px;
  background: #f3f4f6;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
  color: #374151;
  font-weight: 500;
}

.back-button:hover {
  background: #e5e7eb;
}

.tabs {
  display: flex;
  gap: 8px;
  border-bottom: 1px solid #e5e7eb;
}

.tab-button {
  padding: 12px 24px;
  font-size: 14px;
  font-weight: 500;
  border: none;
  background: transparent;
  cursor: pointer;
  border-bottom: 2px solid transparent;
  transition: all 0.2s;
  color: #6b7280;
}

.tab-button:hover {
  color: #374151;
}

.tab-button-active {
  color: #6545e5;
  border-bottom-color: #6545e5;
}

.tab-button-inactive {
  color: #6b7280;
}

.tab-content {
  min-height: 400px;
}

.tab-panel {
  animation: fadeIn 0.3s;
}

@keyframes fadeIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

.slot-available {
  background-color: #ecfdf5;
  border: 1px solid #22c55e;
  color: #166534;
}

.slot-occupied {
  background-color: #fef2f2;
  border: 1px solid #ef4444;
  color: #7f1d1d;
}

.slot-maintenance {
  background-color: #fffbeb;
  border: 1px solid #f59e0b;
  color: #92400e;
}

.slot-disabled {
  background-color: #f3f4f6;
  border: 1px solid #9ca3af;
  color: #6b7280;
  opacity: 0.7;
}

/* Drag and drop styles */
[draggable="true"] {
  cursor: move;
}

[draggable="true"]:hover {
  opacity: 0.8;
}

.dragging {
  opacity: 0.5;
}
</style>
