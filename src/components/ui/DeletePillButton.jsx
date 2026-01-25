import React from 'react'

export default function DeletePillButton({ label, onClick, className = '' }) {
  return (
    <button
      type="button"
      onClick={e => {
        e.stopPropagation()
        onClick?.(e)
      }}
      className={`text-[10px] px-2 py-0.5 rounded-full bg-status-error/10 text-status-error border border-status-error/30 hover:bg-status-error/20 hover:text-status-error ${className}`}
    >
      {label}
    </button>
  )
}
