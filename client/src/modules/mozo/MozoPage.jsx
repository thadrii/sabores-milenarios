import { useEffect, useState, useCallback } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Users, BellRing, Check, Truck, Sparkles, LogOut, Utensils, Home } from 'lucide-react'
import { apiFetch } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import { useSocket } from '../../hooks/useSocket'
import { formatPEN, formatHoraLima } from '../../utils/formato'
import { EstadoPedidoBadge } from '../../components/EstadoBadge'
import AsistenteDrawer from '../asistente/AsistenteDrawer'

export default function MozoPage() {
  const { token, usuario, logout } = useAuth()
  const navigate = useNavigate()
  const [mesas, setMesas] = useState([])
  const [pedidos, setPedidos] = useState([])
  const [pisoActivo, setPisoActivo] = useState(1)
  const [tabMovil, setTabMovil] = useState('salon') // salon | entregas
  const [aviso, setAviso] = useState('')
  const [asistenteAbierto, setAsistenteAbierto] = useState(false)

  const cargar = useCallback(async () => {
    const [mRes, pRes] = await Promise.allSettled([
      apiFetch('/api/mesas'),
      apiFetch('/api/pedidos/mozo')
    ])

    if (mRes.status === 'fulfilled') {
      setMesas(Array.isArray(mRes.value) ? mRes.value : [])
    }
    if (pRes.status === 'fulfilled') {
      setPedidos(Array.isArray(pRes.value) ? pRes.value : [])
    } else if (pRes.reason?.status === 401) {
      logout()
      navigate('/login', { replace: true })
    } else if (pRes.reason) {
      setAviso(pRes.reason.message)
    }
  }, [logout, navigate])

  useEffect(() => {
    cargar()
    const timer = setInterval(() => cargar(), 10000)
    return () => clearInterval(timer)
  }, [cargar])

  useSocket({
    token,
    handlers: {
      pedidoListo: ({ mensaje }) => {
        setAviso(mensaje || '¡Un pedido está listo en cocina!')
        cargar()
      },
      pedidoNuevo: () => cargar(),
      pedidoActualizado: () => cargar(),
      mesaActualizada: (m) => {
        if (!m) return
        setMesas((prev) => prev.map((x) => (x.codigo === m.codigo ? { ...x, ...m } : x)))
      },
      llamadoMozo: ({ mensaje }) => {
        setAviso(mensaje || 'Un cliente solicita atención en su mesa')
        cargar()
      }
    }
  })

  const cambiarEstado = async (id, estadoPedido) => {
    try {
      const res = await apiFetch(`/api/pedidos/${id}/estado`, {
        method: 'PATCH',
        body: JSON.stringify({ estadoPedido })
      })
      if (res?.pedido) {
        setPedidos((prev) => prev.map((p) => (p.id === id ? res.pedido : p)))
      }
      await cargar()
    } catch (err) {
      setAviso(err.message)
    }
  }

  const atenderMesa = async (codigo) => {
    try {
      await apiFetch(`/api/mesas/${codigo}/atender`, { method: 'PATCH' })
      await cargar()
    } catch (err) {
      setAviso(err.message)
    }
  }

  const listos = pedidos.filter((p) => p.estadoPedido === 'LISTO')
  const enCamino = pedidos.filter((p) => p.estadoPedido === 'ASIGNADO_A_MOZO')
  const entregados = pedidos.filter((p) => p.estadoPedido === 'ENTREGADO').slice(0, 8)
  const mesasPiso = mesas.filter((m) => m.piso === pisoActivo)

  return (
    <div className="min-h-screen bg-[#FAF6F0] text-[#1A1411]">
      {/* Header limpio de una sola línea */}
      <header className="bg-[#1A1411] text-[#FAF6F0] px-4 sm:px-6 h-14 flex items-center justify-between border-b border-white/10">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-[#3E5641] flex items-center justify-center shrink-0">
            <Users className="w-4 h-4 text-white" />
          </div>
          <div className="min-w-0">
            <h1 className="font-display font-bold text-sm sm:text-base truncate leading-none">
              Salón • {usuario?.nombre || 'Mozo'}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={() => setAsistenteAbierto(true)}
            className="px-2.5 py-1.5 rounded-lg bg-[#B84A27] text-white text-xs font-semibold inline-flex items-center gap-1"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Asistente</span>
          </button>
          <Link to="/" className="p-2 rounded-lg bg-white/10 hover:bg-white/15" title="Inicio">
            <Home className="w-4 h-4" />
          </Link>
          <button onClick={logout} className="p-2 rounded-lg bg-white/10 hover:bg-rose-600/80" title="Salir">
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Tabs en móvil */}
      <div className="lg:hidden bg-white border-b border-[#1A1411]/10 grid grid-cols-2 text-xs font-bold">
        <button
          onClick={() => setTabMovil('salon')}
          className={`py-3 border-b-2 ${tabMovil === 'salon' ? 'border-[#B84A27] text-[#B84A27]' : 'border-transparent text-[#1A1411]/60'}`}
        >
          Mapa de Mesas ({mesas.length})
        </button>
        <button
          onClick={() => setTabMovil('entregas')}
          className={`py-3 border-b-2 ${tabMovil === 'entregas' ? 'border-[#B84A27] text-[#B84A27]' : 'border-transparent text-[#1A1411]/60'}`}
        >
          Entregas ({listos.length + enCamino.length})
        </button>
      </div>

      {aviso && (
        <div className="bg-[#B84A27] text-white text-xs font-semibold px-4 py-2 flex justify-between items-center">
          <span>{aviso}</span>
          <button onClick={() => setAviso('')} className="underline ml-3">Cerrar</button>
        </div>
      )}

      <main className="max-w-7xl mx-auto p-4 sm:p-6 grid lg:grid-cols-12 gap-6">
        {/* Mapa de Mesas */}
        <section className={`lg:col-span-7 space-y-4 ${tabMovil !== 'salon' ? 'hidden lg:block' : ''}`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display font-bold text-xl">Salón en Tiempo Real</h2>
            <div className="inline-flex p-1 rounded-lg bg-[#EFE7DA] border border-[#1A1411]/10 text-xs font-semibold">
              <button
                onClick={() => setPisoActivo(1)}
                className={`px-3 py-1 rounded-md ${pisoActivo === 1 ? 'bg-[#1A1411] text-white' : 'text-[#1A1411]/70'}`}
              >
                Piso 1
              </button>
              <button
                onClick={() => setPisoActivo(2)}
                className={`px-3 py-1 rounded-md ${pisoActivo === 2 ? 'bg-[#1A1411] text-white' : 'text-[#1A1411]/70'}`}
              >
                Piso 2
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {mesasPiso.map((m) => {
              const tieneListo = listos.some((p) => p.mesaId === m.id)
              const borderCls = m.llamandoMozo
                ? 'border-amber-500 bg-amber-50'
                : tieneListo
                  ? 'border-[#3E5641] bg-[#3E5641]/10'
                  : m.estado === 'OCUPADA'
                    ? 'border-sky-400 bg-sky-50'
                    : 'border-[#1A1411]/12 bg-white'

              return (
                <div key={m.id} className={`p-4 rounded-xl border ${borderCls} space-y-2.5`}>
                  <div className="flex items-center justify-between">
                    <span className="font-display font-bold text-base">{m.codigo}</span>
                    <span className="text-[11px] text-[#1A1411]/55">{m.capacidad}p</span>
                  </div>

                  <p className="text-xs font-semibold text-[#1A1411]/80">
                    {m.llamandoMozo ? 'Solicita atención' : tieneListo ? 'Pedido listo' : m.estado}
                  </p>

                  {m.llamandoMozo && (
                    <button
                      onClick={() => atenderMesa(m.codigo)}
                      className="w-full py-1.5 rounded-lg bg-amber-600 text-white text-xs font-bold inline-flex items-center justify-center gap-1"
                    >
                      <BellRing className="w-3.5 h-3.5" /> Atender
                    </button>
                  )}
                </div>
              )
            })}
          </div>
        </section>

        {/* Cola de entregas */}
        <section className={`lg:col-span-5 space-y-4 ${tabMovil !== 'entregas' ? 'hidden lg:block' : ''}`}>
          <div className="bg-white rounded-2xl p-4 border border-[#1A1411]/10 space-y-3">
            <h2 className="font-display font-bold text-base flex items-center gap-2">
              <Utensils className="w-4 h-4 text-[#3E5641]" />
              Listos en cocina ({listos.length})
            </h2>
            {listos.length === 0 ? (
              <p className="text-xs text-[#1A1411]/55">No hay pedidos esperando en barra de cocina.</p>
            ) : (
              listos.map((ped) => (
                <div key={ped.id} className="p-3.5 rounded-xl bg-[#FAF6F0] border border-[#3E5641]/30 space-y-2">
                  <div className="flex justify-between items-center text-sm">
                    <span className="font-bold">{ped.mesa?.codigo} — {ped.codigo}</span>
                    <span className="font-bold text-[#B84A27] tabular-nums">{formatPEN(ped.total)}</span>
                  </div>
                  <p className="text-xs text-[#1A1411]/75">
                    {ped.detalles?.map((d) => `${d.cantidad}x ${d.nombrePlato}`).join(', ')}
                  </p>
                  <button
                    onClick={() => cambiarEstado(ped.id, 'ASIGNADO_A_MOZO')}
                    className="w-full py-2 rounded-xl bg-[#3E5641] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
                  >
                    <Truck className="w-4 h-4" /> Recoger de cocina
                  </button>
                </div>
              ))
            )}
          </div>

          <div className="bg-white rounded-2xl p-4 border border-[#1A1411]/10 space-y-3">
            <h2 className="font-display font-bold text-base">En camino a mesa ({enCamino.length})</h2>
            {enCamino.length === 0 ? (
              <p className="text-xs text-[#1A1411]/55">Ningún pedido en tránsito.</p>
            ) : (
              enCamino.map((ped) => (
                <div key={ped.id} className="p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-200 space-y-2">
                  <div className="flex justify-between items-center text-sm">
                    <span className="font-bold">{ped.mesa?.codigo} — {ped.codigo}</span>
                    <EstadoPedidoBadge estado={ped.estadoPedido} />
                  </div>
                  <button
                    onClick={() => cambiarEstado(ped.id, 'ENTREGADO')}
                    className="w-full py-2 rounded-xl bg-[#B84A27] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
                  >
                    <Check className="w-4 h-4" /> Confirmar entrega
                  </button>
                </div>
              ))
            )}
          </div>

          <div className="bg-white rounded-2xl p-4 border border-[#1A1411]/10 space-y-2">
            <h2 className="font-display font-bold text-sm text-[#1A1411]/75">Últimas entregas</h2>
            {entregados.length === 0 ? (
              <p className="text-xs text-[#1A1411]/50">Sin entregas recientes.</p>
            ) : (
              entregados.map((p) => (
                <div key={p.id} className="flex justify-between text-xs py-1.5 border-b border-[#1A1411]/5 last:border-0">
                  <span className="font-medium">{p.codigo} ({p.mesa?.codigo})</span>
                  <span className="text-[#1A1411]/60 tabular-nums">{formatHoraLima(p.entregadoEn || p.fechaCreacion)}</span>
                </div>
              ))
            )}
          </div>
        </section>
      </main>

      <AsistenteDrawer
        abierto={asistenteAbierto}
        onCerrar={() => setAsistenteAbierto(false)}
        rol={usuario?.rol || 'MOZO'}
      />
    </div>
  )
}
