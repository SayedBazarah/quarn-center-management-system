import type { SyntheticEvent } from 'react';

import { useCallback } from 'react';
import { useSearchParams } from 'react-router';

// ----------------------------------------------------------------------

/**
 * URL-backed tab state. Reads the current value from `?<paramName>=...`,
 * falling back to `defaultValue` when the param is absent. On change, the
 * URL is REPLACED (no history entry per click) and the param is REMOVED
 * when the value equals the default, keeping URLs clean.
 *
 * Matches the shape returned by `minimal-shared/hooks`' `useTabs` so callsites
 * can switch with a one-line import change:
 *
 *   - `value`: current tab id (string)
 *   - `onChange(event, value)`: handler for `<Tabs onChange={...}>`
 *   - `setValue(value)`: imperative setter
 */
export function useUrlTab(defaultValue: string, paramName = 'tab') {
  const [searchParams, setSearchParams] = useSearchParams();
  const value = searchParams.get(paramName) ?? defaultValue;

  const setValue = useCallback(
    (next: string) => {
      setSearchParams(
        (prev) => {
          const params = new URLSearchParams(prev);
          if (next === defaultValue) params.delete(paramName);
          else params.set(paramName, next);
          return params;
        },
        { replace: true },
      );
    },
    [defaultValue, paramName, setSearchParams],
  );

  const onChange = useCallback(
    (_event: SyntheticEvent, next: string) => setValue(next),
    [setValue],
  );

  return { value, onChange, setValue };
}
