import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import en from './locales/en/common.json'
import he from './locales/he/common.json'

console.log('[i18n] Initializing i18n...')

const resources = {
  en: { translation: en },
  he: { translation: he }
}

const RTL_LANGS = new Set(['he'])

function getInitialLanguage() {
  if (typeof window === 'undefined') return 'en'
  try {
    return localStorage.getItem('lang') || 'en'
  } catch (err) {
    return 'en'
  }
}

function applyDirection(lang) {
  if (typeof document === 'undefined') return
  document.documentElement.lang = lang
  document.documentElement.dir = RTL_LANGS.has(lang) ? 'rtl' : 'ltr'
}

i18n
  .use(initReactI18next)
  .init({
    resources,
    lng: getInitialLanguage(),
    fallbackLng: 'en',
    interpolation: { escapeValue: false }
  })
  .then(() => {
    console.log('[i18n] Initialized')
    applyDirection(i18n.language)
  })
  .catch(err => {
    console.error('[i18n] Init error:', err)
  })

i18n.on('languageChanged', lang => {
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem('lang', lang)
    } catch (err) {
      // ignore storage issues
    }
  }
  applyDirection(lang)
})

export default i18n
