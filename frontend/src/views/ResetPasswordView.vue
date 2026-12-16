<script setup>
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import AuthLayout from '../components/AuthLayout.vue'
import { ApiError, authApi } from '../services/api'
import { passwordStrength } from '../services/password'

const route = useRoute()
const token = typeof route.query.token === 'string' ? route.query.token : ''
if (token) window.history.replaceState({}, '', route.path)
const password = ref('')
const confirmPassword = ref('')
const loading = ref(false)
const error = ref(token ? '' : 'Link de redefinicao ausente.')
const success = ref('')
const strength = computed(() => passwordStrength(password.value))

async function submit() {
  if (!token) return
  if (password.value !== confirmPassword.value) {
    error.value = 'As senhas nao coincidem.'
    return
  }
  loading.value = true
  error.value = ''
  try {
    const result = await authApi.resetPassword(token, password.value)
    success.value = result.message
    password.value = ''
    confirmPassword.value = ''
  } catch (reason) {
    error.value = reason instanceof ApiError ? reason.message : 'Nao foi possivel redefinir a senha.'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <AuthLayout>
    <p class="eyebrow">Nova senha</p>
    <h2>Proteja novamente sua conta</h2>
    <p class="auth-subtitle">O conteudo do seu cofre sera preservado.</p>
    <v-alert v-if="success" class="auth-alert" type="success" variant="tonal" role="status"><p>{{ success }}</p><RouterLink to="/login">Entrar com a nova senha</RouterLink></v-alert>
    <v-form v-else class="auth-form" @submit.prevent="submit">
      <div>
        <v-text-field v-model="password" label="Nova senha" type="password" minlength="12" maxlength="128" autocomplete="new-password" required prepend-inner-icon="mdi-lock-outline" />
        <span class="strength" :data-score="strength.score"><i /><i /><i /><i /> {{ strength.label }}</span>
      </div>
      <v-text-field v-model="confirmPassword" label="Confirmar nova senha" type="password" minlength="12" maxlength="128" autocomplete="new-password" required prepend-inner-icon="mdi-lock-check-outline" />
      <v-alert v-if="error" type="error" variant="tonal" density="compact" role="alert">{{ error }}</v-alert>
      <v-btn color="primary" size="large" block type="submit" :loading="loading" :disabled="!token">Alterar senha</v-btn>
    </v-form>
  </AuthLayout>
</template>
