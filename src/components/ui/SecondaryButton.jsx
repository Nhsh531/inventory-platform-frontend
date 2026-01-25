import React from 'react'

export default function SecondaryButton({ children, className = '', ...props }) {
  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center gap-1 px-4 py-2 rounded-full text-sm font-medium
        bg-base-surface text-base-textMain border border-gray-700 shadow-brand-subtle
        hover:bg-gray-800 hover:border-gray-600 hover:-translate-y-[0.5px]
        focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-brand-primary focus-visible:ring-offset-base-bg
        active:translate-y-[0px]
        disabled:opacity-60 disabled:cursor-not-allowed
        transition-all duration-150 ease-out ${className}`}
      {...props}
    >
      {children}
    </button>
  )
}
