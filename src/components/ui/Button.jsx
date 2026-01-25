import React from 'react'

/**
 * Button Component with Tailwind semantic token variants
 * Variants: primary (blue), teal, purple, ghost, outline, danger
 * Sizes: sm, md, lg
 */
export default function Button({
  variant = 'primary',
  size = 'md',
  children,
  disabled = false,
  className = '',
  ...props
}) {
  const baseClasses = 'inline-flex items-center justify-center font-medium rounded-lg transition-all duration-200 focus-visible:outline outline-2 outline-offset-2'

  const variants = {
    primary: 'bg-brand-primary text-white hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed shadow-brand-soft',
    teal: 'bg-brand-teal text-white hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed shadow-brand-soft',
    purple: 'bg-brand-purple text-white hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed shadow-brand-soft',
    ghost: 'bg-transparent text-base-textMain hover:bg-base-surface disabled:opacity-50 disabled:cursor-not-allowed',
    outline: 'border border-base-textSoft text-base-textMain hover:bg-base-surface disabled:opacity-50 disabled:cursor-not-allowed',
    danger: 'bg-status-error text-white hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed shadow-brand-soft'
  }

  const sizes = {
    sm: 'px-3 py-1.5 text-sm gap-1.5',
    md: 'px-4 py-2 text-base gap-2',
    lg: 'px-6 py-3 text-lg gap-2'
  }

  const variantClass = variants[variant] || variants.primary
  const sizeClass = sizes[size] || sizes.md

  return (
    <button
      className={`${baseClasses} ${variantClass} ${sizeClass} ${className}`}
      disabled={disabled}
      {...props}
    >
      {children}
    </button>
  )
}
