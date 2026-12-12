const express = require('express')
const { z } = require('zod')
const promocionController = require('../controllers/promocionController')
const { verifyToken, requireAdmin } = require('../middlewares/auth')
const { validate } = require('../middlewares/validate')

const router = express.Router()

const promoSchema = z.object({
  codigo: z.string().trim().min(3).max(30),
  nombre: z.string().trim().min(3).max(100),
  descripcion: z.string().trim().min(3).max(250),
  tipo: z.enum(['PORCENTAJE', 'MONTO_FIJO']),
  valor: z.coerce.number().positive(),
  montoMinimo: z.coerce.number().min(0).optional().default(0),
  fechaInicio: z.string(),
  fechaFin: z.string(),
  acumulable: z.boolean().optional().default(false),
  activa: z.boolean().optional().default(true)
})

router.get('/vigentes', promocionController.listarVigentes)
router.get('/', verifyToken, requireAdmin, promocionController.listarTodas)
router.post('/', verifyToken, requireAdmin, validate(promoSchema), promocionController.crear)
router.patch('/:id', verifyToken, requireAdmin, validate(promoSchema.partial()), promocionController.actualizar)
router.delete('/:id', verifyToken, requireAdmin, promocionController.eliminar)

module.exports = router
