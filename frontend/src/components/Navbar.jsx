import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Menu, X, ShieldCheck, LogOut } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

const LINKS = [
  { to: '/', label: 'Home' },
  { to: '/analyze', label: 'Analyze' },
  { to: '/research', label: 'Research' },
  { to: '/about', label: 'About' },
  { to: '/team', label: 'Team' },
]

export default function Navbar() {
  const [open, setOpen] = useState(false)
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  return (
    <header className="sticky top-0 z-50 border-b border-parchment/10 bg-ink-950/80 backdrop-blur-md">
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
        <Link to="/" className="flex items-center gap-2 group" onClick={() => setOpen(false)}>
          <ShieldCheck className="h-6 w-6 text-credence-teal transition-transform group-hover:rotate-6" />
          <span className="font-display text-xl font-semibold tracking-tight text-parchment">
            Credence <span className="text-credence-teal">AI</span>
          </span>
        </Link>

        <div className="hidden items-center gap-8 md:flex">
          {LINKS.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              className={({ isActive }) =>
                `eyebrow transition-colors ${isActive ? 'text-credence-teal' : 'text-parchment/60 hover:text-parchment'}`
              }
            >
              {l.label}
            </NavLink>
          ))}
        </div>

        <div className="hidden items-center gap-4 md:flex">
          {user ? (
            <>
              <Link to="/dashboard" className="eyebrow text-parchment/70 hover:text-parchment">
                {user.name.split(' ')[0]}'s Log
              </Link>
              <button
                onClick={() => {
                  logout()
                  navigate('/')
                }}
                className="flex items-center gap-1.5 rounded-full border border-parchment/15 px-4 py-2 text-sm text-parchment/80 transition hover:border-credence-red/50 hover:text-credence-red focus-ring"
              >
                <LogOut className="h-3.5 w-3.5" /> Sign out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="eyebrow text-parchment/70 hover:text-parchment">
                Sign in
              </Link>
              <Link
                to="/analyze"
                className="rounded-full bg-credence-teal px-5 py-2.5 text-sm font-semibold text-ink-950 transition hover:bg-credence-tealDark focus-ring"
              >
                Analyze News
              </Link>
            </>
          )}
        </div>

        <button
          className="text-parchment md:hidden"
          onClick={() => setOpen((o) => !o)}
          aria-label="Toggle menu"
        >
          {open ? <X /> : <Menu />}
        </button>
      </nav>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-t border-parchment/10 md:hidden"
          >
            <div className="flex flex-col gap-1 px-6 py-4">
              {LINKS.map((l) => (
                <NavLink
                  key={l.to}
                  to={l.to}
                  onClick={() => setOpen(false)}
                  className="py-2 text-parchment/80 hover:text-credence-teal"
                >
                  {l.label}
                </NavLink>
              ))}
              <div className="mt-2 flex gap-3 border-t border-parchment/10 pt-3">
                {user ? (
                  <>
                    <Link to="/dashboard" onClick={() => setOpen(false)} className="text-parchment/80">
                      My Log
                    </Link>
                    <button onClick={() => { logout(); setOpen(false); navigate('/') }} className="text-credence-red">
                      Sign out
                    </button>
                  </>
                ) : (
                  <>
                    <Link to="/login" onClick={() => setOpen(false)} className="text-parchment/80">Sign in</Link>
                    <Link to="/analyze" onClick={() => setOpen(false)} className="text-credence-teal">Analyze</Link>
                  </>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}
