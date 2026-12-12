require('dotenv').config()
const fs = require('fs')
const path = require('path')
const bcrypt = require('bcrypt')
const prisma = require('../database/prisma')

function getFechaLimaDate() {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Lima',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  })
  const isoDate = formatter.format(new Date()) // YYYY-MM-DD
  return new Date(`${isoDate}T00:00:00.000Z`)
}

const CATEGORIAS_SEED = [
  { nombre: 'Entradas', slug: 'entradas', orden: 1 },
  { nombre: 'Platos de Fondo', slug: 'platos-de-fondo', orden: 2 },
  { nombre: 'Bebidas', slug: 'bebidas', orden: 3 },
  { nombre: 'Postres', slug: 'postres', orden: 4 }
]

const PLATOS_SEED = [
  {
    nombre: 'Ceviche Clásico',
    descripcion: 'Pesca del día marinada al instante en limón sutil, ají limo, cebolla roja, camote glaseado y cancha chulpi.',
    precioBase: 38.0,
    categoriaSlug: 'platos-de-fondo',
    imagenUrl: '/images/platos/ceviche-clasico.jpg',
    ingredientes: ['Pescado blanco fresco', 'Limón sutil', 'Cebolla roja', 'Ají limo', 'Camote amarillo', 'Cancha serrana', 'Culantro'],
    alergenos: ['Pescado'],
    etiquetas: ['recomendado', 'favorito', 'fresco', 'rapido', 'tradicional'],
    tiempoPrepMin: 10,
    recomendadoChef: true,
    esPlatoDelDia: true,
    cantidadDisponible: 25
  },
  {
    nombre: 'Lomo Saltado',
    descripcion: 'Trozos de lomo fino flambeados al wok con cebolla, tomate, sillao, vinagre tinto, papas amarillas fritas y arroz graneado.',
    precioBase: 36.0,
    categoriaSlug: 'platos-de-fondo',
    imagenUrl: '/images/platos/lomo-saltado.jpg',
    ingredientes: ['Lomo fino de res', 'Cebolla roja', 'Tomate', 'Sillao', 'Papas amarillas', 'Arroz blanco', 'Culantro'],
    alergenos: ['Soya'],
    etiquetas: ['mas_vendido', 'favorito', 'abundante', 'carne', 'tradicional'],
    tiempoPrepMin: 15,
    recomendadoChef: true,
    esPlatoDelDia: false,
    cantidadDisponible: 30
  },
  {
    nombre: 'Ají de Gallina',
    descripcion: 'Pechuga deshilachada en cremosa salsa de ají amarillo, pan remojado, nueces, queso parmesano, papa amarilla y arroz.',
    precioBase: 28.0,
    categoriaSlug: 'platos-de-fondo',
    imagenUrl: '/images/platos/aji-de-gallina.jpg',
    ingredientes: ['Pechuga de gallina', 'Ají amarillo', 'Leche evaporada', 'Nueces', 'Queso parmesano', 'Papa amarilla', 'Aceituna botija'],
    alergenos: ['Lácteos', 'Frutos secos', 'Gluten'],
    etiquetas: ['tradicional', 'economico', 'suave'],
    tiempoPrepMin: 12,
    recomendadoChef: false,
    esPlatoDelDia: false,
    cantidadDisponible: 22
  },
  {
    nombre: 'Arroz con Pollo',
    descripcion: 'Arroz verde aromático al culantro y chicha de jora con presa dorada, papa a la huancaína y salsa criolla.',
    precioBase: 28.0,
    categoriaSlug: 'platos-de-fondo',
    imagenUrl: '/images/platos/arroz-con-pollo.jpg',
    ingredientes: ['Pollo', 'Arroz', 'Culantro', 'Espinaca', 'Ají amarillo', 'Arvejas', 'Zanahoria', 'Salsa criolla'],
    alergenos: ['Lácteos'],
    etiquetas: ['abundante', 'tradicional', 'economico'],
    tiempoPrepMin: 14,
    recomendadoChef: false,
    esPlatoDelDia: false,
    cantidadDisponible: 24
  },
  {
    nombre: 'Causa Limeña',
    descripcion: 'Suave masa de papa amarilla prensada con ají amarillo y limón, rellena de pollo deshilachado, palta y mayonesa de la casa.',
    precioBase: 18.0,
    categoriaSlug: 'entradas',
    imagenUrl: '/images/platos/causa-limena.jpg',
    ingredientes: ['Papa amarilla', 'Ají amarillo', 'Limón', 'Pollo', 'Palta', 'Mayonesa artesanal'],
    alergenos: ['Huevo'],
    etiquetas: ['recomendado', 'rapido', 'ligero', 'frio', 'tradicional'],
    tiempoPrepMin: 8,
    recomendadoChef: true,
    esPlatoDelDia: false,
    cantidadDisponible: 20
  },
  {
    nombre: 'Anticuchos de Corazón',
    descripcion: 'Dos brochetas de corazón de res maceradas en ají panca y especias, a la parrilla con papa dorada, choclo y ají carretillero.',
    precioBase: 26.0,
    categoriaSlug: 'entradas',
    imagenUrl: '/images/platos/anticuchos.jpg',
    ingredientes: ['Corazón de res', 'Ají panca', 'Vinagre', 'Ajo', 'Papa dorada', 'Choclo'],
    alergenos: [],
    etiquetas: ['compartir', 'parrilla', 'tradicional', 'mas_vendido'],
    tiempoPrepMin: 12,
    recomendadoChef: false,
    esPlatoDelDia: false,
    cantidadDisponible: 18
  },
  {
    nombre: 'Tequeños de Queso Andino',
    descripcion: 'Seis crujientes tequeños rellenos de queso andino fundido acompañados de guacamole fresco.',
    precioBase: 16.0,
    categoriaSlug: 'entradas',
    imagenUrl: '/images/platos/tequenos.jpg',
    ingredientes: ['Masa wantán', 'Queso fresco andino', 'Palta', 'Limón', 'Tomate'],
    alergenos: ['Gluten', 'Lácteos'],
    etiquetas: ['rapido', 'compartir', 'economico', 'vegetariano'],
    tiempoPrepMin: 7,
    recomendadoChef: false,
    esPlatoDelDia: false,
    cantidadDisponible: 30
  },
  {
    nombre: 'Chicha Morada (500 ml)',
    descripcion: 'Maíz morado hervido lentamente con piña, manzana, canela, clavo de olor y un toque de limón fresco.',
    precioBase: 9.0,
    categoriaSlug: 'bebidas',
    imagenUrl: '/images/platos/chicha-morada.jpg',
    ingredientes: ['Maíz morado', 'Piña', 'Manzana', 'Canela', 'Clavo de olor', 'Limón'],
    alergenos: [],
    etiquetas: ['rapido', 'frio', 'bebida', 'tradicional', 'favorito'],
    tiempoPrepMin: 2,
    recomendadoChef: false,
    esPlatoDelDia: false,
    cantidadDisponible: 40
  },
  {
    nombre: 'Inca Kola 500 ml',
    descripcion: 'Bebida gaseosa nacional bien helada en botella personal.',
    precioBase: 7.0,
    categoriaSlug: 'bebidas',
    imagenUrl: '/images/platos/inca-kola.jpg',
    ingredientes: ['Agua carbonatada', 'Azúcar', 'Esencia de hierba luisa'],
    alergenos: [],
    etiquetas: ['rapido', 'frio', 'bebida'],
    tiempoPrepMin: 1,
    recomendadoChef: false,
    esPlatoDelDia: false,
    cantidadDisponible: 50
  },
  {
    nombre: 'Maracuyá Sour sin Alcohol',
    descripcion: 'Refrescante cóctel virgen de pulpa natural de maracuyá, limón y jarabe de goma.',
    precioBase: 14.0,
    categoriaSlug: 'bebidas',
    imagenUrl: '/images/platos/maracuya-sour.jpg',
    ingredientes: ['Pulpa de maracuyá', 'Limón', 'Jarabe de goma', 'Hielo'],
    alergenos: [],
    etiquetas: ['nuevo', 'rapido', 'frio', 'bebida'],
    tiempoPrepMin: 3,
    recomendadoChef: false,
    esPlatoDelDia: false,
    cantidadDisponible: 25
  },
  {
    nombre: 'Suspiro a la Limeña',
    descripcion: 'Clásico manjar blanco artesanal coronado con suave merengue al oporto y canela molida.',
    precioBase: 15.0,
    categoriaSlug: 'postres',
    imagenUrl: '/images/platos/suspiro-limena.jpg',
    ingredientes: ['Leche evaporada', 'Leche condensada', 'Yemas de huevo', 'Oporto', 'Canela'],
    alergenos: ['Lácteos', 'Huevo'],
    etiquetas: ['dulce', 'postre', 'tradicional', 'recomendado'],
    tiempoPrepMin: 4,
    recomendadoChef: true,
    esPlatoDelDia: false,
    cantidadDisponible: 16
  },
  {
    nombre: 'Mazamorra Morada con Arroz con Leche',
    descripcion: 'El clásico combinado limeño servido tibio con pasas, guindones y canela en polvo.',
    precioBase: 12.0,
    categoriaSlug: 'postres',
    imagenUrl: '/images/platos/mazamorra-combinado.jpg',
    ingredientes: ['Maíz morado', 'Arroz', 'Leche', 'Fruta seca', 'Canela'],
    alergenos: ['Lácteos'],
    etiquetas: ['dulce', 'postre', 'tradicional', 'nuevo'],
    tiempoPrepMin: 4,
    recomendadoChef: false,
    esPlatoDelDia: false,
    cantidadDisponible: 18
  }
]

