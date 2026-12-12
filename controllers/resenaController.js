const ResenaService = require('../services/resenaService')

const resenaService = new ResenaService()

exports.listarResenas = async (req, res) => {
  try {
    const data = await resenaService.listarResenas({
      calificacionMin: req.query.calificacionMin
    })
    res.status(200).json(data)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

exports.crearResena = async (req, res) => {
  try {
    const resena = await resenaService.crearResena({
      ...req.body,
      sesionClienteId: req.sesionCliente?.id || null
    })
    res.status(201).json({ message: '¡Gracias por calificar tu experiencia!', resena })
  } catch (err) {
    res.status(err.status || 400).json({ message: err.message })
  }
}
