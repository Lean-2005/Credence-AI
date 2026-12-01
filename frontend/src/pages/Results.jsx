import { useLocation, Link, Navigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Cell, Tooltip } from 'recharts'
import { ExternalLink, Download, ArrowLeft, Clock, Globe2, ShieldAlert, ShieldCheck } from 'lucide-react'
import VerdictStamp from '../components/VerdictStamp'
import ScrollReveal from '../components/ScrollReveal'

const FEATURE_COLORS = {
  T: '#2F8F6E', I: '#D98E2C', E: '#2F8F6E', S: '#2F8F6E',
  V: '#D98E2C', P: '#D98E2C', R: '#C1443C',
}

function ScoreDial({ score }) {
  const color = score >= 60 ? '#2F8F6E' : score >= 40 ? '#D98E2C' : '#C1443C'
  const circumference = 2 * Math.PI * 54
  const offset = circumference - (score / 100) * circumference
  return (
    <div className="relative flex h-40 w-40 items-center justify-center">
      <svg className="h-full w-full -rotate-90" viewBox="0 0 120 120">
        <circle cx="60" cy="60" r="54" fill="none" stroke="rgba(243,239,228,0.08)" strokeWidth="10" />
        <motion.circle
          cx="60" cy="60" r="54" fill="none" stroke={color} strokeWidth="10" strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1.1, ease: 'easeOut' }}
        />
      </svg>
      <div className="absolute flex flex-col items-center">
        <span className="font-mono text-3xl font-semibold text-parchment">{score}%</span>
        <span className="eyebrow text-parchment/40">credibility</span>
      </div>
    </div>
  )
}

