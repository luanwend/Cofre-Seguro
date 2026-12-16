<script setup>
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { useVaultStore } from '../stores/vault'
import BrandMark from './BrandMark.vue'

defineEmits(['add'])
const auth = useAuthStore()
const vault = useVaultStore()
const router = useRouter()

async function logout() {
  vault.clear()
  await auth.logout()
  await router.push('/login')
}
</script>

<template>
  <v-toolbar tag="header" class="app-header" color="transparent" flat>
    <BrandMark />
    <v-spacer />
    <div class="header-actions">
      <v-chip class="account-email" prepend-icon="mdi-account-circle" variant="tonal">{{ auth.user?.email }}</v-chip>
      <v-btn color="primary" prepend-icon="mdi-plus" type="button" @click="$emit('add')">Nova credencial</v-btn>
      <v-btn variant="outlined" prepend-icon="mdi-logout" type="button" @click="logout">Sair</v-btn>
    </div>
  </v-toolbar>
</template>
