// The days and times two people can choose for a date. Always India time.
const INDIA = 5.5 * 3600_000; // India has no summer time
const DAY = 864e5;
const AHEAD = 14; // days, counting today

/** The date in India, as YYYY-MM-DD. */
export const dayAt = (at: number) => new Date(at + INDIA).toISOString().slice(0, 10);
/** Days someone can suggest for a date: today and the next 13, as YYYY-MM-DD. */
export const dateDays = (at = Date.now()) => Array.from({ length: AHEAD }, (_, i) => dayAt(at + i * DAY));
/** Every half hour from 9 am to 9 pm. */
export const DATE_TIMES = Array.from({ length: 25 }, (_, i) => `${String(9 + Math.floor(i / 2)).padStart(2, "0")}:${i % 2 ? "30" : "00"}`);
export const momentOf = (day: string, time: string) => Date.parse(`${day}T${time}:00+05:30`);
/** A date is history from the day after it. Then a new one can be planned. */
export const isOver = (day: string, at = Date.now()) => day < dayAt(at);
