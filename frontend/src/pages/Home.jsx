import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Languages, Image as ImageIcon, Network, ShieldCheck, ArrowRight, FileSearch, ScanSearch, Sigma, Scale } from 'lucide-react'
import EvidenceNetwork3D from '../components/EvidenceNetwork3D'
import ScrollReveal from '../components/ScrollReveal'
import { fetchStats } from '../api/client'

const SIGNALS = [
  { key: 'T', label: 'Text Credibility', desc: 'XLM-RoBERTa zero-shot analysis across 100+ languages, blended with transparent linguistic heuristics.', icon: Languages },
  { key: 'I', label: 'Image Consistency', desc: 'CLIP measures whether an accompanying image actually matches the claim, catching out-of-context photos.', icon: ImageIcon },
  { key: 'E', label: 'Evidence Agreement', desc: 'Live retrieval from GNews and Google Fact Check, ranked by semantic similarity and cross-checked for consensus.', icon: Network },
  { key: 'S', label: 'Source Reliability', desc: 'A curated trust database of wire services, government bodies, fact-checkers and known low-quality domains.', icon: ShieldCheck },
  { key: 'V', label: 'Claim Verification', desc: 'Direct fact-check ratings when available, from PolitiFact-style "True / False / Misleading" reviews.', icon: FileSearch },
  { key: 'P', label: 'Provenance & Timing', desc: 'Identifies the earliest trusted source and how quickly it confirmed the claim relative to first appearance.', icon: ScanSearch },
  { key: 'R', label: 'Propagation Signal', desc: 'Sensationalism markers — clickbait phrasing, caps abuse, punctuation spam — as a lightweight virality proxy.', icon: Scale },
]

const STEPS = [
  { n: '01', title: 'Submit anything', body: 'Paste text, drop a news URL, an X/Twitter post, or upload a screenshot — Credence AI extracts and unifies the content automatically.' },
  { n: '02', title: 'Seven signals, computed live', body: 'Language detection, claim extraction, text and image analysis, and live evidence retrieval all run in parallel against your input.' },
  { n: '03', title: 'CEFE fuses them, adaptively', body: 'The Credence Evidence Fusion Engine reweights those seven signals by content domain, decays stale evidence, and calibrates confidence against evidence quality.' },
  { n: '04', title: 'You get a stamped, explainable verdict', body: 'Not "91% fake" — a full dossier: supporting and contradicting sources, the earliest confirmation, and a SHAP breakdown of exactly what drove the score.' },
]

