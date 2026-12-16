<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import AppHeader from '../components/AppHeader.vue'
import CredentialCard from '../components/CredentialCard.vue'
import CredentialModal from '../components/CredentialModal.vue'
import { ApiError } from '../services/api'
import { copyTemporarily } from '../services/clipboard'
import { useVaultStore } from '../stores/vault'

const vault = useVaultStore()
const search = ref('')
const category = ref('Todas')
const favoritesOnly = ref(false)
const modalOpen = ref(false)
const editingId = ref()
const initial = ref(null)
const saving = ref(false)
const error = ref('')
const pendingDeleteId = ref(null)
const visiblePasswords = reactive(new Set())
const visibleNotes = reactive(new Set())
const snackbarOpen = ref(false)
const snackbarMessage = ref('')
const snackbarColor = ref('success')

const categories = computed(() => ['Todas', ...new Set(vault.credentials.map((item) => item.category || 'Geral'))])
const filtered = computed(() => {
  const query = search.value.trim().toLocaleLowerCase('pt-BR')
  return vault.credentials.filter((item) => {
    const searchable = [item.title, item.username, item.url, item.category, ...item.tags].join(' ').toLocaleLowerCase('pt-BR')
    return (!query || searchable.includes(query)) &&
      (category.value === 'Todas' || item.category === category.value) &&
      (!favoritesOnly.value || item.favorite)
  })
})

function add() {
  editingId.value = undefined
  initial.value = null
  modalOpen.value = true
}

function closeModal() {
  modalOpen.value = false
  initial.value = null
  editingId.value = undefined
}

function clearCardSensitiveState(id) {
  visiblePasswords.delete(id)
  visibleNotes.delete(id)
  vault.conceal(id)
}

function discardDetailWhenHidden(id) {
  if (!visiblePasswords.has(id) && !visibleNotes.has(id)) vault.conceal(id)
}

function discardStaleVisibility(id) {
  if (vault.revealed[id]) return
  visiblePasswords.delete(id)
  visibleNotes.delete(id)
}

function handleVisibility() {
  if (!document.hidden) return
  visiblePasswords.clear()
  visibleNotes.clear()
  vault.clearSensitive()
}

async function ensureDetail(id) {
  return vault.revealed[id] ?? vault.reveal(id)
}

function showCopyMessage(message, failed = false) {
  snackbarMessage.value = message
  snackbarColor.value = failed ? 'error' : 'success'
  snackbarOpen.value = true
}

async function edit(id) {
  error.value = ''
  clearCardSensitiveState(id)
  try {
    const detail = await vault.reveal(id)
    editingId.value = id
    initial.value = {
      title: detail.title, username: detail.username, password: detail.password, url: detail.url,
      notes: detail.notes, tags: [...detail.tags], favorite: detail.favorite, category: detail.category,
    }
    modalOpen.value = true
  } catch (reason) {
    error.value = reason instanceof ApiError ? reason.message : 'Nao foi possivel abrir a credencial.'
  } finally {
    vault.conceal(id)
  }
}

async function togglePassword(id) {
  error.value = ''
  discardStaleVisibility(id)
  if (visiblePasswords.has(id) && vault.revealed[id]) {
    visiblePasswords.delete(id)
    discardDetailWhenHidden(id)
    return
  }
  try {
    await ensureDetail(id)
    visiblePasswords.add(id)
  } catch (reason) {
    error.value = reason instanceof ApiError ? reason.message : 'Nao foi possivel revelar a credencial.'
  }
}

async function toggleNotes(id) {
  error.value = ''
  discardStaleVisibility(id)
  if (visibleNotes.has(id) && vault.revealed[id]) {
    visibleNotes.delete(id)
    discardDetailWhenHidden(id)
    return
  }
  try {
    await ensureDetail(id)
    visibleNotes.add(id)
  } catch (reason) {
    error.value = reason instanceof ApiError ? reason.message : 'Nao foi possivel abrir as notas.'
  }
}

async function copyUsername(value) {
  try {
    await copyTemporarily(value)
    showCopyMessage('Usuário copiado. O clipboard será limpo em até 30 segundos.')
  } catch {
    showCopyMessage('Não foi possível copiar o usuário.', true)
  }
}

async function copyPassword(id) {
  discardStaleVisibility(id)
  try {
    const detail = await ensureDetail(id)
    await copyTemporarily(detail.password)
    showCopyMessage('Senha copiada sem revelá-la. O clipboard será limpo em até 30 segundos.')
  } catch (reason) {
    const message = reason instanceof ApiError ? reason.message : 'Não foi possível copiar a senha.'
    showCopyMessage(message, true)
  } finally {
    discardDetailWhenHidden(id)
  }
}

