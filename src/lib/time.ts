// Always India time, written the same way by the server and every phone.
const zone = { timeZone: "Asia/Kolkata" } as const;
const clock = new Intl.DateTimeFormat("en-US", { ...zone, hour: "numeric", minute: "2-digit" });
const date = new Intl.DateTimeFormat("en-GB", { ...zone, day: "numeric", month: "long" });

/** For a planned date: "2026-12-31" is "Thu 31 December" and "17:00" is "5:00 pm". */
const plan = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "short", day: "numeric", month: "long" });
export const planDay = (day: string) => plan.format(new Date(`${day}T00:00Z`)).replace(",", "");
export const planTime = (time: string) => { const h = Number(time.slice(0, 2)); return `${h % 12 || 12}${time.slice(2)} ${h < 12 ? "am" : "pm"}`; };

export const timeOf = (at: string) => clock.format(new Date(at)).replace(/\s/g, " ").toLowerCase();
/** With the year, for cards that are kept for a long time: "26 December 2026". */
const full = new Intl.DateTimeFormat("en-GB", { ...zone, day: "numeric", month: "long", year: "numeric" });
export const dateOf = (at: string) => full.format(new Date(at));
export function dayOf(at: string) {
  const day = date.format(new Date(at));
  return day === date.format(new Date()) ? "Today" : day === date.format(new Date(Date.now() - 864e5)) ? "Yesterday" : day;
}
