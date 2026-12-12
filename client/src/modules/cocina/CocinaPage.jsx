import { useEffect, useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { ChefHat, Clock, Flame, CheckCircle2, Sparkles, LogOut, AlertCircle } from 'lucide-react'
import { apiFetch } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import { useSocket } from '../../hooks/useSocket'
import { formatHoraLima, minutosTranscurridos } from '../../utils/formato'
import AsistenteDrawer from '../asistente/AsistenteDrawer'

export default function CocinaPage() {
  const { token, usuario, logout } = useAuth()
  const [pedidos, setPedidos] = useState([])
  const [tick, setTick] = useState(0)
  const [asistenteAbierto, setAsistenteAbierto] = useState(false)
  const [aviso, setAviso] = useState('')

  const cargar = useCallback(async () => {
    try {
      const data = await apiFetch('/api/pedidos/cocina')
      setPedidos(data)
    } catch (err) {
      setAviso(err.message)
    }
  }, [])

  useEffect(() => {
    cargar()
    const timer = setInterval(() => {
      setTick((t) => t + 1)
      cargar()
    }, 10000)
    return () => clearInterval(timer)
  }, [cargar])

  useSocket({
    token,
    handlers: {
      pedidoNuevo: ({ pedido }) => {
        if (!pedido) return
        setPedidos((prev) => (prev.some((p) => p.id === pedido.id) ? prev : [...prev, pedido]))
        setAviso(`Nuevo pedido en cocina: ${pedido.codigo} (${pedido.mesa?.codigo})`)
        setTimeout(() => setAviso(''), 4000)
      },
      pedidoActualizado: (pedido) => {
        setPedidos((prev) => {
          if (!['CONFIRMADO', 'EN_PREPARACION', 'LISTO'].includes(pedido.estadoPedido)) {
            return prev.filter((p) => p.id !== pedido.id)
          }
          const existe = prev.some((p) => p.id === pedido.id)
          return existe ? prev.map((p) => (p.id === pedido.id ? pedido : p)) : [...prev, pedido]
        })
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

  void tick
  const nuevos = pedidos.filter((p) => p.estadoPedido === 'CONFIRMADO')
  const enPrep = pedidos.filter((p) => p.estadoPedido === 'EN_PREPARACION')
  const listos = pedidos.filter((p) => p.estadoPedido === 'LISTO')

  const columnas = [
    { titulo: 'Pedidos nuevos', lista: nuevos, accent: 'border-sky-500', badge: 'bg-sky-500/20 text-sky-200 border border-sky-400/30' },
    { titulo: 'En preparación', lista: enPrep, accent: 'border-[#B84A27]', badge: 'bg-[#B84A27]/30 text-orange-200 border border-[#B84A27]/50' },
    { titulo: 'Listos para mozo', lista: listos, accent: 'border-[#3E5641]', badge: 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/30' }
  ]

  return (
    <div className="min-h-screen bg-[#1E1712] text-[#FAF6F0]">
      <header className="border-b border-white/10 bg-[#241B15] px-4 sm:px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#B84A27] flex items-center justify-center">
            <ChefHat className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="font-display font-bold text-lg leading-none">Cocina KDS — Sabores Milenarios</h1>
            <p className="text-xs text-[#FAF6F0]/60">{usuario?.nombre} ({usuario?.rol})</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setAsistenteAbierto(true)}
            className="px-3 py-2 rounded-xl bg-[#3E5641] text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Sparkles className="w-4 h-4" /> Asistente
          </button>
          <Link to="/" className="px-3 py-2 rounded-xl bg-white/10 text-xs font-semibold hover:bg-white/15">
            Inicio
          </Link>
          <button onClick={logout} className="p-2 rounded-xl bg-white/10 hover:bg-rose-600/80" title="Cerrar sesión">
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {aviso && (
        <div className="bg-[#B84A27] text-white text-xs font-semibold px-6 py-2 text-center">
          {aviso}
        </div>
      )}

      {/* Barra operativa KDS */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-4 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-4 text-[#FAF6F0]/75">
          <span>Nuevos: <strong className="text-sky-300 tabular-nums">{nuevos.length}</strong></span>
          <span>En fuego: <strong className="text-orange-300 tabular-nums">{enPrep.length}</strong></span>
          <span>Listos: <strong className="text-emerald-300 tabular-nums">{listos.length}</strong></span>
        </div>
        <span className="text-[#C89B3C] font-semibold tabular-nums">
          Hora Lima: {formatHoraLima(new Date().toISOString())}
        </span>
      </div>

      <main className="max-w-7xl mx-auto p-4 sm:p-6 grid lg:grid-cols-3 gap-5">
        {columnas.map((col) => (
          <section key={col.titulo} className="bg-[#281E17] rounded-2xl border border-white/10 p-4 flex flex-col gap-3 min-h-[75vh]">
            <div className="flex items-center justify-between pb-2 border-b border-white/10">
              <h2 className="font-display font-bold text-base">{col.titulo}</h2>
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${col.badge}`}>
                {col.lista.length}
              </span>
            </div>

            {col.lista.length === 0 ? (
              <div className="flex-1 flex items-center justify-center text-xs text-[#FAF6F0]/40">
                Sin comandas en esta columna
              </div>
            ) : (
              col.lista.map((ped) => {
                const mins = minutosTranscurridos(ped.confirmadoEn || ped.fechaCreacion)
                const retraso = mins > ped.tiempoEstimado && ped.estadoPedido !== 'LISTO'
                return (
                  <article
                    key={ped.id}
                    className={`bg-[#FAF6F0] text-[#241B15] rounded-2xl p-4 border-l-4 ${col.accent} shadow-md space-y-3`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-display font-bold text-lg block leading-none">{ped.mesa?.codigo}</span>
                        <span className="text-xs text-[#241B15]/60">{ped.codigo} • {formatHoraLima(ped.fechaCreacion)}</span>
                      </div>
                      <span
                        className={`px-2 py-1 rounded-lg text-xs font-bold inline-flex items-center gap-1 ${
                          retraso ? 'bg-rose-100 text-rose-800' : 'bg-[#F3ECE1] text-[#241B15]'
                        }`}
                      >
                        <Clock className="w-3.5 h-3.5" /> {mins}m / {ped.tiempoEstimado}m
                      </span>
                    </div>

                    {retraso && (
                      <div className="text-[11px] font-semibold text-rose-700 flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5" /> Demora respecto al tiempo estimado
                      </div>
                    )}

                    <ul className="space-y-1.5 text-sm border-y border-[#241B15]/10 py-2.5">
                      {ped.detalles?.map((d) => (
                        <li key={d.id}>
                          <span className="font-bold text-[#B84A27]">{d.cantidad}x</span>{' '}
                          <span className="font-semibold">{d.nombrePlato}</span>
                          {d.observaciones && (
                            <p className="text-xs text-amber-800 bg-amber-50 px-2 py-0.5 rounded mt-0.5">
                              Nota: {d.observaciones}
                            </p>
                          )}
                        </li>
                      ))}
                    </ul>

                    {ped.observaciones && (
                      <p className="text-xs bg-amber-100/70 text-amber-950 p-2 rounded-lg font-medium">
                        Obs. general: {ped.observaciones}
                      </p>
                    )}

                    {ped.estadoPedido === 'CONFIRMADO' && (
                      <button
                        onClick={() => cambiarEstado(ped.id, 'EN_PREPARACION')}
                        className="w-full py-2.5 rounded-xl bg-[#B84A27] text-white text-xs font-bold hover:bg-[#96381A] inline-flex items-center justify-center gap-1.5"
                      >
                        <Flame className="w-4 h-4" /> Comenzar preparación
                      </button>
                    )}

                    {ped.estadoPedido === 'EN_PREPARACION' && (
                      <button
                        onClick={() => cambiarEstado(ped.id, 'LISTO')}
                        className="w-full py-2.5 rounded-xl bg-[#3E5641] text-white text-xs font-bold hover:bg-[#314534] inline-flex items-center justify-center gap-1.5"
                      >
                        <CheckCircle2 className="w-4 h-4" /> Marcar pedido listo
                      </button>
                    )}

                    {ped.estadoPedido === 'LISTO' && (
                      <p className="text-center text-xs font-bold text-[#3E5641]">
                        ✓ Esperando al mozo para entrega
                      </p>
                    )}
                  </article>
                )
              })
            )}
          </section>
        ))}
      </main>

      <AsistenteDrawer
        abierto={asistenteAbierto}
        onCerrar={() => setAsistenteAbierto(false)}
        rol={usuario?.rol || 'CHEF'}
      />
    </div>
  )
}
