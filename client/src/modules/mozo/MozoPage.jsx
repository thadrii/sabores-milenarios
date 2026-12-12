import { useEffect, useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { Users, BellRing, Check, Truck, Sparkles, LogOut, Utensils } from 'lucide-react'
import { apiFetch } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import { useSocket } from '../../hooks/useSocket'
import { formatPEN, formatHoraLima } from '../../utils/formato'
import { EstadoPedidoBadge } from '../../components/EstadoBadge'
import AsistenteDrawer from '../asistente/AsistenteDrawer'

export default function MozoPage() {
  const { token, usuario, logout } = useAuth()
  const [mesas, setMesas] = useState([])
  const [pedidos, setPedidos] = useState([])
  const [aviso, setAviso] = useState('')
  const [asistenteAbierto, setAsistenteAbierto] = useState(false)

  const cargar = useCallback(async () => {
    try {
      const [mData, pData] = await Promise.all([
        apiFetch('/api/mesas'),
        apiFetch('/api/pedidos/mozo')
      ])
      setMesas(mData)
      setPedidos(pData)
    } catch (err) {
      setAviso(err.message)
    }
  }, [])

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
      cargar()
    } catch (err) {
      setAviso(err.message)
    }
  }

  const listos = pedidos.filter((p) => p.estadoPedido === 'LISTO')
  const enCamino = pedidos.filter((p) => p.estadoPedido === 'ASIGNADO_A_MOZO')
  const entregados = pedidos.filter((p) => p.estadoPedido === 'ENTREGADO').slice(0, 8)

  return (
    <div className="min-h-screen bg-[#FAF6F0] text-[#241B15]">
      <header className="bg-[#241B15] text-[#FAF6F0] px-4 sm:px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#3E5641] flex items-center justify-center">
            <Users className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="font-display font-bold text-lg leading-none">Salón y Mesas — Sabores Milenarios</h1>
            <p className="text-xs text-[#FAF6F0]/65">{usuario?.nombre} ({usuario?.rol})</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setAsistenteAbierto(true)}
            className="px-3 py-2 rounded-xl bg-[#B84A27] text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Sparkles className="w-4 h-4" /> Asistente
          </button>
          <Link to="/" className="px-3 py-2 rounded-xl bg-white/10 text-xs font-semibold">Inicio</Link>
          <button onClick={logout} className="p-2 rounded-xl bg-white/10 hover:bg-rose-600/80">
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {aviso && (
        <div className="bg-[#B84A27] text-white text-xs font-semibold px-6 py-2.5 flex justify-between items-center">
          <span>{aviso}</span>
          <button onClick={() => setAviso('')} className="underline">Ocultar</button>
        </div>
      )}

      <main className="max-w-7xl mx-auto p-4 sm:p-6 grid lg:grid-cols-12 gap-6">
        {/* Mapa interactivo de mesas */}
        <section className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-xl">Mapa de Mesas en Tiempo Real</h2>
            <div className="flex gap-2 text-[11px] font-semibold">
              <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">Libre</span>
              <span className="px-2 py-0.5 rounded bg-sky-100 text-sky-800">Ocupada</span>
              <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800">Atención</span>
            </div>
          </div>

          {[1, 2].map((piso) => (
            <div key={piso} className="bg-white rounded-2xl p-4 border border-[#241B15]/10 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#241B15]/55">Piso {piso}</h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {mesas.filter((m) => m.piso === piso).map((m) => {
                  const tieneListo = listos.some((p) => p.mesaId === m.id)
                  const cardStyle = m.llamandoMozo
                    ? 'border-amber-400 bg-amber-50'
                    : tieneListo
                      ? 'border-[#3E5641] bg-[#3E5641]/10'
                      : m.estado === 'OCUPADA'
                        ? 'border-sky-300 bg-sky-50'
                        : 'border-[#241B15]/10 bg-[#FAF6F0]'

                  return (
                    <div key={m.id} className={`p-3.5 rounded-xl border-2 ${cardStyle} space-y-2`}>
                      <div className="flex items-center justify-between">
                        <span className="font-display font-bold text-base">{m.codigo}</span>
                        <span className="text-[11px] font-semibold text-[#241B15]/60">{m.capacidad}p</span>
                      </div>

                      <p className="text-xs font-semibold">
                        {m.llamandoMozo
                          ? 'Solicita atención'
                          : tieneListo
                            ? 'Pedido listo!'
                            : m.estado}
                      </p>

                      {m.llamandoMozo && (
                        <button
                          onClick={() => atenderMesa(m.codigo)}
                          className="w-full py-1.5 rounded-lg bg-amber-600 text-white text-xs font-bold inline-flex items-center justify-center gap-1"
                        >
                          <BellRing className="w-3.5 h-3.5" /> Atender llamado
                        </button>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
        </section>

        {/* Cola de entregas */}
        <section className="lg:col-span-5 space-y-4">
          <div className="bg-white rounded-2xl p-4 border border-[#241B15]/10 space-y-3">
            <h2 className="font-display font-bold text-lg flex items-center gap-2">
              <Utensils className="w-5 h-5 text-[#3E5641]" />
              Listos para recoger ({listos.length})
            </h2>
            {listos.length === 0 ? (
              <p className="text-xs text-[#241B15]/55">No hay pedidos esperando en barra de cocina.</p>
            ) : (
              listos.map((ped) => (
                <div key={ped.id} className="p-3.5 rounded-xl bg-[#FAF6F0] border border-[#3E5641]/30 space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="font-bold">{ped.mesa?.codigo} — {ped.codigo}</span>
                    <span className="text-xs font-bold text-[#B84A27]">{formatPEN(ped.total)}</span>
                  </div>
                  <p className="text-xs text-[#241B15]/75">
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

          <div className="bg-white rounded-2xl p-4 border border-[#241B15]/10 space-y-3">
            <h2 className="font-display font-bold text-lg">En camino a mesa ({enCamino.length})</h2>
            {enCamino.length === 0 ? (
              <p className="text-xs text-[#241B15]/55">Ningún pedido en tránsito.</p>
            ) : (
              enCamino.map((ped) => (
                <div key={ped.id} className="p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-200 space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="font-bold">{ped.mesa?.codigo} — {ped.codigo}</span>
                    <EstadoPedidoBadge estado={ped.estadoPedido} />
                  </div>
                  <button
                    onClick={() => cambiarEstado(ped.id, 'ENTREGADO')}
                    className="w-full py-2 rounded-xl bg-[#B84A27] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
                  >
                    <Check className="w-4 h-4" /> Confirmar entrega al cliente
                  </button>
                </div>
              ))
            )}
          </div>

          <div className="bg-white rounded-2xl p-4 border border-[#241B15]/10 space-y-2">
            <h2 className="font-display font-bold text-base">Historial reciente de entregas</h2>
            {entregados.map((p) => (
              <div key={p.id} className="flex justify-between text-xs py-1.5 border-b border-[#241B15]/5 last:border-0">
                <span>{p.codigo} ({p.mesa?.codigo})</span>
                <span className="text-[#241B15]/60">{formatHoraLima(p.entregadoEn || p.fechaCreacion)}</span>
              </div>
            ))}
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
