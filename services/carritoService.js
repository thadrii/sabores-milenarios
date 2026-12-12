const prisma = require('../database/prisma')
const { getFechaLimaDate } = require('../utils/fecha')
const { round2 } = require('../utils/moneda')

class CarritoService {
  async obtenerCartaPlatoDisponibleHoy(platoId) {
    const fechaHoy = getFechaLimaDate()
    const carta = await prisma.cartaDelDia.findFirst({
      where: { fecha: fechaHoy, estado: 'PUBLICADA' }
    })
    if (!carta) {
      const err = new Error('No hay una carta publicada para hoy')
      err.status = 400
      throw err
    }

    const itemCarta = await prisma.cartaPlato.findUnique({
      where: {
        cartaId_platoId: { cartaId: carta.id, platoId }
      },
      include: { plato: true }
    })

    if (!itemCarta || !itemCarta.plato.activo) {
      const err = new Error('El plato no está disponible en la carta de hoy')
      err.status = 404
      throw err
    }

    return itemCarta
  }

  async calcularDescuentoPromocion(codigoPromocion, subtotal) {
    if (!codigoPromocion || typeof codigoPromocion !== 'string') {
      return { promocion: null, descuento: 0, errorPromocion: null }
    }
    const codigo = codigoPromocion.trim().toUpperCase()
    if (!codigo) return { promocion: null, descuento: 0, errorPromocion: null }

    const promo = await prisma.promocion.findUnique({ where: { codigo } })
    const ahora = new Date()

    if (!promo || !promo.activa || promo.fechaInicio > ahora || promo.fechaFin < ahora) {
      return { promocion: null, descuento: 0, errorPromocion: 'Promoción no válida o vencida' }
    }

    const minimo = Number(promo.montoMinimo)
    if (subtotal < minimo) {
      return {
        promocion: null,
        descuento: 0,
        errorPromocion: `Esta promoción requiere un consumo mínimo de S/ ${minimo.toFixed(2)}`
      }
    }

    let descuento = 0
    if (promo.tipo === 'PORCENTAJE') {
      descuento = round2((subtotal * Number(promo.valor)) / 100)
    } else {
      descuento = round2(Math.min(subtotal, Number(promo.valor)))
    }

    return { promocion: promo, descuento, errorPromocion: null }
  }

  async obtenerCarrito(sesionClienteId, codigoPromocion = null) {
    const fechaHoy = getFechaLimaDate()
    const cartaHoy = await prisma.cartaDelDia.findFirst({
      where: { fecha: fechaHoy, estado: 'PUBLICADA' },
      include: { platos: true }
    })

    const mapaCarta = new Map()
    if (cartaHoy) {
      for (const cp of cartaHoy.platos) {
        mapaCarta.set(cp.platoId, cp)
      }
    }

    const items = await prisma.carritoItem.findMany({
      where: { sesionClienteId },
      include: {
        plato: {
          include: { categoria: true }
        }
      },
      orderBy: { creadoEn: 'asc' }
    })

    let subtotal = 0
    const detalle = items.map((it) => {
      const cp = mapaCarta.get(it.platoId)
      const precioUnitario = cp ? Number(cp.precioDia) : Number(it.plato.precioBase)
      const stockDisponible = cp ? cp.cantidadDisponible : 0
      const agotado = !cp || cp.agotado || stockDisponible <= 0
      const lineSubtotal = round2(precioUnitario * it.cantidad)
      subtotal = round2(subtotal + lineSubtotal)

      return {
        id: it.id,
        platoId: it.platoId,
        nombre: it.plato.nombre,
        imagenUrl: it.plato.imagenUrl,
        categoria: it.plato.categoria?.nombre || '',
        cantidad: it.cantidad,
        precioUnitario,
        subtotal: lineSubtotal,
        observaciones: it.observaciones || '',
        stockDisponible,
        agotado
      }
    })

    const { promocion, descuento, errorPromocion } = await this.calcularDescuentoPromocion(codigoPromocion, subtotal)
    const total = round2(Math.max(0, subtotal - descuento))

    return {
      items: detalle,
      cantidadTotal: detalle.reduce((acc, i) => acc + i.cantidad, 0),
      subtotal,
      descuento,
      total,
      promocionAplicada: promocion
        ? { id: promocion.id, codigo: promocion.codigo, nombre: promocion.nombre, tipo: promocion.tipo, valor: Number(promocion.valor) }
        : null,
      errorPromocion
    }
  }

