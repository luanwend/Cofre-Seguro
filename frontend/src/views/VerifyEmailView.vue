<script setup>
import { onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import AuthLayout from '../components/AuthLayout.vue'
import { ApiError, authApi } from '../services/api'

const route = useRoute()
const status = ref('Confirmando seu e-mail...')
const success = ref(false)

onMounted(async () => {
  const token = typeof route.query.token === 'string' ? route.query.token : ''
  if (!token) {
    status.value = 'Link de confirmacao ausente.'
    return
  }
  window.history.replaceState({}, '', route.path)
  try {
    const result = await authApi.verifyEmail(token)
    status.value = result.message
    success.value = true
  } catch (reason) {
    status.value = reason instanceof ApiError ? reason.message : 'Nao foi possivel confirmar o e-mail.'
  }
})
</script>

<template>
  <AuthLayout>
    <p class="eyebrow">Confirmacao</p>
    <h2>{{ success ? 'Conta confirmada' : 'Verificando link' }}</h2>
    <v-alert :type="success ? 'success' : 'info'" variant="tonal" class="auth-alert" role="status">{{ status }}</v-alert>
    <v-btn class="verify-login-button" color="primary" variant="flat" size="large" block to="/login">Ir para o login</v-btn>
  </AuthLayout>
</template>
