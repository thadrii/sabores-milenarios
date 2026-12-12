import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { UtensilsCrossed, Lock, Mail, ArrowLeft } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()

  const redirectByRol = (rol) => {
    if (rol === 'ADMIN') navigate('/admin')
    else if (rol === 'CHEF') navigate('/cocina')
    else if (rol === 'MOZO') navigate('/mozo')
    else navigate('/')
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
    <div className="min-h-screen bg-[#FAF6F0] flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl border border-[#241B15]/10 shadow-lg p-6 sm:p-8 space-y-6">
        <div className="flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#241B15]/60 hover:text-[#B84A27]">
            <ArrowLeft className="w-4 h-4" /> Volver al inicio
          </Link>
          <div className="w-9 h-9 rounded-xl bg-[#B84A27] text-white flex items-center justify-center">
            <UtensilsCrossed className="w-5 h-5" />
          </div>
        </div>

        <div>
          <h1 className="font-display text-2xl font-bold text-[#241B15]">Acceso del Personal</h1>
          <p className="text-sm text-[#241B15]/65 mt-1">
            Ingresa con tu cuenta de Administrador, Chef o Mozo de Sabores Milenarios.
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#241B15]/70 mb-1.5">Correo electrónico</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#241B15]/40 absolute left-3.5 top-3" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="usuario@saboresmilenarios.pe"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#241B15]/15 text-sm focus:outline-none focus:border-[#B84A27]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#241B15]/70 mb-1.5">Contraseña</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#241B15]/40 absolute left-3.5 top-3" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#241B15]/15 text-sm focus:outline-none focus:border-[#B84A27]"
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

        {/* Accesos rápidos de demostración */}
        <div className="pt-4 border-t border-[#241B15]/10 space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#241B15]/50">
            Cuentas de demostración (clave: 12345)
          </p>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => fillDemo('admin@saboresmilenarios.pe')}
              className="px-2.5 py-2 rounded-lg bg-[#FAF6F0] border border-[#241B15]/10 text-xs font-semibold hover:border-[#B84A27]"
            >
              Admin
            </button>
            <button
              type="button"
              onClick={() => fillDemo('chef@saboresmilenarios.pe')}
              className="px-2.5 py-2 rounded-lg bg-[#FAF6F0] border border-[#241B15]/10 text-xs font-semibold hover:border-[#B84A27]"
            >
              Chef
            </button>
            <button
              type="button"
              onClick={() => fillDemo('mozo@saboresmilenarios.pe')}
              className="px-2.5 py-2 rounded-lg bg-[#FAF6F0] border border-[#241B15]/10 text-xs font-semibold hover:border-[#B84A27]"
            >
              Mozo
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
