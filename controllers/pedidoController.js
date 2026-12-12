const { PedidoService } = require('../services/pedidoService')
const { getPaymentStatusInfo } = require('../services/pagos')
const CulqiPaymentProvider = require('../services/pagos/culqiProvider')

const pedidoService = new PedidoService()

exports.listarPedidos = async (req, res) => {
  try {
    const pedidos = await pedidoService.listarPedidos(req.query)
    res.status(200).json(pedidos)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

exports.listarCocina = async (_req, res) => {
  try {
    const pedidos = await pedidoService.listarCocina()
    res.status(200).json(pedidos)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

exports.listarMozo = async (_req, res) => {
  try {
    const pedidos = await pedidoService.listarMozo()
    res.status(200).json(pedidos)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

exports.listarMisPedidos = async (req, res) => {
  try {
    const pedidos = await pedidoService.listarPedidosPorSesion(req.sesionCliente.id)
    res.status(200).json(pedidos)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

exports.crearPedido = async (req, res) => {
  try {
    const pedido = await pedidoService.crearPedidoDesdeCarrito(req.sesionCliente, req.body)
    res.status(201).json({
      message: 'Pedido creado. Confirma el pago para enviarlo a cocina.',
      pedido,
      pagoInfo: getPaymentStatusInfo()
    })
  } catch (err) {
    res.status(err.status || 400).json({ message: err.message })
  }
}

exports.confirmarPago = async (req, res) => {
  try {
    const { pedidoId, metodo, idempotencyKey, sourceId, email } = req.body
    const sesionClienteId = req.sesionCliente ? req.sesionCliente.id : null

    const { pedido, pago, idempotente, platosAgotados } = await pedidoService.confirmarPago({
      pedidoId,
      metodo,
      idempotencyKey,
      sourceId,
      email,
      sesionClienteId
    })

    const io = req.app.get('io')
    if (io && !idempotente) {
      io.to('role:CHEF').to('role:MOZO').to('role:ADMIN').emit('pedidoNuevo', { pedido })
      io.to('role:MOZO').to('role:ADMIN').emit('mesaActualizada', pedido.mesa)
      if (pedido.sesionClienteId) {
        io.to(`sesion:${pedido.sesionClienteId}`).emit('pedidoActualizado', pedido)
        io.to(`sesion:${pedido.sesionClienteId}`).emit('carritoActualizado', { items: [], cantidadTotal: 0, subtotal: 0, descuento: 0, total: 0 })
      }
      io.to(`mesa:${pedido.mesa.codigo}`).emit('pedidoActualizado', pedido)
      io.to('public:carta').emit('cartaActualizada', { platosAgotados })
    }

    res.status(200).json({
      message: pago.esSimulado
        ? 'Pago SIMULADO confirmado (modo demostración). Tu pedido pasó a cocina.'
        : 'Pago confirmado correctamente. Tu pedido pasó a cocina.',
      pedido,
      pago,
      idempotente,
      platosAgotados
    })
  } catch (err) {
    res.status(err.status || 400).json({ message: err.message })
  }
}

exports.actualizarEstado = async (req, res) => {
  try {
    const { estadoPedido } = req.body
    const pedido = await pedidoService.actualizarEstado(req.params.id, estadoPedido, req.user)

    const io = req.app.get('io')
    if (io) {
      io.to('role:CHEF').to('role:MOZO').to('role:ADMIN').emit('pedidoActualizado', pedido)
      io.to(`mesa:${pedido.mesa.codigo}`).emit('pedidoActualizado', pedido)
      if (pedido.sesionClienteId) {
        io.to(`sesion:${pedido.sesionClienteId}`).emit('pedidoActualizado', pedido)
      }
      if (pedido.estadoPedido === 'LISTO') {
        io.to('role:MOZO').to('role:ADMIN').emit('pedidoListo', {
          pedido,
          mensaje: `${pedido.mesa.codigo} tiene pedido listo (${pedido.codigo})`
        })
      }
      io.to('role:MOZO').to('role:ADMIN').emit('mesaActualizada', pedido.mesa)
    }

    res.status(200).json({
      message: `Pedido actualizado a ${pedido.estadoPedido}`,
      pedido
    })
  } catch (err) {
    res.status(err.status || 400).json({ message: err.message })
  }
}

exports.estadoProveedorPagos = async (_req, res) => {
  res.status(200).json(getPaymentStatusInfo())
}

exports.webhookCulqi = async (req, res) => {
  try {
    const culqi = new CulqiPaymentProvider()
    const firma = req.headers['x-culqi-signature']
    if (culqi.isConfigured() && !culqi.verificarWebhookFirma(JSON.stringify(req.body), firma)) {
      return res.status(401).json({ message: 'Firma de webhook inválida' })
    }
    res.status(200).json({ received: true })
  } catch (err) {
    res.status(400).json({ message: err.message })
  }
}