async function seedUsuarios() {
  const allowDemo = process.env.NODE_ENV !== 'production' || process.env.ALLOW_DEMO_SEED === 'true'
  if (!allowDemo) {
    console.log('[Seed] Omitiendo usuarios demo (producción sin ALLOW_DEMO_SEED=true)')
    return
  }

  const hash = await bcrypt.hash('12345', 10)
  const usuarios = [
    { nombre: 'Administrador General', email: 'admin@saboresmilenarios.pe', rol: 'ADMIN' },
    { nombre: 'Chef Gastón Quispe', email: 'chef@saboresmilenarios.pe', rol: 'CHEF' },
    { nombre: 'Mozo Mateo Paredes', email: 'mozo@saboresmilenarios.pe', rol: 'MOZO' }
  ]

  for (const u of usuarios) {
    await prisma.usuario.upsert({
      where: { email: u.email },
      update: { nombre: u.nombre, rol: u.rol, activo: true },
      create: {
        nombre: u.nombre,
        email: u.email,
        passwordHash: hash,
        rol: u.rol,
        activo: true
      }
    })
  }
}

async function seedMesas() {
  for (let i = 1; i <= 12; i++) {
    const codigo = `MESA-${String(i).padStart(2, '0')}`
    await prisma.mesa.upsert({
      where: { codigo },
      update: {},
      create: {
        codigo,
        numero: i,
        piso: i <= 6 ? 1 : 2,
        capacidad: i % 3 === 0 ? 6 : 4,
        estado: 'LIBRE',
        llamandoMozo: false
      }
    })
  }
}

