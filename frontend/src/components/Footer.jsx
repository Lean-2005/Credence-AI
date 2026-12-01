import { Link } from 'react-router-dom'
import { ShieldCheck } from 'lucide-react'
import { project } from '../data/team'

export default function Footer() {
  return (
    <footer className="border-t border-parchment/10 bg-ink-900">
      <div className="mx-auto max-w-7xl px-6 py-14">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-credence-teal" />
              <span className="font-display text-lg font-semibold text-parchment">Credence AI</span>
            </div>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-parchment/55">
              An explainable, multilingual, multimodal news credibility system — evidence retrieval,
              source verification and a transparent scoring engine instead of a binary fake/real guess.
            </p>
            <p className="mt-4 eyebrow text-parchment/35">{project.institution}</p>
          </div>

          <div>
            <p className="eyebrow text-parchment/40">Product</p>
            <ul className="mt-4 space-y-2 text-sm text-parchment/60">
              <li><Link to="/analyze" className="hover:text-credence-teal">Analyze content</Link></li>
              <li><Link to="/research" className="hover:text-credence-teal">Research &amp; methodology</Link></li>
              <li><Link to="/dashboard" className="hover:text-credence-teal">My investigation log</Link></li>
            </ul>
          </div>

          <div>
            <p className="eyebrow text-parchment/40">Project</p>
            <ul className="mt-4 space-y-2 text-sm text-parchment/60">
              <li><Link to="/about" className="hover:text-credence-teal">About Credence AI</Link></li>
              <li><Link to="/team" className="hover:text-credence-teal">Team &amp; guide</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-parchment/10 pt-6 text-xs text-parchment/35 md:flex-row">
          <p>&copy; {new Date().getFullYear()} Credence AI. Built as a final-year engineering major project.</p>
          <p className="eyebrow">CASE FILE // CEFE-v1.0</p>
        </div>
      </div>
    </footer>
  )
}
