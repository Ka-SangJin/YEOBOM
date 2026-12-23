import { useEffect } from 'react'
import type { i18n as I18n } from 'i18next'
import { chooseLanguage, supportedLanguage, htmlLanguage } from './language-preference'
import './language-ui-i18n'

const STORAGE_KEY = 'fairprice.ui-language.v1'

function storedLanguage() {
  try {
    return localStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

export function setFairPriceLanguage(i18n: I18n, value: string) {
  const language = supportedLanguage(value)
  if (!language) return
  try {
    localStorage.setItem(STORAGE_KEY, language)
  } catch {
    /* private browsing may block storage */
  }
  document.documentElement.lang = htmlLanguage(language)
  void i18n.changeLanguage(language)
}

export function useFairPriceLanguage(i18n: I18n) {
  useEffect(() => {
    const updateDocument = (value: string) => {
      const normalized = supportedLanguage(value) ?? 'en'
      document.documentElement.lang = htmlLanguage(normalized)
    }
    const preferred = chooseLanguage(
      storedLanguage(),
      navigator.languages?.length ? navigator.languages : [navigator.language],
    )
    i18n.on('languageChanged', updateDocument)
    updateDocument(preferred)
    if (i18n.language !== preferred) void i18n.changeLanguage(preferred)
    return () => {
      i18n.off('languageChanged', updateDocument)
    }
  }, [i18n])
  return supportedLanguage(i18n.language) ?? 'en'
}
