const crypto = require('crypto')
const prisma = require('../database/prisma')
const CarritoService = require('./carritoService')
const { getPaymentProvider } = require('./pagos')
const { getFechaLimaDate } = require('../utils/fecha')
const { round2 } = require('../utils/moneda')

const carritoService = new CarritoService()

const TRANSICIONES_PEDIDO = {
  PENDIENTE_PAGO: ['CONFIRMADO', 'CANCELADO'],
  CONFIRMADO: ['EN_PREPARACION', 'CANCELADO'],
  EN_PREPARACION: ['LISTO'],
  LISTO: ['ASIGNADO_A_MOZO'],
  ASIGNADO_A_MOZO: ['ENTREGADO'],
  ENTREGADO: [],
  CANCELADO: []
}

const ROLES_TRANSICION = {
  EN_PREPARACION: ['CHEF', 'ADMIN'],
  LISTO: ['CHEF', 'ADMIN'],
  ASIGNADO_A_MOZO: ['MOZO', 'ADMIN'],
  ENTREGADO: ['MOZO', 'ADMIN'],
  CANCELADO: ['ADMIN']
}

const INCLUDE_PEDIDO = {
  mesa: true,
  detalles: {
    include: { plato: true }
  },
  pagos: {
    orderBy: { creadoEn: 'desc' }
  },
  resena: true,
  promocion: true,
  mozo: {
    select: { id: true, nombre: true, email: true }
  }
}

class PedidoService {
  async listarPedidos({ estadoPedido, estadoPago, mesaCodigo, fecha } = {}) {
    const where = {}
    if (estadoPedido) where.estadoPedido = estadoPedido
    if (estadoPago) where.estadoPago = estadoPago
    if (mesaCodigo) {
      where.mesa = { codigo: mesaCodigo.trim().toUpperCase() }
    }
    if (fecha) {
      const inicio = getFechaLimaDate(fecha)
      const fin = new Date(inicio.getTime() + 24 * 60 * 60 * 1000)
      where.fechaCreacion = { gte: inicio, lt: fin }
    }

    return prisma.pedido.findMany({
      where,
      include: INCLUDE_PEDIDO,
      orderBy: { fechaCreacion: 'desc' }
    })
  }

  async obtenerPorId(id) {
    return prisma.pedido.findUnique({
      where: { id },
      include: INCLUDE_PEDIDO
    })
  }

  async listarCocina() {
    return prisma.pedido.findMany({
      where: {
        estadoPedido: { in: ['CONFIRMADO', 'EN_PREPARACION', 'LISTO'] }
      },
      include: INCLUDE_PEDIDO,
      orderBy: { fechaCreacion: 'asc' }
    })
  }

  async listarMozo() {
    return prisma.pedido.findMany({
      where: {
        estadoPedido: { in: ['CONFIRMADO', 'EN_PREPARACION', 'LISTO', 'ASIGNADO_A_MOZO', 'ENTREGADO'] }
      },
      include: INCLUDE_PEDIDO,
      orderBy: { fechaCreacion: 'desc' },
      take: 40
    })
  }

  async listarPedidosPorSesion(sesionClienteId) {
    return prisma.pedido.findMany({
      where: { sesionClienteId },
      include: INCLUDE_PEDIDO,
      orderBy: { fechaCreacion: 'desc' }
    })
  }

