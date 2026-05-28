import type { Namespace } from 'i18next';
import type { LangCode } from './locales-config';

import dayjs from 'dayjs';
import { useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';

import { useSettingsContext } from 'src/components/settings';

import { defaultLng, getCurrentLang } from './locales-config';

export function useTranslate(namespace?: Namespace) {
  const settings = useSettingsContext();
  const { t, i18n } = useTranslation(namespace);

  const currentLang = getCurrentLang(i18n.resolvedLanguage);

  const handleChangeLang = useCallback(
    async (lang: LangCode) => {
      try {
        await i18n.changeLanguage(lang);
        const dir = i18n.dir(lang);
        settings.setState({ direction: dir });
        document.documentElement.lang = lang;
        document.documentElement.dir = dir;
        dayjs.locale(getCurrentLang(lang).adapterLocale);
      } catch (error) {
        console.error(error);
      }
    },
    [i18n, settings]
  );

  const handleResetLang = useCallback(() => {
    handleChangeLang(defaultLng);
  }, [handleChangeLang]);

  return {
    t,
    i18n,
    currentLang,
    onChangeLang: handleChangeLang,
    onResetLang: handleResetLang,
  };
}

/** Keep settings.direction + document.dir in sync with i18n's resolved language. */
export function useLocaleDirectionSync() {
  const { i18n, currentLang } = useTranslate();
  const settings = useSettingsContext();

  useEffect(() => {
    const dir = i18n.dir(currentLang.value);
    if (settings.state.direction !== dir) settings.setState({ direction: dir });
    if (document.documentElement.dir !== dir) document.documentElement.dir = dir;
    if (document.documentElement.lang !== currentLang.value)
      document.documentElement.lang = currentLang.value;
    // Keep dayjs's global locale aligned with i18n so fDate/fDateTime everywhere
    // (tables, badges, log captions) format in the user's language.
    dayjs.locale(currentLang.adapterLocale);
  }, [currentLang.adapterLocale, currentLang.value, i18n, settings]);

  return null;
}
