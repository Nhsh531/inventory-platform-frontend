import React from 'react'

/**
 * Input Component with semantic focus ring
 * Supports text, email, password, number, etc.
 */
export default function Input({
  label,
  error,
  className = '',
  ...props
}) {
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label className="text-sm font-medium text-base-textMain">
          {label}
        </label>
      )}
      <input
        className={`
          px-3 py-2 rounded-lg
          bg-base-surface border border-gray-700
          text-base-textMain placeholder-base-textSoft
          focus:outline focus:outline-2 focus:outline-offset-2 focus:outline-brand-primary
          transition-all duration-200
          ${error ? 'border-status-error focus:outline-status-error' : ''}
          ${className}
        `}
        {...props}
      />
      {error && (
        <span className="text-xs text-status-error">{error}</span>
      )}
    </div>
  )
}
