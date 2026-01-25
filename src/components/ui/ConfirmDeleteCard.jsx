import React from 'react'
import { ExclamationTriangleIcon } from '@heroicons/react/24/outline'

export default function ConfirmDeleteCard({
  title,
  description,
  primaryLabel,
  secondaryLabel,
  onConfirm,
  onCancel,
}) {
  return (
    <div className="pointer-events-auto bg-base-surface rounded-xl shadow-lg border border-status-error/30 max-w-xs w-full p-4 space-y-2 text-xs text-base-textSoft">
      <div className="flex items-start gap-2 mb-1">
        <div className="mt-0.5 text-status-error">
          <ExclamationTriangleIcon className="w-4 h-4" />
        </div>
        <div>
          <div className="font-semibold text-status-error text-sm mb-0.5">{title}</div>
          <div className="text-[11px] text-base-textSoft whitespace-pre-line">{description}</div>
        </div>
      </div>
      <div className="flex justify-end gap-2 mt-1">
        <button
          type="button"
          onClick={onCancel}
          className="px-3 py-1 rounded-full bg-gray-800 text-base-textMain hover:bg-gray-700"
        >
          {secondaryLabel}
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className="px-3 py-1 rounded-full bg-status-error text-white shadow-sm hover:bg-status-error/90"
        >
          {primaryLabel}
        </button>
      </div>
    </div>
  )
}
