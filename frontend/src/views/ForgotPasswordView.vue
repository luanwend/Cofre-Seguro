<script setup>
import { ref } from 'vue'
import AuthLayout from '../components/AuthLayout.vue'
import { ApiError, authApi } from '../services/api'

const email = ref('')
const loading = ref(false)
const error = ref('')
const success = ref('')

async function submit() {
  loading.value = true
  error.value = ''
  try {
    const result = await authApi.forgotPassword(email.value)
    success.value = result.message
  } catch (reason) {
    error.value = reason instanceof ApiError ? reason.message : 'Nao foi possivel enviar as instrucoes.'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <AuthLayout>
    <p class="eyebrow">Recuperacao</p>
    <h2>Redefina sua senha</h2>
    <p class="auth-subtitle">Enviaremos um link temporario para o e-mail verificado.</p>
    <v-alert v-if="success" class="auth-alert" type="success" variant="tonal" role="status">{{ success }}</v-alert>
    <v-form v-else class="auth-form" @submit.prevent="submit">
      <v-text-field v-model="email" label="E-mail" type="email" maxlength="320" autocomplete="email" required prepend-inner-icon="mdi-email-outline" />
      <v-alert v-if="error" type="error" variant="tonal" density="compact" role="alert">{{ error }}</v-alert>
      <v-btn color="primary" size="large" block type="submit" :loading="loading">Enviar instrucoes</v-btn>
    </v-form>
    <p class="auth-footer"><RouterLink to="/login">Voltar para o login</RouterLink></p>
  </AuthLayout>
</template>
