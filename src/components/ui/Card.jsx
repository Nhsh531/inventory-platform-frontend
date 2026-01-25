import React from 'react'

/**
 * Card Component with semantic base tokens
 * Variants: elevated (large shadow), soft (subtle shadow), flat (no shadow)
 */
export default function Card({
  variant = 'elevated',
  children,
  className = '',
  padding = 'p-6',
  ...props
}) {
  const variants = {
    elevated: 'bg-base-surface rounded-3xl border border-gray-800 shadow-brand-soft backdrop-blur-sm',
    soft: 'bg-base-surface rounded-xl border border-gray-800 shadow-brand-subtle',
    flat: 'bg-base-surface rounded-xl border border-gray-800'
  }

  const variantClass = variants[variant] || variants.elevated

  return (
    <div className={`${variantClass} ${padding} ${className}`} {...props}>
      {children}
    </div>
  )
}
