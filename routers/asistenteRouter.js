const express = require('express')
const { z } = require('zod')
const asistenteController = require('../controllers/asistenteController')
const { optionalAuth } = require('../middlewares/auth')
const { iaLimiter } = require('../middlewares/rateLimit')
const { validate } = require('../middlewares/validate')
const prisma = require('../database/prisma')

const router = express.Router()

const mensajeSchema = z.object({
  mensaje: z.string().trim().min(1, 'Escribe una consulta').max(600),
  historial: z.array(z.object({
    emisor: z.string(),
    contenido: z.string()
  })).optional()
})

async function attachOptionalSesion(req, _res, next) {
  const token = req.headers['x-sesion-token']
  if (token && typeof token === 'string') {
    try {
      const sesion = await prisma.sesionCliente.findUnique({
        where: { tokenSesion: token.trim() },
        include: { mesa: true }
      })
      if (sesion && sesion.activa && sesion.expiraEn > new Date()) {
        req.sesionCliente = sesion
      }
    } catch (_e) {
      // Silencioso
    }
  }
  next()
}

router.get('/estado', asistenteController.estadoIA)
router.post('/conversar', iaLimiter, optionalAuth, attachOptionalSesion, validate(mensajeSchema), asistenteController.conversar)

module.exports = router
