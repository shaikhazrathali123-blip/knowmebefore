// The app is open on Thursday and Friday, all day, in India. Change the days here and nowhere else.
const INDIA = 5.5 * 3600_000; // India has no summer time
const DAY = 864e5;
const OPEN_DAYS = 2; // counted from Thursday

// 1 January 1970 was a Thursday, so counting days in sevens starts every week on Thursday.
const dayNumber = (at: number) => Math.floor((at + INDIA) / DAY);
/** 0 is Thursday, 3 is Sunday. */
export const weekDay = (at = Date.now()) => dayNumber(at) % 7;
const weekStart = (at: number) => (dayNumber(at) - weekDay(at)) * DAY - INDIA;

export const isOpenAt = (at = Date.now()) => weekDay(at) < OPEN_DAYS;
export const closesAt = (at = Date.now()) => weekStart(at) + OPEN_DAYS * DAY;
export const nextOpening = (at = Date.now()) => weekStart(at) + 7 * DAY;

const key = (day: number) => new Date(day * DAY).toISOString().slice(0, 10);
/** Days someone can suggest for a date: today up to Sunday, as YYYY-MM-DD. */
export const dateDays = (at = Date.now()) => Array.from({ length: ((10 - weekDay(at)) % 7 || 7) + 1 }, (_, i) => key(dayNumber(at) + i));
/** Every half hour from 9 am to 9 pm. */
export const DATE_TIMES = Array.from({ length: 25 }, (_, i) => `${String(9 + Math.floor(i / 2)).padStart(2, "0")}:${i % 2 ? "30" : "00"}`);
export const momentOf = (day: string, time: string) => Date.parse(`${day}T${time}:00+05:30`);
/** Thursday of the running week: a date from before that is history. */
export const thisWeek = (at = Date.now()) => key(dayNumber(at) - weekDay(at));
