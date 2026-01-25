import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Cog6ToothIcon, XMarkIcon, SunIcon, MoonIcon, InformationCircleIcon, ArrowRightOnRectangleIcon } from '@heroicons/react/24/outline'

const LANGUAGES = [
  { code: 'en', label: 'English', nativeName: 'English', icon: '🇺🇸' },
  { code: 'he', label: 'עברית', nativeName: 'Hebrew', icon: '🇮🇱' }
]

export default function SettingsModal({ open, onClose, theme = 'dark', onToggleTheme, onNavigateTo, onLogout }) {
  const { t, i18n } = useTranslation()
  const isDark = theme === 'dark'
  const currentLang = i18n.language || 'en'

  if (!open) return null

  const handleLanguageChange = (code) => {
    if (code !== currentLang) {
      i18n.changeLanguage(code)
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-base-bg border border-gray-700 rounded-lg shadow-2xl max-w-md w-full mx-4">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-700">
          <div className="flex items-center gap-3">
            <Cog6ToothIcon className="w-6 h-6 text-brand-primary" />
            <h2 className="text-lg font-semibold text-base-textMain">{t('settings.title')}</h2>
          </div>
          <button
            onClick={onClose}
            className="text-base-textSoft hover:text-base-textMain transition-colors"
          >
            <XMarkIcon className="w-6 h-6" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Language Settings */}
          <div>
            <label className="block text-sm font-medium text-base-textMain mb-3">
              {t('settings.language')}
            </label>
            <div className="grid grid-cols-2 gap-3">
              {LANGUAGES.map(lang => (
                <button
                  key={lang.code}
                  onClick={() => handleLanguageChange(lang.code)}
                  className={`p-3 rounded-lg border-2 transition-all ${
                    currentLang === lang.code
                      ? 'border-brand-primary bg-brand-primary/10 text-brand-primary'
                      : 'border-gray-700 bg-gray-900 text-base-textSoft hover:border-gray-600 hover:text-base-textMain'
                  }`}
                >
                  <div className="text-2xl mb-1">{lang.icon}</div>
                  <div className="font-semibold text-sm">{lang.label}</div>
                  <div className="text-xs opacity-75">{lang.nativeName}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Dark Mode Toggle */}
          <div>
            <label className="block text-sm font-medium text-base-textMain mb-3">
              {t('settings.theme')}
            </label>
            <button
              onClick={onToggleTheme}
              className="w-full flex items-center justify-between p-3 rounded-lg border border-gray-700 bg-gray-900 hover:bg-gray-800 transition-colors"
            >
              <div className="flex items-center gap-3">
                {isDark ? (
                  <MoonIcon className="w-5 h-5 text-yellow-400" />
                ) : (
                  <SunIcon className="w-5 h-5 text-yellow-500" />
                )}
                <span className="text-base-textMain">
                  {isDark ? t('settings.darkMode') : t('settings.lightMode')}
                </span>
              </div>
              <div className={`w-12 h-6 rounded-full transition-colors ${
                isDark ? 'bg-brand-primary' : 'bg-gray-600'
              }`} />
            </button>
          </div>

          {/* About Link */}
          <div>
            <button
              onClick={() => {
                onClose()
                if (onNavigateTo) {
                  onNavigateTo('about')
                }
              }}
              className="w-full flex items-center gap-3 p-3 rounded-lg border border-brand-primary bg-brand-primary/10 text-brand-primary hover:bg-brand-primary/20 transition-colors font-medium"
            >
              <InformationCircleIcon className="w-5 h-5" />
              {t('nav.about')}
            </button>
          </div>

          {/* Logout Button */}
          <div>
            <button
              onClick={() => {
                onClose()
                if (onLogout) {
                  onLogout()
                }
              }}
              className="w-full flex items-center gap-3 p-3 rounded-lg border border-red-500/30 bg-red-500/10 text-red-400 hover:bg-red-500/20 hover:border-red-500/50 transition-colors font-medium"
            >
              <ArrowRightOnRectangleIcon className="w-5 h-5" />
              {t('common.logout')}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