async function seedCategoriasYPlatos() {
  const categoriaMap = {}
  for (const cat of CATEGORIAS_SEED) {
    const saved = await prisma.categoria.upsert({
      where: { slug: cat.slug },
      update: { nombre: cat.nombre, orden: cat.orden },
      create: cat
    })
    categoriaMap[cat.slug] = saved
  }

  const platosGuardados = []
  for (const p of PLATOS_SEED) {
    const cat = categoriaMap[p.categoriaSlug]
    const plato = await prisma.plato.upsert({
      where: { nombre: p.nombre },
      update: {
        descripcion: p.descripcion,
        precioBase: p.precioBase,
        imagenUrl: p.imagenUrl,
        ingredientes: p.ingredientes,
        alergenos: p.alergenos,
        etiquetas: p.etiquetas,
        tiempoPrepMin: p.tiempoPrepMin,
        recomendadoChef: p.recomendadoChef
      },
      create: {
        nombre: p.nombre,
        descripcion: p.descripcion,
        precioBase: p.precioBase,
        imagenUrl: p.imagenUrl,
        ingredientes: p.ingredientes,
        alergenos: p.alergenos,
        etiquetas: p.etiquetas,
        tiempoPrepMin: p.tiempoPrepMin,
        recomendadoChef: p.recomendadoChef,
        activo: true,
        categoriaId: cat.id
      }
    })
    platosGuardados.push({ plato, meta: p })
  }

  return platosGuardados
}