export default function Results() {
  const { state } = useLocation()
  const result = state?.result

  if (!result) return <Navigate to="/analyze" replace />

  const { input, credibility, explainability, evidence, image_analysis: imageAnalysis } = result

  const chartData = explainability.contributions.map((c) => ({
    name: c.feature,
    label: c.label,
    value: c.shap_contribution_pct,
  }))

  const handleDownload = () => {
    const blob = new Blob([JSON.stringify(result, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = 'credence-ai-report.json'
    a.click()
  }

  return (
    <div className="mx-auto max-w-5xl px-6 py-16">
      <Link to="/analyze" className="inline-flex items-center gap-1.5 text-sm text-parchment/50 hover:text-parchment">
        <ArrowLeft className="h-3.5 w-3.5" /> New analysis
      </Link>

      <div className="mt-6 flex flex-col items-start justify-between gap-6 border-b border-parchment/10 pb-10 md:flex-row md:items-center">
        <div>
          <p className="eyebrow text-credence-teal">Investigation report</p>
          <h1 className="mt-2 max-w-xl font-display text-3xl text-parchment md:text-4xl">
            {input.title || (input.primary_claim?.slice(0, 90) + (input.primary_claim?.length > 90 ? '…' : ''))}
          </h1>
          <div className="mt-3 flex flex-wrap gap-4 text-xs text-parchment/45">
            <span className="flex items-center gap-1"><Globe2 className="h-3.5 w-3.5" /> {input.language?.name} detected</span>
            <span className="flex items-center gap-1 capitalize"><ShieldAlert className="h-3.5 w-3.5" /> {input.domain_detected.replace('_', ' ')} domain</span>
            <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> {result.processing_time_ms}ms</span>
          </div>
        </div>
        <button onClick={handleDownload} className="flex items-center gap-2 rounded-full border border-parchment/15 px-5 py-2.5 text-sm text-parchment/75 hover:border-credence-teal/50 hover:text-credence-teal focus-ring">
          <Download className="h-4 w-4" /> Download report
        </button>
      </div>

      {/* VERDICT */}
      <ScrollReveal className="mt-12 flex flex-col items-center gap-8 rounded-3xl dossier-card p-10 md:flex-row md:justify-between">
        <div className="flex flex-col items-center gap-4 md:items-start">
          <VerdictStamp verdict={credibility.verdict} />
          <p className="max-w-md text-sm text-parchment/55">
            Domain-adaptive weights for <strong className="text-parchment/80 capitalize">{credibility.domain_detected.replace('_', ' ')}</strong> content
            were applied. Raw weighted score was {credibility.raw_weighted_score_pct}%, calibrated to{' '}
            {credibility.credibility_score_pct}% based on evidence quality.
          </p>
        </div>
        <ScoreDial score={credibility.credibility_score_pct} />
      </ScrollReveal>

      {/* SHAP EXPLANATION */}
      <ScrollReveal delay={0.1} className="mt-10 rounded-3xl dossier-card p-8">
        <p className="eyebrow text-credence-amber">Explainable AI</p>
        <h2 className="mt-2 font-display text-2xl text-parchment">What drove this score</h2>
        <p className="mt-1 text-sm text-parchment/50">
          SHAP contribution of each signal to the final credibility score ({explainability.method.replaceAll('_', ' ')}).
        </p>
        <div className="mt-6 h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} layout="vertical" margin={{ left: 10, right: 20 }}>
              <XAxis type="number" stroke="rgba(243,239,228,0.3)" fontSize={11} />
              <YAxis dataKey="name" type="category" stroke="rgba(243,239,228,0.5)" fontSize={12} width={30} />
              <Tooltip
                contentStyle={{ background: '#151C29', border: '1px solid rgba(243,239,228,0.1)', borderRadius: 10, fontSize: 12 }}
                labelFormatter={(_, payload) => payload?.[0]?.payload?.label}
                formatter={(v) => [`${v}%`, 'Contribution']}
              />
              <Bar dataKey="value" radius={[0, 6, 6, 0]}>
                {chartData.map((d) => (
                  <Cell key={d.name} fill={FEATURE_COLORS[d.name] || '#2F8F6E'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {explainability.contributions.map((c) => (
            <div key={c.feature} className="flex items-center justify-between rounded-xl bg-ink-800/60 px-4 py-3 text-sm">
              <span className="text-parchment/70">{c.label}</span>
              <span className="font-mono text-parchment/90">{(c.value * 100).toFixed(0)}%</span>
            </div>
          ))}
        </div>
      </ScrollReveal>

      {/* EVIDENCE */}
      <ScrollReveal delay={0.15} className="mt-10 rounded-3xl dossier-card p-8">
        <p className="eyebrow text-credence-amber">Evidence retrieval</p>
        <h2 className="mt-2 font-display text-2xl text-parchment">Supporting &amp; contradicting sources</h2>

        {!evidence.evidence_available ? (
          <div className="mt-6 rounded-xl border border-dashed border-parchment/15 p-6 text-sm text-parchment/50">
            No live evidence retrieved — {evidence.reason === 'no_api_keys_or_no_results'
              ? 'configure GNEWS_API_KEY / GOOGLE_FACT_CHECK_API_KEY on the backend to enable live retrieval.'
              : 'not enough claim text to search on.'}
            The credibility score above was calibrated to reflect this uncertainty.
          </div>
        ) : (
          <>
            <div className="mt-5 flex flex-wrap gap-4 text-sm">
              <span className="flex items-center gap-1.5 text-credence-teal"><ShieldCheck className="h-4 w-4" /> {evidence.agreement.supporting} supporting</span>
              <span className="flex items-center gap-1.5 text-credence-red"><ShieldAlert className="h-4 w-4" /> {evidence.agreement.contradicting} contradicting</span>
              <span className="text-parchment/40">{evidence.agreement.neutral} neutral</span>
              {evidence.agreement.agreement_pct != null && (
                <span className="eyebrow text-parchment/40">· {evidence.agreement.agreement_pct}% agreement</span>
              )}
            </div>

            {evidence.earliest_trusted_source && (
              <div className="mt-5 rounded-xl border border-credence-teal/25 bg-credence-teal/5 p-4 text-sm">
                <p className="eyebrow text-credence-teal">Earliest trusted confirmation</p>
                <a href={evidence.earliest_trusted_source.url} target="_blank" rel="noreferrer" className="mt-1 flex items-center gap-1.5 text-parchment hover:underline">
                  {evidence.earliest_trusted_source.title} <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                </a>
                <p className="mt-1 text-xs text-parchment/45">{evidence.earliest_trusted_source.source} · {evidence.earliest_trusted_source.published_at}</p>
              </div>
            )}

            <ul className="mt-5 divide-y divide-parchment/10">
              {evidence.items.map((it, i) => (
                <li key={i} className="flex items-start justify-between gap-4 py-4">
                  <div className="min-w-0">
                    <a href={it.url} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 text-sm text-parchment hover:text-credence-teal">
                      <span className="truncate">{it.title}</span> <ExternalLink className="h-3 w-3 shrink-0" />
                    </a>
                    <p className="mt-1 text-xs text-parchment/40">{it.source} {it.published_at ? `· ${it.published_at}` : ''}</p>
                  </div>
                  <span className="shrink-0 rounded-full bg-ink-800 px-3 py-1 font-mono text-xs text-parchment/60">
                    trust {it.source_reliability}
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </ScrollReveal>

      {/* IMAGE + CLAIMS */}
      <div className="mt-10 grid gap-8 md:grid-cols-2">
        <ScrollReveal delay={0.2} className="rounded-3xl dossier-card p-8">
          <p className="eyebrow text-credence-amber">Image-text consistency</p>
          {imageAnalysis?.available ? (
            <>
              <h3 className="mt-2 font-display text-2xl text-parchment">{Math.round(imageAnalysis.consistency_score * 100)}% consistent</h3>
              <p className="mt-2 text-sm text-parchment/55">CLIP cosine similarity between the image and the claim text.</p>
            </>
          ) : (
            <p className="mt-3 text-sm text-parchment/45">No image supplied for this analysis, or the CLIP model wasn't loaded on the backend.</p>
          )}
        </ScrollReveal>

        <ScrollReveal delay={0.25} className="rounded-3xl dossier-card p-8">
          <p className="eyebrow text-credence-amber">Claims extracted</p>
          <ul className="mt-3 space-y-2 text-sm text-parchment/60">
            {input.claims_extracted?.slice(0, 4).map((c, i) => (
              <li key={i} className="border-l-2 border-credence-teal/40 pl-3">{c}</li>
            ))}
          </ul>
        </ScrollReveal>
      </div>
    </div>
  )
}
