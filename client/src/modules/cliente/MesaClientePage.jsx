import { useEffect, useState, useCallback, useMemo } from 'react'
import { useParams, Link } from 'react-router-dom'
import { toast } from 'sonner'
import { Drawer } from 'vaul'
import {
  ShoppingBag, Sparkles, BellRing, Search, Clock, Star, Plus, Minus, Trash2,
  CheckCircle2, CreditCard, X, Utensils, AlertTriangle, MessageSquareHeart,
  ChevronLeft, ChevronRight, Flame, FileText
} from 'lucide-react'
import { apiFetch, getMesaSesionToken, setMesaSesionToken } from '../../services/api'
import { formatPEN, formatHoraLima } from '../../utils/formato'
import { useSocket } from '../../hooks/useSocket'
import { EstadoPedidoBadge, EstadoPagoBadge } from '../../components/EstadoBadge'
import ComprobanteModal from '../../components/ComprobanteModal'
import AsistenteDrawer from '../asistente/AsistenteDrawer'

const PASOS_TIMELINE = [
  { key: 'CONFIRMADO', label: 'Pago confirmado y recibido' },
  { key: 'EN_PREPARACION', label: 'En preparación en cocina' },
  { key: 'LISTO', label: 'Listo para entregar' },
  { key: 'ASIGNADO_A_MOZO', label: 'En camino a tu mesa' },
  { key: 'ENTREGADO', label: 'Entregado' }
]

