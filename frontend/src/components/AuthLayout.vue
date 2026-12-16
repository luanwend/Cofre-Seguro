<script setup>
import BrandMark from './BrandMark.vue'
</script>

<template>
  <main class="auth-page">
    <v-sheet tag="section" class="auth-intro" color="transparent" aria-label="Apresentacao">
      <BrandMark />
      <div class="auth-intro-copy">
        <p class="eyebrow">Privacidade em primeiro lugar</p>
        <h1>Suas credenciais protegidas, organizadas e ao seu alcance.</h1>
        <p>Criptografia autenticada, sessões de curta duração e nenhum segredo armazenado no navegador.</p>
      </div>
      <div class="security-note">
        <v-avatar color="primary" size="40" aria-hidden="true"><v-icon color="on-primary" icon="mdi-shield-lock" /></v-avatar>
        <p><strong>Criptografia AES-256-GCM</strong><br />Cada conta possui uma chave de dados exclusiva.</p>
      </div>
    </v-sheet>
    <v-sheet tag="section" class="auth-panel" color="transparent">
      <v-card class="auth-card" color="transparent" flat>
        <v-card-text><slot /></v-card-text>
      </v-card>
    </v-sheet>
  </main>
</template>
