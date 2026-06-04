import type { InitOptions } from 'i18next';

import resourcesToBackend from 'i18next-resources-to-backend';

export const supportedLngs = ['ar', 'en'] as const;
export type LangCode = (typeof supportedLngs)[number];

export const fallbackLng: LangCode = 'en';

export const defaultLng: LangCode = 'ar';

export const defaultNS = 'common';

export const storageConfig = {
  localStorage: { key: 'i18nextLng' },
} as const;

export type LangOption = {
  value: LangCode;
  label: string;
  countryCode: string;
  adapterLocale: string;
  numberFormat: { code: string; currency: string };
};

export const allLangs: LangOption[] = [
  {
    value: 'ar',
    label: 'العربية',
    countryCode: 'SA',
    adapterLocale: 'ar-sa',
    numberFormat: { code: 'ar-EG', currency: 'EGP' },
  },
  {
    value: 'en',
    label: 'English',
    countryCode: 'GB',
    adapterLocale: 'en',
    numberFormat: { code: 'en-US', currency: 'USD' },
  },
];

export const i18nResourceLoader = resourcesToBackend(
  (lang: LangCode, namespace: string) => import(`./langs/${lang}/${namespace}.json`)
);

export function i18nOptions(lang: LangCode = defaultLng): InitOptions {
  return {
    supportedLngs: [...supportedLngs],
    fallbackLng,
    lng: lang,
    fallbackNS: defaultNS,
    defaultNS,
    ns: [
      defaultNS,
      'nav',
      'auth',
      'account',
      'analytics',
      'students',
      'users',
      'branches',
      'courses',
      'approvals',
      'subscriptions',
      'reports',
      'backup',
    ],
    interpolation: { escapeValue: false },
    // Avoid needing a React Suspense boundary while namespace JSONs load.
    react: { useSuspense: false },
  };
}

export function getCurrentLang(lang?: string): LangOption {
  const fallback = allLangs.find((l) => l.value === defaultLng) ?? allLangs[0];
  if (!lang) return fallback;
  return allLangs.find((l) => l.value === lang) ?? fallback;
}
