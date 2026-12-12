import { Navigate, Link, useLocation } from 'react-router-dom'
import { ShieldAlert, ArrowRight, LogOut } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

function rutaPorRol(rol) {
  if (rol === 'ADMIN') return '/admin'
  if (rol === 'CHEF') return '/cocina'
  if (rol === 'MOZO') return '/mozo'
  return '/'
}

export default function ProtectedRoute({ roles = [], children }) {
  const { usuario, logout } = useAuth()
  const location = useLocation()

  if (!usuario) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />
  }

  if (roles.length > 0 && !roles.includes(usuario.rol)) {
    const miRuta = rutaPorRol(usuario.rol)
    return (
      <div className="min-h-screen bg-[#FAF6F0] flex items-center justify-center p-4 text-[#1A1411]">
        <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 border border-[#1A1411]/10 shadow-lg text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h1 className="font-display text-2xl font-bold">Acceso restringido</h1>
          <p className="text-sm text-[#1A1411]/70">
            Tu sesión actual corresponde a <strong>{usuario.nombre}</strong> ({usuario.rol}). Esta sección requiere otro rol.
          </p>
          <div className="flex flex-col gap-2.5 pt-2">
            <Link
              to={miRuta}
              className="w-full py-3 rounded-xl bg-[#B84A27] text-white text-sm font-bold hover:bg-[#96381A] inline-flex items-center justify-center gap-2"
            >
              Ir a mi panel ({usuario.rol}) <ArrowRight className="w-4 h-4" />
            </Link>
            <button
              type="button"
              onClick={logout}
              className="w-full py-2.5 rounded-xl border border-[#1A1411]/15 text-xs font-semibold hover:bg-[#FAF6F0] inline-flex items-center justify-center gap-1.5"
            >
              <LogOut className="w-4 h-4" /> Cambiar de cuenta
            </button>
          </div>
        </div>
      </div>
    )
  }

  return children
}
