import React from 'react'
import { useTranslation } from 'react-i18next'

const LANGS = [
  { code: 'en', label: 'EN' },
  { code: 'he', label: 'עב' }
]

export default function LanguageToggle() {
  const { i18n } = useTranslation()
  const current = i18n.language || 'en'

  function handleChange(code) {
    if (code === current) return
    i18n.changeLanguage(code)
  }

  return (
    <div className="flex items-center gap-1 bg-base-textMain/10 rounded-full px-1 py-0.5">
      {LANGS.map(lang => (
        <button
          key={lang.code}
          type="button"
          onClick={() => handleChange(lang.code)}
          className={`px-2 py-0.5 text-xs font-semibold rounded-full transition ${current === lang.code ? 'bg-base-textMain text-base-bg' : 'text-base-textMain/80 hover:text-base-textMain'}`}
        >
          {lang.label}
        </button>
      ))}
    </div>
  )
}
