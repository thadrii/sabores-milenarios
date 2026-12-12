const IAGateway = require('./gateway')
const { getToolsForRole, executeToolForRole } = require('./tools')
const prisma = require('../../database/prisma')

const gateway = new IAGateway()

function buildSystemPrompt(rol, mesaCodigo) {
  const base = [
    'Eres el asistente inteligente oficial del restaurante peruano "Sabores Milenarios".',
    'Responde en español, con calidez, claridad y concisión (sin respuestas robóticas ni extensas).',
    'Los precios se expresan en soles peruanos (S/ XX.XX).',
    'REGLA CRÍTICA: Nunca inventes platos, precios, ingredientes, promociones ni existencias. Usa SIEMPRE las herramientas disponibles para consultar datos reales.',
    'Si no conoces un dato, dilo honestamente.'
  ]

  if (rol === 'CLIENTE') {
    base.push(`Estás atendiendo a un cliente en la mesa ${mesaCodigo || 'del restaurante'}.`)
    base.push('Puedes recomendar platos de la carta del día, explicar ingredientes/alérgenos, revisar su carrito y agregar/modificar productos en su carrito cuando lo pida.')
    base.push('Cuando el cliente te pida agregar platos o confirme/acepte una recomendación (ej: "sí", "agrégalo", "ponlo", "quiero eso"), DEBES invocar la herramienta agregarPlatoAlCarrito con el nombre exacto del plato y la cantidad, e informar el nuevo subtotal.')
    base.push('NUNCA confirmes pedidos ni apruebes pagos por tu cuenta; indica al cliente que puede revisar su carrito y proceder al pago.')
  } else if (rol === 'CHEF') {
    base.push('Estás asistiendo al Chef en cocina. Resume pedidos activos, observaciones y tiempos de preparación.')
  } else if (rol === 'MOZO') {
    base.push('Estás asistiendo al Mozo. Informa sobre pedidos listos, estado de mesas y solicitudes de atención.')
  } else if (rol === 'ADMIN') {
    base.push('Estás asistiendo al Administrador. Ayuda con resúmenes de ventas, disponibilidad de carta y reportes.')
  }

  return base.join('\n')
}

