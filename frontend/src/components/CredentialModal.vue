<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { CREDENTIAL_CATEGORIES, normalizeCredentialCategory, snapshotCredential } from '../services/credential'
import { passwordStrength } from '../services/password'
import PasswordGenerator from './PasswordGenerator.vue'

const props = defineProps({
  open: { type: Boolean, required: true },
  initial: { type: Object, default: null },
  saving: { type: Boolean, default: false },
})
const emit = defineEmits(['close', 'save'])

const blank = () => ({
  title: '', username: '', password: '', url: '', notes: '', tags: [], favorite: false, category: 'Geral',
})
const credential = reactive(blank())
const tagsText = ref('')
const showPassword = ref(false)
const passwordMode = ref('manual')
const error = ref('')
const categories = [...CREDENTIAL_CATEGORIES]
const strength = computed(() => passwordStrength(credential.password))
const credentialUrl = computed({ get: () => credential.url, set: (value) => { credential.url = value } })
const credentialNotes = computed({ get: () => credential.notes, set: (value) => { credential.notes = value } })
const credentialFavorite = computed({ get: () => credential.favorite, set: (value) => { credential.favorite = value } })

watch(
  () => [props.open, props.initial],
  () => {
    if (!props.open) {
      Object.assign(credential, blank())
      tagsText.value = ''
      showPassword.value = false
      passwordMode.value = 'manual'
      error.value = ''
      return
    }
    const nextCredential = props.initial ? snapshotCredential(props.initial) : blank()
    nextCredential.category = normalizeCredentialCategory(nextCredential.category)
    Object.assign(credential, nextCredential)
    tagsText.value = credential.tags.join(', ')
    showPassword.value = false
    passwordMode.value = 'manual'
    error.value = ''
  },
  { immediate: true },
)

function submit() {
  if (!credential.title.trim()) {
    error.value = 'Informe um titulo.'
    return
  }
  if (!credential.password) {
    error.value = 'Informe ou gere uma senha.'
    return
  }
  credential.tags = [...new Set(tagsText.value.split(',').map((tag) => tag.trim()).filter(Boolean))].slice(0, 20)
  emit('save', snapshotCredential(credential))
}

function close() {
  Object.assign(credential, blank())
  tagsText.value = ''
  showPassword.value = false
  passwordMode.value = 'manual'
  error.value = ''
  emit('close')
}

function applyGenerated(value) {
  credential.password = value
}

function handleVisibility() {
  if (document.hidden && props.open) close()
}

onMounted(() => document.addEventListener('visibilitychange', handleVisibility))
onBeforeUnmount(() => document.removeEventListener('visibilitychange', handleVisibility))
</script>

<template>
  <v-dialog :model-value="open" max-width="720" scrollable @update:model-value="(value) => { if (!value) close() }">
    <v-card class="credential-dialog" aria-labelledby="credential-title">
      <v-card-title class="modal-head">
        <div>
          <p class="eyebrow">Item do cofre</p>
          <h2 id="credential-title">{{ initial ? 'Editar credencial' : 'Nova credencial' }}</h2>
        </div>
        <v-btn icon="mdi-close" variant="text" type="button" aria-label="Fechar" @click="close" />
      </v-card-title>
      <v-card-text>
        <v-form class="credential-form" @submit.prevent="submit">
          <v-row density="compact">
            <v-col cols="12" sm="6"><v-text-field v-model="credential.title" label="Titulo" maxlength="120" autocomplete="off" hide-details required /></v-col>
            <v-col cols="12" sm="6"><v-select v-model="credential.category" label="Categoria" :items="categories" hide-details required /></v-col>
          </v-row>
          <v-text-field v-model="credential.username" label="Usuario ou e-mail" maxlength="320" autocomplete="off" prepend-inner-icon="mdi-account-outline" hide-details />

          <div class="password-controls">
            <fieldset class="password-mode-fieldset">
              <legend>Como deseja definir a senha?</legend>
              <v-btn-toggle v-model="passwordMode" color="primary" variant="outlined" mandatory divided aria-label="Modo da senha">
                <v-btn value="manual" prepend-icon="mdi-keyboard-outline">Informar senha</v-btn>
                <v-btn value="generated" prepend-icon="mdi-auto-fix">Gerar senha</v-btn>
              </v-btn-toggle>
            </fieldset>

            <PasswordGenerator v-if="passwordMode === 'generated'" @generated="applyGenerated" />
            <div class="password-input-block">
              <v-text-field
                v-model="credential.password"
                :label="passwordMode === 'generated' ? 'Senha gerada' : 'Senha'"
                :type="showPassword ? 'text' : 'password'"
                maxlength="4096"
                :autocomplete="passwordMode === 'manual' ? 'new-password' : 'off'"
                :readonly="passwordMode === 'generated'"
                hide-details
                required
                prepend-inner-icon="mdi-lock-outline"
                :append-inner-icon="showPassword ? 'mdi-eye-off' : 'mdi-eye'"
                @click:append-inner="showPassword = !showPassword"
              />
              <span v-if="passwordMode === 'manual'" class="strength" :data-score="strength.score"><i /><i /><i /><i /> {{ strength.label }}</span>
            </div>
          </div>

          <v-text-field v-model="credentialUrl" label="Site ou URL" type="url" maxlength="2048" autocomplete="off" placeholder="https://" prepend-inner-icon="mdi-web" hide-details />
          <v-text-field v-model="tagsText" label="Tags, separadas por virgula" maxlength="820" autocomplete="off" placeholder="trabalho, financeiro" prepend-inner-icon="mdi-tag-outline" hide-details />
          <v-textarea v-model="credentialNotes" label="Notas privadas" maxlength="10000" rows="4" auto-grow prepend-inner-icon="mdi-note-text-outline" hide-details />
          <v-checkbox v-model="credentialFavorite" label="Marcar como favorito" hide-details />
          <v-alert v-if="error" type="error" variant="tonal" density="compact" role="alert">{{ error }}</v-alert>
          <div class="modal-actions">
            <v-btn variant="outlined" type="button" @click="close">Cancelar</v-btn>
            <v-btn color="primary" type="submit" :loading="saving">Salvar no cofre</v-btn>
          </div>
        </v-form>
      </v-card-text>
    </v-card>
  </v-dialog>
</template>
