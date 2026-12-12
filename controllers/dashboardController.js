const ReporteService = require('../services/reporteService')

const reporteService = new ReporteService()

exports.getResumen = async (req, res) => {
  try {
    const periodo = req.query.periodo || 'hoy'
    const resumen = await reporteService.obtenerResumenDashboard(periodo)
    res.status(200).json(resumen)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

exports.exportarCSV = async (req, res) => {
  try {
    const periodo = req.query.periodo || '30d'
    const csv = await reporteService.exportarPedidosCSV(periodo)
    res.setHeader('Content-Type', 'text/csv; charset=utf-8')
    res.setHeader('Content-Disposition', `attachment; filename="sabores-milenarios-reporte-${periodo}.csv"`)
    res.status(200).send(csv)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}