async function seedCartaDelDia(platosConMeta) {
  const fechaHoy = getFechaLimaDate()
  let carta = await prisma.cartaDelDia.findUnique({ where: { fecha: fechaHoy } })
  if (!carta) {
    carta = await prisma.cartaDelDia.create({
      data: {
        fecha: fechaHoy,
        titulo: 'Carta de Tradición Peruana — Hoy',
        descripcion: 'Selección fresca preparada al momento con insumos de estación.',
        estado: 'PUBLICADA',
        publicadaEn: new Date()
      }
    })
  }

  for (const { plato, meta } of platosConMeta) {
    await prisma.cartaPlato.upsert({
      where: {
        cartaId_platoId: {
          cartaId: carta.id,
          platoId: plato.id
        }
      },
      update: {
        precioDia: plato.precioBase
      },
      create: {
        cartaId: carta.id,
        platoId: plato.id,
        precioDia: plato.precioBase,
        cantidadDisponible: meta.cantidadDisponible,
        cantidadVendida: 0,
        agotado: false,
        esPlatoDelDia: Boolean(meta.esPlatoDelDia)
      }
    })
  }
}

async function seedPromociones() {
  const inicio = new Date()
  const fin = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000)

  const promos = [
    {
      codigo: 'BIENVENIDA10',
      nombre: '10% en tu primera experiencia',
      descripcion: '10% de descuento en pedidos desde S/ 40.00.',
      tipo: 'PORCENTAJE',
      valor: 10,
      montoMinimo: 40,
      fechaInicio: inicio,
      fechaFin: fin,
      acumulable: false,
      activa: true
    },
    {
      codigo: 'SABORES5',
      nombre: 'Bono Sabores Milenarios S/ 5',
      descripcion: 'S/ 5.00 de descuento directo en pedidos desde S/ 30.00.',
      tipo: 'MONTO_FIJO',
      valor: 5,
      montoMinimo: 30,
      fechaInicio: inicio,
      fechaFin: fin,
      acumulable: false,
      activa: true
    }
  ]

  for (const promo of promos) {
    await prisma.promocion.upsert({
      where: { codigo: promo.codigo },
      update: {},
      create: promo
    })
  }
}

