import { motion } from 'framer-motion'

const TONE_MAP = {
  'Likely Credible': 'text-credence-teal',
  'Probably Credible': 'text-credence-teal',
  'Uncertain / Needs Verification': 'text-credence-amber',
  'Probably Misleading': 'text-credence-red',
  'Likely Fake / Fabricated': 'text-credence-red',
}

export default function VerdictStamp({ verdict, size = 'lg' }) {
  const tone = TONE_MAP[verdict] || 'text-credence-amber'
  const sizeClass = size === 'lg' ? 'text-2xl md:text-3xl px-6 py-3' : 'text-sm px-4 py-1.5'

  return (
    <motion.div
      initial={{ scale: 2, rotate: -14, opacity: 0 }}
      animate={{ scale: 1, rotate: -8, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 180, damping: 14 }}
      className={`verdict-stamp ${tone} ${sizeClass} font-bold`}
    >
      {verdict}
    </motion.div>
  )
}
