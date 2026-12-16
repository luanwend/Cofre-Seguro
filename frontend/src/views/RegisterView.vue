<script setup>
import { computed, ref } from 'vue'
import AuthLayout from '../components/AuthLayout.vue'
import { ApiError, authApi } from '../services/api'
import { passwordStrength } from '../services/password'

const email = ref('')
const password = ref('')
const confirmPassword = ref('')
const loading = ref(false)
const error = ref('')
const success = ref('')
const strength = computed(() => passwordStrength(password.value))

async function submit() {
  if (password.value !== confirmPassword.value) {
    error.value = 'As senhas nao coincidem.'
    return
  }
  loading.value = true
  error.value = ''
  try {
    const result = await authApi.register(email.value, password.value)
    success.value = result.message
    password.value = ''
    confirmPassword.value = ''
  } catch (reason) {
    error.value = reason instanceof ApiError ? reason.message : 'Nao foi possivel criar a conta.'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <AuthLayout>
    <p class="eyebrow">Novo cofre</p>
    <h2>Crie sua conta</h2>
    <p class="auth-subtitle">Use uma senha longa e exclusiva para proteger o acesso.</p>
    <v-alert v-if="success" class="auth-alert" type="success" variant="tonal" role="status"><strong>Confira seu e-mail</strong><p>{{ success }}</p><RouterLink to="/login">Voltar para o login</RouterLink></v-alert>
    <v-form v-else class="auth-form" @submit.prevent="submit">
      <v-text-field v-model="email" label="E-mail" type="email" maxlength="320" autocomplete="email" required prepend-inner-icon="mdi-email-outline" />
      <div>
        <v-text-field v-model="password" label="Senha (minimo de 12 caracteres)" type="password" minlength="12" maxlength="128" autocomplete="new-password" required prepend-inner-icon="mdi-lock-outline" />
        <span class="strength" :data-score="strength.score"><i /><i /><i /><i /> {{ strength.label }}</span>
      </div>
      <v-text-field v-model="confirmPassword" label="Confirmar senha" type="password" minlength="12" maxlength="128" autocomplete="new-password" required prepend-inner-icon="mdi-lock-check-outline" />
      <v-alert v-if="error" type="error" variant="tonal" density="compact" role="alert">{{ error }}</v-alert>
      <v-btn color="primary" size="large" block type="submit" :loading="loading">Criar cofre seguro</v-btn>
    </v-form>
    <p class="auth-footer">Ja possui conta? <RouterLink to="/login">Entrar</RouterLink></p>
  </AuthLayout>
</template>