  async crearPedidoDesdeCarrito(sesionCliente, { codigoPromocion, observaciones = '' } = {}) {
    const carrito = await carritoService.obtenerCarrito(sesionCliente.id, codigoPromocion)
    if (!carrito.items || carrito.items.length === 0) {
      const err = new Error('Tu carrito está vacío')
      err.status = 400
      throw err
    }

    for (const item of carrito.items) {
      if (item.agotado || item.cantidad > item.stockDisponible) {
        const err = new Error(`Stock insuficiente para ${item.nombre} (disponible: ${item.stockDisponible})`)
        err.status = 409
        throw err
      }
    }

    const totalExistente = await prisma.pedido.count()
    const sufijo = crypto.randomBytes(2).toString('hex').toUpperCase()
    const codigo = `SM-${String(totalExistente + 1).padStart(4, '0')}-${sufijo}`

    const platosIds = carrito.items.map((i) => i.platoId)
    const platosInfo = await prisma.plato.findMany({
      where: { id: { in: platosIds } },
      select: { id: true, tiempoPrepMin: true }
    })
    const tiempoMap = new Map(platosInfo.map((p) => [p.id, p.tiempoPrepMin]))
    const tiempoEstimado = carrito.items.reduce(
      (max, it) => Math.max(max, tiempoMap.get(it.platoId) || 12),
      10
    )

    const pedido = await prisma.pedido.create({
      data: {
        codigo,
        mesaId: sesionCliente.mesaId,
        sesionClienteId: sesionCliente.id,
        promocionId: carrito.promocionAplicada?.id || null,
        estadoPedido: 'PENDIENTE_PAGO',
        estadoPago: 'PENDIENTE',
        subtotal: carrito.subtotal,
        descuento: carrito.descuento,
        total: carrito.total,
        tiempoEstimado,
        observaciones: observaciones ? String(observaciones).trim().slice(0, 250) : null,
        detalles: {
          create: carrito.items.map((it) => ({
            platoId: it.platoId,
            nombrePlato: it.nombre,
            cantidad: it.cantidad,
            precioUnitario: it.precioUnitario,
            subtotal: it.subtotal,
            observaciones: it.observaciones || null
          }))
        }
      },
      include: INCLUDE_PEDIDO
    })

    return pedido
  }

