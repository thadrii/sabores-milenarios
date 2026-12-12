import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  UtensilsCrossed, QrCode, ChefHat, Users, ShieldCheck, ArrowUpRight,
  Sparkles, Clock, Star, Flame, MapPin
} from 'lucide-react'
import { apiFetch } from '../services/api'
import { formatPEN } from '../utils/formato'

export default function HomePage() {
  const [mesas, setMesas] = useState([])
  const [carta, setCarta] = useState(null)
  const [pisoActivo, setPisoActivo] = useState(1)
  const navigate = useNavigate()

  useEffect(() => {
    apiFetch('/api/mesas').then(setMesas).catch(() => {})
    apiFetch('/api/cartas/hoy').then(setCarta).catch(() => {})
  }, [])

  const platoDelDia = carta?.platos?.find((p) => p.esPlatoDelDia) || carta?.platos?.[0]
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

  return (
    <div className="min-h-screen bg-[#FAF6F0] text-[#1A1411]">
      {/* Topbar Editorial */}
      <header className="sticky top-0 z-30 bg-[#1A1411]/95 backdrop-blur-md text-[#FAF6F0] border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-[#B84A27] flex items-center justify-center text-white">
              <UtensilsCrossed className="w-4 h-4" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-display font-bold text-xl tracking-tight">Sabores Milenarios</span>
              <span className="hidden sm:inline text-[11px] uppercase tracking-[0.2em] text-[#C89B3C]">Lima • Perú</span>
            </div>
          </div>

          <nav className="flex items-center gap-2 sm:gap-4 text-xs font-semibold">
            <a href="#mesas-qr" className="hidden md:inline text-[#FAF6F0]/80 hover:text-[#C89B3C] transition-colors">
              Mesas QR
            </a>
            <a href="#operacion" className="hidden md:inline text-[#FAF6F0]/80 hover:text-[#C89B3C] transition-colors">
              Paneles
            </a>
            <Link
              to="/mesa/MESA-01"
              className="px-4 py-2 rounded-full bg-[#B84A27] text-white hover:bg-[#96381A] transition-colors inline-flex items-center gap-1.5"
            >
              <QrCode className="w-3.5 h-3.5" />
              <span>Ver Carta</span>
            </Link>
            <Link
              to="/login"
              className="px-4 py-2 rounded-full border border-white/20 hover:bg-white/10 transition-colors"
            >
              Personal
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero Editorial Oscuro */}
      <section className="bg-[#1A1411] text-[#FAF6F0] relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-12 lg:py-20 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-[#C89B3C]/40 text-[#C89B3C] text-xs font-semibold tracking-wide">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Gastronomía Peruana + Asistente IA en Mesa</span>
            </div>

            <h1 className="font-display text-4xl sm:text-6xl font-bold tracking-tight leading-[1.05]">
              Fuego, tradición y <span className="italic text-[#C89B3C] font-normal">sazón viva</span> en cada mesa.
            </h1>

            <p className="text-base sm:text-lg text-[#FAF6F0]/75 max-w-xl leading-relaxed">
              Escanea el QR de tu mesa para explorar la carta fresca del día, conversar con nuestro sommelier inteligente, pagar sin esperas y seguir tu comanda en cocina en tiempo real.
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              <a
                href="#mesas-qr"
                className="px-6 py-3.5 rounded-full bg-[#B84A27] text-white text-sm font-semibold hover:bg-[#96381A] transition-colors inline-flex items-center gap-2"
              >
                Elegir mesa QR <ArrowUpRight className="w-4 h-4" />
              </a>
              <Link
                to="/login"
                className="px-6 py-3.5 rounded-full bg-white/10 border border-white/15 text-[#FAF6F0] text-sm font-semibold hover:bg-white/15 transition-colors"
              >
                Acceso Cocina / Mozo / Admin
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-6 border-t border-white/10 max-w-lg text-xs">
              <div>
                <p className="font-display text-2xl font-bold text-[#C89B3C]">12</p>
                <p className="text-[#FAF6F0]/60">Platos de temporada</p>
              </div>
              <div>
                <p className="font-display text-2xl font-bold text-[#C89B3C]">12</p>
                <p className="text-[#FAF6F0]/60">Mesas con QR activo</p>
              </div>
              <div>
                <p className="font-display text-2xl font-bold text-[#C89B3C]">100%</p>
                <p className="text-[#FAF6F0]/60">Tiempo real KDS</p>
              </div>
            </div>
          </div>

          {/* Tarjeta Editorial del Plato de Hoy */}
          <div className="lg:col-span-5">
            {platoDelDia && (
              <div className="relative rounded-3xl overflow-hidden border border-white/15 shadow-2xl bg-[#241B15]">
                <div className="aspect-[4/4.2] relative">
                  <img
                    src={platoDelDia.plato.imagenUrl}
                    alt={platoDelDia.plato.nombre}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#1A1411] via-[#1A1411]/30 to-transparent" />
                  <div className="absolute top-4 left-4 px-3 py-1 rounded-full bg-[#C89B3C] text-[#1A1411] text-xs font-bold inline-flex items-center gap-1.5">
                    <Star className="w-3.5 h-3.5 fill-current" /> Recomendación de hoy
                  </div>
                  <div className="absolute bottom-0 inset-x-0 p-6 space-y-2">
                    <div className="flex items-end justify-between gap-3">
                      <h2 className="font-display text-2xl sm:text-3xl font-bold text-white leading-tight">
                        {platoDelDia.plato.nombre}
                      </h2>
                      <span className="font-display text-2xl font-bold text-[#C89B3C] tabular-nums shrink-0">
                        {formatPEN(platoDelDia.precioDia)}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-[#FAF6F0]/80 line-clamp-2">
                      {platoDelDia.plato.descripcion}
                    </p>
                    <div className="pt-2 flex items-center justify-between text-xs text-[#FAF6F0]/70">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-[#C89B3C]" /> {platoDelDia.plato.tiempoPrepMin} min
                      </span>
                      <button
                        onClick={() => navigate('/mesa/MESA-01')}
                        className="px-4 py-1.5 rounded-full bg-[#FAF6F0] text-[#1A1411] font-bold hover:bg-[#C89B3C] transition-colors"
                      >
                        Pedir en MESA-01
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Selector Visual de Mesas QR */}
      <section id="mesas-qr" className="max-w-7xl mx-auto px-4 sm:px-8 py-14 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#B84A27]">Experiencia Cliente</span>
            <h2 className="font-display text-3xl font-bold mt-1">Selecciona una mesa para simular el QR</h2>
          </div>

          <div className="inline-flex p-1 rounded-full bg-[#EFE7DA] border border-[#1A1411]/10">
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

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
          {mesasPiso.map((m) => {
            const ocupada = m.estado !== 'LIBRE'
            return (
              <button
                key={m.codigo}
                onClick={() => navigate(`/mesa/${m.codigo}`)}
                className="group text-left bg-white rounded-2xl p-4 border border-[#1A1411]/10 hover:border-[#B84A27] hover:shadow-md transition-all flex flex-col justify-between gap-4"
              >
                <div className="flex items-center justify-between w-full">
                  <div className="w-9 h-9 rounded-xl bg-[#FAF6F0] border border-[#1A1411]/10 flex items-center justify-center group-hover:bg-[#B84A27] group-hover:text-white transition-colors">
                    <QrCode className="w-4 h-4" />
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      ocupada ? 'bg-amber-100 text-amber-800' : 'bg-[#3E5641]/15 text-[#3E5641]'
                    }`}
                  >
                    {m.estado}
                  </span>
                </div>
                <div>
                  <p className="font-display font-bold text-lg leading-none">{m.codigo}</p>
                  <p className="text-[11px] text-[#1A1411]/60 mt-1 inline-flex items-center gap-1">
                    <MapPin className="w-3 h-3" /> {m.capacidad} personas
                  </p>
                </div>
              </button>
            )
          })}
        </div>
      </section>

      {/* Paneles Operativos */}
      <section id="operacion" className="bg-[#EFE7DA]/60 border-t border-[#1A1411]/10 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 space-y-6">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#3E5641]">Operación Conectada</span>
            <h2 className="font-display text-3xl font-bold mt-1">Estaciones de Trabajo del Restaurante</h2>
          </div>

          <div className="grid md:grid-cols-3 gap-5">
            {[
              {
                to: '/cocina',
                icon: ChefHat,
                badge: 'KDS en vivo',
                title: 'Estación del Chef',
                desc: 'Tablero oscuro de comandas por prioridad, cronómetros en tiempo real y notas de preparación.',
                accent: 'bg-[#B84A27] text-white'
              },
              {
                to: '/mozo',
                icon: Users,
                badge: 'Salón & Entregas',
                title: 'Estación del Mozo',
                desc: 'Plano gráfico de mesas por pisos, alertas de platos listos y llamados de atención.',
                accent: 'bg-[#3E5641] text-white'
              },
              {
                to: '/admin',
                icon: ShieldCheck,
                badge: 'Gerencia',
                title: 'Panel Administrativo',
                desc: 'Carta del día, control de stock atómico, promociones, métricas financieras y exportación CSV.',
                accent: 'bg-[#1A1411] text-[#C89B3C]'
              }
            ].map((card) => {
              const Icon = card.icon
              return (
                <Link
                  key={card.to}
                  to={card.to}
                  className="group bg-white rounded-3xl p-6 border border-[#1A1411]/10 hover:border-[#B84A27]/60 hover:shadow-lg transition-all flex flex-col justify-between gap-6"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className={`w-11 h-11 rounded-2xl flex items-center justify-center ${card.accent}`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#1A1411]/50">
                        {card.badge}
                      </span>
                    </div>
                    <div>
                      <h3 className="font-display font-bold text-xl group-hover:text-[#B84A27] transition-colors">
                        {card.title}
                      </h3>
                      <p className="text-sm text-[#1A1411]/70 mt-1.5 leading-relaxed">{card.desc}</p>
                    </div>
                  </div>
                  <div className="text-xs font-bold text-[#B84A27] inline-flex items-center gap-1">
                    Ingresar al panel <ArrowUpRight className="w-4 h-4" />
                  </div>
                </Link>
              )
            })}
          </div>
        </div>
      </section>

      <footer className="bg-[#1A1411] text-[#FAF6F0]/60 py-6 text-center text-xs">
        <span className="inline-flex items-center gap-1.5">
          <Flame className="w-3.5 h-3.5 text-[#B84A27]" /> Sabores Milenarios — Sistema Integral de Restaurante
        </span>
      </footer>
    </div>
  )
}
