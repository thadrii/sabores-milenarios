const MesaService = require('../services/mesaService')

const mesaService = new MesaService()

exports.getAllMesas = async (_req, res) => {
  try {
    const mesas = await mesaService.getAll()
    res.status(200).json(mesas)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

exports.getMesaByCodigo = async (req, res) => {
  try {
    const mesa = await mesaService.getByCodigo(req.params.codigo)
    if (!mesa) {
      return res.status(404).json({ message: 'Mesa no encontrada' })
    }
    res.status(200).json(mesa)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

exports.iniciarSesionMesa = async (req, res) => {
  try {
    const tokenSesionExistente = req.headers['x-sesion-token'] || req.body?.tokenSesion
    const { sesion, mesa } = await mesaService.iniciarOAsignarSesion(req.params.codigo, {
      tokenSesionExistente,
      nombreCliente: req.body?.nombreCliente
    })
    res.status(200).json({
      tokenSesion: sesion.tokenSesion,
      sesionId: sesion.id,
      expiraEn: sesion.expiraEn,
      mesa
    })
  } catch (err) {
    res.status(err.status || 400).json({ message: err.message })
  }
}

exports.llamarMozo = async (req, res) => {
  try {
    const mesa = await mesaService.llamarMozo(req.params.codigo, req.body?.motivo)
    const io = req.app.get('io')
    if (io) {
      io.to('role:MOZO').to('role:ADMIN').emit('llamadoMozo', {
        mesa,
        mensaje: `${mesa.codigo}: ${mesa.motivoLlamado || 'Solicita atención'}`
      })
      io.to('role:MOZO').to('role:ADMIN').emit('mesaActualizada', mesa)
      io.to(`mesa:${mesa.codigo}`).emit('mesaActualizada', mesa)
    }
    res.status(200).json({ message: 'Mozo notificado', mesa })
  } catch (err) {
    res.status(err.status || 400).json({ message: err.message })
  }
}

exports.atenderLlamado = async (req, res) => {
  try {
    const mesa = await mesaService.atenderLlamado(req.params.codigo)
    const io = req.app.get('io')
    if (io) {
      io.to('role:MOZO').to('role:ADMIN').emit('mesaActualizada', mesa)
      io.to(`mesa:${mesa.codigo}`).emit('mesaActualizada', mesa)
    }
    res.status(200).json({ message: 'Solicitud atendida', mesa })
  } catch (err) {
    res.status(err.status || 400).json({ message: err.message })
  }
}