export default function Home() {
  const [stats, setStats] = useState(null)

  useEffect(() => {
    fetchStats().then(setStats).catch(() => setStats(null))
  }, [])

  return (
    <div>
      {/* HERO */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 -z-10 opacity-70">
          <EvidenceNetwork3D className="h-full w-full" />
        </div>
        <div className="mx-auto flex min-h-[86vh] max-w-7xl flex-col items-center justify-center px-6 py-24 text-center">
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="eyebrow mb-6 text-credence-teal"
          >
            Case File // Multilingual · Multimodal · Explainable
          </motion.p>
          <motion.h1
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.7 }}
            className="text-balance font-display text-5xl font-medium leading-[1.05] text-parchment md:text-7xl"
          >
            Not "fake or real."
            <br />
            <span className="italic text-credence-teal">A verdict you can verify.</span>
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35, duration: 0.7 }}
            className="mt-7 max-w-2xl text-balance text-lg leading-relaxed text-parchment/65"
          >
            Credence AI analyzes news across languages and media formats — combining text and image
            understanding with live evidence retrieval, source verification and explainable scoring —
            to show you <em>why</em> something is credible, not just <em>what</em> it decided.
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5, duration: 0.7 }}
            className="mt-10 flex flex-col items-center gap-4 sm:flex-row"
          >
            <Link
              to="/analyze"
              className="group flex items-center gap-2 rounded-full bg-credence-teal px-7 py-3.5 font-semibold text-ink-950 transition hover:bg-credence-tealDark focus-ring"
            >
              Analyze a claim
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
            <Link
              to="/research"
              className="rounded-full border border-parchment/20 px-7 py-3.5 font-semibold text-parchment/85 transition hover:border-parchment/40 focus-ring"
            >
              Read the methodology
            </Link>
          </motion.div>

          {stats && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.7 }}
              className="mt-16 grid grid-cols-3 gap-8 border-t border-parchment/10 pt-8 eyebrow text-parchment/50"
            >
              <div><span className="block font-mono text-2xl text-parchment">{stats.total_analyses}</span>Reports filed</div>
              <div><span className="block font-mono text-2xl text-credence-teal">{stats.likely_credible_flagged}</span>Marked credible</div>
              <div><span className="block font-mono text-2xl text-credence-red">{stats.likely_fake_flagged}</span>Flagged fake</div>
            </motion.div>
          )}
        </div>
      </section>

      {/* THE SEVEN SIGNALS */}
      <section className="border-t border-parchment/10 bg-ink-900 py-28">
        <div className="mx-auto max-w-7xl px-6">
          <ScrollReveal>
            <p className="eyebrow text-credence-amber">The evidence file</p>
            <h2 className="mt-3 max-w-2xl font-display text-4xl font-medium text-parchment md:text-5xl">
              Seven independent signals. One fused, adaptive score.
            </h2>
          </ScrollReveal>

          <div className="mt-16 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {SIGNALS.map((s, i) => (
              <ScrollReveal key={s.key} delay={i * 0.05}>
                <div className="dossier-card h-full rounded-2xl p-6">
                  <div className="flex items-center justify-between">
                    <s.icon className="h-6 w-6 text-credence-teal" />
                    <span className="font-mono text-xs text-parchment/30">SIGNAL {s.key}</span>
                  </div>
                  <h3 className="mt-4 font-display text-xl text-parchment">{s.label}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-parchment/55">{s.desc}</p>
                </div>
              </ScrollReveal>
            ))}
            <ScrollReveal delay={7 * 0.05}>
              <div className="flex h-full flex-col justify-center rounded-2xl border border-credence-teal/30 bg-credence-teal/5 p-6">
                <Sigma className="h-6 w-6 text-credence-teal" />
                <h3 className="mt-4 font-display text-xl text-parchment">CEFE fuses all seven</h3>
                <p className="mt-2 text-sm leading-relaxed text-parchment/60">
                  Dynamically weighted by content domain, decayed by evidence age, and calibrated against
                  how much corroboration actually exists.
                </p>
                <Link to="/research" className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-credence-teal">
                  See the formula <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="py-28">
        <div className="mx-auto max-w-5xl px-6">
          <ScrollReveal>
            <p className="eyebrow text-credence-amber">How a report is built</p>
            <h2 className="mt-3 font-display text-4xl font-medium text-parchment md:text-5xl">From claim to verdict.</h2>
          </ScrollReveal>

          <div className="mt-16 space-y-2">
            {STEPS.map((step, i) => (
              <ScrollReveal key={step.n} delay={i * 0.08}>
                <div className="flex flex-col gap-4 border-b border-parchment/10 py-8 md:flex-row md:items-start md:gap-10">
                  <span className="font-mono text-sm text-credence-teal/70 md:w-16">{step.n}</span>
                  <div>
                    <h3 className="font-display text-2xl text-parchment">{step.title}</h3>
                    <p className="mt-2 max-w-2xl text-parchment/55">{step.body}</p>
                  </div>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="border-t border-parchment/10 bg-ink-900 py-28">
        <ScrollReveal className="mx-auto max-w-3xl px-6 text-center">
          <h2 className="font-display text-4xl font-medium text-parchment md:text-5xl">
            Open a case file on your next headline.
          </h2>
          <p className="mt-4 text-parchment/60">Free to run. No account required to start.</p>
          <Link
            to="/analyze"
            className="mt-8 inline-flex items-center gap-2 rounded-full bg-credence-teal px-8 py-4 font-semibold text-ink-950 transition hover:bg-credence-tealDark focus-ring"
          >
            Start analyzing <ArrowRight className="h-4 w-4" />
          </Link>
        </ScrollReveal>
      </section>
    </div>
  )
}
