import { describe, expect, it } from '@jest/globals'
import { CREDENTIAL_CATEGORIES, normalizeCredentialCategory, snapshotCredential } from '../src/services/credential'

describe('snapshot da credencial', () => {
  it('converte um Proxy reativo em objeto simples e independente', () => {
    const original = {
      title: 'Banco',
      username: 'usuario',
      password: 'segredo',
      url: 'https://example.test',
      notes: 'privado',
      tags: ['financeiro'],
      favorite: true,
      category: 'Pessoal',
    }
    const reactiveProxy = new Proxy(original, {})
    const snapshot = snapshotCredential(reactiveProxy)

    expect(snapshot).toEqual(original)
    expect(snapshot).not.toBe(reactiveProxy)
    expect(snapshot.tags).not.toBe(original.tags)
  })

  it('oferece somente as categorias fixas do formulario', () => {
    expect(CREDENTIAL_CATEGORIES).toEqual([
      'Geral', 'Pessoal', 'Trabalho', 'Financeiro', 'E-mail',
      'Redes sociais', 'Compras', 'Estudos', 'Entretenimento', 'Outros',
    ])
  })

  it('preserva categorias conhecidas e converte categorias antigas para Outros', () => {
    expect(normalizeCredentialCategory('Financeiro')).toBe('Financeiro')
    expect(normalizeCredentialCategory('Categoria antiga')).toBe('Outros')
    expect(normalizeCredentialCategory('')).toBe('Outros')
  })
})