  async agregarItem(sesionClienteId, { platoId, cantidad = 1, observaciones = '' }) {
    const cant = Number(cantidad)
    if (!Number.isInteger(cant) || cant <= 0) {
      const err = new Error('La cantidad debe ser un entero positivo')
      err.status = 400
      throw err
    }

    const cp = await this.obtenerCartaPlatoDisponibleHoy(platoId)
    if (cp.agotado || cp.cantidadDisponible <= 0) {
      const err = new Error(`${cp.plato.nombre} está agotado por hoy`)
      err.status = 409
      throw err
    }

    const obsClean = typeof observaciones === 'string' ? observaciones.trim().slice(0, 150) : ''
    const existente = await prisma.carritoItem.findFirst({
      where: {
        sesionClienteId,
        platoId,
        observaciones: obsClean || null
      }
    })

    const nuevaCantidad = (existente ? existente.cantidad : 0) + cant
    if (nuevaCantidad > cp.cantidadDisponible) {
      const err = new Error(`Solo quedan ${cp.cantidadDisponible} unidades disponibles de ${cp.plato.nombre}`)
      err.status = 409
      throw err
    }

    if (existente) {
      await prisma.carritoItem.update({
        where: { id: existente.id },
        data: { cantidad: nuevaCantidad }
      })
    } else {
      await prisma.carritoItem.create({
        data: {
          sesionClienteId,
          platoId,
          cantidad: cant,
          observaciones: obsClean || null
        }
      })
    }

    return this.obtenerCarrito(sesionClienteId)
  }

  async actualizarItem(sesionClienteId, itemId, { cantidad, observaciones }) {
    const item = await prisma.carritoItem.findFirst({
      where: { id: itemId, sesionClienteId }
    })
    if (!item) {
      const err = new Error('Producto no encontrado en el carrito')
      err.status = 404
      throw err
    }

    if (cantidad !== undefined) {
      const cant = Number(cantidad)
      if (!Number.isInteger(cant) || cant < 0) {
        const err = new Error('Cantidad inválida')
        err.status = 400
        throw err
      }
      if (cant === 0) {
        await prisma.carritoItem.delete({ where: { id: item.id } })
        return this.obtenerCarrito(sesionClienteId)
      }
      const cp = await this.obtenerCartaPlatoDisponibleHoy(item.platoId)
      if (cp.agotado || cant > cp.cantidadDisponible) {
        const err = new Error(`Solo hay ${cp.cantidadDisponible} unidades disponibles de ${cp.plato.nombre}`)
        err.status = 409
        throw err
      }
    }

    await prisma.carritoItem.update({
      where: { id: item.id },
      data: {
        ...(cantidad !== undefined ? { cantidad: Number(cantidad) } : {}),
        ...(observaciones !== undefined
          ? { observaciones: String(observaciones).trim().slice(0, 150) || null }
          : {})
      }
    })

    return this.obtenerCarrito(sesionClienteId)
  }

  async eliminarItem(sesionClienteId, itemId) {
    await prisma.carritoItem.deleteMany({
      where: { id: itemId, sesionClienteId }
    })
    return this.obtenerCarrito(sesionClienteId)
  }

  async vaciarCarrito(sesionClienteId) {
    await prisma.carritoItem.deleteMany({ where: { sesionClienteId } })
    return this.obtenerCarrito(sesionClienteId)
  }
}

module.exports = CarritoService
