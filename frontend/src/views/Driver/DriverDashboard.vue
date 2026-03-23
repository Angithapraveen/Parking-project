<template>
  <div class="driver-dashboard h-screen flex flex-col bg-[#0e0e0e] text-white">
    <!-- Header -->
    <header class="flex flex-col p-4 border-b border-gray-800 bg-[#0e0e0e] sticky top-0 z-50">
      <div class="flex items-center justify-between mb-2">
        <div class="flex items-center space-x-2 text-indigo-400">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          <h1 class="text-sm font-bold truncate max-w-[200px] uppercase tracking-wider">{{ currentLocationName }}</h1>
        </div>
        <router-link to="/driver/profile" class="profile-btn bg-[#1a1a1a] p-2 rounded-full border border-gray-800 hover:border-gray-600 transition-all">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
          </svg>
        </router-link>
      </div>
      <div v-if="currentTab === 'home'">
        <p class="text-xs text-gray-500 font-medium">Welcome back,</p>
        <h2 class="text-xl font-bold text-white">{{ driverName || 'Valet Driver' }}</h2>
      </div>
    </header>

    <!-- Main Content Area -->
    <main class="flex-1 overflow-y-auto pb-24">
      <!-- Home Tab -->
      <div v-if="currentTab === 'home'" class="p-4 space-y-6">
        <!-- Generate WhatsApp QR Button -->
        <button 
          @click="generateQR"
          :disabled="qrLoading"
          class="w-full flex items-center justify-between p-6 bg-gradient-to-r from-green-600 to-emerald-600 rounded-2xl shadow-lg shadow-green-500/20 active:scale-95 disabled:opacity-70 transition-all text-left mb-6"
        >
          <div class="flex items-center space-x-4">
            <div class="bg-white/20 p-2 rounded-xl">
              <svg v-if="!qrLoading" xmlns="http://www.w3.org/2000/svg" class="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
              </svg>
              <div v-else class="h-6 w-6 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
            </div>
            <div>
              <h2 class="text-xl font-bold">{{ qrLoading ? 'GENERATING...' : 'Generate WhatsApp QR' }}</h2>
            </div>
          </div>
          <svg v-if="!qrLoading" xmlns="http://www.w3.org/2000/svg" class="h-6 w-6 text-white/50" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
          </svg>
        </button>

        <!-- Park New Vehicle Button -->
        <button 
          @click="showParkForm = true"
          class="w-full flex items-center justify-between p-6 bg-gradient-to-r from-indigo-600 to-purple-600 rounded-2xl shadow-lg shadow-indigo-500/20 active:scale-95 transition-all text-left"
        >
          <div class="flex items-center space-x-4">
            <div class="bg-white/20 p-2 rounded-xl">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-8 w-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
            </div>
            <div>
              <h2 class="text-xl font-bold">Park New Vehicle</h2>
              <p class="text-indigo-100 text-sm">Start a new parking session</p>
            </div>
          </div>
        </button>

        <!-- Slots Section -->
        <section>
          <div class="flex items-center justify-between mb-4">
            <h3 class="text-lg font-semibold text-gray-300">Location Slots</h3>
            <span class="text-xs text-indigo-400 font-medium px-2 py-1 bg-indigo-500/10 rounded-full">
              {{ availableSlots.length }} Available
            </span>
          </div>
          
          <div v-if="loading" class="flex justify-center py-8">
            <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-500"></div>
          </div>
          
          <div v-else-if="slots.length === 0" class="text-center py-12 bg-[#1a1a1a] rounded-2xl border border-dashed border-gray-800">
            <p class="text-gray-500">No slots defined for this location.</p>
          </div>

          <div v-else class="grid grid-cols-3 sm:grid-cols-4 gap-3">
            <div 
              v-for="slot in slots" 
              :key="slot.id || slot.Id"
              @click="handleSlotClick(slot)"
              :class="[
                'slot-card p-3 rounded-xl border flex flex-col items-center justify-center transition-all cursor-pointer',
                (slot.status || slot.Status) === 'AVAILABLE' ? 'bg-[#1a1a1a] border-green-500/30 text-green-400' :
                (slot.status || slot.Status) === 'OCCUPIED' ? 'bg-[#1a1a1a] border-red-500/30 text-red-500' :
                'bg-[#1a1a1a] border-yellow-500/30 text-yellow-500'
              ]"
            >
              <span class="text-xs font-bold uppercase">{{ slot.slotnumber || slot.SlotNumber }}</span>
              <div class="mt-1">
                <span v-if="(slot.status || slot.Status) === 'AVAILABLE'" class="text-[10px] font-medium opacity-70">Available</span>
                <span v-else-if="(slot.status || slot.Status) === 'OCCUPIED'" class="text-[10px] font-medium opacity-70">Occupied</span>
                <span v-else class="text-[10px] font-medium opacity-70">Maintenance</span>
              </div>
            </div>
          </div>
        </section>
      </div>

      <!-- Parked Cars Tab -->
      <div v-if="currentTab === 'parked'" class="p-4 space-y-4">
        <div class="flex items-center justify-between mb-2">
          <h2 class="text-xl font-bold">Parked Vehicles</h2>
          <span class="text-xs bg-indigo-500/20 text-indigo-400 px-3 py-1 rounded-full font-bold">
            {{ activeParkings.length }} TOTAL
          </span>
        </div>

        <div v-if="loading" class="flex justify-center py-12">
          <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-500"></div>
        </div>
        <div v-else-if="activeParkings.length === 0" class="text-center py-12 bg-[#1a1a1a] rounded-3xl border border-gray-800">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-12 w-12 mx-auto text-gray-700 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          <p class="text-gray-500">No vehicles currently parked.</p>
        </div>
        <div v-else class="space-y-4">
          <div 
            v-for="car in activeParkings" 
            :key="car.id"
            class="car-card flex flex-col p-5 bg-[#1a1a1a] rounded-3xl border border-gray-800 hover:border-indigo-500/50 transition-all shadow-xl"
          >
            <!-- Card Header -->
            <div class="flex items-start justify-between mb-4">
              <div class="flex items-center space-x-3">
                <div class="p-3 bg-indigo-500/10 rounded-2xl">
                  <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                  </svg>
                </div>
                <div>
                  <h3 class="text-xl font-black text-white uppercase tracking-tighter leading-none">{{ car.vehiclenumber }}</h3>
                  <p class="text-[10px] text-indigo-400 font-bold uppercase tracking-widest mt-1">ID: #{{ car.id }}</p>
                </div>
              </div>
              <div class="text-right">
                <span class="text-[10px] bg-indigo-600 text-white px-2 py-1 rounded-lg font-black uppercase tracking-widest shadow-lg shadow-indigo-600/20">Active</span>
              </div>
            </div>

            <!-- Card Body - Detailed Info -->
            <div class="grid grid-cols-2 gap-y-4 gap-x-2 bg-black/20 p-4 rounded-2xl mb-4 border border-gray-800/50">
              <div class="space-y-0.5">
                <p class="text-[10px] text-gray-500 font-bold uppercase tracking-widest">Customer</p>
                <p class="text-sm font-bold text-gray-200 truncate">{{ car.customername || 'Guest User' }}</p>
              </div>
              <div class="space-y-0.5">
                <p class="text-[10px] text-gray-500 font-bold uppercase tracking-widest">Phone</p>
                <p class="text-sm font-bold text-gray-200 font-mono">{{ car.customerphone || 'N/A' }}</p>
              </div>
              <div class="space-y-0.5">
                <p class="text-[10px] text-gray-500 font-bold uppercase tracking-widest">Slot</p>
                <div class="flex items-center space-x-1.5">
                  <span class="h-2 w-2 rounded-full bg-indigo-500 animate-pulse"></span>
                  <p class="text-sm font-black text-indigo-400 uppercase">{{ car.slotnumber }}</p>
                </div>
              </div>
              <div class="space-y-0.5">
                <p class="text-[10px] text-gray-500 font-bold uppercase tracking-widest">Parked At</p>
                <p class="text-sm font-bold text-gray-200">{{ formatTime(car.checkintime) }}</p>
              </div>
              <div class="col-span-2 space-y-0.5 pt-2 border-t border-gray-800/50">
                <p class="text-[10px] text-gray-500 font-bold uppercase tracking-widest">Vehicle Details</p>
                <p class="text-sm font-bold text-indigo-100 italic">
                  {{ car.color || '' }} {{ car.brand || '' }} {{ car.model || car.vehicletype || 'Vehicle' }}
                </p>
              </div>
            </div>

            <!-- Card Footer - Action -->
            <button 
              @click="handleCheckOut(car)"
              class="w-full py-4 bg-gray-800 hover:bg-gray-700 active:scale-[0.98] text-indigo-400 text-sm font-black rounded-2xl border border-gray-700 transition-all flex items-center justify-center space-x-2"
            >
              <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
              <span>RELEASE VEHICLE</span>
            </button>
          </div>
        </div>
      </div>

      <!-- Return Requests Tab -->
      <div v-if="currentTab === 'returns'" class="p-4 space-y-4">
        <div class="flex items-center justify-between mb-2">
          <h2 class="text-xl font-bold">Return Requests</h2>
          <span class="text-xs bg-yellow-500/20 text-yellow-500 px-3 py-1 rounded-full font-bold">
            {{ returnRequests.filter(r => r.return_requested).length }} PENDING
          </span>
        </div>

        <div v-if="loading" class="flex justify-center py-12">
          <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-500"></div>
        </div>
        <div v-else-if="returnRequests.length === 0" class="text-center py-12 bg-[#1a1a1a] rounded-3xl border border-gray-800">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-12 w-12 mx-auto text-gray-700 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
          </svg>
          <p class="text-gray-500">No pending return requests.</p>
        </div>
        <div v-else class="space-y-4">
          <div 
            v-for="req in returnRequests" 
            :key="req.id"
            class="request-card p-5 bg-[#1a1a1a] rounded-3xl border border-yellow-500/30 hover:border-yellow-500/60 transition-all shadow-xl shadow-yellow-500/5 relative overflow-hidden"
          >
            <!-- Card Header -->
            <div class="flex items-start justify-between mb-4">
              <div class="flex items-center space-x-3">
                <div class="p-3 bg-yellow-500/10 rounded-2xl">
                  <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6 text-yellow-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <div>
                  <h3 class="text-xl font-black text-white uppercase tracking-tighter leading-none">{{ req.vehicle_number }}</h3>
                  <p class="text-[10px] text-yellow-500/80 font-bold uppercase tracking-widest mt-1">Status: {{ (req.status || 'PENDING').toUpperCase() }}</p>
                </div>
              </div>
              <div class="text-right">
                <span v-if="req.return_requested" class="text-[10px] bg-yellow-500 text-black px-2 py-1 rounded-lg font-black uppercase tracking-widest shadow-lg shadow-yellow-500/20">Waitlist</span>
                <span v-else class="text-[10px] bg-green-500 text-white px-2 py-1 rounded-lg font-black uppercase tracking-widest shadow-lg shadow-green-500/20">Approved</span>
              </div>
            </div>

            <!-- Card Body - Detailed Info -->
            <div class="grid grid-cols-2 gap-y-4 gap-x-2 bg-black/20 p-4 rounded-2xl mb-4 border border-gray-800/50">
              <div class="space-y-0.5">
                <p class="text-[10px] text-gray-500 font-bold uppercase tracking-widest">Customer</p>
                <p class="text-sm font-bold text-gray-200 truncate">{{ req.customer_name || 'Guest User' }}</p>
              </div>
              <div class="space-y-0.5">
                <p class="text-[10px] text-gray-500 font-bold uppercase tracking-widest">Phone</p>
                <p class="text-sm font-bold text-gray-200 font-mono">{{ req.customer_phone || 'N/A' }}</p>
              </div>
              <div class="space-y-0.5">
                <p class="text-[10px] text-gray-500 font-bold uppercase tracking-widest">Source Slot</p>
                <div class="flex items-center space-x-1.5">
                  <span class="h-2 w-2 rounded-full bg-yellow-500 animate-pulse"></span>
                  <p class="text-sm font-black text-yellow-500 uppercase">{{ req.slot_number }}</p>
                </div>
              </div>
              <div class="space-y-0.5">
                <p class="text-[10px] text-gray-500 font-bold uppercase tracking-widest">Requested</p>
                <p class="text-sm font-bold text-gray-200">{{ formatTime(req.requested_at) }}</p>
              </div>
              <div class="col-span-2 space-y-0.5 pt-2 border-t border-gray-800/50">
                <p class="text-[10px] text-gray-500 font-bold uppercase tracking-widest">Vehicle Details</p>
                <p class="text-sm font-bold text-yellow-100/80 italic">
                  {{ req.model || 'No model info specified' }}
                </p>
              </div>
            </div>

            <div class="flex space-x-3">
              <button 
                @click="handleCheckOut(req, true)"
                class="flex-1 py-4 bg-yellow-500 hover:bg-yellow-400 active:scale-[0.98] text-black text-sm font-black rounded-2xl transition-all flex items-center justify-center space-x-2 shadow-xl shadow-yellow-500/20"
              >
                <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
                </svg>
                <span>PROCESS RETURN</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </main>

    <!-- Bottom Navigation -->
    <nav class="fixed bottom-0 left-0 right-0 bg-[#0e0e0e] border-t border-gray-800 px-6 py-4 flex items-center justify-between pb-8">
      <button 
        @click="currentTab = 'home'"
        :class="['flex flex-col items-center space-y-1', currentTab === 'home' ? 'text-indigo-400' : 'text-gray-600']"
      >
        <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
        </svg>
        <span class="text-[10px] font-bold uppercase tracking-wider">Home</span>
      </button>

      <button 
        @click="currentTab = 'parked'"
        :class="['flex flex-col items-center space-y-1', currentTab === 'parked' ? 'text-indigo-400' : 'text-gray-600']"
      >
        <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />
        </svg>
        <span class="text-[10px] font-bold uppercase tracking-wider">Parked</span>
      </button>

      <button 
        @click="currentTab = 'returns'"
        :class="['flex flex-col items-center space-y-1', currentTab === 'returns' ? 'text-indigo-400' : 'text-gray-600']"
      >
        <div class="relative">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span v-if="returnRequests.length > 0" class="absolute -top-1 -right-1 h-3 w-3 bg-red-500 rounded-full border-2 border-[#0e0e0e]"></span>
        </div>
        <span class="text-[10px] font-bold uppercase tracking-wider">Returns</span>
      </button>
    </nav>

    <!-- Park Form Modal -->
    <div v-if="showParkForm" class="fixed inset-0 z-[100] flex items-end justify-center bg-black/80 backdrop-blur-sm transition-all duration-300">
      <div 
        class="w-full max-w-lg bg-[#141414] rounded-t-[32px] p-6 pb-12 animate-in slide-in-from-bottom duration-300"
        @click.stop
      >
        <div class="flex items-center justify-between mb-8">
          <h2 class="text-2xl font-bold">Park Vehicle <span v-if="parkStep === 2" class="text-sm font-normal text-indigo-400"> - Step 2</span></h2>
          <button @click="closeParkForm" class="p-2 bg-[#1a1a1a] rounded-full text-gray-400">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form @submit.prevent="parkStep === 1 ? handleNextStep() : submitPark()" class="space-y-6">
          <div class="space-y-4 max-h-[60vh] overflow-y-auto pr-2 custom-scrollbar">
            
            <template v-if="parkStep === 1">
              <div class="space-y-1">
                <label class="text-xs font-bold text-gray-500 uppercase tracking-widest pl-1">Vehicle Number *</label>
              <input 
                v-model="parkForm.vehicleNumber" 
                type="text" 
                placeholder="KA-01-AB-1234"
                class="w-full bg-[#1a1a1a] border border-gray-800 rounded-2xl p-4 text-lg font-mono tracking-widest uppercase focus:border-indigo-500 focus:outline-none"
                required
              />
            </div>

            <div class="space-y-1">
              <label class="text-xs font-bold text-gray-500 uppercase tracking-widest pl-1">Customer Phone *</label>
              <input 
                v-model="parkForm.customerPhone" 
                type="tel" 
                pattern="[0-9]{10}"
                title="Please enter a valid 10-digit mobile number"
                placeholder="10 Digits Mobile Number"
                class="w-full bg-[#1a1a1a] border border-gray-800 rounded-2xl p-4 text-lg focus:border-indigo-500 focus:outline-none"
                required
              />
            </div>
            
            <div class="space-y-1">
              <label class="text-xs font-bold text-gray-500 uppercase tracking-widest pl-1">Customer Name</label>
              <input 
                v-model="parkForm.customerName" 
                type="text" 
                placeholder="Name (Optional)"
                class="w-full bg-[#1a1a1a] border border-gray-800 rounded-2xl p-4 text-lg focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div class="grid grid-cols-2 gap-4">
              <div class="space-y-1">
                <label class="text-xs font-bold text-gray-500 uppercase tracking-widest pl-1">Vehicle Type</label>
                <select 
                  v-model="parkForm.vehicleType" 
                  class="w-full bg-[#1a1a1a] border border-gray-800 rounded-2xl p-4 text-lg focus:border-indigo-500 focus:outline-none"
                >
                  <option value="CAR">Car</option>
                  <option value="BIKE">Bike</option>
                </select>
              </div>

              <div class="space-y-1">
                <label class="text-xs font-bold text-gray-500 uppercase tracking-widest pl-1">Color</label>
                <input 
                  v-model="parkForm.color" 
                  type="text" 
                  placeholder="e.g. Red"
                  class="w-full bg-[#1a1a1a] border border-gray-800 rounded-2xl p-4 text-lg focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>

            <div class="space-y-1">
              <label class="text-xs font-bold text-gray-500 uppercase tracking-widest pl-1">Brand</label>
              <input 
                v-model="parkForm.brand" 
                type="text" 
                placeholder="e.g. Honda"
                class="w-full bg-[#1a1a1a] border border-gray-800 rounded-2xl p-4 text-lg focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div class="space-y-1">
              <label class="text-xs font-bold text-gray-500 uppercase tracking-widest pl-1">Model</label>
              <input 
                v-model="parkForm.model" 
                type="text" 
                placeholder="e.g. City"
                class="w-full bg-[#1a1a1a] border border-gray-800 rounded-2xl p-4 text-lg focus:border-indigo-500 focus:outline-none"
              />
            </div>

            </template>

            <template v-if="parkStep === 2">
              <!-- Summary of Vehicle -->
              <div class="flex items-center justify-between p-4 bg-indigo-500/10 rounded-2xl mb-4 border border-indigo-500/20">
                <div>
                  <h3 class="font-mono font-bold text-indigo-400 uppercase tracking-wider">{{ parkForm.vehicleNumber }}</h3>
                  <p class="text-xs text-gray-400">{{ parkForm.customerPhone }}</p>
                </div>
                <button type="button" @click="parkStep = 1" class="text-xs text-indigo-400 underline font-bold px-3 py-1 bg-indigo-500/20 rounded-full hover:bg-indigo-500/30">Edit</button>
              </div>

              <div class="space-y-1">
                <label class="text-xs font-bold text-gray-500 uppercase tracking-widest pl-1">Notes / Instructions</label>
              <textarea 
                v-model="parkForm.notes" 
                placeholder="Any special instructions or damage checks..."
                rows="2"
                class="w-full bg-[#1a1a1a] border border-gray-800 rounded-2xl p-4 text-base focus:border-indigo-500 focus:outline-none resize-none"
              ></textarea>
            </div>

            <div class="space-y-1">
              <label class="text-xs font-bold text-gray-500 uppercase tracking-widest pl-1">Select Slot *</label>
              <div v-if="availableSlots.length === 0" class="text-sm font-medium text-red-400 p-2 bg-red-400/10 rounded-lg">
                No available slots.
              </div>
              <div class="grid grid-cols-4 gap-2">
                <button 
                  v-for="s in availableSlots.slice(0, 12)" 
                  :key="s.id || s.Id"
                  type="button"
                  @click="parkForm.slotId = s.id || s.Id"
                  :class="[
                    'py-2 border rounded-xl text-xs font-bold transition-all',
                    parkForm.slotId === (s.id || s.Id) ? 'bg-indigo-600 border-indigo-600' : 'bg-[#1a1a1a] border-gray-800 text-gray-400'
                  ]"
                >
                  {{ s.slotnumber || s.SlotNumber }}
                </button>
              </div>
              <p v-if="availableSlots.length > 12" class="text-[10px] text-gray-500 mt-2 italic">* Showing top 12 available slots</p>
              </div>
            </template>
          </div>

          <button 
            type="submit" 
            :disabled="submitting || (parkStep === 2 && !parkForm.slotId)"
            class="w-full py-4 bg-indigo-600 disabled:bg-gray-800 disabled:text-gray-500 text-white rounded-2xl font-bold text-lg shadow-xl shadow-indigo-500/20 active:scale-95 transition-all flex items-center justify-center space-x-2"
          >
            <span v-if="submitting" class="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></span>
            <span>
              {{ submitting ? (parkStep === 1 ? 'PROCESSING...' : 'PARKING...') : (parkStep === 1 ? 'NEXT: SELECT SLOT' : 'CONFIRM PARKING') }}
            </span>
          </button>
        </form>
      </div>
    </div>
    <!-- QR Modal -->
    <div v-if="showQRModal" class="fixed inset-0 z-[110] flex items-center justify-center bg-black/90 backdrop-blur-md p-6">
      <div 
        class="w-full max-w-sm bg-[#141414] rounded-[32px] p-8 text-center animate-in scale-in duration-300 border border-gray-800"
        @click.stop
      >
        <div class="flex items-center justify-between mb-8">
          <h2 class="text-2xl font-bold">WhatsApp QR</h2>
          <button @click="showQRModal = false" class="p-2 bg-[#1a1a1a] rounded-full text-gray-400">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div class="bg-white p-6 rounded-3xl mb-8 flex justify-center shadow-2xl shadow-green-500/20">
          <img 
            :src="`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(qrData)}`"
            alt="WhatsApp QR Code"
            class="w-48 h-48"
          />
        </div>

        <div class="space-y-4">
          <div class="bg-[#1a1a1a] p-4 rounded-2xl border border-gray-800 text-left">
            <p class="text-[10px] text-gray-500 font-bold uppercase tracking-widest mb-1">Driver ID</p>
            <p class="text-sm font-bold text-indigo-400">#{{ qrContent.driverId }}</p>
          </div>
          <div class="bg-[#1a1a1a] p-4 rounded-2xl border border-gray-800 text-left">
            <p class="text-[10px] text-gray-500 font-bold uppercase tracking-widest mb-1">Premises</p>
            <p class="text-sm font-bold text-emerald-400">#{{ qrContent.locationId }}</p>
          </div>
        </div>

        <button 
          @click="showQRModal = false"
          class="w-full mt-8 py-4 bg-gray-800 text-white rounded-2xl font-bold active:scale-95 transition-all border border-gray-700"
        >
          CLOSE
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed, watch } from 'vue'
import { useAuthStore } from '../../stores/auth'
import { useDashboardStore } from '../../stores/dashboard'
import api from '../../services/api'
import { useToast } from 'vue-toastification'