class AgenteService {
  async ejecutarModoDemo(mensajeUsuario, rol, ctx) {
    const texto = String(mensajeUsuario || '').toLowerCase()
    const accionesEjecutadas = []
    let productosRecomendados = []
    let carritoActualizado = null

    if (rol === 'CLIENTE') {
      // Intento de agregar al carrito en modo demo si dice "agrega" / "añade" / "quiero"
      const cartaRes = await executeToolForRole('CLIENTE', 'consultarCartaDelDia', { soloDisponibles: true }, ctx)
      const platos = cartaRes.platos || []

      if (/(agrega|añade|pon|quiero pedir|dame)/.test(texto) && ctx.sesionCliente) {
        const puntuados = platos
          .map((p) => {
            const nombreLower = p.nombre.toLowerCase()
            // Coincidencia exacta del nombre completo (sin paréntesis de volumen/peso)
            const nombreBase = nombreLower.replace(/\s*\([^)]*\)/g, '').trim()
            if (texto.includes(nombreBase)) {
              return { plato: p, score: 100 + nombreBase.length }
            }
            const palabras = nombreBase.split(/\s+/).filter((w) => w.length > 3)
            const hits = palabras.filter((w) => texto.includes(w))
            // Exigir al menos 2 palabras coincidentes si el nombre tiene 2+ palabras relevantes
            const minimo = palabras.length >= 2 ? 2 : 1
            return {
              plato: p,
              score: hits.length >= minimo ? hits.length * 10 : 0
            }
          })
          .filter((x) => x.score > 0)
          .sort((a, b) => b.score - a.score)

        const encontrados = puntuados.map((x) => x.plato)

        if (encontrados.length > 0) {
          const agregados = []
          for (const p of encontrados.slice(0, 3)) {
            const res = await executeToolForRole('CLIENTE', 'agregarPlatoAlCarrito', {
              nombrePlato: p.nombre,
              cantidad: 1
            }, ctx)
            if (res.ok) {
              agregados.push(p.nombre)
              carritoActualizado = res.carrito
              accionesEjecutadas.push({ herramienta: 'agregarPlatoAlCarrito', resultado: { ok: true, plato: p.nombre } })
            }
          }
          if (agregados.length > 0) {
            return {
              mensaje: `[Modo Demostración] Agregué ${agregados.join(' y ')} a tu carrito. Tu subtotal actual es S/ ${Number(carritoActualizado.subtotal).toFixed(2)}.`,
              productosRecomendados: encontrados.slice(0, 3),
              accionesEjecutadas,
              carritoActualizado,
              modoDemo: true,
              proveedorUsado: 'demo'
            }
          }
        }
      }

      // Recomendación filtrada en modo demo
      let filtrados = [...platos]
      if (/(rapido|rápido|apuro|pronto)/.test(texto)) {
        filtrados.sort((a, b) => a.tiempoPrepMin - b.tiempoPrepMin)
      } else if (/(barato|economico|económico|presupuesto)/.test(texto)) {
        filtrados.sort((a, b) => a.precio - b.precio)
      } else if (/(bebida|tomar|sed|refresco|chicha)/.test(texto)) {
        filtrados = filtrados.filter((p) => p.categoria.toLowerCase().includes('bebida'))
      } else if (/(postre|dulce)/.test(texto)) {
        filtrados = filtrados.filter((p) => p.categoria.toLowerCase().includes('postre'))
      } else if (/(entrada|picar|compartir)/.test(texto)) {
        filtrados = filtrados.filter((p) => p.categoria.toLowerCase().includes('entrada'))
      }

      productosRecomendados = filtrados.slice(0, 3)
      const listaTxt = productosRecomendados
        .map((p) => `${p.nombre} (S/ ${p.precio.toFixed(2)})`)
        .join(', ')

      return {
        mensaje: productosRecomendados.length > 0
          ? `[Modo Demostración] Te sugiero probar de nuestra carta de hoy: ${listaTxt}. ¿Deseas que agregue alguno a tu carrito?`
          : '[Modo Demostración] Hoy tenemos nuestra carta peruana disponible. ¿Buscas entradas, platos de fondo, bebidas o postres?',
        productosRecomendados,
        accionesEjecutadas,
        carritoActualizado,
        modoDemo: true,
        proveedorUsado: 'demo'
      }
    }

    if (rol === 'CHEF') {
      const pedidos = await executeToolForRole('CHEF', 'consultarPedidosCocina', {}, ctx)
      return {
        mensaje: `[Modo Demostración] Hay ${pedidos.length} pedido(s) activos en cocina.`,
        productosRecomendados: [],
        accionesEjecutadas: [{ herramienta: 'consultarPedidosCocina', total: pedidos.length }],
        carritoActualizado: null,
        modoDemo: true,
        proveedorUsado: 'demo'
      }
    }

    if (rol === 'MOZO') {
      const listos = await executeToolForRole('MOZO', 'consultarPedidosListos', {}, ctx)
      const mesas = await executeToolForRole('MOZO', 'consultarEstadoMesas', {}, ctx)
      const llamando = mesas.filter((m) => m.llamandoMozo).map((m) => m.codigo)
      return {
        mensaje: `[Modo Demostración] Pedidos listos/en camino: ${listos.length}. Mesas llamando: ${llamando.length > 0 ? llamando.join(', ') : 'ninguna'}.`,
        productosRecomendados: [],
        accionesEjecutadas: [],
        carritoActualizado: null,
        modoDemo: true,
        proveedorUsado: 'demo'
      }
    }

