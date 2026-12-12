import { useEffect, useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import {
  LayoutDashboard, BookOpen, UtensilsCrossed, ClipboardList, Tag, Users, Star,
  BarChart3, Download, Sparkles, LogOut, Plus, Menu, X, QrCode
} from 'lucide-react'
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, LineChart, Line
} from 'recharts'
import { apiFetch } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import { useSocket } from '../../hooks/useSocket'
import { formatPEN, formatFechaLima, formatHoraLima } from '../../utils/formato'
import { EstadoPedidoBadge, EstadoPagoBadge } from '../../components/EstadoBadge'
import { MesaQRCard } from '../../components/MesaQRModal'
import AsistenteDrawer from '../asistente/AsistenteDrawer'

const TABS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'carta', label: 'Carta del Día', icon: BookOpen },
  { id: 'platos', label: 'Gestión de Platos', icon: UtensilsCrossed },
  { id: 'mesas', label: 'Mesas y QR', icon: QrCode },
  { id: 'pedidos', label: 'Pedidos', icon: ClipboardList },
  { id: 'promociones', label: 'Promociones', icon: Tag },
  { id: 'usuarios', label: 'Personal y Usuarios', icon: Users },
  { id: 'resenas', label: 'Reseñas', icon: Star },
  { id: 'reportes', label: 'Reportes y CSV', icon: BarChart3 }
]

