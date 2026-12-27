import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// The fixed time of the legacy services, from the clock file they read through libfaketime.
const CLOCK_FILE = resolve(import.meta.dirname, 'legacy/clock/now');
const FORM = /^@(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}:\d{2})$/;

// Reads the clock file, which holds `@YYYY-MM-DD HH:MM:SS` in UTC, and returns that time.
/** @returns {Date} */
export function clockNow() {
  const text = readFileSync(CLOCK_FILE, 'utf8').trim();
  const match = FORM.exec(text);
  const time = match === null ? new Date(Number.NaN) : new Date(`${match[1]}T${match[2]}Z`);
  if (Number.isNaN(time.getTime())) {
    throw new Error(`the clock file must hold @YYYY-MM-DD HH:MM:SS, not ${text}`);
  }
  return time;
}
