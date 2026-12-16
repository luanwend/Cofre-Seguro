import { afterEach, describe, expect, it, jest } from '@jest/globals'
import { copyTemporarily } from '../src/services/clipboard'

describe('clipboard temporario', () => {
  afterEach(() => { jest.useRealTimers() })

  it('limpa apenas se o valor copiado ainda estiver no clipboard', async () => {
    jest.useFakeTimers()
    let clipboard = ''
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: jest.fn(async (value) => { clipboard = value }),
        readText: jest.fn(async () => clipboard),
      },
    })
    await copyTemporarily('segredo', 1)
    await jest.advanceTimersByTimeAsync(1000)
    expect(clipboard).toBe('')
  })

  it('preserva um valor novo colocado pelo usuario', async () => {
    jest.useFakeTimers()
    let clipboard = ''
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: jest.fn(async (value) => { clipboard = value }),
        readText: jest.fn(async () => clipboard),
      },
    })
    await copyTemporarily('segredo', 1)
    clipboard = 'outro valor'
    await jest.advanceTimersByTimeAsync(1000)
    expect(clipboard).toBe('outro valor')
  })
})
