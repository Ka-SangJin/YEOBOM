// These are the resource keys used by FairPrice, not raw browser locales.
export const UI_LANGUAGES = ['ko', 'en', 'ja', 'zh'] as const
export type UILanguage = (typeof UI_LANGUAGES)[number]

export function supportedLanguage(value: string | null | undefined): UILanguage | null {
  const base = value?.trim().toLowerCase().replace(/_/g, '-').split('-')[0]
  return UI_LANGUAGES.find((language) => language === base) ?? null
}

export function chooseLanguage(
  stored: string | null,
  browserLanguages: readonly string[],
): UILanguage {
  const preferred = supportedLanguage(stored)
  if (preferred) return preferred
  for (const language of browserLanguages) {
    const supported = supportedLanguage(language)
    if (supported) return supported
  }
  return 'en'
}

export function htmlLanguage(language: UILanguage): string {
  return language === 'zh' ? 'zh-Hans' : language
}
