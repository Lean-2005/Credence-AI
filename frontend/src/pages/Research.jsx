import ScrollReveal from '../components/ScrollReveal'
import { datasets, references } from '../data/team'

const DOMAIN_WEIGHTS = [
  { domain: 'Medical / Health', T: 20, I: 10, E: 20, S: 30, V: 15, P: 3, R: 2 },
  { domain: 'Election / Political', T: 20, I: 15, E: 20, S: 20, V: 10, P: 5, R: 10 },
  { domain: 'Celebrity / Entertainment', T: 20, I: 30, E: 15, S: 10, V: 5, P: 5, R: 15 },
  { domain: 'Disaster / Emergency', T: 15, I: 15, E: 20, S: 15, V: 10, P: 20, R: 5 },
  { domain: 'Finance / Economy', T: 25, I: 5, E: 20, S: 25, V: 15, P: 5, R: 5 },
  { domain: 'General', T: 30, I: 15, E: 20, S: 15, V: 10, P: 5, R: 5 },
]

export default function Research() {
  return (
    <div className="mx-auto max-w-4xl px-6 py-20">
      <ScrollReveal>
        <p className="eyebrow text-credence-teal">Methodology</p>
        <h1 className="mt-3 font-display text-4xl font-medium text-parchment md:text-5xl">
          The Credence Evidence Fusion Engine
        </h1>
        <p className="mt-4 leading-relaxed text-parchment/60">
          Most systems fuse signals with a static weighted average — <code className="rounded bg-ink-800 px-1.5 py-0.5 font-mono text-sm">0.3·T + 0.2·I + …</code> — regardless
          of what the article is about. CEFE treats the weights themselves as a function of the content.
        </p>
      </ScrollReveal>

      <ScrollReveal delay={0.1} className="mt-12 dossier-card rounded-2xl p-8 text-center">
        <p className="font-mono text-xl text-credence-teal md:text-2xl">C&nbsp;=&nbsp;f(T,&nbsp;I,&nbsp;E,&nbsp;S,&nbsp;V,&nbsp;P,&nbsp;R)</p>
        <p className="mt-3 text-xs text-parchment/40">
          where f is a domain-adaptive, trust-decayed, confidence-calibrated fusion function — not a fixed linear sum.
        </p>
      </ScrollReveal>

      <ScrollReveal delay={0.15} className="mt-10 grid gap-4 sm:grid-cols-2">
        {[
          ['T', 'Text credibility — XLM-R zero-shot + linguistic heuristics'],
          ['I', 'Image-text consistency — CLIP cosine similarity'],
          ['E', 'Evidence agreement — consensus across retrieved articles'],
          ['S', 'Source reliability — curated trust database'],
          ['V', 'Claim verification — fact-check ratings'],
          ['P', 'Provenance / temporal consistency — earliest trusted confirmation'],
          ['R', 'Propagation / metadata — sensationalism proxy'],
        ].map(([k, v]) => (
          <div key={k} className="flex items-start gap-3 rounded-xl bg-ink-800/50 p-4 text-sm">
            <span className="font-mono text-credence-teal">{k}</span>
            <span className="text-parchment/65">{v}</span>
          </div>
        ))}
      </ScrollReveal>

      <ScrollReveal delay={0.1} className="mt-16">
        <h2 className="eyebrow text-credence-amber">Domain-adaptive weight tables</h2>
        <p className="mt-2 text-sm text-parchment/55">
          A lightweight keyword-based domain classifier selects one of these weight vectors per article
          before fusion — each row sums to 100%.
        </p>
        <div className="mt-6 overflow-x-auto rounded-xl border border-parchment/10">
          <table className="w-full text-left text-sm">
            <thead className="bg-ink-800/60 text-parchment/50">
              <tr>
                <th className="px-4 py-3 font-medium">Domain</th>
                {['T', 'I', 'E', 'S', 'V', 'P', 'R'].map((k) => (
                  <th key={k} className="px-3 py-3 text-center font-mono">{k}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {DOMAIN_WEIGHTS.map((row) => (
                <tr key={row.domain} className="border-t border-parchment/10">
                  <td className="px-4 py-3 text-parchment/80">{row.domain}</td>
                  {['T', 'I', 'E', 'S', 'V', 'P', 'R'].map((k) => (
                    <td key={k} className="px-3 py-3 text-center font-mono text-parchment/55">{row[k]}%</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ScrollReveal>

      <ScrollReveal delay={0.15} className="mt-16">
        <h2 className="eyebrow text-credence-amber">Supporting mechanisms</h2>
        <div className="mt-4 space-y-5">
          <div>
            <h3 className="font-display text-lg text-parchment">Trust Decay Function</h3>
            <p className="mt-1 text-sm leading-relaxed text-parchment/55">
              <code className="rounded bg-ink-800 px-1.5 py-0.5 font-mono text-xs">trust = reliability × 0.5^(age_days / half_life)</code> — a
              same-day Reuters report keeps nearly all of its trust weight; a five-year-old blog post's contribution decays toward zero.
            </p>
          </div>
          <div>
            <h3 className="font-display text-lg text-parchment">Evidence Agreement Network</h3>
            <p className="mt-1 text-sm leading-relaxed text-parchment/55">
              Retrieved articles are compared for consensus rather than just similarity to the input claim, distinguishing
              "many sources report this" from "many trusted sources actually agree with each other."
            </p>
          </div>
          <div>
            <h3 className="font-display text-lg text-parchment">Trust-Adaptive Confidence Calibration</h3>
            <p className="mt-1 text-sm leading-relaxed text-parchment/55">
              A confident model prediction with zero corroborating evidence is deliberately shrunk toward
              50% uncertainty; a moderate prediction backed by several reliable, agreeing sources is boosted.
            </p>
          </div>
        </div>
      </ScrollReveal>

      <ScrollReveal delay={0.1} className="mt-16">
        <h2 className="eyebrow text-credence-amber">Datasets (fine-tuning roadmap)</h2>
        <p className="mt-2 text-sm text-parchment/55">
          The current build uses XLM-R and CLIP in zero-shot mode. These corpora are earmarked for
          fine-tuning a dedicated classification head in the next iteration.
        </p>
        <div className="mt-6 divide-y divide-parchment/10 rounded-xl border border-parchment/10">
          {datasets.map((d) => (
            <div key={d.name} className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
              <span className="font-mono text-credence-teal">{d.name}</span>
              <span className="text-right text-parchment/55">{d.use}</span>
            </div>
          ))}
        </div>
      </ScrollReveal>

      <ScrollReveal delay={0.15} className="mt-16">
        <h2 className="eyebrow text-credence-amber">Primary references</h2>
        <ol className="mt-4 space-y-3 text-sm text-parchment/60">
          {references.map((r, i) => (
            <li key={r.title} className="border-l-2 border-parchment/10 pl-4">
              <span className="text-parchment/40">[{i + 1}]</span> {r.authors}, "{r.title}," <em>{r.venue}</em>.
            </li>
          ))}
        </ol>
      </ScrollReveal>

      <ScrollReveal delay={0.1} className="mt-16 rounded-2xl border border-credence-teal/25 bg-credence-teal/5 p-6">
        <h2 className="eyebrow text-credence-teal">Patent positioning</h2>
        <p className="mt-3 text-sm leading-relaxed text-parchment/65">
          Combining pretrained models and public APIs is generally not patentable on its own. The
          defensible candidate here is CEFE itself — <em>a domain-adaptive, trust-decayed, evidence-calibrated
          fusion algorithm for multilingual multimodal credibility scoring</em> — evaluated against static
          weighted-average baselines on LIAR, FEVER, Fakeddit and MMIFND. A thorough prior-art search
          is a prerequisite before filing.
        </p>
      </ScrollReveal>
    </div>
  )
}
