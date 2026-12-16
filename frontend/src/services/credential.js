export const CREDENTIAL_CATEGORIES = [
  'Geral',
  'Pessoal',
  'Trabalho',
  'Financeiro',
  'E-mail',
  'Redes sociais',
  'Compras',
  'Estudos',
  'Entretenimento',
  'Outros',
]

export function normalizeCredentialCategory(value) {
  return CREDENTIAL_CATEGORIES.includes(value) ? value : 'Outros'
}

/** Cria um objeto simples, sem os Proxies reativos usados internamente pelo Vue. */
export function snapshotCredential(value) {
  return {
    title: value.title,
    username: value.username,
    password: value.password,
    url: value.url,
    notes: value.notes,
    tags: [...value.tags],
    favorite: value.favorite,
    category: value.category,
  }
}
