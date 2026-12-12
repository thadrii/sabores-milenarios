const AuthService = require('../services/authService')

const authService = new AuthService()

exports.register = async (req, res) => {
  try {
    const user = await authService.registerPublico(req.body)
    res.status(201).json({ message: 'Cuenta de cliente creada correctamente', usuario: user })
  } catch (err) {
    res.status(err.status || 400).json({ message: err.message })
  }
}

exports.login = async (req, res) => {
  try {
    const result = await authService.login(req.body)
    res.status(200).json(result)
  } catch (err) {
    res.status(err.status || 401).json({ message: err.message })
  }
}

exports.refresh = async (req, res) => {
  try {
    const { token } = req.body
    const result = await authService.refreshToken(token)
    res.status(200).json(result)
  } catch (err) {
    res.status(401).json({ message: 'No se pudo renovar el token' })
  }
}

exports.me = async (req, res) => {
  res.status(200).json({ usuario: req.user })
}

exports.listarUsuarios = async (_req, res) => {
  try {
    const usuarios = await authService.listarUsuarios()
    res.status(200).json(usuarios)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

exports.crearPersonal = async (req, res) => {
  try {
    const usuario = await authService.crearPersonal(req.body)
    res.status(201).json({ message: 'Usuario del personal creado', usuario })
  } catch (err) {
    res.status(err.status || 400).json({ message: err.message })
  }
}

exports.actualizarUsuario = async (req, res) => {
  try {
    const usuario = await authService.actualizarUsuario(req.params.id, req.body)
    res.status(200).json({ message: 'Usuario actualizado', usuario })
  } catch (err) {
    res.status(400).json({ message: err.message })
  }
}
