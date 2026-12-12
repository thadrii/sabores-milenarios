const express = require('express')
const { z } = require('zod')
const pedidoController = require('../controllers/pedidoController')
const { verifyToken, verifySesionCliente, requireRoles } = require('../middlewares/auth')
const { validate } = require('../middlewares/validate')

const router = express.Router()

const crearPedidoSchema = z.object({
  codigoPromocion: z.string().trim().max(40).optional().nullable(),
  observaciones: z.string().max(250).optional().default('')
})

const estadoPedidoSchema = z.object({
  estadoPedido: z.enum(['EN_PREPARACION', 'LISTO', 'ASIGNADO_A_MOZO', 'ENTREGADO', 'CANCELADO'])
})

router.get('/mis-pedidos', verifySesionCliente, pedidoController.listarMisPedidos)
router.post('/', verifySesionCliente, validate(crearPedidoSchema), pedidoController.crearPedido)

router.get('/cocina', verifyToken, requireRoles('CHEF', 'ADMIN'), pedidoController.listarCocina)
router.get('/mozo', verifyToken, requireRoles('MOZO', 'ADMIN'), pedidoController.listarMozo)
router.get('/', verifyToken, requireRoles('ADMIN'), pedidoController.listarPedidos)

router.patch('/:id/estado', verifyToken, requireRoles('CHEF', 'MOZO', 'ADMIN'), validate(estadoPedidoSchema), pedidoController.actualizarEstado)

module.exports = router
