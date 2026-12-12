import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { LazyMotion, domAnimation } from 'motion/react'
import { Toaster } from 'sonner'
import { AuthProvider } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import HomePage from './pages/HomePage'
import LoginPage from './pages/LoginPage'
import MesaClientePage from './modules/cliente/MesaClientePage'
import CocinaPage from './modules/cocina/CocinaPage'
import MozoPage from './modules/mozo/MozoPage'
import AdminPage from './modules/administrador/AdminPage'

export default function App() {
  return (
    <LazyMotion features={domAnimation}>
      <AuthProvider>
        <Toaster
          position="top-center"
          richColors
          closeButton
          toastOptions={{
            style: { fontFamily: 'var(--font-sans)' }
          }}
        />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/mesa/:codigo" element={<MesaClientePage />} />
            <Route
              path="/cocina"
              element={
                <ProtectedRoute roles={['CHEF']}>
                  <CocinaPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/mozo"
              element={
                <ProtectedRoute roles={['MOZO']}>
                  <MozoPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin"
              element={
                <ProtectedRoute roles={['ADMIN']}>
                  <AdminPage />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </LazyMotion>
  )
}