export default function AdminPage() {
  const { token, usuario, logout } = useAuth()
  const [tab, setTab] = useState('dashboard')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [asistenteAbierto, setAsistenteAbierto] = useState(false)
  const [periodo, setPeriodo] = useState('30d')
  const [aviso, setAviso] = useState('')

  // Datos
  const [resumen, setResumen] = useState(null)
  const [cartas, setCartas] = useState([])
  const [cartaSelId, setCartaSelId] = useState('')
  const [platos, setPlatos] = useState([])
  const [categorias, setCategorias] = useState([])
  const [pedidos, setPedidos] = useState([])
  const [filtroEstadoPedido, setFiltroEstadoPedido] = useState('')
  const [promociones, setPromociones] = useState([])
  const [usuarios, setUsuarios] = useState([])
  const [mesas, setMesas] = useState([])
  const [resenasData, setResenasData] = useState({ total: 0, promedioGeneral: 0, resenas: [] })

  // Formularios
  const [nuevaCarta, setNuevaCarta] = useState({ fecha: '', titulo: '', estado: 'BORRADOR' })
  const [platoCartaForm, setPlatoCartaForm] = useState({ platoId: '', precioDia: '', cantidadDisponible: 20, esPlatoDelDia: false })
  const [nuevoPlato, setNuevoPlato] = useState({
    nombre: '', descripcion: '', precioBase: '', imagenUrl: '', categoriaId: '', tiempoPrepMin: 12,
    ingredientes: '', alergenos: '', recomendadoChef: false
  })
  const [nuevaPromo, setNuevaPromo] = useState({
    codigo: '', nombre: '', descripcion: '', tipo: 'PORCENTAJE', valor: 10, montoMinimo: 30,
    fechaInicio: new Date().toISOString().slice(0, 10),
    fechaFin: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10)
  })
  const [nuevoUsuario, setNuevoUsuario] = useState({ nombre: '', email: '', password: '', rol: 'MOZO' })

  const notificar = (msg) => {
    setAviso(msg)
    setTimeout(() => setAviso(''), 3500)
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
      if (catData.length > 0 && !nuevoPlato.categoriaId) {
        setNuevoPlato((prev) => ({ ...prev, categoriaId: catData[0].id }))
      }
      setPedidos(pedData)
      setPromociones(prData)
      setUsuarios(uData)
      setResenasData(rData)
      setMesas(mData)
    } catch (err) {
      notificar(err.message)
    }
  }, [periodo, cartaSelId, nuevoPlato.categoriaId])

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
      notificar('Plato actualizado en la carta')
      cargarTodo()
    } catch (err) {
      notificar(err.message)
    }
  }

  const toggleAgotadoCarta = async (cp) => {
    if (!cartaActiva) return
    try {
      await apiFetch(`/api/cartas/${cartaActiva.id}/platos`, {
        method: 'PUT',
        body: JSON.stringify({
          platoId: cp.platoId,
          precioDia: Number(cp.precioDia),
          cantidadDisponible: cp.agotado ? Math.max(10, cp.cantidadDisponible) : 0,
          agotado: !cp.agotado,
          esPlatoDelDia: cp.esPlatoDelDia
        })
      })
      cargarTodo()
    } catch (err) {
      notificar(err.message)
    }
  }

  const crearPlato = async (e) => {
    e.preventDefault()
    try {
      await apiFetch('/api/platos', {
        method: 'POST',
        body: JSON.stringify({
          ...nuevoPlato,
          precioBase: Number(nuevoPlato.precioBase),
          tiempoPrepMin: Number(nuevoPlato.tiempoPrepMin),
          ingredientes: nuevoPlato.ingredientes.split(',').map((s) => s.trim()).filter(Boolean),
          alergenos: nuevoPlato.alergenos.split(',').map((s) => s.trim()).filter(Boolean)
        })
      })
      notificar('Plato creado en el catálogo')
      setNuevoPlato({
        nombre: '', descripcion: '', precioBase: '', imagenUrl: '',
        categoriaId: categorias[0]?.id || '', tiempoPrepMin: 12,
        ingredientes: '', alergenos: '', recomendadoChef: false
      })
      cargarTodo()
    } catch (err) {
      notificar(err.message)
    }
  }

  const crearPromo = async (e) => {
    e.preventDefault()
    try {
      await apiFetch('/api/promociones', { method: 'POST', body: JSON.stringify(nuevaPromo) })
      notificar('Promoción creada')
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

  const toggleUsuario = async (u) => {
    try {
      await apiFetch(`/api/usuarios/${u.id}`, { method: 'PATCH', body: JSON.stringify({ activo: !u.activo }) })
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

  const pedidosFiltrados = filtroEstadoPedido
    ? pedidos.filter((p) => p.estadoPedido === filtroEstadoPedido)
    : pedidos

  return (
    <div className="min-h-screen bg-[#FAF6F0] text-[#241B15] flex">
      {/* Sidebar Desktop + Mobile */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 w-64 bg-[#241B15] text-[#FAF6F0] flex flex-col transition-transform lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-white/10">
          <div>
            <span className="font-display font-bold text-lg block leading-none">Sabores Milenarios</span>
            <span className="text-[11px] text-[#C89B3C]">Administración</span>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden">
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {TABS.map((t) => {
            const Icon = t.icon
            const activo = tab === t.id
            return (
              <button
                key={t.id}
                onClick={() => {
                  setTab(t.id)
                  setSidebarOpen(false)
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  activo ? 'bg-[#B84A27] text-white' : 'text-[#FAF6F0]/75 hover:bg-white/10'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{t.label}</span>
              </button>
            )
          })}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-2 text-xs">
          <p className="font-semibold truncate">{usuario?.nombre}</p>
          <div className="flex gap-2">
            <Link to="/" className="flex-1 py-1.5 text-center rounded-lg bg-white/10 hover:bg-white/15">
              Inicio
            </Link>
            <button onClick={logout} className="px-3 py-1.5 rounded-lg bg-rose-600/80 hover:bg-rose-600">
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-[#241B15]/10 px-4 sm:px-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => setSidebarOpen(true)} className="lg:hidden p-2 rounded-lg bg-[#FAF6F0]">
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="font-display font-bold text-xl">
              {TABS.find((t) => t.id === tab)?.label}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={periodo}
              onChange={(e) => setPeriodo(e.target.value)}
              className="px-3 py-1.5 rounded-xl bg-[#FAF6F0] border border-[#241B15]/15 text-xs font-semibold"
            >
              <option value="hoy">Hoy</option>
              <option value="7d">Últimos 7 días</option>
              <option value="30d">Últimos 30 días</option>
              <option value="todo">Todo</option>
            </select>
            <button
              onClick={() => setAsistenteAbierto(true)}
              className="px-3 py-1.5 rounded-xl bg-[#3E5641] text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Sparkles className="w-4 h-4" />
              <span className="hidden sm:inline">Asistente IA</span>
            </button>
          </div>
        </header>

        {aviso && (
          <div className="bg-[#3E5641] text-white text-xs font-semibold px-6 py-2">
            {aviso}
          </div>
        )}

        <main className="p-4 sm:p-6 space-y-6 max-w-7xl w-full mx-auto">
          {tab === 'dashboard' && resumen && (
            <>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'Ingresos', val: formatPEN(resumen.kpis.ingresosTotales) },
                  { label: 'Pedidos recibidos', val: resumen.kpis.pedidosRecibidos },
                  { label: 'Platos vendidos', val: resumen.kpis.platosVendidos },
                  { label: 'Calificación promedio', val: `${resumen.kpis.calificacionPromedio} / 5 ★` },
                  { label: 'Pedidos pendientes', val: resumen.kpis.pedidosPendientes },
                  { label: 'Pedidos entregados', val: resumen.kpis.pedidosEntregados },
                  { label: 'Mesas ocupadas', val: `${resumen.kpis.mesasOcupadas} / ${resumen.kpis.totalMesas}` }
                ].map((kpi) => (
                  <div key={kpi.label} className="bg-white p-4 rounded-2xl border border-[#241B15]/10 shadow-xs">
                    <p className="text-xs text-[#241B15]/60 font-medium">{kpi.label}</p>
                    <p className="font-display font-bold text-2xl mt-1 text-[#241B15] tabular-nums">{kpi.val}</p>
                  </div>
                ))}
              </div>

              <div className="grid lg:grid-cols-2 gap-6">
                <div className="bg-white p-5 rounded-2xl border border-[#241B15]/10 h-80 flex flex-col">
                  <h3 className="font-display font-bold text-base mb-3">Platos más vendidos</h3>
                  <div className="flex-1">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={resumen.topPlatos}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
                        <XAxis dataKey="nombre" tick={{ fontSize: 11 }} />
                        <YAxis tick={{ fontSize: 11 }} />
                        <Tooltip />
                        <Bar dataKey="cantidad" fill="#B84A27" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-[#241B15]/10 h-80 flex flex-col">
                  <h3 className="font-display font-bold text-base mb-3">Evolución de ingresos (S/)</h3>
                  <div className="flex-1">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={resumen.ventasPorFecha}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
                        <XAxis dataKey="fecha" tick={{ fontSize: 11 }} />
                        <YAxis tick={{ fontSize: 11 }} />
                        <Tooltip />
                        <Line type="monotone" dataKey="ingresos" stroke="#3E5641" strokeWidth={2.5} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </>
          )}

          {tab === 'carta' && (
            <div className="space-y-6">
              <form onSubmit={crearCarta} className="bg-white p-4 rounded-2xl border border-[#241B15]/10 flex flex-wrap gap-3 items-end">
                <div>
                  <label className="block text-xs font-semibold mb-1">Fecha</label>
                  <input
                    type="date"
                    required
                    value={nuevaCarta.fecha}
                    onChange={(e) => setNuevaCarta({ ...nuevaCarta, fecha: e.target.value })}
                    className="px-3 py-2 rounded-xl bg-[#FAF6F0] border border-[#241B15]/15 text-xs"
                  />
                </div>
                <div className="flex-1 min-w-[200px]">
                  <label className="block text-xs font-semibold mb-1">Título de la carta</label>
                  <input
                    type="text"
                    required
                    placeholder="Ej: Carta Especial Fin de Semana"
                    value={nuevaCarta.titulo}
                    onChange={(e) => setNuevaCarta({ ...nuevaCarta, titulo: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#FAF6F0] border border-[#241B15]/15 text-xs"
                  />
                </div>
                <button type="submit" className="px-4 py-2 rounded-xl bg-[#B84A27] text-white text-xs font-semibold inline-flex items-center gap-1">
                  <Plus className="w-4 h-4" /> Crear carta
                </button>
              </form>

              <div className="flex gap-2 overflow-x-auto">
                {cartas.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => setCartaSelId(c.id)}
                    className={`px-4 py-2 rounded-xl text-xs font-semibold border shrink-0 ${
                      cartaActiva?.id === c.id ? 'bg-[#241B15] text-white border-[#241B15]' : 'bg-white border-[#241B15]/15'
                    }`}
                  >
                    {formatFechaLima(c.fecha)} • {c.estado}
                  </button>
                ))}
              </div>

              {cartaActiva && (
                <div className="bg-white p-5 rounded-2xl border border-[#241B15]/10 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="font-display font-bold text-lg">{cartaActiva.titulo}</h3>
                      <p className="text-xs text-[#241B15]/60">Estado actual: <strong>{cartaActiva.estado}</strong></p>
                    </div>
                    <button
                      onClick={() => toggleEstadoCarta(cartaActiva)}
                      className={`px-4 py-2 rounded-xl text-xs font-bold ${
                        cartaActiva.estado === 'PUBLICADA' ? 'bg-amber-100 text-amber-900' : 'bg-[#3E5641] text-white'
                      }`}
                    >
                      {cartaActiva.estado === 'PUBLICADA' ? 'Pasar a Borrador' : 'Publicar Carta'}
                    </button>
                  </div>

                  <form onSubmit={agregarPlatoACarta} className="grid sm:grid-cols-5 gap-2 p-3 rounded-xl bg-[#FAF6F0] border border-[#241B15]/10">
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
                      className="sm:col-span-2 px-3 py-2 rounded-lg bg-white border border-[#241B15]/15 text-xs"
                    >
                      <option value="">Seleccionar plato...</option>
                      {platos.map((p) => (
                        <option key={p.id} value={p.id}>{p.nombre}</option>
                      ))}
                    </select>
                    <input
                      type="number"
                      step="0.5"
                      required
                      placeholder="Precio S/"
                      value={platoCartaForm.precioDia}
                      onChange={(e) => setPlatoCartaForm({ ...platoCartaForm, precioDia: e.target.value })}
                      className="px-3 py-2 rounded-lg bg-white border border-[#241B15]/15 text-xs"
                    />
                    <input
                      type="number"
                      required
                      placeholder="Stock"
                      value={platoCartaForm.cantidadDisponible}
                      onChange={(e) => setPlatoCartaForm({ ...platoCartaForm, cantidadDisponible: e.target.value })}
                      className="px-3 py-2 rounded-lg bg-white border border-[#241B15]/15 text-xs"
                    />
                    <button type="submit" className="px-3 py-2 rounded-lg bg-[#B84A27] text-white text-xs font-semibold">
                      Guardar en carta
                    </button>
                  </form>

                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="border-b border-[#241B15]/10 text-left text-[#241B15]/60">
                          <th className="py-2">Plato</th>
                          <th className="py-2">Precio</th>
                          <th className="py-2">Disponible</th>
                          <th className="py-2">Vendidos</th>
                          <th className="py-2">Estado</th>
                        </tr>
                      </thead>
                      <tbody>
                        {cartaActiva.platos.map((cp) => (
                          <tr key={cp.id} className="border-b border-[#241B15]/5">
                            <td className="py-2.5 font-semibold">{cp.plato.nombre}</td>
                            <td className="py-2.5 tabular-nums">{formatPEN(cp.precioDia)}</td>
                            <td className="py-2.5 tabular-nums">{cp.cantidadDisponible}</td>
                            <td className="py-2.5 tabular-nums">{cp.cantidadVendida}</td>
                            <td className="py-2.5">
                              <button
                                onClick={() => toggleAgotadoCarta(cp)}
                                className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                                  cp.agotado ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800'
                                }`}
                              >
                                {cp.agotado ? 'Agotado' : 'Disponible'}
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

          {tab === 'platos' && (
            <div className="space-y-6">
              <form onSubmit={crearPlato} className="bg-white p-5 rounded-2xl border border-[#241B15]/10 grid sm:grid-cols-3 gap-3">
                <input
                  required
                  placeholder="Nombre del plato"
                  value={nuevoPlato.nombre}
                  onChange={(e) => setNuevoPlato({ ...nuevoPlato, nombre: e.target.value })}
                  className="px-3 py-2 rounded-xl bg-[#FAF6F0] border border-[#241B15]/15 text-xs"
                />
                <select
                  value={nuevoPlato.categoriaId}
                  onChange={(e) => setNuevoPlato({ ...nuevoPlato, categoriaId: e.target.value })}
                  className="px-3 py-2 rounded-xl bg-[#FAF6F0] border border-[#241B15]/15 text-xs"
                >
                  {categorias.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
                </select>
                <input
                  required
                  type="number"
                  step="0.5"
                  placeholder="Precio base (S/)"
                  value={nuevoPlato.precioBase}
                  onChange={(e) => setNuevoPlato({ ...nuevoPlato, precioBase: e.target.value })}
                  className="px-3 py-2 rounded-xl bg-[#FAF6F0] border border-[#241B15]/15 text-xs"
                />
                <input
                  required
                  type="url"
                  placeholder="URL de fotografía HTTPS"
                  value={nuevoPlato.imagenUrl}
                  onChange={(e) => setNuevoPlato({ ...nuevoPlato, imagenUrl: e.target.value })}
                  className="sm:col-span-2 px-3 py-2 rounded-xl bg-[#FAF6F0] border border-[#241B15]/15 text-xs"
                />
                <input
                  type="number"
                  placeholder="Minutos prep."
                  value={nuevoPlato.tiempoPrepMin}
                  onChange={(e) => setNuevoPlato({ ...nuevoPlato, tiempoPrepMin: e.target.value })}
                  className="px-3 py-2 rounded-xl bg-[#FAF6F0] border border-[#241B15]/15 text-xs"
                />
                <input
                  required
                  placeholder="Descripción"
                  value={nuevoPlato.descripcion}
                  onChange={(e) => setNuevoPlato({ ...nuevoPlato, descripcion: e.target.value })}
                  className="sm:col-span-3 px-3 py-2 rounded-xl bg-[#FAF6F0] border border-[#241B15]/15 text-xs"
                />
                <input
                  placeholder="Ingredientes (separados por coma)"
                  value={nuevoPlato.ingredientes}
                  onChange={(e) => setNuevoPlato({ ...nuevoPlato, ingredientes: e.target.value })}
                  className="sm:col-span-2 px-3 py-2 rounded-xl bg-[#FAF6F0] border border-[#241B15]/15 text-xs"
                />
                <button type="submit" className="px-4 py-2 rounded-xl bg-[#B84A27] text-white text-xs font-semibold">
                  + Crear Plato
                </button>
              </form>

              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {platos.map((p) => (
                  <div key={p.id} className="bg-white rounded-2xl overflow-hidden border border-[#241B15]/10 flex flex-col">
                    <img src={p.imagenUrl} alt={p.nombre} className="h-36 w-full object-cover" />
                    <div className="p-4 flex-1 flex flex-col justify-between">
                      <div>
                        <div className="flex justify-between font-bold text-sm">
                          <span>{p.nombre}</span>
                          <span className="text-[#B84A27]">{formatPEN(p.precioBase)}</span>
                        </div>
                        <p className="text-xs text-[#241B15]/65 mt-1">{p.categoria?.nombre} • {p.tiempoPrepMin} min</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'mesas' && (
            <div className="space-y-4">
              <div className="bg-white p-4 rounded-2xl border border-[#241B15]/10 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-display font-bold text-lg">Códigos QR del Salón</h3>
                  <p className="text-xs text-[#241B15]/60">
                    Cada código QR enlaza directamente a la carta de su mesa. Imprime o abre cualquier mesa para probar.
                  </p>
                </div>
                <button
                  onClick={() => window.print()}
                  className="px-4 py-2 rounded-xl bg-[#241B15] text-white text-xs font-semibold"
                >
                  Imprimir página de QR
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {mesas.map((m) => (
                  <MesaQRCard key={m.id} mesa={m} compact />
                ))}
              </div>
            </div>
          )}

          {tab === 'pedidos' && (
            <div className="bg-white p-5 rounded-2xl border border-[#241B15]/10 space-y-4">
              <div className="flex flex-wrap gap-2 items-center justify-between">
                <h3 className="font-display font-bold text-base">Historial completo de pedidos</h3>
                <select
                  value={filtroEstadoPedido}
                  onChange={(e) => setFiltroEstadoPedido(e.target.value)}
                  className="px-3 py-1.5 rounded-xl bg-[#FAF6F0] border border-[#241B15]/15 text-xs"
                >
                  <option value="">Todos los estados</option>
                  <option value="CONFIRMADO">Confirmado</option>
                  <option value="EN_PREPARACION">En preparación</option>
                  <option value="LISTO">Listo</option>
                  <option value="ENTREGADO">Entregado</option>
                  <option value="CANCELADO">Cancelado</option>
                </select>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-[#241B15]/10 text-left text-[#241B15]/60">
                      <th className="py-2">Código</th>
                      <th className="py-2">Mesa</th>
                      <th className="py-2">Hora</th>
                      <th className="py-2">Estado Pedido</th>
                      <th className="py-2">Estado Pago</th>
                      <th className="py-2">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pedidosFiltrados.map((p) => (
                      <tr key={p.id} className="border-b border-[#241B15]/5">
                        <td className="py-2.5 font-bold">{p.codigo}</td>
                        <td className="py-2.5">{p.mesa?.codigo}</td>
                        <td className="py-2.5">{formatHoraLima(p.fechaCreacion)}</td>
                        <td className="py-2.5"><EstadoPedidoBadge estado={p.estadoPedido} /></td>
                        <td className="py-2.5"><EstadoPagoBadge estado={p.estadoPago} /></td>
                        <td className="py-2.5 font-bold tabular-nums">{formatPEN(p.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'promociones' && (
            <div className="space-y-4">
              <form onSubmit={crearPromo} className="bg-white p-4 rounded-2xl border border-[#241B15]/10 grid sm:grid-cols-4 gap-3">
                <input required placeholder="Código (ej: VERANO15)" value={nuevaPromo.codigo} onChange={(e) => setNuevaPromo({ ...nuevaPromo, codigo: e.target.value })} className="px-3 py-2 rounded-xl bg-[#FAF6F0] border border-[#241B15]/15 text-xs uppercase" />
                <input required placeholder="Nombre" value={nuevaPromo.nombre} onChange={(e) => setNuevaPromo({ ...nuevaPromo, nombre: e.target.value })} className="px-3 py-2 rounded-xl bg-[#FAF6F0] border border-[#241B15]/15 text-xs" />
                <select value={nuevaPromo.tipo} onChange={(e) => setNuevaPromo({ ...nuevaPromo, tipo: e.target.value })} className="px-3 py-2 rounded-xl bg-[#FAF6F0] border border-[#241B15]/15 text-xs">
                  <option value="PORCENTAJE">Porcentaje (%)</option>
                  <option value="MONTO_FIJO">Monto fijo (S/)</option>
                </select>
                <input required type="number" placeholder="Valor" value={nuevaPromo.valor} onChange={(e) => setNuevaPromo({ ...nuevaPromo, valor: e.target.value })} className="px-3 py-2 rounded-xl bg-[#FAF6F0] border border-[#241B15]/15 text-xs" />
                <input required placeholder="Descripción" value={nuevaPromo.descripcion} onChange={(e) => setNuevaPromo({ ...nuevaPromo, descripcion: e.target.value })} className="sm:col-span-3 px-3 py-2 rounded-xl bg-[#FAF6F0] border border-[#241B15]/15 text-xs" />
                <button type="submit" className="px-4 py-2 rounded-xl bg-[#B84A27] text-white text-xs font-semibold">Crear promoción</button>
              </form>

              <div className="grid sm:grid-cols-2 gap-4">
                {promociones.map((pr) => (
                  <div key={pr.id} className="bg-white p-4 rounded-2xl border border-[#241B15]/10 flex justify-between items-center">
                    <div>
                      <span className="font-bold text-sm text-[#B84A27]">{pr.codigo}</span>
                      <p className="font-semibold text-sm">{pr.nombre}</p>
                      <p className="text-xs text-[#241B15]/60">{pr.descripcion}</p>
                    </div>
                    <button
                      onClick={() => togglePromo(pr)}
                      className={`px-3 py-1.5 rounded-full text-xs font-bold ${pr.activa ? 'bg-emerald-100 text-emerald-800' : 'bg-stone-200 text-stone-700'}`}
                    >
                      {pr.activa ? 'Activa' : 'Inactiva'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'usuarios' && (
            <div className="space-y-4">
              <form onSubmit={crearUsuario} className="bg-white p-4 rounded-2xl border border-[#241B15]/10 grid sm:grid-cols-5 gap-3">
                <input required placeholder="Nombre" value={nuevoUsuario.nombre} onChange={(e) => setNuevoUsuario({ ...nuevoUsuario, nombre: e.target.value })} className="px-3 py-2 rounded-xl bg-[#FAF6F0] border border-[#241B15]/15 text-xs" />
                <input required type="email" placeholder="Correo" value={nuevoUsuario.email} onChange={(e) => setNuevoUsuario({ ...nuevoUsuario, email: e.target.value })} className="px-3 py-2 rounded-xl bg-[#FAF6F0] border border-[#241B15]/15 text-xs" />
                <input required type="password" placeholder="Contraseña" value={nuevoUsuario.password} onChange={(e) => setNuevoUsuario({ ...nuevoUsuario, password: e.target.value })} className="px-3 py-2 rounded-xl bg-[#FAF6F0] border border-[#241B15]/15 text-xs" />
                <select value={nuevoUsuario.rol} onChange={(e) => setNuevoUsuario({ ...nuevoUsuario, rol: e.target.value })} className="px-3 py-2 rounded-xl bg-[#FAF6F0] border border-[#241B15]/15 text-xs">
                  <option value="MOZO">Mozo</option>
                  <option value="CHEF">Chef</option>
                  <option value="ADMIN">Administrador</option>
                </select>
                <button type="submit" className="px-4 py-2 rounded-xl bg-[#B84A27] text-white text-xs font-semibold">Crear personal</button>
              </form>

              <div className="bg-white p-4 rounded-2xl border border-[#241B15]/10 overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-[#241B15]/10 text-left text-[#241B15]/60">
                      <th className="py-2">Nombre</th>
                      <th className="py-2">Correo</th>
                      <th className="py-2">Rol</th>
                      <th className="py-2">Estado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {usuarios.map((u) => (
                      <tr key={u.id} className="border-b border-[#241B15]/5">
                        <td className="py-2.5 font-semibold">{u.nombre}</td>
                        <td className="py-2.5">{u.email}</td>
                        <td className="py-2.5 font-bold">{u.rol}</td>
                        <td className="py-2.5">
                          <button
                            onClick={() => toggleUsuario(u)}
                            className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${u.activo ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}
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

          {tab === 'resenas' && (
            <div className="space-y-4">
              <div className="bg-white p-5 rounded-2xl border border-[#241B15]/10 flex items-center gap-6">
                <div>
                  <p className="text-xs text-[#241B15]/60">Promedio general</p>
                  <p className="font-display font-bold text-3xl text-[#C89B3C]">{resenasData.promedioGeneral} ★</p>
                </div>
                <div>
                  <p className="text-xs text-[#241B15]/60">Total de reseñas</p>
                  <p className="font-display font-bold text-3xl">{resenasData.total}</p>
                </div>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                {resenasData.resenas.map((r) => (
                  <div key={r.id} className="bg-white p-4 rounded-2xl border border-[#241B15]/10 space-y-2">
                    <div className="flex justify-between text-xs font-bold">
                      <span>{r.pedido?.codigo} ({r.pedido?.mesa?.codigo})</span>
                      <span className="text-[#C89B3C]">{r.calificacionGeneral}/5 ★</span>
                    </div>
                    <p className="text-sm text-[#241B15]/80">{r.comentario || 'Sin comentario escrito.'}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'reportes' && resumen && (
            <div className="bg-white p-6 rounded-2xl border border-[#241B15]/10 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-display font-bold text-lg">Reportes y Exportación</h3>
                  <p className="text-xs text-[#241B15]/60">Descarga el detalle de pedidos y pagos del periodo seleccionado.</p>
                </div>
                <button
                  onClick={descargarCSV}
                  className="px-4 py-2.5 rounded-xl bg-[#3E5641] text-white text-xs font-bold inline-flex items-center gap-2 hover:bg-[#314534]"
                >
                  <Download className="w-4 h-4" /> Exportar CSV
                </button>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-[#FAF6F0] border border-[#241B15]/10">
                  <h4 className="font-bold text-xs uppercase tracking-wider text-[#241B15]/60 mb-2">Métodos de Pago</h4>
                  {resumen.metodosPago.map((m) => (
                    <div key={m.metodo} className="flex justify-between text-sm py-1">
                      <span>{m.metodo}</span>
                      <span className="font-bold">{m.cantidad}</span>
                    </div>
                  ))}
                </div>

                <div className="p-4 rounded-xl bg-[#FAF6F0] border border-[#241B15]/10">
                  <h4 className="font-bold text-xs uppercase tracking-wider text-[#241B15]/60 mb-2">Pedidos por Estado</h4>
                  {resumen.pedidosPorEstado.map((e) => (
                    <div key={e.estado} className="flex justify-between text-sm py-1">
                      <span>{e.estado}</span>
                      <span className="font-bold">{e.cantidad}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      <AsistenteDrawer
        abierto={asistenteAbierto}
        onCerrar={() => setAsistenteAbierto(false)}
        rol="ADMIN"
      />
    </div>
  )
}