export default function MesaClientePage() {
  const { codigo } = useParams()
  const mesaCodigo = (codigo || 'MESA-01').toUpperCase()

  const [sesionToken, setSesionToken] = useState(() => getMesaSesionToken(mesaCodigo))
  const [mesa, setMesa] = useState(null)
  const [carta, setCarta] = useState(null)
  const [carrito, setCarrito] = useState({ items: [], cantidadTotal: 0, subtotal: 0, descuento: 0, total: 0 })
  const [pedidos, setPedidos] = useState([])
  const [pagoInfo, setPagoInfo] = useState({ esSimulado: true, proveedorActivo: 'DEMO' })
  const [cargando, setCargando] = useState(true)
  const [errorMesa, setErrorMesa] = useState('')

  const [categoriaActiva, setCategoriaActiva] = useState('Todas')
  const [busqueda, setBusqueda] = useState('')

  const [platoModal, setPlatoModal] = useState(null)
  const [obsPlato, setObsPlato] = useState('')
  const [carritoAbierto, setCarritoAbierto] = useState(false)
  const [asistenteAbierto, setAsistenteAbierto] = useState(false)
  const [tabVista, setTabVista] = useState('carta')
  const [slideIdx, setSlideIdx] = useState(0)

  const [codigoPromo, setCodigoPromo] = useState('')
  const [obsPedido, setObsPedido] = useState('')
  const [metodoPago, setMetodoPago] = useState('YAPE')
  const [tipoComprobante, setTipoComprobante] = useState('BOLETA')
  const [docComprobante, setDocComprobante] = useState('')
  const [nombreComprobante, setNombreComprobante] = useState('')
  const [dirFiscalComprobante, setDirFiscalComprobante] = useState('')
  const [comprobanteModal, setComprobanteModal] = useState(null)
  const [procesandoPago, setProcesandoPago] = useState(false)

  const [pedidoResena, setPedidoResena] = useState(null)
  const [calGeneral, setCalGeneral] = useState(5)
  const [calPlatos, setCalPlatos] = useState(5)
  const [calServicio, setCalServicio] = useState(5)
  const [comentarioResena, setComentarioResena] = useState('')

  const cargarDatos = useCallback(async (tok) => {
    try {
      const [cartaData, carritoData, pedidosData, pInfo] = await Promise.all([
        apiFetch('/api/cartas/hoy'),
        apiFetch(`/api/carrito${codigoPromo ? `?codigoPromocion=${encodeURIComponent(codigoPromo)}` : ''}`, {
          headers: { 'x-sesion-token': tok }
        }),
        apiFetch('/api/pedidos/mis-pedidos', {
          headers: { 'x-sesion-token': tok }
        }),
        apiFetch('/api/pagos/estado')
      ])
      setCarta(cartaData)
      setCarrito(carritoData)
      setPedidos(pedidosData)
      setPagoInfo(pInfo)
    } catch (err) {
      console.error(err)
    }
  }, [codigoPromo])

  useEffect(() => {
    let active = true
    async function init() {
      setCargando(true)
      setErrorMesa('')
      try {
        const res = await apiFetch(`/api/mesas/${mesaCodigo}/sesion`, {
          method: 'POST',
          headers: sesionToken ? { 'x-sesion-token': sesionToken } : {},
          body: JSON.stringify({ tokenSesion: sesionToken || undefined })
        })
        if (!active) return
        setMesaSesionToken(mesaCodigo, res.tokenSesion)
        setSesionToken(res.tokenSesion)
        setMesa(res.mesa)
        await cargarDatos(res.tokenSesion)
      } catch (err) {
        if (active) setErrorMesa(err.message)
      } finally {
        if (active) setCargando(false)
      }
    }
    init()
    return () => { active = false }
  }, [mesaCodigo])

  useSocket({
    sesionToken,
    handlers: {
      carritoActualizado: (nuevoCarrito) => {
        if (nuevoCarrito) setCarrito(nuevoCarrito)
      },
      cartaActualizada: () => {
        apiFetch('/api/cartas/hoy').then(setCarta).catch(() => {})
      },
      mesaActualizada: (m) => {
        if (m && m.codigo === mesaCodigo) setMesa(m)
      },
      pedidoActualizado: (ped) => {
        setPedidos((prev) => {
          const existe = prev.some((p) => p.id === ped.id)
          return existe ? prev.map((p) => (p.id === ped.id ? ped : p)) : [ped, ...prev]
        })
        toast.info(`Pedido ${ped.codigo}: ${ped.estadoPedido.replace(/_/g, ' ')}`)
      }
    }
  })

  const categorias = useMemo(() => {
    const set = new Set(['Todas'])
    for (const cp of carta?.platos || []) {
      if (cp.plato?.categoria?.nombre) set.add(cp.plato.categoria.nombre)
    }
    return Array.from(set)
  }, [carta])

  const platosFiltrados = useMemo(() => {
    const lista = carta?.platos || []
    return lista.filter((cp) => {
      if (categoriaActiva !== 'Todas' && cp.plato.categoria.nombre !== categoriaActiva) return false
      if (busqueda.trim()) {
        const q = busqueda.toLowerCase()
        const hay = `${cp.plato.nombre} ${cp.plato.descripcion} ${(cp.plato.ingredientes || []).join(' ')}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [carta, categoriaActiva, busqueda])

  const platosCarrusel = useMemo(() => {
    const lista = (carta?.platos || []).filter((cp) => !cp.agotado && cp.cantidadDisponible > 0)
    const ordenados = [...lista].sort((a, b) => {
      if (a.esPlatoDelDia !== b.esPlatoDelDia) return a.esPlatoDelDia ? -1 : 1
      if (a.plato.recomendadoChef !== b.plato.recomendadoChef) return a.plato.recomendadoChef ? -1 : 1
      return 0
    })
    return ordenados.slice(0, 4)
  }, [carta])

  const platoCarruselActivo = platosCarrusel[slideIdx % Math.max(1, platosCarrusel.length)] || null

  const carritoPorPlato = useMemo(() => {
    const map = new Map()
    for (const it of carrito.items || []) {
      map.set(it.platoId, (map.get(it.platoId) || 0) + it.cantidad)
    }
    return map
  }, [carrito.items])

  const sugerenciasMaridaje = useMemo(() => {
    if (!carta?.platos || (carrito.items || []).length === 0) return []
    return carta.platos
      .filter((cp) => {
        if (cp.agotado || cp.cantidadDisponible <= 0) return false
        if (carritoPorPlato.has(cp.platoId)) return false
        const cat = (cp.plato?.categoria?.nombre || '').toLowerCase()
        return cat.includes('bebida') || cat.includes('postre')
      })
      .slice(0, 2)
  }, [carta, carrito.items, carritoPorPlato])

  const agregarAlCarrito = async (platoId, cantidad = 1, observaciones = '') => {
    try {
      const res = await apiFetch('/api/carrito/items', {
        method: 'POST',
        headers: { 'x-sesion-token': sesionToken },
        body: JSON.stringify({ platoId, cantidad, observaciones })
      })
      setCarrito(res.carrito)
      toast.success('Agregado a tu comanda')
      setPlatoModal(null)
      setObsPlato('')
    } catch (err) {
      toast.error(err.message)
    }
  }

  const actualizarCantidad = async (itemId, cantidad) => {
    try {
      const res = await apiFetch(`/api/carrito/items/${itemId}`, {
        method: 'PATCH',
        headers: { 'x-sesion-token': sesionToken },
        body: JSON.stringify({ cantidad })
      })
      setCarrito(res.carrito)
    } catch (err) {
      toast.error(err.message)
    }
  }

  const eliminarItem = async (itemId) => {
    try {
      const res = await apiFetch(`/api/carrito/items/${itemId}`, {
        method: 'DELETE',
        headers: { 'x-sesion-token': sesionToken }
      })
      setCarrito(res.carrito)
    } catch (err) {
      toast.error(err.message)
    }
  }

  const aplicarPromo = async () => {
    try {
      const data = await apiFetch(
        `/api/carrito?codigoPromocion=${encodeURIComponent(codigoPromo.trim())}`,
        { headers: { 'x-sesion-token': sesionToken } }
      )
      setCarrito(data)
      if (data.errorPromocion) toast.error(data.errorPromocion)
      else if (data.promocionAplicada) toast.success(`Promoción ${data.promocionAplicada.codigo} aplicada`)
    } catch (err) {
      toast.error(err.message)
    }
  }

  const confirmarYPagar = async () => {
    if (procesandoPago || carrito.items.length === 0) return
    setProcesandoPago(true)
    try {
      if (tipoComprobante === 'FACTURA') {
        if (!/^\d{11}$/.test(docComprobante.trim())) {
          toast.error('Para Factura Electrónica ingresa un RUC válido de 11 dígitos.')
          setProcesandoPago(false)
          return
        }
        if (!nombreComprobante.trim()) {
          toast.error('Para Factura Electrónica ingresa la Razón Social.')
          setProcesandoPago(false)
          return
        }
      }

      const creado = await apiFetch('/api/pedidos', {
        method: 'POST',
        headers: { 'x-sesion-token': sesionToken },
        body: JSON.stringify({
          codigoPromocion: carrito.promocionAplicada?.codigo || null,
          observaciones: obsPedido
        })
      })

      const idempotencyKey = `web-${creado.pedido.id}-${Date.now()}`
      const pagado = await apiFetch('/api/pagos/confirmar', {
        method: 'POST',
        headers: { 'x-sesion-token': sesionToken },
        body: JSON.stringify({
          pedidoId: creado.pedido.id,
          metodo: metodoPago,
          idempotencyKey,
          comprobante: {
            tipo: tipoComprobante,
            numeroDocumento: docComprobante.trim(),
            nombreCliente: nombreComprobante.trim(),
            direccionFiscal: dirFiscalComprobante.trim()
          }
        })
      })

      setPedidos((prev) => [pagado.pedido, ...prev])
      setCarrito({ items: [], cantidadTotal: 0, subtotal: 0, descuento: 0, total: 0 })
      setCarritoAbierto(false)
      setTabVista('seguimiento')
      setObsPedido('')
      setComprobanteModal(pagado.pedido)
      toast.success(pagado.message || 'Pedido confirmado y comprobante emitido')
      apiFetch('/api/cartas/hoy').then(setCarta).catch(() => {})
    } catch (err) {
      toast.error(err.message)
    } finally {
      setProcesandoPago(false)
    }
  }

  const llamarMozo = async () => {
    try {
      const res = await apiFetch(`/api/mesas/${mesaCodigo}/llamar-mozo`, {
        method: 'POST',
        body: JSON.stringify({ motivo: 'Cliente solicita atención en mesa' })
      })
      setMesa(res.mesa)
      toast.success('Hemos avisado a tu mozo. Enseguida se acerca.')
    } catch (err) {
      toast.error(err.message)
    }
  }

  const enviarResena = async (e) => {
    e.preventDefault()
    if (!pedidoResena) return
    try {
      await apiFetch('/api/resenas', {
        method: 'POST',
        headers: { 'x-sesion-token': sesionToken },
        body: JSON.stringify({
          pedidoId: pedidoResena.id,
          calificacionGeneral: calGeneral,
          calificacionPlatos: calPlatos,
          calificacionServicio: calServicio,
          comentario: comentarioResena
        })
      })
      toast.success('¡Gracias por tu calificación!')
      setPedidoResena(null)
      setComentarioResena('')
      cargarDatos(sesionToken)
    } catch (err) {
      toast.error(err.message)
    }
  }

  if (cargando) {
    return (
      <div className="min-h-screen bg-[#1A1411] text-[#FAF6F0] flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <Utensils className="w-10 h-10 text-[#C89B3C] mx-auto animate-pulse" />
          <p className="font-display text-xl font-semibold">Preparando carta para {mesaCodigo}...</p>
        </div>
      </div>
    )
  }

  if (errorMesa) {
    return (
      <div className="min-h-screen bg-[#FAF6F0] flex items-center justify-center p-6">
        <div className="bg-white p-6 rounded-3xl border border-[#1A1411]/10 max-w-sm text-center space-y-4">
          <AlertTriangle className="w-10 h-10 text-amber-600 mx-auto" />
          <h2 className="font-display text-xl font-bold">{errorMesa}</h2>
          <Link to="/" className="inline-block px-5 py-2.5 rounded-full bg-[#B84A27] text-white text-sm font-semibold">
            Elegir otra mesa
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#FAF6F0] pb-28 text-[#1A1411]">
      {/* Header oscuro elegante */}
      <header className="sticky top-0 z-30 bg-[#1A1411]/95 backdrop-blur-md text-[#FAF6F0] border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div>
            <Link to="/" className="font-display font-bold text-lg leading-none block">
              Sabores Milenarios
            </Link>
            <span className="text-[11px] font-semibold text-[#C89B3C] tracking-wider uppercase">
              {mesa?.codigo} • Piso {mesa?.piso}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={llamarMozo}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors inline-flex items-center gap-1.5 ${
                mesa?.llamandoMozo
                  ? 'bg-[#C89B3C] border-[#C89B3C] text-[#1A1411]'
                  : 'bg-white/10 border-white/15 text-[#FAF6F0] hover:bg-white/20'
              }`}
            >
              <BellRing className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{mesa?.llamandoMozo ? 'Mozo en camino' : 'Llamar mozo'}</span>
            </button>

            <button
              onClick={() => setAsistenteAbierto(true)}
              className="px-3.5 py-1.5 rounded-full bg-[#B84A27] text-white text-xs font-semibold hover:bg-[#96381A] transition-colors inline-flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Asistente IA</span>
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between gap-4 border-t border-white/10 text-xs uppercase tracking-wider">
          <div className="flex gap-6">
            <button
              onClick={() => setTabVista('carta')}
              className={`py-3 font-bold border-b-2 transition-colors ${
                tabVista === 'carta' ? 'border-[#C89B3C] text-[#C89B3C]' : 'border-transparent text-[#FAF6F0]/60'
              }`}
            >
              Carta del Día
            </button>
            <button
              onClick={() => setTabVista('seguimiento')}
              className={`py-3 font-bold border-b-2 transition-colors inline-flex items-center gap-1.5 ${
                tabVista === 'seguimiento' ? 'border-[#C89B3C] text-[#C89B3C]' : 'border-transparent text-[#FAF6F0]/60'
              }`}
            >
              Mis Pedidos
              {pedidos.length > 0 && (
                <span className="px-1.5 py-0.5 text-[10px] rounded-full bg-[#B84A27] text-white">
                  {pedidos.length}
                </span>
              )}
            </button>
          </div>

          {carta?.cargaCocina && (
            <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] normal-case tracking-normal text-[#FAF6F0]/75">
              <Flame className={`w-3.5 h-3.5 ${
                carta.cargaCocina.nivel === 'ALTA' ? 'text-rose-400' : carta.cargaCocina.nivel === 'MODERADA' ? 'text-amber-400' : 'text-emerald-400'
              }`} />
              {carta.cargaCocina.nivel === 'ALTA'
                ? `Alta demanda • ~${15 + carta.cargaCocina.minutosExtra} min`
                : carta.cargaCocina.nivel === 'MODERADA'
                  ? `Demanda moderada • ~${12 + carta.cargaCocina.minutosExtra} min`
                  : 'Cocina fluida • ~12 min'}
            </span>
          )}
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 grid lg:grid-cols-12 gap-7 items-start">
        <div className="lg:col-span-8 space-y-6">
        {tabVista === 'carta' ? (
          <>
            {/* Carrusel Split de Principales Platos del Día (imagen limpia al lado) */}
            {platoCarruselActivo && (
              <section className="bg-white rounded-3xl overflow-hidden border border-[#1A1411]/10 shadow-sm grid sm:grid-cols-12 items-stretch">
                <div className="sm:col-span-6 p-5 sm:p-7 flex flex-col justify-between gap-4 order-2 sm:order-1">
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-[0.16em] text-[#B84A27]">
                        <Star className="w-3.5 h-3.5 fill-current" />
                        {platoCarruselActivo.esPlatoDelDia ? 'El plato de hoy' : 'Destacado del día'}
                      </span>
                      <span className="text-[11px] font-semibold text-[#1A1411]/55">
                        {(slideIdx % platosCarrusel.length) + 1} / {platosCarrusel.length}
                      </span>
                    </div>

                    <h2 className="font-display text-2xl sm:text-3xl font-bold leading-tight text-[#1A1411]">
                      {platoCarruselActivo.plato.nombre}
                    </h2>

                    <p className="text-xs sm:text-sm text-[#1A1411]/70 line-clamp-3 leading-relaxed">
                      {platoCarruselActivo.plato.descripcion}
                    </p>
                  </div>

                  <div className="space-y-4 pt-2 border-t border-[#1A1411]/10">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <span className="font-display text-2xl font-bold text-[#B84A27] tabular-nums block leading-none">
                          {formatPEN(platoCarruselActivo.precioDia)}
                        </span>
                        <span className="text-[11px] text-[#1A1411]/55 inline-flex items-center gap-1 mt-1">
                          <Clock className="w-3 h-3" /> {platoCarruselActivo.plato.tiempoPrepMin} min • {platoCarruselActivo.cantidadDisponible} disp.
                        </span>
                      </div>

                      <button
                        disabled={platoCarruselActivo.agotado}
                        onClick={() => agregarAlCarrito(platoCarruselActivo.platoId, 1)}
                        className="px-4 py-2.5 rounded-full bg-[#B84A27] text-white text-xs font-bold hover:bg-[#96381A] disabled:opacity-40 transition-colors"
                      >
                        + Agregar
                      </button>
                    </div>

                    {platosCarrusel.length > 1 && (
                      <div className="flex items-center justify-between">
                        <div className="flex gap-1.5">
                          {platosCarrusel.map((cp, idx) => (
                            <button
                              key={cp.id}
                              type="button"
                              onClick={() => setSlideIdx(idx)}
                              aria-label={`Ver plato ${idx + 1}`}
                              className={`h-1.5 rounded-full transition-all ${
                                idx === (slideIdx % platosCarrusel.length)
                                  ? 'w-6 bg-[#B84A27]'
                                  : 'w-2 bg-[#1A1411]/20 hover:bg-[#1A1411]/40'
                              }`}
                            />
                          ))}
                        </div>
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSlideIdx((i) => (i - 1 + platosCarrusel.length) % platosCarrusel.length)}
                            className="w-8 h-8 rounded-full border border-[#1A1411]/15 flex items-center justify-center hover:bg-[#FAF6F0]"
                            aria-label="Plato anterior"
                          >
                            <ChevronLeft className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setSlideIdx((i) => (i + 1) % platosCarrusel.length)}
                            className="w-8 h-8 rounded-full border border-[#1A1411]/15 flex items-center justify-center hover:bg-[#FAF6F0]"
                            aria-label="Siguiente plato"
                          >
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="sm:col-span-6 aspect-[4/3] sm:aspect-auto bg-[#EFE7DA] order-1 sm:order-2">
                  <img
                    src={platoCarruselActivo.plato.imagenUrl}
                    alt={platoCarruselActivo.plato.nombre}
                    className="w-full h-full object-cover"
                  />
                </div>
              </section>
            )}

            {/* Buscador + Categorías limpias sin exceso de chips */}
            <div className="space-y-4">
              <div className="relative">
                <Search className="w-4 h-4 text-[#1A1411]/40 absolute left-4 top-3" />
                <input
                  type="text"
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  placeholder="Buscar por plato o ingrediente..."
                  className="w-full pl-11 pr-4 py-2.5 rounded-xl bg-white border border-[#1A1411]/10 text-sm focus:outline-none focus:border-[#B84A27]"
                />
              </div>

              <div className="flex gap-5 overflow-x-auto no-scrollbar border-b border-[#1A1411]/10">
                {categorias.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setCategoriaActiva(cat)}
                    className={`shrink-0 pb-2.5 text-xs font-bold border-b-2 transition-colors ${
                      categoriaActiva === cat
                        ? 'border-[#B84A27] text-[#B84A27]'
                        : 'border-transparent text-[#1A1411]/60 hover:text-[#1A1411]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Tarjetas estilo revista gastronómica (layout horizontal) */}
            {platosFiltrados.length === 0 ? (
              <div className="bg-white rounded-3xl p-8 text-center border border-[#1A1411]/10">
                <p className="text-sm text-[#1A1411]/60">No encontramos platos con esos filtros en la carta de hoy.</p>
              </div>
            ) : (
              <div className="grid md:grid-cols-2 gap-4">
                {platosFiltrados.map((cp) => {
                  const agotado = cp.agotado || cp.cantidadDisponible <= 0
                  const cantEnCarrito = carritoPorPlato.get(cp.platoId) || 0
                  return (
                    <article
                      key={cp.id}
                      className={`bg-white rounded-2xl p-3 border border-[#1A1411]/10 shadow-xs flex gap-3.5 ${
                        agotado ? 'opacity-60' : 'hover:border-[#B84A27]/40 transition-colors'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setPlatoModal(cp)
                          setObsPlato('')
                        }}
                        className="relative w-28 h-28 sm:w-32 sm:h-32 rounded-xl overflow-hidden shrink-0"
                      >
                        <img
                          src={cp.plato.imagenUrl}
                          alt={cp.plato.nombre}
                          className="w-full h-full object-cover"
                        />
                        {agotado && (
                          <div className="absolute inset-0 bg-[#1A1411]/70 flex items-center justify-center">
                            <span className="text-[10px] font-bold text-white uppercase tracking-wider">Agotado</span>
                          </div>
                        )}
                      </button>

                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="font-display font-bold text-base leading-snug truncate">{cp.plato.nombre}</h3>
                            <span className="font-bold text-sm text-[#B84A27] tabular-nums shrink-0">
                              {formatPEN(cp.precioDia)}
                            </span>
                          </div>
                          <p className="text-xs text-[#1A1411]/65 mt-1 line-clamp-2">{cp.plato.descripcion}</p>
                        </div>

                        <div className="flex items-center justify-between pt-2">
                          <span className="text-[11px] text-[#1A1411]/55 inline-flex items-center gap-1">
                            <Clock className="w-3 h-3" /> {cp.plato.tiempoPrepMin}m
                            {!agotado && ` • ${cp.cantidadDisponible} disp.`}
                          </span>

                          <button
                            disabled={agotado}
                            onClick={() => agregarAlCarrito(cp.platoId, 1)}
                            className="px-3 py-1.5 rounded-full bg-[#1A1411] text-[#FAF6F0] text-xs font-bold hover:bg-[#B84A27] disabled:bg-stone-300 transition-colors inline-flex items-center gap-1"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            {cantEnCarrito > 0 ? `Agregar (${cantEnCarrito})` : 'Agregar'}
                          </button>
                        </div>
                      </div>
                    </article>
                  )
                })}
              </div>
            )}
          </>
        ) : (
          <section className="space-y-4">
            {pedidos.length === 0 ? (
              <div className="bg-white rounded-3xl p-8 text-center border border-[#1A1411]/10 space-y-3">
                <ShoppingBag className="w-10 h-10 text-[#1A1411]/30 mx-auto" />
                <p className="text-sm text-[#1A1411]/65">Aún no has realizado pedidos en esta sesión.</p>
                <button
                  onClick={() => setTabVista('carta')}
                  className="px-5 py-2 rounded-full bg-[#B84A27] text-white text-xs font-bold"
                >
                  Explorar la carta
                </button>
              </div>
            ) : (
              pedidos.map((ped) => {
                const idxPaso = PASOS_TIMELINE.findIndex((p) => p.key === ped.estadoPedido)
                return (
                  <div key={ped.id} className="bg-white rounded-3xl p-5 border border-[#1A1411]/10 shadow-xs space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-display font-bold text-lg">{ped.codigo}</span>
                        <span className="text-xs text-[#1A1411]/55 ml-2">{formatHoraLima(ped.fechaCreacion)}</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        <EstadoPedidoBadge estado={ped.estadoPedido} />
                        <EstadoPagoBadge estado={ped.estadoPago} />
                      </div>
                    </div>

                    {ped.estadoPedido !== 'CANCELADO' && ped.estadoPedido !== 'PENDIENTE_PAGO' && (
                      <div className="space-y-2 pt-1">
                        {PASOS_TIMELINE.map((paso, i) => {
                          const completado = idxPaso >= i
                          return (
                            <div key={paso.key} className="flex items-center gap-2.5 text-xs">
                              <CheckCircle2
                                className={`w-4 h-4 shrink-0 ${completado ? 'text-[#3E5641]' : 'text-[#1A1411]/20'}`}
                              />
                              <span className={completado ? 'font-semibold text-[#1A1411]' : 'text-[#1A1411]/45'}>
                                {paso.label}
                              </span>
                            </div>
                          )
                        })}
                      </div>
                    )}

                    <div className="border-t border-[#1A1411]/10 pt-3 space-y-1 text-xs">
                      {ped.detalles?.map((d) => (
                        <div key={d.id} className="flex justify-between">
                          <span>{d.cantidad}x {d.nombrePlato}</span>
                          <span className="tabular-nums font-medium">{formatPEN(d.subtotal)}</span>
                        </div>
                      ))}
                      <div className="flex justify-between font-bold text-sm pt-2 border-t border-[#1A1411]/10">
                        <span>Total</span>
                        <span className="text-[#B84A27] tabular-nums">{formatPEN(ped.total)}</span>
                      </div>
                    </div>

                    {ped.pagos?.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setComprobanteModal(ped)}
                        className="w-full py-2 rounded-full border border-[#1A1411]/15 bg-[#FAF6F0] text-[#1A1411] text-xs font-semibold hover:bg-[#EFE7DA] transition-colors inline-flex items-center justify-center gap-1.5"
                      >
                        <FileText className="w-3.5 h-3.5 text-[#B84A27]" />
                        Ver {ped.pagos[0]?.comprobante ? `Comprobante (${ped.pagos[0].comprobante})` : 'Boleta / Factura'}
                      </button>
                    )}

                    {ped.estadoPedido === 'ENTREGADO' && !ped.resena && (
                      <button
                        onClick={() => setPedidoResena(ped)}
                        className="w-full py-2.5 rounded-full bg-[#C89B3C]/25 text-[#1A1411] text-xs font-bold hover:bg-[#C89B3C]/40 transition-colors inline-flex items-center justify-center gap-1.5"
                      >
                        <MessageSquareHeart className="w-4 h-4 text-[#B84A27]" />
                        Calificar experiencia
                      </button>
                    )}
                    {ped.resena && (
                      <p className="text-xs text-[#3E5641] font-semibold">
                        ✓ Ya calificaste este pedido ({ped.resena.calificacionGeneral}/5 ★)
                      </p>
                    )}
                  </div>
                )
              })
            )}
          </section>
        )}
        </div>

        {/* Columna derecha persistente en Desktop: Tu Comanda (Artboard 2 de Paper) */}
        <aside className="hidden lg:flex lg:col-span-4 flex-col bg-white rounded-3xl border border-[#1A1411]/10 shadow-xs sticky top-28 overflow-hidden">
          <div className="px-5 py-4 border-b border-[#1A1411]/10 flex items-center justify-between">
            <h2 className="font-display font-bold text-xl">Tu Comanda</h2>
            <span className="text-xs font-bold text-[#B84A27]">{mesaCodigo}</span>
          </div>

          <div className="p-5 space-y-4 max-h-[55vh] overflow-y-auto">
            {carrito.items.length === 0 ? (
              <div className="py-8 text-center space-y-2">
                <ShoppingBag className="w-8 h-8 text-[#1A1411]/25 mx-auto" />
                <p className="text-xs text-[#1A1411]/55">
                  Agrega platos de la carta o pídele recomendaciones al Asistente IA.
                </p>
              </div>
            ) : (
              <>
                {carrito.items.map((it) => (
                  <div key={it.id} className="p-3 rounded-2xl bg-[#FAF6F0] border border-[#1A1411]/8 flex items-center gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-xs truncate">{it.nombre}</p>
                      <p className="text-xs text-[#B84A27] font-bold tabular-nums">{formatPEN(it.subtotal)}</p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button onClick={() => actualizarCantidad(it.id, it.cantidad - 1)} className="w-6 h-6 rounded-full bg-white border border-[#1A1411]/10 flex items-center justify-center">
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-5 text-center text-xs font-bold">{it.cantidad}</span>
                      <button onClick={() => actualizarCantidad(it.id, it.cantidad + 1)} className="w-6 h-6 rounded-full bg-white border border-[#1A1411]/10 flex items-center justify-center">
                        <Plus className="w-3 h-3" />
                      </button>
                      <button onClick={() => eliminarItem(it.id)} className="p-1 text-rose-600">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}

                <div className="flex gap-2 pt-1">
                  <input
                    type="text"
                    value={codigoPromo}
                    onChange={(e) => setCodigoPromo(e.target.value)}
                    placeholder="Código (BIENVENIDA10)"
                    className="flex-1 px-3 py-2 rounded-xl bg-[#FAF6F0] border border-[#1A1411]/15 text-xs uppercase"
                  />
                  <button type="button" onClick={aplicarPromo} className="px-3.5 py-2 rounded-xl bg-[#2E4736] text-white text-xs font-semibold">
                    Aplicar
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  {['YAPE', 'PLIN', 'TARJETA', 'EFECTIVO'].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMetodoPago(m)}
                      className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold border ${
                        metodoPago === m
                          ? 'bg-[#B84A27] text-white border-[#B84A27]'
                          : 'bg-[#FAF6F0] text-[#1A1411] border-[#1A1411]/12'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>

                {/* Selector Boleta / Factura */}
                <div className="pt-2 border-t border-[#1A1411]/10 space-y-2">
                  <div className="grid grid-cols-2 gap-1.5">
                    {['BOLETA', 'FACTURA'].map((tc) => (
                      <button
                        key={tc}
                        type="button"
                        onClick={() => setTipoComprobante(tc)}
                        className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold border ${
                          tipoComprobante === tc
                            ? 'bg-[#1A1411] text-white border-[#1A1411]'
                            : 'bg-[#FAF6F0] text-[#1A1411] border-[#1A1411]/12'
                        }`}
                      >
                        {tc === 'BOLETA' ? 'Boleta' : 'Factura'}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <input
                      type="text"
                      value={docComprobante}
                      onChange={(e) => setDocComprobante(e.target.value)}
                      placeholder={tipoComprobante === 'FACTURA' ? 'RUC (11 dígitos)*' : 'DNI (opcional)'}
                      className="px-2.5 py-1.5 rounded-lg bg-[#FAF6F0] border border-[#1A1411]/15 text-[11px]"
                    />
                    <input
                      type="text"
                      value={nombreComprobante}
                      onChange={(e) => setNombreComprobante(e.target.value)}
                      placeholder={tipoComprobante === 'FACTURA' ? 'Razón Social*' : 'Nombre (opcional)'}
                      className="px-2.5 py-1.5 rounded-lg bg-[#FAF6F0] border border-[#1A1411]/15 text-[11px]"
                    />
                  </div>
                  {tipoComprobante === 'FACTURA' && (
                    <input
                      type="text"
                      value={dirFiscalComprobante}
                      onChange={(e) => setDirFiscalComprobante(e.target.value)}
                      placeholder="Dirección fiscal (opcional)"
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[#FAF6F0] border border-[#1A1411]/15 text-[11px]"
                    />
                  )}
                </div>

                {sugerenciasMaridaje.length > 0 && (
                  <div className="pt-2 border-t border-[#1A1411]/10 space-y-2">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#1A1411]/60">
                      ¿Con qué lo acompañas?
                    </p>
                    <div className="space-y-1.5">
                      {sugerenciasMaridaje.map((sug) => (
                        <div key={sug.id} className="flex items-center gap-2.5 p-2 rounded-xl bg-[#FAF6F0] border border-[#1A1411]/8">
                          <img src={sug.plato.imagenUrl} alt={sug.plato.nombre} className="w-9 h-9 rounded-lg object-cover shrink-0" />
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-semibold truncate">{sug.plato.nombre}</p>
                            <p className="text-[11px] text-[#B84A27] font-bold tabular-nums">{formatPEN(sug.precioDia)}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => agregarAlCarrito(sug.platoId, 1)}
                            className="px-2.5 py-1 rounded-full bg-[#3E5641] text-white text-[11px] font-bold hover:bg-[#2F4232] shrink-0"
                          >
                            +
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          <div className="p-5 border-t border-[#1A1411]/10 space-y-3 bg-[#FAF6F0]/40">
            <div className="space-y-1 text-xs">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatPEN(carrito.subtotal)}</span>
              </div>
              {carrito.descuento > 0 && (
                <div className="flex justify-between text-[#2E4736] font-semibold">
                  <span>Descuento</span>
                  <span className="tabular-nums">- {formatPEN(carrito.descuento)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-bold pt-1 border-t border-[#1A1411]/10">
                <span>Total a pagar</span>
                <span className="text-[#B84A27] tabular-nums">{formatPEN(carrito.total)}</span>
              </div>
            </div>

            <button
              disabled={procesandoPago || carrito.items.length === 0}
              onClick={confirmarYPagar}
              className="w-full py-3 rounded-full bg-[#B84A27] text-white font-semibold text-sm hover:bg-[#96381A] disabled:opacity-45 inline-flex items-center justify-center gap-2"
            >
              <CreditCard className="w-4 h-4" />
              {procesandoPago ? 'Confirmando...' : `Confirmar y pagar ${formatPEN(carrito.total)}`}
            </button>
          </div>
        </aside>
      </main>

      {carrito.cantidadTotal > 0 && (
        <div className="lg:hidden fixed bottom-20 sm:bottom-5 inset-x-4 z-30 max-w-4xl mx-auto">
          <button
            onClick={() => setCarritoAbierto(true)}
            className="w-full py-3.5 px-5 rounded-full bg-[#1A1411] text-[#FAF6F0] shadow-2xl border border-[#C89B3C]/30 flex items-center justify-between hover:bg-[#2B211C] transition-colors"
          >
            <div className="flex items-center gap-3">
              <span className="w-7 h-7 rounded-full bg-[#B84A27] text-white text-xs font-bold flex items-center justify-center">
                {carrito.cantidadTotal}
              </span>
              <span className="font-semibold text-sm">Ver comanda y pagar</span>
            </div>
            <span className="font-bold text-base text-[#C89B3C] tabular-nums">{formatPEN(carrito.total)}</span>
          </button>
        </div>
      )}

      {/* Barra de navegación inferior fija en móvil */}
      <nav className="sm:hidden fixed bottom-0 inset-x-0 z-30 bg-[#1A1411] text-[#FAF6F0] border-t border-white/10 h-16 px-4 grid grid-cols-3 items-center text-[11px] font-semibold">
        <button
          onClick={() => setTabVista('carta')}
          className={`flex flex-col items-center justify-center gap-1 ${tabVista === 'carta' ? 'text-[#C89B3C]' : 'text-[#FAF6F0]/70'}`}
        >
          <Utensils className="w-4 h-4" />
          <span>Carta</span>
        </button>
        <button
          onClick={() => setAsistenteAbierto(true)}
          className="flex flex-col items-center justify-center gap-1 text-[#FAF6F0]/85"
        >
          <Sparkles className="w-4 h-4 text-[#B84A27]" />
          <span>Asistente</span>
        </button>
        <button
          onClick={() => setTabVista('seguimiento')}
          className={`flex flex-col items-center justify-center gap-1 relative ${tabVista === 'seguimiento' ? 'text-[#C89B3C]' : 'text-[#FAF6F0]/70'}`}
        >
          <ShoppingBag className="w-4 h-4" />
          <span>Pedidos {pedidos.length > 0 ? `(${pedidos.length})` : ''}</span>
        </button>
      </nav>

      {/* Drawer detalle plato con Vaul */}
      <Drawer.Root open={Boolean(platoModal)} onOpenChange={(o) => { if (!o) setPlatoModal(null) }}>
        <Drawer.Portal>
          <Drawer.Overlay className="fixed inset-0 z-50 bg-[#1A1411]/60 backdrop-blur-xs" />
          <Drawer.Content className="fixed bottom-0 inset-x-0 z-50 sm:inset-auto sm:left-1/2 sm:top-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2 bg-[#FAF6F0] w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl overflow-hidden shadow-2xl max-h-[90vh] flex flex-col outline-none">
            {platoModal && (
              <>
                <div className="sm:hidden flex justify-center pt-2.5 pb-1 bg-[#1A1411]/5 absolute top-0 inset-x-0 z-10 pointer-events-none">
                  <div className="w-10 h-1.5 rounded-full bg-white/80 shadow" />
                </div>
                <div className="relative aspect-[16/9] shrink-0">
                  <img src={platoModal.plato.imagenUrl} alt={platoModal.plato.nombre} className="w-full h-full object-cover" />
                  <button
                    onClick={() => setPlatoModal(null)}
                    className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/90 text-[#1A1411] flex items-center justify-center shadow"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="p-5 space-y-4 overflow-y-auto">
                  <div className="flex justify-between items-start gap-2">
                    <Drawer.Title className="font-display text-2xl font-bold">{platoModal.plato.nombre}</Drawer.Title>
                    <span className="font-bold text-xl text-[#B84A27] tabular-nums">{formatPEN(platoModal.precioDia)}</span>
                  </div>
                  <p className="text-sm text-[#1A1411]/75">{platoModal.plato.descripcion}</p>
                  {platoModal.plato.ingredientes?.length > 0 && (
                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-[#1A1411]/55 mb-1">Ingredientes</h4>
                      <p className="text-xs text-[#1A1411]/80">{platoModal.plato.ingredientes.join(', ')}</p>
                    </div>
                  )}
                  {platoModal.plato.alergenos?.length > 0 && (
                    <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                      <strong>Alérgenos:</strong> {platoModal.plato.alergenos.join(', ')}
                    </div>
                  )}
                  <div>
                    <label className="block text-xs font-semibold text-[#1A1411]/70 mb-1">
                      Observaciones para cocina (opcional)
                    </label>
                    <input
                      type="text"
                      value={obsPlato}
                      onChange={(e) => setObsPlato(e.target.value)}
                      placeholder="Ej: Sin cebolla, poco ají..."
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#1A1411]/15 text-sm"
                    />
                  </div>
                  <button
                    disabled={platoModal.agotado || platoModal.cantidadDisponible <= 0}
                    onClick={() => agregarAlCarrito(platoModal.platoId, 1, obsPlato)}
                    className="w-full py-3 rounded-full bg-[#B84A27] text-white font-semibold text-sm hover:bg-[#96381A] disabled:bg-stone-300"
                  >
                    Agregar a mi comanda • {formatPEN(platoModal.precioDia)}
                  </button>
                </div>
              </>
            )}
          </Drawer.Content>
        </Drawer.Portal>
      </Drawer.Root>

      {/* Drawer Carrito y Pago con Vaul (Bottom Sheet en móvil) */}
      <Drawer.Root open={carritoAbierto} onOpenChange={setCarritoAbierto}>
        <Drawer.Portal>
          <Drawer.Overlay className="fixed inset-0 z-50 bg-[#1A1411]/60 backdrop-blur-xs" />
          <Drawer.Content className="fixed bottom-0 inset-x-0 z-50 bg-[#FAF6F0] rounded-t-3xl max-h-[90vh] flex flex-col shadow-2xl outline-none">
            <div className="flex justify-center pt-2.5 pb-1.5 bg-[#1A1411] rounded-t-3xl">
              <div className="w-10 h-1.5 rounded-full bg-white/30" />
            </div>
            <div className="px-5 pb-3.5 pt-1 border-b border-[#1A1411]/10 flex items-center justify-between bg-[#1A1411] text-[#FAF6F0]">
              <Drawer.Title className="font-display font-bold text-lg">Tu Comanda — {mesaCodigo}</Drawer.Title>
              <button onClick={() => setCarritoAbierto(false)} className="p-1.5 rounded-lg hover:bg-white/10">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {carrito.items.map((it) => (
                <div key={it.id} className="bg-white p-3 rounded-2xl border border-[#1A1411]/10 flex items-center gap-3">
                  <img src={it.imagenUrl} alt={it.nombre} className="w-14 h-14 rounded-xl object-cover shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm truncate">{it.nombre}</p>
                    <p className="text-xs text-[#B84A27] font-bold tabular-nums">{formatPEN(it.subtotal)}</p>
                    {it.observaciones && <p className="text-[11px] text-[#1A1411]/60 italic">{it.observaciones}</p>}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button onClick={() => actualizarCantidad(it.id, it.cantidad - 1)} className="w-7 h-7 rounded-full bg-[#EFE7DA] flex items-center justify-center">
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-5 text-center text-xs font-bold">{it.cantidad}</span>
                    <button onClick={() => actualizarCantidad(it.id, it.cantidad + 1)} className="w-7 h-7 rounded-full bg-[#EFE7DA] flex items-center justify-center">
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => eliminarItem(it.id)} className="p-1 text-rose-600 ml-1">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}

              {sugerenciasMaridaje.length > 0 && (
                <div className="bg-white p-3.5 rounded-2xl border border-[#1A1411]/10 space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#1A1411]/60">
                    ¿Con qué lo acompañas?
                  </p>
                  <div className="grid grid-cols-1 gap-2">
                    {sugerenciasMaridaje.map((sug) => (
                      <div key={sug.id} className="flex items-center gap-2.5 p-2 rounded-xl bg-[#FAF6F0] border border-[#1A1411]/8">
                        <img src={sug.plato.imagenUrl} alt={sug.plato.nombre} className="w-10 h-10 rounded-lg object-cover shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold truncate">{sug.plato.nombre}</p>
                          <p className="text-[11px] text-[#B84A27] font-bold tabular-nums">{formatPEN(sug.precioDia)}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => agregarAlCarrito(sug.platoId, 1)}
                          className="px-3 py-1.5 rounded-full bg-[#3E5641] text-white text-xs font-bold"
                        >
                          + Agregar
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="bg-white p-3.5 rounded-2xl border border-[#1A1411]/10 space-y-2">
                <label className="text-xs font-semibold text-[#1A1411]/70 block">Código promocional</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={codigoPromo}
                    onChange={(e) => setCodigoPromo(e.target.value)}
                    placeholder="Ej: BIENVENIDA10 o SABORES5"
                    className="flex-1 px-3 py-2 rounded-xl bg-[#FAF6F0] border border-[#1A1411]/15 text-xs uppercase"
                  />
                  <button type="button" onClick={aplicarPromo} className="px-4 py-2 rounded-xl bg-[#3E5641] text-white text-xs font-semibold">
                    Aplicar
                  </button>
                </div>
              </div>

              <div className="bg-white p-3.5 rounded-2xl border border-[#1A1411]/10 space-y-3">
                <div>
                  <label className="text-xs font-semibold text-[#1A1411]/70 block mb-1">Notas generales</label>
                  <input
                    type="text"
                    value={obsPedido}
                    onChange={(e) => setObsPedido(e.target.value)}
                    placeholder="Ej: Servir bebidas primero..."
                    className="w-full px-3 py-2 rounded-xl bg-[#FAF6F0] border border-[#1A1411]/15 text-xs"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#1A1411]/70 block mb-1.5">Método de pago</label>
                  <div className="grid grid-cols-2 gap-2">
                    {['YAPE', 'PLIN', 'TARJETA', 'EFECTIVO'].map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setMetodoPago(m)}
                        className={`py-2 px-3 rounded-xl text-xs font-semibold border ${
                          metodoPago === m
                            ? 'bg-[#B84A27] text-white border-[#B84A27]'
                            : 'bg-[#FAF6F0] text-[#1A1411] border-[#1A1411]/15'
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#1A1411]/70 block mb-1.5">Comprobante de pago</label>
                  <div className="grid grid-cols-2 gap-2 mb-2">
                    {['BOLETA', 'FACTURA'].map((tc) => (
                      <button
                        key={tc}
                        type="button"
                        onClick={() => setTipoComprobante(tc)}
                        className={`py-1.5 px-3 rounded-xl text-xs font-semibold border ${
                          tipoComprobante === tc
                            ? 'bg-[#1A1411] text-white border-[#1A1411]'
                            : 'bg-[#FAF6F0] text-[#1A1411] border-[#1A1411]/15'
                        }`}
                      >
                        {tc === 'BOLETA' ? 'Boleta' : 'Factura'}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={docComprobante}
                      onChange={(e) => setDocComprobante(e.target.value)}
                      placeholder={tipoComprobante === 'FACTURA' ? 'RUC (11 dígitos)*' : 'DNI (opcional)'}
                      className="px-3 py-2 rounded-xl bg-[#FAF6F0] border border-[#1A1411]/15 text-xs"
                    />
                    <input
                      type="text"
                      value={nombreComprobante}
                      onChange={(e) => setNombreComprobante(e.target.value)}
                      placeholder={tipoComprobante === 'FACTURA' ? 'Razón Social*' : 'Nombre (opcional)'}
                      className="px-3 py-2 rounded-xl bg-[#FAF6F0] border border-[#1A1411]/15 text-xs"
                    />
                  </div>
                  {tipoComprobante === 'FACTURA' && (
                    <input
                      type="text"
                      value={dirFiscalComprobante}
                      onChange={(e) => setDirFiscalComprobante(e.target.value)}
                      placeholder="Dirección fiscal (opcional)"
                      className="mt-2 w-full px-3 py-2 rounded-xl bg-[#FAF6F0] border border-[#1A1411]/15 text-xs"
                    />
                  )}
                </div>
              </div>
            </div>

            <div className="p-4 bg-white border-t border-[#1A1411]/10 space-y-3">
              <div className="space-y-1 text-xs">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="tabular-nums">{formatPEN(carrito.subtotal)}</span>
                </div>
                {carrito.descuento > 0 && (
                  <div className="flex justify-between text-[#3E5641] font-semibold">
                    <span>Descuento ({carrito.promocionAplicada?.codigo})</span>
                    <span className="tabular-nums">- {formatPEN(carrito.descuento)}</span>
                  </div>
                )}
                <div className="flex justify-between text-base font-bold pt-1 border-t border-[#1A1411]/10">
                  <span>Total a pagar</span>
                  <span className="text-[#B84A27] tabular-nums">{formatPEN(carrito.total)}</span>
                </div>
              </div>

              <button
                disabled={procesandoPago || carrito.items.length === 0}
                onClick={confirmarYPagar}
                className="w-full py-3.5 rounded-full bg-[#B84A27] text-white font-semibold text-sm hover:bg-[#96381A] disabled:opacity-50 inline-flex items-center justify-center gap-2"
              >
                <CreditCard className="w-4 h-4" />
                {procesandoPago ? 'Confirmando pago...' : `Confirmar y pagar ${formatPEN(carrito.total)}`}
              </button>
              {pagoInfo.esSimulado && (
                <p className="text-[11px] text-center text-[#1A1411]/50">
                  Entorno de prueba académica — no se realizan cargos bancarios reales.
                </p>
              )}
            </div>
          </Drawer.Content>
        </Drawer.Portal>
      </Drawer.Root>

      {/* Modal Reseña */}
      {pedidoResena && (
        <div className="fixed inset-0 z-50 bg-[#1A1411]/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={enviarResena} className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-lg">Califica tu pedido {pedidoResena.codigo}</h3>
              <button type="button" onClick={() => setPedidoResena(null)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            {[
              { label: 'Experiencia general', val: calGeneral, set: setCalGeneral },
              { label: 'Calidad de platos', val: calPlatos, set: setCalPlatos },
              { label: 'Atención del servicio', val: calServicio, set: setCalServicio }
            ].map((item) => (
              <div key={item.label} className="flex items-center justify-between">
                <span className="text-sm font-medium">{item.label}</span>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => item.set(n)}
                      className={`p-1 ${n <= item.val ? 'text-[#C89B3C]' : 'text-stone-300'}`}
                    >
                      <Star className="w-5 h-5 fill-current" />
                    </button>
                  ))}
                </div>
              </div>
            ))}
            <textarea
              rows={3}
              value={comentarioResena}
              onChange={(e) => setComentarioResena(e.target.value)}
              placeholder="Cuéntanos qué te pareció..."
              className="w-full p-3 rounded-xl bg-[#FAF6F0] border border-[#1A1411]/15 text-sm"
            />
            <button type="submit" className="w-full py-3 rounded-full bg-[#B84A27] text-white font-semibold text-sm hover:bg-[#96381A]">
              Enviar calificación
            </button>
          </form>
        </div>
      )}

      <ComprobanteModal
        pedido={comprobanteModal}
        onCerrar={() => setComprobanteModal(null)}
      />

      <AsistenteDrawer
        abierto={asistenteAbierto}
        onCerrar={() => setAsistenteAbierto(false)}
        rol="CLIENTE"
        sesionToken={sesionToken}
        onAgregarPlato={(platoId) => agregarAlCarrito(platoId, 1)}
        onCarritoActualizado={setCarrito}
      />
    </div>
  )
}
