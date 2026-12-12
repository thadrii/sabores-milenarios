const PlatoService = require('../services/platoService')

const platoService = new PlatoService()

exports.listarCategorias = async (_req, res) => {
  try {
    const categorias = await platoService.listarCategorias()
    res.status(200).json(categorias)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

exports.listarPlatos = async (req, res) => {
  try {
    const soloActivos = req.query.activos === 'true'
    const platos = await platoService.listarPlatos({
      soloActivos,
      categoriaId: req.query.categoriaId
    })
    res.status(200).json(platos)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

exports.obtenerPlato = async (req, res) => {
  try {
    const plato = await platoService.obtenerPorId(req.params.id)
    if (!plato) return res.status(404).json({ message: 'Plato no encontrado' })
    res.status(200).json(plato)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

exports.crearPlato = async (req, res) => {
  try {
    const plato = await platoService.crearPlato(req.body)
    res.status(201).json({ message: 'Plato creado', plato })
  } catch (err) {
    res.status(400).json({ message: err.message })
  }
}

exports.actualizarPlato = async (req, res) => {
  try {
    const plato = await platoService.actualizarPlato(req.params.id, req.body)
    res.status(200).json({ message: 'Plato actualizado', plato })
  } catch (err) {
    res.status(400).json({ message: err.message })
  }
}

exports.eliminarPlato = async (req, res) => {
  try {
    await platoService.eliminarODesactivar(req.params.id)
    res.status(200).json({ message: 'Plato eliminado o desactivado' })
  } catch (err) {
    res.status(400).json({ message: err.message })
  }
}
