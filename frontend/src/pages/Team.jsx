import ScrollReveal from '../components/ScrollReveal'
import { project, guide, teamMembers } from '../data/team'
import { GraduationCap } from 'lucide-react'

export default function Team() {
  return (
    <div className="mx-auto max-w-5xl px-6 py-20">
      <ScrollReveal>
        <p className="eyebrow text-credence-teal">The people behind the case file</p>
        <h1 className="mt-3 font-display text-4xl font-medium text-parchment md:text-5xl">Team &amp; Guide</h1>
        <p className="mt-3 text-parchment/55">
          {project.degree} · {project.department} · {project.institution} · {project.academicYear}
        </p>
      </ScrollReveal>

      <ScrollReveal delay={0.1} className="mt-14 dossier-card rounded-2xl p-8">
        <div className="flex items-start gap-5">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-credence-teal/15 text-credence-teal">
            <GraduationCap className="h-6 w-6" />
          </div>
          <div>
            <p className="eyebrow text-credence-amber">Project Guide</p>
            <h3 className="mt-1 font-display text-2xl text-parchment">{guide.name}</h3>
            <p className="text-sm text-parchment/50">{guide.title} · {guide.department}</p>
            <p className="mt-2 text-sm leading-relaxed text-parchment/60">{guide.note}</p>
          </div>
        </div>
      </ScrollReveal>

      <div className="mt-8 grid gap-6 sm:grid-cols-2">
        {teamMembers.map((m, i) => (
          <ScrollReveal key={m.name} delay={i * 0.08}>
            <div className="dossier-card h-full rounded-2xl p-6">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-ink-800 font-display text-lg text-credence-teal">
                {m.initials}
              </div>
              <h3 className="mt-4 font-display text-xl text-parchment">{m.name}</h3>
              <p className="mt-1 text-sm font-medium text-credence-teal">{m.role}</p>
              <p className="mt-2 text-sm leading-relaxed text-parchment/55">{m.focus}</p>
            </div>
          </ScrollReveal>
        ))}
      </div>

      <ScrollReveal delay={0.1} className="mt-10 rounded-xl border border-dashed border-parchment/15 p-5 text-xs text-parchment/40">
        Editing this page: update <code className="rounded bg-ink-800 px-1.5 py-0.5 font-mono">src/data/team.js</code> with
        your real names, roles and guide details — every field here is pulled from that one file.
      </ScrollReveal>
    </div>
  )
}
