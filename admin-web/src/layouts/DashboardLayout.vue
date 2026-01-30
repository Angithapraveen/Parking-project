<template>
  <div class="dashboard-layout min-h-screen" style="background-color: #f5f7fb;">
    <Sidebar />
    <div class="flex flex-col flex-1">
      <Header />
      <main class="main-content flex-1 p-4 overflow-y-auto">
        <router-view />
      </main>
    </div>
  </div>
</template>

<script setup>
import Sidebar from '../components/Sidebar.vue'
import Header from '../components/Header.vue'
</script>

<style scoped>
.dashboard-layout {
  display: flex;
}

.main-content {
  margin-left: 260px;
  width: calc(100% - 260px);
  min-height: calc(100vh - 64px);
}

@media (max-width: 768px) {
  .main-content {
    margin-left: 0;
    width: 100%;
  }
}
</style>
