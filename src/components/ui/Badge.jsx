import React from 'react'

/**
 * Badge Component with status variants
 * Variants: success, warning, error, info, brand, muted
 */
export default function Badge({
  variant = 'brand',
  children,
  className = '',
  ...props
}) {
  const variants = {
    success: 'inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-status-success/20 text-status-success border border-status-success/30',
    warning: 'inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-status-warning/20 text-status-warning border border-status-warning/30',
    error: 'inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-status-error/20 text-status-error border border-status-error/30',
    info: 'inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-status-info/20 text-status-info border border-status-info/30',
    brand: 'inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-brand-primary/20 text-brand-primary border border-brand-primary/30',
    muted: 'inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-gray-800 text-base-textSoft border border-gray-700'
  }

  const variantClass = variants[variant] || variants.brand

  return (
    <span className={`${variantClass} ${className}`} {...props}>
      {children}
    </span>
  )
}
