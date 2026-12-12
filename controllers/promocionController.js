const PromocionService = require('../services/promocionService')

const promocionService = new PromocionService()

exports.listarVigentes = async (_req, res) => {
  try {
    const promos = await promocionService.listarVigentes()
    res.status(200).json(promos)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

exports.listarTodas = async (_req, res) => {
  try {
    const promos = await promocionService.listarTodas()
    res.status(200).json(promos)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

exports.crear = async (req, res) => {
  try {
    const promo = await promocionService.crear(req.body)
    res.status(201).json({ message: 'Promoción creada', promocion: promo })
  } catch (err) {
    res.status(400).json({ message: err.message })
  }
}

exports.actualizar = async (req, res) => {
  try {
    const promo = await promocionService.actualizar(req.params.id, req.body)
    res.status(200).json({ message: 'Promoción actualizada', promocion: promo })
  } catch (err) {
    res.status(400).json({ message: err.message })
  }
}

exports.eliminar = async (req, res) => {
  try {
    await promocionService.eliminar(req.params.id)
    res.status(200).json({ message: 'Promoción eliminada' })
  } catch (err) {
    res.status(400).json({ message: err.message })
  }
}
