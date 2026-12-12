require('dotenv').config()

const isProduction = process.env.NODE_ENV === 'production'
const rawJwtSecret = process.env.JWT_SECRET

if (isProduction && (!rawJwtSecret || rawJwtSecret.length < 24 || rawJwtSecret.includes('cambia-este-secreto'))) {
  throw new Error('[SEGURIDAD] JWT_SECRET debe configurarse con un valor seguro en producción (mínimo 24 caracteres).')
}

if (isProduction && !process.env.DATABASE_URL) {
  throw new Error('[CONFIG] DATABASE_URL es obligatorio en producción.')
}

function parseKeyList(singleKey, multiKeys) {
  const list = []
  if (typeof multiKeys === 'string' && multiKeys.trim()) {
    for (const k of multiKeys.split(',')) {
      const trimmed = k.trim()
      if (trimmed) list.push(trimmed)
    }
  }
  if (typeof singleKey === 'string' && singleKey.trim() && !list.includes(singleKey.trim())) {
    list.push(singleKey.trim())
  }
  return list
}

module.exports = {
  port: Number(process.env.PORT) || 3000,
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction,
  timeZone: process.env.TZ || 'America/Lima',
  moneda: 'PEN',
  appUrl: process.env.APP_URL || 'http://localhost:3000',
  jwtSecret: rawJwtSecret || 'dev-sabores-milenarios-secret-local-only',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '12h',
  paymentProvider: (process.env.PAYMENT_PROVIDER || 'demo').toLowerCase(),
  culqi: {
    publicKey: process.env.CULQI_PUBLIC_KEY || '',
    secretKey: process.env.CULQI_SECRET_KEY || '',
    webhookSecret: process.env.CULQI_WEBHOOK_SECRET || ''
  },
  ia: {
    provider: (process.env.IA_PROVIDER || 'openai').toLowerCase(),
    timeoutMs: Number(process.env.IA_TIMEOUT_MS) || 20000,
    cooldownMs: Number(process.env.IA_COOLDOWN_MS) || 60000,
    openai: {
      keys: parseKeyList(process.env.OPENAI_API_KEY, process.env.OPENAI_API_KEYS),
      model: process.env.OPENAI_MODEL || 'gpt-4.1-mini'
    },
    groq: {
      keys: parseKeyList(process.env.GROQ_API_KEY, process.env.GROQ_API_KEYS),
      model: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile'
    },
    gemini: {
      keys: parseKeyList(process.env.GEMINI_API_KEY, process.env.GEMINI_API_KEYS),
      model: process.env.GEMINI_MODEL || 'gemini-2.5-flash'
    },
    openrouter: {
      keys: parseKeyList(process.env.OPENROUTER_API_KEY, process.env.OPENROUTER_API_KEYS),
      model: process.env.OPENROUTER_MODEL || 'openai/gpt-4o-mini'
    }
  }
}