const authStore = useAuthStore()
const dashboardStore = useDashboardStore()
const toast = useToast()

const currentTab = ref('home')
const showParkForm = ref(false)
const showQRModal = ref(false)
const loading = ref(false)
const qrLoading = ref(false)
const submitting = ref(false)

const qrData = ref('')
const qrContent = ref({ driverId: '', locationId: '' })

const parkStep = ref(1)
const currentVehicleId = ref(null)

const parkForm = ref({
  vehicleNumber: '',
  customerPhone: '',
  customerName: '',
  vehicleType: 'CAR',
  color: '',
  brand: '',
  model: '',
  notes: '',
  slotId: null
})

const returnRequests = ref([])
const activeParkings = ref([])

const driverName = computed(() => authStore.fullname || localStorage.getItem('fullname') || 'Valet Driver')

const currentLocationName = computed(() => {
  const loc = authStore.userLocations.find(l => l.id === authStore.selectedLocationId)
  return loc ? loc.name : 'Unknown Location'
})

const slots = computed(() => dashboardStore.slots)
const availableSlots = computed(() => {
  return slots.value.filter(s => {
    const status = s.status || s.Status;
    return status === 'AVAILABLE';
  });
})

onMounted(async () => {
  // Ensure session is restored if state is lost
  if (!authStore.fullname || authStore.userLocations.length === 0) {
    await Promise.all([
      authStore.fetchUserInfo(),
      authStore.fetchUserLocations()
    ])
    
    // Auto-select first location if none selected
    if (!authStore.selectedLocationId && authStore.userLocations.length > 0) {
      authStore.setSelectedLocationId(authStore.userLocations[0].id)
    }
  }
  
  await fetchData()
})

