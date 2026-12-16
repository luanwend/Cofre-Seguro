import { afterEach, describe, expect, it, jest } from '@jest/globals'
import { generatePassword, passwordStrength } from '../src/services/password'

afterEach(() => { jest.restoreAllMocks() })

describe('gerador de senhas', () => {
  it('usa crypto.getRandomValues e inclui todos os conjuntos selecionados', () => {
    const spy = jest.spyOn(crypto, 'getRandomValues')
    const password = generatePassword({
      length: 32, uppercase: true, lowercase: true, numbers: true, symbols: true,
    })
    expect(password).toHaveLength(32)
    expect(password).toMatch(/[A-Z]/)
    expect(password).toMatch(/[a-z]/)
    expect(password).toMatch(/\d/)
    expect(password).toMatch(/[^A-Za-z0-9]/)
    expect(spy).toHaveBeenCalled()
  })

  it('classifica uma senha longa e variada como forte', () => {
    expect(passwordStrength('Uma-senha-longa-e-unica-2026!').score).toBe(4)
  })
})
