import { defineStore } from 'pinia'
import { ref } from 'vue'
import { vaultApi } from '../services/api'

export const useVaultStore = defineStore('vault', () => {
  const credentials = ref([])
  const revealed = ref({})
  const loading = ref(false)

  async function load() {
    loading.value = true
    try {
      credentials.value = await vaultApi.list()
    } finally {
      loading.value = false
    }
  }

  async function reveal(id) {
    const credential = await vaultApi.reveal(id)
    revealed.value[id] = credential
    return credential
  }

  async function save(payload, id) {
    const credential = await vaultApi.save(payload, id)
    const index = credentials.value.findIndex((item) => item.id === credential.id)
    if (index >= 0) credentials.value[index] = credential
    else credentials.value.unshift(credential)
    if (id) delete revealed.value[id]
  }

  async function remove(id) {
    await vaultApi.remove(id)
    credentials.value = credentials.value.filter((item) => item.id !== id)
    delete revealed.value[id]
  }

  function conceal(id) {
    delete revealed.value[id]
  }

  function clearSensitive() {
    revealed.value = {}
  }

  function clear() {
    credentials.value = []
    clearSensitive()
  }

  return { credentials, revealed, loading, load, reveal, save, remove, conceal, clearSensitive, clear }
})
