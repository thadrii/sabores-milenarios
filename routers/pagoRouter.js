const express = require('express')
const { z } = require('zod')
const pedidoController = require('../controllers/pedidoController')
const { optionalAuth, verifySesionCliente } = require('../middlewares/auth')
const { pagoLimiter } = require('../middlewares/rateLimit')
const { validate } = require('../middlewares/validate')

const router = express.Router()

const confirmarPagoSchema = z.object({
  pedidoId: z.string().uuid(),
  metodo: z.enum(['YAPE', 'PLIN', 'TARJETA', 'EFECTIVO', 'SIMULADO']).optional().default('SIMULADO'),
  idempotencyKey: z.string().min(6).max(120).optional(),
  sourceId: z.string().optional(),
  email: z.string().email().optional(),
  comprobante: z.object({
    tipo: z.enum(['BOLETA', 'FACTURA']).optional().default('BOLETA'),
    numeroDocumento: z.string().max(15).optional().default(''),
    nombreCliente: z.string().max(120).optional().default(''),
    direccionFiscal: z.string().max(180).optional().default('')
  }).optional()
})

// Permite sesión de cliente (QR) o staff autenticado
function requireClienteOStaff(req, res, next) {
  if (req.user) return next()
  return verifySesionCliente(req, res, next)
}

router.get('/estado', pedidoController.estadoProveedorPagos)
router.post('/confirmar', pagoLimiter, optionalAuth, requireClienteOStaff, validate(confirmarPagoSchema), pedidoController.confirmarPago)
router.post('/webhook/culqi', pedidoController.webhookCulqi)

module.exports = router
