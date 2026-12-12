const express = require('express')
const fs = require('fs')
const path = require('path')
const http = require('http')
const cors = require('cors')
const helmet = require('helmet')
const socketIo = require('socket.io')

const config = require('./config')
const prisma = require('./database/prisma')
const { getPaymentStatusInfo } = require('./services/pagos')
const { gateway } = require('./services/ia/agenteService')

const authRouter = require('./routers/authRouter')
const usuarioRouter = require('./routers/usuarioRouter')
const mesaRouter = require('./routers/mesaRouter')
const platoRouter = require('./routers/platoRouter')
const cartaRouter = require('./routers/cartaRouter')
const carritoRouter = require('./routers/carritoRouter')
const pedidoRouter = require('./routers/pedidoRouter')
const pagoRouter = require('./routers/pagoRouter')
const resenaRouter = require('./routers/resenaRouter')
const promocionRouter = require('./routers/promocionRouter')
const dashboardRouter = require('./routers/dashboardRouter')
const asistenteRouter = require('./routers/asistenteRouter')

const app = express()
app.disable('x-powered-by')

const server = http.createServer(app)
const io = socketIo(server, {
  cors: {
    origin: config.isProduction ? [config.appUrl] : '*',
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE']
  }
})
require('./socket')(io)

app.set('io', io)

app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false
  })
)
app.use(
  cors({
    origin: config.isProduction ? [config.appUrl] : true,
    credentials: true
  })
)
app.use(express.json({ limit: '1mb' }))
app.use(express.urlencoded({ extended: true }))

// Endpoint de salud para Render y monitoreo
app.get('/api/health', async (_req, res) => {
  let dbConectada = false
  let dbError = null
  try {
    await prisma.$queryRaw`SELECT 1`
    dbConectada = true
  } catch (err) {
    dbError = err.message
  }

  const status = dbConectada ? 200 : 503
  res.status(status).json({
    servicio: 'Sabores Milenarios API',
    estado: dbConectada ? 'OK' : 'DEGRADADO',
    entorno: config.nodeEnv,
    zonaHoraria: config.timeZone,
    baseDatos: { conectada: dbConectada, error: dbError },
    pagos: getPaymentStatusInfo(),
    ia: gateway.getStatus(),
    timestamp: new Date().toISOString()
  })
})

// Rutas API REST
app.use('/auth', authRouter)
app.use('/api/usuarios', usuarioRouter)
app.use('/api/mesas', mesaRouter)
app.use('/api/platos', platoRouter)
app.use('/api/cartas', cartaRouter)
app.use('/api/carrito', carritoRouter)
app.use('/api/pedidos', pedidoRouter)
app.use('/api/pagos', pagoRouter)
app.use('/api/resenas', resenaRouter)
app.use('/api/promociones', promocionRouter)
app.use('/api/dashboard', dashboardRouter)
app.use('/api/asistente', asistenteRouter)

// Servir frontend React compilado (mismo dominio)
const clientDist = path.join(__dirname, 'client', 'dist')
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist))
  app.get(/^\/(?!api\/|auth\/|socket\.io\/).*/, (_req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'))
  })
}

if (require.main === module) {
  server.listen(config.port, '0.0.0.0', () => {
    console.log(`Sabores Milenarios ejecutándose en http://0.0.0.0:${config.port} (${config.nodeEnv})`)
  })
}

module.exports = { app, server, io }
