import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import es from './es.json'
import en from './en.json'

const stored = typeof window !== 'undefined' ? window.localStorage.getItem('slice_lang') : null
const initialLanguage = stored === 'en' || stored === 'es' ? stored : 'es'

i18n.use(initReactI18next).init({
  resources: {
    es: { translation: es },
    en: { translation: en },
  },
  lng: initialLanguage,
  fallbackLng: 'es',
  interpolation: {
    escapeValue: false,
  },
})

export default i18n
