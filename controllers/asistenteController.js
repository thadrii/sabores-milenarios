const { AgenteService, gateway } = require('../services/ia/agenteService')

const agenteService = new AgenteService()

exports.estadoIA = async (_req, res) => {
  res.status(200).json(gateway.getStatus())
}

exports.conversar = async (req, res) => {
  try {
    const { mensaje, historial } = req.body
    const io = req.app.get('io')

    // El rol se determina EXCLUSIVAMENTE por la identidad verificada en backend
    let rol = 'CLIENTE'
    if (req.user && ['ADMIN', 'CHEF', 'MOZO', 'CLIENTE'].includes(req.user.rol)) {
      rol = req.user.rol
    } else if (!req.sesionCliente) {
      return res.status(401).json({ message: 'Se requiere sesión de mesa o iniciar sesión para usar el asistente' })
    }

    const respuesta = await agenteService.conversar({
      mensaje,
      rol,
      sesionCliente: req.sesionCliente || null,
      usuario: req.user || null,
      io,
      historial: Array.isArray(historial) ? historial : []
    })

    res.status(200).json(respuesta)
  } catch (err) {
    res.status(500).json({ message: 'El asistente tuvo un inconveniente temporal. Intenta de nuevo.' })
  }
}
