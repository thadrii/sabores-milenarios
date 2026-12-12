import { createContext, useContext, useState, useCallback } from 'react'
import { apiFetch, getStoredAuth, setStoredAuth } from '../services/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const initial = getStoredAuth()
  const [token, setToken] = useState(initial.token)
  const [usuario, setUsuario] = useState(initial.user)

  const login = useCallback(async (email, password) => {
    const data = await apiFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    })
    setStoredAuth(data.token, data.usuario)
    setToken(data.token)
    setUsuario(data.usuario)
    return data.usuario
  }, [])

  const logout = useCallback(() => {
    setStoredAuth(null, null)
    setToken(null)
    setUsuario(null)
  }, [])

  return (
    <AuthContext.Provider value={{ token, usuario, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
