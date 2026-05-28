import i18next from 'i18next';

import { getCurrentLang } from '../locales-config';

export function formatNumberLocale() {
  const lang = getCurrentLang(i18next.resolvedLanguage);
  return { code: lang.numberFormat.code, currency: lang.numberFormat.currency };
}
