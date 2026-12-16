const sets = {
  uppercase: 'ABCDEFGHJKLMNPQRSTUVWXYZ',
  lowercase: 'abcdefghijkmnopqrstuvwxyz',
  numbers: '23456789',
  symbols: '!@#$%&*+-_=?:',
}

function randomIndex(max) {
  if (max <= 0 || max > 256) throw new Error('Conjunto de caracteres invalido')
  const limit = 256 - (256 % max)
  const byte = new Uint8Array(1)
  do crypto.getRandomValues(byte)
  while (byte[0] >= limit)
  return byte[0] % max
}

export function generatePassword(options) {
  const selected = Object.entries(sets)
    .filter(([name]) => options[name])
    .map(([, chars]) => chars)
  if (!selected.length) throw new Error('Selecione pelo menos um conjunto')
  const length = Math.max(selected.length, Math.min(128, options.length))
  const all = selected.join('')
  const result = selected.map((chars) => chars[randomIndex(chars.length)])
  while (result.length < length) result.push(all[randomIndex(all.length)])
  for (let index = result.length - 1; index > 0; index -= 1) {
    const target = randomIndex(index + 1)
    ;[result[index], result[target]] = [result[target], result[index]]
  }
  return result.join('')
}

export function passwordStrength(password) {
  if (!password) return { score: 0, label: 'Sem senha' }
  let variety = 0
  if (/[a-z]/.test(password)) variety += 26
  if (/[A-Z]/.test(password)) variety += 26
  if (/\d/.test(password)) variety += 10
  if (/[^A-Za-z0-9]/.test(password)) variety += 32
  const entropy = password.length * Math.log2(Math.max(1, variety))
  const penalty = /(.)\1{2,}|1234|qwerty|password|senha/i.test(password) ? 25 : 0
  const adjusted = entropy - penalty
  if (adjusted < 35) return { score: 1, label: 'Muito fraca' }
  if (adjusted < 55) return { score: 2, label: 'Fraca' }
  if (adjusted < 75) return { score: 3, label: 'Boa' }
  return { score: 4, label: 'Forte' }
}
