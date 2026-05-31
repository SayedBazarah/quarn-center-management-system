import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';

// ----------------------------------------------------------------------
// App-wide timezone. Every displayed date and every day-boundary calculation
// ("today", late, absent today) is counted in Egypt time, independent of the
// viewer's machine clock. Imported first in main.tsx so the plugins + default
// are registered before anything renders. Note: this only affects `.tz()`
// calls and the formatters in format-time.ts — plain `dayjs()` used by the
// date pickers keeps its local-input behavior.
// ----------------------------------------------------------------------

export const APP_TIMEZONE = 'Africa/Cairo';

dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.tz.setDefault(APP_TIMEZONE);

/** "Now" in the app's fixed timezone (Egypt). */
export const nowTz = () => dayjs().tz(APP_TIMEZONE);
