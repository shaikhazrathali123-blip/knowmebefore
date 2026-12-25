export const MIN_AGE = 18;

/** Today in India as YYYY-MM-DD, so a birthday starts at midnight here and not at 5:30 am. */
export const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());

const pad = (n: number, size = 2) => String(n).padStart(size, "0");

/** YYYY-MM-DD, or null when that day does not exist (31 February) or cannot be a birthday. */
export function toDob(day: number, month: number, year: number, now = today()) {
  if (![day, month, year].every(Number.isInteger) || year < 1900) return null;
  const d = new Date(Date.UTC(year, month - 1, day));
  if (d.getUTCFullYear() !== year || d.getUTCMonth() !== month - 1 || d.getUTCDate() !== day) return null;
  const dob = `${pad(year, 4)}-${pad(month)}-${pad(day)}`;
  return dob <= now ? dob : null;
}

export function ageOn(dob: string, now = today()) {
  const years = Number(now.slice(0, 4)) - Number(dob.slice(0, 4));
  return now.slice(5) < dob.slice(5) ? years - 1 : years;
}

export const turns18 = (dob: string) => `${Number(dob.slice(0, 4)) + MIN_AGE}${dob.slice(4)}`;
