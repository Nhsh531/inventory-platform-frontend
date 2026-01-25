import React from 'react'

/**
 * Modal Component for dialogs
 * Displays centered modal with overlay
 */
export default function Modal({
  isOpen,
  onClose,
  title,
  children,
  actions,
  className = ''
}) {
  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Overlay */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />
      
      {/* Modal */}
      <div className={`relative bg-base-surface border border-gray-800 rounded-3xl shadow-brand-soft max-w-md w-full mx-4 ${className}`}>
        {/* Header */}
        {title && (
          <div className="px-6 py-4 border-b border-gray-800 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-base-textMain">{title}</h2>
            <button
              onClick={onClose}
              className="text-base-textSoft hover:text-base-textMain transition-colors"
            >
              ✕
            </button>
          </div>
        )}

        {/* Content */}
        <div className="px-6 py-4">
          {children}
        </div>

        {/* Actions */}
        {actions && (
          <div className="px-6 py-4 border-t border-gray-800 flex gap-2 justify-end">
            {actions}
          </div>
        )}
      </div>
    </div>
  )
}
