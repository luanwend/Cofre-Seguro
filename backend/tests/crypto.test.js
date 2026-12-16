import { describe, expect, it } from '@jest/globals'
import {
  decryptCredential,
  encryptCredential,
  generateDataKey,
  rewrapDataKey,
  unwrapDataKey,
  wrapDataKey,
} from '../src/services/crypto.service.js'

describe('criptografia por envelope', () => {
  it('cifra, autentica o AAD e nao expoe o payload', () => {
    const master = generateDataKey()
    const keyring = { activeKeyId: 'k1', keys: new Map([['k1', master]]) }
    const dataKey = generateDataKey()
    const wrapped = wrapDataKey('user-1', dataKey, keyring)
    const recovered = unwrapDataKey('user-1', wrapped, keyring.keys)
    const payload = { title: 'Banco', username: 'luan', password: 'segredo' }
    const encrypted = encryptCredential('user-1', 'credential-1', recovered, payload)

    expect(encrypted.ciphertext.toString('utf8')).not.toContain('segredo')
    expect(decryptCredential('user-1', 'credential-1', recovered, encrypted)).toEqual(payload)
    expect(() => decryptCredential('user-2', 'credential-1', recovered, encrypted)).toThrow()
  })

  it('reempacota a DEK sem alterar seu valor', () => {
    const first = generateDataKey()
    const second = generateDataKey()
    const dataKey = generateDataKey()
    const oldKeyring = { activeKeyId: 'k1', keys: new Map([['k1', first], ['k2', second]]) }
    const newKeyring = { activeKeyId: 'k2', keys: oldKeyring.keys }
    const wrapped = { userId: 'user-1', ...wrapDataKey('user-1', dataKey, oldKeyring) }
    const rewrapped = rewrapDataKey('user-1', wrapped, newKeyring)
    expect(rewrapped.keyId).toBe('k2')
    expect(unwrapDataKey('user-1', rewrapped, newKeyring.keys)).toEqual(dataKey)
  })
})
