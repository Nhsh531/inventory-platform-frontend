import React from 'react'
import { ThemeContext } from '../App'

export default function Card({ children, className = '' }) {
  const { theme } = React.useContext(ThemeContext)
  const baseClasses =
    'backdrop-blur-sm p-6 rounded-2xl shadow-lg border transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-xl'

  const toneClasses =
    theme === 'dark'
      ? 'bg-gray-900/95 border-gray-800 shadow-black/60'
      : 'bg-white/90 border-white/10'

  return (
    <div className={`${baseClasses} ${toneClasses} ${className}`}>
      {children}
    </div>
  )
}