watch(currentTab, async (newTab) => {
  if (newTab !== 'home') {
    await fetchData()
  }
})

async function fetchData() {
  if (!authStore.selectedLocationId) return
  
  loading.value = true
  try {
    await Promise.all([
      dashboardStore.fetchSlots(authStore.selectedLocationId),
      fetchActiveParkings(),
      fetchReturns()
    ])
  } catch (err) {
    console.error('Fetch data error:', err)
  } finally {
    loading.value = false
  }
}

async function fetchActiveParkings() {
  try {
    const res = await api.get('/transactions/active', { 
      params: { locationId: authStore.selectedLocationId } 
    })
    if (res.data.success) {
      activeParkings.value = res.data.data.map(txn => ({
        id: txn.Id || txn.id,
        vehiclenumber: txn.VehicleNumber || txn.vehiclenumber,
        customername: txn.CustomerName || txn.customername,
        customerphone: txn.CustomerPhone || txn.customerphone,
        slotnumber: txn.SlotNumber || txn.slotnumber,
        slotid: txn.SlotId || txn.slotid,
        checkintime: txn.CheckInTime || txn.checkintime,
        vehicletype: txn.VehicleType || txn.vehicletype,
        brand: txn.Brand || txn.brand,
        model: txn.Model || txn.model,
        color: txn.Color || txn.color
      }))
    }
  } catch (err) {
    console.error('Fetch active parkings error:', err)
  }
}