  async confirmarPago({ pedidoId, metodo = 'SIMULADO', idempotencyKey, sourceId, email, comprobante = null, sesionClienteId = null }) {
    const key = idempotencyKey && String(idempotencyKey).trim()
      ? String(idempotencyKey).trim()
      : `pay-${pedidoId}-${crypto.randomUUID()}`

    // Idempotencia: si esta clave ya fue procesada, devolver el resultado existente sin cobrar ni descontar stock de nuevo
    const pagoPrevio = await prisma.pago.findUnique({
      where: { idempotencyKey: key },
      include: { pedido: { include: INCLUDE_PEDIDO } }
    })
    if (pagoPrevio) {
      return {
        pedido: pagoPrevio.pedido,
        pago: pagoPrevio,
        idempotente: true,
        platosAgotados: []
      }
    }

    const pedido = await prisma.pedido.findUnique({
      where: { id: pedidoId },
      include: { detalles: true, mesa: true }
    })

    if (!pedido) {
      const err = new Error('Pedido no encontrado')
      err.status = 404
      throw err
    }

    if (sesionClienteId && pedido.sesionClienteId && pedido.sesionClienteId !== sesionClienteId) {
      const err = new Error('No tienes permiso para pagar este pedido')
      err.status = 403
      throw err
    }

    if (pedido.estadoPedido !== 'PENDIENTE_PAGO') {
      const err = new Error(`El pedido ya se encuentra en estado ${pedido.estadoPedido}`)
      err.status = 409
      throw err
    }

    const tipoComprobante = comprobante?.tipo === 'FACTURA' ? 'FACTURA' : 'BOLETA'
    const numDoc = String(comprobante?.numeroDocumento || '').trim()
    const nombreCliente = String(comprobante?.nombreCliente || '').trim()
    const direccionFiscal = String(comprobante?.direccionFiscal || '').trim()

    if (tipoComprobante === 'FACTURA') {
      if (!/^\d{11}$/.test(numDoc)) {
        const err = new Error('Para emitir Factura Electrónica debes ingresar un RUC válido de 11 dígitos.')
        err.status = 400
        throw err
      }
      if (!nombreCliente) {
        const err = new Error('Para emitir Factura Electrónica debes ingresar la Razón Social.')
        err.status = 400
        throw err
      }
    }

    const provider = getPaymentProvider()
    const resultadoPago = await provider.procesarPago({
      monto: Number(pedido.total),
      moneda: 'PEN',
      metodo,
      sourceId,
      email,
      pedidoCodigo: pedido.codigo
    })

    const fechaHoy = getFechaLimaDate()
    const platosAgotados = []

    const txResult = await prisma.$transaction(async (tx) => {
      // Re-verificar dentro de la transacción para concurrencia
      const pedidoTx = await tx.pedido.findUnique({
        where: { id: pedidoId },
        include: { detalles: true }
      })

      if (!pedidoTx || pedidoTx.estadoPedido !== 'PENDIENTE_PAGO') {
        const err = new Error('El pedido ya fue procesado anteriormente')
        err.status = 409
        throw err
      }

      const cartaHoy = await tx.cartaDelDia.findFirst({
        where: { fecha: fechaHoy, estado: 'PUBLICADA' }
      })

      if (!cartaHoy) {
        const err = new Error('No existe una carta publicada vigente para confirmar este pedido')
        err.status = 400
        throw err
      }

      // Descuento atómico de inventario por cada plato
      for (const det of pedidoTx.detalles) {
        const updatedCount = await tx.cartaPlato.updateMany({
          where: {
            cartaId: cartaHoy.id,
            platoId: det.platoId,
            agotado: false,
            cantidadDisponible: { gte: det.cantidad }
          },
          data: {
            cantidadDisponible: { decrement: det.cantidad },
            cantidadVendida: { increment: det.cantidad }
          }
        })

        if (updatedCount.count === 0) {
          const err = new Error(`Stock insuficiente para ${det.nombrePlato}. Otro cliente adquirió las últimas unidades.`)
          err.status = 409
          throw err
        }

        const cpActual = await tx.cartaPlato.findUnique({
          where: { cartaId_platoId: { cartaId: cartaHoy.id, platoId: det.platoId } }
        })

        if (cpActual && cpActual.cantidadDisponible <= 0) {
          await tx.cartaPlato.update({
            where: { id: cpActual.id },
            data: { agotado: true, cantidadDisponible: 0 }
          })
          platosAgotados.push({ platoId: det.platoId, nombre: det.nombrePlato })
        }
      }

      const ahora = new Date()
      const correlativo = String((await tx.pago.count()) + 1).padStart(6, '0')
      const serieNumero = `${tipoComprobante === 'FACTURA' ? 'F001' : 'B001'}-${correlativo}`
      const totalVenta = round2(Number(pedidoTx.total))
      const opGravada = round2(totalVenta / 1.18)
      const igv = round2(totalVenta - opGravada)

      const comprobanteElectronico = {
        tipo: tipoComprobante,
        serieNumero,
        emisor: {
          razonSocial: 'SABORES MILENARIOS S.A.C.',
          ruc: '20601234567',
          direccion: 'Av. Grau 450, Barranco, Lima - Perú'
        },
        cliente: {
          tipoDocumento: tipoComprobante === 'FACTURA' ? 'RUC' : (numDoc ? 'DNI' : 'SIN_DOC'),
          numeroDocumento: numDoc || '-',
          nombre: nombreCliente || 'Cliente Varios',
          direccionFiscal: direccionFiscal || 'Lima, Perú'
        },
        opGravada,
        igv,
        total: totalVenta,
        moneda: 'PEN',
        fechaEmision: ahora.toISOString(),
        metodoPago: resultadoPago.metodo
      }

      const pago = await tx.pago.create({
        data: {
          pedidoId: pedidoTx.id,
          proveedor: resultadoPago.proveedor,
          metodo: resultadoPago.metodo,
          estado: resultadoPago.estado,
          monto: totalVenta,
          moneda: 'PEN',
          referenciaExterna: resultadoPago.referenciaExterna,
          comprobante: serieNumero,
          idempotencyKey: key,
          esSimulado: resultadoPago.esSimulado,
          metadatosNoSensibles: {
            ...(resultadoPago.metadatosNoSensibles || {}),
            comprobanteElectronico
          },
          confirmadoEn: ahora
        }
      })

      const pedidoConfirmado = await tx.pedido.update({
        where: { id: pedidoTx.id },
        data: {
          estadoPedido: 'CONFIRMADO',
          estadoPago: resultadoPago.estado,
          confirmadoEn: ahora
        },
        include: INCLUDE_PEDIDO
      })

      await tx.mesa.update({
        where: { id: pedidoTx.mesaId },
        data: { estado: 'OCUPADA', llamandoMozo: false, motivoLlamado: null }
      })

      if (pedidoTx.sesionClienteId) {
        await tx.carritoItem.deleteMany({
          where: { sesionClienteId: pedidoTx.sesionClienteId }
        })
      }

      await tx.notificacion.create({
        data: {
          rolDestino: 'CHEF',
          mesaCodigo: pedidoConfirmado.mesa.codigo,
          pedidoId: pedidoConfirmado.id,
          tipo: 'PEDIDO_NUEVO',
          titulo: `Nuevo pedido ${pedidoConfirmado.codigo}`,
          mensaje: `${pedidoConfirmado.mesa.codigo} — ${pedidoConfirmado.detalles.length} plato(s)`
        }
      })

      return { pedido: pedidoConfirmado, pago }
    }, { maxWait: 10000, timeout: 20000 })

    return {
      pedido: txResult.pedido,
      pago: txResult.pago,
      idempotente: false,
      platosAgotados
    }
  }

