const prisma = require('../database/prisma')

class ResenaService {
  async listarResenas({ calificacionMin } = {}) {
    const where = {}
    if (calificacionMin) {
      where.calificacionGeneral = { gte: Number(calificacionMin) }
    }

    const resenas = await prisma.resena.findMany({
      where,
      include: {
        pedido: {
          select: {
            codigo: true,
            mesa: { select: { codigo: true } }
          }
        }
      },
      orderBy: { creadoEn: 'desc' }
    })

    const total = resenas.length
    const promedioGeneral = total > 0
      ? Number((resenas.reduce((acc, r) => acc + r.calificacionGeneral, 0) / total).toFixed(2))
      : 0
    const promedioPlatos = total > 0
      ? Number((resenas.reduce((acc, r) => acc + r.calificacionPlatos, 0) / total).toFixed(2))
      : 0
    const promedioServicio = total > 0
      ? Number((resenas.reduce((acc, r) => acc + r.calificacionServicio, 0) / total).toFixed(2))
      : 0

    return {
      total,
      promedioGeneral,
      promedioPlatos,
      promedioServicio,
      resenas
    }
  }

  async crearResena({ pedidoId, sesionClienteId, calificacionGeneral, calificacionPlatos, calificacionServicio, comentario }) {
    const pedido = await prisma.pedido.findUnique({
      where: { id: pedidoId },
      include: { resena: true }
    })

    if (!pedido) {
      const err = new Error('Pedido no encontrado')
      err.status = 404
      throw err
    }

    if (sesionClienteId && pedido.sesionClienteId && pedido.sesionClienteId !== sesionClienteId) {
      const err = new Error('No puedes calificar un pedido de otra mesa o sesión')
      err.status = 403
      throw err
    }

    if (pedido.estadoPedido !== 'ENTREGADO') {
      const err = new Error('Solo se pueden calificar pedidos ya entregados')
      err.status = 400
      throw err
    }

    if (pedido.resena) {
      const err = new Error('Este pedido ya cuenta con una reseña registrada')
      err.status = 409
      throw err
    }

    return prisma.resena.create({
      data: {
        pedidoId,
        sesionClienteId: sesionClienteId || pedido.sesionClienteId || null,
        calificacionGeneral: Number(calificacionGeneral),
        calificacionPlatos: Number(calificacionPlatos),
        calificacionServicio: Number(calificacionServicio),
        comentario: comentario ? String(comentario).trim().slice(0, 400) : null
      }
    })
  }
}

module.exports = ResenaService
