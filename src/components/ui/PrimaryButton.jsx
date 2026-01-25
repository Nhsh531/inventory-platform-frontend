import React from 'react'

export default function PrimaryButton({ children, className = '', ...props }) {
  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center gap-1 px-4 py-2 rounded-full text-sm font-medium
        bg-brand-primary text-white shadow-brand-soft
        hover:shadow-lg hover:-translate-y-[1px]
        focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-brand-primary focus-visible:ring-offset-base-bg
        active:translate-y-[0px] active:shadow-sm
        disabled:opacity-60 disabled:cursor-not-allowed disabled:shadow-none
        transition-all duration-150 ease-out ${className}`}
      {...props}
    >
      {children}
    </button>
  )
}
