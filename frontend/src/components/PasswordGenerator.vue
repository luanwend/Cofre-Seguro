<script setup>
import { ref } from 'vue'
import { generatePassword } from '../services/password'

const emit = defineEmits(['generated'])
const length = ref(20)
const uppercase = ref(true)
const lowercase = ref(true)
const numbers = ref(true)
const symbols = ref(true)
const error = ref('')

function generate() {
  try {
    const value = generatePassword({
      length: length.value,
      uppercase: uppercase.value,
      lowercase: lowercase.value,
      numbers: numbers.value,
      symbols: symbols.value,
    })
    error.value = ''
    emit('generated', value)
  } catch (reason) {
    error.value = reason instanceof Error ? reason.message : 'Nao foi possivel gerar a senha'
  }
}
</script>

<template>
  <v-card class="generator" variant="outlined">
    <div class="generator-head">
      <div>
        <strong>Gerador seguro</strong>
        <p>Usa a fonte criptografica do navegador.</p>
      </div>
      <v-text-field v-model.number="length" class="length-control" label="Tamanho" type="number" min="12" max="128" hide-details />
    </div>
    <div class="generator-options">
      <v-checkbox v-model="uppercase" label="Maiusculas" />
      <v-checkbox v-model="lowercase" label="Minusculas" />
      <v-checkbox v-model="numbers" label="Numeros" />
      <v-checkbox v-model="symbols" label="Simbolos" />
    </div>
    <v-btn color="secondary" variant="tonal" prepend-icon="mdi-refresh" type="button" @click="generate">Gerar senha</v-btn>
    <v-alert v-if="error" type="error" variant="tonal" density="compact" role="alert">{{ error }}</v-alert>
  </v-card>
</template>
