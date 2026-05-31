/**
 * Pin the whole Node process to Egypt time so every server-side date
 * computation — the attendance "today" boundary, enrollment date defaults,
 * report ranges — is counted in Africa/Cairo regardless of the host's clock.
 * Imported FIRST in main.ts so it runs before any Date is constructed.
 */
process.env.TZ = 'Africa/Cairo';
