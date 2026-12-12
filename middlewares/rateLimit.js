const rateLimit = require('express-rate-limit')

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Demasiados intentos de autenticación. Intenta en unos minutos.' }
})

const iaLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Has enviado muchas consultas al asistente. Espera unos segundos.' }
})

const pagoLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Límite de intentos de pago alcanzado temporalmente.' }
})

module.exports = {
  authLimiter,
  iaLimiter,
  pagoLimiter
}
