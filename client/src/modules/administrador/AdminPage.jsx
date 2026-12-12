import { useEffect, useState, useCallback, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import {
  LayoutDashboard, BookOpen, UtensilsCrossed, ClipboardList, Tag, Users, Star,
  BarChart3, Download, Sparkles, LogOut, Plus, Menu, X, QrCode, Pencil, Trash2,
  Search, Eye, Minus, Printer, ChevronRight, Sun, Moon
} from 'lucide-react'
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, AreaChart, Area
} from 'recharts'
import { apiFetch } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import { useSocket } from '../../hooks/useSocket'
import { formatPEN, formatFechaLima, formatHoraLima } from '../../utils/formato'
import { EstadoPedidoBadge, EstadoPagoBadge } from '../../components/EstadoBadge'
import { MesaQRCard } from '../../components/MesaQRModal'
import ComprobanteModal from '../../components/ComprobanteModal'
import AsistenteDrawer from '../asistente/AsistenteDrawer'

const NAV_GROUPS = [
  {
    group: 'OPERACIÓN',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { id: 'pedidos', label: 'Pedidos', icon: ClipboardList },
      { id: 'mesas', label: 'Mesas y QR', icon: QrCode }
    ]
  },
  {
    group: 'CATÁLOGO',
    items: [
      { id: 'carta', label: 'Carta del Día', icon: BookOpen },
      { id: 'platos', label: 'Gestión de Platos', icon: UtensilsCrossed },
      { id: 'promociones', label: 'Promociones', icon: Tag }
    ]
  },
  {
    group: 'EQUIPO Y ANÁLISIS',
    items: [
      { id: 'usuarios', label: 'Personal y Roles', icon: Users },
      { id: 'resenas', label: 'Reseñas', icon: Star },
      { id: 'reportes', label: 'Reportes y CSV', icon: BarChart3 }
    ]
  }
]

const FOTOS_PLATOS = [
  { label: 'Ceviche Clásico', url: '/images/platos/ceviche-clasico.jpg' },
  { label: 'Lomo Saltado', url: '/images/platos/lomo-saltado.jpg' },
  { label: 'Ají de Gallina', url: '/images/platos/aji-de-gallina.jpg' },
  { label: 'Arroz con Pollo', url: '/images/platos/arroz-con-pollo.jpg' },
  { label: 'Causa Limeña', url: '/images/platos/causa-limena.jpg' },
  { label: 'Anticuchos', url: '/images/platos/anticuchos.jpg' },
  { label: 'Tequeños', url: '/images/platos/tequenos.jpg' },
  { label: 'Chicha Morada', url: '/images/platos/chicha-morada.jpg' },
  { label: 'Inca Kola', url: '/images/platos/inca-kola.jpg' },
  { label: 'Maracuyá Sour', url: '/images/platos/maracuya-sour.jpg' },
  { label: 'Suspiro a la Limeña', url: '/images/platos/suspiro-limena.jpg' },
  { label: 'Combinado Limeño', url: '/images/platos/mazamorra-combinado.jpg' }
]

const PLATO_VACIO = {
  nombre: '',
  descripcion: '',
  precioBase: '',
  imagenUrl: '/images/platos/ceviche-clasico.jpg',
  categoriaId: '',
  tiempoPrepMin: 12,
  ingredientes: '',
  alergenos: '',
  recomendadoChef: false,
  activo: true
}

