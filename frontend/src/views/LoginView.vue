<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AuthLayout from '../components/AuthLayout.vue'
import { ApiError } from '../services/api'
import { useAuthStore } from '../stores/auth'

const email = ref('')
const password = ref('')
const error = ref('')
const loading = ref(false)
const auth = useAuthStore()
const route = useRoute()
const router = useRouter()

async function submit() {
  loading.value = true
  error.value = ''
  try {
    await auth.login(email.value, password.value)
    const next = typeof route.query.next === 'string' && route.query.next.startsWith('/') ? route.query.next : '/cofre'
    await router.push(next)
  } catch (reason) {
    error.value = reason instanceof ApiError ? reason.message : 'Nao foi possivel entrar.'
  } finally {
    password.value = ''
    loading.value = false
  }
}
</script>

<template>
  <AuthLayout>
    <p class="eyebrow">Acesso protegido</p>
    <h2>Bem-vindo de volta</h2>
    <p class="auth-subtitle">Entre para desbloquear seu cofre.</p>
    <v-form class="auth-form" @submit.prevent="submit">
      <v-text-field v-model="email" label="E-mail" type="email" maxlength="320" autocomplete="email" required prepend-inner-icon="mdi-email-outline" />
      <v-text-field v-model="password" label="Senha" type="password" maxlength="128" autocomplete="current-password" required prepend-inner-icon="mdi-lock-outline" />
      <div class="form-row form-row-end"><RouterLink to="/esqueci-senha">Esqueci minha senha</RouterLink></div>
      <v-alert v-if="error" type="error" variant="tonal" density="compact" role="alert">{{ error }}</v-alert>
      <v-btn color="primary" size="large" block type="submit" :loading="loading">Entrar no cofre</v-btn>
    </v-form>
    <p class="auth-footer">Ainda nao tem uma conta? <RouterLink to="/cadastro">Criar conta</RouterLink></p>
  </AuthLayout>
</template>
