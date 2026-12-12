const jwt = require('jsonwebtoken')
const config = require('../config')
const prisma = require('../database/prisma')

async function verifyToken(req, res, next) {
  const authorization = req.headers.authorization
  if (!authorization || !authorization.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Token de autenticación requerido' })
  }

  try {
    const token = authorization.slice(7).trim()
    const decoded = jwt.verify(token, config.jwtSecret)
    const usuario = await prisma.usuario.findUnique({
      where: { id: decoded.id },
      select: { id: true, nombre: true, email: true, rol: true, activo: true }
    })

    if (!usuario || !usuario.activo) {
      return res.status(401).json({ message: 'Usuario inactivo o no autorizado' })
    }

    req.user = usuario
    next()
  } catch (err) {
    return res.status(401).json({ message: 'Sesión inválida o expirada' })
  }
}

async function optionalAuth(req, _res, next) {
  const authorization = req.headers.authorization
  if (authorization && authorization.startsWith('Bearer ')) {
    try {
      const token = authorization.slice(7).trim()
      const decoded = jwt.verify(token, config.jwtSecret)
      const usuario = await prisma.usuario.findUnique({
        where: { id: decoded.id },
        select: { id: true, nombre: true, email: true, rol: true, activo: true }
      })
      if (usuario && usuario.activo) {
        req.user = usuario
      }
    } catch (_err) {
      // Silencioso en optionalAuth
    }
  }
  next()
}

async function verifySesionCliente(req, res, next) {
  const tokenSesion = req.headers['x-sesion-token'] || req.query.sesionToken
  if (!tokenSesion || typeof tokenSesion !== 'string') {
    return res.status(401).json({ message: 'Se requiere sesión de mesa válida (x-sesion-token)' })
  }

  try {
    const sesion = await prisma.sesionCliente.findUnique({
      where: { tokenSesion: tokenSesion.trim() },
      include: { mesa: true }
    })

    if (!sesion || !sesion.activa || sesion.expiraEn < new Date()) {
      return res.status(401).json({ message: 'La sesión de mesa ha expirado. Escanea el QR nuevamente.' })
    }

    req.sesionCliente = sesion
    next()
  } catch (err) {
    return res.status(500).json({ message: 'Error verificando sesión de mesa' })
  }
}

function requireRoles(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.rol)) {
      return res.status(403).json({
        message: 'Acceso denegado: no tiene permisos suficientes para esta operación'
      })
    }
    next()
  }
}

const requireAdmin = requireRoles('ADMIN')

module.exports = {
  verifyToken,
  optionalAuth,
  verifySesionCliente,
  requireRoles,
  requireAdmin
}
