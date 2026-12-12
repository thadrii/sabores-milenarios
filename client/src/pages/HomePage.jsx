import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { UtensilsCrossed, QrCode, ArrowRight, Clock, MapPin, Sparkles, Lock } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { apiFetch } from '../services/api'
import { useAuth } from '../context/AuthContext'
import { formatPEN } from '../utils/formato'
import MesaQRModal from '../components/MesaQRModal'

export default function HomePage() {
  const { usuario } = useAuth()
  const [mesas, setMesas] = useState([])
  const [carta, setCarta] = useState(null)
  const [pisoActivo, setPisoActivo] = useState(1)
  const [mesaQR, setMesaQR] = useState(null)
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

  const rutaPanel = usuario?.rol === 'ADMIN'
    ? '/admin'
    : usuario?.rol === 'CHEF'
      ? '/cocina'
      : usuario?.rol === 'MOZO'
        ? '/mozo'
        : null

  return (
    <div className="min-h-screen bg-[#FAF6F0] text-[#1A1411]">
      {/* Header limpio orientado al comensal */}
      <header className="sticky top-0 z-30 bg-[#FAF6F0]/95 backdrop-blur-md border-b border-[#1A1411]/10">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#B84A27] flex items-center justify-center text-white">
              <UtensilsCrossed className="w-4 h-4" />
            </div>
            <div>
              <span className="font-display font-bold text-lg sm:text-xl tracking-tight block leading-none">
                Sabores Milenarios
              </span>
              <span className="text-[10px] uppercase tracking-[0.2em] text-[#1A1411]/55">
                Barranco • Lima
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            {rutaPanel && (
              <Link
                to={rutaPanel}
                className="px-3 py-1.5 rounded-full bg-[#3E5641] text-white text-xs font-semibold hover:bg-[#314534] transition-colors"
              >
                Mi Panel ({usuario.rol})
              </Link>
            )}
            <a
              href="#carta-preview"
              className="hidden sm:inline-block px-3 py-1.5 text-xs font-semibold text-[#1A1411]/75 hover:text-[#B84A27]"
            >
              La Carta
            </a>
            <a
              href="#mesas-qr"
              className="px-4 py-2 rounded-full bg-[#1A1411] text-[#FAF6F0] text-xs font-semibold hover:bg-[#B84A27] transition-colors inline-flex items-center gap-1.5"
            >
              <QrCode className="w-3.5 h-3.5" />
              <span>Pedir en mesa</span>
            </a>
          </div>
        </div>
      </header>

      {/* Hero Editorial Luminoso (estilo restaurante real, 1 pantalla) */}
      <section className="max-w-6xl mx-auto px-4 sm:px-8 py-10 sm:py-16 lg:py-20 grid lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        <div className="lg:col-span-6 space-y-6">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#B84A27]">
            Cocina Peruana Contemporánea
          </p>

          <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.4rem] font-bold tracking-tight leading-[1.06] text-[#1A1411]">
            Sazón de hogar, fuego de brasas y mesa digital.
          </h1>

          <p className="text-base text-[#1A1411]/75 max-w-lg leading-relaxed">
            Descubre nuestra carta fresca del día preparada al momento. Escanea el código QR de tu mesa para ordenar, consultar ingredientes con el asistente y seguir tu pedido en cocina.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              onClick={() => navigate('/mesa/MESA-01')}
              className="px-6 py-3.5 rounded-full bg-[#B84A27] text-white text-sm font-semibold hover:bg-[#96381A] transition-colors inline-flex items-center gap-2"
            >
              <span>Abrir carta (Mesa 01)</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <a
              href="#mesas-qr"
              className="px-6 py-3.5 rounded-full border border-[#1A1411]/20 text-sm font-semibold hover:bg-[#EFE7DA] transition-colors inline-flex items-center gap-2"
            >
              <QrCode className="w-4 h-4" />
              <span>Ver códigos QR</span>
            </a>
          </div>

          <div className="pt-4 border-t border-[#1A1411]/10 flex flex-wrap gap-6 text-xs text-[#1A1411]/65">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-[#B84A27]" /> Mar a Dom • 12:00 – 23:00
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-[#B84A27]" /> Av. Grau, Barranco
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[#3E5641]" /> Asistente en mesa
            </span>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="relative rounded-3xl overflow-hidden shadow-xl aspect-[4/3] bg-[#EFE7DA]">
            <img
              src={platoDelDia?.plato?.imagenUrl || '/images/platos/ceviche-clasico.jpg'}
              alt={platoDelDia?.plato?.nombre || 'Ceviche Clásico de Sabores Milenarios'}
              className="w-full h-full object-cover"
            />
            {platoDelDia && (
              <div className="absolute bottom-4 left-4 right-4 bg-[#FAF6F0]/95 backdrop-blur-md rounded-2xl p-4 flex items-center justify-between gap-4 border border-[#1A1411]/10">
                <div className="min-w-0">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#B84A27]">
                    Recomendación del día
                  </span>
                  <p className="font-display font-bold text-lg truncate">{platoDelDia.plato.nombre}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-bold text-lg text-[#1A1411] tabular-nums">{formatPEN(platoDelDia.precioDia)}</p>
                  <button
                    onClick={() => navigate('/mesa/MESA-01')}
                    className="text-xs font-bold text-[#B84A27] hover:underline"
                  >
                    Ordenar →
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Muestra real de la Carta */}
      {platosDestacados.length > 0 && (
        <section id="carta-preview" className="bg-white border-y border-[#1A1411]/10 py-14">
          <div className="max-w-6xl mx-auto px-4 sm:px-8 space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#3E5641]">Carta de Hoy</p>
                <h2 className="font-display text-3xl font-bold mt-1">Platos preparados al momento</h2>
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
                  className="group rounded-2xl overflow-hidden bg-[#FAF6F0] border border-[#1A1411]/10 hover:-translate-y-0.5 hover:shadow-md transition-all"
                >
                  <div className="aspect-[4/3] overflow-hidden bg-[#EFE7DA]">
                    <img
                      src={cp.plato.imagenUrl}
                      alt={cp.plato.nombre}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    />
                  </div>
                  <div className="p-4 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#1A1411]/50">
                        {cp.plato.categoria?.nombre}
                      </span>
                      <h3 className="font-display font-bold text-base truncate">{cp.plato.nombre}</h3>
                    </div>
                    <span className="font-bold text-sm text-[#B84A27] tabular-nums shrink-0">
                      {formatPEN(cp.precioDia)}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Códigos QR reales escaneables por mesa */}
      <section id="mesas-qr" className="max-w-6xl mx-auto px-4 sm:px-8 py-14 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#B84A27]">Acceso en Salón</p>
            <h2 className="font-display text-3xl font-bold mt-1">Escanea el QR de tu mesa</h2>
            <p className="text-sm text-[#1A1411]/65 mt-1">
              Cada código QR abre directamente la carta digital asociada a su mesa. Toca cualquier mesa para ampliar su QR o ingresar.
            </p>
          </div>

          <div className="inline-flex p-1 rounded-full bg-[#EFE7DA] border border-[#1A1411]/10 self-start sm:self-auto">
            {[
              { id: 1, label: 'Piso 1 • Salón' },
              { id: 2, label: 'Piso 2 • Terraza' }
            ].map((p) => (
              <button
                key={p.id}
                onClick={() => setPisoActivo(p.id)}
                className={`px-4 py-1.5 rounded-full text-xs font-bold transition-colors ${
                  pisoActivo === p.id ? 'bg-[#1A1411] text-[#FAF6F0]' : 'text-[#1A1411]/70'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {mesasPiso.map((m) => {
            const urlMesa = `${window.location.origin}/mesa/${m.codigo}`
            return (
              <div
                key={m.codigo}
                className="bg-white rounded-2xl p-3.5 border border-[#1A1411]/10 hover:border-[#B84A27] hover:shadow-md transition-all flex flex-col items-center gap-3"
              >
                <div className="w-full flex items-center justify-between">
                  <span className="font-display font-bold text-sm">{m.codigo}</span>
                  <span className="text-[10px] font-semibold text-[#1A1411]/55">{m.capacidad}p</span>
                </div>

                <button
                  type="button"
                  onClick={() => setMesaQR(m)}
                  className="p-2 rounded-xl bg-[#FAF6F0] border border-[#1A1411]/10 hover:bg-white transition-colors"
                  title={`Ampliar QR de ${m.codigo}`}
                >
                  <QRCodeSVG value={urlMesa} size={96} bgColor="#FAF6F0" fgColor="#1A1411" level="M" />
                </button>

                <button
                  type="button"
                  onClick={() => navigate(`/mesa/${m.codigo}`)}
                  className="w-full py-2 rounded-xl bg-[#1A1411] text-[#FAF6F0] text-xs font-semibold hover:bg-[#B84A27] transition-colors"
                >
                  Abrir mesa
                </button>
              </div>
            )
          })}
        </div>
      </section>

      {/* Footer limpio con acceso discreto al personal */}
      <footer className="bg-[#1A1411] text-[#FAF6F0]/75 py-8 border-t border-white/10">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-2">
            <UtensilsCrossed className="w-4 h-4 text-[#C89B3C]" />
            <span className="font-display font-semibold text-sm text-white">Sabores Milenarios</span>
            <span className="text-[#FAF6F0]/50">• Cocina Peruana</span>
          </div>

          <div className="flex items-center gap-4">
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

      <MesaQRModal mesa={mesaQR} onCerrar={() => setMesaQR(null)} />
    </div>
  )
}