async function seedPedidosDemo() {
  const totalPedidos = await prisma.pedido.count()
  if (totalPedidos > 0) return

  const mesas = await prisma.mesa.findMany({ take: 3, orderBy: { numero: 'asc' } })
  const platos = await prisma.plato.findMany({ take: 5 })
  if (mesas.length < 3 || platos.length < 3) return

  const muestras = [
    {
      codigo: 'SM-0001',
      mesa: mesas[0],
      platoA: platos[0],
      platoB: platos[7] || platos[1],
      comentario: 'El ceviche estuvo espectacular y la atención súper rápida.',
      calificacion: 5
    },
    {
      codigo: 'SM-0002',
      mesa: mesas[1],
      platoA: platos[1],
      platoB: platos[4] || platos[2],
      comentario: 'Excelente sazón criolla, el lomo saltado en su punto.',
      calificacion: 5
    },
    {
      codigo: 'SM-0003',
      mesa: mesas[2],
      platoA: platos[2],
      platoB: platos[8] || platos[0],
      comentario: 'Muy buena experiencia desde el QR de la mesa.',
      calificacion: 4
    }
  ]

  for (let i = 0; i < muestras.length; i++) {
    const m = muestras[i]
    const p1 = Number(m.platoA.precioBase)
    const p2 = Number(m.platoB.precioBase)
    const total = Number((p1 + p2).toFixed(2))
    const haceHoras = new Date(Date.now() - (i + 1) * 3600 * 1000)

    await prisma.pedido.create({
      data: {
        codigo: m.codigo,
        mesaId: m.mesa.id,
        estadoPedido: 'ENTREGADO',
        estadoPago: 'SIMULADO',
        subtotal: total,
        descuento: 0,
        total,
        tiempoEstimado: 15,
        fechaCreacion: haceHoras,
        confirmadoEn: haceHoras,
        iniciadoEn: haceHoras,
        listoEn: haceHoras,
        asignadoEn: haceHoras,
        entregadoEn: haceHoras,
        detalles: {
          create: [
            {
              platoId: m.platoA.id,
              nombrePlato: m.platoA.nombre,
              cantidad: 1,
              precioUnitario: p1,
              subtotal: p1
            },
            {
              platoId: m.platoB.id,
              nombrePlato: m.platoB.nombre,
              cantidad: 1,
              precioUnitario: p2,
              subtotal: p2
            }
          ]
        },
        pagos: {
          create: {
            proveedor: 'DEMO',
            metodo: 'SIMULADO',
            estado: 'SIMULADO',
            monto: total,
            moneda: 'PEN',
            comprobante: `DEMO-${m.codigo}`,
            idempotencyKey: `seed-${m.codigo}`,
            esSimulado: true,
            confirmadoEn: haceHoras
          }
        },
        resena: {
          create: {
            calificacionGeneral: m.calificacion,
            calificacionPlatos: m.calificacion,
            calificacionServicio: 5,
            comentario: m.comentario
          }
        }
      }
    })
  }
}

async function migrateLegacyJsonIfExists() {
  const jsonPath = path.join(__dirname, '..', 'database', 'data.json')
  if (!fs.existsSync(jsonPath)) return
  console.log('[Seed] Archivo legacy database/data.json detectado; verificando datos previos...')
  try {
    const raw = JSON.parse(fs.readFileSync(jsonPath, 'utf8'))
    if (Array.isArray(raw.platos)) {
      const catDefault = await prisma.categoria.findFirst()
      for (const p of raw.platos) {
        if (!p?.nombre || !catDefault) continue
        await prisma.plato.upsert({
          where: { nombre: p.nombre },
          update: {},
          create: {
            nombre: p.nombre,
            descripcion: p.descripcion || 'Plato tradicional de la casa',
            precioBase: Number(p.precio || 20),
            imagenUrl: p.imagenUrl || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=900&q=80',
            ingredientes: Array.isArray(p.ingredientes) ? p.ingredientes : [],
            alergenos: Array.isArray(p.alergenos) ? p.alergenos : [],
            etiquetas: Array.isArray(p.etiquetas) ? p.etiquetas : [],
            tiempoPrepMin: Number(p.tiempoPrepMin || 12),
            categoriaId: catDefault.id
          }
        })
      }
    }
  } catch (err) {
    console.warn('[Seed] No se pudo migrar data.json:', err.message)
  }
}

async function runSeed() {
  await seedUsuarios()
  await seedMesas()
  const platosConMeta = await seedCategoriasYPlatos()
  await migrateLegacyJsonIfExists()
  await seedCartaDelDia(platosConMeta)
  await seedPromociones()
  await seedPedidosDemo()
  console.log('[Seed] Sabores Milenarios inicializado correctamente.')
}

if (require.main === module) {
  runSeed()
    .then(async () => {
      await prisma.$disconnect()
    })
    .catch(async (err) => {
      console.error('[Seed] Error:', err)
      await prisma.$disconnect()
      process.exit(1)
    })
}

module.exports = { runSeed, getFechaLimaDate }
