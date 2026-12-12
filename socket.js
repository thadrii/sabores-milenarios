const jwt = require('jsonwebtoken')
const config = require('./config')
const prisma = require('./database/prisma')

module.exports = (io) => {
  io.use(async (socket, next) => {
    const auth = socket.handshake.auth || {}
    const token = auth.token
    const sesionToken = typeof auth.sesionToken === 'string' ? auth.sesionToken.trim() : ''

    if (token) {
      try {
        const decoded = jwt.verify(token, config.jwtSecret)
        const usuario = await prisma.usuario.findUnique({
          where: { id: decoded.id },
          select: { id: true, nombre: true, email: true, rol: true, activo: true }
        })
        if (!usuario || !usuario.activo) {
          return next(new Error('Usuario no autorizado'))
        }
        socket.user = usuario
        socket.clientType = 'staff'
        return next()
      } catch (_err) {
        return next(new Error('Token inválido o expirado'))
      }
    }

    if (sesionToken) {
      try {
        const sesion = await prisma.sesionCliente.findUnique({
          where: { tokenSesion: sesionToken },
          include: { mesa: true }
        })
        if (!sesion || !sesion.activa || sesion.expiraEn < new Date()) {
          return next(new Error('Sesión de mesa inválida o expirada'))
        }
        socket.sesion = sesion
        socket.clientType = 'cliente'
        return next()
      } catch (_err) {
        return next(new Error('Error validando sesión de mesa'))
      }
    }

    socket.clientType = 'anonimo'
    return next()
  })

  io.on('connection', (socket) => {
    socket.join('public:carta')

    if (socket.clientType === 'staff' && socket.user) {
      const rol = socket.user.rol
      socket.join(`role:${rol}`)
      if (rol === 'ADMIN') {
        socket.join('role:CHEF')
        socket.join('role:MOZO')
      }
    } else if (socket.clientType === 'cliente' && socket.sesion) {
      socket.join(`sesion:${socket.sesion.id}`)
      socket.join(`mesa:${socket.sesion.mesa.codigo}`)
    }
  })
}
