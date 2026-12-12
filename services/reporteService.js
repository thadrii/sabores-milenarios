const prisma = require('../database/prisma')
const { getFechaLimaISO } = require('../utils/fecha')
const { round2 } = require('../utils/moneda')

class ReporteService {
  getRangoFecha(periodo = 'hoy') {
    const ahora = new Date()
    const hoyIso = getFechaLimaISO(ahora)
    const inicioHoy = new Date(`${hoyIso}T00:00:00.000Z`)

    if (periodo === '7d') {
      return { desde: new Date(inicioHoy.getTime() - 6 * 24 * 60 * 60 * 1000), hasta: ahora }
    }
    if (periodo === '30d') {
      return { desde: new Date(inicioHoy.getTime() - 29 * 24 * 60 * 60 * 1000), hasta: ahora }
    }
    if (periodo === 'todo') {
      return { desde: new Date('2020-01-01T00:00:00.000Z'), hasta: ahora }
    }
    return { desde: inicioHoy, hasta: ahora }
  }

  async obtenerResumenDashboard(periodo = 'hoy') {
    const { desde, hasta } = this.getRangoFecha(periodo)

    const [pedidos, mesas, resenas, pagos] = await Promise.all([
      prisma.pedido.findMany({
        where: { fechaCreacion: { gte: desde, lte: hasta } },
        include: {
          mesa: { select: { codigo: true } },
          detalles: true,
          pagos: true
        },
        orderBy: { fechaCreacion: 'desc' }
      }),
      prisma.mesa.findMany(),
      prisma.resena.findMany({ orderBy: { creadoEn: 'desc' }, take: 10 }),
      prisma.pago.findMany({
        where: {
          creadoEn: { gte: desde, lte: hasta },
          estado: { in: ['APROBADO', 'SIMULADO'] }
        }
      })
    ])

    const pedidosValidos = pedidos.filter((p) => p.estadoPedido !== 'CANCELADO' && p.estadoPedido !== 'PENDIENTE_PAGO')
    const ingresosTotales = round2(pedidosValidos.reduce((acc, p) => acc + Number(p.total), 0))
    const pedidosPendientes = pedidos.filter((p) => ['CONFIRMADO', 'EN_PREPARACION', 'LISTO', 'ASIGNADO_A_MOZO'].includes(p.estadoPedido)).length
    const pedidosEntregados = pedidos.filter((p) => p.estadoPedido === 'ENTREGADO').length
    const platosVendidos = pedidosValidos.reduce(
      (acc, p) => acc + p.detalles.reduce((s, d) => s + d.cantidad, 0),
      0
    )
    const mesasOcupadas = mesas.filter((m) => m.estado !== 'LIBRE').length
    const calificacionPromedio = resenas.length > 0
      ? Number((resenas.reduce((acc, r) => acc + r.calificacionGeneral, 0) / resenas.length).toFixed(2))
      : 0

    // Top platos
    const conteoPlatos = {}
    for (const p of pedidosValidos) {
      for (const det of p.detalles) {
        if (!conteoPlatos[det.nombrePlato]) {
          conteoPlatos[det.nombrePlato] = { nombre: det.nombrePlato, cantidad: 0, ingresos: 0 }
        }
        conteoPlatos[det.nombrePlato].cantidad += det.cantidad
        conteoPlatos[det.nombrePlato].ingresos = round2(conteoPlatos[det.nombrePlato].ingresos + Number(det.subtotal))
      }
    }
    const topPlatos = Object.values(conteoPlatos)
      .sort((a, b) => b.cantidad - a.cantidad)
      .slice(0, 6)

    // Ventas por fecha
    const porFecha = {}
    for (const p of pedidosValidos) {
      const f = getFechaLimaISO(p.fechaCreacion)
      if (!porFecha[f]) porFecha[f] = { fecha: f, pedidos: 0, ingresos: 0 }
      porFecha[f].pedidos += 1
      porFecha[f].ingresos = round2(porFecha[f].ingresos + Number(p.total))
    }
    const ventasPorFecha = Object.values(porFecha).sort((a, b) => a.fecha.localeCompare(b.fecha))

    // Métodos de pago
    const porMetodo = {}
    for (const pg of pagos) {
      porMetodo[pg.metodo] = (porMetodo[pg.metodo] || 0) + 1
    }
    const metodosPago = Object.entries(porMetodo).map(([metodo, cantidad]) => ({ metodo, cantidad }))

    // Pedidos por estado
    const porEstado = {}
    for (const p of pedidos) {
      porEstado[p.estadoPedido] = (porEstado[p.estadoPedido] || 0) + 1
    }
    const pedidosPorEstado = Object.entries(porEstado).map(([estado, cantidad]) => ({ estado, cantidad }))

    return {
      periodo,
      kpis: {
        ingresosTotales,
        pedidosRecibidos: pedidos.length,
        pedidosPendientes,
        pedidosEntregados,
        platosVendidos,
        mesasOcupadas,
        totalMesas: mesas.length,
        calificacionPromedio
      },
      topPlatos,
      ventasPorFecha,
      metodosPago,
      pedidosPorEstado,
      ultimosPedidos: pedidos.slice(0, 10),
      ultimasResenas: resenas.slice(0, 5)
    }
  }

  async exportarPedidosCSV(periodo = '30d') {
    const { desde, hasta } = this.getRangoFecha(periodo)
    const pedidos = await prisma.pedido.findMany({
      where: { fechaCreacion: { gte: desde, lte: hasta } },
      include: { mesa: true, pagos: true },
      orderBy: { fechaCreacion: 'desc' }
    })

    const header = ['Codigo', 'Fecha', 'Mesa', 'EstadoPedido', 'EstadoPago', 'SubtotalPEN', 'DescuentoPEN', 'TotalPEN', 'MetodoPago']
    const rows = pedidos.map((p) => [
      p.codigo,
      new Date(p.fechaCreacion).toISOString(),
      p.mesa?.codigo || '',
      p.estadoPedido,
      p.estadoPago,
      Number(p.subtotal).toFixed(2),
      Number(p.descuento).toFixed(2),
      Number(p.total).toFixed(2),
      p.pagos?.[0]?.metodo || ''
    ])

    return [header, ...rows]
      .map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
      .join('\n')
  }
}

module.exports = ReporteService
