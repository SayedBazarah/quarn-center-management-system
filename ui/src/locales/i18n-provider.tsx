import 'dayjs/locale/en';
import 'dayjs/locale/ar-sa';

import type { LangCode } from './locales-config';

import dayjs from 'dayjs';
import i18next from 'i18next';
import { getStorage } from 'minimal-shared/utils';
import LanguageDetector from 'i18next-browser-languagedetector';
import { initReactI18next, I18nextProvider as Provider } from 'react-i18next';

import { defaultLng, i18nOptions, storageConfig, getCurrentLang, i18nResourceLoader } from './locales-config';

const initialLang = (getStorage(storageConfig.localStorage.key, defaultLng) as LangCode) ?? defaultLng;

i18next
  .use(LanguageDetector)
  .use(initReactI18next)
  .use(i18nResourceLoader)
  .init({
    ...i18nOptions(initialLang),
    detection: { caches: ['localStorage'], lookupLocalStorage: storageConfig.localStorage.key },
  });

// Apply the initial dayjs locale eagerly so any dayjs(...).format(...) call
// (e.g. fDate in approvals/payments tables) renders Arabic month names + digits
// from the very first paint, not just after the React tree mounts.
dayjs.locale(getCurrentLang(initialLang).adapterLocale);

if (typeof document !== 'undefined') {
  document.documentElement.lang = initialLang;
  document.documentElement.dir = i18next.dir(initialLang);
}

type I18nProviderProps = {
  children: React.ReactNode;
};

export function I18nProvider({ children }: I18nProviderProps) {
  return <Provider i18n={i18next}>{children}</Provider>;
}
