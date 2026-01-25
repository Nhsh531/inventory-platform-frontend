import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { isAdmin, isManager, isAuthenticated, getUserFromToken, getTenantId } from '../api'
import { HomeIcon, ClipboardDocumentListIcon, Square3Stack3DIcon, CloudArrowUpIcon, BuildingStorefrontIcon, UsersIcon, BellAlertIcon, Cog6ToothIcon, QrCodeIcon } from '@heroicons/react/24/outline'
import SettingsModal from './SettingsModal'

const navItems = [
  { key: 'dashboard', labelKey: 'nav.dashboard', icon: HomeIcon, auth: true },
  { key: 'inventory', labelKey: 'nav.inventory', icon: ClipboardDocumentListIcon },
  { key: 'orders', labelKey: 'nav.orders', icon: ClipboardDocumentListIcon },
  { key: 'sku', labelKey: 'nav.sku', icon: Square3Stack3DIcon, auth: true },
  { key: 'barcode-scanner', labelKey: 'barcode.title', icon: QrCodeIcon, auth: true },
  { key: 'files', labelKey: 'nav.files', icon: CloudArrowUpIcon, auth: true },
  { key: 'stores', labelKey: 'nav.stores', icon: BuildingStorefrontIcon, auth: true },
  { key: 'notifications', labelKey: 'nav.notifications', icon: BellAlertIcon, auth: true }
]

export default function Header({ page, setPage, logged, onLoginClick, onLogoutClick, theme = 'dark', onToggleTheme }){
  const user = getUserFromToken()
  const tenantId = getTenantId()
  const { t } = useTranslation()
  const [showSettings, setShowSettings] = useState(false)
  
  return (
    <header
      className="shadow-lg sticky top-0 z-30 bg-base-bg border-b border-gray-800"
    >
      <div className="max-w-7xl mx-auto py-3 px-4 sm:px-6 lg:px-8 flex items-center gap-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-2xl bg-brand-primary/20 border border-brand-primary/40 shadow-sm flex items-center justify-center text-brand-primary text-sm font-bold">
            KI
          </div>
          <div className="flex flex-col">
            <div className="text-base sm:text-lg font-semibold tracking-tight text-base-textMain">{t('common.appName')}</div>
            <div className="text-[11px] text-base-textSoft hidden sm:block">Inventory & admin workspace</div>
          </div>
        </div>
        <nav className="ml-4 text-sm flex flex-wrap gap-2 max-w-4xl">
          {navItems.map(item => {
            if (item.auth && !isAuthenticated()) return null
            const Icon = item.icon
            const active = page === item.key
            return (
              <button
                key={item.key}
                onClick={() => setPage(item.key)}
                className={`basis-1/2 sm:basis-1/3 lg:basis-auto min-w-[120px] px-3 py-1.5 rounded-full flex items-center justify-center lg:justify-start gap-1
                  border text-xs sm:text-sm font-medium transition-all
                  ${active
                    ? 'bg-brand-primary text-white border-brand-primary shadow-brand-soft'
                    : 'bg-base-surface text-base-textSoft border-gray-700 hover:bg-gray-800 hover:border-gray-600'}`}
              >
                <Icon className="w-4 h-4" />
                <span className="text-sm font-medium">{t(item.labelKey)}</span>
              </button>
            )
          })}
            {(isAdmin() || isManager()) && (
              <button
                onClick={()=>isAuthenticated()?setPage('users'):onLoginClick()}
                className={`basis-1/2 sm:basis-1/3 lg:basis-auto min-w-[120px] px-3 py-1.5 rounded-full flex items-center justify-center lg:justify-start gap-1
                  border text-xs sm:text-sm font-medium transition-all
                  ${page === 'users'
                    ? 'bg-brand-primary text-white border-brand-primary shadow-brand-soft'
                    : 'bg-base-surface text-base-textSoft border-gray-700 hover:bg-gray-800 hover:border-gray-600'}`}
              >
              <UsersIcon className="w-4 h-4" />
              <span className="text-sm font-medium">{t('nav.users')}</span>
            </button>
          )}
        </nav>
      <SettingsModal open={showSettings} onClose={() => setShowSettings(false)} theme={theme} onToggleTheme={onToggleTheme} onNavigateTo={setPage} onLogout={onLogoutClick} />
        <div className="flex-1" />
        <button
          onClick={() => setShowSettings(true)}
          className="p-2 rounded-lg bg-base-surface border border-gray-700 text-base-textSoft hover:text-base-textMain hover:bg-gray-800 transition-all"
          title={t('nav.settings')}
        >
          <Cog6ToothIcon className="w-5 h-5" />
        </button>
        {user && (
          <div className="mr-4 text-sm flex items-center gap-3">
            <div className="flex flex-col items-end">
              <span className="text-base-textMain">{user.name}</span>
              <span className="text-xs text-base-textSoft">ID: {tenantId}</span>
            </div>
            <span className="px-2 py-0.5 bg-brand-primary/20 border border-brand-primary/30 rounded-full text-xs capitalize text-brand-primary font-medium">
              {t(`roles.${user.role}`, { defaultValue: user.role })}
            </span>
          </div>
        )}
        {!logged && (
          <button
            onClick={onLoginClick}
            className="px-4 py-1.5 rounded-full bg-brand-primary text-white font-semibold shadow-brand-soft hover:opacity-90 transition-all text-sm"
          >
            {t('common.login')}
          </button>
        )}
      </div>
    </header>
  )
}
