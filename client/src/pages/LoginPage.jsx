import { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { UtensilsCrossed, Lock, Mail, ArrowLeft, ArrowRight, LogOut } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

function rutaPorRol(rol) {
  if (rol === 'ADMIN') return '/admin'
  if (rol === 'CHEF') return '/cocina'
  if (rol === 'MOZO') return '/mozo'
  return '/'
}

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(false)
  const { usuario, login, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const redirectByRol = (rol) => {
    const destino = location.state?.from
    if (destino && typeof destino === 'string' && destino !== '/login') {
      navigate(destino, { replace: true })
      return
    }
    navigate(rutaPorRol(rol), { replace: true })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setCargando(true)
    try {
      const user = await login(email, password)
      redirectByRol(user.rol)
    } catch (err) {
      setError(err.message)
    } finally {
      setCargando(false)
    }
  }

  const fillDemo = (demoEmail) => {
    setEmail(demoEmail)
    setPassword('12345')
  }

  return (
    <div className="min-h-screen bg-[#FAF6F0] flex flex-col justify-center items-center p-4 text-[#1A1411]">
      <div className="w-full max-w-md bg-white rounded-3xl border border-[#1A1411]/10 shadow-lg p-6 sm:p-8 space-y-6">
        <div className="flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1A1411]/65 hover:text-[#B84A27]">
            <ArrowLeft className="w-4 h-4" /> Volver a la carta
          </Link>
          <div className="w-9 h-9 rounded-xl bg-[#B84A27] text-white flex items-center justify-center">
            <UtensilsCrossed className="w-5 h-5" />
          </div>
        </div>

        {/* Banner si ya hay sesión activa (evita sensación de pérdida al volver atrás) */}
        {usuario && (
          <div className="p-4 rounded-2xl bg-[#3E5641]/10 border border-[#3E5641]/25 space-y-2.5">
            <div className="text-xs">
              <p className="font-bold text-[#3E5641]">Sesión activa detectada</p>
              <p className="text-[#1A1411]/80 mt-0.5">
                Estás conectado como <strong>{usuario.nombre}</strong> ({usuario.rol}).
              </p>
            </div>
            <div className="flex gap-2">
              <Link
                to={rutaPorRol(usuario.rol)}
                className="flex-1 py-2 px-3 rounded-xl bg-[#3E5641] text-white text-xs font-bold text-center inline-flex items-center justify-center gap-1"
              >
                Continuar a mi panel <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <button
                type="button"
                onClick={logout}
                className="py-2 px-3 rounded-xl bg-white border border-[#1A1411]/15 text-xs font-semibold inline-flex items-center gap-1"
              >
                <LogOut className="w-3.5 h-3.5" /> Salir
              </button>
            </div>
          </div>
        )}

        <div>
          <h1 className="font-display text-2xl font-bold">Acceso del Personal</h1>
          <p className="text-sm text-[#1A1411]/65 mt-1">
            Inicia sesión con tu cuenta operativa de Administrador, Chef o Mozo.
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#1A1411]/70 mb-1.5">Correo electrónico</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#1A1411]/40 absolute left-3.5 top-3" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="usuario@saboresmilenarios.pe"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#1A1411]/15 text-sm focus:outline-none focus:border-[#B84A27]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1A1411]/70 mb-1.5">Contraseña</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#1A1411]/40 absolute left-3.5 top-3" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#1A1411]/15 text-sm focus:outline-none focus:border-[#B84A27]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={cargando}
            className="w-full py-3 rounded-xl bg-[#B84A27] text-white font-semibold text-sm hover:bg-[#96381A] disabled:opacity-60 transition-colors"
          >
            {cargando ? 'Verificando...' : 'Ingresar al sistema'}
          </button>
        </form>

        <div className="pt-4 border-t border-[#1A1411]/10 space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#1A1411]/50">
            Cuentas de demostración (clave: 12345)
          </p>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => fillDemo('admin@saboresmilenarios.pe')}
              className="px-2.5 py-2 rounded-lg bg-[#FAF6F0] border border-[#1A1411]/10 text-xs font-semibold hover:border-[#B84A27]"
            >
              Admin
            </button>
            <button
              type="button"
              onClick={() => fillDemo('chef@saboresmilenarios.pe')}
              className="px-2.5 py-2 rounded-lg bg-[#FAF6F0] border border-[#1A1411]/10 text-xs font-semibold hover:border-[#B84A27]"
            >
              Chef
            </button>
            <button
              type="button"
              onClick={() => fillDemo('mozo@saboresmilenarios.pe')}
              className="px-2.5 py-2 rounded-lg bg-[#FAF6F0] border border-[#1A1411]/10 text-xs font-semibold hover:border-[#B84A27]"
            >
              Mozo
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
