import React from 'react'
import { useTranslation } from 'react-i18next'
import { ArrowLeftIcon } from '@heroicons/react/24/outline'

export default function About({ onBack = () => {} }) {
  const { t, i18n } = useTranslation()
  const isHebrew = i18n.language === 'he'

  return (
    <div className="min-h-screen bg-base-bg">
      {/* Header */}
      <div className="border-b border-gray-700 sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center gap-4">
          <button
            onClick={onBack}
            className="p-2 hover:bg-gray-800 rounded-lg transition-colors"
          >
            <ArrowLeftIcon className="w-6 h-6 text-base-textMain" />
          </button>
          <h1 className="text-2xl font-semibold text-base-textMain">{t('nav.about')}</h1>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Hero Section */}
        <div className="text-center mb-12">
          <div className="w-16 h-16 rounded-3xl bg-brand-primary/20 border border-brand-primary/40 shadow-sm flex items-center justify-center text-brand-primary text-3xl font-bold mx-auto mb-4">
            KI
          </div>
          <h2 className="text-3xl font-bold text-base-textMain mb-4">
            {t('about.appName')}
          </h2>
          <p className="text-lg text-base-textSoft">
            {t('about.subtitle')}
          </p>
        </div>

        {/* Main Content */}
        <div className="space-y-8">
          {/* What is */}
          <section className="bg-gray-900 rounded-lg border border-gray-700 p-6">
            <h3 className="text-xl font-semibold text-brand-primary mb-3">
              {t('about.whatIs')}
            </h3>
            <p className="text-base-textMain leading-relaxed">
              {t('about.whatIsContent')}
            </p>
          </section>

          {/* Features */}
          <section className="bg-gray-900 rounded-lg border border-gray-700 p-6">
            <h3 className="text-xl font-semibold text-brand-primary mb-4">
              {t('about.features')}
            </h3>
            <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {[
                'multiTenant',
                'roleBasedAccess',
                'auditLogging',
                'billingManagement',
                'gisIntegration',
                'fileManagement',
                'notifications',
                'quotaEnforcement'
              ].map(feature => (
                <li key={feature} className="flex items-start gap-2">
                  <span className="text-brand-primary mt-1">✓</span>
                  <span className="text-base-textMain">{t(`about.feature.${feature}`)}</span>
                </li>
              ))}
            </ul>
          </section>

          {/* Technology Stack */}
          <section className="bg-gray-900 rounded-lg border border-gray-700 p-6">
            <h3 className="text-xl font-semibold text-brand-primary mb-4">
              {t('about.technology')}
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {['Node.js', 'Express', 'PostgreSQL', 'React', 'Vite', 'Tailwind CSS'].map(tech => (
                <div key={tech} className="bg-gray-800 rounded-lg p-3 text-center border border-gray-700">
                  <span className="text-base-textMain font-medium">{tech}</span>
                </div>
              ))}
            </div>
          </section>

          {/* Version Info */}
          <section className="bg-gray-900 rounded-lg border border-gray-700 p-6">
            <h3 className="text-xl font-semibold text-brand-primary mb-3">
              {t('about.version')}
            </h3>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-base-textSoft">{t('about.versionLabel')}:</span>
                <span className="text-base-textMain font-medium">1.0.0</span>
              </div>
              <div className="flex justify-between">
                <span className="text-base-textSoft">{t('about.releaseDate')}:</span>
                <span className="text-base-textMain font-medium">January 2026</span>
              </div>
              <div className="flex justify-between">
                <span className="text-base-textSoft">{t('about.status')}:</span>
                <span className="text-green-400 font-medium">{t('about.productionReady')}</span>
              </div>
            </div>
          </section>

          {/* Contact */}
          <section className="bg-gray-900 rounded-lg border border-gray-700 p-6">
            <h3 className="text-xl font-semibold text-brand-primary mb-3">
              {t('about.contact')}
            </h3>
            <p className="text-base-textMain mb-3">
              {t('about.contactContent')}
            </p>
            <div className="flex flex-col gap-2">
              <a href="mailto:support@example.com" className="text-brand-primary hover:underline">
                support@example.com
              </a>
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
