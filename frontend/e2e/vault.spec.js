import { expect, test } from '@playwright/test'

async function waitForMail(request, email, path) {
  const deadline = Date.now() + 20_000
  while (Date.now() < deadline) {
    const listResponse = await request.get('http://localhost:8025/api/v1/messages')
    if (listResponse.ok()) {
      const list = await listResponse.json()
      for (const item of list.messages ?? []) {
        if (!JSON.stringify(item.To).includes(email)) continue
        const detailResponse = await request.get(`http://localhost:8025/api/v1/message/${item.ID}`)
        const detail = await detailResponse.json()
        const match = JSON.stringify(detail).match(new RegExp(`http://localhost:8080/${path}\\?token=[^\\s"<>\\\\]+`))
        if (match) return match[0]
      }
    }
    await new Promise((resolve) => setTimeout(resolve, 500))
  }
  throw new Error(`E-mail para ${email} nao chegou ao Mailpit`)
}

test('cadastro, verificacao, cofre e reset que preserva credenciais', async ({ page, request }) => {
  const unique = Date.now()
  const email = `e2e-${unique}@example.test`
  const originalPassword = 'Senha-inicial-super-segura-2026!'
  const newPassword = 'Nova-senha-super-segura-2026!'
  const credentialPassword = 'Segredo-do-cofre-123!'
  const appOrigin = new URL(process.env.E2E_BASE_URL ?? 'http://localhost:8080').origin

  await page.context().grantPermissions(['clipboard-read', 'clipboard-write'], { origin: appOrigin })

  await page.goto('/cadastro')
  await page.getByLabel('E-mail').fill(email)
  await page.getByLabel('Senha (minimo de 12 caracteres)').fill(originalPassword)
  await page.getByLabel('Confirmar senha').fill(originalPassword)
  await page.getByRole('button', { name: 'Criar cofre seguro' }).click()
  await expect(page.getByText('Confira seu e-mail')).toBeVisible()

  await page.goto(await waitForMail(request, email, 'verify-email'))
  await expect(page.getByRole('heading', { name: 'Conta confirmada' })).toBeVisible()
  const loginLink = page.getByRole('link', { name: 'Ir para o login' })
  await expect(loginLink).toBeVisible()
  const buttonColors = await loginLink.evaluate((element) => {
    const style = getComputedStyle(element)
    return { color: style.color, background: style.backgroundColor }
  })
  expect(buttonColors.color).not.toBe(buttonColors.background)
  await loginLink.click()
  await page.getByLabel('E-mail').fill(email)
  const passwordField = page.getByLabel('Senha')
  await passwordField.focus()
  expect(await passwordField.evaluate((element) => getComputedStyle(element).outlineStyle)).toBe('none')
  await passwordField.fill(originalPassword)
  await page.getByRole('button', { name: 'Entrar no cofre' }).click()
  await expect(page.getByText(/notNull Violation/i)).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Meu cofre' })).toBeVisible()

  await page.getByRole('button', { name: 'Nova credencial' }).click()
  const credentialDialog = page.locator('.credential-dialog')
  const passwordMode = credentialDialog.locator('[aria-label="Modo da senha"]')
  await credentialDialog.getByLabel('Titulo').fill('Banco E2E')
  await credentialDialog.getByLabel('Usuario ou e-mail').fill('cliente-e2e')
  await credentialDialog.getByLabel('Senha', { exact: true }).fill(credentialPassword)

  await passwordMode.getByRole('button', { name: 'Gerar senha' }).click()
  const generatedPasswordField = credentialDialog.getByLabel('Senha gerada')
  await expect(generatedPasswordField).toHaveValue(credentialPassword)
  await expect(generatedPasswordField).not.toBeEditable()
  await credentialDialog.locator('.generator').getByRole('button', { name: 'Gerar senha' }).click()
  const generatedPassword = await generatedPasswordField.inputValue()
  expect(generatedPassword).not.toBe(credentialPassword)
  expect(generatedPassword.length).toBeGreaterThanOrEqual(12)

  await passwordMode.getByRole('button', { name: 'Informar senha' }).click()
  await expect(credentialDialog.getByLabel('Senha', { exact: true })).toHaveValue(generatedPassword)
  await credentialDialog.getByLabel('Senha', { exact: true }).fill(credentialPassword)

  await credentialDialog.getByLabel('Categoria').click()
  await page.getByRole('option', { name: 'Financeiro' }).click()
  await credentialDialog.getByLabel('Site ou URL').fill('https://example.test')
  await credentialDialog.getByLabel('Notas privadas').fill('Nota privada preservada')
  const createResponsePromise = page.waitForResponse(
    (response) => response.url().endsWith('/api/v1/credentials') && response.request().method() === 'POST',
  )
  await credentialDialog.getByRole('button', { name: 'Salvar no cofre' }).click()
  const created = await (await createResponsePromise).json()
  const credentialId = created.credential.id
  await expect(page.getByRole('heading', { name: 'Banco E2E' })).toBeVisible()
  await page.getByPlaceholder('Pesquisar por titulo, usuario, site ou tag').fill('Banco E2E')
  const credentialCard = page.locator('article.credential-card').filter({ hasText: 'Banco E2E' })

  const urlLink = credentialCard.getByRole('link', { name: 'https://example.test' })
  await expect(urlLink).toBeVisible()
  await expect(urlLink).toHaveAttribute('href', 'https://example.test')
  await expect(urlLink).toHaveAttribute('target', '_blank')
  await expect(urlLink).toHaveAttribute('rel', 'noopener noreferrer')

  await credentialCard.getByRole('button', { name: 'Copiar usuário' }).click()
  await expect(page.getByText(/Usuário copiado/)).toBeVisible()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('cliente-e2e')

  await credentialCard.getByRole('button', { name: 'Copiar senha' }).click()
  await expect(page.getByText(/Senha copiada sem revelá-la/)).toBeVisible()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(credentialPassword)
  await expect(credentialCard.getByText(credentialPassword)).toHaveCount(0)

  await credentialCard.getByRole('button', { name: 'Revelar senha' }).click()
  await expect(credentialCard.getByText(credentialPassword)).toBeVisible()
  await credentialCard.getByRole('button', { name: 'Ocultar senha' }).click()
  await expect(credentialCard.getByText(credentialPassword)).toHaveCount(0)

  await credentialCard.getByRole('button', { name: 'Ver notas' }).click()
  await expect(credentialCard.getByText('Nota privada preservada')).toBeVisible()
  await credentialCard.getByRole('button', { name: 'Ocultar notas' }).click()
  await expect(credentialCard.getByText('Nota privada preservada')).toHaveCount(0)

  await credentialCard.getByRole('button', { name: 'Editar credencial' }).click()
  const editDialog = page.locator('.credential-dialog')
  await editDialog.getByLabel('Notas privadas').fill('')
  const updateResponsePromise = page.waitForResponse(
    (response) => response.url().endsWith(`/api/v1/credentials/${credentialId}`) && response.request().method() === 'PUT',
  )
  await editDialog.getByRole('button', { name: 'Salvar no cofre' }).click()
  await updateResponsePromise
  await expect(credentialCard.getByRole('button', { name: 'Ver notas' })).toHaveCount(0)

  await credentialCard.getByRole('button', { name: 'Revelar senha' }).click()
  await expect(credentialCard.getByText(credentialPassword)).toBeVisible()
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true })
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await expect(credentialCard.getByText(credentialPassword)).toHaveCount(0)
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => false })
    document.dispatchEvent(new Event('visibilitychange'))
  })

  await page.getByRole('button', { name: 'Sair' }).click()

  await page.getByRole('link', { name: 'Esqueci minha senha' }).click()
  await page.getByLabel('E-mail').fill(email)
  await page.getByRole('button', { name: 'Enviar instrucoes' }).click()
  await page.goto(await waitForMail(request, email, 'reset-password'))
  await page.getByLabel('Nova senha').fill(newPassword)
  await page.getByLabel('Confirmar nova senha').fill(newPassword)
  await page.getByRole('button', { name: 'Alterar senha' }).click()
  await page.getByRole('link', { name: 'Entrar com a nova senha' }).click()
  await page.getByLabel('E-mail').fill(email)
  await page.getByLabel('Senha').fill(newPassword)
  await page.getByRole('button', { name: 'Entrar no cofre' }).click()
  await expect(page.getByRole('heading', { name: 'Banco E2E' })).toBeVisible()

  // A segunda conta recebe 404 para o ID pertencente a primeira conta.
  await page.getByRole('button', { name: 'Sair' }).click()
  const secondEmail = `e2e-other-${unique}@example.test`
  await page.goto('/cadastro')
  await page.getByLabel('E-mail').fill(secondEmail)
  await page.getByLabel('Senha (minimo de 12 caracteres)').fill(originalPassword)
  await page.getByLabel('Confirmar senha').fill(originalPassword)
  await page.getByRole('button', { name: 'Criar cofre seguro' }).click()
  await page.goto(await waitForMail(request, secondEmail, 'verify-email'))
  await expect(page.getByRole('heading', { name: 'Conta confirmada' })).toBeVisible()
  await page.getByRole('link', { name: 'Ir para o login' }).click()
  await page.getByLabel('E-mail').fill(secondEmail)
  await page.getByLabel('Senha').fill(originalPassword)
  await page.getByRole('button', { name: 'Entrar no cofre' }).click()
  const crossUserStatus = await page.evaluate(async (id) => {
    const response = await fetch(`/api/v1/credentials/${id}/reveal`, { credentials: 'include' })
    return response.status
  }, credentialId)
  expect(crossUserStatus).toBe(404)
})