export default function AdminPage() {
  const { token, usuario, logout } = useAuth()
  const [tab, setTab] = useState('dashboard')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [asistenteAbierto, setAsistenteAbierto] = useState(false)
  const [periodo, setPeriodo] = useState('30d')
  const [temaOscuro, setTemaOscuro] = useState(() => {
    const saved = localStorage.getItem('sabores_admin_theme')
    return saved ? saved === 'dark' : true
  })

  // Datos
  const [resumen, setResumen] = useState(null)
  const [cartas, setCartas] = useState([])
  const [cartaSelId, setCartaSelId] = useState('')
  const [platos, setPlatos] = useState([])
  const [categorias, setCategorias] = useState([])
  const [pedidos, setPedidos] = useState([])
  const [promociones, setPromociones] = useState([])
  const [usuarios, setUsuarios] = useState([])
  const [mesas, setMesas] = useState([])
  const [resenasData, setResenasData] = useState({ total: 0, promedioGeneral: 0, resenas: [] })

  // Filtros y Modales
  const [busquedaPlatos, setBusquedaPlatos] = useState('')
  const [filtroCatPlato, setFiltroCatPlato] = useState('')
  const [platoModalOpen, setPlatoModalOpen] = useState(false)
  const [platoEditId, setPlatoEditId] = useState(null)
  const [platoForm, setPlatoForm] = useState(PLATO_VACIO)

  const [busquedaPedidos, setBusquedaPedidos] = useState('')
  const [filtroEstadoPedido, setFiltroEstadoPedido] = useState('')
  const [filtroEstadoPago, setFiltroEstadoPago] = useState('')
  const [pedidoDetalle, setPedidoDetalle] = useState(null)
  const [comprobanteModal, setComprobanteModal] = useState(null)

  const [nuevaCarta, setNuevaCarta] = useState({ fecha: '', titulo: '', estado: 'BORRADOR' })
  const [platoCartaForm, setPlatoCartaForm] = useState({ platoId: '', precioDia: '', cantidadDisponible: 20, esPlatoDelDia: false })
  const [nuevaPromo, setNuevaPromo] = useState({
    codigo: '', nombre: '', descripcion: '', tipo: 'PORCENTAJE', valor: 10, montoMinimo: 30,
    fechaInicio: new Date().toISOString().slice(0, 10),
    fechaFin: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10)
  })
  const [nuevoUsuario, setNuevoUsuario] = useState({ nombre: '', email: '', password: '', rol: 'MOZO' })

  const notificar = (msg, tipo = 'success') => {
    if (tipo === 'error') toast.error(msg)
    else toast.success(msg)
  }

  const toggleTema = () => {
    setTemaOscuro((prev) => {
      const next = !prev
      localStorage.setItem('sabores_admin_theme', next ? 'dark' : 'light')
      return next
    })
  }

  const cargarTodo = useCallback(async () => {
    try {
      const [resData, cData, pData, catData, pedData, prData, uData, rData, mData] = await Promise.all([
        apiFetch(`/api/dashboard/resumen?periodo=${periodo}`),
        apiFetch('/api/cartas'),
        apiFetch('/api/platos'),
        apiFetch('/api/platos/categorias'),
        apiFetch('/api/pedidos'),
        apiFetch('/api/promociones'),
        apiFetch('/api/usuarios'),
        apiFetch('/api/resenas'),
        apiFetch('/api/mesas')
      ])
      setResumen(resData)
      setCartas(cData)
      if (cData.length > 0 && !cartaSelId) setCartaSelId(cData[0].id)
      setPlatos(pData)
      setCategorias(catData)
      setPedidos(pedData)
      setPromociones(prData)
      setUsuarios(uData)
      setResenasData(rData)
      setMesas(mData)
    } catch (err) {
      notificar(err.message)
    }
  }, [periodo, cartaSelId])

  useEffect(() => {
    cargarTodo()
  }, [cargarTodo])

  useSocket({
    token,
    handlers: {
      pedidoNuevo: () => cargarTodo(),
      pedidoActualizado: () => cargarTodo()
    }
  })

  const cartaActiva = cartas.find((c) => c.id === cartaSelId) || cartas[0] || null
  const tabInfo = NAV_GROUPS.flatMap((g) => g.items).find((t) => t.id === tab)

  // --- Handlers Carta del Día ---
  const crearCarta = async (e) => {
    e.preventDefault()
    try {
      const res = await apiFetch('/api/cartas', { method: 'POST', body: JSON.stringify(nuevaCarta) })
      notificar('Carta creada')
      setNuevaCarta({ fecha: '', titulo: '', estado: 'BORRADOR' })
      setCartaSelId(res.carta.id)
      cargarTodo()
    } catch (err) {
      notificar(err.message)
    }
  }

  const toggleEstadoCarta = async (carta) => {
    try {
      const estado = carta.estado === 'PUBLICADA' ? 'BORRADOR' : 'PUBLICADA'
      await apiFetch(`/api/cartas/${carta.id}/estado`, { method: 'PATCH', body: JSON.stringify({ estado }) })
      notificar(`Carta ${estado.toLowerCase()}`)
      cargarTodo()
    } catch (err) {
      notificar(err.message)
    }
  }

  const agregarPlatoACarta = async (e) => {
    e.preventDefault()
    if (!cartaActiva) return
    try {
      await apiFetch(`/api/cartas/${cartaActiva.id}/platos`, {
        method: 'PUT',
        body: JSON.stringify(platoCartaForm)
      })
      notificar('Plato agregado/actualizado en la carta')
      setPlatoCartaForm({ platoId: '', precioDia: '', cantidadDisponible: 20, esPlatoDelDia: false })
      cargarTodo()
    } catch (err) {
      notificar(err.message)
    }
  }

  const actualizarItemCarta = async (cp, patch) => {
    if (!cartaActiva) return
    try {
      await apiFetch(`/api/cartas/${cartaActiva.id}/platos`, {
        method: 'PUT',
        body: JSON.stringify({
          platoId: cp.platoId,
          precioDia: patch.precioDia !== undefined ? Number(patch.precioDia) : Number(cp.precioDia),
          cantidadDisponible:
            patch.cantidadDisponible !== undefined ? Math.max(0, Number(patch.cantidadDisponible)) : cp.cantidadDisponible,
          agotado: patch.agotado !== undefined ? patch.agotado : cp.agotado,
          esPlatoDelDia: patch.esPlatoDelDia !== undefined ? patch.esPlatoDelDia : cp.esPlatoDelDia
        })
      })
      cargarTodo()
    } catch (err) {
      notificar(err.message)
    }
  }

  const quitarPlatoDeCarta = async (platoId) => {
    if (!cartaActiva) return
    try {
      await apiFetch(`/api/cartas/${cartaActiva.id}/platos/${platoId}`, { method: 'DELETE' })
      notificar('Plato retirado de la carta')
      cargarTodo()
    } catch (err) {
      notificar(err.message)
    }
  }

  // --- Handlers Platos CRUD ---
  const abrirModalCrearPlato = () => {
    setPlatoEditId(null)
    setPlatoForm({ ...PLATO_VACIO, categoriaId: categorias[0]?.id || '' })
    setPlatoModalOpen(true)
  }

  const abrirModalEditarPlato = (p) => {
    setPlatoEditId(p.id)
    setPlatoForm({
      nombre: p.nombre,
      descripcion: p.descripcion,
      precioBase: String(Number(p.precioBase)),
      imagenUrl: p.imagenUrl,
      categoriaId: p.categoriaId,
      tiempoPrepMin: p.tiempoPrepMin,
      ingredientes: (p.ingredientes || []).join(', '),
      alergenos: (p.alergenos || []).join(', '),
      recomendadoChef: Boolean(p.recomendadoChef),
      activo: Boolean(p.activo)
    })
    setPlatoModalOpen(true)
  }

  const guardarPlato = async (e) => {
    e.preventDefault()
    try {
      const payload = {
        nombre: platoForm.nombre,
        descripcion: platoForm.descripcion,
        precioBase: Number(platoForm.precioBase),
        imagenUrl: platoForm.imagenUrl,
        categoriaId: platoForm.categoriaId,
        tiempoPrepMin: Number(platoForm.tiempoPrepMin),
        ingredientes: platoForm.ingredientes.split(',').map((s) => s.trim()).filter(Boolean),
        alergenos: platoForm.alergenos.split(',').map((s) => s.trim()).filter(Boolean),
        recomendadoChef: Boolean(platoForm.recomendadoChef),
        activo: Boolean(platoForm.activo)
      }
      if (platoEditId) {
        await apiFetch(`/api/platos/${platoEditId}`, { method: 'PUT', body: JSON.stringify(payload) })
        notificar('Plato actualizado correctamente')
      } else {
        await apiFetch('/api/platos', { method: 'POST', body: JSON.stringify(payload) })
        notificar('Plato creado en el catálogo')
      }
      setPlatoModalOpen(false)
      cargarTodo()
    } catch (err) {
      notificar(err.message)
    }
  }

  const eliminarODesactivarPlato = async (p) => {
    try {
      await apiFetch(`/api/platos/${p.id}`, { method: 'DELETE' })
      notificar(`Plato "${p.nombre}" desactivado/eliminado`)
      cargarTodo()
    } catch (err) {
      notificar(err.message)
    }
  }

  // --- Handlers Pedidos ---
  const cambiarEstadoPedidoAdmin = async (pedidoId, estadoPedido) => {
    try {
      const res = await apiFetch(`/api/pedidos/${pedidoId}/estado`, {
        method: 'PATCH',
        body: JSON.stringify({ estadoPedido })
      })
      if (res?.pedido) setPedidoDetalle(res.pedido)
      notificar(`Pedido actualizado a ${estadoPedido}`)
      cargarTodo()
    } catch (err) {
      notificar(err.message)
    }
  }

  // --- Handlers Promociones / Usuarios / CSV ---
  const crearPromo = async (e) => {
    e.preventDefault()
    try {
      await apiFetch('/api/promociones', { method: 'POST', body: JSON.stringify(nuevaPromo) })
      notificar('Promoción creada')
      setNuevaPromo({ ...nuevaPromo, codigo: '', nombre: '', descripcion: '' })
      cargarTodo()
    } catch (err) {
      notificar(err.message)
    }
  }

  const togglePromo = async (p) => {
    try {
      await apiFetch(`/api/promociones/${p.id}`, { method: 'PATCH', body: JSON.stringify({ activa: !p.activa }) })
      cargarTodo()
    } catch (err) {
      notificar(err.message)
    }
  }

  const eliminarPromo = async (id) => {
    try {
      await apiFetch(`/api/promociones/${id}`, { method: 'DELETE' })
      notificar('Promoción eliminada')
      cargarTodo()
    } catch (err) {
      notificar(err.message)
    }
  }

  const crearUsuario = async (e) => {
    e.preventDefault()
    try {
      await apiFetch('/api/usuarios', { method: 'POST', body: JSON.stringify(nuevoUsuario) })
      notificar('Cuenta de personal creada')
      setNuevoUsuario({ nombre: '', email: '', password: '', rol: 'MOZO' })
      cargarTodo()
    } catch (err) {
      notificar(err.message)
    }
  }

  const actualizarUsuario = async (u, patch) => {
    try {
      await apiFetch(`/api/usuarios/${u.id}`, { method: 'PATCH', body: JSON.stringify(patch) })
      notificar('Usuario actualizado')
      cargarTodo()
    } catch (err) {
      notificar(err.message)
    }
  }

  const descargarCSV = async () => {
    try {
      const res = await fetch(`/api/dashboard/exportar-csv?periodo=${periodo}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `sabores-milenarios-reporte-${periodo}.csv`
      a.click()
      URL.revokeObjectURL(url)
    } catch (err) {
      notificar(err.message)
    }
  }

  const platosFiltrados = useMemo(() => {
    return platos.filter((p) => {
      if (filtroCatPlato && p.categoriaId !== filtroCatPlato) return false
      if (busquedaPlatos.trim()) {
        const q = busquedaPlatos.toLowerCase()
        if (!`${p.nombre} ${p.descripcion}`.toLowerCase().includes(q)) return false
      }
      return true
    })
  }, [platos, filtroCatPlato, busquedaPlatos])

  const pedidosFiltrados = useMemo(() => {
    return pedidos.filter((p) => {
      if (filtroEstadoPedido && p.estadoPedido !== filtroEstadoPedido) return false
      if (filtroEstadoPago && p.estadoPago !== filtroEstadoPago) return false
      if (busquedaPedidos.trim()) {
        const q = busquedaPedidos.toLowerCase()
        if (!`${p.codigo} ${p.mesa?.codigo || ''}`.toLowerCase().includes(q)) return false
      }
      return true
    })
  }, [pedidos, filtroEstadoPedido, filtroEstadoPago, busquedaPedidos])

  return (
    <div className={`min-h-screen flex transition-colors ${temaOscuro ? 'admin-boardui-dark bg-[#0E0C0A] text-[#FAF6F0]' : 'bg-[#F7F4EE] text-[#1A1411]'}`}>
      {/* Sidebar estilo BoardUI */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 w-64 bg-[#17120F] text-[#FAF6F0] flex flex-col border-r border-white/10 transition-transform lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-14 px-5 flex items-center justify-between border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-[#B84A27] flex items-center justify-center text-white">
              <UtensilsCrossed className="w-3.5 h-3.5" />
            </div>
            <span className="font-display font-bold text-base tracking-tight">Sabores Milenarios</span>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-white/70">
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-5 overflow-y-auto">
          {NAV_GROUPS.map((grp) => (
            <div key={grp.group} className="space-y-1">
              <p className="px-3 text-[10px] font-bold tracking-[0.16em] text-white/40 uppercase">
                {grp.group}
              </p>
              {grp.items.map((t) => {
                const Icon = t.icon
                const activo = tab === t.id
                return (
                  <button
                    key={t.id}
                    onClick={() => {
                      setTab(t.id)
                      setSidebarOpen(false)
                    }}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium transition-colors ${
                      activo
                        ? 'bg-[#B84A27] text-white'
                        : 'text-[#FAF6F0]/70 hover:bg-white/8 hover:text-white'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{t.label}</span>
                  </button>
                )
              })}
            </div>
          ))}
        </nav>

        <div className="p-3.5 border-t border-white/10 space-y-2.5 text-xs">
          <div className="px-2">
            <p className="font-semibold text-white truncate">{usuario?.nombre}</p>
            <p className="text-[11px] text-white/50 truncate">{usuario?.email}</p>
          </div>
          <button
            onClick={toggleTema}
            className="w-full py-1.5 px-3 rounded-lg bg-white/8 hover:bg-white/15 text-[#FAF6F0]/85 font-medium inline-flex items-center justify-between transition-colors"
          >
            <span>{temaOscuro ? 'Modo Oscuro' : 'Modo Claro'}</span>
            {temaOscuro ? <Moon className="w-3.5 h-3.5 text-[#C89B3C]" /> : <Sun className="w-3.5 h-3.5 text-amber-400" />}
          </button>
          <div className="flex gap-2">
            <Link to="/" className="flex-1 py-1.5 text-center rounded-lg bg-white/10 hover:bg-white/15 font-medium">
              Ver sitio
            </Link>
            <button onClick={logout} className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-rose-600/80" title="Cerrar sesión">
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 bg-white border-b border-[#1A1411]/10 px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button onClick={() => setSidebarOpen(true)} className="lg:hidden p-1.5 rounded-lg hover:bg-[#FAF6F0]">
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-1.5 text-xs text-[#1A1411]/50">
              <span className="hidden sm:inline">Administración</span>
              <ChevronRight className="w-3.5 h-3.5 hidden sm:inline" />
              <h1 className="font-display font-bold text-base sm:text-lg text-[#1A1411] truncate">
                {tabInfo?.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <select
              value={periodo}
              onChange={(e) => setPeriodo(e.target.value)}
              className="px-3 py-1.5 rounded-lg bg-[#F7F4EE] border border-[#1A1411]/12 text-xs font-semibold"
            >
              <option value="hoy">Hoy</option>
              <option value="7d">Últimos 7 días</option>
              <option value="30d">Últimos 30 días</option>
              <option value="todo">Histórico</option>
            </select>
            <button
              onClick={() => setAsistenteAbierto(true)}
              className="px-3 py-1.5 rounded-lg bg-[#1A1411] text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#B84A27] transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#C89B3C]" />
              <span className="hidden sm:inline">Asistente IA</span>
            </button>
          </div>
        </header>

        <main className="p-4 sm:p-6 space-y-6 max-w-7xl w-full mx-auto">
          {/* ================= DASHBOARD ================= */}
          {tab === 'dashboard' && resumen && (
            <>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  {
                    label: 'Ingresos del periodo',
                    val: formatPEN(resumen.kpis.ingresosTotales),
                    sub: `${resumen.kpis.pedidosEntregados} entregados`
                  },
                  {
                    label: 'Pedidos recibidos',
                    val: resumen.kpis.pedidosRecibidos,
                    sub: `${resumen.kpis.pedidosPendientes} en curso ahora`
                  },
                  {
                    label: 'Platos vendidos',
                    val: resumen.kpis.platosVendidos,
                    sub: `Mesas ocupadas: ${resumen.kpis.mesasOcupadas}/${resumen.kpis.totalMesas}`
                  },
                  {
                    label: 'Calificación promedio',
                    val: `${resumen.kpis.calificacionPromedio || '—'} / 5`,
                    sub: `${resenasData.total} reseña(s) registradas`
                  }
                ].map((kpi) => (
                  <div key={kpi.label} className="bg-white p-4 sm:p-5 rounded-xl border border-[#1A1411]/10">
                    <p className="text-xs font-medium text-[#1A1411]/55">{kpi.label}</p>
                    <p className="font-display font-bold text-2xl sm:text-3xl mt-1.5 text-[#1A1411] tabular-nums">
                      {kpi.val}
                    </p>
                    <p className="text-[11px] text-[#1A1411]/55 mt-1">{kpi.sub}</p>
                  </div>
                ))}
              </div>

              <div className="grid lg:grid-cols-12 gap-5">
                <div className="lg:col-span-7 bg-white p-5 rounded-xl border border-[#1A1411]/10 h-80 flex flex-col">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-display font-bold text-base">Platos más vendidos</h3>
                    <span className="text-[11px] text-[#1A1411]/50">Unidades</span>
                  </div>
                  <div className="flex-1 min-h-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={resumen.topPlatos} layout="vertical" margin={{ left: 10, right: 20 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke={temaOscuro ? 'rgba(255,255,255,0.08)' : '#eee'} horizontal={false} />
                        <XAxis type="number" tick={{ fontSize: 11, fill: temaOscuro ? '#A89F96' : '#555' }} allowDecimals={false} />
                        <YAxis type="category" dataKey="nombre" width={135} tick={{ fontSize: 11, fill: temaOscuro ? '#FAF6F0' : '#333' }} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: temaOscuro ? '#1A1613' : '#fff',
                            borderColor: temaOscuro ? 'rgba(255,255,255,0.12)' : '#e5e7eb',
                            color: temaOscuro ? '#FAF6F0' : '#1A1411',
                            borderRadius: '10px',
                            fontSize: '12px'
                          }}
                          formatter={(v) => [`${v} uds.`, 'Vendidos']}
                        />
                        <Bar dataKey="cantidad" fill="#D4603A" radius={[0, 6, 6, 0]} barSize={20} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="lg:col-span-5 bg-white p-5 rounded-xl border border-[#1A1411]/10 h-80 flex flex-col">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-display font-bold text-base">Evolución de ingresos</h3>
                    <span className="text-[11px] text-[#1A1411]/50">PEN (S/)</span>
                  </div>
                  <div className="flex-1 min-h-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={resumen.ventasPorFecha}>
                        <CartesianGrid strokeDasharray="3 3" stroke={temaOscuro ? 'rgba(255,255,255,0.08)' : '#eee'} />
                        <XAxis dataKey="fecha" tick={{ fontSize: 11, fill: temaOscuro ? '#A89F96' : '#555' }} />
                        <YAxis tick={{ fontSize: 11, fill: temaOscuro ? '#A89F96' : '#555' }} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: temaOscuro ? '#1A1613' : '#fff',
                            borderColor: temaOscuro ? 'rgba(255,255,255,0.12)' : '#e5e7eb',
                            color: temaOscuro ? '#FAF6F0' : '#1A1411',
                            borderRadius: '10px',
                            fontSize: '12px'
                          }}
                          formatter={(v) => [formatPEN(v), 'Ingresos']}
                        />
                        <Area type="monotone" dataKey="ingresos" stroke="#34D399" fill="#34D399" fillOpacity={0.16} strokeWidth={2} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Últimos pedidos */}
              <div className="bg-white rounded-xl border border-[#1A1411]/10 overflow-hidden">
                <div className="px-5 py-3.5 border-b border-[#1A1411]/10 flex items-center justify-between">
                  <h3 className="font-display font-bold text-base">Actividad reciente de pedidos</h3>
                  <button onClick={() => setTab('pedidos')} className="text-xs font-semibold text-[#B84A27] hover:underline">
                    Ver todos →
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead className="bg-[#FAF6F0] text-[#1A1411]/60">
                      <tr className="text-left">
                        <th className="py-2.5 px-4">Código</th>
                        <th className="py-2.5 px-4">Mesa</th>
                        <th className="py-2.5 px-4">Hora</th>
                        <th className="py-2.5 px-4">Pedido</th>
                        <th className="py-2.5 px-4">Pago</th>
                        <th className="py-2.5 px-4 text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {resumen.ultimosPedidos.slice(0, 6).map((p) => (
                        <tr
                          key={p.id}
                          onClick={() => setPedidoDetalle(p)}
                          className="border-t border-[#1A1411]/6 hover:bg-[#FAF6F0]/70 cursor-pointer"
                        >
                          <td className="py-2.5 px-4 font-bold">{p.codigo}</td>
                          <td className="py-2.5 px-4">{p.mesa?.codigo}</td>
                          <td className="py-2.5 px-4 tabular-nums">{formatHoraLima(p.fechaCreacion)}</td>
                          <td className="py-2.5 px-4"><EstadoPedidoBadge estado={p.estadoPedido} /></td>
                          <td className="py-2.5 px-4"><EstadoPagoBadge estado={p.estadoPago} /></td>
                          <td className="py-2.5 px-4 text-right font-bold tabular-nums">{formatPEN(p.total)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {/* ================= CARTA DEL DÍA (COMPLETA) ================= */}
          {tab === 'carta' && (
            <div className="space-y-5">
              <form onSubmit={crearCarta} className="bg-white p-4 rounded-xl border border-[#1A1411]/10 flex flex-wrap gap-3 items-end">
                <div>
                  <label className="block text-[11px] font-semibold text-[#1A1411]/65 mb-1">Fecha</label>
                  <input
                    type="date"
                    required
                    value={nuevaCarta.fecha}
                    onChange={(e) => setNuevaCarta({ ...nuevaCarta, fecha: e.target.value })}
                    className="px-3 py-2 rounded-lg bg-[#FAF6F0] border border-[#1A1411]/15 text-xs"
                  />
                </div>
                <div className="flex-1 min-w-[200px]">
                  <label className="block text-[11px] font-semibold text-[#1A1411]/65 mb-1">Título de la carta</label>
                  <input
                    type="text"
                    required
                    placeholder="Ej: Carta Especial de Fin de Semana"
                    value={nuevaCarta.titulo}
                    onChange={(e) => setNuevaCarta({ ...nuevaCarta, titulo: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-[#FAF6F0] border border-[#1A1411]/15 text-xs"
                  />
                </div>
                <button type="submit" className="px-4 py-2 rounded-lg bg-[#B84A27] text-white text-xs font-semibold inline-flex items-center gap-1.5">
                  <Plus className="w-4 h-4" /> Programar nueva carta
                </button>
              </form>

              <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                {cartas.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => setCartaSelId(c.id)}
                    className={`px-3.5 py-2 rounded-lg text-xs font-semibold border shrink-0 ${
                      cartaActiva?.id === c.id
                        ? 'bg-[#1A1411] text-white border-[#1A1411]'
                        : 'bg-white border-[#1A1411]/12 text-[#1A1411]/75'
                    }`}
                  >
                    {formatFechaLima(c.fecha)} • {c.estado}
                  </button>
                ))}
              </div>

              {cartaActiva && (
                <div className="bg-white rounded-xl border border-[#1A1411]/10 overflow-hidden">
                  <div className="p-5 border-b border-[#1A1411]/10 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="font-display font-bold text-lg">{cartaActiva.titulo}</h3>
                      <p className="text-xs text-[#1A1411]/60">
                        {cartaActiva.platos.length} platos asignados • Estado: <strong>{cartaActiva.estado}</strong>
                      </p>
                    </div>
                    <button
                      onClick={() => toggleEstadoCarta(cartaActiva)}
                      className={`px-4 py-2 rounded-lg text-xs font-bold ${
                        cartaActiva.estado === 'PUBLICADA'
                          ? 'bg-amber-100 text-amber-900 hover:bg-amber-200'
                          : 'bg-[#3E5641] text-white hover:bg-[#314534]'
                      }`}
                    >
                      {cartaActiva.estado === 'PUBLICADA' ? 'Pasar a Borrador' : 'Publicar Carta'}
                    </button>
                  </div>

                  {/* Agregar plato a la carta */}
                  <form onSubmit={agregarPlatoACarta} className="p-4 bg-[#FAF6F0] border-b border-[#1A1411]/10 grid sm:grid-cols-6 gap-2.5 items-center">
                    <select
                      required
                      value={platoCartaForm.platoId}
                      onChange={(e) => {
                        const p = platos.find((x) => x.id === e.target.value)
                        setPlatoCartaForm({
                          ...platoCartaForm,
                          platoId: e.target.value,
                          precioDia: p ? Number(p.precioBase) : ''
                        })
                      }}
                      className="sm:col-span-2 px-3 py-2 rounded-lg bg-white border border-[#1A1411]/15 text-xs"
                    >
                      <option value="">Agregar plato a esta carta...</option>
                      {platos.filter((p) => p.activo).map((p) => (
                        <option key={p.id} value={p.id}>{p.nombre}</option>
                      ))}
                    </select>
                    <input
                      type="number"
                      step="0.5"
                      min="1"
                      required
                      placeholder="Precio S/"
                      value={platoCartaForm.precioDia}
                      onChange={(e) => setPlatoCartaForm({ ...platoCartaForm, precioDia: e.target.value })}
                      className="px-3 py-2 rounded-lg bg-white border border-[#1A1411]/15 text-xs"
                    />
                    <input
                      type="number"
                      min="0"
                      required
                      placeholder="Stock inicial"
                      value={platoCartaForm.cantidadDisponible}
                      onChange={(e) => setPlatoCartaForm({ ...platoCartaForm, cantidadDisponible: e.target.value })}
                      className="px-3 py-2 rounded-lg bg-white border border-[#1A1411]/15 text-xs"
                    />
                    <label className="flex items-center gap-1.5 text-xs font-medium px-2">
                      <input
                        type="checkbox"
                        checked={platoCartaForm.esPlatoDelDia}
                        onChange={(e) => setPlatoCartaForm({ ...platoCartaForm, esPlatoDelDia: e.target.checked })}
                      />
                      Plato del día
                    </label>
                    <button type="submit" className="px-3 py-2 rounded-lg bg-[#B84A27] text-white text-xs font-semibold">
                      + Asignar
                    </button>
                  </form>

                  {/* Tabla de control de stock y precios */}
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead className="bg-[#FAF6F0]/70 text-[#1A1411]/60">
                        <tr className="text-left">
                          <th className="py-2.5 px-4">Plato</th>
                          <th className="py-2.5 px-3">Precio del día (S/)</th>
                          <th className="py-2.5 px-3">Stock disponible</th>
                          <th className="py-2.5 px-3">Vendidos</th>
                          <th className="py-2.5 px-3">Destacado</th>
                          <th className="py-2.5 px-3">Estado</th>
                          <th className="py-2.5 px-4 text-right">Quitar</th>
                        </tr>
                      </thead>
                      <tbody>
                        {cartaActiva.platos.map((cp) => (
                          <tr key={cp.id} className="border-t border-[#1A1411]/6 hover:bg-[#FAF6F0]/40">
                            <td className="py-2.5 px-4">
                              <div className="flex items-center gap-2.5">
                                <img src={cp.plato.imagenUrl} alt={cp.plato.nombre} className="w-9 h-9 rounded-lg object-cover shrink-0" />
                                <div>
                                  <p className="font-semibold text-[#1A1411]">{cp.plato.nombre}</p>
                                  <p className="text-[10px] text-[#1A1411]/55">{cp.plato.categoria?.nombre}</p>
                                </div>
                              </div>
                            </td>
                            <td className="py-2.5 px-3">
                              <input
                                type="number"
                                step="0.5"
                                min="1"
                                defaultValue={Number(cp.precioDia).toFixed(2)}
                                onBlur={(e) => {
                                  const val = Number(e.target.value)
                                  if (val > 0 && val !== Number(cp.precioDia)) {
                                    actualizarItemCarta(cp, { precioDia: val })
                                  }
                                }}
                                className="w-20 px-2 py-1 rounded-md border border-[#1A1411]/15 bg-[#FAF6F0] font-semibold tabular-nums"
                              />
                            </td>
                            <td className="py-2.5 px-3">
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => actualizarItemCarta(cp, {
                                    cantidadDisponible: Math.max(0, cp.cantidadDisponible - 1),
                                    agotado: cp.cantidadDisponible - 1 <= 0
                                  })}
                                  className="w-6 h-6 rounded border border-[#1A1411]/15 bg-white flex items-center justify-center hover:bg-[#FAF6F0]"
                                >
                                  <Minus className="w-3 h-3" />
                                </button>
                                <span className="w-8 text-center font-bold tabular-nums">{cp.cantidadDisponible}</span>
                                <button
                                  type="button"
                                  onClick={() => actualizarItemCarta(cp, {
                                    cantidadDisponible: cp.cantidadDisponible + 1,
                                    agotado: false
                                  })}
                                  className="w-6 h-6 rounded border border-[#1A1411]/15 bg-white flex items-center justify-center hover:bg-[#FAF6F0]"
                                >
                                  <Plus className="w-3 h-3" />
                                </button>
                              </div>
                            </td>
                            <td className="py-2.5 px-3 tabular-nums font-medium">{cp.cantidadVendida}</td>
                            <td className="py-2.5 px-3">
                              <button
                                type="button"
                                onClick={() => actualizarItemCarta(cp, { esPlatoDelDia: !cp.esPlatoDelDia })}
                                className={`px-2 py-1 rounded text-[11px] font-semibold ${
                                  cp.esPlatoDelDia ? 'bg-[#C89B3C] text-[#1A1411]' : 'bg-[#FAF6F0] text-[#1A1411]/55 hover:text-[#1A1411]'
                                }`}
                              >
                                ★ {cp.esPlatoDelDia ? 'Plato hoy' : 'Destacar'}
                              </button>
                            </td>
                            <td className="py-2.5 px-3">
                              <button
                                type="button"
                                onClick={() => actualizarItemCarta(cp, {
                                  agotado: !cp.agotado,
                                  cantidadDisponible: cp.agotado ? Math.max(10, cp.cantidadDisponible) : 0
                                })}
                                className={`px-2.5 py-1 rounded text-[11px] font-bold ${
                                  cp.agotado ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800'
                                }`}
                              >
                                {cp.agotado ? 'Agotado' : 'Disponible'}
                              </button>
                            </td>
                            <td className="py-2.5 px-4 text-right">
                              <button
                                type="button"
                                onClick={() => quitarPlatoDeCarta(cp.platoId)}
                                className="p-1.5 rounded hover:bg-rose-50 text-rose-600"
                                title="Quitar de la carta"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ================= GESTIÓN DE PLATOS (CRUD COMPLETO) ================= */}
          {tab === 'platos' && (
            <div className="space-y-4">
              <div className="bg-white p-4 rounded-xl border border-[#1A1411]/10 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2 flex-1">
                  <div className="relative flex-1 min-w-[200px] max-w-xs">
                    <Search className="w-3.5 h-3.5 text-[#1A1411]/40 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      value={busquedaPlatos}
                      onChange={(e) => setBusquedaPlatos(e.target.value)}
                      placeholder="Buscar plato..."
                      className="w-full pl-8 pr-3 py-2 rounded-lg bg-[#FAF6F0] border border-[#1A1411]/15 text-xs"
                    />
                  </div>
                  <select
                    value={filtroCatPlato}
                    onChange={(e) => setFiltroCatPlato(e.target.value)}
                    className="px-3 py-2 rounded-lg bg-[#FAF6F0] border border-[#1A1411]/15 text-xs"
                  >
                    <option value="">Todas las categorías</option>
                    {categorias.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
                  </select>
                </div>

                <button
                  onClick={abrirModalCrearPlato}
                  className="px-4 py-2 rounded-lg bg-[#B84A27] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" /> Nuevo Plato
                </button>
              </div>

              <div className="bg-white rounded-xl border border-[#1A1411]/10 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead className="bg-[#FAF6F0] text-[#1A1411]/60">
                      <tr className="text-left">
                        <th className="py-2.5 px-4">Plato</th>
                        <th className="py-2.5 px-3">Categoría</th>
                        <th className="py-2.5 px-3">Precio Base</th>
                        <th className="py-2.5 px-3">Prep.</th>
                        <th className="py-2.5 px-3">Estado</th>
                        <th className="py-2.5 px-4 text-right">Acciones</th>
                      </tr>
                    </thead>
                    <tbody>
                      {platosFiltrados.map((p) => (
                        <tr key={p.id} className="border-t border-[#1A1411]/6 hover:bg-[#FAF6F0]/40">
                          <td className="py-2.5 px-4">
                            <div className="flex items-center gap-3">
                              <img src={p.imagenUrl} alt={p.nombre} className="w-11 h-11 rounded-lg object-cover shrink-0" />
                              <div className="min-w-0 max-w-xs">
                                <p className="font-semibold text-[#1A1411] truncate">{p.nombre}</p>
                                <p className="text-[11px] text-[#1A1411]/55 truncate">{p.descripcion}</p>
                              </div>
                            </div>
                          </td>
                          <td className="py-2.5 px-3">{p.categoria?.nombre}</td>
                          <td className="py-2.5 px-3 font-bold text-[#B84A27] tabular-nums">{formatPEN(p.precioBase)}</td>
                          <td className="py-2.5 px-3 tabular-nums">{p.tiempoPrepMin} min</td>
                          <td className="py-2.5 px-3">
                            <span className={`px-2 py-0.5 rounded text-[11px] font-semibold ${p.activo ? 'bg-emerald-100 text-emerald-800' : 'bg-stone-200 text-stone-600'}`}>
                              {p.activo ? 'Activo' : 'Inactivo'}
                            </span>
                          </td>
                          <td className="py-2.5 px-4 text-right space-x-1">
                            <button
                              onClick={() => abrirModalEditarPlato(p)}
                              className="p-1.5 rounded-lg hover:bg-[#FAF6F0] text-[#1A1411]"
                              title="Editar plato"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => eliminarODesactivarPlato(p)}
                              className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600"
                              title="Eliminar o desactivar"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ================= MESAS Y QR ================= */}
          {tab === 'mesas' && (
            <div className="space-y-4">
              <div className="bg-white p-4 rounded-xl border border-[#1A1411]/10 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-display font-bold text-base">Códigos QR del Salón</h3>
                  <p className="text-xs text-[#1A1411]/60">
                    Escanea cualquier código QR para abrir la carta digital de esa mesa.
                  </p>
                </div>
                <button
                  onClick={() => window.print()}
                  className="px-4 py-2 rounded-lg bg-[#1A1411] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5" /> Imprimir QR
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {mesas.map((m) => (
                  <MesaQRCard key={m.id} mesa={m} compact />
                ))}
              </div>
            </div>
          )}

          {/* ================= PEDIDOS ================= */}
          {tab === 'pedidos' && (
            <div className="bg-white rounded-xl border border-[#1A1411]/10 overflow-hidden">
              <div className="p-4 border-b border-[#1A1411]/10 flex flex-wrap gap-2.5 items-center justify-between">
                <div className="relative flex-1 min-w-[200px] max-w-xs">
                  <Search className="w-3.5 h-3.5 text-[#1A1411]/40 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={busquedaPedidos}
                    onChange={(e) => setBusquedaPedidos(e.target.value)}
                    placeholder="Buscar código o mesa..."
                    className="w-full pl-8 pr-3 py-2 rounded-lg bg-[#FAF6F0] border border-[#1A1411]/15 text-xs"
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  <select
                    value={filtroEstadoPedido}
                    onChange={(e) => setFiltroEstadoPedido(e.target.value)}
                    className="px-3 py-2 rounded-lg bg-[#FAF6F0] border border-[#1A1411]/15 text-xs"
                  >
                    <option value="">Todos los estados</option>
                    <option value="PENDIENTE_PAGO">Pendiente pago</option>
                    <option value="CONFIRMADO">Confirmado</option>
                    <option value="EN_PREPARACION">En preparación</option>
                    <option value="LISTO">Listo</option>
                    <option value="ASIGNADO_A_MOZO">En camino</option>
                    <option value="ENTREGADO">Entregado</option>
                    <option value="CANCELADO">Cancelado</option>
                  </select>
                  <select
                    value={filtroEstadoPago}
                    onChange={(e) => setFiltroEstadoPago(e.target.value)}
                    className="px-3 py-2 rounded-lg bg-[#FAF6F0] border border-[#1A1411]/15 text-xs"
                  >
                    <option value="">Todos los pagos</option>
                    <option value="APROBADO">Aprobado</option>
                    <option value="SIMULADO">Simulado</option>
                    <option value="PENDIENTE">Pendiente</option>
                  </select>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-[#FAF6F0] text-[#1A1411]/60">
                    <tr className="text-left">
                      <th className="py-2.5 px-4">Código</th>
                      <th className="py-2.5 px-3">Mesa</th>
                      <th className="py-2.5 px-3">Fecha / Hora</th>
                      <th className="py-2.5 px-3">Estado</th>
                      <th className="py-2.5 px-3">Pago</th>
                      <th className="py-2.5 px-3 text-right">Total</th>
                      <th className="py-2.5 px-4 text-right">Detalle</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pedidosFiltrados.map((p) => (
                      <tr key={p.id} className="border-t border-[#1A1411]/6 hover:bg-[#FAF6F0]/40">
                        <td className="py-2.5 px-4 font-bold">{p.codigo}</td>
                        <td className="py-2.5 px-3">{p.mesa?.codigo}</td>
                        <td className="py-2.5 px-3 tabular-nums">{formatHoraLima(p.fechaCreacion)}</td>
                        <td className="py-2.5 px-3"><EstadoPedidoBadge estado={p.estadoPedido} /></td>
                        <td className="py-2.5 px-3"><EstadoPagoBadge estado={p.estadoPago} /></td>
                        <td className="py-2.5 px-3 text-right font-bold tabular-nums">{formatPEN(p.total)}</td>
                        <td className="py-2.5 px-4 text-right">
                          <button
                            onClick={() => setPedidoDetalle(p)}
                            className="p-1.5 rounded-lg hover:bg-[#FAF6F0] text-[#B84A27]"
                            title="Ver detalle"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ================= PROMOCIONES ================= */}
          {tab === 'promociones' && (
            <div className="space-y-4">
              <form onSubmit={crearPromo} className="bg-white p-4 rounded-xl border border-[#1A1411]/10 grid sm:grid-cols-4 gap-3">
                <input required placeholder="Código (ej: VERANO15)" value={nuevaPromo.codigo} onChange={(e) => setNuevaPromo({ ...nuevaPromo, codigo: e.target.value })} className="px-3 py-2 rounded-lg bg-[#FAF6F0] border border-[#1A1411]/15 text-xs uppercase" />
                <input required placeholder="Nombre" value={nuevaPromo.nombre} onChange={(e) => setNuevaPromo({ ...nuevaPromo, nombre: e.target.value })} className="px-3 py-2 rounded-lg bg-[#FAF6F0] border border-[#1A1411]/15 text-xs" />
                <select value={nuevaPromo.tipo} onChange={(e) => setNuevaPromo({ ...nuevaPromo, tipo: e.target.value })} className="px-3 py-2 rounded-lg bg-[#FAF6F0] border border-[#1A1411]/15 text-xs">
                  <option value="PORCENTAJE">Porcentaje (%)</option>
                  <option value="MONTO_FIJO">Monto fijo (S/)</option>
                </select>
                <input required type="number" placeholder="Valor" value={nuevaPromo.valor} onChange={(e) => setNuevaPromo({ ...nuevaPromo, valor: e.target.value })} className="px-3 py-2 rounded-lg bg-[#FAF6F0] border border-[#1A1411]/15 text-xs" />
                <input required placeholder="Descripción" value={nuevaPromo.descripcion} onChange={(e) => setNuevaPromo({ ...nuevaPromo, descripcion: e.target.value })} className="sm:col-span-3 px-3 py-2 rounded-lg bg-[#FAF6F0] border border-[#1A1411]/15 text-xs" />
                <button type="submit" className="px-4 py-2 rounded-lg bg-[#B84A27] text-white text-xs font-semibold">Crear promoción</button>
              </form>

              <div className="grid sm:grid-cols-2 gap-4">
                {promociones.map((pr) => (
                  <div key={pr.id} className="bg-white p-4 rounded-xl border border-[#1A1411]/10 flex justify-between items-center gap-3">
                    <div className="min-w-0">
                      <span className="font-bold text-sm text-[#B84A27]">{pr.codigo}</span>
                      <p className="font-semibold text-sm truncate">{pr.nombre}</p>
                      <p className="text-xs text-[#1A1411]/60">{pr.descripcion}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => togglePromo(pr)}
                        className={`px-3 py-1 rounded text-xs font-bold ${pr.activa ? 'bg-emerald-100 text-emerald-800' : 'bg-stone-200 text-stone-700'}`}
                      >
                        {pr.activa ? 'Activa' : 'Inactiva'}
                      </button>
                      <button onClick={() => eliminarPromo(pr.id)} className="p-1.5 rounded hover:bg-rose-50 text-rose-600">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ================= USUARIOS ================= */}
          {tab === 'usuarios' && (
            <div className="space-y-4">
              <form onSubmit={crearUsuario} className="bg-white p-4 rounded-xl border border-[#1A1411]/10 grid sm:grid-cols-5 gap-3">
                <input required placeholder="Nombre" value={nuevoUsuario.nombre} onChange={(e) => setNuevoUsuario({ ...nuevoUsuario, nombre: e.target.value })} className="px-3 py-2 rounded-lg bg-[#FAF6F0] border border-[#1A1411]/15 text-xs" />
                <input required type="email" placeholder="Correo" value={nuevoUsuario.email} onChange={(e) => setNuevoUsuario({ ...nuevoUsuario, email: e.target.value })} className="px-3 py-2 rounded-lg bg-[#FAF6F0] border border-[#1A1411]/15 text-xs" />
                <input required type="password" placeholder="Contraseña" value={nuevoUsuario.password} onChange={(e) => setNuevoUsuario({ ...nuevoUsuario, password: e.target.value })} className="px-3 py-2 rounded-lg bg-[#FAF6F0] border border-[#1A1411]/15 text-xs" />
                <select value={nuevoUsuario.rol} onChange={(e) => setNuevoUsuario({ ...nuevoUsuario, rol: e.target.value })} className="px-3 py-2 rounded-lg bg-[#FAF6F0] border border-[#1A1411]/15 text-xs">
                  <option value="MOZO">Mozo</option>
                  <option value="CHEF">Chef</option>
                  <option value="ADMIN">Administrador</option>
                </select>
                <button type="submit" className="px-4 py-2 rounded-lg bg-[#B84A27] text-white text-xs font-semibold">Crear personal</button>
              </form>

              <div className="bg-white rounded-xl border border-[#1A1411]/10 overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-[#FAF6F0] text-[#1A1411]/60">
                    <tr className="text-left">
                      <th className="py-2.5 px-4">Nombre</th>
                      <th className="py-2.5 px-3">Correo</th>
                      <th className="py-2.5 px-3">Rol asignado</th>
                      <th className="py-2.5 px-4 text-right">Estado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {usuarios.map((u) => (
                      <tr key={u.id} className="border-t border-[#1A1411]/6">
                        <td className="py-2.5 px-4 font-semibold">{u.nombre}</td>
                        <td className="py-2.5 px-3">{u.email}</td>
                        <td className="py-2.5 px-3">
                          <select
                            value={u.rol}
                            onChange={(e) => actualizarUsuario(u, { rol: e.target.value })}
                            className="px-2 py-1 rounded border border-[#1A1411]/15 bg-[#FAF6F0] text-xs font-semibold"
                          >
                            <option value="ADMIN">ADMIN</option>
                            <option value="CHEF">CHEF</option>
                            <option value="MOZO">MOZO</option>
                            <option value="CLIENTE">CLIENTE</option>
                          </select>
                        </td>
                        <td className="py-2.5 px-4 text-right">
                          <button
                            onClick={() => actualizarUsuario(u, { activo: !u.activo })}
                            className={`px-2.5 py-1 rounded text-[11px] font-bold ${u.activo ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}
                          >
                            {u.activo ? 'Activo' : 'Desactivado'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ================= RESEÑAS ================= */}
          {tab === 'resenas' && (
            <div className="space-y-4">
              <div className="bg-white p-5 rounded-xl border border-[#1A1411]/10 flex items-center gap-8">
                <div>
                  <p className="text-xs text-[#1A1411]/55">Promedio general</p>
                  <p className="font-display font-bold text-3xl text-[#C89B3C]">{resenasData.promedioGeneral} ★</p>
                </div>
                <div>
                  <p className="text-xs text-[#1A1411]/55">Total de reseñas</p>
                  <p className="font-display font-bold text-3xl">{resenasData.total}</p>
                </div>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                {resenasData.resenas.map((r) => (
                  <div key={r.id} className="bg-white p-4 rounded-xl border border-[#1A1411]/10 space-y-1.5">
                    <div className="flex justify-between text-xs font-bold">
                      <span>{r.pedido?.codigo} ({r.pedido?.mesa?.codigo})</span>
                      <span className="text-[#C89B3C]">{r.calificacionGeneral}/5 ★</span>
                    </div>
                    <p className="text-sm text-[#1A1411]/80">{r.comentario || 'Sin comentario escrito.'}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ================= REPORTES Y CSV ================= */}
          {tab === 'reportes' && resumen && (
            <div className="bg-white p-6 rounded-xl border border-[#1A1411]/10 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-display font-bold text-lg">Reportes y Exportación CSV</h3>
                  <p className="text-xs text-[#1A1411]/60">Descarga el detalle de pedidos, importes y pagos del periodo.</p>
                </div>
                <button
                  onClick={descargarCSV}
                  className="px-4 py-2 rounded-lg bg-[#3E5641] text-white text-xs font-bold inline-flex items-center gap-2 hover:bg-[#314534]"
                >
                  <Download className="w-4 h-4" /> Exportar CSV
                </button>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-[#FAF6F0] border border-[#1A1411]/10">
                  <h4 className="font-bold text-xs uppercase tracking-wider text-[#1A1411]/60 mb-2">Métodos de Pago</h4>
                  {resumen.metodosPago.map((m) => (
                    <div key={m.metodo} className="flex justify-between text-sm py-1">
                      <span>{m.metodo}</span>
                      <span className="font-bold tabular-nums">{m.cantidad}</span>
                    </div>
                  ))}
                </div>
                <div className="p-4 rounded-xl bg-[#FAF6F0] border border-[#1A1411]/10">
                  <h4 className="font-bold text-xs uppercase tracking-wider text-[#1A1411]/60 mb-2">Pedidos por Estado</h4>
                  {resumen.pedidosPorEstado.map((e) => (
                    <div key={e.estado} className="flex justify-between text-sm py-1">
                      <span>{e.estado}</span>
                      <span className="font-bold tabular-nums">{e.cantidad}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Modal Crear / Editar Plato */}
      {platoModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#1A1411]/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={guardarPlato} className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#1A1411]/10 pb-3">
              <h3 className="font-display font-bold text-lg">{platoEditId ? 'Editar Plato' : 'Nuevo Plato'}</h3>
              <button type="button" onClick={() => setPlatoModalOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-3 text-xs">
              <div className="sm:col-span-2">
                <label className="block font-semibold mb-1">Nombre del plato</label>
                <input required value={platoForm.nombre} onChange={(e) => setPlatoForm({ ...platoForm, nombre: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-[#FAF6F0] border border-[#1A1411]/15" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Categoría</label>
                <select value={platoForm.categoriaId} onChange={(e) => setPlatoForm({ ...platoForm, categoriaId: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-[#FAF6F0] border border-[#1A1411]/15">
                  {categorias.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Precio base (S/)</label>
                <input required type="number" step="0.5" min="1" value={platoForm.precioBase} onChange={(e) => setPlatoForm({ ...platoForm, precioBase: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-[#FAF6F0] border border-[#1A1411]/15" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Tiempo prep. (min)</label>
                <input required type="number" min="1" value={platoForm.tiempoPrepMin} onChange={(e) => setPlatoForm({ ...platoForm, tiempoPrepMin: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-[#FAF6F0] border border-[#1A1411]/15" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Foto predefinida</label>
                <select onChange={(e) => e.target.value && setPlatoForm({ ...platoForm, imagenUrl: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-[#FAF6F0] border border-[#1A1411]/15">
                  <option value="">Elegir de galería...</option>
                  {FOTOS_PLATOS.map((f) => <option key={f.url} value={f.url}>{f.label}</option>)}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block font-semibold mb-1">URL o ruta de imagen</label>
                <input required value={platoForm.imagenUrl} onChange={(e) => setPlatoForm({ ...platoForm, imagenUrl: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-[#FAF6F0] border border-[#1A1411]/15" />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-semibold mb-1">Descripción</label>
                <textarea required rows={2} value={platoForm.descripcion} onChange={(e) => setPlatoForm({ ...platoForm, descripcion: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-[#FAF6F0] border border-[#1A1411]/15" />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-semibold mb-1">Ingredientes (separados por coma)</label>
                <input value={platoForm.ingredientes} onChange={(e) => setPlatoForm({ ...platoForm, ingredientes: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-[#FAF6F0] border border-[#1A1411]/15" />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-semibold mb-1">Alérgenos (separados por coma)</label>
                <input value={platoForm.alergenos} onChange={(e) => setPlatoForm({ ...platoForm, alergenos: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-[#FAF6F0] border border-[#1A1411]/15" />
              </div>
              <label className="flex items-center gap-2 font-medium">
                <input type="checkbox" checked={platoForm.recomendadoChef} onChange={(e) => setPlatoForm({ ...platoForm, recomendadoChef: e.target.checked })} />
                Recomendado del chef
              </label>
              <label className="flex items-center gap-2 font-medium">
                <input type="checkbox" checked={platoForm.activo} onChange={(e) => setPlatoForm({ ...platoForm, activo: e.target.checked })} />
                Plato activo
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setPlatoModalOpen(false)} className="px-4 py-2 rounded-lg border border-[#1A1411]/15 text-xs font-semibold">
                Cancelar
              </button>
              <button type="submit" className="px-5 py-2 rounded-lg bg-[#B84A27] text-white text-xs font-semibold">
                {platoEditId ? 'Guardar cambios' : 'Crear plato'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Detalle de Pedido */}
      {pedidoDetalle && (
        <div className="fixed inset-0 z-50 bg-[#1A1411]/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#1A1411]/10 pb-3">
              <div>
                <h3 className="font-display font-bold text-lg">{pedidoDetalle.codigo}</h3>
                <p className="text-xs text-[#1A1411]/60">{pedidoDetalle.mesa?.codigo} • {formatHoraLima(pedidoDetalle.fechaCreacion)}</p>
              </div>
              <button onClick={() => setPedidoDetalle(null)}><X className="w-5 h-5" /></button>
            </div>

            <div className="flex flex-wrap gap-2 items-center">
              <EstadoPedidoBadge estado={pedidoDetalle.estadoPedido} />
              <EstadoPagoBadge estado={pedidoDetalle.estadoPago} />
              {pedidoDetalle.pagos?.[0]?.comprobante && (
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-amber-500/15 text-amber-400 border border-amber-500/30">
                  {pedidoDetalle.pagos[0].comprobante}
                </span>
              )}
            </div>

            <div className="space-y-1.5 text-xs border-y border-[#1A1411]/10 py-3">
              {pedidoDetalle.detalles?.map((d) => (
                <div key={d.id} className="flex justify-between">
                  <span>{d.cantidad}x {d.nombrePlato}</span>
                  <span className="font-semibold tabular-nums">{formatPEN(d.subtotal)}</span>
                </div>
              ))}
              <div className="flex justify-between font-bold text-sm pt-2 border-t border-[#1A1411]/10">
                <span>Total</span>
                <span className="text-[#B84A27] tabular-nums">{formatPEN(pedidoDetalle.total)}</span>
              </div>
            </div>

            {pedidoDetalle.pagos?.length > 0 && (
              <button
                onClick={() => setComprobanteModal(pedidoDetalle)}
                className="w-full py-2 rounded-lg bg-[#B84A27] text-white text-xs font-bold hover:bg-[#96381A] inline-flex items-center justify-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                Ver / Imprimir Comprobante
              </button>
            )}

            {['PENDIENTE_PAGO', 'CONFIRMADO'].includes(pedidoDetalle.estadoPedido) && (
              <button
                onClick={() => cambiarEstadoPedidoAdmin(pedidoDetalle.id, 'CANCELADO')}
                className="w-full py-2 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold hover:bg-rose-100"
              >
                Cancelar pedido y restituir stock
              </button>
            )}
          </div>
        </div>
      )}

      <ComprobanteModal
        pedido={comprobanteModal}
        onCerrar={() => setComprobanteModal(null)}
      />

      <AsistenteDrawer
        abierto={asistenteAbierto}
        onCerrar={() => setAsistenteAbierto(false)}
        rol="ADMIN"
      />
    </div>
  )
}
