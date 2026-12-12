import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { m } from 'motion/react'
import { UtensilsCrossed, QrCode, ArrowRight, Clock, MapPin, Lock, Printer, Sparkles } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { apiFetch } from '../services/api'
import { useAuth } from '../context/AuthContext'
import { formatPEN } from '../utils/formato'

export default function HomePage() {
  const { usuario } = useAuth()
  const [mesas, setMesas] = useState([])
  const [carta, setCarta] = useState(null)
  const [pisoActivo, setPisoActivo] = useState(1)
  const [mesaSelCodigo, setMesaSelCodigo] = useState('MESA-01')
  const navigate = useNavigate()

  useEffect(() => {
    apiFetch('/api/mesas').then(setMesas).catch(() => {})
    apiFetch('/api/cartas/hoy').then(setCarta).catch(() => {})
  }, [])

  const platos = carta?.platos || []
  const platoDelDia = platos.find((p) => p.esPlatoDelDia) || platos[0]
  const platosDestacados = platos.filter((p) => p.platoId !== platoDelDia?.platoId).slice(0, 6)

  const listaMesas = mesas.length > 0
    ? mesas
    : Array.from({ length: 12 }, (_, i) => ({
        codigo: `MESA-${String(i + 1).padStart(2, '0')}`,
        numero: i + 1,
        piso: i < 6 ? 1 : 2,
        capacidad: (i + 1) % 3 === 0 ? 6 : 4,
        estado: 'LIBRE'
      }))

  const mesasPiso = listaMesas.filter((m) => m.piso === pisoActivo)
  const mesaSeleccionada = listaMesas.find((m) => m.codigo === mesaSelCodigo) || listaMesas[0]
  const urlMesaSeleccionada = `${window.location.origin}/mesa/${mesaSeleccionada.codigo}`

  const rutaPanel = usuario?.rol === 'ADMIN'
    ? '/admin'
    : usuario?.rol === 'CHEF'
      ? '/cocina'
      : usuario?.rol === 'MOZO'
        ? '/mozo'
        : null

  return (
    <div className="min-h-screen bg-[#FAF6F0] text-[#181310] overflow-x-hidden">
      {/* Header a prueba de 320px: marca completa + 1 CTA limpio */}
      <header className="sticky top-0 z-30 bg-[#16110E]/95 backdrop-blur-md text-[#FAF6F0] border-b border-white/10">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-2">
          <Link to="/" className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-[#B84A27] flex items-center justify-center text-white shrink-0">
              <UtensilsCrossed className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="font-display font-bold text-base sm:text-xl tracking-tight block leading-none whitespace-nowrap">
                Sabores Milenarios
              </span>
              <span className="hidden sm:block text-[10px] uppercase tracking-[0.18em] text-[#C89B3C] mt-0.5">
                Barranco • Lima
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-4 shrink-0">
            {rutaPanel && (
              <Link to={rutaPanel} className="hidden md:inline-block text-xs font-semibold text-[#C89B3C] hover:underline">
                Mi Panel ({usuario.rol})
              </Link>
            )}
            <a href="#carta-preview" className="hidden md:inline-block text-xs font-semibold text-[#FAF6F0]/80 hover:text-white">
              La Carta
            </a>
            <a
              href="#mesas-qr"
              className="px-3.5 sm:px-4 py-2 rounded-full bg-[#B84A27] text-white text-xs font-semibold hover:bg-[#96381A] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <QrCode className="w-3.5 h-3.5" />
              <span className="sm:hidden">Carta QR</span>
              <span className="hidden sm:inline">Pedir en mesa</span>
            </a>
          </div>
        </div>
      </header>

      {/* Hero Cinematográfico con Atmósfera Gastronómica */}
      <section className="bg-[#16110E] text-[#FAF6F0] border-b border-white/10">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 py-10 sm:py-16 lg:py-20 grid lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <m.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-6 space-y-5"
          >
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#C89B3C]">
              Cocina Peruana Contemporánea
            </p>

            <h1 className="font-display text-3xl sm:text-5xl lg:text-[3.35rem] font-bold tracking-tight leading-[1.08] text-white">
              Sazón de hogar, fuego de brasas y <span className="italic font-normal text-[#C89B3C]">mesa digital</span>.
            </h1>

            <p className="text-sm sm:text-base text-[#FAF6F0]/75 max-w-lg leading-relaxed">
              Explora nuestra carta fresca del día preparada al momento. Escanea el QR de tu mesa para ordenar sin esperas, consultar al sommelier con IA y seguir tu comanda en cocina.
            </p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
              <button
                onClick={() => navigate('/mesa/MESA-01')}
                className="w-full sm:w-auto px-6 py-3.5 rounded-full bg-[#B84A27] text-white text-sm font-semibold hover:bg-[#96381A] transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <span>Abrir carta (Mesa 01)</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <a
                href="#mesas-qr"
                className="w-full sm:w-auto px-6 py-3.5 rounded-full border border-white/20 text-sm font-semibold hover:bg-white/10 transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <QrCode className="w-4 h-4" />
                <span>Elegir mesa</span>
              </a>
            </div>

            <div className="pt-4 border-t border-white/10 flex flex-wrap gap-x-6 gap-y-2 text-xs text-[#FAF6F0]/65">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#C89B3C]" /> Mar a Dom • 12:00 – 23:00
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#C89B3C]" /> Av. Grau, Barranco
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#C89B3C]" /> Asistente IA en mesa
              </span>
            </div>
          </m.div>

          {/* Tarjeta destacada sin texto encima de la foto */}
          <m.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.08 }}
            className="lg:col-span-6"
          >
            <div className="rounded-3xl overflow-hidden border border-white/15 bg-[#221A15] shadow-2xl">
              <div className="aspect-[4/3] overflow-hidden bg-[#2C221C]">
                <img
                  src={platoDelDia?.plato?.imagenUrl || '/images/platos/ceviche-clasico.jpg'}
                  alt={platoDelDia?.plato?.nombre || 'Ceviche Clásico de Sabores Milenarios'}
                  className="w-full h-full object-cover"
                />
              </div>
              {platoDelDia && (
                <div className="p-4 sm:p-5 flex items-center justify-between gap-3 border-t border-white/10">
                  <div className="min-w-0">
                    <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#C89B3C] block">
                      Recomendación del día
                    </span>
                    <p className="font-display font-bold text-lg sm:text-xl text-white truncate">
                      {platoDelDia.plato.nombre}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-bold text-lg text-[#C89B3C] tabular-nums">{formatPEN(platoDelDia.precioDia)}</p>
                    <button
                      onClick={() => navigate('/mesa/MESA-01')}
                      className="text-xs font-bold text-white/85 hover:text-[#C89B3C] transition-colors"
                    >
                      Ordenar →
                    </button>
                  </div>
                </div>
              )}
            </div>
          </m.div>
        </div>
      </section>

      {/* Galería Gastronómica de la Carta */}
      {platosDestacados.length > 0 && (
        <section id="carta-preview" className="bg-white border-b border-[#1A1411]/10 py-14 sm:py-16">
          <div className="max-w-6xl mx-auto px-4 sm:px-8 space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#3E5641]">Carta de Hoy</p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold mt-1">Los favoritos de la casa</h2>
              </div>
              <Link
                to="/mesa/MESA-01"
                className="text-sm font-bold text-[#B84A27] hover:underline inline-flex items-center gap-1"
              >
                Explorar carta completa <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {platosDestacados.map((cp) => (
                <Link
                  key={cp.id}
                  to="/mesa/MESA-01"
                  className="group rounded-2xl overflow-hidden bg-[#FAF6F0] border border-[#1A1411]/10 hover:-translate-y-1 hover:shadow-lg transition-all duration-300 flex flex-col"
                >
                  <div className="aspect-[4/3] overflow-hidden bg-[#EFE7DA]">
                    <img
                      src={cp.plato.imagenUrl}
                      alt={cp.plato.nombre}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                  <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#3E5641]">
                        {cp.plato.categoria?.nombre}
                      </span>
                      <h3 className="font-display font-bold text-lg mt-0.5">{cp.plato.nombre}</h3>
                      <p className="text-xs text-[#1A1411]/65 mt-1 line-clamp-2">{cp.plato.descripcion}</p>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-[#1A1411]/8">
                      <span className="font-bold text-base text-[#B84A27] tabular-nums">
                        {formatPEN(cp.precioDia)}
                      </span>
                      <span className="text-xs font-semibold text-[#1A1411]/70 group-hover:text-[#B84A27]">
                        Pedir →
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Estación QR estilo Menú de Mesa Real */}
      <section id="mesas-qr" className="max-w-6xl mx-auto px-4 sm:px-8 py-14">
        <div className="bg-[#16110E] text-[#FAF6F0] rounded-3xl border border-[#C89B3C]/25 p-5 sm:p-10 grid lg:grid-cols-12 gap-8 items-center shadow-xl">
          <div className="lg:col-span-7 space-y-5">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#C89B3C]">Acceso en Salón</p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold mt-1 text-white">Escanea el QR de tu mesa</h2>
              <p className="text-sm text-[#FAF6F0]/70 mt-1">
                Elige una mesa para generar su código QR real o abrir directamente su carta digital.
              </p>
            </div>

            <div className="inline-flex p-1 rounded-xl bg-white/10 border border-white/10">
              {[
                { id: 1, label: 'Piso 1 • Salón' },
                { id: 2, label: 'Piso 2 • Terraza' }
              ].map((p) => (
                <button
                  key={p.id}
                  onClick={() => {
                    setPisoActivo(p.id)
                    const primera = listaMesas.find((m) => m.piso === p.id)
                    if (primera) setMesaSelCodigo(primera.codigo)
                  }}
                  className={`px-3.5 sm:px-4 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                    pisoActivo === p.id ? 'bg-[#C89B3C] text-[#16110E]' : 'text-[#FAF6F0]/75'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
              {mesasPiso.map((m) => {
                const sel = m.codigo === mesaSeleccionada.codigo
                return (
                  <button
                    key={m.codigo}
                    type="button"
                    onClick={() => setMesaSelCodigo(m.codigo)}
                    className={`py-2.5 px-2 rounded-xl border text-center transition-all ${
                      sel
                        ? 'bg-[#B84A27] text-white border-[#B84A27] shadow-sm'
                        : 'bg-white/5 text-[#FAF6F0] border-white/10 hover:border-[#C89B3C]/60'
                    }`}
                  >
                    <span className="font-display font-bold text-sm block">{m.codigo.replace('MESA-', 'M-')}</span>
                    <span className={`text-[10px] ${sel ? 'text-white/85' : 'text-[#FAF6F0]/55'}`}>
                      {m.capacidad}p
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="lg:col-span-5 bg-[#FAF6F0] text-[#181310] rounded-2xl p-5 sm:p-6 flex flex-col items-center text-center gap-4">
            <div className="w-full flex items-center justify-between text-xs">
              <span className="font-display font-bold text-base">{mesaSeleccionada.codigo}</span>
              <span className="text-[#181310]/60">Piso {mesaSeleccionada.piso} • {mesaSeleccionada.capacidad}p</span>
            </div>

            <div className="p-3.5 bg-white rounded-2xl border border-[#181310]/10 shadow-xs">
              <QRCodeSVG
                value={urlMesaSeleccionada}
                size={164}
                bgColor="#FFFFFF"
                fgColor="#181310"
                level="M"
              />
            </div>

            <div className="w-full grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => window.print()}
                className="py-2.5 px-3 rounded-xl border border-[#181310]/20 bg-white text-xs font-bold hover:bg-[#EFE7DA] inline-flex items-center justify-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" /> Imprimir
              </button>
              <button
                type="button"
                onClick={() => navigate(`/mesa/${mesaSeleccionada.codigo}`)}
                className="py-2.5 px-3 rounded-xl bg-[#B84A27] text-white text-xs font-bold hover:bg-[#96381A] inline-flex items-center justify-center gap-1.5"
              >
                Abrir mesa <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      <footer className="bg-[#16110E] text-[#FAF6F0]/75 py-8 border-t border-white/10">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-2">
            <UtensilsCrossed className="w-4 h-4 text-[#C89B3C]" />
            <span className="font-display font-semibold text-sm text-white">Sabores Milenarios</span>
            <span className="text-[#FAF6F0]/50">• Cocina Peruana</span>
          </div>

          <div className="flex items-center gap-4">
            {rutaPanel && (
              <Link to={rutaPanel} className="text-[#C89B3C] hover:underline">
                Ir a {usuario.rol}
              </Link>
            )}
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 text-[#FAF6F0]/65 hover:text-[#C89B3C] transition-colors"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Acceso Personal</span>
            </Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