async function save(payload) {
  saving.value = true
  error.value = ''
  const savedId = editingId.value
  try {
    await vault.save(payload, savedId)
    if (savedId) clearCardSensitiveState(savedId)
    modalOpen.value = false
    initial.value = null
    editingId.value = undefined
  } catch (reason) {
    error.value = reason instanceof ApiError ? reason.message : 'Nao foi possivel salvar.'
  } finally {
    saving.value = false
  }
}

function requestRemove(id) {
  pendingDeleteId.value = id
}

async function confirmRemove() {
  const id = pendingDeleteId.value
  if (!id) return
  pendingDeleteId.value = null
  try {
    await vault.remove(id)
    visiblePasswords.delete(id)
    visibleNotes.delete(id)
  } catch (reason) {
    error.value = reason instanceof ApiError ? reason.message : 'Nao foi possivel excluir.'
  }
}

onMounted(async () => {
  document.addEventListener('visibilitychange', handleVisibility)
  try { await vault.load() }
  catch (reason) { error.value = reason instanceof ApiError ? reason.message : 'Nao foi possivel carregar o cofre.' }
})
onBeforeUnmount(() => {
  document.removeEventListener('visibilitychange', handleVisibility)
  visiblePasswords.clear()
  visibleNotes.clear()
  vault.clearSensitive()
})
</script>

<template>
  <v-sheet class="app-page" color="background">
    <AppHeader @add="add" />
    <v-container tag="main" class="dashboard" fluid>
      <section class="dashboard-head">
        <div><p class="eyebrow">Seu espaco privado</p><h1>Meu cofre</h1><p>{{ vault.credentials.length }} {{ vault.credentials.length === 1 ? 'credencial protegida' : 'credenciais protegidas' }}</p></div>
        <v-chip class="security-chip" color="primary" variant="tonal" prepend-icon="mdi-shield-check"><strong>Cofre protegido</strong></v-chip>
      </section>

      <v-card tag="section" class="toolbar" variant="outlined" aria-label="Filtros do cofre">
        <v-text-field v-model="search" label="Pesquisar" type="search" placeholder="Pesquisar por titulo, usuario, site ou tag" prepend-inner-icon="mdi-magnify" hide-details clearable />
        <v-select v-model="category" label="Categoria" :items="categories" hide-details />
        <v-checkbox v-model="favoritesOnly" label="Somente favoritos" />
      </v-card>

      <v-alert v-if="error" class="dashboard-error" type="error" variant="tonal" closable role="alert" @click:close="error = ''">{{ error }}</v-alert>
      <div v-if="vault.loading" class="empty-state"><v-progress-circular color="primary" indeterminate size="42" /><p>Desbloqueando seu cofre...</p></div>
      <section v-else-if="filtered.length" class="credential-grid" aria-live="polite">
        <CredentialCard
          v-for="item in filtered"
          :key="item.id"
          :item="item"
          :detail="vault.revealed[item.id]"
          :password-visible="visiblePasswords.has(item.id) && Boolean(vault.revealed[item.id])"
          :notes-visible="visibleNotes.has(item.id) && Boolean(vault.revealed[item.id])"
          @toggle-password="togglePassword"
          @toggle-notes="toggleNotes"
          @copy-username="copyUsername"
          @copy-password="copyPassword"
          @edit="edit"
          @remove="requestRemove"
        />
      </section>
      <section v-else class="empty-state">
        <v-avatar class="empty-icon" color="surface-light" size="72" aria-hidden="true"><v-icon color="primary" icon="mdi-safe-square-outline" size="36" /></v-avatar>
        <h2>{{ vault.credentials.length ? 'Nenhum resultado' : 'Seu cofre esta vazio' }}</h2>
        <p>{{ vault.credentials.length ? 'Ajuste os filtros para encontrar uma credencial.' : 'Adicione sua primeira credencial para comecar.' }}</p>
        <v-btn v-if="!vault.credentials.length" color="primary" prepend-icon="mdi-plus" type="button" @click="add">Adicionar credencial</v-btn>
      </section>
    </v-container>
    <CredentialModal :open="modalOpen" :initial="initial" :saving="saving" @close="closeModal" @save="save" />
    <v-snackbar v-model="snackbarOpen" :color="snackbarColor" :timeout="6000" role="status" aria-live="polite">
      {{ snackbarMessage }}
      <template #actions><v-btn variant="text" type="button" @click="snackbarOpen = false">Fechar</v-btn></template>
    </v-snackbar>
    <v-dialog :model-value="Boolean(pendingDeleteId)" max-width="430" @update:model-value="(value) => { if (!value) pendingDeleteId = null }">
      <v-card>
        <v-card-title>Excluir credencial?</v-card-title>
        <v-card-text>Esta acao e permanente e nao pode ser desfeita.</v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="pendingDeleteId = null">Cancelar</v-btn>
          <v-btn color="error" variant="flat" prepend-icon="mdi-delete-outline" @click="confirmRemove">Excluir permanentemente</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-sheet>
</template>
