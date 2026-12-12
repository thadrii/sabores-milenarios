const express = require('express')
const { z } = require('zod')
const resenaController = require('../controllers/resenaController')
const { verifySesionCliente } = require('../middlewares/auth')
const { validate } = require('../middlewares/validate')

const router = express.Router()

const resenaSchema = z.object({
  pedidoId: z.string().uuid(),
  calificacionGeneral: z.coerce.number().int().min(1).max(5),
  calificacionPlatos: z.coerce.number().int().min(1).max(5),
  calificacionServicio: z.coerce.number().int().min(1).max(5),
  comentario: z.string().max(400).optional()
})

router.get('/', resenaController.listarResenas)
router.post('/', verifySesionCliente, validate(resenaSchema), resenaController.crearResena)

module.exports = router
