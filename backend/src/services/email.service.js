import nodemailer from 'nodemailer'
import { config } from '../config.js'

const transporter = nodemailer.createTransport({
  host: config.SMTP_HOST,
  port: config.SMTP_PORT,
  secure: config.SMTP_SECURE,
  ...(config.SMTP_USER ? { auth: { user: config.SMTP_USER, pass: config.SMTP_PASSWORD ?? '' } } : {}),
})

export async function sendVerification(email, token) {
  const url = `${config.APP_ORIGIN}/verify-email?token=${encodeURIComponent(token)}`
  await transporter.sendMail({
    from: config.MAIL_FROM,
    to: email,
    subject: 'Confirme seu e-mail - Cofre Seguro',
    text: `Confirme sua conta acessando este link (valido por 24 horas): ${url}`,
    html: `<p>Confirme sua conta no Cofre Seguro.</p><p><a href="${url}">Confirmar e-mail</a></p><p>Este link expira em 24 horas.</p>`,
  })
}

export async function sendPasswordReset(email, token) {
  const url = `${config.APP_ORIGIN}/reset-password?token=${encodeURIComponent(token)}`
  await transporter.sendMail({
    from: config.MAIL_FROM,
    to: email,
    subject: 'Redefina sua senha - Cofre Seguro',
    text: `Redefina sua senha acessando este link (valido por 30 minutos): ${url}`,
    html: `<p>Foi solicitada uma redefinicao de senha.</p><p><a href="${url}">Redefinir senha</a></p><p>Este link expira em 30 minutos. Ignore se voce nao fez a solicitacao.</p>`,
  })
}
