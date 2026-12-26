// The daily question starts at 9 pm in India (3:30 pm UTC; India has no summer time) and stays for a day.
const START = (15 * 60 + 30) * 60_000;
const DAY = 864e5;
const LATE = 2 * 3600_000; // after a restart, a notification later than this would only annoy people

/** The number of the running night: it goes up by one at 9 pm. */
export const nightNumber = (at = Date.now()) => Math.floor((at - START) / DAY);
/** Its name in the database: the date (India) of the evening it started. */
export const nightOf = (at = Date.now()) => new Date(nightNumber(at) * DAY).toISOString().slice(0, 10);
/** The number of a night, from its name. */
export const numberOf = (night: string) => Date.parse(night) / DAY;
/** True from 9 pm to 11 pm: the time in which its notification may still go out. */
export const justStarted = (at = Date.now()) => at - START - nightNumber(at) * DAY < LATE;
