import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { fetchMe, loginUser, registerUser } from '../api/client'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('credence_token')
    if (!token) {
      setLoading(false)
      return
    }
    fetchMe()
      .then((res) => setUser(res.user))
      .catch(() => {
        localStorage.removeItem('credence_token')
      })
      .finally(() => setLoading(false))
  }, [])

  const login = useCallback(async (email, password) => {
    const res = await loginUser({ email, password })
    localStorage.setItem('credence_token', res.token)
    setUser(res.user)
    return res.user
  }, [])

  const register = useCallback(async (name, email, password) => {
    const res = await registerUser({ name, email, password })
    localStorage.setItem('credence_token', res.token)
    setUser(res.user)
    return res.user
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem('credence_token')
    setUser(null)
  }, [])

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
