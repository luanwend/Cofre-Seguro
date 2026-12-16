export async function copyTemporarily(value, seconds = 30) {
  await navigator.clipboard.writeText(value)
  window.setTimeout(async () => {
    try {
      const current = await navigator.clipboard.readText()
      if (current === value) await navigator.clipboard.writeText('')
    } catch {
      // Se a leitura for negada, o clipboard atual nunca e sobrescrito.
    }
  }, seconds * 1000)
}
