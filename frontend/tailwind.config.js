/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: {
          950: '#0A0E14',
          900: '#0E131C',
          800: '#151C29',
          700: '#1E2839',
          600: '#2A374B',
        },
        parchment: {
          DEFAULT: '#F3EFE4',
          dim: '#E8E1CF',
        },
        credence: {
          teal: '#2F8F6E',
          tealDark: '#256F57',
          amber: '#D98E2C',
          red: '#C1443C',
          ink: '#0A0E14',
        },
      },
      fontFamily: {
        display: ['"Fraunces"', 'serif'],
        body: ['"Inter"', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'monospace'],
      },
      backgroundImage: {
        'grain': "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.035'/%3E%3C/svg%3E\")",
      },
      boxShadow: {
        stamp: '0 0 0 3px rgba(0,0,0,0.02)',
      },
      animation: {
        'float-slow': 'float 8s ease-in-out infinite',
        'stamp-in': 'stampIn 0.55s cubic-bezier(.2,1.6,.4,1) forwards',
      },
      keyframes: {
        float: {
          '0%,100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-14px)' },
        },
        stampIn: {
          '0%': { transform: 'scale(2.2) rotate(-14deg)', opacity: '0' },
          '60%': { transform: 'scale(0.94) rotate(-8deg)', opacity: '1' },
          '100%': { transform: 'scale(1) rotate(-8deg)', opacity: '1' },
        },
      },
    },
  },
  plugins: [],
}
