import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { Trash2, ExternalLink, FolderOpen } from 'lucide-react'
import { fetchHistory, deleteHistoryItem } from '../api/client'
import { useAuth } from '../context/AuthContext'
import ScrollReveal from '../components/ScrollReveal'

const VERDICT_COLOR = {
  'Likely Credible': 'text-credence-teal',
  'Probably Credible': 'text-credence-teal',
  'Uncertain / Needs Verification': 'text-credence-amber',
  'Probably Misleading': 'text-credence-red',
  'Likely Fake / Fabricated': 'text-credence-red',
}

export default function Dashboard() {
  const { user } = useAuth()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)

  const load = () => {
    setLoading(true)
    fetchHistory()
      .then((res) => setItems(res.items))
      .catch(() => toast.error('Could not load your history.'))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  const handleDelete = async (id) => {
    try {
      await deleteHistoryItem(id)
      setItems((prev) => prev.filter((it) => it.id !== id))
      toast.success('Report deleted.')
    } catch {
      toast.error('Could not delete report.')
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-6 py-20">
      <p className="eyebrow text-credence-teal">Investigation log</p>
      <h1 className="mt-2 font-display text-4xl text-parchment">Welcome back, {user?.name?.split(' ')[0]}.</h1>
      <p className="mt-2 text-parchment/55">Every report you've filed while signed in, kept for reference.</p>

      {loading ? (
        <p className="mt-10 eyebrow animate-pulse text-parchment/40">Loading case files…</p>
      ) : items.length === 0 ? (
        <div className="mt-10 flex flex-col items-center rounded-2xl border border-dashed border-parchment/15 p-14 text-center">
          <FolderOpen className="h-8 w-8 text-parchment/25" />
          <p className="mt-4 text-parchment/55">No reports filed yet.</p>
          <Link to="/analyze" className="mt-4 rounded-full bg-credence-teal px-5 py-2.5 text-sm font-semibold text-ink-950">
            Analyze your first claim
          </Link>
        </div>
      ) : (
        <div className="mt-8 divide-y divide-parchment/10 rounded-2xl border border-parchment/10">
          {items.map((it, i) => (
            <ScrollReveal key={it.id} delay={i * 0.03}>
              <div className="flex items-center justify-between gap-4 px-5 py-4">
                <div className="min-w-0">
                  <p className="truncate text-sm text-parchment/85">{it.input_preview}</p>
                  <p className="mt-1 text-xs text-parchment/40">
                    {new Date(it.created_at).toLocaleString()} · {it.input_type} · {it.language}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-4">
                  <span className={`font-mono text-sm ${VERDICT_COLOR[it.verdict] || 'text-parchment/60'}`}>
                    {it.credibility_score}%
                  </span>
                  <button
                    onClick={() => handleDelete(it.id)}
                    className="text-parchment/30 hover:text-credence-red focus-ring"
                    aria-label="Delete report"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </ScrollReveal>
          ))}
        </div>
      )}
    </div>
  )
}
