const CartaService = require('../services/cartaService')

const cartaService = new CartaService()

exports.obtenerCartaHoy = async (_req, res) => {
  try {
    const carta = await cartaService.obtenerCartaPublicadaHoy()
    res.status(200).json(carta)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

exports.listarCartas = async (_req, res) => {
  try {
    const cartas = await cartaService.listarCartas()
    res.status(200).json(cartas)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

exports.crearCarta = async (req, res) => {
  try {
    const carta = await cartaService.crearCarta(req.body)
    res.status(201).json({ message: 'Carta creada', carta })
  } catch (err) {
    res.status(err.status || 400).json({ message: err.message })
  }
}

exports.cambiarEstado = async (req, res) => {
  try {
    const carta = await cartaService.cambiarEstadoCarta(req.params.id, req.body.estado)
    const io = req.app.get('io')
    if (io) {
      io.to('public:carta').emit('cartaActualizada', { cartaId: carta.id, estado: carta.estado })
    }
    res.status(200).json({ message: `Carta ${carta.estado.toLowerCase()}`, carta })
  } catch (err) {
    res.status(400).json({ message: err.message })
  }
}

exports.upsertPlatoCarta = async (req, res) => {
  try {
    const carta = await cartaService.upsertPlatoEnCarta(req.params.id, req.body)
    const io = req.app.get('io')
    if (io) {
      io.to('public:carta').emit('cartaActualizada', { cartaId: carta.id })
    }
    res.status(200).json({ message: 'Plato actualizado en la carta', carta })
  } catch (err) {
    res.status(400).json({ message: err.message })
  }
}

exports.quitarPlatoCarta = async (req, res) => {
  try {
    const carta = await cartaService.quitarPlatoDeCarta(req.params.id, req.params.platoId)
    const io = req.app.get('io')
    if (io) {
      io.to('public:carta').emit('cartaActualizada', { cartaId: carta.id })
    }
    res.status(200).json({ message: 'Plato retirado de la carta', carta })
  } catch (err) {
    res.status(400).json({ message: err.message })
  }
}
