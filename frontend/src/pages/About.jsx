import ScrollReveal from '../components/ScrollReveal'
import { project, contributions } from '../data/team'

export default function About() {
  return (
    <div className="mx-auto max-w-4xl px-6 py-20">
      <ScrollReveal>
        <p className="eyebrow text-credence-teal">About the project</p>
        <h1 className="mt-3 font-display text-4xl font-medium text-parchment md:text-5xl">
          {project.name}
        </h1>
        <p className="mt-2 text-lg text-parchment/55">{project.tagline}</p>
      </ScrollReveal>

      <ScrollReveal delay={0.1} className="mt-14">
        <h2 className="eyebrow text-credence-amber">Problem statement</h2>
        <p className="mt-3 leading-relaxed text-parchment/70">
          Most existing fake-news detection systems classify content as simply "Fake" or "Real" without
          explaining their reasoning, verifying claims against trusted sources, or supporting more than
          one language. That limits transparency, user trust and practical usability — a binary label
          gives a reader nothing to check for themselves.
        </p>
      </ScrollReveal>

      <ScrollReveal delay={0.15} className="mt-10">
        <h2 className="eyebrow text-credence-amber">Objective</h2>
        <p className="mt-3 leading-relaxed text-parchment/70">
          Build an AI-powered, multilingual and multimodal system that assesses news credibility by
          combining text understanding, image analysis, live evidence retrieval, source verification and
          explainable AI — producing a transparent, evidence-backed credibility assessment rather than a
          simple prediction.
        </p>
      </ScrollReveal>

      <ScrollReveal delay={0.2} className="mt-14">
        <h2 className="eyebrow text-credence-amber">What makes it different</h2>
        <p className="mt-3 leading-relaxed text-parchment/70">
          The novelty isn't in using XLM-RoBERTa, CLIP or SHAP individually — plenty of projects already
          do that. It's in the <strong className="text-parchment">Credence Evidence Fusion Engine (CEFE)</strong>: a
          domain-adaptive algorithm that decides, per article, how much to trust each of seven signals,
          discounts stale evidence over time, and calibrates its own confidence against how much real
          corroboration actually exists.
        </p>
      </ScrollReveal>

      <div className="mt-16 grid gap-5 md:grid-cols-2">
        {contributions.map((c, i) => (
          <ScrollReveal key={c.title} delay={i * 0.05}>
            <div className="dossier-card h-full rounded-2xl p-6">
              <span className="font-mono text-xs text-credence-teal">CONTRIBUTION 0{i + 1}</span>
              <h3 className="mt-2 font-display text-lg text-parchment">{c.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-parchment/55">{c.description}</p>
            </div>
          </ScrollReveal>
        ))}
      </div>

      <ScrollReveal delay={0.1} className="mt-16 rounded-2xl border border-credence-amber/25 bg-credence-amber/5 p-6">
        <h2 className="eyebrow text-credence-amber">A note on scope</h2>
        <p className="mt-3 text-sm leading-relaxed text-parchment/65">
          "Real-time" in this system refers to inference latency — the fusion pipeline runs in seconds —
          not full fact-verification of brand-new claims with no prior coverage. A claim that broke ten
          minutes ago may have no trusted corroboration yet; Credence AI reports that honestly as an
          "Uncertain / Needs Verification" verdict rather than guessing.
        </p>
      </ScrollReveal>
    </div>
  )
}