async function fetchReturns() {
  try {
    const res = await api.get('/whatsapp/return-requests', { 
      params: { locationId: authStore.selectedLocationId } 
    })
    if (res.data.success) {
      returnRequests.value = res.data.data
    }
  } catch (err) {
    console.error('Fetch returns error:', err)
  }
}

function closeParkForm() {
  showParkForm.value = false;
  parkStep.value = 1;
  currentVehicleId.value = null;
  parkForm.value = { 
    vehicleNumber: '', customerPhone: '', customerName: '', 
    vehicleType: 'CAR', color: '', brand: '', model: '', notes: '', slotId: null 
  };
}

async function handleNextStep() {
  if (submitting.value) return;
  submitting.value = true;
  
  try {
    const vehicleRes = await api.get('/vehicles', { 
      params: { search: parkForm.value.vehicleNumber } 
    });
    
    let vehicleId;
    const found = vehicleRes.data.data.find(v => v.vehiclenumber.toUpperCase() === parkForm.value.vehicleNumber.toUpperCase());
    
    if (found) {
      vehicleId = found.id || found.Id; // Explicitly handle potential case discrepancies
    } else {
      // Create new vehicle entry first
      const createRes = await api.post('/vehicles', {
        vehicleNumber: parkForm.value.vehicleNumber,
        customerPhone: parkForm.value.customerPhone,
        customerName: parkForm.value.customerName,
        vehicleType: parkForm.value.vehicleType,
        color: parkForm.value.color,
        brand: parkForm.value.brand,
        model: parkForm.value.model
      });
      vehicleId = createRes.data.data.Id || createRes.data.data.id;
    }
    
    currentVehicleId.value = vehicleId;
    parkStep.value = 2; // Move to next step (slot and parking)
  } catch (err) {
    toast.error(err.response?.data?.message || 'Failed to process vehicle details');
    console.error('Vehicle validation error:', err);
  } finally {
    submitting.value = false;
  }
}

