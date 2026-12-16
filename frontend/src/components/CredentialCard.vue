<script setup>
defineProps({
  item: { type: Object, required: true },
  detail: { type: Object, default: undefined },
  passwordVisible: { type: Boolean, required: true },
  notesVisible: { type: Boolean, required: true },
})

defineEmits(['toggle-password', 'toggle-notes', 'copy-username', 'copy-password', 'edit', 'remove'])
</script>

<template>
  <v-card tag="article" class="credential-card" variant="outlined">
    <div class="credential-top">
      <v-avatar class="site-avatar" color="surface-bright" aria-hidden="true">{{ item.title.slice(0, 1).toUpperCase() }}</v-avatar>
      <div class="credential-title">
        <div><h3>{{ item.title }}</h3><v-icon v-if="item.favorite" class="favorite" icon="mdi-star" size="small" aria-label="Favorito" /></div>
        <p>{{ item.category || 'Geral' }}</p>
      </div>
      <v-btn icon="mdi-pencil" size="small" variant="text" type="button" aria-label="Editar credencial" @click="$emit('edit', item.id)" />
    </div>

    <div v-if="item.url" class="credential-url">
      <v-icon icon="mdi-link-variant" size="small" aria-hidden="true" />
      <a :href="item.url" target="_blank" rel="noopener noreferrer" :title="item.url">{{ item.url }}</a>
      <v-icon icon="mdi-open-in-new" size="x-small" aria-hidden="true" />
    </div>

    <dl class="credential-summary">
      <div class="credential-data-row">
        <div class="credential-data-value">
          <dt>Usuário</dt>
          <dd>{{ item.username || 'Não informado' }}</dd>
        </div>
        <v-btn
          v-if="item.username"
          icon="mdi-content-copy"
          size="small"
          variant="text"
          type="button"
          aria-label="Copiar usuário"
          title="Copiar usuário"
          @click="$emit('copy-username', item.username)"
        />
      </div>

      <div class="credential-data-row">
        <div class="credential-data-value">
          <dt>Senha</dt>
          <dd :class="{ masked: !passwordVisible, 'revealed-password': passwordVisible }">
            {{ passwordVisible && detail ? detail.password : '••••••••••••' }}
          </dd>
        </div>
        <div class="credential-inline-actions">
          <v-btn
            :icon="passwordVisible ? 'mdi-eye-off' : 'mdi-eye'"
            size="small"
            variant="text"
            type="button"
            :aria-label="passwordVisible ? 'Ocultar senha' : 'Revelar senha'"
            :title="passwordVisible ? 'Ocultar senha' : 'Revelar senha'"
            @click="$emit('toggle-password', item.id)"
          />
          <v-btn
            icon="mdi-content-copy"
            size="small"
            variant="text"
            type="button"
            aria-label="Copiar senha"
            title="Copiar senha"
            @click="$emit('copy-password', item.id)"
          />
        </div>
      </div>
    </dl>

    <div v-if="notesVisible && detail" class="credential-notes">
      <strong>Notas privadas</strong>
      <p>{{ detail.notes || 'Nenhuma nota cadastrada.' }}</p>
    </div>

    <div class="tag-row"><v-chip v-for="tag in item.tags" :key="tag" size="small" variant="tonal">{{ tag }}</v-chip></div>
    <div class="card-actions">
      <v-btn
        v-if="item.hasNotes"
        size="small"
        variant="text"
        :prepend-icon="notesVisible ? 'mdi-note-off-outline' : 'mdi-note-text-outline'"
        type="button"
        @click="$emit('toggle-notes', item.id)"
      >{{ notesVisible ? 'Ocultar notas' : 'Ver notas' }}</v-btn>
      <v-btn class="delete-action" color="error" size="small" variant="text" prepend-icon="mdi-delete-outline" type="button" @click="$emit('remove', item.id)">Excluir</v-btn>
    </div>
  </v-card>
</template>
