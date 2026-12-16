import { Router } from 'express'
import { z } from 'zod'
import { requireCsrf, requireSession } from '../middleware/auth.js'
import { invalidBody } from '../middleware/errors.js'
import { createCredential, deleteCredential, listCredentials, revealCredential, updateCredential } from '../services/credential.service.js'

const router = Router()
const credentialSchema = z.object({
  title: z.string().trim().min(1).max(120),
  username: z.string().trim().max(320).default(''),
  password: z.string().max(4096),
  url: z.string().trim().max(2048).refine((value) => {
    if (!value) return true
    try { return ['http:', 'https:'].includes(new URL(value).protocol) } catch { return false }
  }, 'Informe uma URL HTTP ou HTTPS valida').default(''),
  notes: z.string().max(10_000).default(''),
  tags: z.array(z.string().trim().min(1).max(40)).max(20).default([]),
  favorite: z.boolean().default(false),
  category: z.string().trim().max(60).default('Geral'),
}).strict()
const idSchema = z.object({ id: z.string().uuid() })

router.use(requireSession)

router.get('/', async (req, res) => {
  res.set('Cache-Control', 'no-store').json({ credentials: await listCredentials(req.auth.userId) })
})

router.post('/', requireCsrf, async (req, res) => {
  const parsed = credentialSchema.safeParse(req.body)
  if (!parsed.success) return invalidBody(res, parsed.error.issues)
  res.status(201).json({ credential: await createCredential(req.auth.userId, parsed.data) })
})

router.get('/:id/reveal', async (req, res) => {
  const params = idSchema.safeParse(req.params)
  if (!params.success) return res.status(404).json({ message: 'Credencial nao encontrada' })
  res.set('Cache-Control', 'no-store').json({ credential: await revealCredential(req.auth.userId, params.data.id) })
})

router.put('/:id', requireCsrf, async (req, res) => {
  const params = idSchema.safeParse(req.params)
  const parsed = credentialSchema.safeParse(req.body)
  if (!params.success) return res.status(404).json({ message: 'Credencial nao encontrada' })
  if (!parsed.success) return invalidBody(res, parsed.error.issues)
  res.json({ credential: await updateCredential(req.auth.userId, params.data.id, parsed.data) })
})

router.delete('/:id', requireCsrf, async (req, res) => {
  const params = idSchema.safeParse(req.params)
  if (!params.success) return res.status(404).json({ message: 'Credencial nao encontrada' })
  await deleteCredential(req.auth.userId, params.data.id)
  res.status(204).end()
})

export default router
