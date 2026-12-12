const test = require('node:test')
const assert = require('node:assert/strict')
const IAGateway = require('../services/ia/gateway')
const { getToolsForRole, executeToolForRole } = require('../services/ia/tools')
const { TRANSICIONES_PEDIDO, ROLES_TRANSICION } = require('../services/pedidoService')
const DemoPaymentProvider = require('../services/pagos/demoProvider')
const { round2, formatPEN } = require('../utils/moneda')

test('Utilidades monetarias PEN mantienen precisión de 2 decimales', () => {
  assert.equal(round2(0.1 + 0.2), 0.3)
  assert.equal(round2(18.555), 18.56)
  assert.equal(formatPEN(25), 'S/ 25.00')
})

test('Proveedor de pagos DEMO siempre marca esSimulado=true y estado SIMULADO', async () => {
  const demo = new DemoPaymentProvider()
  const res = await demo.procesarPago({ monto: 45.5, metodo: 'YAPE', pedidoCodigo: 'SM-0001' })
  assert.equal(res.esSimulado, true)
  assert.equal(res.estado, 'SIMULADO')
  assert.equal(res.proveedor, 'DEMO')
  assert.ok(res.comprobante.startsWith('SIM-SM-0001-'))
})

test('Transiciones de pedido y permisos por rol están correctamente separados', () => {
  assert.deepEqual(TRANSICIONES_PEDIDO.PENDIENTE_PAGO, ['CONFIRMADO', 'CANCELADO'])
  assert.deepEqual(TRANSICIONES_PEDIDO.CONFIRMADO, ['EN_PREPARACION', 'CANCELADO'])
  assert.ok(ROLES_TRANSICION.EN_PREPARACION.includes('CHEF'))
  assert.ok(!ROLES_TRANSICION.EN_PREPARACION.includes('MOZO'))
  assert.ok(ROLES_TRANSICION.ENTREGADO.includes('MOZO'))
  assert.ok(!ROLES_TRANSICION.ENTREGADO.includes('CHEF'))
})

test('Agente IA aísla herramientas por rol y bloquea invocaciones no autorizadas', async () => {
  const clientTools = getToolsForRole('CLIENTE').map((t) => t.name)
  assert.ok(clientTools.includes('consultarCartaDelDia'))
  assert.ok(clientTools.includes('agregarPlatoAlCarrito'))
  assert.ok(!clientTools.includes('consultarResumenVentas'))
  assert.ok(!clientTools.includes('consultarPedidosCocina'))

  const denied = await executeToolForRole('CLIENTE', 'consultarResumenVentas', { periodo: 'hoy' }, {})
  assert.equal(denied.ok, false)
  assert.match(denied.error, /no autorizada/i)
})

test('Gateway IA cae a modo demo si no hay API keys configuradas', async () => {
  const gw = new IAGateway({
    provider: 'openai',
    timeoutMs: 2000,
    cooldownMs: 5000,
    openai: { keys: [], model: 'gpt-4.1-mini' },
    groq: { keys: [], model: 'llama-3.3-70b-versatile' },
    gemini: { keys: [], model: 'gemini-2.5-flash' }
  })
  const res = await gw.generate({ systemPrompt: 'test', messages: [{ role: 'user', content: 'hola' }], tools: [] })
  assert.equal(res.fallbackDemo, true)
})

test('Gateway IA rota keys en 429 y hace fallback a otro proveedor', async () => {
  const originalFetch = global.fetch
  const llamadas = []

  global.fetch = async (url, opts) => {
    const auth = opts.headers.Authorization
    llamadas.push({ url, auth })
    if (url.includes('api.openai.com')) {
      return { ok: false, status: 429, json: async () => ({ error: 'rate limit' }) }
    }
    return {
      ok: true,
      status: 200,
      json: async () => ({
        choices: [{ message: { content: 'Respuesta desde Groq fallback', tool_calls: [] } }]
      })
    }
  }

  try {
    const gw = new IAGateway({
      provider: 'openai',
      timeoutMs: 2000,
      cooldownMs: 60000,
      openai: { keys: ['key-oai-1', 'key-oai-2'], model: 'gpt-4.1-mini' },
      groq: { keys: ['key-groq-1'], model: 'llama-3.3-70b-versatile' },
      gemini: { keys: [], model: 'gemini-2.5-flash' }
    })

    const res = await gw.generate({
      systemPrompt: 'test',
      messages: [{ role: 'user', content: 'hola' }],
      tools: []
    })

    assert.equal(res.provider, 'groq')
    assert.equal(res.text, 'Respuesta desde Groq fallback')
    // Intentó ambas keys de OpenAI antes de pasar a Groq
    assert.equal(llamadas.filter((c) => c.url.includes('api.openai.com')).length, 2)
    assert.equal(llamadas.filter((c) => c.url.includes('api.groq.com')).length, 1)
  } finally {
    global.fetch = originalFetch
  }
})

test('Gateway IA soporta failover hacia OpenRouter con headers requeridos', async () => {
  const originalFetch = global.fetch
  let headersRecibidos = null

  global.fetch = async (url, opts) => {
    if (url.includes('openrouter.ai')) {
      headersRecibidos = opts.headers
      return {
        ok: true,
        status: 200,
        json: async () => ({
          choices: [{ message: { content: 'Respuesta desde OpenRouter', tool_calls: [] } }]
        })
      }
    }
    return { ok: false, status: 429, json: async () => ({}) }
  }

  try {
    const gw = new IAGateway({
      provider: 'openai',
      timeoutMs: 2000,
      cooldownMs: 60000,
      openai: { keys: ['key-oai'], model: 'gpt-4.1-mini' },
      gemini: { keys: [], model: 'gemini-2.5-flash' },
      openrouter: { keys: ['key-or-1'], model: 'openai/gpt-4o-mini' },
      groq: { keys: [], model: 'llama-3.3-70b-versatile' }
    })
    const res = await gw.generate({
      systemPrompt: 'test',
      messages: [{ role: 'user', content: 'hola' }],
      tools: []
    })
    assert.equal(res.provider, 'openrouter')
    assert.equal(res.text, 'Respuesta desde OpenRouter')
    assert.equal(headersRecibidos['X-Title'], 'Sabores Milenarios')
  } finally {
    global.fetch = originalFetch
  }
})
