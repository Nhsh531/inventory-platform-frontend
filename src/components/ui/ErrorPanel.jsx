import React from 'react'

export default function ErrorPanel({ message, children, className = '' }) {
  if (!message && !children) return null
  return (
    <div className={`rounded-xl border border-status-error/30 bg-status-error/10 text-status-error text-xs px-3 py-2 ${className}`}>
      {children || message}
    </div>
  )
}
