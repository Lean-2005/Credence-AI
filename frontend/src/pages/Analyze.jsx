import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Type, Link2, ImageUp, Loader2, ScanSearch } from 'lucide-react'
import toast from 'react-hot-toast'
import { analyzeContent } from '../api/client'

const TABS = [
  { id: 'text', label: 'Paste text', icon: Type },
  { id: 'url', label: 'News / X URL', icon: Link2 },
  { id: 'image', label: 'Upload image', icon: ImageUp },
]

export default function Analyze() {
  const [tab, setTab] = useState('text')
  const [text, setText] = useState('')
  const [url, setUrl] = useState('')
  const [imageFile, setImageFile] = useState(null)
  const [imagePreview, setImagePreview] = useState(null)
  const [loading, setLoading] = useState(false)
  const fileInputRef = useRef()
  const navigate = useNavigate()

  const handleFile = (file) => {
    if (!file) return
    setImageFile(file)
    setImagePreview(URL.createObjectURL(file))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (tab === 'text' && !text.trim()) return toast.error('Paste some text to analyze.')
    if (tab === 'url' && !url.trim()) return toast.error('Paste a news or social post URL.')
    if (tab === 'image' && !imageFile) return toast.error('Upload an image to analyze.')

    setLoading(true)
    try {
      const payload = {}
      if (tab === 'text') payload.text = text
      if (tab === 'url') payload.url = url
      if (tab === 'image') { payload.imageFile = imageFile; if (text) payload.text = text }

      const result = await analyzeContent(payload)
      navigate('/results', { state: { result } })
    } catch (err) {
      const msg = err?.response?.data?.error || 'Something went wrong while analyzing. Please try again.'
      toast.error(msg, { duration: 7000 })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-6 py-20">
      <p className="eyebrow text-credence-teal">New case file</p>
      <h1 className="mt-3 font-display text-4xl font-medium text-parchment md:text-5xl">
        What are we verifying today?
      </h1>
      <p className="mt-4 text-parchment/60">
        Text, a news link, an X post, or a screenshot with embedded text — Credence AI handles all four.
      </p>

      <div className="mt-10 flex gap-2 rounded-full border border-parchment/10 bg-ink-900 p-1.5">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`flex flex-1 items-center justify-center gap-2 rounded-full py-2.5 text-sm font-medium transition focus-ring ${
              tab === t.id ? 'bg-credence-teal text-ink-950' : 'text-parchment/55 hover:text-parchment'
            }`}
          >
            <t.icon className="h-4 w-4" /> {t.label}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="mt-8">
        {tab === 'text' && (
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={9}
            placeholder="Paste the claim, article excerpt, or social post text here — in any language…"
            className="dossier-card w-full resize-none rounded-2xl p-5 text-parchment placeholder:text-parchment/30 focus-ring"
          />
        )}

        {tab === 'url' && (
          <input
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://example.com/article-headline  or  https://x.com/user/status/…"
            className="dossier-card w-full rounded-2xl p-5 text-parchment placeholder:text-parchment/30 focus-ring"
          />
        )}

        {tab === 'image' && (
          <div>
            <div
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => { e.preventDefault(); handleFile(e.dataTransfer.files?.[0]) }}
              className="dossier-card flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-parchment/15 p-10 text-center transition hover:border-credence-teal/40"
            >
              {imagePreview ? (
                <img src={imagePreview} alt="Selected preview" className="max-h-64 rounded-lg object-contain" />
              ) : (
                <>
                  <ImageUp className="h-8 w-8 text-parchment/40" />
                  <p className="mt-3 text-sm text-parchment/60">Click to upload, or drag a screenshot / photo here</p>
                  <p className="mt-1 text-xs text-parchment/30">OCR reads embedded text automatically</p>
                </>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleFile(e.target.files?.[0])}
              />
            </div>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={3}
              placeholder="Optional: add any caption or context text"
              className="dossier-card mt-4 w-full resize-none rounded-2xl p-4 text-sm text-parchment placeholder:text-parchment/30 focus-ring"
            />
          </div>
        )}

        <motion.button
          whileTap={{ scale: 0.98 }}
          type="submit"
          disabled={loading}
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-credence-teal py-4 font-semibold text-ink-950 transition hover:bg-credence-tealDark disabled:opacity-60 focus-ring"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Running the fusion engine…
            </>
          ) : (
            <>
              <ScanSearch className="h-4 w-4" /> Run credibility analysis
            </>
          )}
        </motion.button>
        <p className="mt-3 text-center text-xs text-parchment/35">
          First run may take longer while ML models load. Live evidence retrieval requires API keys configured on the backend.
        </p>
      </form>
    </div>
  )
}
