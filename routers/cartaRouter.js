const express = require('express')
const { z } = require('zod')
const cartaController = require('../controllers/cartaController')
const { verifyToken, requireAdmin } = require('../middlewares/auth')
const { validate } = require('../middlewares/validate')

const router = express.Router()

const crearCartaSchema = z.object({
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Formato de fecha YYYY-MM-DD'),
  titulo: z.string().trim().min(3).max(120),
  descripcion: z.string().trim().max(300).optional(),
  estado: z.enum(['BORRADOR', 'PUBLICADA']).optional().default('BORRADOR')
})

const estadoCartaSchema = z.object({
  estado: z.enum(['BORRADOR', 'PUBLICADA'])
})

const platoCartaSchema = z.object({
  platoId: z.string().uuid(),
  precioDia: z.coerce.number().positive(),
  cantidadDisponible: z.coerce.number().int().min(0).max(999),
  agotado: z.boolean().optional(),
  esPlatoDelDia: z.boolean().optional().default(false)
})

router.get('/hoy', cartaController.obtenerCartaHoy)
router.get('/', verifyToken, requireAdmin, cartaController.listarCartas)
router.post('/', verifyToken, requireAdmin, validate(crearCartaSchema), cartaController.crearCarta)
router.patch('/:id/estado', verifyToken, requireAdmin, validate(estadoCartaSchema), cartaController.cambiarEstado)
router.put('/:id/platos', verifyToken, requireAdmin, validate(platoCartaSchema), cartaController.upsertPlatoCarta)
router.delete('/:id/platos/:platoId', verifyToken, requireAdmin, cartaController.quitarPlatoCarta)

module.exports = router
