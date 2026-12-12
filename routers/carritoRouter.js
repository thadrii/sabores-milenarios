const express = require('express')
const { z } = require('zod')
const carritoController = require('../controllers/carritoController')
const { verifySesionCliente } = require('../middlewares/auth')
const { validate } = require('../middlewares/validate')

const router = express.Router()

const agregarSchema = z.object({
  platoId: z.string().uuid(),
  cantidad: z.coerce.number().int().positive().max(20).optional().default(1),
  observaciones: z.string().max(150).optional().default('')
})

const actualizarSchema = z.object({
  cantidad: z.coerce.number().int().min(0).max(20).optional(),
  observaciones: z.string().max(150).optional()
})

router.use(verifySesionCliente)
router.get('/', carritoController.obtenerCarrito)
router.post('/items', validate(agregarSchema), carritoController.agregarItem)
router.patch('/items/:itemId', validate(actualizarSchema), carritoController.actualizarItem)
router.delete('/items/:itemId', carritoController.eliminarItem)

module.exports = router
