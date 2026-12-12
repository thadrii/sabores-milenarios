const prisma = require('../database/prisma')

class PlatoService {
  async listarCategorias() {
    return prisma.categoria.findMany({
      where: { activa: true },
      orderBy: { orden: 'asc' }
    })
  }

  async listarPlatos({ soloActivos = false, categoriaId } = {}) {
    const where = {}
    if (soloActivos) where.activo = true
    if (categoriaId) where.categoriaId = categoriaId

    return prisma.plato.findMany({
      where,
      include: { categoria: true },
      orderBy: [{ categoria: { orden: 'asc' } }, { nombre: 'asc' }]
    })
  }

  async obtenerPorId(id) {
    return prisma.plato.findUnique({
      where: { id },
      include: { categoria: true }
    })
  }

  async crearPlato(data) {
    return prisma.plato.create({
      data: {
        nombre: data.nombre.trim(),
        descripcion: data.descripcion.trim(),
        precioBase: Number(data.precioBase),
        imagenUrl: data.imagenUrl.trim(),
        ingredientes: data.ingredientes || [],
        alergenos: data.alergenos || [],
        etiquetas: data.etiquetas || [],
        tiempoPrepMin: Number(data.tiempoPrepMin || 12),
        recomendadoChef: Boolean(data.recomendadoChef),
        activo: data.activo !== undefined ? Boolean(data.activo) : true,
        categoriaId: data.categoriaId
      },
      include: { categoria: true }
    })
  }

  async actualizarPlato(id, data) {
    const updateData = {}
    if (data.nombre !== undefined) updateData.nombre = data.nombre.trim()
    if (data.descripcion !== undefined) updateData.descripcion = data.descripcion.trim()
    if (data.precioBase !== undefined) updateData.precioBase = Number(data.precioBase)
    if (data.imagenUrl !== undefined) updateData.imagenUrl = data.imagenUrl.trim()
    if (data.ingredientes !== undefined) updateData.ingredientes = data.ingredientes
    if (data.alergenos !== undefined) updateData.alergenos = data.alergenos
    if (data.etiquetas !== undefined) updateData.etiquetas = data.etiquetas
    if (data.tiempoPrepMin !== undefined) updateData.tiempoPrepMin = Number(data.tiempoPrepMin)
    if (data.recomendadoChef !== undefined) updateData.recomendadoChef = Boolean(data.recomendadoChef)
    if (data.activo !== undefined) updateData.activo = Boolean(data.activo)
    if (data.categoriaId !== undefined) updateData.categoriaId = data.categoriaId

    return prisma.plato.update({
      where: { id },
      data: updateData,
      include: { categoria: true }
    })
  }

  async eliminarODesactivar(id) {
    const enPedidos = await prisma.detallePedido.count({ where: { platoId: id } })
    if (enPedidos > 0) {
      return prisma.plato.update({
        where: { id },
        data: { activo: false }
      })
    }
    return prisma.plato.delete({ where: { id } })
  }
}

module.exports = PlatoService
