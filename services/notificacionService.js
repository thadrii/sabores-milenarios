const prisma = require('../database/prisma')

class NotificacionService {
  async listarPorRol(rol) {
    return prisma.notificacion.findMany({
      where: { rolDestino: rol },
      orderBy: { creadoEn: 'desc' },
      take: 30
    })
  }

  async marcarLeida(id) {
    return prisma.notificacion.update({
      where: { id },
      data: { leida: true }
    })
  }
}

module.exports = NotificacionService