    const resumen = await executeToolForRole('ADMIN', 'consultarResumenVentas', { periodo: 'hoy' }, ctx)
    return {
      mensaje: `[Modo Demostración] Resumen de hoy: S/ ${Number(resumen.kpis?.ingresosTotales || 0).toFixed(2)} en ingresos y ${resumen.kpis?.pedidosRecibidos || 0} pedido(s).`,
      productosRecomendados: [],
      accionesEjecutadas: [],
      carritoActualizado: null,
      modoDemo: true,
      proveedorUsado: 'demo'
    }
  }

  async conversar({ mensaje, rol, sesionCliente = null, usuario = null, io = null, historial = [] }) {
    const ctx = { sesionCliente, usuario, io }
    const tools = getToolsForRole(rol)
    const systemPrompt = buildSystemPrompt(rol, sesionCliente?.mesa?.codigo)

    const mensajes = [
      ...historial.slice(-6).map((h) => ({
        role: h.emisor === 'ASISTENTE' ? 'assistant' : 'user',
        content: h.contenido
      })),
      { role: 'user', content: mensaje }
    ]

    const accionesEjecutadas = []
    let productosRecomendados = []
    let carritoActualizado = null
    let modoDemo = false
    let proveedorUsado = 'demo'
    let respuestaFinal = ''

    for (let ronda = 0; ronda < 4; ronda++) {
      const gen = await gateway.generate({ systemPrompt, messages: mensajes, tools })
      if (gen.fallbackDemo) {
        const demo = await this.ejecutarModoDemo(mensaje, rol, ctx)
        respuestaFinal = demo.mensaje
        productosRecomendados = demo.productosRecomendados
        accionesEjecutadas.push(...demo.accionesEjecutadas)
        carritoActualizado = demo.carritoActualizado
        modoDemo = true
        proveedorUsado = 'demo'
        break
      }

      proveedorUsado = `${gen.provider}:${gen.model}`

      if (!gen.toolCalls || gen.toolCalls.length === 0) {
        respuestaFinal = gen.text || '¿En qué más puedo ayudarte hoy en Sabores Milenarios?'
        break
      }

      const resultadosTexto = []
      for (const tc of gen.toolCalls) {
        const result = await executeToolForRole(rol, tc.name, tc.arguments, ctx)
        accionesEjecutadas.push({ herramienta: tc.name, argumentos: tc.arguments })

        if (tc.name === 'consultarCartaDelDia' && Array.isArray(result.platos)) {
          productosRecomendados = result.platos.slice(0, 3)
        }
        if (result?.carrito) {
          carritoActualizado = result.carrito
        }

        resultadosTexto.push(`Resultado de ${tc.name}: ${JSON.stringify(result)}`)
      }

      mensajes.push({
        role: 'assistant',
        content: gen.text || `Ejecuté herramientas: ${gen.toolCalls.map((t) => t.name).join(', ')}`
      })
      mensajes.push({
        role: 'user',
        content: `[Resultados de herramientas del sistema]\n${resultadosTexto.join('\n')}\nCon base únicamente en estos datos reales, responde al usuario.`
      })
    }

    if (!respuestaFinal) {
      const demo = await this.ejecutarModoDemo(mensaje, rol, ctx)
      respuestaFinal = demo.mensaje
      modoDemo = true
    }

    // Persistir conversación de forma segura (sin bloquear respuesta si falla)
    try {
      const conv = await prisma.conversacionIA.create({
        data: {
          rolContexto: rol,
          sesionClienteId: sesionCliente?.id || null,
          usuarioId: usuario?.id || null,
          mensajes: {
            create: [
              { emisor: 'USUARIO', contenido: mensaje },
              {
                emisor: 'ASISTENTE',
                contenido: respuestaFinal,
                herramientasJson: accionesEjecutadas,
                proveedor: proveedorUsado
              }
            ]
          }
        }
      })
      void conv
    } catch (_e) {
      // No interrumpir al usuario por logging
    }

    return {
      mensaje: respuestaFinal,
      productosRecomendados,
      accionesEjecutadas,
      carritoActualizado,
      modoDemo,
      proveedorUsado
    }
  }
}

module.exports = { AgenteService, gateway }
