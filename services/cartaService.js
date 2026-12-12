const prisma = require('../database/prisma')
const { getFechaLimaDate } = require('../utils/fecha')

const INCLUDE_CARTA = {
  platos: {
    include: {
      plato: {
        include: { categoria: true }
      }
    },
    orderBy: [
      { esPlatoDelDia: 'desc' },
      { plato: { categoria: { orden: 'asc' } } },
      { plato: { nombre: 'asc' } }
    ]
  }
}

class CartaService {
  async obtenerCartaPublicadaHoy() {
    const fechaHoy = getFechaLimaDate()
    const carta = await prisma.cartaDelDia.findFirst({
      where: {
        fecha: fechaHoy,
        estado: 'PUBLICADA'
      },
      include: INCLUDE_CARTA
    })

    if (!carta) return null

    // Filtrar platos activos del catálogo
    carta.platos = carta.platos.filter((cp) => cp.plato.activo)

    // Carga de cocina en tiempo real para estimar espera dinámica en el cliente
    const pedidosActivos = await prisma.pedido.count({
      where: {
        estadoPedido: { in: ['CONFIRMADO', 'EN_PREPARACION'] }
      }
    })
    carta.cargaCocina = {
      pedidosActivos,
      nivel: pedidosActivos >= 6 ? 'ALTA' : pedidosActivos >= 3 ? 'MODERADA' : 'FLUIDA',
      minutosExtra: Math.min(20, Math.floor(pedidosActivos * 2.5))
    }

    return carta
  }

  async listarCartas() {
    return prisma.cartaDelDia.findMany({
      include: INCLUDE_CARTA,
      orderBy: { fecha: 'desc' }
    })
  }

  async obtenerPorId(id) {
    return prisma.cartaDelDia.findUnique({
      where: { id },
      include: INCLUDE_CARTA
    })
  }

  async crearCarta({ fecha, titulo, descripcion, estado = 'BORRADOR' }) {
    const fechaDate = getFechaLimaDate(fecha)
    const existente = await prisma.cartaDelDia.findUnique({ where: { fecha: fechaDate } })
    if (existente) {
      const err = new Error('Ya existe una carta registrada para esa fecha')
      err.status = 409
      throw err
    }

    return prisma.cartaDelDia.create({
      data: {
        fecha: fechaDate,
        titulo: titulo.trim(),
        descripcion: descripcion ? descripcion.trim() : null,
        estado,
        publicadaEn: estado === 'PUBLICADA' ? new Date() : null
      },
      include: INCLUDE_CARTA
    })
  }

  async cambiarEstadoCarta(id, estado) {
    return prisma.cartaDelDia.update({
      where: { id },
      data: {
        estado,
        publicadaEn: estado === 'PUBLICADA' ? new Date() : null
      },
      include: INCLUDE_CARTA
    })
  }

  async upsertPlatoEnCarta(cartaId, { platoId, precioDia, cantidadDisponible, agotado, esPlatoDelDia }) {
    if (esPlatoDelDia) {
      await prisma.cartaPlato.updateMany({
        where: { cartaId },
        data: { esPlatoDelDia: false }
      })
    }

    const cant = Number(cantidadDisponible)
    const estaAgotado = agotado !== undefined ? Boolean(agotado) : cant <= 0

    await prisma.cartaPlato.upsert({
      where: {
        cartaId_platoId: { cartaId, platoId }
      },
      update: {
        precioDia: Number(precioDia),
        cantidadDisponible: cant,
        agotado: estaAgotado,
        esPlatoDelDia: Boolean(esPlatoDelDia)
      },
      create: {
        cartaId,
        platoId,
        precioDia: Number(precioDia),
        cantidadDisponible: cant,
        cantidadVendida: 0,
        agotado: estaAgotado,
        esPlatoDelDia: Boolean(esPlatoDelDia)
      }
    })

    return this.obtenerPorId(cartaId)
  }

  async quitarPlatoDeCarta(cartaId, platoId) {
    await prisma.cartaPlato.delete({
      where: {
        cartaId_platoId: { cartaId, platoId }
      }
    })
    return this.obtenerPorId(cartaId)
  }
}

module.exports = CartaService
