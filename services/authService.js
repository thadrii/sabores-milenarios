const bcrypt = require('bcrypt')
const jwt = require('jsonwebtoken')
const prisma = require('../database/prisma')
const config = require('../config')

class AuthService {
  sanitizeUser(usuario) {
    if (!usuario) return null
    const { passwordHash, ...safe } = usuario
    return safe
  }

  generateToken(usuario) {
    return jwt.sign(
      {
        id: usuario.id,
        email: usuario.email,
        nombre: usuario.nombre,
        rol: usuario.rol
      },
      config.jwtSecret,
      { expiresIn: config.jwtExpiresIn }
    )
  }

  async registerPublico({ nombre, email, password }) {
    const emailNorm = email.trim().toLowerCase()
    const existente = await prisma.usuario.findUnique({ where: { email: emailNorm } })
    if (existente) {
      const err = new Error('El correo ya está registrado')
      err.status = 409
      throw err
    }

    const passwordHash = await bcrypt.hash(password, 10)
    // Por seguridad, todo registro público inicia estrictamente con rol CLIENTE
    const usuario = await prisma.usuario.create({
      data: {
        nombre: nombre.trim(),
        email: emailNorm,
        passwordHash,
        rol: 'CLIENTE',
        activo: true
      }
    })

    return this.sanitizeUser(usuario)
  }

  async login({ email, password }) {
    const emailNorm = email.trim().toLowerCase()
    const usuario = await prisma.usuario.findUnique({ where: { email: emailNorm } })
    if (!usuario || !usuario.activo) {
      const err = new Error('Credenciales inválidas o cuenta desactivada')
      err.status = 401
      throw err
    }

    const coincide = await bcrypt.compare(password, usuario.passwordHash)
    if (!coincide) {
      const err = new Error('Credenciales inválidas')
      err.status = 401
      throw err
    }

    const safeUser = this.sanitizeUser(usuario)
    const token = this.generateToken(safeUser)
    return { token, usuario: safeUser }
  }

  async refreshToken(token) {
    const decoded = jwt.verify(token, config.jwtSecret)
    const usuario = await prisma.usuario.findUnique({ where: { id: decoded.id } })
    if (!usuario || !usuario.activo) {
      const err = new Error('Usuario no disponible')
      err.status = 401
      throw err
    }
    const safeUser = this.sanitizeUser(usuario)
    return { token: this.generateToken(safeUser), usuario: safeUser }
  }

  async listarUsuarios() {
    const usuarios = await prisma.usuario.findMany({
      orderBy: [{ rol: 'asc' }, { creadoEn: 'desc' }]
    })
    return usuarios.map((u) => this.sanitizeUser(u))
  }

  async crearPersonal({ nombre, email, password, rol }) {
    const emailNorm = email.trim().toLowerCase()
    const existente = await prisma.usuario.findUnique({ where: { email: emailNorm } })
    if (existente) {
      const err = new Error('Ya existe un usuario con ese correo')
      err.status = 409
      throw err
    }
    const passwordHash = await bcrypt.hash(password, 10)
    const creado = await prisma.usuario.create({
      data: {
        nombre: nombre.trim(),
        email: emailNorm,
        passwordHash,
        rol,
        activo: true
      }
    })
    return this.sanitizeUser(creado)
  }

  async actualizarUsuario(id, { nombre, rol, activo, password }) {
    const data = {}
    if (typeof nombre === 'string' && nombre.trim()) data.nombre = nombre.trim()
    if (rol) data.rol = rol
    if (typeof activo === 'boolean') data.activo = activo
    if (typeof password === 'string' && password.length >= 5) {
      data.passwordHash = await bcrypt.hash(password, 10)
    }

    const actualizado = await prisma.usuario.update({
      where: { id },
      data
    })
    return this.sanitizeUser(actualizado)
  }
}

module.exports = AuthService
