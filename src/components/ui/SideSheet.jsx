import React from 'react'

export default function SideSheet({
  open,
  title,
  onClose,
  widthClass = 'w-full sm:w-[380px] md:w-[420px] lg:w-[460px]',
  children
}) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-40 flex justify-end">
      <div
        className="flex-1 bg-black/30 backdrop-blur-[1px] transition-opacity duration-200"
        onClick={onClose}
      />
      <div
        className={`${widthClass} max-h-[80vh] my-6 mr-2 bg-base-surface/95 shadow-2xl border border-gray-800 flex flex-col rounded-3xl
        translate-x-0 animate-[slideIn_180ms_ease-out]`}
      >
        <div className="px-5 py-4 border-b border-gray-800 flex items-center justify-between">
          <div className="font-semibold text-base-textMain text-sm tracking-tight">{title}</div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center w-8 h-8 rounded-full text-base-textSoft hover:text-base-textMain hover:bg-gray-800 transition-colors"
          >
            ×
          </button>
        </div>
        {children}
      </div>
      <style>{`@keyframes slideIn { from { transform: translateX(16px); opacity: 0; } to { transform: translateX(0); opacity: 1; } }`}</style>
    </div>
  )
}
