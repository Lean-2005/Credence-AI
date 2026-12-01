import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center px-6 text-center">
      <p className="verdict-stamp text-credence-red">Case not found</p>
      <p className="mt-6 text-parchment/55">This page doesn't exist in the file. Let's get you back to solid ground.</p>
      <Link to="/" className="mt-6 rounded-full bg-credence-teal px-6 py-3 font-semibold text-ink-950">
        Return home
      </Link>
    </div>
  )
}
