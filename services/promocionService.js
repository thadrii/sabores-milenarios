const prisma = require('../database/prisma')

class PromocionService {
  async listarTodas() {
    return prisma.promocion.findMany({
      orderBy: { creadoEn: 'desc' }
    })
  }

  async listarVigentes() {
    const ahora = new Date()
    return prisma.promocion.findMany({
      where: {
        activa: true,
        fechaInicio: { lte: ahora },
        fechaFin: { gte: ahora }
      },
      orderBy: { valor: 'desc' }
    })
  }

  async crear(data) {
    return prisma.promocion.create({
      data: {
        codigo: data.codigo.trim().toUpperCase(),
        nombre: data.nombre.trim(),
        descripcion: data.descripcion.trim(),
        tipo: data.tipo,
        valor: Number(data.valor),
        montoMinimo: Number(data.montoMinimo || 0),
        fechaInicio: new Date(data.fechaInicio),
        fechaFin: new Date(data.fechaFin),
        acumulable: Boolean(data.acumulable),
        activa: data.activa !== undefined ? Boolean(data.activa) : true
      }
    })
  }

  async actualizar(id, data) {
    const patch = {}
    if (data.nombre !== undefined) patch.nombre = data.nombre.trim()
    if (data.descripcion !== undefined) patch.descripcion = data.descripcion.trim()
    if (data.tipo !== undefined) patch.tipo = data.tipo
    if (data.valor !== undefined) patch.valor = Number(data.valor)
    if (data.montoMinimo !== undefined) patch.montoMinimo = Number(data.montoMinimo)
    if (data.fechaInicio !== undefined) patch.fechaInicio = new Date(data.fechaInicio)
    if (data.fechaFin !== undefined) patch.fechaFin = new Date(data.fechaFin)
    if (data.acumulable !== undefined) patch.acumulable = Boolean(data.acumulable)
    if (data.activa !== undefined) patch.activa = Boolean(data.activa)

    return prisma.promocion.update({
      where: { id },
      data: patch
    })
  }

  async eliminar(id) {
    return prisma.promocion.delete({ where: { id } })
  }
}

module.exports = PromocionService
