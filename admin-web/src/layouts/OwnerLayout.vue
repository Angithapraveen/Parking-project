<template>
  <div class="owner-layout min-h-screen" style="background-color: #f5f7fb;">
    <OwnerHeader />
    <main class="main-content flex-1 p-6 overflow-y-auto">
      <router-view />
    </main>
  </div>
</template>

<script setup>
import OwnerHeader from '../components/OwnerHeader.vue'
</script>

<style scoped>
.owner-layout {
  display: flex;
  flex-direction: column;
}

.main-content {
  width: 100%;
  min-height: calc(100vh - 64px);
  margin-top: 64px;
}
</style>
