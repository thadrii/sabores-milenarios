const crypto = require('crypto')
const prisma = require('../database/prisma')

class MesaService {
  async getAll() {
    return prisma.mesa.findMany({
      orderBy: { numero: 'asc' },
      include: {
        pedidos: {
          where: {
            estadoPedido: {
              in: ['PENDIENTE_PAGO', 'CONFIRMADO', 'EN_PREPARACION', 'LISTO', 'ASIGNADO_A_MOZO']
            }
          },
          orderBy: { fechaCreacion: 'desc' },
          take: 1,
          select: {
            id: true,
            codigo: true,
            estadoPedido: true,
            estadoPago: true,
            total: true,
            fechaCreacion: true
          }
        }
      }
    })
  }

  async getByCodigo(codigo) {
    const clean = typeof codigo === 'string' ? codigo.trim().toUpperCase() : ''
    if (!clean) return null
    return prisma.mesa.findUnique({ where: { codigo: clean } })
  }

  async iniciarOAsignarSesion(codigoMesa, { tokenSesionExistente, nombreCliente } = {}) {
    const mesa = await this.getByCodigo(codigoMesa)
    if (!mesa) {
      const err = new Error(`La mesa ${codigoMesa} no existe`)
      err.status = 404
      throw err
    }

    if (tokenSesionExistente) {
      const existente = await prisma.sesionCliente.findUnique({
        where: { tokenSesion: tokenSesionExistente },
        include: { mesa: true }
      })
      if (existente && existente.activa && existente.mesaId === mesa.id && existente.expiraEn > new Date()) {
        return { sesion: existente, mesa }
      }
    }

    const tokenSesion = crypto.randomBytes(24).toString('hex')
    const expiraEn = new Date(Date.now() + 12 * 60 * 60 * 1000)

    const sesion = await prisma.sesionCliente.create({
      data: {
        tokenSesion,
        mesaId: mesa.id,
        nombreCliente: nombreCliente ? String(nombreCliente).trim().slice(0, 80) : null,
        activa: true,
        expiraEn
      },
      include: { mesa: true }
    })

    return { sesion, mesa }
  }

  async llamarMozo(codigoMesa, motivo = 'Solicita atención en mesa') {
    const mesa = await this.getByCodigo(codigoMesa)
    if (!mesa) {
      const err = new Error('Mesa no encontrada')
      err.status = 404
      throw err
    }

    const actualizada = await prisma.mesa.update({
      where: { id: mesa.id },
      data: {
        llamandoMozo: true,
        motivoLlamado: String(motivo || 'Solicita atención en mesa').trim().slice(0, 140),
        estado: mesa.estado === 'LIBRE' ? 'ATENCION' : mesa.estado
      }
    })

    await prisma.notificacion.create({
      data: {
        rolDestino: 'MOZO',
        mesaCodigo: actualizada.codigo,
        tipo: 'LLAMADO_MOZO',
        titulo: `Atención en ${actualizada.codigo}`,
        mensaje: actualizada.motivoLlamado || 'El cliente solicita al mozo'
      }
    })

    return actualizada
  }

  async atenderLlamado(codigoMesa) {
    const mesa = await this.getByCodigo(codigoMesa)
    if (!mesa) {
      const err = new Error('Mesa no encontrada')
      err.status = 404
      throw err
    }

    const tienePedidoActivo = await prisma.pedido.count({
      where: {
        mesaId: mesa.id,
        estadoPedido: { in: ['CONFIRMADO', 'EN_PREPARACION', 'LISTO', 'ASIGNADO_A_MOZO'] }
      }
    })

    return prisma.mesa.update({
      where: { id: mesa.id },
      data: {
        llamandoMozo: false,
        motivoLlamado: null,
        estado: tienePedidoActivo > 0 ? 'OCUPADA' : 'LIBRE'
      }
    })
  }

  async liberarMesa(mesaId) {
    return prisma.mesa.update({
      where: { id: mesaId },
      data: {
        estado: 'LIBRE',
        llamandoMozo: false,
        motivoLlamado: null
      }
    })
  }
}

module.exports = MesaService
