const CarritoService = require('../services/carritoService')

const carritoService = new CarritoService()

exports.obtenerCarrito = async (req, res) => {
  try {
    const carrito = await carritoService.obtenerCarrito(
      req.sesionCliente.id,
      req.query.codigoPromocion || null
    )
    res.status(200).json(carrito)
  } catch (err) {
    res.status(err.status || 400).json({ message: err.message })
  }
}

exports.agregarItem = async (req, res) => {
  try {
    const carrito = await carritoService.agregarItem(req.sesionCliente.id, req.body)
    const io = req.app.get('io')
    if (io) {
      io.to(`sesion:${req.sesionCliente.id}`).emit('carritoActualizado', carrito)
    }
    res.status(200).json({ message: 'Producto agregado al carrito', carrito })
  } catch (err) {
    res.status(err.status || 400).json({ message: err.message })
  }
}

exports.actualizarItem = async (req, res) => {
  try {
    const carrito = await carritoService.actualizarItem(
      req.sesionCliente.id,
      req.params.itemId,
      req.body
    )
    const io = req.app.get('io')
    if (io) {
      io.to(`sesion:${req.sesionCliente.id}`).emit('carritoActualizado', carrito)
    }
    res.status(200).json({ message: 'Carrito actualizado', carrito })
  } catch (err) {
    res.status(err.status || 400).json({ message: err.message })
  }
}

exports.eliminarItem = async (req, res) => {
  try {
    const carrito = await carritoService.eliminarItem(req.sesionCliente.id, req.params.itemId)
    const io = req.app.get('io')
    if (io) {
      io.to(`sesion:${req.sesionCliente.id}`).emit('carritoActualizado', carrito)
    }
    res.status(200).json({ message: 'Producto eliminado', carrito })
  } catch (err) {
    res.status(err.status || 400).json({ message: err.message })
  }
}