async function submitPark() {
  if (submitting.value) return;
  submitting.value = true;
  
  try {
    // Perform checking transaction linking VehicleId with SlotId
    const checkinRes = await api.post('/transactions/checkin', {
      vehicleId: currentVehicleId.value,
      slotId: parkForm.value.slotId,
      notes: parkForm.value.notes || 'Driver app park'
    });
    
    if (checkinRes.data.success) {
      toast.success('Vehicle parked successfully!');
      closeParkForm();
      await fetchData();
    }
  } catch (err) {
    toast.error(err.response?.data?.message || 'Failed to park vehicle');
    console.error('Park error:', err);
  } finally {
    submitting.value = false;
  }
}

async function handleCheckOut(car, isReturn = false) {
  if (!confirm(`Are you sure you want to release ${car.vehiclenumber || car.vehicle_number}?`)) return
  
  try {
    const id = car.id
    const res = await api.post(`/transactions/${id}/checkout`)
    if (res.data.success) {
      toast.success('Vehicle released successfully')
      await fetchData()
    }
  } catch (err) {
    toast.error('Failed to release vehicle')
  }
}

function handleSlotClick(slot) {
  const status = slot.status || slot.Status;
  if (status === 'AVAILABLE') {
    parkForm.value.slotId = slot.id || slot.Id;
    showParkForm.value = true;
  }
}

