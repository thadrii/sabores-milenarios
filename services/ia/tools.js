const { z } = require('zod')
const CartaService = require('../cartaService')
const CarritoService = require('../carritoService')
const PromocionService = require('../promocionService')
const ResenaService = require('../resenaService')
const { PedidoService } = require('../pedidoService')
const MesaService = require('../mesaService')
const ReporteService = require('../reporteService')
const prisma = require('../../database/prisma')

const cartaService = new CartaService()
const carritoService = new CarritoService()
const promocionService = new PromocionService()
const resenaService = new ResenaService()
const pedidoService = new PedidoService()
const mesaService = new MesaService()
const reporteService = new ReporteService()

const TOOL_DEFINITIONS = {
  consultarCartaDelDia: {
    roles: ['CLIENTE', 'CHEF', 'MOZO', 'ADMIN'],
    description: 'Consulta los platos publicados en la carta de hoy con precios, disponibilidad, categorías y plato del día.',
    parameters: {
      type: 'object',
      properties: {
        categoria: { type: 'string', description: 'Filtro opcional de categoría (Entradas, Platos de Fondo, Bebidas, Postres)' },
        soloDisponibles: { type: 'boolean', description: 'Si true, excluye agotados' }
      }
    },
    schema: z.object({
      categoria: z.string().optional(),
      soloDisponibles: z.boolean().optional()
    }),
    execute: async (args) => {
      const carta = await cartaService.obtenerCartaPublicadaHoy()
      if (!carta) return { mensaje: 'No hay carta publicada para hoy.', platos: [] }
      let platos = carta.platos.map((cp) => ({
        platoId: cp.platoId,
        nombre: cp.plato.nombre,
        descripcion: cp.plato.descripcion,
        categoria: cp.plato.categoria.nombre,
        precio: Number(cp.precioDia),
        tiempoPrepMin: cp.plato.tiempoPrepMin,
        disponible: !cp.agotado && cp.cantidadDisponible > 0,
        cantidadDisponible: cp.cantidadDisponible,
        esPlatoDelDia: cp.esPlatoDelDia,
        etiquetas: cp.plato.etiquetas,
        imagenUrl: cp.plato.imagenUrl
      }))
      if (args.categoria) {
        const cat = args.categoria.toLowerCase()
        platos = platos.filter((p) => p.categoria.toLowerCase().includes(cat))
      }
      if (args.soloDisponibles !== false) {
        platos = platos.filter((p) => p.disponible)
      }
      return { tituloCarta: carta.titulo, platos }
    }
  },

  consultarDetallePlato: {
    roles: ['CLIENTE', 'CHEF', 'MOZO', 'ADMIN'],
    description: 'Obtiene ingredientes, alérgenos, tiempo de preparación y descripción de un plato por nombre o ID.',
    parameters: {
      type: 'object',
      properties: {
        nombreOId: { type: 'string', description: 'Nombre parcial o ID del plato' }
      },
      required: ['nombreOId']
    },
    schema: z.object({ nombreOId: z.string().min(1) }),
    execute: async ({ nombreOId }) => {
      const plato = await prisma.plato.findFirst({
        where: {
          OR: [
            { id: nombreOId },
            { nombre: { contains: nombreOId, mode: 'insensitive' } }
          ]
        },
        include: { categoria: true }
      })
      if (!plato) return { encontrado: false, mensaje: 'No encontré ese plato en la carta.' }
      return {
        encontrado: true,
        platoId: plato.id,
        nombre: plato.nombre,
        categoria: plato.categoria.nombre,
        descripcion: plato.descripcion,
        precioBase: Number(plato.precioBase),
        ingredientes: plato.ingredientes,
        alergenos: plato.alergenos,
        tiempoPrepMin: plato.tiempoPrepMin,
        recomendadoChef: plato.recomendadoChef
      }
    }
  },

  consultarPromociones: {
    roles: ['CLIENTE', 'ADMIN'],
    description: 'Lista las promociones y códigos de descuento vigentes hoy.',
    parameters: { type: 'object', properties: {} },
    schema: z.object({}),
    execute: async () => {
      const promos = await promocionService.listarVigentes()
      return promos.map((p) => ({
        codigo: p.codigo,
        nombre: p.nombre,
        descripcion: p.descripcion,
        tipo: p.tipo,
        valor: Number(p.valor),
        montoMinimo: Number(p.montoMinimo)
      }))
    }
  },

  consultarResenas: {
    roles: ['CLIENTE', 'ADMIN'],
    description: 'Consulta la calificación promedio del restaurante y comentarios recientes de clientes.',
    parameters: { type: 'object', properties: {} },
    schema: z.object({}),
    execute: async () => {
      const info = await resenaService.listarResenas()
      return {
        total: info.total,
        promedioGeneral: info.promedioGeneral,
        ultimas: info.resenas.slice(0, 4).map((r) => ({
          calificacion: r.calificacionGeneral,
          comentario: r.comentario
        }))
      }
    }
  },

  consultarCarrito: {
    roles: ['CLIENTE'],
    description: 'Consulta los platos actualmente en el carrito de la mesa del cliente y el subtotal.',
    parameters: { type: 'object', properties: {} },
    schema: z.object({}),
    execute: async (_args, ctx) => {
      if (!ctx.sesionCliente) return { error: 'Sin sesión de mesa activa' }
      return carritoService.obtenerCarrito(ctx.sesionCliente.id)
    }
  },

  agregarPlatoAlCarrito: {
    roles: ['CLIENTE'],
    description: 'Agrega un plato disponible al carrito real de la mesa del cliente.',
    parameters: {
      type: 'object',
      properties: {
        nombrePlato: { type: 'string', description: 'Nombre del plato a agregar' },
        cantidad: { type: 'integer', description: 'Cantidad entera positiva (default 1)' },
        observaciones: { type: 'string', description: 'Observación opcional (ej: sin picante)' }
      },
      required: ['nombrePlato']
    },
    schema: z.object({
      nombrePlato: z.string().min(1),
      cantidad: z.number().int().positive().max(20).optional().default(1),
      observaciones: z.string().max(150).optional()
    }),
    execute: async ({ nombrePlato, cantidad, observaciones }, ctx) => {
      if (!ctx.sesionCliente) return { ok: false, mensaje: 'No hay sesión de mesa activa' }
      const plato = await prisma.plato.findFirst({
        where: { nombre: { contains: nombrePlato, mode: 'insensitive' }, activo: true }
      })
      if (!plato) return { ok: false, mensaje: `No encontré "${nombrePlato}" en la carta.` }

      const carrito = await carritoService.agregarItem(ctx.sesionCliente.id, {
        platoId: plato.id,
        cantidad,
        observaciones: observaciones || ''
      })

      if (ctx.io) {
        ctx.io.to(`sesion:${ctx.sesionCliente.id}`).emit('carritoActualizado', carrito)
      }

      return {
        ok: true,
        platoAgregado: plato.nombre,
        cantidad,
        subtotal: carrito.subtotal,
        total: carrito.total,
        carrito
      }
    }
  },

  actualizarCantidadCarrito: {
    roles: ['CLIENTE'],
    description: 'Actualiza la cantidad de un plato ya existente en el carrito.',
    parameters: {
      type: 'object',
      properties: {
        nombrePlato: { type: 'string' },
        cantidad: { type: 'integer', description: 'Nueva cantidad (0 para eliminar)' }
      },
      required: ['nombrePlato', 'cantidad']
    },
    schema: z.object({
      nombrePlato: z.string().min(1),
      cantidad: z.number().int().min(0).max(20)
    }),
    execute: async ({ nombrePlato, cantidad }, ctx) => {
      if (!ctx.sesionCliente) return { ok: false, mensaje: 'Sin sesión de mesa' }
      const carritoActual = await carritoService.obtenerCarrito(ctx.sesionCliente.id)
      const item = carritoActual.items.find((i) =>
        i.nombre.toLowerCase().includes(nombrePlato.toLowerCase())
      )
      if (!item) return { ok: false, mensaje: `"${nombrePlato}" no está en tu carrito.` }

      const carrito = await carritoService.actualizarItem(ctx.sesionCliente.id, item.id, { cantidad })
      if (ctx.io) {
        ctx.io.to(`sesion:${ctx.sesionCliente.id}`).emit('carritoActualizado', carrito)
      }
      return { ok: true, carrito }
    }
  },

  eliminarPlatoDelCarrito: {
    roles: ['CLIENTE'],
    description: 'Elimina un plato del carrito del cliente.',
    parameters: {
      type: 'object',
      properties: {
        nombrePlato: { type: 'string' }
      },
      required: ['nombrePlato']
    },
    schema: z.object({ nombrePlato: z.string().min(1) }),
    execute: async ({ nombrePlato }, ctx) => {
      if (!ctx.sesionCliente) return { ok: false, mensaje: 'Sin sesión de mesa' }
      const carritoActual = await carritoService.obtenerCarrito(ctx.sesionCliente.id)
      const item = carritoActual.items.find((i) =>
        i.nombre.toLowerCase().includes(nombrePlato.toLowerCase())
      )
      if (!item) return { ok: false, mensaje: `"${nombrePlato}" no estaba en tu carrito.` }

      const carrito = await carritoService.eliminarItem(ctx.sesionCliente.id, item.id)
      if (ctx.io) {
        ctx.io.to(`sesion:${ctx.sesionCliente.id}`).emit('carritoActualizado', carrito)
      }
      return { ok: true, carrito }
    }
  },

  consultarEstadoPedido: {
    roles: ['CLIENTE'],
    description: 'Consulta el estado actual de los pedidos realizados por esta mesa/sesión.',
    parameters: { type: 'object', properties: {} },
    schema: z.object({}),
    execute: async (_args, ctx) => {
      if (!ctx.sesionCliente) return []
      const pedidos = await pedidoService.listarPedidosPorSesion(ctx.sesionCliente.id)
      return pedidos.map((p) => ({
        codigo: p.codigo,
        estadoPedido: p.estadoPedido,
        estadoPago: p.estadoPago,
        total: Number(p.total),
        tiempoEstimado: p.tiempoEstimado,
        platos: p.detalles.map((d) => `${d.cantidad}x ${d.nombrePlato}`)
      }))
    }
  },

  // --- Herramientas CHEF ---
  consultarPedidosCocina: {
    roles: ['CHEF', 'ADMIN'],
    description: 'Lista los pedidos activos en cocina (confirmados y en preparación) con observaciones.',
    parameters: { type: 'object', properties: {} },
    schema: z.object({}),
    execute: async () => {
      const pedidos = await pedidoService.listarCocina()
      return pedidos.map((p) => ({
        codigo: p.codigo,
        mesa: p.mesa.codigo,
        estadoPedido: p.estadoPedido,
        observaciones: p.observaciones,
        detalles: p.detalles.map((d) => ({
          cantidad: d.cantidad,
          plato: d.nombrePlato,
          observaciones: d.observaciones
        }))
      }))
    }
  },

  // --- Herramientas MOZO ---
  consultarPedidosListos: {
    roles: ['MOZO', 'ADMIN'],
    description: 'Lista los pedidos listos para recoger en cocina y los asignados en camino.',
    parameters: { type: 'object', properties: {} },
    schema: z.object({}),
    execute: async () => {
      const pedidos = await pedidoService.listarMozo()
      return pedidos
        .filter((p) => ['LISTO', 'ASIGNADO_A_MOZO'].includes(p.estadoPedido))
        .map((p) => ({
          codigo: p.codigo,
          mesa: p.mesa.codigo,
          estadoPedido: p.estadoPedido,
          total: Number(p.total)
        }))
    }
  },

  consultarEstadoMesas: {
    roles: ['MOZO', 'ADMIN'],
    description: 'Consulta el estado de todas las mesas y cuáles están llamando al mozo.',
    parameters: { type: 'object', properties: {} },
    schema: z.object({}),
    execute: async () => {
      const mesas = await mesaService.getAll()
      return mesas.map((m) => ({
        codigo: m.codigo,
        piso: m.piso,
        estado: m.estado,
        llamandoMozo: m.llamandoMozo,
        motivoLlamado: m.motivoLlamado
      }))
    }
  },

  // --- Herramientas ADMIN ---
  consultarResumenVentas: {
    roles: ['ADMIN'],
    description: 'Consulta KPIs de ventas, ingresos, pedidos, platos más vendidos y calificación promedio.',
    parameters: {
      type: 'object',
      properties: {
        periodo: { type: 'string', enum: ['hoy', '7d', '30d', 'todo'] }
      }
    },
    schema: z.object({
      periodo: z.enum(['hoy', '7d', '30d', 'todo']).optional().default('hoy')
    }),
    execute: async ({ periodo }) => {
      return reporteService.obtenerResumenDashboard(periodo)
    }
  }
}

function getToolsForRole(rol) {
  return Object.entries(TOOL_DEFINITIONS)
    .filter(([, def]) => def.roles.includes(rol))
    .map(([name, def]) => ({
      name,
      description: def.description,
      parameters: def.parameters
    }))
}

async function executeToolForRole(rol, name, rawArgs, ctx) {
  const def = TOOL_DEFINITIONS[name]
  if (!def || !def.roles.includes(rol)) {
    return {
      ok: false,
      error: `Herramienta "${name}" no autorizada para el rol ${rol}`
    }
  }
  const parsed = def.schema.safeParse(rawArgs || {})
  if (!parsed.success) {
    return {
      ok: false,
      error: 'Argumentos inválidos: ' + parsed.error.issues.map((i) => i.message).join(', ')
    }
  }
  return def.execute(parsed.data, ctx)
}

module.exports = {
  TOOL_DEFINITIONS,
  getToolsForRole,
  executeToolForRole
}
