<template>
  <div class="settings space-y-6">
    <h1 class="text-3xl font-bold text-gray-800">Settings</h1>
    
    <div class="bg-white rounded-xl shadow-sm p-6">
      <h2 class="text-xl font-bold text-gray-800 mb-6">System Settings</h2>
      
      <div class="space-y-6">
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-2">Default Location</label>
          <select class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500">
            <option>Select a location</option>
          </select>
        </div>
        
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-2">WhatsApp Integration</label>
          <div class="flex items-center gap-4">
            <label class="flex items-center gap-2">
              <input type="checkbox" class="rounded">
              <span>Enable WhatsApp notifications</span>
            </label>
          </div>
        </div>
        
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-2">Auto-approve Return Requests</label>
          <div class="flex items-center gap-4">
            <label class="flex items-center gap-2">
              <input type="checkbox" class="rounded">
              <span>Enable auto-approval</span>
            </label>
          </div>
        </div>
        
        <div class="pt-4 border-t border-gray-200">
          <button class="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors">
            Save Settings
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
// Settings component
</script>