async function generateQR() {
  const locationId = authStore.selectedLocationId;
  
  if (!locationId) {
    toast.error('Please ensure a location is selected.');
    return;
  }
  
  qrLoading.value = true;
  try {
    const res = await api.get('/whatsapp/config', { 
      params: { locationId } 
    });
    
    if (res.data.success) {
      console.log('--- QR API RESPONSE ---', res.data.data);
      qrData.value = res.data.data.whatsappUrl;
      qrContent.value = {
        driverId: res.data.data.driverId,
        locationId: res.data.data.locationId
      };
      console.log('--- MAPPED QR CONTENT ---', qrContent.value);
      showQRModal.value = true;
    }
  } catch (err) {
    console.error('QR Config Error:', err);
    toast.error(err.response?.data?.message || 'Failed to generate WhatsApp QR');
  } finally {
    qrLoading.value = false;
  }
}

function formatTime(dateStr) {
  if (!dateStr) return ''
  return new Date(dateStr).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}
</script>

<style scoped>
.driver-dashboard {
  user-select: none;
  -webkit-tap-highlight-color: transparent;
}

.animate-in {
  animation: slideUp 0.3s ease-out;
}

@keyframes slideUp {
  from { transform: translateY(100%); }
  to { transform: translateY(0); }
}

::-webkit-scrollbar {
  width: 0px;
  background: transparent;
}
</style>