  async actualizarEstado(pedidoId, nuevoEstado, usuario) {
    const pedido = await prisma.pedido.findUnique({
      where: { id: pedidoId },
      include: { detalles: true, mesa: true }
    })

    if (!pedido) {
      const err = new Error('Pedido no encontrado')
      err.status = 404
      throw err
    }

    const permitidos = TRANSICIONES_PEDIDO[pedido.estadoPedido] || []
    if (!permitidos.includes(nuevoEstado)) {
      const err = new Error(`Transición no permitida: ${pedido.estadoPedido} → ${nuevoEstado}`)
      err.status = 400
      throw err
    }

    const rolesPermitidos = ROLES_TRANSICION[nuevoEstado] || []
    if (!usuario || !rolesPermitidos.includes(usuario.rol)) {
      const err = new Error(`El rol ${usuario?.rol || 'desconocido'} no tiene permiso para pasar a ${nuevoEstado}`)
      err.status = 403
      throw err
    }

    const ahora = new Date()
    const data = { estadoPedido: nuevoEstado }
    if (nuevoEstado === 'EN_PREPARACION') data.iniciadoEn = ahora
    if (nuevoEstado === 'LISTO') data.listoEn = ahora
    if (nuevoEstado === 'ASIGNADO_A_MOZO') {
      data.asignadoEn = ahora
      data.mozoId = usuario.id
    }
    if (nuevoEstado === 'ENTREGADO') data.entregadoEn = ahora
    if (nuevoEstado === 'CANCELADO') data.canceladoEn = ahora

    const actualizado = await prisma.$transaction(async (tx) => {
      const updated = await tx.pedido.update({
        where: { id: pedidoId },
        data,
        include: INCLUDE_PEDIDO
      })

      // Si se cancela un pedido ya confirmado, restituir inventario de hoy
      if (nuevoEstado === 'CANCELADO' && pedido.estadoPedido === 'CONFIRMADO') {
        const fechaHoy = getFechaLimaDate()
        const cartaHoy = await tx.cartaDelDia.findFirst({
          where: { fecha: fechaHoy, estado: 'PUBLICADA' }
        })
        if (cartaHoy) {
          for (const det of pedido.detalles) {
            await tx.cartaPlato.updateMany({
              where: { cartaId: cartaHoy.id, platoId: det.platoId },
              data: {
                cantidadDisponible: { increment: det.cantidad },
                cantidadVendida: { decrement: det.cantidad },
                agotado: false
              }
            })
          }
        }
      }

      if (nuevoEstado === 'LISTO') {
        await tx.notificacion.create({
          data: {
            rolDestino: 'MOZO',
            mesaCodigo: updated.mesa.codigo,
            pedidoId: updated.id,
            tipo: 'PEDIDO_LISTO',
            titulo: `Pedido listo ${updated.codigo}`,
            mensaje: `Recoger pedido para ${updated.mesa.codigo}`
          }
        })
      }

      if (nuevoEstado === 'ENTREGADO' || nuevoEstado === 'CANCELADO') {
        const otrosActivos = await tx.pedido.count({
          where: {
            mesaId: updated.mesaId,
            id: { not: updated.id },
            estadoPedido: { in: ['CONFIRMADO', 'EN_PREPARACION', 'LISTO', 'ASIGNADO_A_MOZO'] }
          }
        })
        if (otrosActivos === 0) {
          await tx.mesa.update({
            where: { id: updated.mesaId },
            data: { estado: 'LIBRE', llamandoMozo: false, motivoLlamado: null }
          })
        }
      }

      return updated
    })

    return actualizado
  }
}

module.exports = {
  PedidoService,
  TRANSICIONES_PEDIDO,
  ROLES_TRANSICION
}
