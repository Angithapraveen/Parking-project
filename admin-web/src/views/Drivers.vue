<template>
  <div class="drivers">
    <div class="page-header">
      <h2 class="page-title">Driver Management</h2>
      <button @click="showModal = true" class="btn btn-primary">+ Add Driver</button>
    </div>
    
    <div v-if="loading" class="loading">Loading drivers...</div>
    <div v-if="error" class="error">{{ error }}</div>
    
    <div class="table-container">
      <table class="table">
        <thead>
          <tr>
            <th>Name</th>
            <th>Email</th>
            <th>Phone</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="driver in drivers" :key="driver.Id">
            <td>{{ driver.FullName }}</td>
            <td>{{ driver.Email }}</td>
            <td>{{ driver.PhoneNumber || 'N/A' }}</td>
            <td>
              <span :class="`badge badge-${driver.IsActive ? 'success' : 'danger'}`">
                {{ driver.IsActive ? 'Active' : 'Inactive' }}
              </span>
            </td>
            <td>
              <button @click="editDriver(driver)" class="btn btn-secondary" style="margin-right: 8px;">Edit</button>
              <button @click="toggleDriverStatus(driver)" :class="`btn ${driver.IsActive ? 'btn-danger' : 'btn-success'}`">
                {{ driver.IsActive ? 'Deactivate' : 'Activate' }}
              </button>
            </td>
          </tr>
          <tr v-if="drivers.length === 0">
            <td colspan="5" class="text-center">No drivers found</td>
          </tr>
        </tbody>
      </table>
    </div>
    
    <!-- Add/Edit Modal -->
    <div v-if="showModal" class="modal-overlay" @click="closeModal">
      <div class="modal-content" @click.stop>
        <h3>{{ editingDriver ? 'Edit Driver' : 'Add Driver' }}</h3>
        <form @submit.prevent="saveDriver">
          <div class="form-group" v-if="!editingDriver">
            <label>Username *</label>
            <input v-model="formData.username" required />
          </div>
          <div class="form-group" v-if="!editingDriver">
            <label>Email *</label>
            <input v-model="formData.email" type="email" required />
          </div>
          <div class="form-group" v-if="!editingDriver">
            <label>Password *</label>
            <input v-model="formData.password" type="password" required minlength="6" />
          </div>
          <div class="form-group">
            <label>Full Name *</label>
            <input v-model="formData.fullName" required />
          </div>
          <div class="form-group">
            <label>Phone Number</label>
            <input v-model="formData.phoneNumber" />
          </div>
          <div class="form-group" v-if="editingDriver">
            <label>
              <input type="checkbox" v-model="formData.isActive" />
              Active
            </label>
          </div>
          <div class="modal-actions">
            <button type="button" @click="closeModal" class="btn btn-secondary">Cancel</button>
            <button type="submit" class="btn btn-primary" :disabled="saving">
              {{ saving ? 'Saving...' : 'Save' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import api from '../services/api'

const drivers = ref([])
const loading = ref(true)
const error = ref('')
const showModal = ref(false)
const saving = ref(false)
const editingDriver = ref(null)
const formData = ref({
  username: '',
  email: '',
  password: '',
  fullName: '',
  phoneNumber: '',
  isActive: true
})

onMounted(async () => {
  await fetchDrivers()
})

async function fetchDrivers() {
  loading.value = true
  error.value = ''
  try {
    const response = await api.get('/drivers')
    if (response.data.success) {
      drivers.value = response.data.data
    }
  } catch (err) {
    error.value = 'Failed to load drivers'
  } finally {
    loading.value = false
  }
}

function editDriver(driver) {
  editingDriver.value = driver
  formData.value = {
    username: driver.Username,
    email: driver.Email,
    password: '',
    fullName: driver.FullName,
    phoneNumber: driver.PhoneNumber || '',
    isActive: driver.IsActive
  }
  showModal.value = true
}

function closeModal() {
  showModal.value = false
  editingDriver.value = null
  formData.value = {
    username: '',
    email: '',
    password: '',
    fullName: '',
    phoneNumber: '',
    isActive: true
  }
}

async function saveDriver() {
  saving.value = true
  try {
    if (editingDriver.value) {
      await api.put(`/drivers/${editingDriver.value.Id}`, {
        fullName: formData.value.fullName,
        phoneNumber: formData.value.phoneNumber,
        isActive: formData.value.isActive
      })
    } else {
      await api.post('/drivers', {
        username: formData.value.username,
        email: formData.value.email,
        password: formData.value.password,
        fullName: formData.value.fullName,
        phoneNumber: formData.value.phoneNumber
      })
    }
    
    await fetchDrivers()
    closeModal()
  } catch (err) {
    error.value = err.response?.data?.message || 'Failed to save driver'
  } finally {
    saving.value = false
  }
}

async function toggleDriverStatus(driver) {
  try {
    await api.put(`/drivers/${driver.Id}`, {
      fullName: driver.FullName,
      phoneNumber: driver.PhoneNumber,
      isActive: !driver.IsActive
    })
    await fetchDrivers()
  } catch (err) {
    error.value = 'Failed to update driver status'
  }
}
</script>

<style scoped>
.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 30px;
}

.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0,0,0,0.5);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
}

.modal-content {
  background: white;
  padding: 30px;
  border-radius: 8px;
  width: 90%;
  max-width: 500px;
}

.modal-content h3 {
  margin-bottom: 20px;
}

.modal-actions {
  display: flex;
  gap: 10px;
  justify-content: flex-end;
  margin-top: 20px;
}
</style>
