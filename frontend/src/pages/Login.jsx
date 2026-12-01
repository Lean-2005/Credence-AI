import { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import toast from 'react-hot-toast'
import { LogIn, Loader2 } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState({ email: '', password: '' })
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      await login(form.email, form.password)
      toast.success('Welcome back.')
      navigate(location.state?.from?.pathname || '/dashboard')
    } catch (err) {
      toast.error(err?.response?.data?.error || 'Could not sign in.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center px-6 py-16">
      <p className="eyebrow text-credence-teal">Sign in</p>
      <h1 className="mt-2 font-display text-3xl text-parchment">Access your investigation log</h1>

      <form onSubmit={handleSubmit} className="mt-8 space-y-4">
        <div>
          <label className="eyebrow text-parchment/40">Email</label>
          <input
            type="email" required value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="mt-2 w-full rounded-xl border border-parchment/15 bg-ink-900 px-4 py-3 text-parchment focus-ring"
          />
        </div>
        <div>
          <label className="eyebrow text-parchment/40">Password</label>
          <input
            type="password" required value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            className="mt-2 w-full rounded-xl border border-parchment/15 bg-ink-900 px-4 py-3 text-parchment focus-ring"
          />
        </div>
        <button
          type="submit" disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-credence-teal py-3.5 font-semibold text-ink-950 transition hover:bg-credence-tealDark disabled:opacity-60 focus-ring"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />}
          Sign in
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-parchment/50">
        New here? <Link to="/register" className="text-credence-teal hover:underline">Create an account</Link>
      </p>
    </div>
  )
}
