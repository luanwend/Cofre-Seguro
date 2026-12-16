import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { authApi } from '../services/api'

export const useAuthStore = defineStore('auth', () => {
  const user = ref(null)
  const initialized = ref(false)
  const authenticated = computed(() => Boolean(user.value))

  async function bootstrap() {
    if (initialized.value) return
    try {
      user.value = await authApi.bootstrap()
    } catch {
      user.value = null
    } finally {
      initialized.value = true
    }
  }

  async function login(email, password) {
    user.value = await authApi.login(email, password)
    initialized.value = true
  }

  async function logout() {
    try {
      await authApi.logout(Boolean(user.value))
    } catch {
      // The local vault must lock even when the server cannot be reached.
    } finally {
      user.value = null
    }
  }

  return { user, initialized, authenticated, bootstrap, login, logout }
})
